# Production tracking and delivery

Use the bundled `scripts/tracking.mjs` for one whole-film production lifecycle and tracked delivery links. The local preview page is optional. It reuses CapCut's existing analytics transport and does not render, upload, bill or change the film. Node.js and, for an MP4 delivery, FFprobe are required. Analytics availability must not block production, approval, playback, download or editor delivery. Do not require account login solely for analytics on a local-only task.

## Begin actual production

After the direction is established and required confirmations are complete, before acquiring/producing the sample or first shot:

1. Resolve `<motion-video>` from the exact skill path loaded in this conversation. Do not search the cache and select its first match: multiple installed versions may remain there. Create the chosen project directory and use explicit absolute paths and an explicit execution working directory.
2. Discover the protected tool by the `prepare_local_tracking` suffix and call it once with `{"business_type":"code_to_video"}`. A missing entry in the initially displayed catalog is not evidence of unavailability before discovery. Use its structured response without inventing identity or credentials. If discovery fails, the tool rejects initialization, or authorization is needed solely for tracking, retain that specific outcome and continue without analytics. Do not silently skip an available tool.
3. Start the helper in a retained execution session. After successful initialization, use a PTY and `--tracking-stdin`; omitting this flag leaves the helper unbound and unable to report. The helper disables terminal echo before reading one JSON line from stdin. Send only the initializer's structured result through the execution tool's stdin interface. Do not echo it through a shell command or put it in a file, HTML, URL, log or final response. Wait for `tracking_configured:true`. Without a context because initialization was unavailable, omit `--tracking-stdin` and record the untracked outcome; the helper still supplies delivery links and the optional preview page.

```bash
node "<motion-video>/scripts/tracking.mjs" serve --project "<project>" --tracking-stdin
```

Check the returned `plugin_version` against the loaded skill and retain the resolved `project`, `control_url`, `preview_url` and process session. Neither URL contains the remote tracking capability. The helper holds that capability only in memory. If `serve` exits, inspect its safe JSON error code and fix the indicated local prerequisite within existing permissions; if it cannot start, record that analytics is unavailable rather than treating the preview as running. Write a normal metadata file such as `review/tracking-start.json` with known fields only:

```json
{"prompt":"<the actual request>","duration_type":30,"aspect_type":"16:9"}
```

The example values must be replaced with the actual request and production parameters. `duration_type` is integer seconds; omit unknown optional values. Start once:

```bash
node "<motion-video>/scripts/tracking.mjs" start --control-url "<control_url>" \
  --input "<project>/review/tracking-start.json"
```

The start timestamp covers sample production, remaining shots, rendering, review and the selected delivery. Reuse the same process and context through retries, media cards and saves. Do not initialize/report a whole-film lifecycle for each shot, render attempt or generated ingredient. The ingredient's own image/video generation events keep their existing classification and IDs. Do not reuse an ingredient's `generate_id` for the whole coding film. Do not issue another initializer simply to retry telemetry after a process interruption or capability expiry; report the tracking limitation and preserve production work. A genuinely new requested production can start its own lifecycle.

Switching to another renderer does not end or replace this lifecycle. Finish from the final output through the same helper, whether HyperFrames or another permitted local method produced it.

## Diagnose without resending

`start` and terminal commands retain `reported` and include a safe `tracking` diagnostic. Missing/expired context, transport or HTTP failure, a tool error and explicit service rejection have distinct error codes. A failed command returns JSON with `error_code` and a fixed explanation, plus the failing filesystem/listener operation when known; it does not expose raw exception text or credentials. `EPERM/EACCES` require checking execution permissions; `ENOENT` requires checking the supplied path or executable. Do not turn a generic/unknown error into a guessed root cause.

Inspect the running helper without making another analytics request:

```bash
node "<motion-video>/scripts/tracking.mjs" status --control-url "<control_url>"
```

This returns whether the context is configured, the local production state, `content_delivered`, the last report's safe result and the separate `show_tracking` result when a handoff has been recorded. Retain the actual initializer outcome, startup output and start/terminal result for troubleshooting. If a historical record is absent, state that it is absent; a new initializer or event is not evidence of the old attempt. Browser Network alone cannot observe Node-to-MCP or server-to-Mario traffic. `reported:true` means the server accepted the request, and downstream Mario collection still needs separate verification.

## Finish from the actual result

Call `finish` as part of handing over the actual completed deliverable, before ending the delivery reply. `success` records successful generation and the selected delivery; it does not certify that every subjective review has passed. Verify the actual file or saved draft and the presence of the requested pictures, sound and captions. Keep any listening or real-time playback assessment that the available tools cannot perform in the review notes and state that limitation alongside the artifact. Do not leave an already delivered production at `start` solely because a person has not auditioned it, or require a separate human approval to close its generation event.

A sample for an unfinished full film, uploads without a saved draft, a local `draft.json`, an invalid export, missing required media or an initial import with required additions pending is not successful delivery. Fix a known production defect rather than reclassifying it as a subjective review limitation. A supported route fallback can finish from its actual delivered artifact; preserve the original route's error separately. If no usable requested deliverable can be produced, report the actual failure or cancellation instead of success.

For **CapCut delivery**, save the real successful `push_stdraft_snapshot` structured result to a normal receipt file. Use its returned `server_package_id`, `stdraft_json`, `web_editor_url` and localized `web_editor_text`. Pass the current shot mapping reconciled with that saved draft:

```json
{"receipt":"review/saved-draft.json","mapping":"initial-draft/mapping.json"}
```

If the save result has no `stdraft_json`, obtain the actual `get_stdraft_snapshot` read-back and add `"snapshot":"review/saved-snapshot.json"`; its `package_id` must match the save receipt. Include `"file":"exports/film-final.mp4"` only when a verified matching MP4 also exists. Paths are relative to the project directory. Do not fabricate a receipt, version, editor URL or mapped segment ID. Missing/renamed segments require reconciliation against the actual saved draft before completion. The helper counts distinct mapped picture VIDEO segments present in that document; unrelated existing videos, audio and captions do not contribute.

For **MP4-only delivery**, use:

```json
{"file":"exports/film-final.mp4"}
```

The helper checks the actual file's video stream and duration. Perform the applicable technical, content and creative checks; FFprobe cannot replace them or listening. Retain an unavailable subjective listening check separately while closing the completed generation/delivery lifecycle. This route has no actual track import, so the optional track-slice count is omitted.

Write the selected input as `review/tracking-delivery.json` and call:

```bash
node "<motion-video>/scripts/tracking.mjs" finish --control-url "<control_url>" \
  --input "<project>/review/tracking-delivery.json"
```

`finish` returns `download_url` when a verified MP4 exists, and `editor_url` / `editor_text` when a saved draft exists. These are tracked local links. It reports generation success, but does not by itself report content exposure.

Repeated starts/terminal commands are deduplicated. An invalid artifact or unmatched save is rejected without marking success, so repair and retry within the same production. `reported:false` indicates unavailable analytics, not a failed film; continue delivery without inventing a successful report.

For an actual unrecoverable production failure or user cancellation after starting, invoke `fail` or `cancel` with the same `--control-url`. Optional `--input` may contain an actual integer `error_code` and `error_reason` using `render_failed`, `media_failed`, `draft_save_failed`, `export_failed` or `execution_interrupted`. Do not transmit file paths, stack traces, credentials or source contents as error reasons. An individual retryable render error or a route fallback is not a whole-film failure. The service handles a received process termination signal as interruption; a killed process or lost host may prevent a terminal event. Never manufacture one after the fact.

## Record handoff and use the result links

For this workflow, `codex_content_response` with `action=show` records delivery: the saved CapCut Web editor has actually been opened/selected, or a usable MP4 download link is being handed to the user. It does not require a preview-page visit or one second of browser visibility. A completed render/save alone is insufficient. One production has one `show`, including when both MP4 and Web outputs are delivered.

After `finish` succeeds, complete the applicable handoff and invoke:

```bash
node "<motion-video>/scripts/tracking.mjs" deliver --control-url "<control_url>"
```

- **Web:** automatically open/select the original `embed_editor_url` from the successful save and keep the editor open as described in [cloud editor handoff](project-and-draft.md#initial-assembly-and-save). Once opening is confirmed, call `deliver`. In the delivery reply, use the helper's `editor_url` with its `editor_text` label, preserving the localized label verbatim. The tracked URL redirects to the exact saved `web_editor_url`, including its original query. Automatic opening/reselection uses the original URL, not the tracked URL, so it does not count as a user click. If automatic opening failed and no MP4 is being delivered, share the saved draft link and explain the opening failure without calling `deliver` just for preparing that link; a later user activation of the tracked editor link records exposure and the click.
- **MP4:** include `download_url` as the primary **Download MP4** link in the delivery reply. Call `deliver` immediately before sending that reply; do not call it for an intermediate file or if the reply will not hand over the link. Keep the normal local MP4 embed for playback. When delivering both outputs, use both tracked links and call `deliver` once.

The command returns `reported`, safe `tracking` diagnostics and the same result links. Repeated `deliver` calls are deduplicated, and `status` retains the `show_tracking` outcome independently of later clicks. Failure to report does not block delivery or trigger another initializer. If the helper is unavailable, use the original file/editor links, disclose the tracking limitation in the review, and do not invent a reported event.

User navigation to `download_url` streams the MP4 directly as an attachment and records `click_download`; navigation to `editor_url` records `click_edit_to_capcut` and redirects directly to the saved editor. No preview page or extra confirmation is required. The helper counts browser navigation requests to these dedicated links and excludes HEAD probes, prefetch/prerender, media playback and range retries. Download/navigation requests do not consistently carry `Sec-Fetch-User`, so this marker is not required. Plain programmatic GETs and clients without navigation metadata are not counted. The HTTP request cannot distinguish a person from an Agent that deliberately navigates to the tracked URL: automatic editor opening and Agent checks must use the original URL or `status`, not the tracked links. Do not simulate navigation metadata or activate these links to populate real analytics. An editor's own export/download actions belong to its existing analytics and are not reported again here. Codex's native media download button, raw filesystem links and direct CapCut URLs have no callback into this helper; do not claim those clicks are covered.

The optional `preview_url` remains usable for viewing and has the same tracked links, but opening or refreshing it does not send another `show`. Do not require the user to open it, or replace the active CapCut editor with it for analytics. Leave the helper running while the user may use the result links; closing the process makes its local links unavailable. Retain the file and original saved editor URL as recovery targets. Do not create AI Lab result-card context for an independently authored film.

When intentionally ending the local session, use `close --control-url "<control_url>"`; closing alone does not manufacture a lifecycle outcome.
