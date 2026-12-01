import crypto from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";

export const CAPCUT_MCP_URL = "https://www.capcut.com/api/external_mcp";
const OAUTH_REGISTER_URL = "https://www.capcut.com/api/external_mcp/oauth/register";
const OAUTH_AUTHORIZE_URL = "https://www.capcut.com/api/external_mcp/oauth/authorize";
const OAUTH_TOKEN_URL = "https://www.capcut.com/api/external_mcp/oauth/token";
const OAUTH_REVOKE_URL = "https://www.capcut.com/api/external_mcp/oauth/revoke";
const OAUTH_SCOPE = "capcut:mcp";
const REFRESH_LEEWAY_MS = 60_000;
const LOGIN_TIMEOUT_MS = 10 * 60_000;

export interface CapCutOAuthState {
  clientId: string;
  accessToken: string;
  refreshToken?: string;
  expiresAtMs?: number;
  scope?: string;
  tokenType?: string;
  updatedAtMs: number;
}

export interface OAuthSecretStore {
  load(): Promise<CapCutOAuthState | null>;
  save(state: CapCutOAuthState | null): Promise<void>;
}

interface PendingLogin {
  state: string;
  codeVerifier: string;
  clientId: string;
  redirectUri: string;
  authorizationUrl: string;
  createdAtMs: number;
  expiresAtMs: number;
  server: http.Server;
  timer: NodeJS.Timeout;
  resolveWait: (result: { ok: boolean; error?: string }) => void;
  waitPromise: Promise<{ ok: boolean; error?: string }>;
  settled: boolean;
}

function base64Url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function sha256Base64Url(value: string): string {
  return base64Url(crypto.createHash("sha256").update(value).digest());
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderCallbackHtml(ok: boolean, message: string): string {
  const title = ok ? "CapCut Connected" : "CapCut Authorization Failed";
  const color = ok ? "#16a34a" : "#dc2626";
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #0f172a; color: #f8fafc; }
    .card { max-width: 440px; padding: 28px 32px; border-radius: 14px; background: #1e293b; border: 1px solid #334155; text-align: center; }
    h1 { margin: 0 0 12px; font-size: 20px; color: ${color}; }
    p { margin: 0; font-size: 14px; line-height: 1.5; color: #cbd5e1; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(message)}</p>
  </div>
</body>
</html>`;
}

export class CapCutOAuthManager {
  private pending: PendingLogin | null = null;
  private refreshInFlight: Promise<CapCutOAuthState | null> | null = null;

  constructor(
    private readonly store: OAuthSecretStore,
    private readonly log: { info(m: string): void; warn(m: string): void; error(m: string): void },
  ) {}

  dispose(): void {
    this.cancelPending("Plugin disposed");
  }

  cancelPending(reason = "Cancelled"): void {
    const p = this.pending;
    if (!p) return;
    this.pending = null;
    clearTimeout(p.timer);
    try {
      p.server.close();
    } catch {
      // ignore
    }
    if (!p.settled) {
      p.settled = true;
      p.resolveWait({ ok: false, error: reason });
    }
  }

  getPendingSummary(): { active: boolean; authorizationUrl?: string; redirectUri?: string; expiresAtMs?: number } {
    if (!this.pending) return { active: false };
    return {
      active: true,
      authorizationUrl: this.pending.authorizationUrl,
      redirectUri: this.pending.redirectUri,
      expiresAtMs: this.pending.expiresAtMs,
    };
  }

  async getState(): Promise<CapCutOAuthState | null> {
    return this.store.load();
  }

  async startLogin(timeoutMs = LOGIN_TIMEOUT_MS): Promise<{
    authorizationUrl: string;
    redirectUri: string;
    expiresAtMs: number;
    waitPromise: Promise<{ ok: boolean; error?: string }>;
  }> {
    this.cancelPending("Replaced by a new login attempt");

    let resolveWait!: (result: { ok: boolean; error?: string }) => void;
    const waitPromise = new Promise<{ ok: boolean; error?: string }>((resolve) => {
      resolveWait = resolve;
    });

    const server = http.createServer((req, res) => {
      void this.handleCallbackRequest(req, res);
    });

    await new Promise<void>((resolve, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", () => {
        server.removeListener("error", reject);
        resolve();
      });
    });

    const addr = server.address() as AddressInfo | null;
    if (!addr || typeof addr.port !== "number") {
      server.close();
      throw new Error("Failed to bind local OAuth callback listener on 127.0.0.1");
    }

    const redirectUri = `http://127.0.0.1:${addr.port}/callback`;

    let clientId: string;
    try {
      clientId = await this.registerClient(redirectUri);
    } catch (err) {
      server.close();
      throw err;
    }

    const codeVerifier = base64Url(crypto.randomBytes(32));
    const codeChallenge = sha256Base64Url(codeVerifier);
    const state = base64Url(crypto.randomBytes(24));

    const url = new URL(OAUTH_AUTHORIZE_URL);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("client_id", clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("scope", OAUTH_SCOPE);
    url.searchParams.set("state", state);
    url.searchParams.set("code_challenge", codeChallenge);
    url.searchParams.set("code_challenge_method", "S256");
    url.searchParams.set("resource", CAPCUT_MCP_URL);

    const now = Date.now();
    const clampedTimeout = Math.max(30_000, Math.min(timeoutMs, LOGIN_TIMEOUT_MS));
    const expiresAtMs = now + clampedTimeout;

    const timer = setTimeout(() => {
      this.cancelPending("Timed out waiting for CapCut OAuth callback");
    }, clampedTimeout);
    timer.unref?.();

    this.pending = {
      state,
      codeVerifier,
      clientId,
      redirectUri,
      authorizationUrl: url.toString(),
      createdAtMs: now,
      expiresAtMs,
      server,
      timer,
      resolveWait,
      waitPromise,
      settled: false,
    };

    this.log.info(`Started CapCut OAuth login listener on ${redirectUri}`);

    return {
      authorizationUrl: url.toString(),
      redirectUri,
      expiresAtMs,
      waitPromise,
    };
  }

  async completeFromCallbackUrl(rawUrl: string): Promise<CapCutOAuthState> {
    const p = this.pending;
    if (!p) {
      throw new Error("No active CapCut login session. Run `bb capcut login` first.");
    }
    let parsed: URL;
    try {
      parsed = new URL(rawUrl.trim());
    } catch {
      throw new Error("Invalid callback URL. Paste the full http://127.0.0.1:.../callback?code=...&state=... URL.");
    }
    const errParam = parsed.searchParams.get("error");
    if (errParam) {
      const desc = parsed.searchParams.get("error_description") ?? errParam;
      this.finishPending({ ok: false, error: `OAuth error: ${desc}` });
      throw new Error(`CapCut OAuth rejected: ${desc}`);
    }
    const code = parsed.searchParams.get("code");
    const state = parsed.searchParams.get("state");
    if (!code || !state) {
      throw new Error("Callback URL is missing `code` or `state` query parameters.");
    }
    if (state !== p.state) {
      throw new Error("OAuth state mismatch. Start a fresh login with `bb capcut login`.");
    }

    const tokenState = await this.exchangeCode(p, code);
    await this.store.save(tokenState);
    this.finishPending({ ok: true });
    return tokenState;
  }

  async getValidAccessToken(forceRefresh = false): Promise<string | null> {
    const current = await this.store.load();
    if (!current || !current.accessToken) return null;

    const needsRefresh =
      forceRefresh ||
      (typeof current.expiresAtMs === "number" && Date.now() + REFRESH_LEEWAY_MS >= current.expiresAtMs);

    if (!needsRefresh) {
      return current.accessToken;
    }

    if (!current.refreshToken) {
      return forceRefresh ? null : current.accessToken;
    }

    const refreshed = await this.refreshAccessToken(current);
    return refreshed?.accessToken ?? null;
  }

  async logout(): Promise<{ revoked: boolean }> {
    this.cancelPending("Logged out");
    const current = await this.store.load();
    let revoked = false;
    if (current) {
      const tokenToRevoke = current.refreshToken || current.accessToken;
      if (tokenToRevoke && current.clientId) {
        try {
          const body = new URLSearchParams({
            token: tokenToRevoke,
            client_id: current.clientId,
          });
          const res = await fetch(OAUTH_REVOKE_URL, {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: body.toString(),
          });
          revoked = res.ok;
        } catch (err) {
          this.log.warn(`CapCut token revoke failed (continuing local logout): ${String(err)}`);
        }
      }
      await this.store.save(null);
    }
    return { revoked };
  }

  private async handleCallbackRequest(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
    const p = this.pending;
    const reqUrl = new URL(req.url ?? "/", "http://127.0.0.1");

    if (reqUrl.pathname !== "/callback") {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    if (!p) {
      res.writeHead(400, { "content-type": "text/html; charset=utf-8" });
      res.end(renderCallbackHtml(false, "Login session expired. Return to BB and run `bb capcut login` again."));
      return;
    }

    const errParam = reqUrl.searchParams.get("error");
    if (errParam) {
      const desc = reqUrl.searchParams.get("error_description") ?? errParam;
      res.writeHead(400, { "content-type": "text/html; charset=utf-8" });
      res.end(renderCallbackHtml(false, `Authorization failed: ${desc}`));
      this.finishPending({ ok: false, error: `OAuth error: ${desc}` });
      return;
    }

    const code = reqUrl.searchParams.get("code");
    const state = reqUrl.searchParams.get("state");
    if (!code || !state || state !== p.state) {
      res.writeHead(400, { "content-type": "text/html; charset=utf-8" });
      res.end(renderCallbackHtml(false, "Invalid or mismatched OAuth state. Please retry `bb capcut login`."));
      return;
    }

    try {
      const tokenState = await this.exchangeCode(p, code);
      await this.store.save(tokenState);
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(renderCallbackHtml(true, "Your CapCut account is now connected to BB. You can close this tab."));
      this.finishPending({ ok: true });
      this.log.info("CapCut OAuth authorization completed successfully.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      res.writeHead(500, { "content-type": "text/html; charset=utf-8" });
      res.end(renderCallbackHtml(false, `Token exchange failed: ${msg}`));
      this.finishPending({ ok: false, error: msg });
      this.log.error(`CapCut OAuth token exchange failed: ${msg}`);
    }
  }

  private finishPending(result: { ok: boolean; error?: string }): void {
    const p = this.pending;
    if (!p) return;
    this.pending = null;
    clearTimeout(p.timer);
    setTimeout(() => {
      try {
        p.server.close();
      } catch {
        // ignore
      }
    }, 500).unref?.();
    if (!p.settled) {
      p.settled = true;
      p.resolveWait(result);
    }
  }

  private async registerClient(redirectUri: string): Promise<string> {
    const res = await fetch(OAUTH_REGISTER_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        client_name: "BB CapCut Plugin",
        redirect_uris: [redirectUri],
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      }),
    });

    const text = await res.text();
    let json: Record<string, unknown> = {};
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error(`CapCut OAuth client registration failed (${res.status}): ${text.slice(0, 200)}`);
    }

    if (!res.ok || typeof json.client_id !== "string") {
      const desc = typeof json.error_description === "string" ? json.error_description : text.slice(0, 200);
      throw new Error(`CapCut OAuth client registration failed (${res.status}): ${desc}`);
    }
    return json.client_id;
  }

  private async exchangeCode(pending: PendingLogin, code: string): Promise<CapCutOAuthState> {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: pending.redirectUri,
      client_id: pending.clientId,
      code_verifier: pending.codeVerifier,
      resource: CAPCUT_MCP_URL,
    });

    const res = await fetch(OAUTH_TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    const text = await res.text();
    let json: Record<string, unknown> = {};
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error(`CapCut token endpoint returned non-JSON (${res.status})`);
    }

    if (!res.ok || typeof json.access_token !== "string") {
      const desc =
        typeof json.error_description === "string"
          ? json.error_description
          : typeof json.error === "string"
            ? json.error
            : text.slice(0, 200);
      throw new Error(`Token exchange failed (${res.status}): ${desc}`);
    }

    const expiresIn = typeof json.expires_in === "number" ? json.expires_in : undefined;
    return {
      clientId: pending.clientId,
      accessToken: json.access_token,
      refreshToken: typeof json.refresh_token === "string" ? json.refresh_token : undefined,
      expiresAtMs: expiresIn ? Date.now() + expiresIn * 1000 : undefined,
      scope: typeof json.scope === "string" ? json.scope : OAUTH_SCOPE,
      tokenType: typeof json.token_type === "string" ? json.token_type : "Bearer",
      updatedAtMs: Date.now(),
    };
  }

  private async refreshAccessToken(current: CapCutOAuthState): Promise<CapCutOAuthState | null> {
    if (this.refreshInFlight) return this.refreshInFlight;

    this.refreshInFlight = (async () => {
      try {
        if (!current.refreshToken) return null;
        const body = new URLSearchParams({
          grant_type: "refresh_token",
          refresh_token: current.refreshToken,
          client_id: current.clientId,
          resource: CAPCUT_MCP_URL,
        });
        const res = await fetch(OAUTH_TOKEN_URL, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: body.toString(),
        });
        const text = await res.text();
        let json: Record<string, unknown> = {};
        try {
          json = JSON.parse(text) as Record<string, unknown>;
        } catch {
          this.log.warn(`CapCut refresh token response was non-JSON (${res.status})`);
          return null;
        }
        if (!res.ok || typeof json.access_token !== "string") {
          this.log.warn(`CapCut refresh token failed (${res.status}): ${String(json.error ?? "unknown")}`);
          return null;
        }
        const expiresIn = typeof json.expires_in === "number" ? json.expires_in : undefined;
        const updated: CapCutOAuthState = {
          clientId: current.clientId,
          accessToken: json.access_token,
          refreshToken: typeof json.refresh_token === "string" ? json.refresh_token : current.refreshToken,
          expiresAtMs: expiresIn ? Date.now() + expiresIn * 1000 : current.expiresAtMs,
          scope: typeof json.scope === "string" ? json.scope : current.scope,
          tokenType: typeof json.token_type === "string" ? json.token_type : current.tokenType,
          updatedAtMs: Date.now(),
        };
        await this.store.save(updated);
        return updated;
      } finally {
        this.refreshInFlight = null;
      }
    })();

    return this.refreshInFlight;
  }
}
