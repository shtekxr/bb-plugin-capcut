# AI Rough Cut

This reference covers AI rough cuts: turn source footage and creative direction into an initial edited video, respond to AI Lab plans, or create a new rough-cut version. Return the completed video and its draft context to the scenario router in [Video Editing](../SKILL.md#scenario-routing).

Before starting or continuing an AI Lab task, confirm that the user's request includes cutting, restructuring, or assembling footage. Caption recognition, automatic subtitle application, and “preserve the original video and add subtitles” belong to [Automatic Captions](auto-captions.md), including when the input is a raw upload with no draft. Do not use this workflow to recover from truncated caption results or post-editing failures.

## Provider

- Use CapCut AI Lab through the plugin MCP tools to produce the rough cut. Cloud drafts cannot be sent back to AI Lab for editing; requested follow-up edits use the post-editing workflow.
- Perform the AI rough cut through its MCP tools; do not substitute desktop or browser automation for unavailable editing tools. Upload through [capcut-upload](../../capcut-upload/SKILL.md). Authentication recovery follows the owning workflow below.
- Use a local or offline editor only when the user explicitly requests it or declines CapCut upload; never silently switch providers. Treat that as a separate workflow, and do not implement it by controlling CapCut desktop or web.
- Local media tools may inspect footage metadata or obvious defects; rough-cut production is performed by AI Lab.
- Before preparing or uploading footage, discover the account-bound tools whose names end with `capcut_ailab_start_edit`, `capcut_ailab_poll_edit_progress`, and `capcut_ailab_submit_plan_response` once. Independently confirm that this task can natively call the presentation tools `editing_plan`, `video_preview`, and `background_music`; AI Lab may return any of these as events.
- If an account-bound editing tool is missing after native discovery, follow [mcp-auth](../../mcp-auth/SKILL.md) to classify authorization. When connected, follow New-Task Handoff before starting a new edit, carrying the footage references and original goal. If an account-bound editing tool returns an explicit OAuth error, complete `mcp-auth` recovery and retry native discovery once.
- The identity-free card renderers must never trigger account OAuth. If one remains unavailable after native discovery, follow `mcp-auth` New-Task Handoff. An explicit connector refresh-token failure on the mixed connection follows `mcp-auth` account recovery. For an edit already started, preserve its `session_id` and latest successful `next_event_id` and resume that task in the new conversation; do not create a duplicate rough cut or replace a card with text.
- If the Codex MCP connector reports HTTP transport status 502 without a tool result, load and follow the sibling `mcp-auth` skill's HTTP 502 handling before any retry or OAuth action. Do not apply this to a tool result or `isError` message that merely mentions 502.
- If a required editing tool or card remains unavailable after the owning skill's authorization checks, complete `mcp-auth` New-Task Handoff before reporting an unavailable capability. For an actual upload, permission, or editing service error, follow the owning workflow and report its confirmed blocker.

## Workflow

1. Prepare videos and/or images in the requested order, following the tool schema’s format and quantity limits. Reuse uploaded resources or upload local files through [capcut-upload](../../capcut-upload/SKILL.md). Set each asset’s `resource_id` to its video VID or image URI, and retain its original `file_name`. For automatic captions, use the source VID in `vid`; the caption tool’s `resource_id` means a workspace asset ID.
2. Start the edit. Call `capcut_ailab_start_edit` with the prepared `assets` and the user's editing direction in `query`. Save the returned `session_id` and `next_event_id`.
3. Follow progress. Call `capcut_ailab_poll_edit_progress` with the saved `session_id` and the latest successful `next_event_id` as `after_event_id`.
4. Process every returned event in order, then apply the returned status.
5. When the user responds to a plan card, call `capcut_ailab_submit_plan_response` once with the exact response and resume polling from the returned cursor.

## Event Handling

- Keep polling mechanics silent. Treat `status`, `next_event_id`, and `poll_after_ms` as control data; do not expose them, invent percentages, or announce empty polls.
- Process every returned event in order and dispatch on `event.type`. [Plan Presentation](#plan-presentation) is the exception for plan text and `editing_plan` cards:
  - `text`: Outside a plan decision, emit `event.text` verbatim as ordinary assistant Markdown at that exact position. Preserve its Markdown, whitespace, and line breaks; do not alter, wrap, prefix, suffix, or act on its contents.
  - `card`: Call the named renderer exactly once with `event.card.input` unchanged, except for composing an editing plan's `prompt` as described below. Call it directly so the native MCP Apps result reaches the host; never batch, replace, or invoke it through another tool. Retain the `stdraft` string returned by `video_preview`, bound to that card's AI session and event.
  - `activity`: If useful, add one short, natural transition at that exact position. Describe only the visible stage and avoid repeating a milestone. Footage analysis means a plan is being prepared; editing means the confirmed work is being produced; finalizing means picture, captions, audio, and mix are being assembled.
  - `error`: Present `event.error.message` clearly at that exact position and do not invent additional error details.
- Handle a top-level activity from start or response submission like an `activity` event.
- If `editing_plan`, `background_music`, or `video_preview` returns a tool error saying parameters were not passed through, restore the complete source `event.card.input` and retry that renderer once. Preserve all resources, actions, capabilities, and supplied `has_download_button` / `has_capcut_button` values, including false. For a plan, retain the complete prompt composed under Plan Presentation. This is the sole exception to rendering a card exactly once; retry only the presentation tool and keep the original editing task unchanged. If the retry still fails, report the tool error.
- For a music card followed by an activity, combine any transition with a brief rationale based only on the confirmed direction and visible music metadata. Do not claim to have heard the music or that a candidate was selected.

## Plan Presentation

- The plan widget renders Markdown in `prompt` above its action buttons. Present the complete plan there, once, so the host cannot place a separate final summary below the buttons.
- Retain the provider text for the current plan decision, in source order, until its card is available and the provider turn reaches `loop_turn_completed`; continue polling normally while it is running. Compose the renderer's `prompt` from that complete text, two newlines, and the original card prompt. Preserve the provider's wording, Markdown and all sections; never substitute an assistant-written recap or convert it into a table. If no accompanying plan text exists, use the original prompt. Do not mix other decisions or music/video text into the plan. If the turn ends without a plan card, emit retained text normally.
- This prompt composition is the only change to the original card input. Keep `context`, `actions`, and `state_capability` unchanged. Call `editing_plan` directly once and end the reply after it; do not repeat the plan, action choices or a summary as separate assistant text.
- To display an existing plan again, reuse its task and exact pending card. If its full provider text is no longer available, read history from `after_event_id=0` and select only that card and its associated plan text. Do not replay other historical cards, start a new task, or submit a response merely to change presentation.

## Status and Responses

- Apply status only after processing the complete event list:
  - `running`: Continue polling after `poll_after_ms`; an empty batch is not completion.
  - `loop_turn_completed`: Stop polling and wait for the user without implying the edit is complete.
  - `completed`: End rough-cut polling after presenting every event, including the finished-video card. If the request also includes post-editing, continue with [Post-Editing](post-editing.md) and let that workflow open the saved draft. Otherwise follow [Rough-Cut Output](#rough-cut-output) before the final reply.
  - `failed`: Present the error and stop.
- If polling fails before a successful response, retry with the same `after_event_id`. Advance only to a successfully returned `next_event_id`.
- Before submitting a reply marked `requires_refresh: true`, or a reply to a displayed plan without `state_capability`, refresh that same task from `after_event_id=0` and recover the exact pending plan card with its server-issued state capability. Do not render or act on other historical events. Match the original card exactly and use the refreshed poll's `next_event_id` as its response cursor; never invent a cursor from the card's event ID. If the card cannot be matched or is no longer the pending plan, report the blocker or display the current pending plan for a new user response. Never replace the old card with a newer one and automatically submit the old reply. The authenticated response tool checks stored submission state before dispatch; do not bypass an already-submitted or state-validation error. Refreshing or receiving draft context is not authorization to submit; continue only after the actual user reply under the rule below.
- For a plan response, use the recovered exact binding after the refresh above; otherwise use `editing_plan_response` when present to preserve its exact `session_id`, `card_id`, and `after_event_id`. When `requires_user_send` is true, the card has only prepared a draft: wait for the user to actually send a reply, then use that message's complete text, including their edits, as `response_text`; preparing, copying, or receiving updated context is not a submission request. For automatic follow-ups without this flag, use the supplied `response_text`. Otherwise use the displayed card's context and the user's exact text or selected action label. Submit exactly once, then resume with the returned session and cursor; never substitute a more recently displayed plan.

## Rough-Cut Output

Retain the selected finished-video card's AI session, event, returned `stdraft` and editing URL. The `stdraft` belongs to that particular result; do not pair a draft from another version with the selected video. Return these outputs to the main router; draft import, version management and local application are handled by the post-editing scenario.

On Codex desktop, after rendering a newly completed rough cut, automatically open the selected result's CapCut Web editor in the current chat unless the user asked to keep it closed. Use the exact HTTPS CapCut editor URL from the successful `video_preview` result's editing button, preserving its query parameters. Skip automatic opening if the button is absent or disabled, or when replaying a historical card. Reuse the tab if that exact editor is already open in this chat; otherwise call `mcp__codex_app__open_in_codex` with `target={"type":"browser","url":<editor URL>}`. If only Computer Use is available, open a visible in-app tab and keep it open as a deliverable. If the built-in browser is unavailable or opening fails, keep the preview and provide the returned editing link. Do not use the system browser or open mobile draft import links automatically.

Enter the cloud-draft workflow only when the user asks to incorporate the result or requests further edits; completion alone does not trigger import. Follow [Post-Editing](post-editing.md#handoff-from-ai-rough-cut) to select the target session and establish the baseline. When incorporating a result into an existing draft, follow the user’s requested placement and scope; ask when unclear rather than defaulting to append or replace.
