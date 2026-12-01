# Local editor commands

Run the script with Node.js 22 or newer. Resolve the script relative to this Skill's installed directory, and pass absolute file paths.

Run `open --file` and open its returned URL in the Codex browser. The local HTML editor uses the packaged Design SDK. Request conversational changes in Codex and apply them through the revision commands below.

| Command | Result |
| --- | --- |
| `node <skill>/scripts/ppt-local.mjs check --file <deck.html>` | Checks complete static HTML and returns its version |
| `… open --file <deck.html> --tracking-file <context.json>` | Starts/reuses the packaged editor; open `url` for delivery and use `artifactUrl` for export-mode capture. Consumes and deletes the private analytics context file after initialization. |
| `… status --file <deck.html>` | Returns disk version, editor readiness and revision-lock state |
| `… prepare --file <deck.html>` | Requests the visible editor to flush current edits, pauses editing, and returns `snapshotFile` plus expiry |
| `… apply --file <deck.html> --candidate <candidate.html>` | Validates the separate candidate and base version, writes atomically, then refreshes the editor |
| `… cancel --file <deck.html>` | Releases the revision lock and resumes manual editing |
| `… renew --file <deck.html>` | Extends the current 10-minute revision lease |
| `… stop --file <deck.html>` | Stops the local Host/Artifact servers |

Read `snapshotFile` after successful prepare, preserve unrelated manual changes, and write a separate candidate. On failure or cancellation, run `cancel`. For work longer than 10 minutes, renew before expiry. An expired lease requires a fresh prepare and merge with its latest snapshot. Do not silently replay an old candidate.

### Editor analytics initialization

Before first opening a deck for delivery, call the protected `prepare_local_tracking` tool with `{"business_type":"ppt"}`. Write its structured result as JSON to a temporary file in a private per-user directory (directory mode `0700`, file mode `0600`), then pass its absolute path as `--tracking-file`. The command hands the context to the local Node process and deletes the temporary file on success; remove it yourself after a failed initialization. Reuse the running editor's context for later revisions. Do not include the ticket in authored HTML, URLs, user-facing text or logs. If this analytics tool is unavailable or initialization fails, continue local editing without the option; account authorization still follows the skill's account check.

The editor automatically reports tool interactions, presentation actions, content exposure and Download clicks. Node calls the existing `capcut_report_event` tool on the public `capcut_creation_resource` MCP endpoint, with the scoped ticket in `params.tracking_capability`. The server restores the bound CapCut UID for Mario. No agent call is needed for individual UI events.

For PPE, set `x-tt-env` and `x-use-ppe: "1"` on `capcut_creation` in the installed plugin's `.mcp.json`. If the configuration also lists `capcut_creation_resource`, use the same headers on both servers. The Node reporter uses these headers for event delivery. Restart the local editor service after changing the configuration.

Keep the visible editor open during prepare. If it cannot flush or has a save conflict, resolve that state before retrying. External disk modifications produce a version conflict; the editor retains its unsaved state and offers an explicit reload action. Never describe a rejected save as successful.

The Host serves toolbar/Bridge/save state. The Artifact origin only serves SDK, deck and permitted project assets. Session capabilities stay in a private per-user cache, not in the HTML or remote MCP. `CAPCUT_PPT_STATE_DIR` can select a private cache directory for tests. State and process logs normally live in `~/.cache/capcut-ppt/`; idle services stop after one hour without requests.

### Presenting

This section applies when the user requests presenting or help with presentation controls. It is not part of creation verification; use capture for that.

Use the editor’s Present menu for Fullscreen or Presenter view. Presenter view starts the audience slideshow in the current editor and opens a separate read-only presenter window directly, without a second launch page. If the browser consumes the click when opening the popup, click Enter fullscreen in the audience window. Fullscreen uses the browser Fullscreen API. Editing stays in the local HTML editor; the presenter window uses a frozen snapshot and do not save changes.

## Browser annotations

The editor's Design with AI entry opens the Codex browser annotation editor for the selected element. Read the 24-character context reference from the annotation's target selector `#annotation-target-<reference>` or its `Reference` metadata, then run `node <presentation-slides>/scripts/ppt-local.mjs annotation-context --reference <reference>` to read its full context. Its `projectContexts` use Design's project, projectpage and projectcomment structures; use `file_path`, `surface_id` and `code_path` to locate the target. The user's annotation comment is the change request.
