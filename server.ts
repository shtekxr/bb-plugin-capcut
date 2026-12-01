import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  PLUGIN_CLI_OUTPUT_MAX_BYTES,
  PluginCliError,
  cliCommand,
  defineCli,
  defineRpcContract,
  experimental_PluginRpcRefusal,
  type BbPluginApi,
} from "@get-bb/plugin-sdk";
import { z } from "zod";
import { CapCutMcpClient, CapCutMcpError } from "./src/mcp.js";
import { CapCutOAuthManager, type CapCutOAuthState } from "./src/oauth.js";

const PLUGIN_ROOT = path.dirname(fileURLToPath(import.meta.url));
const VENDOR_SKILLS_DIR = path.join(PLUGIN_ROOT, "vendor", "capcut-skills");
const SAFE_OUTPUT_LIMIT = Math.min(PLUGIN_CLI_OUTPUT_MAX_BYTES - 16_384, 512_000);

const CARD_TOOLS = new Set([
  "prepare_for_image_generation",
  "prepare_for_video_generation",
  "billing_confirmation",
  "templates_preview_v2",
  "generation_result",
  "video_preview",
  "background_music",
  "editing_plan",
  "capcut_get_profile",
]);

export const rpcContract = defineRpcContract({
  getCard: {
    input: z.object({ id: z.string().min(1).max(64) }).strict(),
    output: z.object({
      id: z.string(),
      kind: z.string(),
      toolName: z.string(),
      payload: z.unknown(),
      createdAt: z.number(),
    }),
  },
  estimateCredits: {
    input: z
      .object({
        mediaType: z.enum(["image", "video"]),
        generateId: z.string().optional(),
        prompt: z.string(),
        model: z.string(),
        resolution: z.string(),
        ratio: z.string(),
        count: z.number().int().min(1).max(8),
        quality: z.string().optional(),
        durationMs: z.number().int().optional(),
        referenceMode: z.string().optional(),
      })
      .strict(),
    output: z.object({
      estimatedCredits: z.number().nullable(),
      originalCredits: z.number().nullable(),
      insufficientCredits: z.boolean(),
      creditsLabel: z.string().nullable(),
      raw: z.unknown().optional(),
    }),
  },
  getStatus: {
    input: z.null(),
    output: z.object({
      connected: z.boolean(),
      hasRefreshToken: z.boolean(),
      expiresAt: z.string().nullable(),
      pendingLogin: z
        .object({
          authorizationUrl: z.string(),
          redirectUri: z.string(),
          expiresAt: z.string().nullable(),
        })
        .nullable(),
    }),
  },
  startLogin: {
    input: z.null(),
    output: z.object({
      authorizationUrl: z.string(),
      redirectUri: z.string(),
      expiresAt: z.string(),
    }),
  },
  logout: {
    input: z.null(),
    output: z.object({
      ok: z.boolean(),
      revoked: z.boolean(),
    }),
  },
});

function truncateOutput(text: string): string {
  const bytes = Buffer.byteLength(text, "utf8");
  if (bytes <= SAFE_OUTPUT_LIMIT) return text;
  const sliced = Buffer.from(text, "utf8").subarray(0, SAFE_OUTPUT_LIMIT).toString("utf8");
  return `${sliced}\n\n...[truncated ${bytes - SAFE_OUTPUT_LIMIT} bytes]`;
}

function parseFrontmatterDescription(markdown: string): string {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return "";
  const descLine = match[1]!.split(/\r?\n/).find((l) => l.startsWith("description:"));
  if (!descLine) return "";
  return descLine.replace(/^description:\s*/, "").replace(/^["']|["']$/g, "").trim();
}

async function listBundledGuides(): Promise<Array<{ topic: string; description: string; dir: string }>> {
  let entries: string[] = [];
  try {
    entries = await fs.readdir(VENDOR_SKILLS_DIR);
  } catch {
    return [];
  }
  const guides: Array<{ topic: string; description: string; dir: string }> = [];
  for (const entry of entries.sort()) {
    const dir = path.join(VENDOR_SKILLS_DIR, entry);
    const skillPath = path.join(dir, "SKILL.md");
    try {
      const content = await fs.readFile(skillPath, "utf8");
      guides.push({
        topic: entry,
        description: parseFrontmatterDescription(content),
        dir,
      });
    } catch {
      // ignore non-skill directories
    }
  }
  return guides;
}

function handleMcpError(err: unknown): never {
  if (err instanceof CapCutMcpError) {
    throw new PluginCliError(err.message, {
      code: err.code,
      hint:
        err.code === "auth_required"
          ? "Run `bb capcut login` and authorize your CapCut account in the browser."
          : undefined,
    });
  }
  throw new PluginCliError(err instanceof Error ? err.message : String(err), {
    code: "capcut_error",
  });
}

function extractCardPayload(toolName: string, result: unknown): { kind: string; payload: unknown } | null {
  if (!result || typeof result !== "object") return null;
  const obj = result as Record<string, unknown>;
  const sc = obj.structuredContent;
  if (sc && typeof sc === "object") {
    const scObj = sc as Record<string, unknown>;
    const explicitKind = typeof scObj.kind === "string" ? scObj.kind : null;
    if (explicitKind) return { kind: explicitKind, payload: scObj };
    if (Array.isArray(scObj.templates)) return { kind: "templates_preview", payload: scObj };
    return { kind: toolName, payload: scObj };
  }
  if (CARD_TOOLS.has(toolName)) {
    return { kind: toolName, payload: obj };
  }
  return null;
}

export default async function plugin(bb: BbPluginApi) {
  const db = bb.storage.database();
  bb.storage.migrate(db, [
    `CREATE TABLE IF NOT EXISTS capcut_cards (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      tool_name TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_capcut_cards_created ON capcut_cards(created_at DESC)`,
  ]);

  function saveCard(toolName: string, kind: string, payload: unknown): string {
    const id = `cc_${crypto.randomBytes(5).toString("hex")}`;
    const now = Date.now();
    db.prepare(
      `INSERT INTO capcut_cards (id, kind, tool_name, payload_json, created_at) VALUES (?, ?, ?, ?, ?)`,
    ).run(id, kind, toolName, JSON.stringify(payload), now);

    // Keep storage bounded to latest 300 cards.
    db.prepare(
      `DELETE FROM capcut_cards WHERE id NOT IN (SELECT id FROM capcut_cards ORDER BY created_at DESC LIMIT 300)`,
    ).run();

    return id;
  }

  function loadCard(id: string): {
    id: string;
    kind: string;
    toolName: string;
    payload: unknown;
    createdAt: number;
  } | null {
    const row = db
      .prepare(`SELECT id, kind, tool_name, payload_json, created_at FROM capcut_cards WHERE id = ?`)
      .get(id) as
      | { id: string; kind: string; tool_name: string; payload_json: string; created_at: number }
      | undefined;
    if (!row) return null;
    try {
      return {
        id: row.id,
        kind: row.kind,
        toolName: row.tool_name,
        payload: JSON.parse(row.payload_json),
        createdAt: row.created_at,
      };
    } catch {
      return null;
    }
  }

  const settings = bb.settings.define({
    oauthSessionJson: {
      type: "string",
      label: "CapCut OAuth Session (managed by `bb capcut login`)",
      secret: true,
    },
  });

  const store = {
    async load(): Promise<CapCutOAuthState | null> {
      const { oauthSessionJson } = await settings.get();
      if (!oauthSessionJson) return null;
      try {
        const parsed = JSON.parse(oauthSessionJson) as CapCutOAuthState;
        if (typeof parsed?.accessToken === "string" && typeof parsed?.clientId === "string") {
          return parsed;
        }
        return null;
      } catch {
        return null;
      }
    },
    async save(state: CapCutOAuthState | null): Promise<void> {
      await settings.experimental_set({
        oauthSessionJson: state ? JSON.stringify(state) : null,
      });
    },
  };

  const oauth = new CapCutOAuthManager(store, bb.log);
  const mcp = new CapCutMcpClient(oauth);

  bb.onDispose(() => {
    oauth.dispose();
  });

  bb.rpc.register(rpcContract, {
    getCard({ id }) {
      const card = loadCard(id);
      if (!card) {
        throw new experimental_PluginRpcRefusal({
          code: "not_found",
          message: `CapCut card ${id} not found`,
        });
      }
      return card;
    },

    async estimateCredits(input) {
      const parameters: Record<string, unknown> = {
        prompt: input.prompt,
        model: input.model,
        resolution: input.resolution,
        ratio: input.ratio,
        count: input.count,
      };
      if (input.quality) parameters.quality = input.quality;
      if (typeof input.durationMs === "number") parameters.duration_ms = input.durationMs;
      if (input.referenceMode) parameters.reference_mode = input.referenceMode;

      const args: Record<string, unknown> = {
        media_type: input.mediaType,
        parameters,
        reference_assets: [],
        platform: "desktop",
        OSName: "mac",
      };
      if (input.generateId) args.generate_id = input.generateId;

      try {
        const result = (await mcp.callTool("capcut_estimate_generation_credits", args)) as Record<string, unknown>;
        const sc = (result?.structuredContent ?? result) as Record<string, unknown>;
        const est = (sc?.credit_estimate ?? sc) as Record<string, unknown>;
        return {
          estimatedCredits: typeof est?.estimated_credits === "number" ? est.estimated_credits : null,
          originalCredits: typeof est?.original_credits === "number" ? est.original_credits : null,
          insufficientCredits: Boolean(est?.insufficient_credits),
          creditsLabel: typeof est?.credits_label === "string" ? est.credits_label : null,
          raw: sc,
        };
      } catch (err) {
        throw new experimental_PluginRpcRefusal({
          code: "invalid",
          message: err instanceof Error ? err.message : String(err),
        });
      }
    },

    async getStatus() {
      const state = await oauth.getState();
      const pending = oauth.getPendingSummary();
      return {
        connected: Boolean(state?.accessToken),
        hasRefreshToken: Boolean(state?.refreshToken),
        expiresAt: state?.expiresAtMs ? new Date(state.expiresAtMs).toISOString() : null,
        pendingLogin: pending.active
          ? {
              authorizationUrl: pending.authorizationUrl!,
              redirectUri: pending.redirectUri!,
              expiresAt: pending.expiresAtMs ? new Date(pending.expiresAtMs).toISOString() : null,
            }
          : null,
      };
    },

    async startLogin() {
      const started = await oauth.startLogin(600_000);
      return {
        authorizationUrl: started.authorizationUrl,
        redirectUri: started.redirectUri,
        expiresAt: new Date(started.expiresAtMs).toISOString(),
      };
    },

    async logout() {
      const result = await oauth.logout();
      return { ok: true, revoked: result.revoked };
    },
  });

  bb.cli.register(
    defineCli({
      name: "capcut",
      summary: "CapCut MCP client (OAuth login, interactive chat cards, on-demand tools, and workflow guides)",
      commands: {
        status: cliCommand({
          summary: "Check CapCut OAuth connection status",
          options: {
            verify: {
              type: "boolean",
              description: "Call `capcut_get_profile` to verify live token validity",
            },
            json: { type: "boolean", description: "Emit machine-readable JSON" },
          },
          async run({ options }, ctx) {
            const state = await oauth.getState();
            const pending = oauth.getPendingSummary();
            const connected = Boolean(state?.accessToken);
            let profile: unknown = null;
            let verifyError: string | null = null;

            if (options.verify && connected) {
              try {
                profile = await mcp.callTool("capcut_get_profile", { OSName: "mac" }, { signal: ctx.signal });
              } catch (err) {
                verifyError = err instanceof Error ? err.message : String(err);
              }
            }

            const payload = {
              connected,
              hasRefreshToken: Boolean(state?.refreshToken),
              expiresAt: state?.expiresAtMs ? new Date(state.expiresAtMs).toISOString() : null,
              pendingLogin: pending.active
                ? {
                    authorizationUrl: pending.authorizationUrl,
                    redirectUri: pending.redirectUri,
                    expiresAt: pending.expiresAtMs ? new Date(pending.expiresAtMs).toISOString() : null,
                  }
                : null,
              ...(options.verify ? { verified: verifyError === null && connected, profile, verifyError } : {}),
            };

            if (options.json) {
              return { exitCode: 0, stdout: JSON.stringify(payload, null, 2) };
            }

            const lines = [
              `Connected: ${connected ? "yes" : "no"}`,
              ...(state?.expiresAtMs ? [`Token expires: ${new Date(state.expiresAtMs).toISOString()}`] : []),
              ...(state ? [`Refresh token: ${state.refreshToken ? "present" : "absent"}`] : []),
              ...(pending.active ? [`Pending login: active (${pending.redirectUri})`] : []),
              ...(options.verify
                ? [verifyError ? `Live check failed: ${verifyError}` : `Live profile check: OK`]
                : []),
              ...(!connected ? ["Next step: run `bb capcut login` to connect your CapCut account."] : []),
            ];
            return { exitCode: 0, stdout: lines.join("\n") };
          },
        }),

        login: cliCommand({
          summary: "Start CapCut OAuth 2.0 + PKCE login and return the authorization URL",
          options: {
            wait: {
              type: "boolean",
              description: "Wait for the browser OAuth callback to complete before exiting",
            },
            timeout: {
              type: "duration",
              defaultUnit: "s",
              description: "How long to keep the OAuth callback listener open (default 600s)",
            },
            json: { type: "boolean", description: "Emit machine-readable JSON" },
          },
          async run({ options }, ctx) {
            const timeoutMs = typeof options.timeout === "number" ? options.timeout : 600_000;
            const started = await oauth.startLogin(timeoutMs);

            if (options.wait) {
              const abortPromise = new Promise<{ ok: boolean; error?: string }>((resolve) => {
                if (ctx.signal?.aborted) {
                  resolve({ ok: false, error: "Command aborted" });
                  return;
                }
                ctx.signal?.addEventListener("abort", () => resolve({ ok: false, error: "Command aborted" }), {
                  once: true,
                });
              });
              const result = await Promise.race([started.waitPromise, abortPromise]);
              if (!result.ok) {
                throw new PluginCliError(result.error ?? "CapCut login did not complete", {
                  code: "oauth_incomplete",
                });
              }
              const donePayload = { ok: true, connected: true };
              return {
                exitCode: 0,
                stdout: options.json
                  ? JSON.stringify(donePayload, null, 2)
                  : "CapCut authorization completed and saved.",
              };
            }

            const payload = {
              status: "authorization_required",
              authorizationUrl: started.authorizationUrl,
              redirectUri: started.redirectUri,
              expiresAt: new Date(started.expiresAtMs).toISOString(),
              remoteHint:
                "If authorizing from another device where 127.0.0.1 cannot reach this Mac, copy the final callback URL and run `bb capcut login-complete \"<callback-url>\"`.",
            };

            if (options.json) {
              return { exitCode: 0, stdout: JSON.stringify(payload, null, 2) };
            }

            return {
              exitCode: 0,
              stdout: [
                "Open this URL in your browser to connect CapCut:",
                started.authorizationUrl,
                "",
                `Local callback listener is running at ${started.redirectUri} (until ${new Date(started.expiresAtMs).toISOString()}).`,
                "On this Mac, authorization completes automatically after you approve.",
                'On another device, copy the redirected callback URL and run: bb capcut login-complete "<callback-url>"',
              ].join("\n"),
            };
          },
        }),

        "login-complete": cliCommand({
          summary: "Finish a pending CapCut login by pasting the redirected callback URL",
          positionals: [
            {
              name: "callbackUrl",
              description: "Full callback URL containing ?code=...&state=...",
              required: true,
            },
          ],
          options: {
            json: { type: "boolean", description: "Emit machine-readable JSON" },
          },
          async run({ positionals, options }) {
            try {
              const saved = await oauth.completeFromCallbackUrl(positionals.callbackUrl);
              const payload = {
                ok: true,
                connected: true,
                expiresAt: saved.expiresAtMs ? new Date(saved.expiresAtMs).toISOString() : null,
              };
              return {
                exitCode: 0,
                stdout: options.json
                  ? JSON.stringify(payload, null, 2)
                  : "CapCut authorization completed and saved.",
              };
            } catch (err) {
              throw new PluginCliError(err instanceof Error ? err.message : String(err), {
                code: "oauth_complete_failed",
              });
            }
          },
        }),

        logout: cliCommand({
          summary: "Revoke and clear the stored CapCut OAuth session",
          options: {
            json: { type: "boolean", description: "Emit machine-readable JSON" },
          },
          async run({ options }) {
            const result = await oauth.logout();
            return {
              exitCode: 0,
              stdout: options.json
                ? JSON.stringify({ ok: true, ...result }, null, 2)
                : `CapCut session cleared (remote revoke: ${result.revoked ? "yes" : "no"}).`,
            };
          },
        }),

        tools: cliCommand({
          summary: "List CapCut MCP tools on demand (optionally filtered by keyword)",
          options: {
            filter: { type: "string", description: "Case-insensitive substring filter on tool name or description" },
            refresh: { type: "boolean", description: "Bypass cached tool catalog and fetch fresh list" },
            json: { type: "boolean", description: "Emit machine-readable JSON" },
          },
          async run({ options }, ctx) {
            try {
              const all = await mcp.listTools({ forceRefresh: options.refresh, signal: ctx.signal });
              const needle = options.filter?.trim().toLowerCase();
              const filtered = needle
                ? all.filter(
                    (t) =>
                      t.name.toLowerCase().includes(needle) ||
                      (t.description ?? "").toLowerCase().includes(needle),
                  )
                : all;

              const items = filtered.map((t) => ({
                name: t.name,
                summary: (t.description ?? "").split(/\r?\n/)[0]?.slice(0, 140) ?? "",
              }));

              if (options.json) {
                return { exitCode: 0, stdout: JSON.stringify({ total: items.length, tools: items }, null, 2) };
              }

              const lines = [
                `CapCut MCP tools (${items.length}/${all.length}):`,
                ...items.map((t) => `  - ${t.name}: ${t.summary}`),
                "",
                "Use `bb capcut schema <tool>` to inspect full parameters before calling.",
              ];
              return { exitCode: 0, stdout: lines.join("\n") };
            } catch (err) {
              handleMcpError(err);
            }
          },
        }),

        schema: cliCommand({
          summary: "Show full inputSchema and description for one CapCut MCP tool",
          positionals: [{ name: "tool", description: "Exact CapCut MCP tool name", required: true }],
          options: {
            json: { type: "boolean", description: "Emit machine-readable JSON" },
          },
          async run({ positionals }, ctx) {
            try {
              const descriptor = await mcp.getToolSchema(positionals.tool, ctx.signal);
              if (!descriptor) {
                throw new PluginCliError(`Unknown CapCut tool: ${positionals.tool}`, {
                  code: "tool_not_found",
                  hint: "Run `bb capcut tools` to list available CapCut MCP tools.",
                });
              }
              return {
                exitCode: 0,
                stdout: truncateOutput(JSON.stringify(descriptor, null, 2)),
              };
            } catch (err) {
              if (err instanceof PluginCliError) throw err;
              handleMcpError(err);
            }
          },
        }),

        call: cliCommand({
          summary: "Call a CapCut MCP tool with JSON arguments (auto-generates interactive ::capcut-card directive for UI tools)",
          positionals: [{ name: "tool", description: "Exact CapCut MCP tool name", required: true }],
          options: {
            args: { type: "string", description: "JSON object of tool arguments (default '{}')" },
            "args-file": { type: "string", description: "Path on the server host to a JSON file of arguments" },
            anonymous: { type: "boolean", description: "Allow unauthenticated call for public tools" },
            json: { type: "boolean", description: "Emit machine-readable JSON" },
          },
          async run({ positionals, options }, ctx) {
            let parsedArgs: Record<string, unknown> = {};
            const rawJson = options["args-file"]
              ? await fs.readFile(options["args-file"], "utf8")
              : options.args;

            if (rawJson && rawJson.trim()) {
              let parsed: unknown;
              try {
                parsed = JSON.parse(rawJson);
              } catch (err) {
                throw new PluginCliError(`Invalid JSON in --args: ${String(err)}`, {
                  code: "invalid_args_json",
                });
              }
              if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
                throw new PluginCliError("--args must be a JSON object", { code: "invalid_args_type" });
              }
              parsedArgs = parsed as Record<string, unknown>;
            }

            try {
              const result = await mcp.callTool(positionals.tool, parsedArgs, {
                allowAnonymous: options.anonymous,
                signal: ctx.signal,
              });

              let cardId: string | undefined;
              let previewDirective: string | undefined;
              if (CARD_TOOLS.has(positionals.tool)) {
                const extracted = extractCardPayload(positionals.tool, result);
                if (extracted) {
                  cardId = saveCard(positionals.tool, extracted.kind, extracted.payload);
                  previewDirective = `::capcut-card{id="${cardId}"}`;
                }
              }

              const output =
                previewDirective && result && typeof result === "object"
                  ? {
                      cardId,
                      previewDirective,
                      ...(result as Record<string, unknown>),
                    }
                  : result;

              return {
                exitCode: 0,
                stdout: truncateOutput(JSON.stringify(output, null, 2)),
              };
            } catch (err) {
              handleMcpError(err);
            }
          },
        }),

        interact: cliCommand({
          summary: "Show an interactive CapCut form in the thread composer (generation params, billing confirmation, or editing plan)",
          positionals: [{ name: "cardId", description: "Card ID returned by `bb capcut call` (e.g. cc_...)", required: true }],
          options: {
            "thread-id": { type: "string", description: "Target BB thread ID (defaults to current thread)" },
            timeout: { type: "duration", defaultUnit: "s", description: "Form timeout (default 600s)" },
            json: { type: "boolean", description: "Emit machine-readable JSON" },
          },
          async run({ positionals, options }, ctx) {
            const threadId = options["thread-id"] || ctx.threadId;
            if (!threadId) {
              throw new PluginCliError("Missing thread ID for interactive form", {
                code: "missing_thread_id",
                hint: "Run inside a BB thread or pass `--thread-id <thr_...>`.",
              });
            }

            const card = loadCard(positionals.cardId);
            if (!card) {
              throw new PluginCliError(`Unknown CapCut card ID: ${positionals.cardId}`, {
                code: "card_not_found",
              });
            }

            const isParams =
              card.kind === "image_generation_parameters" || card.kind === "video_generation_parameters";
            const rendererId = isParams ? "capcut-params" : "capcut-confirm";
            const title =
              card.kind === "image_generation_parameters"
                ? "CapCut Image Generation"
                : card.kind === "video_generation_parameters"
                  ? "CapCut Video Generation"
                  : card.kind === "editing_plan"
                    ? "CapCut Editing Plan"
                    : "CapCut Confirmation";

            const timeoutMs = typeof options.timeout === "number" ? options.timeout : 600_000;
            const res = await bb.ui.requestInput(
              {
                threadId,
                rendererId,
                title,
                payload: { cardId: card.id, kind: card.kind, toolName: card.toolName },
                timeoutMs,
              },
              { signal: ctx.signal },
            );

            return {
              exitCode: 0,
              stdout: JSON.stringify(res, null, 2),
            };
          },
        }),

        guide: cliCommand({
          summary: "List or read bundled CapCut workflow guides and locate their scripts on demand",
          positionals: [
            {
              name: "topic",
              description: "Guide name (omit to list all 9 CapCut guides)",
              required: false,
            },
          ],
          options: {
            path: { type: "boolean", description: "Print only the directory path for the guide and its scripts" },
            json: { type: "boolean", description: "Emit machine-readable JSON" },
          },
          async run({ positionals, options }) {
            const guides = await listBundledGuides();
            if (!positionals.topic) {
              if (options.json) {
                return { exitCode: 0, stdout: JSON.stringify({ guides }, null, 2) };
              }
              const lines = [
                `Bundled CapCut workflow guides (${guides.length}):`,
                ...guides.map((g) => `  - ${g.topic}: ${g.description}`),
                "",
                "Run `bb capcut guide <topic>` to read a guide or `bb capcut guide <topic> --path` to locate its helper scripts.",
              ];
              return { exitCode: 0, stdout: lines.join("\n") };
            }

            const found = guides.find((g) => g.topic === positionals.topic);
            if (!found) {
              throw new PluginCliError(`Unknown CapCut guide: ${positionals.topic}`, {
                code: "guide_not_found",
                hint: `Available guides: ${guides.map((g) => g.topic).join(", ")}`,
              });
            }

            if (options.path) {
              return {
                exitCode: 0,
                stdout: options.json ? JSON.stringify({ topic: found.topic, dir: found.dir }) : found.dir,
              };
            }

            const content = await fs.readFile(path.join(found.dir, "SKILL.md"), "utf8");
            if (options.json) {
              return {
                exitCode: 0,
                stdout: truncateOutput(JSON.stringify({ topic: found.topic, dir: found.dir, content }, null, 2)),
              };
            }
            return {
              exitCode: 0,
              stdout: truncateOutput(`# Guide directory: ${found.dir}\n\n${content}`),
            };
          },
        }),
      },
    }),
  );
}
