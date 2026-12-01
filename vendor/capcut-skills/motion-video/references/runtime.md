# Local video runtime

Apply the [HyperFrames integration](hyperframes-integration.md) before the bundled upstream installation instructions. Run this skill's `scripts/hyperframes.mjs`, not a global CLI, unversioned npx or upstream `plugin-cli.mjs`. The launcher pins `0.8.185`, matching the complete official core bundled in `references/hyperframes`; its source owns the runtime version. It disables automatic skill installation/update notices and opts out of telemetry. It does not install a second plugin, invoke cloud rendering or initiate provider login.

Node.js 22+, FFmpeg and FFprobe must be available. Before the first production command, prepare the runtime separately:

```bash
node "<motion-video>/scripts/hyperframes.mjs" setup
```

Setup downloads the pinned CLI and prepares its browser. Reuse a successful environment in subsequent work; `--version` checks the cached release without downloading it. Production commands never auto-install a missing runtime. `CAPCUT_VIDEO_RUNTIME_DIR` optionally selects a writable dedicated cache directory. The PPT capture environment and its hooks/initializer are unchanged.

Setup checks picture-rendering dependencies. Docker, transcription tools and a newer upstream CLI are not prerequisites for local shot rendering. New narration additionally requires a ready [local speech engine](media.md#local-narration); check it when the plan needs speech rather than blocking silent or supplied-audio work. Do not upgrade to resolve a version-not-latest notice; update the pinned release and its guidance deliberately during plugin development.

Use the user's HyperFrames source directory as the command working directory. The launcher's init accepts a new directory only and replaces the freshly scaffolded AGENTS.md/CLAUDE.md routing with CapCut motion-video guidance. Typical commands:

```bash
node "<motion-video>/scripts/hyperframes.mjs" init "<project>/source" --non-interactive --example blank
node "<motion-video>/scripts/hyperframes.mjs" check --json
node "<motion-video>/scripts/hyperframes.mjs" snapshot --at 0,1,2 --no-end --describe false --json
```

The timestamps above are examples; choose them from actual action and reading windows. Start with conservative worker concurrency and adjust from measured performance and machine capacity. Keep a render attached to the execution tool and poll the same running process while sharing useful progress. Do not launch a duplicate because rendering is slow. After interruption, inspect process status and output validity; a file left by a failed render is not approved output.

## Segment exports

For a self-contained shot, target its HTML file (snapshot instead takes a composition ID):

```bash
node "<motion-video>/scripts/hyperframes.mjs" render --composition compositions/intro.html --output "<project>/exports/intro.mp4"
```

Keep template-based scenes mounted in `index.html`. If a standalone export reports a lint or timeline-readiness failure, resolve it or extract the range from a verified root render.

For a root-timeline effect, render the project from `source/` to an intermediate, then use FFmpeg to extract each approved picture-only range. This example retains frames 120 through 179. Use half-open frame ranges and count all boundaries relative to the render's first frame. Re-encoding makes each cut frame-accurate regardless of keyframe positions in the intermediate.

```bash
node "<motion-video>/scripts/hyperframes.mjs" render --workers 1 --quality delivery --output "<project>/review/sequence.mp4"
ffmpeg -i "<project>/review/sequence.mp4" -vf 'trim=start_frame=120:end_frame=180,setpts=PTS-STARTPTS' \
  -an -c:v libx264 -crf 16 -pix_fmt yuv420p -movflags +faststart "<project>/exports/intro.mp4"
```

Use `ffprobe` or the draft inspector to confirm frame count, fps and canvas. Compare both sides of each split against the root render. The intermediate can be reused for another split while the source and render settings match. For version-matched options, use the launcher help and the bundled [CLI reference](hyperframes/skills/hyperframes-cli/guide.md).

## Whole-film export

From `source/`, render the root directly when its canvas, frame rate and complete timeline match the approved film, including its sound and captions:

```bash
node "<motion-video>/scripts/hyperframes.mjs" render --quality delivery \
  --fps "<project-fps>" --output "<project>/exports/<film-slug>-final.mp4"
```

For local assembly from clips, use FFmpeg to apply planned frame trims and concatenate compatible picture segments. Use time-based audio trims, placement and gain, then mix to the exact picture duration, preserving intentional silent intervals. Render any required subtitle overlay from the verified project-time captions. Use HyperFrames for the overlay if the installed FFmpeg cannot render text. A verified H.264 picture master with all required graphics can be muxed with the matching audio mix without re-encoding its picture. Check the actual output using [whole-film MP4 verification](verification.md#whole-film-mp4).

Rendering, downloading registry source and acquiring media are separate operations. Report the failing stage and retain successful work. Do not switch versions, install packages into the user's project, upload source to a hosted renderer, or replace the media provider to conceal a runtime failure.

Source: the bundled [release provenance and file hashes](hyperframes/provenance.json). The official core is preserved in full; CapCut-specific execution and delivery differences live in the integration mapping. Sandbox attestations, external artifact packaging and private host commands remain outside this workflow.
