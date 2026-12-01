# Post-Editing

This workflow is available only in ChatGPT desktop Work mode or Codex desktop. On ChatGPT Web or the mobile app, explain the limitation and stop before uploading, acquiring caption or material resources, creating a draft session, or applying changes.

Use this scenario to generate caption resources, search materials, or apply captions and selected materials to an existing draft or a completed rough cut. Recognition-only and search-only requests need no existing cloud draft; start with the matching resource workflow and return its result. Local editing uses [capcut-stdraft-builder](../../capcut-stdraft-builder/SKILL.md); persistence and Web collaboration use [web-collaborative-editing](../../web-collaborative-editing/SKILL.md). Read only the caption or material reference needed for this request.

## Select the Starting Draft

| Available context | Starting point |
| --- | --- |
| Existing managed draft session | Use its latest saved snapshot through the session workflow. |
| Uploaded video, captions requested, no existing draft | Prepare an original-video draft as described below; no AI rough cut is needed. |
| Selected AI rough-cut result | Follow the handoff below to establish the editable baseline. |
| Existing Web editor URL without a managed session | Follow the session's missing-context rule; the URL alone is not a session ID. |
| Recognition-only or search-only request | Use the matching capability below and return its result; no existing cloud draft is required. Caption recognition selects or creates a session for benefit checks through its resource workflow. |

### Original Video with No Draft

For “recognize and add subtitles” on an uploaded video, reuse its VID or upload it through [capcut-upload](../../capcut-upload/SKILL.md). Obtain actual duration and canvas dimensions from the source media or returned metadata. Prepare a DRAFT root using the builder's [draft structure](../../capcut-stdraft-builder/reference/STDraft_Protocol.md#draft-structure), then call its documented `apply_video` function with `vid://<vid>`, project/source start 0, the full source duration and original audio volume. Use the source dimensions for the canvas and retain the returned video segment ID for caption binding. This initializes a new draft; do not rebuild an existing timeline this way.

Follow [Automatic Captions](auto-captions.md), reusing the selected draft session for recognition and saving. Apply the complete recognized captions to this original-video draft, then save through the normal edit round below. Preserve the video's duration, order, speed and audio. Missing metadata or a failed initialization is a post-editing blocker, not a reason to call AI Lab to “keep the original and add captions”.

## Handoff from AI Rough Cut

1. Use the selected completed video's returned `stdraft` as the complete import seed. If initial structural validation is needed, ask [capcut-stdraft-builder](../../capcut-stdraft-builder/SKILL.md) to validate the seed; this is an import check, not a recipe to rebuild the timeline. A displayed video card does not guarantee that a usable draft was returned. If it is absent or invalid, preserve the video result and report that post-editing could not start.
2. Inspect the draft before choosing edit targets. The server can return the original editable timeline or a seed draft containing only the rendered video. A single rendered clip supports overlays, but it does not expose the original cut boundaries, text, or mixed audio as separate editable elements. Never invent those elements or infer editability solely from successful rendering.
3. Follow [web-collaborative-editing](../../web-collaborative-editing/SKILL.md) to select or create the target session and obtain its baseline. Reuse a session that unambiguously belongs to the requested work, including an existing empty session. A current server snapshot takes precedence over an older card’s `stdraft`.
4. If the selected session has no cloud draft yet, import the complete seed from step 1 through the session workflow. If it already has a draft, preserve that baseline: incorporating another result requires the user’s requested placement and scope; ask when unclear and do not default to appending or replacing. The current atomic functions do not expose arbitrary timeline merging, so report that limitation when the requested incorporation cannot be expressed. Retain the returned draft/version pair and editor URLs.
5. The current rough-cut card may already link to a separately created Web draft. A new session creates an imported copy; it does not attach to that card's editor. Tell the user which copy is now being post-edited and use the session's editor for subsequent changes. Do not rewrite the original event's card input. If the user means an existing Web draft whose managed session is unavailable, follow the session's missing-context rule rather than silently making another copy.

The current APIs do not expose an operation to bind an arbitrary rough-cut editor URL to a draft session. Do not treat an AI session ID, editor URL, or package key as a draft session ID. Use unified handoff metadata only if a tool actually supplies that contract.

After post-editing begins, AI Lab does not automatically receive Web changes. A request for a new AI rough cut is a new rough-cut version; do not send routine caption or material adjustments back to AI Lab or claim it has the latest edited timeline.

## Prepare the Requested Operation

| Operation | Reference | Input to local application |
| --- | --- | --- |
| Generate caption resources only | [Automatic Captions](auto-captions.md) | Return completed source-timed captions or requested SRT/VTT; no application |
| Recognize and apply captions | [Automatic Captions](auto-captions.md) | Successful source-timed captions and verified VID or workspace/resource-to-clip bindings |
| Search and apply materials | [Materials](materials.md) | Selected resource IDs/URIs, target clips or project intervals, and application parameters |
| Retime a clip | [Builder operations](../../capcut-stdraft-builder/reference/merge_diff.md) | Verified clip ID, source range, project interval, and constant speed or curve |

Complete recognition, search and necessary selections before acquiring the edit overlay. Keep source timestamps unchanged; caption application performs trim and speed mapping. Only use actual source identities and metadata; snapshot tools do not provide an otherwise unavailable workspace asset mapping.

For recognition-only or search-only requests, deliver the returned text or candidates and stop before draft application. For edits, confirm that an existing atomic function expresses the request. Most operations append. Changing an existing material's source or attributes, changing its timing and placement, rewriting a caption's text and clearing an attribute material are each supported as their own operation — except a caption's font, which can only be swapped. Report an unsupported operation instead of appending duplicates or composing lower-level edits. Transition replacement is supported.

For requested retiming, bind the edit to the intended action or shot. Set a constant rate through `update_material` or a ramp through the Builder's `set_curve_speed`. Check the source range against the actual media, preserve neighboring cuts unless the request moves them, and inspect the exported source-frame progression and cut positions. For a ramp limited to smooth footage, verify the selected motion at the target speed. When the edit must retain original speech and action sounds, verify the dialogue around the retimed range and the source audio cues within it.

## Apply and Save One Edit Round

1. Follow `web-collaborative-editing` to check the version and select the current baseline. Existing Web edits take precedence over older local results.
2. Re-check target clips, source bindings, trims, speed and existing content against that baseline. Recompute application parameters when the baseline changes.
3. Read segment metadata only as needed to select targets and prepare parameters; do not implement caption time mapping, layer allocation or structural repairs in this workflow. Hand the operation to [capcut-stdraft-builder](../../capcut-stdraft-builder/SKILL.md); it chooses the function and validates the result. Ordinary application does not require reading the protocol or constructing raw segments here.
4. Pass each operation's `result["draft"]` to the next one and accumulate change IDs, warnings and check results. Each atomic function validates its result; a successful call does not require another manual Builder check. If any call fails, stop this edit round and preserve reusable recognition/search results.
5. After all operations succeed, push the final full draft once. An unchanged result needs no push. On version conflict, use the session recovery workflow rather than overwriting or automatically replaying old edits.
6. Retain the server's returned draft/version pair and editor URL, then open or reuse the corresponding Web editor through the session workflow.

## Delivery

Report the applied changes and their actual limitations. Local success is not a saved cloud draft; saving is not a new rendered video. When the request includes export, verify the new exported result and present that as the post-edit export rather than the old rough-cut preview.
