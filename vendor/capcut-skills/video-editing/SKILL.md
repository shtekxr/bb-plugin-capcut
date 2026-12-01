---
name: video-editing
description: Create and edit videos with CapCut, including automatic subtitle recognition and application, rough cuts, and draft materials. Caption-only requests use the automatic-caption workflow.
---

# Video Editing

This skill routes requests and connects workflows. AI rough cuts produce an initial video; post-editing generates caption resources, searches materials, and applies captions and materials to an existing draft. Select the scenario that matches the user's current intent and read only its relevant documentation.

On ChatGPT Web and the mobile app, this skill supports AI rough cuts and the uploads needed for them; template search follows its own skill. Automatic captions, reusable-material search, and all post-editing of cloud drafts are available only in ChatGPT desktop Work mode or Codex desktop. Explain the limitation before uploading for an unsupported request, creating a draft session, or calling those tools. Platform-not-supported errors do not enter authentication recovery or New-Task Handoff.

By default, use Computer Use only to inspect the editor and verify previews, not to modify the draft through browser UI interactions. Make draft changes through the [Post-Editing](references/post-editing.md) workflow.

If the current task cannot call a required CapCut tool or display an editing card, follow [mcp-auth](../mcp-auth/SKILL.md) to classify authorization. When the account is connected or the identity-free card remains unavailable after native discovery, execute its New-Task Handoff without waiting for a separate request to fork: fork, send the original edit goal and completed progress, and open the fork. Include draft session, AI Lab task, event cursor, subtitle batch, and resource IDs when present; do not repeat a submitted operation.

Displaying or re-displaying an existing AI Lab plan is a presentation step. Follow [Plan Presentation](references/ai-rough-cut.md#plan-presentation) to put the complete provider plan above the buttons in the card; it does not start or submit an edit.

## Contents

- [Scenario Routing](#scenario-routing)
- [Scenario One: AI Rough Cut](#scenario-one-ai-rough-cut)
- [Scenario Two: Post-Editing](#scenario-two-post-editing)
- [Documentation Guide](#documentation-guide)
- [Context and Delivery](#context-and-delivery)

## Scenario Routing

For a designed video authored with HyperFrames, follow [motion-video](../motion-video/SKILL.md). It renders individual shots and assembles the authored sequence through the existing upload, draft and collaboration capabilities; that import is not an AI rough-cut request. Continue using this skill for editing its saved CapCut draft when no HyperFrames source change is needed.

For requests such as “recognize and add subtitles”, “add captions automatically”, or “keep the original video and add subtitles”, you must read [Automatic Captions](references/auto-captions.md) and use the automatic-caption/post-editing workflow. This applies to raw uploads as well as existing drafts. Do not call `capcut_ailab_start_edit`, `capcut_ailab_submit_plan_response`, or `capcut_ailab_poll_edit_progress` to fulfill a caption-only request. Missing drafts, long transcripts, truncated tool output, slow recognition, or application/save failures do not permit switching to AI Lab; use the caption workflow's recovery rules.

| Scenario | Selection Criteria | Typical Requests | Workflow |
| --- | --- | --- | --- |
| AI rough cut | Create an initial video from source videos and/or images, or restructure its edit, pacing and story | “Cut this footage into one minute” or “Re-edit it with a different story structure” | [AI Rough Cut](references/ai-rough-cut.md) |
| Post-editing | Generate caption resources, search materials, or apply captions and materials to an existing draft or rough cut | “Generate captions/SRT”, “Add captions to that video”, or “Add background music, filters and transitions” | [Post-Editing](references/post-editing.md) |

Use AI rough cutting only when the user requests cutting, restructuring, or assembling footage. For combined requests such as “Cut this footage to one minute, then add captions and music”, complete only the rough cut on ChatGPT Web or mobile and explain that the remaining post-editing requires ChatGPT desktop Work mode or Codex desktop; on desktop, hand the selected result to post-editing and continue. “Edit this video by adding subtitles” is a caption request, not a request for a rough cut. Requests solely to generate caption resources, search materials, or apply captions and materials go directly to post-editing on desktop. Reuse the goals, parameters and authorization already established in the conversation. Ask only when required information is missing or the target is ambiguous.

## Scenario One: AI Rough Cut

**Input:** Videos and/or images with creative direction, or an existing AI rough-cut task and plan feedback.

1. Upload footage as needed and use AI Lab to create or continue the rough-cut task.
2. Follow [AI Rough Cut](references/ai-rough-cut.md) to handle progress, plan feedback and result cards.
3. Return the selected rough-cut video and retain its draft and task context. If post-editing is also requested, follow [Rough-Cut Handoff](references/post-editing.md#handoff-from-ai-rough-cut). When the brief requests background music, confirm it plays in the selected cut and apply missing music in post-editing before completing the request.

Restructuring the story creates a new rough-cut version. AI Lab does not automatically inherit post-editing or Web changes; do not assume it holds the latest draft.

## Scenario Two: Post-Editing

Post-editing is available only in ChatGPT desktop Work mode or Codex desktop. On ChatGPT Web or the mobile app, stop before preparing resources, creating a draft session, or editing a cloud draft; explain that this workflow requires ChatGPT desktop Work mode or Codex desktop.

Before opening, applying changes to, or saving a cloud draft, check for a built-in browser and follow the cloud-editing capability requirements. Caption recognition and material search alone do not require a browser.

**Input:** Media and a caption-recognition request, a material-search request, or an existing draft/selected rough cut and an application request. Generating caption resources or searching materials alone does not require an existing draft.

Follow [Post-Editing](references/post-editing.md) to establish the starting point, then select the capabilities needed for this request:

| Capability | Actions | Detailed Workflow |
| --- | --- | --- |
| Automatic captions | Generate and return caption resources; when captions should appear in the video, bind them to target clips and apply them through the atomic function | [Caption Recognition and Application](references/auto-captions.md) |
| Material search and application | Search and return candidates; when application is requested, select materials and call the corresponding atomic functions. For text templates, supply scene-appropriate copy when unspecified, set the layout and inspect the preview | [Material Search and Application](references/materials.md) |

When the draft needs editing, prepare captions and materials first, then check the version, call the atomic functions and save the final draft within one edit round. See [Apply and Save](references/post-editing.md#apply-and-save-one-edit-round) for the steps.

- Caption resources only: follow [Caption Recognition and Application](references/auto-captions.md) through recognition and settlement, then return the captions or requested SRT/VTT without applying to or saving a draft.
- Material search only: return actual candidates without applying to or saving a draft.
- Requests such as “Change the background music” or “Make the filter weaker” belong to post-editing and are both supported: changing a material's source and attributes in place, moving a clip in time or between layers, and rewriting a caption's text are all supported operations. Never add another element and present it as an update.

## Documentation Guide

| Document or Foundation Capability | Purpose | When to Use |
| --- | --- | --- |
| [AI Rough Cut](references/ai-rough-cut.md) | AI Lab tasks, plan responses, progress and video cards | Create or continue an AI rough cut |
| [Post-Editing](references/post-editing.md) | Route resource acquisition and draft application, hand off rough cuts, apply and save | Generate caption resources, search materials or edit a draft |
| [Caption Recognition and Application](references/auto-captions.md) | Recognition batches, polling and settlement, caption delivery, binding and application | Generate caption resources alone or apply them to a draft afterward |
| [Material Search and Application](references/materials.md) | Material search, selection and application parameters | Find materials for post-editing or perform a standalone search |
| [capcut-upload](../capcut-upload/SKILL.md) | Upload media and obtain VOD VIDs or ImageX URIs | Upload local media |
| [capcut-stdraft-builder](../capcut-stdraft-builder/SKILL.md) | Independent local caption/material application and validation | Call atomic functions during post-editing |
| [web-collaborative-editing](../web-collaborative-editing/SKILL.md) | Draft versions, cloud saves, conflict recovery and Web collaboration | Read or save cloud drafts during post-editing |
| [mcp-auth](../mcp-auth/SKILL.md) | Authentication and tool recovery | Resolve relevant tool or authentication issues |

### Responsibilities

| Layer | Responsibilities |
| --- | --- |
| `video-editing` | Understand editing goals, select scenarios and resources, prepare atomic-function arguments, order operations, handle failures and verify delivery |
| `capcut-stdraft-builder` | Accept a draft and parameters, perform one local application with time mapping and structural validation, and return the complete result |
| `web-collaborative-editing` | Manage version checks, cloud saves, conflict recovery and Web collaboration |

The workflow may read segment information to select targets and prepare arguments. Routine post-editing changes drafts through atomic functions; it does not assemble STDraft segments or Merge patches directly or rewrite timelines. The builder defines the function contracts; the workflow owns when to call them, business decisions and result handling.

## Context and Delivery

| Scenario or Stage | Context to Retain | Completion Criteria |
| --- | --- | --- |
| AI rough cut | AI session, event cursor, selected video event and its stdraft | Fully handle result events and display the rough-cut video; continue to post-editing for combined requests |
| Draft post-editing | Draft session, paired draft and version, editor page and change records | Local application passes and cloud save succeeds; deliver a change summary and Web entry point |
| Caption recognition | Unique key, batch parameters, settlement status, source-timed captions and resource bindings | Recognition and settlement complete, or explicitly report manual-recovery status and per-asset results |
| Material search | Selected resources, their sources and metadata, targets and application parameters | Return actual search results or explicitly report no match; complete post-editing when application is requested |

Keep context in the workflow, not in custom draft attributes. AI sessions and draft sessions are not interchangeable; neither are VIDs, workspace resource IDs and segment IDs. For subsequent edits, use the latest draft and version read back after saving.

Local validation does not establish that a cloud save succeeded, and saving a draft does not mean a new video was exported. Conversion between STDraft and cloud drafts has capability limits; describe editing capabilities and verification based on actual results.
