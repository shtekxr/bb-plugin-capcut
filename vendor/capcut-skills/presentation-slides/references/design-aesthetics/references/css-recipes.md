# CSS recipes

Paste-ready implementations for the [visual library](visual-library.md#composition-moves), selected through the [design handbook](design-handbook.md). Read the relevant recipe and its failure note before implementing that move.

These are CSS implementations of spatial arrangements, primarily for static HTML/slides. In animation/video they may help a selected key-state composition, but they do not prescribe motion, durations, shot boundaries or shape quotas. Keep the renderer's transform ownership and animation contract in the scene skill.

**Choose these after the visual idea.** A diagonal cut (R-01), a hard colour field (R-16), an organic container (R-17), a torn or stepped edge (R-18) and an image mask (R-08) are implementation options, not quality credits. No shape quota must be cleared; ordinary rectangles can be right. Use a treatment when it reveals or organises the content relationship.

**Why this file exists.** Adjectives lose to code habits. Told to "use an asymmetric split", a model writes `grid-template-columns: 1fr 1fr` and moves on; the striking version needs `clip-path`, negative margins, same-cell stacking or masks, which are easy to describe and easy to get wrong. These are those implementations, already correct.

## How to use them

1. **Author composition in a `<style>` block with named classes.** Not in utility classes. Tailwind's token set stops at `text-9xl` (128px) and its arbitrary-value syntax for `clip-path` and friends is error-prone; keep Tailwind for trivial spacing and alignment only.
2. **Scope every rule to the page's own class** (`.s-cover`, `.s-market`). On decks this is mandatory — a bare `section {}` leaks into the SDK's own render tree.
3. **Drive every recipe from the charter tokens** below, never from ad-hoc values. Same angle, same radius, same rule weight everywhere is most of what makes a set look designed.
4. **Read the failure note on each recipe.** These are the ways each one silently breaks.
5. **Do not plaster one recipe.** The charter may name a mask and a diagonal cut; using the mask on every photo page can obscure different page purposes even when the CSS is correct. Judge its role under [static composition](static-composition.md#page-composition-and-sequence); preserve purposeful series framing.
6. **Do not carry one recipe across briefs.** Repeating a design inside one deliverable is a within-sequence question; reaching for the same recipe on every deliverable regardless of lineage is the [habit check](design-handbook.md#habit-check-across-designs), and it is the more common failure. If the shape arrived by habit, reconsider the visual idea; changing shape without a content reason is not an improvement.

## Charter tokens

For SDK slides place tokens on `.slide`, which survives runtime reparenting. For other HTML use the artifact root. Canvas values below are examples, not universal sizes.

```css
.slide {
  --ground: #f4f1ec;          /* page ground */
  --ground-alt: #14213d;      /* inverted ground — see R-02 */
  --ink: #101014;
  --ink-rev: #ffffff;
  --accent: #c8553d;

  --cut: 132px;               /* ONE cut/skew run, reused everywhere (R-01) */
  --radius: 0px;              /* corner language: 0, or one value used only on panels */
  --rule: 1px;                /* one hairline weight for every rule and outline */

  --pad-x: 88px;              /* page side padding — negative margins cancel exactly this */
  --pad-y: 64px;

  --fs-display: 168px;        /* example display role; see typography.md */
  --fs-title: 56px;
  --fs-body: 17px;
  --fs-meta: 12px;
}
```

Express the cut as a **horizontal run in px**, not an angle: `clip-path` takes coordinates, and converting from degrees is where it goes wrong. On a 648px-tall canvas, `--cut: 132px` reads as roughly 11°.

---

## R-01 Diagonal split

Image on one side, colour field on the other, divided by the charter angle.

```css
.s-cover { position: relative; background: var(--ground-alt); overflow: hidden; }
.s-cover__media {
  position: absolute; inset: 0 auto 0 0; width: 58%;
  clip-path: polygon(0 0, 100% 0, calc(100% - var(--cut)) 100%, 0 100%);
}
.s-cover__media img { width: 100%; height: 100%; object-fit: cover; display: block; }
.s-cover__body { position: relative; margin-left: 60%; padding: var(--pad-y) var(--pad-x) var(--pad-y) 0; }
```

Flip the shape on a later page by reversing the polygon (`polygon(var(--cut) 0, 100% 0, 100% 100%, 0 100%)`) — same angle, opposite lean.

**Fails when:** the clip is applied to a container that also holds text — the text gets cut off. Clip the media layer only. Also needs `overflow: hidden` on the page, or the shape's bounding box can push a scrollbar.

---

## R-02 Ground inversion

One way to develop emphasis within the colour roles in [the handbook](design-handbook.md#colour-roles-and-hierarchy). Use it when the narrative benefits, not as a required alternation. Ground, type and imagery may vary together while their roles remain coherent.

```css
.s-page      { background: var(--ground);     color: var(--ink); }
.s-page--inv { background: var(--ground-alt); color: var(--ink-rev); }
.s-page--inv .rule { background: currentColor; opacity: .35; }
```

Apply `--inv` where a change in narrative emphasis needs it. Keep the common type and spacing system; do not alternate backgrounds on an arbitrary page-count schedule.

**Fails when:** colours are hard-coded per element instead of inherited. Set `color` on the page and let children use `currentColor`, or the inverted page ships with black text on a dark ground.

---

## R-03 Motif migration

This example demonstrates one mark moving between positions while shape and colour hold. Other related transformations can be defined by the charter.

```css
.motif { position: absolute; width: 180px; height: 180px; pointer-events: none; }
.motif--tr { top: 0;    right: 0;  }
.motif--bl { bottom: 0; left: 0;   }
.motif--br { bottom: 0; right: 0;  }
.motif--l  { top: 50%;  left: 0; transform: translateY(-50%); }

/* example motif: a corner wedge on the charter angle */
.motif--wedge { background: var(--accent); clip-path: polygon(100% 0, 100% 100%, 0 0); }
```

**Fails when:** transformations lose the recognisable relationship established in the charter, or the mark competes with the content. A planned change of scale or colour role is not inherently a failure; this example isolates position only.

---

## R-04 Same-cell stacking

The safe way to overlap. Every child shares one grid cell and is placed by alignment.

```css
.s-hero { display: grid; padding: var(--pad-y) var(--pad-x); }
.s-hero > * { grid-area: 1 / 1; }
.s-hero__numeral {
  justify-self: start; align-self: end;
  font-size: 420px; line-height: .78; color: var(--accent); opacity: .12;
}
.s-hero__title { justify-self: start; align-self: center; max-width: 62%; }
```

Prefer this to `position: absolute` for overlap: the children still participate in layout, so nothing escapes the canvas.

**Fails when:** a huge numeral keeps its default line-height and inflates the row. Always set `line-height` below 1 on display-size type.

---

## R-05 Edge bleed

Let one element escape the page padding by exactly the padding amount.

```css
.s-split { padding: var(--pad-y) var(--pad-x); }
.bleed-r { margin-right: calc(-1 * var(--pad-x)); }
.bleed-l { margin-left:  calc(-1 * var(--pad-x)); }
.bleed-b { margin-bottom: calc(-1 * var(--pad-y)); }
.bleed-full { margin: calc(-1 * var(--pad-y)) calc(-1 * var(--pad-x)); }
```

**Fails when:** the negative margin is a guessed number rather than the padding token, which leaves a 3px sliver of ground along the edge — visible, and read as a bug.

---

## R-06 Type as image

Display type owns the frame; everything else works around it.

```css
.s-statement__display {
  font-size: clamp(120px, 18vw, var(--fs-display));  /* on a fixed canvas use the px value directly */
  line-height: .86;
  letter-spacing: -0.03em;      /* Latin only — never on CJK */
  text-wrap: balance;
  margin: 0;
}
.s-statement__display em { font-style: normal; color: var(--accent); }  /* accent word device */
```

Write the line breaks yourself with `<br>` on a fixed canvas: a hero line is chosen, not wrapped by accident.

**Fails when:** negative tracking is applied to Chinese text — always `0` or slightly positive there.

---

## R-07 Full bleed with a directional scrim

```css
.s-photo { position: relative; }
.s-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.s-photo::after {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(105deg, rgb(0 0 0 / .74) 0 34%, rgb(0 0 0 / .12) 72%);
}
.s-photo__type { position: relative; z-index: 1; padding: var(--pad-y) var(--pad-x); }
```

Decide the scrim once in the charter and reuse the same gradient on every photo page.

**Fails when:** the type layer has no `z-index` and disappears under the scrim.

---

## R-08 Shape-masked image

```css
.mask-notch   { clip-path: polygon(0 0, calc(100% - 64px) 0, 100% 64px, 100% 100%, 0 100%); }
.mask-slant   { clip-path: polygon(0 0, 100% 0, 100% 100%, 0 calc(100% - var(--cut))); }
.mask-circle  { clip-path: circle(50%); }
.mask-lozenge { clip-path: inset(0 round 50% / 22%); }
.mask-arch    { clip-path: inset(0 round 50% 50% 0 0 / 34% 34% 0 0); }
```

Use a small related mask family where useful, and derive related notches and slants from the charter tokens. Preserve each image's relevant subject; a coherent contour language can also use open edges, cutouts and colour fields without masking every image.

**A note on habitual masks.** An arch, notch, slant or rectangular frame can arrive by habit. Judge its contour, subject visibility and relationship to this brief rather than approving or banning it by genre. Reconsider the visual idea when the chosen boundary contributes no useful expression; another mask is only one possible route.

**Fails when:** every page uses a different mask — that reads as indecision, not variety.

---

## R-09 Offset outline behind a button or plate

```css
.cta { position: relative; display: inline-block; padding: 18px 40px; background: var(--accent); color: var(--ink-rev); }
.cta::after {
  content: ""; position: absolute; inset: -12px -12px 12px 12px;
  border: 2px solid currentColor; z-index: -1;
}
```

**Fails when:** the parent has a background and no stacking context — `z-index: -1` then hides the outline behind it. Give the parent `isolation: isolate` or move the outline to `::before` with a positive index and no fill.

---

## R-10 Numbered rail (instead of cards)

```css
.rail { display: grid; gap: 28px; }
.rail__item { display: grid; grid-template-columns: 64px 1fr; gap: 20px; align-items: start;
              padding-top: 18px; border-top: var(--rule) solid currentColor; }
.rail__n { font-size: 34px; line-height: 1; color: var(--accent); }
```

One answer to "three points", not the answer. No fills, no shadows, no rounded boxes.

---

## R-11 Narrow editorial columns

Parallel content without plates — what strong template sets actually use.

```css
.cols { columns: 3; column-gap: 40px; font-size: var(--fs-body); line-height: 1.65; }
/* or, when each column needs its own label: */
.cols-fixed { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 40px; }
.cols-fixed h4 { font-size: var(--fs-meta); letter-spacing: .12em; text-transform: uppercase; margin: 0 0 8px; }
```

**Fails when:** the columns get boxed "to separate them". The gap and the shared rule above them already do that.

---

## R-12 Pinwheel image pair

Two photos offset rather than aligned, with a small accent block bridging them.

```css
.pinwheel { display: grid; grid-template-columns: repeat(12, 1fr); grid-auto-rows: 88px; }
.pinwheel__a { grid-column: 6 / 13; grid-row: 1 / 4; }
.pinwheel__b { grid-column: 1 / 7;  grid-row: 3 / 6; }
.pinwheel__chip { grid-column: 5 / 7; grid-row: 3 / 4; background: var(--accent); z-index: 1; }
```

**Fails when:** the two images are given equal size and aligned tops — that is a two-column layout again, not an offset.

---

## R-13 Hairline table

```css
.tbl { width: 100%; border-collapse: collapse; font-size: var(--fs-body); }
.tbl th { text-align: left; font-size: var(--fs-meta); letter-spacing: .1em; text-transform: uppercase;
          padding: 10px 0; border-bottom: 2px solid currentColor; }
.tbl td { padding: 14px 0; border-bottom: var(--rule) solid currentColor; opacity: .9; }
```

Real tabular data belongs in a table with rules, not in a row of metric plates.

---

## R-14 Circled tick / ordinal bullet

```css
.ticks { display: grid; gap: 18px; }
.ticks li { display: grid; grid-template-columns: 28px 1fr; gap: 14px; align-items: start; list-style: none; }
.ticks svg { width: 28px; height: 28px; stroke: currentColor; fill: none; stroke-width: 1.5; }
```

Use an inline SVG or a Lucide icon — never an emoji.

---

## R-15 Duotone image

```css
.duotone { position: relative; filter: grayscale(1) contrast(1.05); }
.duotone::after {
  content: ""; position: absolute; inset: 0;
  background: var(--accent); mix-blend-mode: multiply; opacity: .55;
}
```

**Fails when:** applied to an image that later has text over it — stack the scrim (R-07) above the duotone layer, not below.

---

## R-16 Hard colour field

A field of one colour owning a major share of the frame as a shape — useful when the visual idea needs separation or emphasis. Choose it for that role, not simply because the brief is business, data or institutional.

```css
/* no padding on the page itself — the field must reach three edges */
.s-claim { position: relative; display: grid; grid-template-columns: repeat(12, 1fr);
           background: var(--ground); }
.s-claim__field {
  grid-column: 1 / 8; grid-row: 1;          /* ≳40% of the frame, edge to edge */
  background: var(--accent); color: var(--ink-rev);
  padding: var(--pad-y) var(--pad-x);
  display: grid; align-content: end;
}
.s-claim__aside { grid-column: 9 / 13; grid-row: 1; align-self: start;
                  padding: var(--pad-y) var(--pad-x) 0 0; }
```

Vary it across the set by moving the field, not by restyling it: left half, then a bottom third, then a full-bleed colour page with type reversed out. Same colour, same hard edge.

**Fails when:** the field is given a radius or a shadow — it becomes a giant card. It must run to at least one page edge.

---

## R-17 Organic container

A blob, wave band or lozenge carrying illustration or a callout. Its contour can express flow, softness or a subject-related form. Choose its character and degree of playfulness for the actual content and intended authority; genre alone neither requires nor forbids it.

```css
/* blob — one shape, reused; rotate it rather than reshaping it per page */
.blob {
  border-radius: 62% 38% 45% 55% / 55% 48% 52% 45%;
  background: var(--accent); color: var(--ink-rev);
  padding: 48px 56px; display: grid; place-content: center;
}
.blob--b { transform: rotate(-8deg); }

/* wave band — a full-width divider between two grounds */
.wave {
  height: 96px; background: var(--ground-alt);
  clip-path: ellipse(72% 100% at 50% 0%);
}
```

**Fails when:** the blob wraps body copy. Its inner box is still rectangular, so long text collides with the curve — keep it to a short callout, a numeral or an image.

---

## R-18 Torn / stepped edge

A ragged or stepped boundary between two grounds. Suits craft, editorial, heritage and zine lineages where a machined diagonal would read as too corporate.

```css
/* stepped — derive the step from --cut so it joins the shape system */
.step-edge {
  clip-path: polygon(0 0, 100% 0, 100% 100%,
                     66% 100%, 66% calc(100% - 48px),
                     33% calc(100% - 48px), 33% 100%, 0 100%);
}

/* torn — one repeating notch run along the top edge */
.torn-top {
  --tooth: 28px;
  --teeth: conic-gradient(from -45deg at 50% var(--tooth), #0000 0 90deg, #000 0);
  -webkit-mask-image: var(--teeth);  mask-image: var(--teeth);
  -webkit-mask-size: calc(var(--tooth) * 2) 100%;  mask-size: calc(var(--tooth) * 2) 100%;
  -webkit-mask-repeat: repeat-x;  mask-repeat: repeat-x;
}
```

**Fails when:** the tooth size is not a divisor of the element width, leaving a clipped half-tooth at one end. Size the element in whole multiples of `--tooth`, or let it bleed past both edges (R-05).

---

## Anti-recipes — do not use these as a page's primary structure

```css
/* 🚫 the default that makes every deck look the same */
.grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
.card   { background: #fff; border-radius: 16px; box-shadow: 0 4px 12px rgb(0 0 0 / .1); padding: 24px; }
```

Equivalent Tailwind combinations are the same defect: `grid grid-cols-3 gap-6` with `rounded-2xl shadow-lg p-6`. A row of ≥2 sibling plates is card chrome and is reviewed for its content purpose under [the handbook](static-composition.md#group-content-without-a-template-frame) — for parallel content reach for R-10, R-11 or R-13 first.

If the rendered result looks generic or repetitive, check whether the code actually realises the planned scale, masses, boundaries and negative space. No particular CSS feature is required as evidence of design quality; a precise rectilinear composition may need none of these techniques.
