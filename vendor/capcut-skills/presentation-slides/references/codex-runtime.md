# Codex host integration

Use these Codex operations for the CapCut presentation skill.

## Available operations

- Read the linked internal guides with the available file tools: [design guidance](design-aesthetics/guide.md), [content verification](verify-content/guide.md), [visual verification](verify-design/guide.md), and [capture instructions](capture-html/guide.md). Resolve paths relative to the guide being read. Use the available file tools for source and evidence, and `view_image` for local images. `read_file` in the online guidance means the appropriate available text/image reader, not a tool name to invent. Inspect one overview sheet at a time, record its page verdicts, then open the next; this does not require ending the user conversation between sheets.

## Native clarification form

Use `request_user_input_async` when available. Otherwise use `request_user_input` only when it is exposed and permitted in the current mode; do not change modes merely to obtain it. These are host tools called by the agent, not tools the MCP server invokes. If neither is available, ask concise questions in conversation instead of inventing a tool or building a separate HTML form.

Reuse the user's brief and previous answers before asking. For a PPT, resolve slide count, aspect ratio and copy language, plus audience, purpose or style only when missing information materially changes the work. Keep supplied values; infer optional choices when appropriate. A complete brief, focused edit, completed clarification or explicit request to proceed without questions needs no new form.

Group unresolved questions into a concise form. Use choices for clear alternatives and free text for open details, following the selected tool's actual schema. Do not pass the online tool's `clarify_type` or `default_questions`, or fabricate prefilled-answer fields. A suggested or preselected option is not a submitted answer.

For asynchronous questions, continue only work independent of the pending answer. Wait for required answers before the dependent outline, design or production; elapsed time and an empty response are not confirmation. Resume from the returned answers without reopening the form or repeating resolved questions. Follow an explicit instruction to decide on the user's behalf.

## PPT runtime and delivery

The local editor injects the packaged Base/PPT runtimes, with its own editing and export integration. In authored PPT HTML, omit the two online SDK script tags; do not load a second runtime or copy SDK internals. Keep `cc-doc`, fixed canvases, scoped styles and the new skill's declarative animation protocol. Google Fonts and the supported Tailwind CDN remain allowed.

Use [local editor commands](local-editing.md). Run `node "<presentation-slides>/scripts/ppt-local.mjs" check --file "<absolute-deck>"`, then `open --file` to start the service and obtain both URLs. Capture the deck at `artifactUrl`. Once the final file passes verification, open `url` in the available browser for the user. Keep credential-bearing URLs out of authored HTML and planning files. Follow the [optional file export policy](../SKILL.md#default-delivery-and-optional-file-export) for native file requests.

For every successful local PPT delivery, including revisions, keep the final reply to a short confirmation with the deck title and one clickable Markdown link to the editor in the conversation language. Include the link even when the editor is already open. Use the exact `url` returned by `open --file` for that deck, including its URL fragment. Run `open --file` again if you need the current address. Link the saved HTML only when the user asks for the source file.

On the first delivery of each deck, end the final reply with a short reminder in the conversation language that the user can ask you to reopen the editor in this chat if it closes.

The editor's Design with AI action uses [native browser annotations](local-editing.md#browser-annotations). Resolve the returned reference with the local `annotation-context` command before editing; the annotation comment is the user's request.

For revisions, follow `prepare` → inspect `snapshotFile` → write a separate candidate → `apply`; preserve manual edits and release or renew the lease as the local command reference requires. Refresh the audited file through this workflow rather than overwriting an editor's pending work.

PPT creation verification uses capture in `export` mode against `artifactUrl`, plus authored animation/SDK source checks. Do not run `states` on a deck or test SDK navigation, Present, playback, replay, fullscreen or editor controls. SDK integration replay belongs to runtime development tests, not artifact creation.

### Optional file exports

Use these commands only when the user explicitly requested a native file download. The editor's own download controls handle exports initiated there; the agent does not need to pre-generate a file for them.

For a user-requested PNG/PDF/PPTX, run `node "<presentation-slides>/scripts/ppt-local.mjs" export --file "<absolute-deck>" --format png|pdf|pptx`, poll `export-status --file` to a terminal state, and deliver the returned local output file. `export-cancel --file` cancels an unfinished job. These commands flush manual edits and freeze the source; do not use verification capture's packaging flags as a substitute. Verification capture and native downloads share the engine in capture-html's `scripts/`; presentation-slides owns the editor export jobs and worker adapter.

## Images and environment

When a composition needs imagery, follow the shared [image-source selection](image-ingredients.md#choose-the-image-source) and coverage rules for reuse, search or generation. When CapCut generation is selected, read the sibling [generate-media](../../generate-media/SKILL.md) and follow its parameter-card, credit approval, billing, settled-result and continuation rules. Do not invent online ingredient flags unsupported by the current tools. Image ingredients remain part of the HTML task and are placed in its local assets; they are not appended to a video draft.

### Capture and export environment

The plugin has no session-start hook. The local development installer prepares dependencies up front; other installations prepare them on first use when needed. Image/video generation and editing do not require this local capture/export environment.

Before the first capture or an explicitly requested native file export, check the shared environment:

1. Read `capcut-runtime.json` in `<user-home>/.cache/capcut-ppt/export-python-v1/`, where `<user-home>` is the current user's home directory (`os.homedir()` in Node.js). Initialization, screenshots and editor exports share this directory. Confirm its `requirements` digest matches capture-html's `scripts/requirements.txt`, its `python` can import the declared dependencies, and its `browser` executable is available. An empty `browser` means Playwright's bundled Chromium must be available instead. Perform these checks without installing anything.
2. If usable, reuse the environment. If missing, outdated or broken, run `node "<capture-html>/scripts/initialize-runtime.mjs"` as a separate initialization step, then re-read the marker and repeat the check before continuing the original operation. Respect the host's command approval flow; do not register or auto-trust a hook. If initialization or the follow-up check fails, report the concrete blocker and stop the dependent operation rather than looping or claiming verification succeeded.
3. Reuse the checked environment for subsequent captures and exports. Recheck when its configuration changes or an operation reports an environment failure; do not rerun initialization for every screenshot or on every session start.

Use the marker's `python` to invoke capture-html's `scripts/capture.py` directly and append `--browser-executable "<browser>"` if non-empty. Resolve skill placeholders to their installed absolute locations; set the execution working directory to the project root and keep local entries beneath it. For SDK slides, use `export --url "<artifactUrl>"` instead of the online `/mnt/common` example.

Dependency installation stays in the separate initialization step, outside capture/export. Never recreate a JavaScript capture wrapper or install dependencies per screenshot. See [font/CDN loading](fonts-and-tailwind.md) for local SDK loading details only; the incoming design-aesthetics skill owns typography choices.
