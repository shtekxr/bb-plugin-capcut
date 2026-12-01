import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  definePluginApp,
  useBbNavigate,
  useComposer,
  useRpc,
  type PluginMessageDirectiveProps,
  type PluginPendingInteractionProps,
} from "@get-bb/plugin-sdk/app";
import type { rpcContract } from "./server";

/* ---------- Shared lightweight styling ---------- */

const styles = {
  card: {
    border: "1px solid var(--border, rgba(148,163,184,0.28))",
    borderRadius: 12,
    background: "var(--card, rgba(15,23,42,0.55))",
    color: "var(--foreground, #f8fafc)",
    padding: 14,
    marginTop: 8,
    marginBottom: 8,
    fontFamily: "inherit",
    fontSize: 13,
    lineHeight: 1.45,
  } as React.CSSProperties,
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 10,
    flexWrap: "wrap",
  } as React.CSSProperties,
  badge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    fontSize: 11,
    fontWeight: 600,
    padding: "2px 8px",
    borderRadius: 999,
    background: "rgba(56, 189, 248, 0.14)",
    color: "#38bdf8",
    border: "1px solid rgba(56, 189, 248, 0.28)",
  } as React.CSSProperties,
  proBadge: {
    fontSize: 10,
    fontWeight: 600,
    padding: "1px 5px",
    borderRadius: 6,
    background: "rgba(250, 204, 21, 0.16)",
    color: "#eab308",
    marginLeft: 4,
  } as React.CSSProperties,
  muted: {
    color: "var(--muted-foreground, #94a3b8)",
    fontSize: 12,
  } as React.CSSProperties,
  sectionLabel: {
    fontSize: 11,
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    color: "var(--muted-foreground, #94a3b8)",
    marginBottom: 5,
  } as React.CSSProperties,
  chipRow: {
    display: "flex",
    flexWrap: "wrap",
    gap: 6,
  } as React.CSSProperties,
  chip: (active: boolean): React.CSSProperties => ({
    padding: "4px 10px",
    borderRadius: 8,
    fontSize: 12,
    fontWeight: active ? 600 : 500,
    cursor: "pointer",
    border: active
      ? "1px solid var(--primary, #38bdf8)"
      : "1px solid var(--border, rgba(148,163,184,0.28))",
    background: active ? "rgba(56, 189, 248, 0.18)" : "transparent",
    color: "var(--foreground, inherit)",
    transition: "all 120ms ease",
  }),
  buttonPrimary: {
    padding: "7px 14px",
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
    border: "none",
    background: "var(--primary, #0ea5e9)",
    color: "var(--primary-foreground, #ffffff)",
  } as React.CSSProperties,
  buttonSecondary: {
    padding: "6px 12px",
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 500,
    cursor: "pointer",
    border: "1px solid var(--border, rgba(148,163,184,0.3))",
    background: "transparent",
    color: "var(--foreground, inherit)",
  } as React.CSSProperties,
  textarea: {
    width: "100%",
    boxSizing: "border-box",
    padding: "8px 10px",
    borderRadius: 8,
    border: "1px solid var(--border, rgba(148,163,184,0.28))",
    background: "var(--background, rgba(15,23,42,0.35))",
    color: "var(--foreground, inherit)",
    fontSize: 12,
    fontFamily: "inherit",
    resize: "vertical",
    minHeight: 54,
  } as React.CSSProperties,
};

/* ---------- Helper types ---------- */

interface CapCutModelOption {
  id: string;
  label: string;
  description?: string;
  ratios?: string[];
  resolutions?: string[];
  qualities?: string[];
  default_ratio?: string;
  default_resolution?: string;
  default_quality?: string;
  default_duration_ms?: number;
  min_duration_ms?: number;
  max_duration_ms?: number;
  membership?: {
    model?: { kind?: string; label?: string };
    resolutions?: Record<string, { kind?: string; label?: string }>;
    qualities?: Record<string, { kind?: string; label?: string }>;
  };
}

interface CapCutParamsPayload {
  kind: "image_generation_parameters" | "video_generation_parameters";
  card_id?: string;
  generate_id?: string;
  prompt?: string;
  action_label?: string;
  models?: CapCutModelOption[];
  selection?: {
    model?: string;
    prompt?: string;
    ratio?: string;
    resolution?: string;
    quality?: string;
    count?: number;
    duration_ms?: number;
    reference_mode?: string;
  };
  credit_estimate?: {
    estimated_credits?: number;
    original_credits?: number;
    insufficient_credits?: boolean;
    credits_label?: string;
  };
}

interface CapCutTemplateItem {
  template_id: string;
  short_title?: string;
  title?: string;
  cover_url?: string;
  cover_urls?: { small?: string; medium?: string; large?: string };
  video_dynamic_cover_url?: string;
  video_url?: string;
  duration?: number;
  fragment_count?: number;
  usage_amount?: number;
  like_count?: number;
  page_url?: string;
  author?: { name?: string; avatar_url?: string };
}

function formatDurationMs(ms?: number): string {
  if (!ms || ms <= 0) return "";
  const totalSec = Math.round(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return min > 0 ? `${min}:${String(sec).padStart(2, "0")}` : `${sec}s`;
}

function formatCount(n?: number): string {
  if (typeof n !== "number") return "";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

/* ---------- 1. Generation Parameters Widget (Image & Video) ---------- */

function GenerationParamsWidget({
  payload,
  mode,
  onSubmit,
  onCancel,
}: {
  payload: CapCutParamsPayload;
  mode: "directive" | "interaction";
  onSubmit?: (value: Record<string, unknown>) => void;
  onCancel?: () => void;
}) {
  const rpc = useRpc<typeof rpcContract>();
  const composer = useComposer();
  const isVideo = payload.kind === "video_generation_parameters";
  const models = payload.models ?? [];

  const initialModelId = payload.selection?.model ?? models[0]?.id ?? "";
  const [modelId, setModelId] = useState(initialModelId);
  const [prompt, setPrompt] = useState(payload.selection?.prompt ?? payload.prompt ?? "");
  const [ratio, setRatio] = useState(payload.selection?.ratio ?? "16:9");
  const [resolution, setResolution] = useState(payload.selection?.resolution ?? (isVideo ? "720p" : "2K"));
  const [quality, setQuality] = useState(payload.selection?.quality ?? "");
  const [count, setCount] = useState(payload.selection?.count ?? 1);
  const [durationMs, setDurationMs] = useState(payload.selection?.duration_ms ?? 5000);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const [estimate, setEstimate] = useState<{
    credits: number | null;
    insufficient: boolean;
    loading: boolean;
    error: string | null;
  }>({
    credits: typeof payload.credit_estimate?.estimated_credits === "number" ? payload.credit_estimate.estimated_credits : null,
    insufficient: Boolean(payload.credit_estimate?.insufficient_credits),
    loading: false,
    error: null,
  });

  const activeModel = useMemo(
    () => models.find((m) => m.id === modelId) ?? models[0],
    [models, modelId],
  );

  // Sync valid options when switching model
  function selectModel(next: CapCutModelOption) {
    setModelId(next.id);
    if (next.ratios?.length && !next.ratios.includes(ratio)) {
      setRatio(next.default_ratio ?? next.ratios[0]!);
    }
    if (next.resolutions?.length && !next.resolutions.includes(resolution)) {
      setResolution(next.default_resolution ?? next.resolutions[0]!);
    }
    if (next.qualities?.length) {
      if (!next.qualities.includes(quality)) {
        setQuality(next.default_quality ?? next.qualities[0]!);
      }
    } else {
      setQuality("");
    }
    if (isVideo && next.default_duration_ms) {
      const min = next.min_duration_ms ?? 4000;
      const max = next.max_duration_ms ?? 15000;
      if (durationMs < min || durationMs > max) {
        setDurationMs(next.default_duration_ms);
      }
    }
  }

  // Live credit re-estimation on parameter changes
  const firstRenderRef = useRef(true);
  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    if (!modelId) return;
    let cancelled = false;
    setEstimate((prev) => ({ ...prev, loading: true, error: null }));
    const timer = setTimeout(() => {
      void rpc
        .call("estimateCredits", {
          mediaType: isVideo ? "video" : "image",
          generateId: payload.generate_id,
          prompt: prompt || "preview",
          model: modelId,
          resolution,
          ratio,
          count,
          ...(quality ? { quality } : {}),
          ...(isVideo ? { durationMs } : {}),
        })
        .then((res) => {
          if (cancelled) return;
          setEstimate({
            credits: res.estimatedCredits,
            insufficient: res.insufficientCredits,
            loading: false,
            error: null,
          });
        })
        .catch((err) => {
          if (cancelled) return;
          setEstimate((prev) => ({
            ...prev,
            loading: false,
            error: err instanceof Error ? err.message : "Estimate unavailable",
          }));
        });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [modelId, ratio, resolution, quality, count, durationMs, isVideo]);

  const durationPresets = useMemo(() => {
    if (!isVideo) return [];
    const min = activeModel?.min_duration_ms ?? 4000;
    const max = activeModel?.max_duration_ms ?? 15000;
    const candidates = [4000, 5000, 8000, 10000, 15000, 30000].filter((ms) => ms >= min && ms <= max);
    return candidates.length ? candidates : [durationMs];
  }, [isVideo, activeModel, durationMs]);

  function handleConfirm() {
    const selection: Record<string, unknown> = {
      model: modelId,
      model_label: activeModel?.label ?? modelId,
      prompt,
      ratio,
      resolution,
      count,
      ...(quality ? { quality } : {}),
      ...(isVideo ? { duration_ms: durationMs } : {}),
    };

    if (mode === "interaction" && onSubmit) {
      onSubmit({
        action: "generate",
        generate_id: payload.generate_id ?? null,
        card_id: payload.card_id ?? null,
        selection,
        estimated_credits: estimate.credits,
      });
      return;
    }

    // Directive mode: send confirmation straight into the chat composer like Codex
    const summaryParts = [
      `модель: ${activeModel?.label ?? modelId}`,
      `формат: ${ratio === "adaptive" ? "Fit" : ratio}`,
      `разрешение: ${resolution}`,
      ...(quality ? [`качество: ${quality}`] : []),
      ...(isVideo ? [`длительность: ${Math.round(durationMs / 1000)}s`] : []),
      `кол-во: ${count}`,
      ...(estimate.credits !== null ? [`оценка: ${estimate.credits} кр.`] : []),
    ];
    const text = `Подтверждаю генерацию ${isVideo ? "видео" : "изображения"} в CapCut (${summaryParts.join(", ")}). Промпт: "${prompt}". Параметры JSON: ${JSON.stringify({ generate_id: payload.generate_id, ...selection })}`;
    composer.replace({ text, mentions: [] });
    void composer.submit().catch(() => {
      composer.focus();
    });
    setSubmittedNotice("Запрос отправлен в чат!");
  }

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={styles.badge}>CapCut · {isVideo ? "Video Generation" : "Image Generation"}</span>
          {activeModel?.label && <strong style={{ fontSize: 13 }}>{activeModel.label}</strong>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: estimate.insufficient ? "#f87171" : "#34d399",
            }}
          >
            {estimate.loading
              ? "Пересчёт кредитов…"
              : estimate.credits !== null
                ? `${estimate.credits} credits${estimate.insufficient ? " (недостаточно)" : ""}`
                : "Кредиты: н/д"}
          </span>
        </div>
      </div>

      {/* Prompt */}
      <div style={{ marginBottom: 10 }}>
        <div style={styles.sectionLabel}>Промпт</div>
        <textarea
          style={styles.textarea}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Опишите, что нужно сгенерировать..."
        />
      </div>

      {/* Model selector */}
      {models.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div style={styles.sectionLabel}>Модель</div>
          <div style={styles.chipRow}>
            {models.map((m) => (
              <button
                key={m.id}
                type="button"
                style={styles.chip(m.id === modelId)}
                onClick={() => selectModel(m)}
                title={m.description}
              >
                {m.label}
                {m.membership?.model?.label && <span style={styles.proBadge}>{m.membership.model.label}</span>}
              </button>
            ))}
          </div>
          {activeModel?.description && (
            <div style={{ ...styles.muted, marginTop: 4 }}>{activeModel.description}</div>
          )}
        </div>
      )}

      {/* Aspect ratio */}
      {activeModel?.ratios && activeModel.ratios.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div style={styles.sectionLabel}>Пропорции</div>
          <div style={styles.chipRow}>
            {activeModel.ratios.map((r) => (
              <button key={r} type="button" style={styles.chip(r === ratio)} onClick={() => setRatio(r)}>
                {r === "adaptive" ? "Fit" : r}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Resolution + Quality + Duration + Count in compact flex row */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginBottom: 12 }}>
        {activeModel?.resolutions && activeModel.resolutions.length > 0 && (
          <div>
            <div style={styles.sectionLabel}>Разрешение</div>
            <div style={styles.chipRow}>
              {activeModel.resolutions.map((res) => {
                const badge = activeModel.membership?.resolutions?.[res]?.label;
                return (
                  <button key={res} type="button" style={styles.chip(res === resolution)} onClick={() => setResolution(res)}>
                    {res}
                    {badge && <span style={styles.proBadge}>{badge}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeModel?.qualities && activeModel.qualities.length > 0 && (
          <div>
            <div style={styles.sectionLabel}>Качество</div>
            <div style={styles.chipRow}>
              {activeModel.qualities.map((q) => (
                <button key={q} type="button" style={styles.chip(q === quality)} onClick={() => setQuality(q)}>
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {isVideo && durationPresets.length > 0 && (
          <div>
            <div style={styles.sectionLabel}>Длительность</div>
            <div style={styles.chipRow}>
              {durationPresets.map((ms) => (
                <button key={ms} type="button" style={styles.chip(ms === durationMs)} onClick={() => setDurationMs(ms)}>
                  {Math.round(ms / 1000)}s
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <div style={styles.sectionLabel}>Количество</div>
          <div style={styles.chipRow}>
            {[1, 2, 3, 4].map((n) => (
              <button key={n} type="button" style={styles.chip(n === count)} onClick={() => setCount(n)}>
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <div style={styles.muted}>
          {submittedNotice ?? (estimate.error ? `Оценка: ${estimate.error}` : "Нажмите кнопку, чтобы запустить генерацию")}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {mode === "interaction" && onCancel && (
            <button type="button" style={styles.buttonSecondary} onClick={onCancel}>
              Отмена
            </button>
          )}
          <button type="button" style={styles.buttonPrimary} onClick={handleConfirm}>
            Сгенерировать{estimate.credits !== null ? ` (${estimate.credits} кр.)` : ""}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- 2. Templates Gallery Widget (templates_preview_v2) ---------- */

function TemplatesGalleryWidget({ payload }: { payload: { templates?: CapCutTemplateItem[] } }) {
  const navigate = useBbNavigate();
  const composer = useComposer();
  const templates = payload.templates ?? [];
  const [playingId, setPlayingId] = useState<string | null>(null);

  if (templates.length === 0) {
    return (
      <div style={styles.card}>
        <span style={styles.badge}>CapCut Templates</span>
        <div style={{ ...styles.muted, marginTop: 6 }}>Шаблоны не найдены.</div>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <span style={styles.badge}>CapCut Templates · {templates.length}</span>
        <span style={styles.muted}>Нажмите на превью для воспроизведения</span>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))",
          gap: 10,
        }}
      >
        {templates.map((t) => {
          const cover = t.cover_urls?.medium ?? t.cover_url ?? "";
          const videoSrc = t.video_url ?? t.video_dynamic_cover_url ?? "";
          const isPlaying = playingId === t.template_id && Boolean(videoSrc);
          const title = t.short_title || t.title?.trim() || "CapCut Template";

          return (
            <div
              key={t.template_id}
              style={{
                border: "1px solid var(--border, rgba(148,163,184,0.22))",
                borderRadius: 10,
                overflow: "hidden",
                background: "var(--background, rgba(15,23,42,0.4))",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div
                style={{
                  position: "relative",
                  aspectRatio: "9 / 14",
                  background: "#020617",
                  cursor: videoSrc ? "pointer" : "default",
                }}
                onClick={() => {
                  if (!videoSrc) return;
                  setPlayingId(isPlaying ? null : t.template_id);
                }}
              >
                {isPlaying ? (
                  <video
                    src={videoSrc}
                    autoPlay
                    loop
                    playsInline
                    controls
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <>
                    {cover && (
                      <img
                        src={cover}
                        alt={title}
                        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                      />
                    )}
                    {videoSrc && (
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: "linear-gradient(to top, rgba(0,0,0,0.65), transparent 45%)",
                        }}
                      >
                        <div
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: "50%",
                            background: "rgba(15,23,42,0.72)",
                            border: "1px solid rgba(255,255,255,0.4)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#fff",
                            fontSize: 15,
                          }}
                        >
                          ▶
                        </div>
                      </div>
                    )}
                    <div
                      style={{
                        position: "absolute",
                        bottom: 6,
                        left: 6,
                        right: 6,
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 10,
                        color: "#fff",
                        textShadow: "0 1px 3px rgba(0,0,0,0.9)",
                      }}
                    >
                      <span>{formatDurationMs(t.duration)}</span>
                      {typeof t.fragment_count === "number" && <span>{t.fragment_count} clips</span>}
                    </div>
                  </>
                )}
              </div>

              <div style={{ padding: 8, display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: 12,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                  title={t.title ?? title}
                >
                  {title}
                </div>
                <div style={{ ...styles.muted, fontSize: 11 }}>
                  {t.author?.name ? `@${t.author.name}` : ""}
                  {t.usage_amount ? ` · ${formatCount(t.usage_amount)} uses` : ""}
                </div>
                <div style={{ display: "flex", gap: 6, marginTop: "auto", paddingTop: 4 }}>
                  {t.page_url && (
                    <button
                      type="button"
                      style={{ ...styles.buttonSecondary, flex: 1, padding: "4px 6px", fontSize: 11 }}
                      onClick={() => navigate.openUrl(t.page_url!)}
                    >
                      Открыть
                    </button>
                  )}
                  <button
                    type="button"
                    style={{ ...styles.buttonPrimary, flex: 1, padding: "4px 6px", fontSize: 11 }}
                    onClick={() => {
                      composer.insert(
                        `Используй шаблон CapCut "${title}" (ID: ${t.template_id}${t.page_url ? `, ${t.page_url}` : ""})`,
                        { at: "end" },
                      );
                      composer.focus();
                    }}
                  >
                    Выбрать
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- 3. Generation Result / Video Preview / Music / Generic ---------- */

function MediaResultWidget({ kind, payload }: { kind: string; payload: Record<string, unknown> }) {
  const navigate = useBbNavigate();
  const resources = Array.isArray(payload.resources) ? (payload.resources as Array<Record<string, unknown>>) : [];
  const videoUrl =
    typeof payload.video_url === "string"
      ? payload.video_url
      : typeof payload.preview_url === "string"
        ? payload.preview_url
        : null;
  const editorUrl =
    typeof payload.editor_url === "string"
      ? payload.editor_url
      : typeof payload.draft_url === "string"
        ? payload.draft_url
        : typeof payload.web_editor_url === "string"
          ? payload.web_editor_url
          : null;
  const actualCredits = typeof payload.actual_credits === "number" ? payload.actual_credits : null;

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <span style={styles.badge}>CapCut · {kind}</span>
        {actualCredits !== null && <span style={{ fontSize: 12, fontWeight: 600 }}>Списано: {actualCredits} кр.</span>}
      </div>

      {videoUrl && (
        <video
          src={videoUrl}
          controls
          playsInline
          style={{ width: "100%", maxHeight: 420, borderRadius: 8, background: "#000", marginBottom: 10 }}
        />
      )}

      {resources.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: 10,
            marginBottom: 10,
          }}
        >
          {resources.map((res, idx) => {
            const url =
              (typeof res.video_url === "string" && res.video_url) ||
              (typeof res.image_url === "string" && res.image_url) ||
              (typeof res.url === "string" && res.url) ||
              "";
            const isVid = Boolean(res.video_url) || /\.(mp4|webm|mov)(\?|$)/i.test(url);
            const isAud = Boolean(res.audio_url) || /\.(mp3|wav|m4a|aac)(\?|$)/i.test(url);
            return (
              <div key={idx} style={{ borderRadius: 8, overflow: "hidden", border: "1px solid var(--border, rgba(148,163,184,0.22))" }}>
                {isVid && url ? (
                  <video src={url} controls playsInline style={{ width: "100%", display: "block", background: "#000" }} />
                ) : isAud && url ? (
                  <div style={{ padding: 10 }}>
                    <audio src={url} controls style={{ width: "100%" }} />
                  </div>
                ) : url ? (
                  <img
                    src={url}
                    alt={`Result ${idx + 1}`}
                    style={{ width: "100%", display: "block", cursor: "pointer" }}
                    onClick={() => navigate.openUrl(url)}
                  />
                ) : (
                  <pre style={{ margin: 8, fontSize: 11, whiteSpace: "pre-wrap" }}>{JSON.stringify(res, null, 2)}</pre>
                )}
              </div>
            );
          })}
        </div>
      )}

      {editorUrl && (
        <button type="button" style={styles.buttonPrimary} onClick={() => navigate.openUrl(editorUrl)}>
          Открыть в CapCut Web
        </button>
      )}
    </div>
  );
}

/* ---------- 4. Confirmation / Editing Plan / Profile ---------- */

function ConfirmOrPlanWidget({
  kind,
  payload,
  mode,
  onSubmit,
  onCancel,
}: {
  kind: string;
  payload: Record<string, unknown>;
  mode: "directive" | "interaction";
  onSubmit?: (value: Record<string, unknown>) => void;
  onCancel?: () => void;
}) {
  const composer = useComposer();
  const [note, setNote] = useState("");

  if (kind === "capcut_get_profile") {
    const nickname = String(payload.nickname ?? payload.name ?? "CapCut User");
    return (
      <div style={styles.card}>
        <div style={styles.header}>
          <span style={styles.badge}>CapCut Account</span>
          <span style={{ color: "#34d399", fontSize: 12, fontWeight: 600 }}>● Подключён</span>
        </div>
        <div style={{ fontSize: 14, fontWeight: 600 }}>{nickname}</div>
        {typeof payload.id === "string" && <div style={styles.muted}>ID: {payload.id}</div>}
      </div>
    );
  }

  function respond(approved: boolean) {
    if (mode === "interaction" && onSubmit) {
      onSubmit({ approved, note: note.trim() || undefined });
      return;
    }
    const text = approved
      ? `Подтверждаю (${kind})${note.trim() ? `: ${note.trim()}` : ""}. Продолжай!`
      : `Отменяю / хочу изменить (${kind})${note.trim() ? `: ${note.trim()}` : ""}.`;
    composer.replace({ text, mentions: [] });
    void composer.submit().catch(() => composer.focus());
  }

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <span style={styles.badge}>CapCut · {kind}</span>
      </div>
      <pre
        style={{
          margin: "0 0 10px",
          padding: 10,
          borderRadius: 8,
          background: "var(--background, rgba(15,23,42,0.4))",
          fontSize: 11,
          maxHeight: 240,
          overflow: "auto",
          whiteSpace: "pre-wrap",
        }}
      >
        {JSON.stringify(payload, null, 2)}
      </pre>
      <textarea
        style={{ ...styles.textarea, minHeight: 40, marginBottom: 10 }}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Комментарий или правки (опционально)..."
      />
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
        <button type="button" style={styles.buttonSecondary} onClick={() => (onCancel ? onCancel() : respond(false))}>
          Отмена
        </button>
        <button type="button" style={styles.buttonPrimary} onClick={() => respond(true)}>
          Подтвердить
        </button>
      </div>
    </div>
  );
}

/* ---------- Unified Card Renderer ---------- */

function CapCutCardBody({
  card,
  mode,
  onSubmit,
  onCancel,
}: {
  card: { id: string; kind: string; toolName: string; payload: unknown };
  mode: "directive" | "interaction";
  onSubmit?: (value: Record<string, unknown>) => void;
  onCancel?: () => void;
}) {
  const payloadObj = (card.payload && typeof card.payload === "object" ? card.payload : {}) as Record<string, unknown>;

  if (card.kind === "image_generation_parameters" || card.kind === "video_generation_parameters") {
    return (
      <GenerationParamsWidget
        payload={payloadObj as unknown as CapCutParamsPayload}
        mode={mode}
        onSubmit={onSubmit}
        onCancel={onCancel}
      />
    );
  }

  if (card.kind === "templates_preview" || card.toolName === "templates_preview_v2" || Array.isArray(payloadObj.templates)) {
    return <TemplatesGalleryWidget payload={payloadObj as { templates?: CapCutTemplateItem[] }} />;
  }

  if (
    card.toolName === "generation_result" ||
    card.toolName === "video_preview" ||
    card.toolName === "background_music"
  ) {
    return <MediaResultWidget kind={card.toolName} payload={payloadObj} />;
  }

  return (
    <ConfirmOrPlanWidget
      kind={card.kind}
      payload={payloadObj}
      mode={mode}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />
  );
}

/* ---------- Slot 1: Message Directive (::capcut-card{id="..."}) ---------- */

function CapCutCardDirective({ attributes }: PluginMessageDirectiveProps) {
  const rpc = useRpc<typeof rpcContract>();
  const cardId = attributes.id ?? "";
  const [state, setState] = useState<{
    loading: boolean;
    error: string | null;
    card: { id: string; kind: string; toolName: string; payload: unknown } | null;
  }>({ loading: true, error: null, card: null });

  useEffect(() => {
    if (!cardId) {
      setState({ loading: false, error: "Missing card id", card: null });
      return;
    }
    let cancelled = false;
    void rpc
      .call("getCard", { id: cardId })
      .then((card) => {
        if (!cancelled) setState({ loading: false, error: null, card });
      })
      .catch((err) => {
        if (!cancelled) {
          setState({ loading: false, error: err instanceof Error ? err.message : String(err), card: null });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [cardId]);

  if (state.loading) {
    return <div style={{ ...styles.card, ...styles.muted }}>Загрузка карточки CapCut ({cardId})…</div>;
  }
  if (state.error || !state.card) {
    return <div style={{ ...styles.card, color: "#f87171" }}>CapCut card error: {state.error ?? "not found"}</div>;
  }

  return <CapCutCardBody card={state.card} mode="directive" />;
}

/* ---------- Slot 2: Pending Interaction (Composer Form) ---------- */

function CapCutPendingInteraction({ interaction, submit, cancel }: PluginPendingInteractionProps) {
  const rpc = useRpc<typeof rpcContract>();
  const payload = (interaction.payload && typeof interaction.payload === "object"
    ? interaction.payload
    : {}) as { cardId?: string };
  const cardId = payload.cardId ?? "";

  const [state, setState] = useState<{
    loading: boolean;
    error: string | null;
    card: { id: string; kind: string; toolName: string; payload: unknown } | null;
  }>({ loading: true, error: null, card: null });

  useEffect(() => {
    if (!cardId) {
      setState({ loading: false, error: "Missing cardId", card: null });
      return;
    }
    let cancelled = false;
    void rpc
      .call("getCard", { id: cardId })
      .then((card) => {
        if (!cancelled) setState({ loading: false, error: null, card });
      })
      .catch((err) => {
        if (!cancelled) {
          setState({ loading: false, error: err instanceof Error ? err.message : String(err), card: null });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [cardId]);

  if (state.loading) {
    return <div style={{ ...styles.card, ...styles.muted }}>Загрузка формы CapCut…</div>;
  }
  if (state.error || !state.card) {
    return (
      <div style={styles.card}>
        <div style={{ color: "#f87171", marginBottom: 8 }}>Не удалось загрузить форму: {state.error}</div>
        <button type="button" style={styles.buttonSecondary} onClick={() => cancel()}>
          Закрыть
        </button>
      </div>
    );
  }

  return (
    <CapCutCardBody
      card={state.card}
      mode="interaction"
      onSubmit={(val) => submit(val as Parameters<typeof submit>[0])}
      onCancel={() => cancel()}
    />
  );
}

/* ---------- Slot 3: Settings Section ---------- */

function CapCutSettingsSection() {
  const rpc = useRpc<typeof rpcContract>();
  const navigate = useBbNavigate();
  const [status, setStatus] = useState<{
    connected: boolean;
    expiresAt: string | null;
    hasRefreshToken: boolean;
    pendingLogin: { authorizationUrl: string; redirectUri: string } | null;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function refresh() {
    setBusy(true);
    try {
      const s = await rpc.call("getStatus", null);
      setStatus(s);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function handleLogin() {
    setBusy(true);
    setMsg(null);
    try {
      const started = await rpc.call("startLogin", null);
      navigate.openUrl(started.authorizationUrl);
      setMsg("Страница авторизации CapCut открыта в браузере. После подтверждения нажмите «Обновить».");
      await refresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    setMsg(null);
    try {
      await rpc.call("logout", null);
      setMsg("Сессия CapCut очищена.");
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <span style={styles.badge}>CapCut OAuth</span>
        <span style={{ fontSize: 12, fontWeight: 600, color: status?.connected ? "#34d399" : "#94a3b8" }}>
          {status?.connected ? "● Подключён" : "○ Не подключён"}
        </span>
      </div>
      {status?.expiresAt && <div style={{ ...styles.muted, marginBottom: 8 }}>Токен до: {status.expiresAt}</div>}
      {msg && <div style={{ fontSize: 12, marginBottom: 8 }}>{msg}</div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" style={styles.buttonPrimary} disabled={busy} onClick={() => void handleLogin()}>
          {status?.connected ? "Переподключить CapCut" : "Подключить CapCut"}
        </button>
        <button type="button" style={styles.buttonSecondary} disabled={busy} onClick={() => void refresh()}>
          Обновить
        </button>
        {status?.connected && (
          <button type="button" style={styles.buttonSecondary} disabled={busy} onClick={() => void handleLogout()}>
            Выйти
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- Plugin App Registration ---------- */

export default definePluginApp((app) => {
  app.slots.messageDirective({
    id: "capcut-card",
    component: CapCutCardDirective,
  });

  app.slots.pendingInteraction({
    id: "capcut-params",
    component: CapCutPendingInteraction,
  });

  app.slots.pendingInteraction({
    id: "capcut-confirm",
    component: CapCutPendingInteraction,
  });

  app.slots.settingsSection({
    id: "capcut-account",
    title: "CapCut Connection",
    description: "Connect your CapCut account via OAuth 2.0 + PKCE.",
    component: CapCutSettingsSection,
  });
});
