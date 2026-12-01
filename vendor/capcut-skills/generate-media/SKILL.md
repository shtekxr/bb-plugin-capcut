---
name: generate-media
description: Generate CapCut images and video-model clips with a built-in browser. Use motion-video for animated explainers and authored motion graphics; this skill supplies their generated assets.
---

# Generate CapCut Images and Videos

Image and video generation are available only in ChatGPT desktop Work mode or Codex desktop. Work mode alone does not identify the client platform. Determine the current client only from trusted host context or host-provided client metadata, not a chatgpt.com conversation URL or available execution tools; treat a ChatGPT desktop Work request as supported. On ChatGPT Web or the mobile app, explain that generation requires ChatGPT desktop Work mode or Codex desktop and stop before uploading references, opening a parameter card, creating a draft session, or calling generation tools. A `generation_platform_not_supported` error is a platform limit, not an authentication failure; do not retry or use another workflow to bypass it.

Before starting a new generation, check whether the user has supplied a concrete generation prompt in this message or prior conversation. If they only ask to generate an image or video without describing what to generate, guide them to provide their generation requirements and wait; do not open a parameter card. Once a concrete prompt is available, check that a built-in browser is available and that [capcut-stdraft-builder](../capcut-stdraft-builder/SKILL.md) can run to apply the results. Report missing execution capabilities before opening a parameter card or submitting generation. For missing CapCut tools or cards, follow [Provider and Tool Discovery](#provider-and-tool-discovery) before reporting a blocker.

Use the CapCut plugin as the authoritative provider. Start new requests with the appropriate parameter card. The card submits its selection when the user clicks Generate; continue the returned logical task until billing settles and display every successful result.

## Route the Request

For a new animated explainer of a process, stages, a concept or how something works, or an authored motion-graphics film, read [motion-video](../motion-video/SKILL.md) and use its planning and production workflow before opening a generation card. The word "generate", an animation style or a requested duration does not by itself select a video model. Respect an explicit video-model choice; this skill also supplies generated images and footage requested by the parent production workflow. Existing generation cards and submitted tasks continue here using their saved bindings.

Choose by the requested output, not the attachment type. An image used to create a moving scene belongs to video generation; a poster or storyboard frame belongs to image generation.

| Request | Read when needed | Parameter card | Protected generation tool |
| --- | --- | --- | --- |
| Still images, including text-to-image and image references | [Image generation](references/images.md) | `prepare_for_image_generation` | `capcut_image_generate` |
| Video-model clips from text, keyframes, or Omni image/video/audio references | [Video generation](references/videos.md) | `prepare_for_video_generation` | `capcut_video_generate` |

Read only the reference for the current output type. If the user requests both types, handle them sequentially with separate tasks; show only the current type's card in this turn and read the other reference when starting that part. If neither the request nor existing card context establishes an output type, clarify only whether the user wants images or video. Cutting or packaging existing footage belongs to the sibling [video-editing](../video-editing/SKILL.md) skill.

For an existing workflow, use its saved `media_type`, exact card binding, or task/key from the conversation. An “Add references in chat” follow-up continues that card; `operation:"generation_submitted"` reports a task already submitted by the card; `operation:"generation_submission_blocked"` reports its actual blocker. The legacy `operation:"confirm_generation_credits"` continues its exact quote. Do not treat these as new generation requests or reopen parameter selection.

## Provider and Tool Discovery

Resolve only needed plugin tools by exact name suffix; call directly available tools without rediscovering them:

- The parameter card and protected generation tool from the selected route.
- Account-bound `capcut_generation_poll` and authenticated `generation_result` for completion.
- Identity-free `billing_confirmation` when the protected tool requires credit confirmation.
- Account-bound `capcut_generation_cancel` only on explicit cancellation.
- The sibling [capcut-upload](../capcut-upload/SKILL.md) skill selects the upload tools when preparing or adding references and handles `capcut_get_generation_card` for replacement cards.

If a protected `capcut_creation` tool is missing after native discovery, follow the sibling [mcp-auth](../mcp-auth/SKILL.md) skill to distinguish account authorization from a stale task tool list. If the account is connected, execute New-Task Handoff without waiting for a separate request to fork: fork, send the generation goal and progress, and open the fork. For a missing identity-free renderer, use that same handoff after one native discovery attempt without starting account OAuth. An explicit connector refresh-token failure on the mixed connection follows `mcp-auth` account recovery. For connector-level HTTP 502 without a tool result, follow `mcp-auth`'s HTTP 502 branch before any retry.

Before uploading references, creating a draft session, or submitting generation, confirm that this task can natively call and display the selected `prepare_for_image_generation` or `prepare_for_video_generation` card. If the selected parameter card, a required `billing_confirmation` card, or `generation_result` is unavailable here, follow `mcp-auth` New-Task Handoff before the dependent operation. Carry the original prompt and attachment references. If a flow already has a card, quote, `generate_id`, `unique_key`, draft session, or task ID, preserve those exact bindings so the new task continues rather than repeats the request. Never replace a missing card with a text summary or submit a paid operation to test rendering.

Do not use another generator, CapCut desktop/web automation, Computer Use, or browser automation as a generation fallback. Automatic browser actions here are limited to OAuth through `mcp-auth`, the returned paywall workflow below, and opening or reusing the session's editor after a successful draft save through [web-collaborative-editing](../web-collaborative-editing/SKILL.md).

## Prepare and Show the Parameter Card

Preserve available creative requirements, including text and continuity; organize the prompt without materially changing the concept. Every image and video generation submission requires a non-empty prompt, including requests with reference images, videos, audio, or keyframes. Do not invent a prompt merely to satisfy validation.

1. Extract explicit settings into the card fields described in the selected reference. Normalize unambiguous model names and values; show `adaptive` as **Fit**. An explicitly requested aspect ratio in the prompt has highest priority: pass it as `ratio` rather than replacing it with a reference's ratio. Understand the request semantically, including Chinese descriptions and forms such as “9x16”, “9×16”, or “宽9高16”, and normalize an unambiguous aspect ratio to the tool-supported value `9:16`. A literal time, dialogue, pixel dimension, or scene detail is not automatically an output aspect ratio. Do not rely on textual number matching or pick the last ratio mentioned when the intent is ambiguous. Otherwise preserve explicit settings; omit missing or ambiguous choices so the renderer applies its defaults. Images default to Seedream 4.3 at 2K; video defaults to Seedance 2.5 at 720p for 5 seconds. Quality defaults to medium only for models that expose a quality setting; omit unsupported quality controls. With no explicit ratio, visual references use Fit, and no visual references use 16:9. Omit invalid or explicitly model-incompatible values and briefly explain the conflict before rendering the card.
2. For already attached references, follow `capcut-upload` before opening the first card. Reuse successful uploads; preserve attachment order and each original base `file_name`. Use image ImageX URIs and public-finalized video/audio VIDs according to the selected reference. Never substitute a local path, attachment handle, public URL, workspace ID, or workspace asset ID. `file_name` is card metadata only and must be omitted from generation specs. Report failed or incompatible files and preserve successful identifiers; do not silently drop references or change models.
3. Render the selected parameter card once for every new request, even when all settings are explicit. Include available prompt, settings, and references with their file names. Do not ask for the same attachments again.
4. Introduce the card with a short paragraph in the user's language, placed before the card where the host supports it. Use the successful tool response, not guessed defaults: briefly describe the requested subject when supplied, the selected model's display label from `models`, and `selection`'s count, resolution, ratio (show `adaptive` as **Fit**), plus quality or per-video duration in seconds (`selection.duration_ms / 1000`) when applicable. For video wording and an example, see [Video generation](references/videos.md#prompt-and-card-fields). Quote `credit_estimate.estimated_credits` as the estimated cost for the whole selection, including zero; do not multiply by count or describe it as an actual deduction. If `credit_estimate` is absent, say the estimate is temporarily unavailable instead of inventing a number. Guide the user to click Generate to continue or Change settings to adjust settings, using the returned `action_label` and `edit_label` when naming buttons. For example, when the returned image settings are Seedream 4.3, one image, 3:4 and 2K, with an estimate of 8 credits: “I’ll use Seedream 4.3 to create one 3:4 Pikachu character image at 2K for an estimated total of 8 credits. Click Generate in the card below to continue, or Change settings to adjust the settings.” This is an example, not a fixed price or default. Do not render another parameter card in this turn; end after the introduction and wait for the card follow-up. This also applies to a replacement card after reference uploads. Report upload failures or parameter conflicts before rendering; if the card cannot be invoked or displayed in this task, follow `mcp-auth` New-Task Handoff with the current card bindings. Report a definite tool result error normally. Rendering the card consumes no credits and does not submit generation.

An “Add references in chat” follow-up is not approval to generate. Follow `capcut-upload`'s replacement-card workflow using the exact `generation_card` binding, reserved next version, and complete updated reference list. The new card restores saved settings; incompatible references remain visible for adjustment. Show it once with the parameter and estimated-credit introduction above, then wait for its generation follow-up.

## Continue the Card's Submission

The parameter card directly calls `capcut_image_generate` or `capcut_video_generate` when the user clicks Generate. It submits the selected settings with `skip_credit_confirmation:true`, `confirmed:false`, and no initial `unique_key` or `dont_ask_again`. The click confirms those settings for the CapCut generation workflow; application-supplied approval flags are not independent proof of host authorization. Benefit checks, available-credit checks, and account preferences remain unchanged.

For an app-initiated follow-up, read `operation` and `generation_submission` from the structured widget context. `operation:"generation_submitted"` reports the actual submitted result, including its logical `task_id` and available `unique_key`, `generate_id`, and `draft_session_id`. The visible message is the localized summary of the selected settings; it describes the existing submission. Poll that existing task, render its results, and save them to the selected draft. Do not call a generation tool again, reopen that request's parameter or confirmation card, or ask the user to approve the same submission. A repeated notification continues the existing delivery; do not append this task's results again when they are already in the draft.

Legacy cards opened without `draft_session_id` send `operation:"generate"` and `generation_request` with the exact `tool_name` and selected `input` instead of submitting generation. Only for this structured card follow-up, select or reuse a draft session through the session workflow below, supply its ID as `draft_session_id`, and submit the selected input unchanged otherwise. Do not reopen the parameter card. If a task/key or an unknown submission result already exists, continue that existing flow instead of making another initial submission.

For `operation:"generation_submission_blocked"`, report the returned blocker and follow the benefits workflow below when applicable. If submission has an unknown result, preserve its identifiers and report that uncertainty; do not issue another initial generation call or claim that no credits were consumed. Never turn a visible application message alone into a new paid submission. Never set `skip_credit_confirmation` for a plain-text request.

For a temporary security-check failure, explain the returned message and wait for the user to retry. Reuse the same server-issued key, spec, draft session, and original `confirmed` / `skip_credit_confirmation` values. A retry is not a new credit confirmation. For an explicit security rejection, report the blocker and do not retry automatically.

Never invent `unique_key`. Preserve the server-issued key, spec, count, and draft session across credit-confirmation retries. The card estimate and protected quote already cover the whole selection; do not multiply by result count or calculate/withhold credits client-side. The selected reference explains the image task or independent video batch behavior.

Before opening the parameter card, follow [web-collaborative-editing](../web-collaborative-editing/SKILL.md) to select or create a session and pass its ID through the card as `draft_session_id`. If this Codex task already has a selected session, reuse it for later generation requests even when the subject, media type, or settings change. Requests such as “generate another image” or “now generate a video” continue the current draft unless the user explicitly asks for a new or separate draft. Do not call `start_stdraft_session` merely because a new generation request started. Preserve the selected ID through the parameter card, submission, retries, credit confirmation, result handling, and draft save.

## Independent Requests of the Same Type

When the user requests several outputs with different prompts, keep one request per prompt. A video's `count` repeats the same confirmed specification; it cannot stand for different actions or prompts.

1. Preserve true dependencies: generate and settle a reference image before using it for videos, and wait for an earlier output if the next request needs its content. Once a shared reference is available, videos based only on that reference can proceed independently.
2. Keep an ordered record for each requested output: its prompt, exact parameter-card binding, confirmed selection, submission result, draft session, server-issued key, accepted task ID, next poll time, billing state, and results already displayed or written. A follow-up applies only to its bound request. Never infer another request's parameter or credit approval from it.
3. As soon as an independent request's card reports a successful submission, save its accepted task before advancing. If another requested output still needs a parameter card, show that next card directly, then end the turn under the existing single-card rule. Retain accepted tasks across that pause and resume them on the next follow-up; do not wait for the first result card or draft push before offering the next independent request's card. Do not resubmit a task already accepted by its card. Pending credit confirmation stays bound to its original request.
4. When all currently available confirmations have been handled and no parameter or credit card requires ending the turn, poll accepted tasks in turn. Respect each task's own `next_poll_after_ms`; a slow task must not block checking another task that is due. Preserve failures, paywalls, and cancellation per request, settle every started task, and never resubmit an accepted task because another request failed. Cancel only the tasks the user actually identifies.
5. Display each settled task's successful results once and report its actual credits. For requests targeting the same draft, collect their successful resources and append them in requested-output order, then child-task order, in one serial edit round after those tasks settle. Keep different draft sessions separate. If the user explicitly asks to insert one result sooner, complete its edit round before taking the next baseline; never push the same draft concurrently or append a result twice.

## Benefits and Credit Confirmation

Dispatch only on the protected tool's response:

1. **Queued:** Save the actual logical `task_id` and returned `unique_key`, then poll. A parameter-card task is already submitted; do not submit or confirm it again. Do not claim submission until a normal response provides a non-empty logical `task_id`.
2. **`PAYWALL_REQUIRED`:** Prioritize `paywall_reason` over the generic `message` and explain it in the user’s language: for `membership_upgrade`, say the current membership does not cover this generation and requires an upgrade; for `credits_purchase`, say the account has insufficient credits and requires a credit purchase. Do not combine known reasons into “insufficient benefits or credits”. If the reason is omitted, explain the returned message without guessing the cause. Follow the purchase-page workflow below. When `benefit_check_label` and `benefit_check_url` are returned, this turn’s final reply must include their clickable Markdown link without waiting for the user to ask. Translate only the reason explanation; preserve the label even if its language differs from the conversation. Wait for the user to complete the purchase before retrying.
3. **`CONFIRMATION_REQUIRED`:** If this follows a parameter-card Generate click carrying `skip_credit_confirmation:true`, report that submission was blocked and stop. For other requests, the exact total quote is `confirmation_card.input.credits_amount`. Call `confirmation_card.render_tool_name` once with `confirmation_card.input` unchanged, then wait for explicit user approval. If a changed quote returns another confirmation card, render it and wait again.

The credit-confirmation follow-up carries `operation:"confirm_generation_credits"` and `credit_confirmation`. Match its `tool_name`, `unique_key`, and `credits_amount` to the displayed quote. Retry that exact generation tool with the preceding arguments unchanged except `confirmed:true` and the checkbox choice. Forward `dont_ask_again:true` only when the user checked **Don't ask again** and confirmed; otherwise omit it or pass false. Never approve charges on the user's behalf or reuse a key for changed parameters.

The saved preference applies to the current CapCut account across image and video generation. Later new requests still start with `confirmed:false`, no `unique_key`, and no `dont_ask_again`; the server decides whether to skip the credit-confirmation card. Shortfalls still require the purchase-page workflow. Generation submission, withholding, compensation, and settlement remain server responsibilities.

### Purchase Page

The server calls `RequestBenefitCheck` with the actual benefit list and `draft_session_id`. Inspect the current task's in-app browser pages and match the URL's `session` parameter to `draft_session_id`; reuse only that session's open CapCut Web page without navigating or reloading it. Otherwise, automatically open the exact returned `benefit_check_url` in Codex's in-app browser without another confirmation, using the browser tools below.

This turn’s final reply must include a direct Markdown link using the returned `benefit_check_label` verbatim and the exact `benefit_check_url`, whether the page was opened, reused, or failed to open. This is required on the first paywall response, not only after a request for a purchase link. The tool's text result also provides this link for reuse. Never translate or rephrase the label, even when it is in a different language from the conversation, or replace the link with a statement that the page is open. The server provides the Starling translation or the configured English fallback:

```text
[<benefit_check_label>](<benefit_check_url>)
```

Replace the placeholders with the returned values. This link must open the URL directly, without a follow-up prompt, automatic chat message, another model turn, or a second confirmation. Do not use `codex-followup` for this link. Direct link clicks follow Codex's browser preference; do not claim that a Markdown link forces the in-app browser. If the label is omitted because the reason is unknown, explain the returned message without inventing a purchase action label; still follow the automatic opening workflow.

Before ending the turn, verify that the final reply contains the rendered link with the returned label, not only the purchase explanation or browser-opening status. A Japanese label stays Japanese in a Chinese reply; do not substitute a Chinese purchase label. A link shown only in a tool result or progress update does not fulfill this requirement.

When a new purchase-page tab is needed, call `mcp__codex_app__open_in_codex` with `target={"type":"browser","url":<benefit_check_url>}`. If only Computer Use is available, use `cua.createBrowserTab("iab", benefit_check_url, { visible: true })` under that tool's instructions. For an explicit request to open the purchase link again, navigate the matching tab to the exact returned purchase URL, or open it if absent. If no in-app browser is available or opening fails, report that the page could not be opened in Codex; do not fall back to the system browser. Opening the purchase page must not resubmit generation.

Preserve the complete purchase URL, including `codex_benefit_triple_id`; the page uses it to retrieve this interception’s benefit list. Do not replace it with the ordinary editor URL. If the link expires, explain that the original operation must be retried to obtain a new link.

The page handles the membership or credit purchase prompt. Opening it neither approves a purchase nor proves payment succeeded. For a parameter-card request, wait for the user to complete the purchase and retry Generate in the existing card. Legacy confirmation retries retain their exact request and quote. Report tool failures without inventing a purchase URL.

## Polling, Cancellation, and Settlement

Poll `capcut_generation_poll` with the exact logical `task_id`, not a downstream Matrix ID. A video batch uses one logical task for all children.

- While `next_action=poll_generation`, wait at least `next_poll_after_ms`, then poll the same task. Do not impose a client-side poll limit or resubmit because polling is slow.
- Show available wait estimates on the first poll response, meaningful estimate changes, or stage changes. Do not display percentage progress. Convert `estimated_remaining_time_ms` to an approximate duration such as “about 2 minutes remaining”; it includes queue wait and generation, but excludes billing settlement. If only `estimated_queue_time_ms` is available, say “about 1 minute in queue”, without implying a completion time. Batch estimates already cover all unfinished videos; do not add them together or multiply by count. When estimates are absent, show the task status only, such as “queued” or “generating”. Do not infer an ETA from `next_poll_after_ms`, promise a precise countdown, or narrate empty polls.
- Treat `queued`, `running`, and `unknown` as non-terminal while polling is requested. Even a terminal media status can still require billing settlement; continue until `next_action=none`.
- The server handles generation polling, settlement, and watermark processing. Client polling retrieves saved progress and results; stopping polling is not cancellation.
- When `delivery_failed=true`, generation has succeeded but some watermark or preview processing failed. Report the returned message and `actual_credits`, preserve any returned resources, and do not claim a refund or automatically generate again.
- On a poll transport failure, retry the same logical task. On explicit cancellation, call `capcut_generation_cancel` once and follow its `next_action` until task and billing are terminal; a cancellation acknowledgement alone is not completion. Cancellation does not refund normally withheld credits; report the final `actual_credits` and do not promise a refund. Requests with no withholding incur no cancellation charge.
- On settled `failed` or `canceled`, report the safe error or cancellation without claiming successful media. For `partial_succeeded`, preserve every successful resource and report the partial result. Use each returned `failures[].message` and include its `error_code` when present; the same applies to explicit generation submission errors. Do not replace a specific failure reason with a generic failure notice.

## Display Every Result

After `status=succeeded` or `status=partial_succeeded`, `next_action=none`, and settled billing:

1. Preserve every returned resource in array order (child-task order for video batches).
2. Call authenticated `generation_result` once with only the settled `task_id`. The renderer reads owned results and settled billing itself; do not pass resources or reconstruct billing inputs.
   Keep this result renderer inline in the conversation. Do not open the Widget, its resource URI, or a generated media preview URL in a browser tab. This does not change the later draft delivery: after the generated media is saved to the draft, still open or reuse that session's `embed_editor_url` through `web-collaborative-editing`.
3. If rendering fails with `generation_result_url_invalid`, report the preview failure and retain the task ID and all successful resources' stable identifiers. `capcut_batch_media_url` does not update the task snapshot, so resolving URLs separately cannot repair this card. Do not invent URLs, repeat generation, or claim the card was displayed. Continue the draft workflow below with the returned stable media references.
4. Include `actual_credits` from the settled poll in the response text. Never infer the charge from the estimate or a balance change. Preserve all successful results, including a partially successful video batch.

Use the editor links returned by a successful draft save, following the draft delivery workflow below; do not fabricate CapCut links. Never expose cookies, OAuth tokens, access keys, upload credentials, request headers, Matrix task IDs, raw downstream responses, signed reference URLs, or paywall internals beyond the safe reason and URL. Parameter cards, confirmation cards, and paywalls are not successful generation results.

## Add Results to the Session's Draft

Generated media belongs on the user's timeline, not only in the result card. Every successful result from this generation goes into the draft, in the returned resource order. For several independent requests, use the collection and insertion order above. This generation was already submitted with a `draft_session_id`, so the target draft is settled — do not select or create another session here.

1. **Take the baseline** through [web-collaborative-editing](../web-collaborative-editing/SKILL.md)'s edit round. An empty `server_package_id` means this session has no draft yet; the first push creates it.

2. **Append the results in returned resource order** with [capcut-stdraft-builder](../capcut-stdraft-builder/SKILL.md)'s `apply_video`, passing `meta_type="photo"` for images. Compute each `start_ms` so the clip follows the last segment on the main track: with the time range already taken, the builder stacks the clip as picture-in-picture instead, which is not what appending means here. Reference the media by the identifier the result already carries — `vid://<vid>` for video, `tos://<uri>` for images — and let the push copy them into the user's workspace. An image holds a single frame and carries no duration of its own, so give each one 5000 ms.

3. **Push and deliver** through the same edit round, ending with its Deliver steps.
