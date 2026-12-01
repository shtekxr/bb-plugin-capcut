# Material Search and Application

`search_capcut_material` is desktop-only. On Web or mobile, explain this limitation and do not call it or enter authentication recovery. This restriction applies to reusable-material search; template search follows its own workflow.

Use this workflow to find reusable CapCut materials and, when requested, apply them to the current draft. Search through `search_capcut_material`; edit through [capcut-stdraft-builder](../../capcut-stdraft-builder/SKILL.md), and save through [web-collaborative-editing](../../web-collaborative-editing/SKILL.md).

## Search

1. Choose the material category from the user's intended result. Preserve an exact material name; otherwise describe the desired mood, style or purpose in `prompt`.
2. Call `search_capcut_material` with `type`, `prompt` and optional `top_n` (1–20; default 5). It returns an ordered `items` array synchronously; no polling or template renderer is involved.
3. Retain each selected result's `resource_id`, `stdraft_uri` and available title, author, duration and description, together with the search category. For music and sound effects, the optional `preview_url` plays the candidate; it may expire. Apply the material using its stable `stdraft_uri`. Cover URLs are thumbnails.
4. For search-only requests, present the results and stop. If the user asks you to choose and apply, select a fitting result using the returned metadata. Ask for a choice only when it would resolve a material ambiguity. For query-based search, an empty result means no match; refine the query within the same intent or report it. For curated candidates, report that no candidates are available; changing the query does not fill an empty list. Do not invent resource IDs.

Use `type="font"` to retrieve fonts. Fonts, text effects, text templates, face effects, transitions and filters return curated candidates in a fixed order; changing `prompt` does not change their ranking or fill an empty list. Choose among their returned metadata or report that no candidates are available. Music, sound effects and video effects use `prompt` for search in every region.

If a protected tool is unavailable or returns an explicit authentication error, follow [mcp-auth](../../mcp-auth/SKILL.md) to classify authorization. When connected and the tool remains unavailable here, follow New-Task Handoff. Preserve selected resource IDs and URIs if a later draft edit must be handed off; do not repeat the search merely because the editing tools are unavailable here. Do not trigger account OAuth for a missing identity-free renderer.

## Supported Applications

Hand every draft edit to [capcut-stdraft-builder](../../capcut-stdraft-builder/SKILL.md); it owns the functions, their arguments and their validation. This workflow chooses the material, the parameters below and the order of operations. Search type and application operation are different fields.

| Search type | Apply it as | Decisions this workflow owns |
| --- | --- | --- |
| `music` | A background audio track | Project start/duration, source offset, volume; source is `sid://` |
| `sound_effect` | A sound placed at one moment | The event to accompany, project interval, source offset and volume |
| `font` | The typeface of a caption | Pass the full `vimo://` URI. Omitting it falls back to a safe default; a caption's font can be swapped but never removed, because the cloud substitutes an unusable one and the text stops rendering |
| `text_template` | A text template segment | Choose scene-appropriate copy when unspecified, then set the interval and layout; see below |
| `video_effect` | An effect over a project interval | The interval to cover |
| `filter` | A filter over a project interval | The interval to cover; intensity in `[0,1]` |
| `transition` | A transition between two clips | Two contiguous VIDEO clips in the same layer; duration |
| `text_effect` | Word art on a caption | Do not pass word art to a text template or a subtitle-template source |
| `face_effect` | An ordinary video effect | Same parameters as `video_effect`; it is not a separate kind in the protocol |

### Material Parameters

- Use the returned `stdraft_uri` as the authoritative reference and pass it as `source` unchanged. Every helper requires the full URI (`sid://` for audio, `vimo://` for visual materials) and rejects a bare `resource_id`. A different scheme needs an explicitly supported path, not an invented conversion.
- For audio, use a positive returned `duration_ms` to check source offset plus requested playback length. The helper does not fetch source length or loop automatically. For short music, use a supported shorter playback range or choose a longer source. Automatic looping is not exposed by the current atomic function; do not stretch past available media or invent a lower-level loop operation.
- Text-template slot counts are not in the current search result. Preserve known slot metadata or user-supplied slot order; treat the helper's local success as structural validation only. Do not claim that template text placement was visually verified.
- Transition results currently lack default duration metadata. Use a verified duration for that exact resource, or an explicitly established editing choice where supported. Do not infer the duration from an unrelated template or prose caption. Do not move clips merely to satisfy the helper's boundary check.
- Choose restrained filter intensity for an unspecified subtle adjustment; the helper defaults to 1.0, so set the intended value explicitly. Effects and filters always take a project interval and always get their own track.

### Music Selection and Mixing

- When a request specifies a style, instrumentation, instrumental-only music, or an exact recording, check the candidate's description or audition its preview before applying it. A broad cinematic label can cover moods as different as suspense and a business promo. Match the specific mood and check the instrumentation and vocals when requested. If the tool lacks the evidence, use the authorized CapCut catalog's matching title, author and resource ID, or report the property that could not be verified.
- To replace music, verify the target AUDIO segment and the new track's source range. If music and original sound are baked into one mix, recover dialogue or ambience from verified, time-aligned original sources before swapping the mix. Report any original sound that cannot be recovered.
- When background music is requested, apply the verified recording on a separate AUDIO track across the requested interval. Keep the dialogue-bearing VIDEO audio. For a uniformly low soundtrack, choose one constant gain that keeps speech clear. Verify in the saved render that the requested recording is audible under the voice and covers the intended interval.
- For a varying music level, use the speech intervals in project time to choose smooth gain changes. AUDIO volume keyframes use the music's source clock, so map through its source offset and playback speed. Check the saved track identity and gain points, then verify the mix across speech, pauses and the ending. If the snapshot omits the gain curve, check the Web timeline and rendered audio before reapplying it.

### Text Copy and Layout

1. Inspect the target footage at the intended display interval. Use the visible subject, action, mood and editing goal to choose a fitting template and text. Preserve user-supplied copy. When copy is unspecified, recommend a short, scene-appropriate phrase and use it within the requested application; missing copy alone does not require another question. Match the user's language and tone, and avoid inventing names, locations or events. If the footage cannot be inspected, explain that visual adaptation remains unverified rather than claiming a scene-based choice.
2. Always decide the placement and size explicitly — horizontal and vertical position plus horizontal and vertical scale. Respect any user-specified placement or size; choose the remaining values from the canvas, text length, template appearance and available space. Prefer equal horizontal and vertical scale to preserve the template's proportions. Coordinates are centered at `(0, 0)`, with positive x to the right and positive y upward; canvas edges are `-1` and `1`. Scale `1` is the template's default size, not a guarantee that it fits the frame.
3. Place text in a clear area, leaving space from the frame edges and avoiding faces, key subjects and existing captions. Keep it legible against the background and visible long enough to read. Use a suitable template style or shorter suggested copy when needed; do not hard-code one scale or position for every video.
4. Correcting applied text means updating the existing template through the supported operations below, and reporting any capability gap.
5. In the delivery summary, state the chosen copy and placement. Layout selection belongs to this workflow; the atomic function applies the supplied parameters.

## Add, Replace or Adjust

| User intent | Supported | What this workflow must honor |
| --- | --- | --- |
| Add an element | Yes | Retain the returned IDs |
| Replace an existing material's source | Yes | Swapping an AUDIO source keeps the old range and does not check the new media length; verify it |
| Adjust volume, intensity or contents | Yes | |
| Rewrite a caption's text | Yes | Text and word timing are rewritten together; neither can change alone |
| Adjust timing or placement | Yes, on root-level segments | Shortening a caption past its own word timing is refused; rewrite the text first |
| Remove an element | Yes, except a caption's font | Clearing an attribute material needs every key it occupies, or the leftovers become invisible |
| Replace a transition | Yes | Applying one to the same boundary replaces it |

Prior added IDs are hints to re-check against the current draft. Do not remove all AUDIO, TEXT or effect segments to implement a replacement. When a rough cut contains only rendered video, its mixed soundtrack and burned-in graphics are not separate replaceable elements; explain that constraint before attempting a change that requires them.

## Apply and Save

Finish searching and choosing before acquiring the edit overlay. Then follow the shared edit round in [Post-Editing](post-editing.md#apply-and-save-one-edit-round): check the current version, re-check targets, apply locally through capcut-stdraft-builder, inspect the returned validation result, and push the final full draft once. For a combined request, pass each local result to the next operation; do not restart from the old server snapshot for each material.

The atomic function performs local validation. Inspect its returned check_result and warnings; read the protocol only if a specific error or missing target detail requires it. Report any actual limitation. Retain successful search results if application or saving fails. A successful search is not an applied edit, and a local check is not a rendered preview.

This package has no bundled static material library. Search through the tool, or reuse a verified resource supplied by the user or already present in the draft. If a category or required resource metadata is unavailable, report the limitation rather than inventing an ID or assuming a local fallback exists.
