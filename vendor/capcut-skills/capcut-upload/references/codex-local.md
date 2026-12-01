# Local Upload

Use this workflow only when the tool whose name ends with `capcut_asset_upload_credential` is available, every source has a readable local path, and Node.js 18 or newer is available.

`SKILL_ROOT` is the directory containing the parent `SKILL.md`. The bundled uploader is `<SKILL_ROOT>/scripts/capcut-upload.mjs` and uses Node.js built-ins only.

`NODE_PATH` is the absolute path to the native Node.js executable.

## Security Model

- Prefer a single `capcut_asset_upload_credential(version:1)` call with the direct host-runtime handoff below. The complete session must stay in runtime memory and go directly to the uploader's stdin, without model mediation or plaintext persistence. Never reconstruct individual STS fields.
- When that direct handoff is unavailable, call `capcut_asset_upload_credential` with `version:3` and retain only `upload_ticket` and `expires_at` in model context. Version 2 remains available for older uploaders and preserves its original 22-character ticket and CDN routing.
- Pass only the exact short ticket through `--upload-ticket-stdin`. It is a bearer capability: never log it, persist it, or put it in command arguments. The script reads file metadata itself and exchanges the ticket at its fixed HTTPS endpoint.
- Credentials and mandatory video/audio finalize capabilities stay in script memory. Neither exchange retries nor repeated redemption extend the original expiry or issue new credentials.
- A version 2 or 3 response containing full credentials instead of a ticket is a version mismatch; do not forward it through model context. Use the explicit version 1 path only through an established direct runtime handoff.

## Local File and Network Permissions

The uploader automatically reads only `x-tt-env` and `x-use-ppe` from this installed plugin's `.mcp.json` and forwards them only to the fixed CapCut credential and finalize endpoints, keeping script callbacks in the same lane as the tool. Do not manually copy headers or change the API path to work around a 404. These routing fields are never sent to VOD/ImageX upload hosts. Missing configuration preserves standalone production behavior; malformed configuration is an explicit script error.

The uploader needs readable source files and outbound HTTPS; `--inspect` needs only file access and Node.js. It does not start Codex App Server or require writes to Codex state. Check file access, destination access, and permission to request exceptions separately against the current executor's effective policy and tool schema. Apply actual allow/deny rules: the label `restricted`, an account's Work network switch, or disabled escalation alone does not establish whether a destination is allowed.

Distinguish an explicit access denial from unknown reachability. A hostname list is exclusive only when the effective policy says unlisted destinations are forbidden. A missing hostname, a missing approval tool, or a missing local policy file does not by itself prove denial. Do not assume a policy file exists at a fixed path. When the effective policy permits the operation but reachability is unknown, run the uploader normally through the existing managed proxy and CA and report its actual result; do not require an unavailable permission dialog first. Never probe a destination that the effective policy forbids.

These decisions apply to both desktop and cloud execution. Desktop Codex retains normal execution under existing grants and its permitted sandbox-escalation route; a separate file/network permission tool is optional. Choose by the executor running the command, not the user's device or the business `platform` argument.

- **Existing access permits the operation:** run normally without escalation parameters. Reachability may remain unknown until the request runs; report the actual result rather than declaring a network denial in advance.
- **A narrow permission request is supported and permitted:** prefer the host's advertised file/network permission tool, following its actual schema and requesting only the paths or destinations needed for this batch. Check the policy for that request category separately: `sandbox_approval:false` blocks sandbox escalation, but does not by itself establish whether a separate permission request is permitted. Let the host handle its real approval flow, which may show a user prompt or use configured review. Resume the blocked stage only after a granted result; a chat confirmation alone does not grant executor access.
- **A narrow grant is unavailable and sandbox escalation is permitted:** use `sandbox_permissions: require_escalated` only if the execution tool exposes that option and the effective policy permits it. Do not carry Codex-specific parameters into another executor by assumption. A failed or denied narrow request is not a reason to try broader escalation.
- **Access is denied and no suitable permission request is supported and permitted:** stop the blocked operation and identify the denying rule and unavailable mechanism. Do not submit a forbidden request, fabricate an authorization dialog, run requests to explicitly forbidden destinations, change sandbox settings, or trigger OAuth recovery. If policy coverage is incomplete, identify the unknown part without inventing an allow/deny rule. A denied request stops that operation; do not switch mechanisms to override the denial.

Report policy restrictions, pre-launch tool rejections, and uploader network errors as different stages. Quote the safe tool error or relevant policy rule; claim an automatic approval rejection only when a review actually returned one. A tool rejecting `require_escalated` before launch provides no process exit code or DNS/TLS/HTTP result unless separately returned. Preserve that uncertainty instead of attributing it to CapCut or a proxy. Existing account settings do not override the executor policy.

Keep any reusable approval prefix scoped to the native Node.js executable plus the absolute `capcut-upload.mjs` path, and never include the upload ticket or other sensitive arguments in the approval justification or prefix. After an unexpected permission failure, apply **Interpret Results** before retrying so uploaded items are not submitted twice.

## Single-Request Upload

1. Run `--inspect` offline for the complete batch. Keep the base names and byte sizes for the credential request.
2. Create a fresh private temporary directory and an unused absolute result-file path. In a host programmatic runtime such as `functions.exec`, start the uploader with `--upload-session-stdin --json --result-file "<NEW_RESULT_FILE_ABSOLUTE_PATH>"` and a PTY. Disable echo before feeding input; the uploader also disables echo and supports a complete session longer than a terminal's canonical line limit.
3. In that same runtime call, invoke `capcut_asset_upload_credential` once with `version:1` and the complete batch metadata. Retain the original structured response in a local JavaScript variable, serialize that response with `JSON.stringify`, and send it directly to the running process's stdin followed by a newline. Do not print, notify, return, persist, embed in command arguments, or expose the response to the model. Do not pass individual credential fields. No ticket-exchange HTTP request is needed.
4. Return only the process ID, exit code, and safe uploader output. Poll the same process to completion, then verify file-to-identifier mappings from the private result file as described below and delete it after handoff or completed recovery. If the credential call fails, stop the waiting process without printing its complete response.

Keep the session inside that runtime when a retry is necessary. For a VOD finalize-only retry, use `--finalize-vid` with `--upload-session-stdin` and do not provide source files or re-upload bytes. For partial failures, retry only files with neither a resource ID nor `uploadSuccess:true`; retain completed IDs. Never copy a complete session out of a tool transcript to continue a retry. If the runtime no longer retains it, report the missing handoff rather than reconstructing credentials.

The uploader honors existing `HTTPS_PROXY` / `https_proxy` and `NO_PROXY` / `no_proxy` on Node.js 22.21+ or 24.5+. Configured proxies on older runtimes fail explicitly. Proxy values are never printed or changed.

For the currently requested US-TTP validation, `TEMP_FINALIZE_URL` temporarily overrides the returned callback URL with `https://www.capcutw.us/api/external_mcp/upload/finalize`, including finalize-only retries. Keep this override after verification as requested; the owner will remove it manually. The mandatory finalize token and expiry checks still apply.

## Ticket Upload Fallback

1. Resolve readable absolute file paths. Run the same uploader with `--inspect --files '<JSON batch of {client_id,file}>' --json` to collect base file names and byte sizes without a ticket or network. Attachment IDs are not file paths.
2. Call `capcut_asset_upload_credential` once with metadata for the complete batch:

```json
{
  "version": 3,
  "files": [
    {"file_name": "clip.mp4", "size_bytes": 123456},
    {"file_name": "voice.mp3", "size_bytes": 34567},
    {"file_name": "cover.png", "size_bytes": 23456}
  ]
}
```

Do not send `client_id`, kind, extension, MIME type, user identity, or VOD space fields. Retain the returned `upload_ticket` unchanged; never shorten, repair, or regenerate it.

3. Create a fresh private temporary directory in a writable location and choose an unused absolute path inside it for the result file. Start the uploader once for the complete batch with a PTY and yield early so the shell tool returns a live session ID:

```bash
"<NODE_PATH>" "<SKILL_ROOT>/scripts/capcut-upload.mjs" \
  --files '[{"client_id":"video-1","file":"<ABSOLUTE_VIDEO_PATH>"},{"client_id":"audio-1","file":"<ABSOLUTE_AUDIO_PATH>"},{"client_id":"image-1","file":"<ABSOLUTE_IMAGE_PATH>"}]' \
  --upload-ticket-stdin \
  --json --result-file "<NEW_RESULT_FILE_ABSOLUTE_PATH>"
```

Set `tty:true`. Once the process is running, send only the exact `upload_ticket` string followed by `\n` through the shell session's stdin writer. Do not send JSON, quotes, or the complete tool response. The uploader disables TTY echo while reading.

The script creates the result file with mode `0600` before uploading. It refuses an existing path, so use a fresh path for each run, including retries. The terminal prints only `{success,result_file,result_count}`; the per-file identifiers and statuses are in the result file, without raw downstream responses. Read it programmatically and inspect `clientId`, `file`, `success`, `vid`/`uri`, `uploadSuccess`, `setPublic.success`, `stage`, and `error` in input order. Verify that the result count and file mapping match the requested batch before continuing. Do not paste the full JSON or long progress log into the model context. After passing the identifiers and failure states to the next operation or preparing them for the final response, delete the result file and its private temporary directory. If recovery is still needed, retain them only until recovery is complete, then delete them. If the file is missing, empty, or invalid, treat completed uploads as uncertain and do not automatically re-upload them.

Do not use `--upload-ticket` in Codex: command arguments can expose the capability in process listings or tool traces. Do not start a non-TTY command and write afterward; stdin may already be closed.

For one file, this form is also supported:

```bash
"<NODE_PATH>" "<SKILL_ROOT>/scripts/capcut-upload.mjs" \
  --file "<ABSOLUTE_PATH>" \
  --client-id "media-1" \
  --upload-ticket-stdin \
  --json --result-file "<NEW_RESULT_FILE_ABSOLUTE_PATH>"
```

The local `client_id` is only a result label. Do not pass individual credential fields or legacy credential options.

## Interpret Results

- Batch success: result file contains `{"success":true,"results":[...]}`, exit code `0`.
- Partial/total failure: result file contains `{"success":false,"results":[...]}`, exit code `1`; preserve successful identifiers.
- Invalid arguments/ticket/session: exit code `2`.
- Successful video/audio requires upload success plus `setPublic.success:true`.

The result-file option does not change upload or finalize behavior. The legacy full stdout JSON remains available only when `--result-file` is omitted. A result-file write failure is an error even if uploads may have completed; inspect known identifiers before deciding whether any retry is safe.

Any nonzero uploader exit is local-script or downstream-upload failure, not evidence that the plugin MCP OAuth session failed. Do not run `codex mcp login` for script errors, including `InvalidAuthorization`, HTTP 401/403, expired upload credentials, or rejected finalize capabilities. Apply the retry rules below or report the failing script stage.

If video upload succeeds but finalize fails, preserve the Vid and retry only finalize while the same ticket remains valid:

```bash
"<NODE_PATH>" "<SKILL_ROOT>/scripts/capcut-upload.mjs" \
  --finalize-vid "<VID>" --file "<ORIGINAL_ABSOLUTE_PATH>" \
  --client-id "video-1" \
  --upload-ticket-stdin \
  --json --result-file "<NEW_RESULT_FILE_ABSOLUTE_PATH>"
```

Use the same PTY handoff and send the same still-valid ticket followed by `\n`. The original file supplies metadata for authorization only; its bytes are not uploaded again.
Finalize-only results contain the known `vid` and `clientId` but no `file` field. Verify those identifiers against the original upload result and require `setPublic.success:true` before treating the media as ready.

Never re-upload video or audio whose result contains `uploadSuccess:true` or a non-empty `vid`. If the ticket expires after upload, report that the VOD media could not be authorized and made public.

For partial batch failures, keep successful results and retry only entries with no resource identifier and no upload-success marker. The same valid ticket accepts a subset of the original batch, including duplicate-count checks. Network errors and transient exchange statuses are retried inside the script with a fixed bound. An invalid or expired ticket or file mismatch stops immediately; never guess a replacement ticket. For files not yet uploaded, collect current metadata and request a new version 3 ticket if needed. Do not re-upload an item with a media ID or unknown outcome through another route.
