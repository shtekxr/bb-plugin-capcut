# CapCut image ingredients for HTML

Read this when planning image assets for HTML or presentations. Whether images are needed follows the content and composition, not a topic whitelist or genre quota. Choose the source per image slot according to its factual role and the visual control it needs.

## Choose the image source

Honour the user's required assets, specified sources, authenticity requirements and restrictions on generation. Reuse suitable supplied or project assets first. For missing imagery, select the route that serves the slot:

| What the image needs to do | Preferred route |
| --- | --- |
| Show the actual appearance or verifiable details of a particular person, product, place or event, or serve as documentary evidence | Obtain an authentic image from an appropriate original, official or reliable source using available image/web search and source pages. Do not wait for the user to explicitly say "search" when factual fidelity requires real imagery. A generated likeness is not evidence of the real subject. |
| Express an original concept, imagined scene, bespoke illustration or a composition needing particular lighting, framing and text space | Prefer CapCut generation, preserving the requested identity and visual direction where applicable. Search does not have to fail first. |
| Illustrate a general idea without asserting an exact real-world identity or detail | Use a suitable existing/search image when it meets the visual direction; generate when existing imagery does not meet the needed subject or compositional control. Neither route is mandatory for every slot. |

Apply the planned image character, palette, viewpoint, framing, text space and display resolution when selecting either source. For search, include relevant visual attributes as well as the subject, inspect the actual image rather than only a result thumbnail, and check its fit for the page. One project may combine searched, supplied and generated images when their treatment is coherent. Do not choose solely by topic category, force both search and generation for every image, or default all missing imagery to one route. Source choice within the user's brief needs no extra approval round; paid generation still follows its existing parameter and credit confirmations.

Do not remove a needed image, choose a text-only layout or substitute hand-drawn artwork merely to avoid this acquisition workflow. There is no requirement to generate images when the design does not need them.

## Choose imagery before implementation

Classify each planned visual by its communicative role before coding:

- Photos, environments, people, products, atmospheric scenes, cover artwork, narrative/editorial illustrations and other hero visuals: obtain image assets using the source policy above. The word "illustration", a flat style, or a desire for editability does not make hand-written SVG the default.
- Icons, simple geometric decoration, charts from actual data, tables, flowcharts and precise structural diagrams: use HTML/CSS/SVG as appropriate. These support the content; they do not substitute for a planned hero illustration.
- An explicit user request for vector illustration, no generated images or code-only visuals takes precedence.

For an open visual brief, choose imagery appropriate to the audience rather than treating an all-SVG deck as the easiest default. Do not reclassify a scene or illustration as a "diagram" merely because it can be drawn with shapes. Do not create elaborate SVG pictures, CSS art, canvas drawings or procedurally rendered substitutes to avoid the generation card, approval wait, unavailable tool or failed generation. Preserve the planned slot and resolve/report the blocker.

### Coverage and reuse

In the existing composition plan, map every page or section that needs imagery to its intended subject, scene/action, necessary view or detail, source and assigned asset (or pending acquisition). Pages that do not need images need no slot. Derive the required assets from these content needs, not a fixed image quota. Producing one deck does not mean producing only one ingredient image, and several candidates for one prompt do not automatically cover several different image needs.

Reuse a finished image when its visible content and framing actually serve the assigned pages, such as an intentional recurring visual or a comparison using the same view. Identity anchors preserve the product, person or brand across different images; they are references, not a requirement to repeat the same finished picture. A crop, tint or mask can change emphasis but cannot supply a scene, angle or detail absent from the original. If that missing content matters to a page, obtain a suitable asset rather than presenting another crop as fulfilment. Do not replace a user's required original or invent unseen exact product details to manufacture variety.

Respect explicit user budgets and image-count limits. Do not invent a one-image budget or silently omit needed assets to "control generation cost" when the user did not set that constraint. Use the existing parameter-card and credit-confirmation flow for required generation; never start an unapproved paid request. If the necessary work exceeds an agreed budget or the user declines its cost, resolve the scope with the user instead of treating reused or missing imagery as completed work. One image can be enough when the content supports it; more images are not a quality target by themselves.

## Optional reference-image refinement

After acquiring an image and before writing dependent HTML, inspect its actual content, sharpness at the planned display size, framing, text space and compatibility with neighbouring images. Use a suitable image directly. A picture that does not support the page's message needs a different asset or composition; improving its appearance does not make unrelated content relevant.

When the subject is suitable but the result falls short, choose a proportionate permitted repair: a better-resolution original, ordinary crop/exposure/colour adjustment, or reference-guided generation for needed clarity, composition or stylisation. Choose by the visible defect; no image must pass through generation just because it was found online. This applies to searched, supplied or generated assets within the user's instructions. An explicit unchanged-use requirement excludes refinement, including CSS crops, masks and filters: adapt the layout or obtain an acceptable source instead. Do not expand a limited editing permission or add a new permission round for changes already authorised.

For a model-based repair, state the intended improvement, permitted changes and protected subject details, then use the actual inspected image through [Generate through the plugin](#generate-through-the-plugin). Keep the original intact and save the result separately. Retain the original source page/local reference and the generated derivative's own task/URI in the asset mapping; do not present the derivative as an untouched search result. Existing parameter-card and credit-confirmation rules still apply.

Compare the derivative with the original before accepting it: identity, architecture or product geometry, signs/logos/text, protected details and the intended improvement. Low-resolution generation can infer missing detail rather than recover it. Do not treat invented signs, features, views or details as authentic evidence, or use stylisation to satisfy an unchanged/documentary requirement. If required fidelity cannot be checked or retained, use a better authentic source, reduce the display size or explain the limitation. Label an illustrative reconstruction when that distinction matters.

Recheck the accepted result at its intended size in the actual layout and beside the other images. Update only the relevant slots; retain pending needs for different scenes or views. Whole-page verification may return an affected image to this step, but a repeated paid attempt requires the existing generation approval flow.

## Missing assets and failed retrieval

For a missing needed image, follow the selected [source route](#choose-the-image-source). If search finds the right subject but unsuitable style or resolution, consider [reference-image refinement](#optional-reference-image-refinement) within the allowed use; this is different from a failed search or an irrelevant image. Otherwise inspect appropriate original/full-resolution sources or choose generation when the slot permits an original depiction. When the source choice was delegated, update the plan and use the better route without treating a failed search as a mandatory prerequisite for generation. A required authentic image, specified source or no-generation constraint still applies: search/download failure does not authorise fabricating a replacement, silently removing the image or changing its required source. Preserve the requirement and obtain a suitable asset, explain the blocker or resolve an acceptable alternative with the user.

Never present a generated illustration as an authentic photograph or documentary evidence. Label generated depictions as AI illustrations where that distinction matters. If an explicit real-photo or exact-identity requirement cannot be satisfied, ask for the missing asset or report the blocker rather than fabricating it.

When generation is the next step, open the CapCut parameter card and wait under generate-media's rules. Login, missing tools, a credit quote or a failed task is a pending asset dependency, not a reason to remove the image slot. Do not finish with "images can be added later" unless the user explicitly agrees to a reduced-scope deliverable.

## Generate through the plugin

1. Preserve the artifact path, content outline, visual system, image slots and assets directory in the work context. Derive each prompt from the planned subject, style, composition slot and required clear space. Keep authored slide copy in HTML; background/illustration ingredients should not contain that copy. Preserve approved reference identities.
2. Read [generate-media](../../generate-media/SKILL.md) and [image generation](../../generate-media/references/images.md). Explicitly use CapCut's `prepare_for_image_generation`, `capcut_image_generate`, `capcut_generation_poll` and authenticated `generation_result`. Discover exact tool suffixes as that skill specifies. Do not use another generator, browser automation or a shell API as an implicit fallback. Missing tools or authorization follow generate-media's recovery workflow, carrying the complete HTML task and image-slot mapping.
   For reference-image refinement, follow [capcut-upload](../../capcut-upload/SKILL.md) to upload the inspected local original before the parameter card, or reuse its successful image URI. Pass it through the existing [reference-image workflow](../../generate-media/references/images.md#references), preserving its display filename. Prefill the repair goal, protected content and allowed changes; generating from a text description alone does not count as refining the selected image.
3. Open the parameter card with the planned prompt, slot-appropriate ratio and intended result count, preserving explicit user settings. Follow its one-card-and-end-turn rule; wait for the user's selection. On parameter/credit follow-up, continue the exact card/key/task instead of restarting. A request for a PPT does not approve a separate quoted credit charge.
4. Keep the required draft session for generation billing/paywall handling. Poll the original task until billing settles, render its results, and report actual credits as generate-media requires. Never resubmit merely because a preview or download failed. This ingredient workflow does not append images to a video timeline or save/open a cloud video draft.

## Place locally and resume

For generated images, after successful settlement, preserve each image's task ID and stable ImageX URI, and match outputs to the planned slots by inspection. Obtain the actual download URL from the generation result/poll; if a successful URI lacks a usable URL, use the plugin's `capcut_batch_media_url` to resolve it. Separate URL resolution does not repair a failed generation-result card.

For searched images, retain the source page in the asset mapping and download the actual image into the design's local `assets/`. Verify its format, useful resolution and visible subject before assigning it to a slot; a search-result thumbnail or an unverified URL is not a completed asset. Do not invent CapCut task IDs or media URIs for searched files. Supplied/project images retain their required use and provenance.

Update the image mapping after each completed acquisition or generation-card continuation and retain pending slots. Before completion, check each image-bearing page against its assigned asset and intended content; a successful first image does not complete unrelated slots. Continue the remaining acquisition through its selected source route, using the existing card/credit workflow for generation, or report its specific blocker. Inspect repeated-image runs in the rendered sequence for intentional use and content coverage, rather than accepting them merely because colour or crop varies.

Download selected images from the returned URLs with available file/network tools into the artifact's local `assets/`. Do not guess a URL, put a URI/remote temporary URL in `img src`, or persist signed URLs in HTML, planning files or logs. Verify the downloaded file is an image and inspect it before use. Preserve other successful results and report partial failures; do not silently add a new paid generation.

Reference the local file with an HTML-relative URL and resume the established deck/page workflow. If download fails, retain task/URI and report the asset blocker; retry retrieval without regenerating. Finish with the HTML artifact's normal editor/delivery workflow, including required actual-credit reporting. If HTML browser preview or media-download tooling forbids fetching a result, report that specific limitation instead of claiming local placement succeeded.
