# Static composition

Use for single-frame graphics, static pages/sections and multi-page static work. This preserves the existing page-composition and structural-shape guidance. For one frame, resolve one composition; previous/next-page checks apply only when such a sequence exists. Scrolling pages use meaningful sections and responsive states rather than an invented slide count.

The numerical contracts here are concrete static-design planning targets, not universal laws or quality scores. Preserve explicit brief/brand constraints, useful comparison frames and content that needs a different treatment; explain a departure rather than forcing decoration. These targets do not apply to shots, animation beats, live footage or every frame of a video.

Page-count and structural-presence targets concern authored fixed-frame compositions. For flowing/responsive pages, apply the spatial reasoning to meaningful sections without calculating a page-count quota for sections or UI states.

Read the [shared handbook](design-handbook.md) first and [sequence development](sequence.md) when several compositions must relate. The scene skill owns canvas, accessibility minima, content outline, capture mechanics and delivery.

Before settling static type roles, read the library's [scale examples](visual-library.md#scale-examples) for their stated canvas and settle the actual sizes for this work. Read relevant [genre starting points](visual-library.md#genre-starting-points) and contrasting [worked systems](visual-library.md#worked-examples) to develop the brief's own relationships.

## Static shape vocabulary

Apply the shared [shape and device relationships](design-handbook.md#shape-and-device-relationships) using the existing static charter choices:

- **Corner language** — sharp, one uniform radius, or a large radius on panels only. Pick one and hold it; mixed radii read as unfinished.
- **Cut angle** — if the design cuts, skews or notches anything (diagonal splits, slanted image edges, clipped corners), it uses **one** angle throughout, not a new one per page.
- **Mask family** — the shapes images are allowed to take: full rect, notched corner, slanted edge, circle, lozenge, torn edge, arch, organic silhouette (droplet, cloud, wave). **Up to two non-rect masks** may share the family with full-rect; "family" is the rule set, not a licence to put the same mask on every page. Choose by the subject and composition; neither a rectangle nor a curved mask has automatic priority.
- **Stroke weight** — the hairline value used for rules, outlines and dividers, as one number.
- **Motif** — one graphic mark that recurs on most pages: a corner cut, an edge band, a cluster of geometric marks, an organic blob, a texture patch. Its shape and colour never change. Its position either holds in one place as furniture does, or migrates page to page (top-right, then bottom-left, then along the base) — that is the [sequence decision](sequence.md#identity-with-purposeful-variation), not a property of motifs.
- **Devices** — the small recurring graphic parts that carry the brand: circled tick or numeral bullets, chevron and arrow connectors, offset outline behind a button or plate, badge labels, index dots, overlapping accent squares.
- **Structural shape commitment** — which 1–2 _structural_ edge treatments this deliverable will actually use, and on roughly which pages — see [structural shape commitment](#structural-shape-commitment). Without this line, the set collapses into rectangles even when the rules above are filled in.

**Furniture is small and few.** Two to four items, each occupying almost no space, always in the same corner: a page numeral, a short running label, a small logo lockup, one accent rule under the title. Resist making them larger — their job is to be recognised, not read. **Furniture never satisfies the shape commitment:** HUD corner brackets, `//` labels, thin framing rules, pill badges and page numerals are apparatus, not structural edge treatments — a dark tech deck full of L-corners is still an all-rectangle set.

## Page composition and sequence

Build the narrative as the genre requires. Record each page's message and task, then its Composition Spec:

Every page, section, state, or variant gets these five in the plan, before markup:

1. **Span** — which columns of the charter grid the content occupies, and what (if anything) breaks out
2. **Gravity** — where the visual weight lands in the frame, and how that differs from the previous page
3. **Lead element** — what carries this page: display type, an image, a numeral, a diagram, a table, or deliberate emptiness. Exactly one leads
4. **Image treatment** — which of the charter's permitted handlings applies here, with the crop and bleed named, plus the scrim if type sits on the image
5. **Moves** — one or two from [Composition moves](#composition-moves), not repeating the previous page's. Devices and the motif come from the charter's set ([shape and device system](design-handbook.md#shape-and-device-relationships)); they recur by design and are exempt from the no-repeat rule. Name the structural shape treatment on this page if it carries one ([structural shape commitment](#structural-shape-commitment)), and what the charter's surface properties are doing ([purposeful variation](sequence.md#identity-with-purposeful-variation))

For image-bearing pages, name what the image must communicate as well as its treatment, and connect it to the shared [page-to-asset mapping](../../image-ingredients.md#coverage-and-reuse). A consistent subject identity or visual style can span different scenes, views and details. Reuse a finished image when it supports the page's message; changing its crop does not supply content that was absent from that image. Keep purposeful recurring imagery, but do not let the first available image dictate every later page's content or composition.

One line per page is enough:

```
Slide 5 — span 1–5 (image breaks out right edge) · gravity lower-left ·
lead: image · treatment: full-bleed crop, 3 edges, directional scrim ·
moves: oversized numeral + rotated caption · devices: tick bullets
```

**The test:** if two neighbouring pages could swap places and nobody would notice a visual change, the specs are the same spec written twice. Fix it before writing markup — a sequence repaired after the fact means rewriting every page it runs through.

### Composition moves

Combinable, not a pick-one list. Take one or two per page; avoid reusing the same move on consecutive pages.

**Structural** — full-width whitespace band · thirds colour band · left index rail · content bleeding off one edge · element crossing a column boundary over another · diagonal cut · extreme unequal vertical split · single-edge hug · framed inset window

**Typographic** — type-as-image (display owns half the frame or more) · oversized ordinal numeral · vertical or rotated caption · drop cap · numbers as the structural skeleton · staggered / offset headline lines · one word at display size against small body

**Imagery** — full bleed · cutout object overlapping type · shape mask (notched corner, slanted edge, circle, lozenge, torn edge, arch) · duotone or tinted monochrome · same-size crop array used as rhythm · one large plus one tiny image in extreme size contrast · two photos offset into a pinwheel rather than aligned in a row · image as ground with type in its empty quarter · panel floating over full-bleed imagery

**Informational** — timeline instead of a list · two-column comparison instead of cards · leader-line annotation on an image · hairline table with no fills · stat set as large type on the ground · marginalia notes beside the main column

**Devices** (from the charter's [shape and device system](design-handbook.md#shape-and-device-relationships), not invented per page) — circled tick or numeral bullets · chevron / arrow connector between two blocks · offset outline sitting behind a button or plate · badge or tab label · overlapping accent square bridging two images · directional rule leading the eye across the frame · one word of the heading in the accent colour

**Colour and ground** — one field of brand colour owning half the frame or more · brand colour as the page ground with imagery inset into it · inverting the ground from the previous page (dark ↔ light) · scrim or gradient over a photo so type can sit on it · knockout type reversed out of a colour field · the charter motif relocated to a different corner or edge

Card chrome is deliberately **not** in this list. Use it only when the content warrants it; see [content grouping](visual-library.md#content-grouping).

**Implementations.** Most of these moves fail at the CSS layer rather than the planning layer: described in prose they sound easy, written in a hurry they turn back into rows and columns. Before the first `write_file` of any HTML that uses a move above, read [CSS recipes](css-recipes.md) — it holds correct, token-driven implementations for the diagonal split, hard colour field, organic container, torn edge, masks, ground inversion, motif migration, same-cell stacking, edge bleed, scrims, numbered rails, editorial columns and the rest, each with the way it silently breaks. Read the relevant complete recipe and its failure note; reuse already-loaded recipes.

### Structural shape commitment

Composition changes _where_ content sits; surface changes _how the page feels_; this axis changes the **silhouette of the frame**. Without it, a diversified plan still photographs as "rectangle, rectangle, rectangle" — the failure seen when anti-card rules remove chrome but nothing replaces the edge language.

**The constraint:** the charter names **1–2 structural edge treatments** drawn from the brief's genre ([genre shape candidates](visual-library.md#genre-starting-points)), and the set meets the budgets below. Treatments are structural when they alter a major region of the page — not when they decorate a corner.

Structural treatments (illustrative, not ranked — masks are one of six routes, not the route):

- **Colour field owning ≳40% of the frame** as a hard shape, not a thin accent bar
- **Diagonal or stepped cut** between image and colour / type field (one angle for the whole set)
- **Edge bleed / breakout** that crosses the charter margin on purpose
- **Same-cell stack or pinwheel** — overlapping or offset frames that refuse a flat row
- **Organic content container** — droplet, cloud, wave band carrying illustration or a callout
- **Torn, ragged or stepped boundary** between two grounds
- **Non-rect image mask** — notched corner, slanted edge, circle, lozenge, torn edge, arch

| Contract | Threshold |
| --- | --- |
| Presence | On an 8-body-page set, **≥ ~⅓ of body pages** (~3) carry at least one named structural treatment (pro rata for shorter sets; single-frame graphics: the one frame must use one) |
| Anti-plaster | Repeated masks, cuts, fields or bleeds must support comparison or identity; revise a repeated frame that flattens different messages. Apply the same test to rectangular and curved treatments |
| Visible expression | Generic rectangular splits remain weak when a field or bleed adds no subject-related shape expression; deliberate rectilinear work can succeed through its proportions, joins and negative space |
| Furniture exemption | HUD brackets, `//` labels, grids, thin rules, pills and page numbers **do not count** toward Presence |

**Review the visible expression independently.** The table checks whether planned treatments occur. Assess their quality separately in the captures: identify the major contours, their relation to the subject and the character they create. A half-page rectangular fill plus an edge-bleeding rectangular image can meet Presence while still looking like an ordinary split. Inspect the proportions, boundary, overlap and negative space before accepting it. A statement such as "sharp corners, no masks" records implementation choices; the plan also needs to explain the intended visible form, and the capture must realise it. Keep an effective rectilinear composition when it communicates the intended character; otherwise revise the major forms rather than filling the page with extra shapes.

Dark, tech, sports and data briefs are not exempt: a neon glow on a rectangular photo is atmosphere, not a structural treatment. If the brief wants impact, the commitment should usually include a cut or a large colour field — derive it, do not wait for the user to name "diagonal".

**Choose among the routes by expression.** A mask, colour field, cut, bleed or overlap can carry the design. Use the route whose contour and relationship best express this subject; the easiest implementation has no priority. See [CSS recipes](css-recipes.md) (R-01, R-16, R-17, R-18 as well as R-08) for implementation. Passing Presence and establishing a distinctive shape language are separate judgments.

**Do not ask the user which mask to use.** Shape commitment is a [charter decision](design-handbook.md#2-visual-system), not a question the user needs to resolve. Asking "which crop for the whole set?" locks the Anti-plaster row before planning starts.

## Static system consistency

Furniture, palette, type pairing, corner language, cut angle and stroke weight stay **identical across the whole set**. This is the counterweight: **variety lives in composition, surface, and which structural treatments fire on which page; cohesion lives in the shape _rules_, furniture, palette and type.** A set that changes typeface or corner radius page to page is not diverse, it is unfinished. Rotating a mask, a diagonal and an open rect inside one cut angle is cohesion; plastering one crop everywhere is not.

### Group content without a template frame

A row of rounded icon-title-body plates often hides the actual relationships. Open type, ruled rows, diagrams, marginalia, comparisons or unequal groupings may express them better; see [content grouping](visual-library.md#content-grouping). Cards and grids are appropriate for genuinely peer items that must be scanned as a set. A single hero panel or scrim over imagery is a composition, not a repeated-card defect. Use restrained, related chrome where a container is useful.

Apply the structural shape planning contract above, including Presence and Anti-plaster, then judge the actual expression separately. An elegant grid, a purposeful repeated crop or a quiet text page can succeed; inspect what it communicates and how it participates in the whole. Preserve explicit content requirements and explain a needed departure in the plan; never substitute decorative furniture for a structural treatment.

### Develop the information pages too

Carry the creative idea beyond the cover and chapter statements. Work out how the actual relationships on demanding pages can develop it: a dependency, alternative, comparison, progression or pause may affect proximity, alignment, scale and the shape of the reading path. Do not turn these examples into another topic-to-layout lookup. A table or checklist can be the right answer; compose its hierarchy and surrounding space for this message rather than pasting it under the same large heading as every other page.

Inspect consecutive information pages together. “Different numbers of columns” or a changed heading does not by itself change the experience. If a run remains title-above-ruled-items at similar density, find the message that deserves a different lead, mass relationship or viewing scale and recompose it within the shared system. Keep meaningful comparison frames. A dark divider elsewhere does not automatically repair a monotonous run, and adding an arbitrary colour or mask is not the only way out.

### Pre-code shape and composition checklist

Before the first `write_file` of HTML, check the shape/composition chain alongside the charter's colour, type and content decisions:

1. **Shape system fixed** ([shape system](design-handbook.md#shape-and-device-relationships)) — one corner language, one cut angle, one stroke weight, one motif, two or three named devices, and a **structural shape commitment** (1–2 treatments) with an anti-plaster plan.
2. **Composition spec per page** — all five fields of the [Composition Spec](#page-composition-and-sequence); no page carrying only an archetype name.
3. **Structural shape contract** satisfied on the plan: presence + anti-plaster ([commitment](#structural-shape-commitment)). Review composition and coordinated surface variation under [pages and sequence](#page-composition-and-sequence).
4. **Habit check** ([across designs](design-handbook.md#habit-check-across-designs)) — the two or three charter decisions that arrived without argument have each been justified against this brief or replaced. The structural shape commitment is checked explicitly: one line saying why _this_ shape belongs to _this_ lineage, not merely why the deliverable needs a shape.
5. **Furniture and devices are uniform** across the set, even though compositions differ.
6. **Recipes read** — if any planned move appears in [CSS recipes](css-recipes.md), that file has been read before markup.
7. For a deck, presentation-slides owns SDK implementation and delivery. Scene skills own production and asset acquisition; capture-html owns capture for HTML artifacts.

## Early rendered check

For a new multi-page visual system, build and capture a small representative portion before expanding the complete design. Choose compositions that expose its important relationships, including a demanding information page as well as an image-led or expressive page when both occur. If the plan includes a run likely to share a frame, include neighbouring pages from that run so the sample tests its development, not only isolated strong pages. Use actual words, typefaces and inspected assets. At thumbnail size compare the main fields, word masses, image boundaries and open space before considering the details inside each image; at full size inspect subjects and reading paths. When the charter's intended character or progression is absent, recompose the sample and inspect it before extending the frame. This is internal production in the same project, without a separate deliverable or user approval round. A focused edit can reuse the established system.
