#!/usr/bin/env python3
"""Forward Playwright HTTP requests through the Sandbox egress proxy."""

from __future__ import annotations

import asyncio
import ipaddress
import sys
import threading
import urllib.parse
from dataclasses import dataclass
from typing import Mapping, Optional


REQUEST_HEADER_EXCLUDES = frozenset({
    "accept-encoding",
    "connection",
    "content-length",
    "host",
    "proxy-authorization",
    "proxy-connection",
    "transfer-encoding",
    "upgrade-insecure-requests",
})
RESPONSE_HEADER_EXCLUDES = frozenset({
    "connection",
    "content-encoding",
    "content-length",
    "proxy-authenticate",
    "proxy-authorization",
    "proxy-connection",
    "transfer-encoding",
})


def is_loopback_url(url: str) -> bool:
    try:
        hostname = urllib.parse.urlsplit(url).hostname
    except ValueError:
        return False
    if not hostname:
        return False
    hostname = hostname.rstrip(".").lower()
    if hostname == "localhost":
        return True
    try:
        return ipaddress.ip_address(hostname).is_loopback
    except ValueError:
        return False


def forwarded_request_headers(headers: Mapping[str, str]) -> dict[str, str]:
    return {
        key: value
        for key, value in headers.items()
        if key.lower() not in REQUEST_HEADER_EXCLUDES
        and not key.lower().startswith("sec-fetch-")
    }


def forwarded_response_headers(headers: Mapping[str, str]) -> dict[str, str]:
    return {
        key: value
        for key, value in headers.items()
        if key.lower() not in RESPONSE_HEADER_EXCLUDES
    }


@dataclass(frozen=True)
class ForwardedResponse:
    status: int
    headers: dict[str, str]
    body: bytes


class RequestsRouteForwarder:
    """Fulfil browser subresource requests with requests through egress proxy."""

    def __init__(self, proxies: Mapping[str, str], *, max_concurrency: int = 8,
                 connect_timeout: float = 5, read_timeout: float = 20):
        self.proxies = dict(proxies)
        self.connect_timeout = connect_timeout
        self.read_timeout = read_timeout
        self.max_concurrency = max_concurrency
        self._slots = asyncio.Semaphore(max_concurrency)
        self._thread_local = threading.local()

    @classmethod
    def from_env(cls) -> Optional["RequestsRouteForwarder"]:
        from egress_proxy import EgressProxy, capture_proxy_mode

        mode = capture_proxy_mode()
        proxy = None if mode == "direct" else EgressProxy.from_env()
        if mode == "proxy" and proxy is None:
            raise RuntimeError(
                "SANDBOX_CAPTURE_PROXY_MODE=proxy requires an egress proxy")
        if proxy is None:
            return None
        return cls(proxy.requests())

    def browser_launch_options(self, options: Mapping) -> dict:
        result = dict(options)
        result.pop("proxy", None)
        print("[capture_proxy] transport=python_requests browser_proxy=disabled "
              "localhost=direct", file=sys.stderr)
        return result

    async def install(self, context) -> None:
        await context.route("**/*", self.handle)
        print(f"[capture_proxy] forwarder=installed "
              f"max_concurrency={self.max_concurrency} loopback=direct", file=sys.stderr)

    async def handle(self, route) -> None:
        request = route.request
        if is_loopback_url(request.url):
            await route.fallback()
            return
        if urllib.parse.urlsplit(request.url).scheme not in ("http", "https"):
            await route.fallback()
            return

        try:
            headers = forwarded_request_headers(await request.all_headers())
            body = request.post_data_buffer
            async with self._slots:
                response = await asyncio.get_running_loop().run_in_executor(
                    None, self._fetch, request.method, request.url, headers, body)
            await route.fulfill(
                status=response.status,
                headers=response.headers,
                body=response.body,
            )
        except Exception as exc:  # noqa: BLE001 - browser direct path is fallback
            print(f"[capture_proxy] forward_failed method={request.method} "
                  f"url={request.url} error={exc}", file=sys.stderr)
            await route.fallback()

    def _session(self):
        import requests

        session = getattr(self._thread_local, "session", None)
        if session is None:
            session = requests.Session()
            session.trust_env = False
            self._thread_local.session = session
        return session

    def _fetch(self, method: str, url: str, headers: Mapping[str, str],
               body: Optional[bytes]) -> ForwardedResponse:
        import requests

        requests.packages.urllib3.disable_warnings(  # type: ignore[attr-defined]
            requests.packages.urllib3.exceptions.InsecureRequestWarning)
        response = self._session().request(
            method=method,
            url=url,
            headers=dict(headers),
            data=body,
            proxies=self.proxies,
            timeout=(self.connect_timeout, self.read_timeout),
            verify=False,
            allow_redirects=True,
        )
        try:
            # route.fulfill expects the decoded representation body. requests
            # transparently decompresses gzip/br/zstd through response.content;
            # the matching Content-Encoding and Content-Length headers are
            # removed above because they describe the upstream wire payload.
            payload = response.content
            return ForwardedResponse(
                status=response.status_code,
                headers=forwarded_response_headers(response.headers),
                body=payload,
            )
        finally:
            response.close()
