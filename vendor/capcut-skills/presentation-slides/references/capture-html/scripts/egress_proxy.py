#!/usr/bin/env python3
"""Shared direct-proxy configuration for sandbox HTTP clients."""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, Optional
from urllib.parse import quote, unquote, urlsplit


PROXY_ENV_NAMES = (
    "https_proxy", "HTTPS_PROXY", "http_proxy", "HTTP_PROXY",
    "all_proxy", "ALL_PROXY",
)
PROXY_CONFIG_ENV_NAMES = PROXY_ENV_NAMES + (
    "SANDBOX_EGRESS_PROXY_SERVER_ADDR", "SANDBOX_EGRESS_PROXY_USER_PASSWORD",
    "SANDBOX_EGRESS_PROXY_USERNAME", "SANDBOX_EGRESS_PROXY_PASSWORD",
    "PROXY_SERVER_ADDR", "PROXY_USER_PASSWORD",
)
CAPTURE_PROXY_MODES = ("auto", "direct", "proxy")

FILTERED_BROWSER_HEADERS = (
    "sec-fetch-mode", "sec-fetch-user", "sec-fetch-site", "sec-fetch-dest",
    "upgrade-insecure-requests",
)
HEADER_FILTER_NAME = "Capture Request Header Compatibility"
HEADER_FILTER_RULESET = "capture_headers"


def ignore_https_errors_enabled() -> bool:
    value = os.getenv("SANDBOX_BROWSER_IGNORE_HTTPS_ERRORS", "0").strip().lower()
    if value not in ("0", "1", "false", "true"):
        raise RuntimeError("SANDBOX_BROWSER_IGNORE_HTTPS_ERRORS must be 0 or 1")
    return value in ("1", "true")


def browser_context_options() -> dict:
    enabled = ignore_https_errors_enabled()
    print(f"[capture_tls] ignore_https_errors={str(enabled).lower()}", file=sys.stderr)
    return {"ignore_https_errors": enabled}


def browser_network_diagnostics() -> dict:
    """Return the effective browser network policy without exposing credentials."""
    mode = capture_proxy_mode()
    proxy = None if mode == "direct" else EgressProxy.from_env()
    bypass = proxy.bypass if proxy else proxy_bypass()
    return {
        "configuredProxyMode": mode,
        "effectiveProxyMode": "proxy" if proxy else "direct",
        "proxyServer": proxy.server_addr if proxy else None,
        "proxyAuthConfigured": bool(proxy and proxy.username),
        "proxyBypass": bypass,
        "ignoreHttpsErrors": ignore_https_errors_enabled(),
    }


def header_filter_enabled() -> bool:
    value = os.getenv("SANDBOX_BROWSER_HEADER_FILTER", "0").strip().lower()
    if value not in ("0", "1", "false", "true"):
        raise RuntimeError("SANDBOX_BROWSER_HEADER_FILTER must be 0 or 1")
    return value in ("1", "true")


def chromium_header_options(profile_dir, executable="") -> dict:
    if not header_filter_enabled():
        return {}
    if not profile_dir:
        raise RuntimeError("header filtering requires a persistent browser profile")
    # Keep the extension under the locked/per-run profile, never a shared fixed path.
    extension = Path(profile_dir).resolve() / "capture-header-extension"
    extension.mkdir(parents=True, exist_ok=True)
    manifest = {
        "manifest_version": 3, "name": HEADER_FILTER_NAME, "version": "1.0",
        "permissions": ["declarativeNetRequest"],
        "host_permissions": ["http://*/*", "https://*/*"],
        "background": {"service_worker": "worker.js"},
        "declarative_net_request": {"rule_resources": [{
            "id": HEADER_FILTER_RULESET, "enabled": True, "path": "rules.json",
        }]},
    }
    rules = [{
        "id": 1, "priority": 1,
        "action": {"type": "modifyHeaders", "requestHeaders": [
            {"header": header, "operation": "remove"}
            for header in FILTERED_BROWSER_HEADERS
        ]},
        "condition": {
            "urlFilter": "*",
            "resourceTypes": [
                "main_frame", "sub_frame", "stylesheet", "script", "image",
                "font", "object", "xmlhttprequest", "ping", "csp_report",
                "media", "websocket", "other",
            ],
        },
    }]
    (extension / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    (extension / "rules.json").write_text(json.dumps(rules), encoding="utf-8")
    (extension / "worker.js").write_text(
        "chrome.runtime.onInstalled.addListener(() => {});\n"
        "chrome.runtime.onStartup.addListener(() => {});\n", encoding="utf-8")
    options = {
        "headless": False,
        "ignore_default_args": ["--disable-extensions"],
        "args": ["--headless=new", f"--disable-extensions-except={extension}",
                 f"--load-extension={extension}"],
    }
    # A Playwright default launch may select headless-shell, which cannot load extensions.
    if not executable:
        options["channel"] = "chromium"
    print("[capture_headers] status=configured headers="
          + ",".join(FILTERED_BROWSER_HEADERS), file=sys.stderr)
    return options


async def verify_header_filter(context):
    if not header_filter_enabled():
        return

    async def wait_until_ready():
        # Other extensions/workers may start first; inspect only the matching ruleset.
        while True:
            for worker in list(context.service_workers):
                if not worker.url.startswith("chrome-extension://"):
                    continue
                enabled = await worker.evaluate(
                    "() => chrome.runtime.getManifest().name === "
                    + json.dumps(HEADER_FILTER_NAME)
                    + " ? chrome.declarativeNetRequest.getEnabledRulesets() : []")
                if HEADER_FILTER_RULESET in enabled:
                    return
            await asyncio.sleep(0.1)

    try:
        await asyncio.wait_for(wait_until_ready(), timeout=5)
        print("[capture_headers] status=ready", file=sys.stderr)
    except Exception as exc:
        print("[capture_headers] status=failed", file=sys.stderr)
        raise RuntimeError(
            "Chromium header filter failed to load; use full Chromium with "
            "unpacked extension support, not headless-shell") from exc


def proxy_bypass() -> str:
    # Playwright's explicit proxy needs its own bypass; no_proxy alone is not enough.
    entries = ["localhost", "127.0.0.1", "[::1]"]
    for name in (
        "no_proxy", "NO_PROXY", "PROXY_BYPASS_LIST",
        "SANDBOX_CAPTURE_PROXY_BYPASS",
    ):
        for entry in os.getenv(name, "").split(","):
            entry = entry.strip()
            if entry == "::1":
                entry = "[::1]"
            if entry and entry != "<-loopback>" and entry not in entries:
                entries.append(entry)
    return ",".join(entries)


def capture_proxy_mode() -> str:
    mode = os.getenv("SANDBOX_CAPTURE_PROXY_MODE", "auto").strip().lower()
    if mode not in CAPTURE_PROXY_MODES:
        choices = ", ".join(CAPTURE_PROXY_MODES)
        raise RuntimeError(f"SANDBOX_CAPTURE_PROXY_MODE must be one of: {choices}")
    return mode


def _env(name: str, legacy_name: str) -> str:
    return (os.getenv(name) or os.getenv(legacy_name) or "").strip()


def _sandbox_proxy_credentials() -> tuple[str, str]:
    combined = _env(
        "SANDBOX_EGRESS_PROXY_USER_PASSWORD", "PROXY_USER_PASSWORD")
    username = os.getenv("SANDBOX_EGRESS_PROXY_USERNAME", "").strip()
    password = os.getenv("SANDBOX_EGRESS_PROXY_PASSWORD", "").strip()
    if combined and (username or password):
        raise RuntimeError(
            "egress proxy credentials are ambiguous; configure either "
            "SANDBOX_EGRESS_PROXY_USER_PASSWORD or the separate "
            "SANDBOX_EGRESS_PROXY_USERNAME/PASSWORD variables")
    if combined:
        if ":" not in combined:
            raise RuntimeError(
                "SANDBOX_EGRESS_PROXY_USER_PASSWORD must use username:password")
        username, password = combined.split(":", 1)
        if not username or not password:
            raise RuntimeError(
                "SANDBOX_EGRESS_PROXY_USER_PASSWORD must contain a non-empty "
                "username and password")
    if bool(username) != bool(password):
        raise RuntimeError(
            "egress proxy credentials are incomplete; set both "
            "SANDBOX_EGRESS_PROXY_USERNAME and SANDBOX_EGRESS_PROXY_PASSWORD")
    return username, password


@dataclass(frozen=True)
class EgressProxy:
    server_addr: str
    username: str = ""
    password: str = ""
    bypass: str = field(default_factory=proxy_bypass)

    @classmethod
    def from_env(cls) -> Optional["EgressProxy"]:
        server_addr = _env(
            "SANDBOX_EGRESS_PROXY_SERVER_ADDR", "PROXY_SERVER_ADDR")
        username, password = _sandbox_proxy_credentials()
        if not server_addr and not username:
            return cls.from_standard_env()
        if not server_addr or not username:
            raise RuntimeError(
                "egress proxy configuration is incomplete; set the server "
                "address and credentials")
        server = server_addr if "://" in server_addr else f"http://{server_addr}"
        return cls(server_addr=server, username=username, password=password)

    @classmethod
    def from_standard_env(cls) -> Optional["EgressProxy"]:
        values = {os.environ[name].strip() for name in PROXY_ENV_NAMES
                  if os.getenv(name, "").strip()}
        if not values:
            return None
        if len(values) != 1:
            raise RuntimeError(
                "HTTP(S)/ALL_PROXY values differ; Playwright capture supports "
                "one browser proxy, so configure a shared endpoint")
        value = values.pop()
        try:
            parsed = urlsplit(value if "://" in value else f"http://{value}")
            if (parsed.scheme not in ("http", "https", "socks5") or not parsed.hostname
                    or parsed.path not in ("", "/") or parsed.query or parsed.fragment):
                raise ValueError
            host = f"[{parsed.hostname}]" if ":" in parsed.hostname else parsed.hostname
            port = f":{parsed.port}" if parsed.port else ""
        except ValueError:
            raise RuntimeError("invalid proxy URL in HTTP(S)/ALL_PROXY") from None
        return cls(f"{parsed.scheme}://{host}{port}",
                   unquote(parsed.username or ""), unquote(parsed.password or ""))

    def playwright(self) -> Dict[str, str]:
        options = {
            "server": self.server_addr,
            "bypass": self.bypass,
        }
        if self.username or self.password:
            options.update(username=self.username, password=self.password)
        return options

    def requests(self) -> Dict[str, str]:
        scheme, address = self.server_addr.split("://", 1)
        username = quote(self.username, safe="")
        password = quote(self.password, safe="")
        auth = f"{username}:{password}@" if username or password else ""
        proxy_url = f"{scheme}://{auth}{address}"
        return {"http": proxy_url, "https": proxy_url}


def browser_launch_options() -> dict:
    mode = capture_proxy_mode()
    proxy = None if mode == "direct" else EgressProxy.from_env()
    if mode == "proxy" and proxy is None:
        raise RuntimeError(
            "SANDBOX_CAPTURE_PROXY_MODE=proxy requires an egress proxy")
    bypass = proxy.bypass if proxy else proxy_bypass()
    # Only sanitize the browser child; other sandbox tools still need their proxies.
    child_env = {key: value for key, value in os.environ.items()
                 if key not in PROXY_CONFIG_ENV_NAMES}
    child_env.update(no_proxy=bypass.replace("[::1]", "::1"),
                     NO_PROXY=bypass.replace("[::1]", "::1"))
    options = {"env": child_env}
    if proxy:
        options["proxy"] = proxy.playwright()
    effective_mode = "proxy" if proxy else "direct"
    server = proxy.server_addr if proxy else "none"
    print(f"[capture_proxy] configured_mode={mode} mode={effective_mode} "
          f"server={server} auth={bool(proxy and proxy.username)} bypass={bypass} "
          "browser_proxy_env=cleared", file=sys.stderr)
    return options


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser-options-json", action="store_true", required=True)
    parser.add_argument("--profile-dir")
    parser.add_argument("--executable", default="")
    parser.add_argument("--include-context-options", action="store_true")
    args = parser.parse_args()
    print(json.dumps({
        **browser_launch_options(),
        **chromium_header_options(args.profile_dir, args.executable),
        **(browser_context_options() if args.include_context_options else {}),
    }))
