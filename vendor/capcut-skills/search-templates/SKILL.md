---
name: search-templates
description: Search and recommend CapCut video templates through the installed CapCut plugin's MCP tools, poll results, and present interactive result cards. Also use when a user asks to open a selected CapCut template in a built-in browser. Use for every CapCut template search, recommendation, or creative-inspiration request, including prompts addressed to or tagging @CapCut and requests for similar edits, hooks, story structures, pacing, transitions, visual styles, soundtrack moods, trends, or image/video matches. Use the plugin workflow for search instead of Computer Use, the CapCut desktop app, the CapCut website, or web search unless the user explicitly asks to operate that UI. For multimodal search, upload local or attached media through capcut-upload.
---

# Search CapCut Templates

Use the CapCut plugin's MCP template search as the authoritative source for templates and template-based creative inspiration.

## Provider and Tool Priority

For template discovery requests that do not explicitly require another source or UI surface, make resolving or invoking the CapCut plugin's MCP tools the first provider action. For a selected-template opening request, follow **Open a Selected Template** instead of starting another search. Do not enumerate installed applications, inspect CapCut UI state, or launch another surface before resolving search tools.

Do not launch or control the CapCut desktop app, open or navigate the CapCut website, or use Computer Use, an in-app or system browser, shell UI-launch commands, or generic web search to discover, search, or recommend CapCut templates. This applies even when those surfaces are installed, open, or already signed in and when the prompt addresses or tags `@CapCut`. Use UI automation only when the user explicitly asks to operate that desktop or web surface instead of using plugin search.

Do not automatically open a browser after search results render. The card's **Use template** button opens the selected template directly through the host's link bridge. Handle explicit chat requests to open a selected template under **Open a Selected Template**. OAuth browser launches follow the sibling `mcp-auth` skill.

## Open a Selected Template

**Use template** opens the MCP-provided `page_url` through the host's link bridge without a model turn. Use the returned link unchanged; do not choose a destination by device type or construct a deeplink from template IDs. Explicit chat requests to open a selected template need no further confirmation:

1. Use the selected result's returned `page_url` verbatim, including all query parameters. Accept a user-supplied HTTPS URL only when its origin is `https://www.capcut.com` and its path starts with `/template-detail/`. If the selected result has no URL, direct the user to its **Use template** button.
2. For a returned CapCut OneLink (`https://capcut-yt.onelink.me/W3Oy/sabskhsf`) or `capcut://` target, use the host's available native-link action. For a CapCut website HTTPS URL, use the built-in browser: call `mcp__codex_app__open_in_codex` with `target={"type":"browser","url":<selected URL>}`, or use `cua.createBrowserTab("iab", selected_url, { visible: true })` when only Computer Use is available.
3. If the required link-opening capability is unavailable or opening fails, report the limitation and direct the user to **Use template**. Do not switch to a system browser, run another template search, or start editing the template as part of this opening request.

## Understand the Goal

Extract constraints already present in the request:

- Story or communication goal
- Target platform, duration, and aspect ratio
- Audience, mood, pacing, and visual style
- Soundtrack mood, genre, energy, vocals, beat-sync, and original-audio preferences
- Available image or video context, distinguishing local/attached files from reusable video Vids and public image URLs

Proceed when the request is actionable. Ask only for a missing source file or a choice that would materially change the result.

## Multimodal Preparation (Mandatory)

Complete this preparation before calling `capcut_template_search` whenever image or video context is part of the request.

1. Classify every context asset:
   - A local path or user-attached video/image must be uploaded first.
   - An existing CapCut video `vid` may be reused without uploading.
   - An existing public downloadable image URL using `http` or `https` may be reused without uploading or URL resolution.
   - Do not pass audio as template-search context.
2. For any local or attached media, load and follow `capcut-upload` once for the complete video/image batch.
3. Require every uploaded video result to satisfy `capcut-upload`'s success/finalization contract and have a non-empty `vid`. Use that `vid` in the template-search video asset. Do not resolve or pass a URL or Uri for an uploaded video.
4. Collect every successful uploaded image `uri`. Call the MCP tool whose name ends with `capcut_batch_media_url` once with `uris` containing the complete image-Uri batch. Match each returned `images[].url` to its input `images[].uri`. Reuse the authorization scope established by `capcut-upload`; do not ask again for image-link access already covered for this search. If that visibility was not covered and consent is required, resolve it once for the complete image batch before this step.
5. Require a non-empty public `http` or `https` URL for every uploaded image. Use only that URL in the template-search image asset; never pass the ImageX Uri to `capcut_template_search`, even as supplemental identity.
6. Do not call `capcut_template_search` until every requested context asset has completed its required preparation. If upload, video finalize, or image URL resolution fails, report the failed stage and preserve successful resource IDs. Proceed with a subset only when the user explicitly asks.

For a mixed uploaded batch, the required order is:

```text
capcut-upload -> capcut_batch_media_url (images only) -> capcut_template_search -> capcut_template_search_poll_v2 -> templates_preview_v2 (non-empty success only)
```

For example, after the uploader returns one video Vid and one image Uri, resolve the image before searching:

```json
{
  "uris": ["tos-bucket/path/reference.png"]
}
```

Use the matching URL from the media-URL result:

```json
{
  "images": [
    {
      "uri": "tos-bucket/path/reference.png",
      "url": "https://example.image.host/reference.png?..."
    }
  ]
}
```

The final search assets then contain the image URL and video Vid, never the local paths or image Uri.

## Search Workflow

Use the tool whose name ends with `capcut_template_search` for requests about video creation ideas, templates, references, formats, hooks, structures, pacing, transitions, visual styles, soundtrack moods, trends, or “how should I cut this.”

1. Resolve only the plugin-provided tools required by this request. Text-only searches require `capcut_template_search` and `capcut_template_search_poll_v2` from `capcut_creation`, plus the public `templates_preview_v2` on the same mixed connection; add `capcut_batch_media_url` only when local or attached image context must be prepared. Discover each required tool by its exact suffix; public renderer availability does not prove account authorization, and account-tool availability does not prove the renderer is loaded. Use the host's supported tool-discovery mechanism when a required tool is deferred; call a directly available tool without rediscovering it. Let `capcut-upload` resolve its credential tool because namespaces may differ between installations.
   - If an account-bound tool is missing after one correct discovery attempt or returns an explicit OAuth error, follow the sibling `mcp-auth` skill to classify authorization. When connected and the tool remains unavailable, follow New-Task Handoff before submitting a search. When login is needed, complete recovery and retry native discovery once.
   - If native `templates_preview_v2` is missing after one correct discovery attempt, do not start account OAuth. For an explicit connector refresh-token failure on the mixed connection, follow `mcp-auth` account recovery. Otherwise, execute New-Task Handoff before submitting a search without waiting for a separate request to fork: fork, send the original query and prepared asset references, and open the fork. Report a blocker only after the host handoff tools have actually been discovered and attempted.
   - If a search was already submitted before the preview check, preserve its `search_id` and hand it off for polling or native preview in the new task. Do not submit the same search again, call legacy `capcut_template_search_poll` to extract records, or turn its records into a link list.
2. Complete the mandatory multimodal preparation above when assets are present.
3. Search with the user's creative goal rather than only a literal title. Preserve the user's language and include supplied platform, ratio, mood, pacing, industry, event, or music atmosphere. Even with assets, make `query` understandable on its own: describe the subject and relevant style or pacing from the user's request and reference content you have actually inspected, instead of only saying “find templates like this image.” Do not invent missing constraints or unseen media details. The server may ignore assets where multimodal search is unavailable; do not infer the user's region or claim that returned templates were visually matched to the references. When the user explicitly requests an assets-only search, omit `query`; at least one prepared asset is then required.
4. Set `count` to the requested amount or `10`. Template search returns at most 10 results and uses the streaming search interface in its background worker.
5. Include at most 16 `assets`, only for successfully prepared image or video context. Build each asset with the MCP schema fields below; do not pass audio assets.
   - `asset_type`: required, either `image` or `video`.
   - Images must include a public downloadable `url` using `http` or `https`. Never include `uri`.
   - Videos must include an uploaded or previously supplied VOD `vid`. Do not include video `url` or `uri`.
   - Include `asset_id` only when the caller already has a stable ID. Otherwise let the server derive one from `vid` or `url`.
   - Include known `width`, `height`, `duration_ms`, and `aspect_ratio`; omit unknown values.
6. Call `capcut_template_search` only after constructing the complete prepared asset list. Preserve the returned `search_id`; this call only submits the search and does not contain template results.
7. Poll `capcut_template_search_poll_v2` with that exact original `search_id`. The poll response contains only task lifecycle fields and `total`; it never contains template records. Treat `status: running` as non-terminal regardless of `total`; when `terminal` and `next_action` are present, require them to be `false` and `poll_result`. Do not finish, shorten the query, submit another search, or call `templates_preview_v2`. Wait at least `next_poll_after_ms`, then poll the same `search_id` again. Continue until `status` is `succeeded` or `failed`; when `terminal` is present on those responses, require it to be `true`. Do not impose a client-side poll limit. Treat contradictory status, terminal, or next-action fields as a protocol error instead of guessing the next action.
8. When the terminal result has `status: succeeded` and `total > 0`, call `templates_preview_v2` exactly once with only the original `search_id` returned by `capcut_template_search`. Do not pass the poll result, templates, media URLs, or any manually reconstructed data to the preview tool. The identity-free preview tool reloads the Template list persisted under the canonical `search_id` in ABase for 15 days. When terminal `status` is `failed`, do not call the preview tool or resubmit the search.
9. Keep the gallery's inline cards as the complete visual result. Do not add text links below the gallery. Users open a template directly with its **Use template** button; the card's play button only controls preview playback. Do not expose `template_url`, raw responses, trace data, credentials, cookies, tokens, headers, or `sign_info`.

Example asset payloads:

```json
{
  "query": "Find fast-paced product launch templates matching these references",
  "count": 10,
  "assets": [
    {
      "asset_type": "image",
      "url": "https://example.com/reference.jpg",
      "width": 1080,
      "height": 1920,
      "aspect_ratio": "9:16"
    },
    {
      "asset_type": "video",
      "vid": "v0287example",
      "duration_ms": 12000,
      "aspect_ratio": "9:16"
    }
  ]
}
```


Do not automatically open any template after search completes. Report how many results were found and the useful creative directions without claiming that a template page opened. The card handles button clicks directly; handle explicit chat requests to open a selected result under **Open a Selected Template**.

Only when a terminal poll result has `status: succeeded` and `total == 0`, retry once with a shorter query that preserves the core goal. Apply the complete polling workflow to the retry's new `search_id`. If that terminal retry is also empty, report that no matching CapCut template was found and suggest one or two refinements. Never infer an empty result from a non-terminal response, and do not open a browser for an empty result.

## Tool Discovery

- Match CapCut tools by their name suffix instead of hard-coding namespace casing.
- Expect protected `capcut_template_search` and `capcut_template_search_poll_v2` and public `templates_preview_v2` on the mixed `capcut_creation` server; suffix matching also supports older split-server installations.
- Resolve plugin-provided CapCut upload, media-URL, template-search, polling, and preview tools as the first provider action. Never fall back to a generic provider, Computer Use, the CapCut desktop app, the CapCut website, or browser/web search; use another source or UI surface only when the user explicitly requests it.
- Never request or expose cookies, bearer tokens, STS secrets, raw headers, `sign_info`, or downstream raw responses.

## Failure Handling

- If submission returns `query_required`, no search task was created. Unless the user explicitly required an assets-only search, retry once with a self-contained non-empty `query` derived from their stated goal and reference content already inspected, preserve `count`, and omit `assets`; do not upload or resolve the same media again. If there is not enough information to write that query, ask for the desired subject or style. If the user explicitly required assets-only search, explain that this request needs text search and stop without silently changing their intent. After a successful retry, follow the normal polling workflow with its returned `search_id`.
- If the Codex MCP connector reports HTTP transport status 502 without a tool result, load and follow the sibling `mcp-auth` skill's HTTP 502 handling. Do not apply this to a tool result or `isError` message that merely mentions 502, and do not retry, switch providers, or start OAuth before that branch completes.
- Apply the tool-discovery and authentication classification in Search Workflow step 1 before any recovery. If the native preview remains unavailable after discovery, complete the automatic New-Task Handoff through `mcp-auth` before returning a manual prompt. If account authorization remains incomplete, report that blocker; never fall back to legacy polling or preview, another provider, Computer Use, the CapCut app or website, or browser/web search.
- If the identity-free `templates_preview_v2` tool cannot be invoked or displayed in this task, follow `mcp-auth` New-Task Handoff with the existing `search_id`; an explicit connector refresh-token failure on the mixed connection follows its account recovery first. If the tool returns a definite result or service error, report that error instead of resubmitting the search. Do not start account OAuth for a presentation failure.
- If `templates_preview_v2` reports that the result is unavailable or expired, explain that persisted template results expire after 15 days. Do not pass cached templates or URLs, reconstruct the poll payload, or submit a replacement search unless the user asks for a new search.
- If async template search returns `status=running`, require `terminal=false` and `next_action=poll_result` when those fields are present, ignore `total` as a final-result signal, continue polling the same `search_id` after `next_poll_after_ms`, and do not resubmit it.
- If async template search returns terminal `status=failed`, stop polling without resubmitting and report its safe error.
- A user may have at most five running template searches. If submission returns `template_search_busy`, keep polling existing searches when their `search_id` values are available; otherwise wait briefly before submitting once more.
- If a local/attached asset cannot be uploaded, do not send its local path to template search.
- If an uploaded image Uri cannot be resolved by `capcut_batch_media_url`, do not pass the Uri directly or invent a URL.
- If an uploaded video does not return a public-ready Vid, do not substitute a local path or URL.
- If a card has no valid template page URL, keep it visible for preview but do not claim it can be opened.
