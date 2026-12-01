import { CAPCUT_MCP_URL, type CapCutOAuthManager } from "./oauth.js";

export interface McpToolDescriptor {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
  outputSchema?: Record<string, unknown>;
  _meta?: Record<string, unknown>;
}

interface JsonRpcResponse {
  jsonrpc?: string;
  id?: number | string | null;
  result?: unknown;
  error?: { code?: number; message?: string; data?: unknown };
}

export class CapCutMcpError extends Error {
  constructor(
    message: string,
    readonly code: "auth_required" | "http_error" | "rpc_error" | "parse_error",
    readonly status?: number,
  ) {
    super(message);
    this.name = "CapCutMcpError";
  }
}

const TOOLS_CACHE_TTL_MS = 10 * 60_000;

function parseSseOrJson(text: string, contentType: string): JsonRpcResponse {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new CapCutMcpError("Empty response from CapCut MCP server", "parse_error");
  }

  if (contentType.includes("text/event-stream") || trimmed.startsWith("event:") || trimmed.startsWith("data:")) {
    const messages: JsonRpcResponse[] = [];
    for (const line of trimmed.split(/\r?\n/)) {
      if (line.startsWith("data:")) {
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          messages.push(JSON.parse(payload) as JsonRpcResponse);
        } catch {
          // ignore non-JSON event chunks
        }
      }
    }
    const rpcReply = [...messages].reverse().find((m) => "result" in m || "error" in m);
    if (rpcReply) return rpcReply;
    if (messages.length > 0) return messages[messages.length - 1]!;
    throw new CapCutMcpError("CapCut MCP SSE stream contained no JSON-RPC payload", "parse_error");
  }

  try {
    return JSON.parse(trimmed) as JsonRpcResponse;
  } catch {
    throw new CapCutMcpError(`CapCut MCP returned non-JSON response: ${trimmed.slice(0, 200)}`, "parse_error");
  }
}

export class CapCutMcpClient {
  private nextId = 1;
  private cachedTools: { tools: McpToolDescriptor[]; fetchedAtMs: number } | null = null;

  constructor(private readonly oauth: CapCutOAuthManager) {}

  async listTools(options?: { forceRefresh?: boolean; signal?: AbortSignal }): Promise<McpToolDescriptor[]> {
    const now = Date.now();
    if (!options?.forceRefresh && this.cachedTools && now - this.cachedTools.fetchedAtMs < TOOLS_CACHE_TTL_MS) {
      return this.cachedTools.tools;
    }

    const result = (await this.rpc("tools/list", {}, { allowAnonymous: true, signal: options?.signal })) as {
      tools?: McpToolDescriptor[];
    };
    const tools = Array.isArray(result?.tools) ? result.tools : [];
    this.cachedTools = { tools, fetchedAtMs: now };
    return tools;
  }

  async getToolSchema(name: string, signal?: AbortSignal): Promise<McpToolDescriptor | null> {
    const tools = await this.listTools({ signal });
    return tools.find((t) => t.name === name) ?? null;
  }

  async callTool(
    name: string,
    args: Record<string, unknown>,
    options?: { allowAnonymous?: boolean; signal?: AbortSignal },
  ): Promise<unknown> {
    return this.rpc(
      "tools/call",
      { name, arguments: args },
      { allowAnonymous: options?.allowAnonymous ?? false, signal: options?.signal },
    );
  }

  private async rpc(
    method: string,
    params: Record<string, unknown>,
    options: { allowAnonymous: boolean; signal?: AbortSignal },
  ): Promise<unknown> {
    const token = await this.oauth.getValidAccessToken(false);
    if (!token && !options.allowAnonymous) {
      throw new CapCutMcpError(
        "CapCut account is not connected. Run `bb capcut login` first.",
        "auth_required",
        401,
      );
    }

    const attempt = async (accessToken: string | null) => {
      const headers: Record<string, string> = {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      };
      if (accessToken) {
        headers.authorization = `Bearer ${accessToken}`;
      }

      const res = await fetch(CAPCUT_MCP_URL, {
        method: "POST",
        headers,
        signal: options.signal,
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: this.nextId++,
          method,
          params,
        }),
      });

      const contentType = res.headers.get("content-type") ?? "";
      const bodyText = await res.text();
      return { res, contentType, bodyText };
    };

    let response = await attempt(token);

    if (response.res.status === 401 && token) {
      const refreshedToken = await this.oauth.getValidAccessToken(true);
      if (refreshedToken) {
        response = await attempt(refreshedToken);
      }
    }

    if (response.res.status === 401 || response.res.status === 403) {
      throw new CapCutMcpError(
        "CapCut authorization expired or required. Run `bb capcut login` to reconnect.",
        "auth_required",
        response.res.status,
      );
    }

    if (!response.res.ok) {
      throw new CapCutMcpError(
        `CapCut MCP HTTP ${response.res.status}: ${response.bodyText.slice(0, 300)}`,
        "http_error",
        response.res.status,
      );
    }

    const parsed = parseSseOrJson(response.bodyText, response.contentType);
    if (parsed.error) {
      const msg = parsed.error.message ?? "Unknown MCP error";
      if (/unauth|login|oauth|token/i.test(msg)) {
        throw new CapCutMcpError(msg, "auth_required");
      }
      throw new CapCutMcpError(`CapCut MCP error (${parsed.error.code ?? "unknown"}): ${msg}`, "rpc_error");
    }

    return parsed.result;
  }
}
