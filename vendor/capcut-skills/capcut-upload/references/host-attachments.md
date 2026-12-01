# Host Attachment Upload

Call `capcut_attachment_upload` with the host-authorized file references accepted by its current tool schema. When the host exposes absolute local paths as file inputs, pass the original paths; otherwise use its supplied attachment references. Wait for the synchronous result; never construct download URLs from paths or opaque IDs.

Group attachments into batches supported by the tool schema. The server downloads and uploads the files and finalizes video/audio; do not run a client upload or finalize script for this route. Reuse the authorization scope described in the parent skill for all batches, necessary follow-up media links, and the requested CapCut task.

Reuse successful URI or VID results; video/audio requires `set_public=true`. Claim requested cloud-space import only with `workspace_id` and `asset_id`.

Keep returned IDs when reporting failures. Lost responses or unknown outcomes do not trigger re-upload. Other recovery follows the parent skill.
