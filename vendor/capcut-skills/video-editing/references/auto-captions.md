# Automatic Captions: Recognition and Draft Application

`auto_caption_submit` and `auto_caption_query` are desktop-only. On Web or mobile, explain this limitation and stop before preparing uploads, draft sessions or recognition requests. Do not use AI Lab or authentication recovery to bypass the platform restriction.

Automatic caption generation belongs to the post-editing scenario. Follow only the stages requested by the user; generating caption resources does not require an existing draft.

For recognition and automatic subtitle application, stay in this workflow through delivery. Do not start or continue an AI Lab edit, request an AI Lab editing plan, or use AI Lab as a fallback for missing drafts, truncated results, recognition errors, or draft-application failures. Adding captions is already authorized by a request such as “recognize the speech and add subtitles for me”; do not add an editing-plan confirmation step.

## Request Routing

| Request | Workflow | Completion |
| --- | --- | --- |
| Generate caption resources, transcribe media, or create SRT/VTT | Prepare the source batch, submit, poll and deliver results | Return source-timed captions or the requested subtitle file; no existing cloud draft or caption template is needed |
| Add automatic captions to a video | Select draft media or prepare an original-video draft from the upload, recognize sources, then apply plain or template captions and save | Return the updated draft and Web editor |
| Apply already recognized captions | Reuse the supplied results and verified bindings, then apply and save | No new recognition batch is needed |

For draft application, select the intended source clips before recognition and follow [Post-Editing](post-editing.md) for the edit round. For recognition-only requests, start with the batch below and stop after delivering results. Reuse existing batch keys and successful results when available.

## Required Tools

Use tools whose names end with `auto_caption_submit` and `auto_caption_query`. Require the batch `resources` schema; a single-resource schema is an outdated server or tool registry, not a reason to split the request. Use supported tool discovery only when a required tool is not already available.

For unavailable protected tools or an explicit MCP authentication failure, follow [mcp-auth](../../mcp-auth/SKILL.md). When the account is connected and a required caption tool remains unavailable after native discovery, follow New-Task Handoff with the source identities, language, draft session, and stable batch key. Preserve a submitted batch's key across handoff and query it there instead of resubmitting. Prefer MCP for caption requests; preserve an explicit user request to operate the Web editor instead.

## Prepare the Batch

Each video or audio asset needs a recognition `language` and exactly one source identity:

| Available source | Resource fields | When to use |
| --- | --- | --- |
| Uploaded or draft media VID | `vid`, `language` | Use the VID directly; strip `vid://` from a draft source. No workspace import is needed. |
| Workspace asset | `workspace_id`, `resource_id`, `language` | Use verified workspace media IDs when no source VID is available. |

- Do not provide both source forms for one item. A VID is not a workspace `resource_id`; do not pass a file path or signed URL as an ID. Workspace/resource IDs remain positive decimal int64 strings without leading zeros.
- [capcut-upload](../../capcut-upload/SKILL.md) returns VIDs for local videos/audio. Reuse existing VIDs; do not upload again just for captions. The server resolves the original file URL without changing visibility. If it cannot resolve the original file, report the error instead of substituting another source.
- Infer language only from clear context, otherwise ask. Do not invent an automatic-language value.
- Keep all requested assets in one batch, including mixed VID and workspace inputs. The server deduplicates each stable identity and rejects conflicting languages. A VID and a workspace ID are different identities; do not submit both for the same known source.
- Check that the installed submit schema exposes `vid` before using it. A workspace-only schema requires a server/plugin update.

Example VID request:

```json
{
  "unique_key": "caption-vlog-01",
  "draft_session_id": "<selected-session-id>",
  "resources": [{"vid": "<source-vid>", "language": "<recognition-language>"}]
}
```

## Submit and Resume

1. For a new request, create one `unique_key` using 1–64 characters from `[A-Za-z0-9._-]`, and retain it with the complete batch parameters. Caption keys are caller-created, unlike image/video generation keys. When resuming a known batch, query its existing key first.
2. Follow [web-collaborative-editing](../../web-collaborative-editing/SKILL.md) to select or create a session. Call `auto_caption_submit` with its ID as `draft_session_id`, the key, and the complete `resources` array. Preserve these parameters on retries. Submission and query concurrency are handled by the server.
3. On `PAYWALL_REQUIRED`, explain the returned `message` and follow the purchase-page workflow below. Wait for the user to complete the purchase before retrying the same batch and key.
4. On `next_action=poll_caption`, query the same batch even if submission `status=failed`. Some assets may already have tasks that still need to finish. The response identifies submitted, failed, unknown, or not-started items; retain those outcomes.

The whole batch uses one ordinary-function benefit operation with quota 1, independent of asset count. The server handles eligibility, prehold, settlement, and rollback. Do not call `billing_confirmation`, quote Agent credits, add a `confirmed` parameter, or perform client-side billing. Do not promise that every member is exempt from deduction or that every nonmember has a free use; eligibility comes from the returned benefit result.

## Purchase Page

On insufficient membership benefits, explain the returned message and use the tool's `benefit_check_url` for the purchase page.

Inspect the current task's open in-app browser pages. Match the page URL's `session` parameter to `draft_session_id`. If that session's CapCut Web page is already open, reuse that page without opening another or navigating/reloading it. Otherwise automatically open the exact returned `benefit_check_url` in the Codex in-app browser without asking for another confirmation.

Preserve the complete purchase URL, including `codex_benefit_triple_id`; do not substitute the ordinary editor URL. When the user explicitly asks to reopen the purchase link, navigate the matching tab to that exact URL, or open it if absent. If the link has expired, explain that the original operation must be retried to obtain a new link.

In the first paywall reply, always show a direct clickable Markdown link using the returned `benefit_check_label` and exact `benefit_check_url`. Copy the label verbatim even when it differs from the conversation language; translate only the surrounding reason. Do not wait for the user to ask for the link. Opening or reusing the page never replaces this link; keep it even if opening fails.

Opening the page does not approve a purchase or confirm payment. Wait for the user to complete the purchase before retrying. If the tool fails, report its error; never invent or substitute a purchase URL.

## Poll to Completion

Call `auto_caption_query` with only the original `unique_key`. Follow `next_action` as the completion signal:

| `next_action` | Action |
| --- | --- |
| `poll_caption` | Wait at least `next_poll_after_ms`, then query the same key again. Continue even when some resources have failed. |
| `none` | Polling and batch settlement are complete. Return all available per-asset results. |
| `manual_recovery` | Stop automatic retries and report that a submission outcome is unknown. Preserve the key and successful results; do not create a replacement batch or claim settlement completed. |

Query `status=0` means all assets succeeded; `1` means processing without a known failure; `2` means at least one asset failed. Failure takes precedence over processing, so `status=2` alone does not end polling. Report meaningful progress without inventing a completion estimate.

The error `auto_caption_submit_result_unknown_manual_recovery_required` has the same stopping rule as `next_action=manual_recovery`.

If submission delivery is uncertain without a manual-recovery result, retry only the identical parameters with the same key. On a transient query or settlement error, retry the query with that key, not submission. Stop and report a persistent error rather than retrying indefinitely. Never create a new key because polling is slow, returns a partial failure, or reports `UNIQUE_KEY_CONFLICT`; a new key belongs to a deliberate new request. A missing or expired batch record does not authorize automatic resubmission.

For a batch with an actual prehold, all-success completion settles that one benefit operation; a definite failure rolls it back after outstanding tasks finish. Do not report a refund or actual deduction solely from recognition status: settlement must finish, and some eligible requests require no deduction.

## Deliver the Results

- For long transcripts, retain the complete structured query result in the host's available execution storage or a local JSON file and process it programmatically; display only status and a compact summary. A truncated tool display is not a complete transcript. Use a complete structured result or saved response when the host provides one; if it was not retained, query the same batch key to recover it without resubmitting recognition. Do not reconstruct missing text from the visible beginning and end, silently omit utterances, or apply that fragment as the full result. If the host cannot expose the complete result, preserve the batch key and report that application is blocked; do not switch to AI Lab.
- Match results by `vid` or the pair (`workspace_id`, `resource_id`), preserve submission order, and use known file names for readability.
- Return each asset's captions and report individual failures or unknown outcomes. Preserve successful captions even when the overall batch failed. A successful response with no utterances means no captions were returned; do not invent text.
- Utterance and word timestamps are milliseconds relative to each asset's own start. Preserve them when returning timed text or creating a requested SRT/VTT file; do not concatenate different assets onto one timeline without a requested mapping.
- These tools return recognition results and do not modify a draft, place captions on an editor timeline, or export a subtitled video. Describe only the output actually produced. Caption text does not use the image/video `generation_result` renderer.

## Select Draft Media

For draft application, identify the intended speech-bearing VIDEO/AUDIO segments. Do not automatically recognize every original upload, background song, or duplicate audio track. Use each selected segment's `vid://<vid>` source to bind that VID to its segment IDs; one source may supply several trimmed clips. Recognize source media so the application helper can map source timestamps through the existing trims and speed.

Retain the source identity and draft version used for those bindings. Do not match sources by filename alone or replace a draft source VID with the rendered final video's VID. For an `asset://` source, use a verified workspace/resource identity or a previously verified mapping to the original VID. Snapshot tools do not expose a public workspace mapping list; do not invent one.

Complete recognition before applying captions. Draft preparation and saving follow [Post-Editing](post-editing.md#apply-and-save-one-edit-round).

## Apply Captions to the Draft

For plain captions, choose the typography and placement yourself. To apply a subtitle template, supply a real subtitle template resource ID; a text template ID is a different resource type. Template captions use the selected template's typography, which cannot be overridden.

For plain-caption layout:

- Choose font size and line width for the canvas, subjects and longest caption. Center the text with `alignment=1` and place it near the bottom with safe margins, avoiding faces and existing text.
- Start at the default scale and adjust typography rather than scale; do not reuse a subtitle template's scale as a plain-caption preset.
- Prefer one line and aim for no more than two. Use light text with a dark outline when needed for contrast. Preserve the recognized wording and timestamps; this helper does not automatically split sentences.
- `line_max_width` passes through to the builder. Its unit and Web conversion behavior must be verified before adopting a default; do not assume `0.8` means 80% of the canvas width.
- Correcting an applied caption goes through the workflow's supported edit capabilities; calling this append-only helper again would duplicate captions.

Apply captions through [capcut-stdraft-builder](../../capcut-stdraft-builder/SKILL.md), within the [Post-Editing](post-editing.md#apply-and-save-one-edit-round) workflow.

1. Finish polling and settlement before application. On `manual_recovery`, preserve successful results and report the unresolved task; do not proceed automatically. Report per-resource failures even when successful resources can be applied within the user's scope.
2. From `query_result.resources`, select successful items (`status == 0`). Normalize missing `utterances` to `[]`; retain the full original batch result separately. Caption application consumes normalized caption resources, not the query envelope.
3. For VID results, bind each raw VID to its verified segment IDs. For workspace results, bind by resource ID and apply one workspace group at a time. Pass each group's output draft to the next call. Never collapse equal resource IDs from different workspaces into one binding; recognition still uses one batch.
4. Use the current draft supplied by the editing workflow. Re-check source identity, segment IDs, trims, speed and existing subtitles against that draft. Reuse valid recognized source-time text and pass it unchanged to the helper, which recomputes placement against the current draft. If the target is now ambiguous, resolve it before editing.
5. Distinguish adding, filling gaps and replacing. Caption application only appends. Fill a gap by removing the stale caption and applying the missing utterances. Rewriting an existing caption's text is its own operation, because the text and its word timing must change together. Do not compose a deletion with lower-level Merge or append duplicates as a replacement. Burned-in subtitles cannot be removed this way at all.
6. Leave sentence/word time mapping to the builder. It supports constant speed and rejects curve speed/reverse mapping; trimming a sentence without word timing is unsupported. Surface these limitations without changing the source edit or inventing word boundaries.
7. Inspect the returned check_result and warnings; normal success does not require another manual Builder validation. Pass the resulting draft and change IDs back to the editing workflow for saving and delivery. If nothing was added or updated, report that outcome.

A failed application leaves the server draft unchanged. Keep successful recognition results for a corrected application; do not submit another paid recognition batch merely because local editing or saving failed.
