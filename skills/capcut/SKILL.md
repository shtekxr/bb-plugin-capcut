---
name: capcut
description: Create/edit videos, captions, media, slides, and search templates via CapCut (`bb capcut`).
---

# CapCut (`bb capcut`)

Use this plugin when the user asks to work with **CapCut**: edit videos, add captions/music/effects, search templates, generate AI images/videos, build cloud drafts (`stdraft`), upload media to CapCut, or create CapCut presentations.

All CapCut MCP tools (36) and detailed workflow guides (9) are loaded **on demand** via CLI so they do not bloat the system prompt.

## 1. Check or connect CapCut account

```bash
bb capcut status --verify
```

If not connected:

```bash
bb capcut login
```

Send the returned `authorizationUrl` to the user. On the same Mac, the local `127.0.0.1` callback completes automatically; on another device, finish with `bb capcut login-complete "<callback-url>"`.

## 2. Interactive cards & forms (like Codex Desktop!)

When you call UI tools (`prepare_for_image_generation`, `prepare_for_video_generation`, `templates_preview_v2`, `generation_result`, `video_preview`, `background_music`, `editing_plan`, `billing_confirmation`, `capcut_get_profile`), `bb capcut call` automatically stores the card and returns:
- `cardId` (e.g. `cc_a1b2c3d4e5`)
- `previewDirective`: `::capcut-card{id="cc_a1b2c3d4e5"}`

**Always emit `previewDirective` on its own line (NOT inside a code fence)** in your reply so BB renders the rich interactive card directly in chat (video-playing template gallery, live credit-estimating image/video settings card, video player, etc.)!

If you want to block and collect the user's choice right in the composer form (e.g. before running a paid generation or confirming an editing plan), run:

```bash
bb capcut interact <cardId>
```

## 3. Load the relevant CapCut workflow guide on demand

```bash
bb capcut guide                  # list all 9 official CapCut guides
bb capcut guide <topic>          # read full workflow guide
bb capcut guide <topic> --path   # directory with helper scripts (capcut-upload.mjs, stdraft_builder.py, etc.)
```

## 4. Discover and call CapCut MCP tools on demand

```bash
bb capcut tools --filter <keyword>
bb capcut schema <tool-name>
bb capcut call <tool-name> --args '{"key":"value"}'
```

Rules:
- Never start paid generation without showing the interactive settings card / estimated credit cost and getting user confirmation.
- For `platform` and `OSName` fields on CapCut tools, pass `"desktop"` and `"mac"` on macOS desktop unless the user runs in another client.
- To disconnect: `bb capcut logout`.
