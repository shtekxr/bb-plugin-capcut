# Typography as composition

Choose and arrange type using the actual words. A Google Fonts request is resource loading, not a design decision. The scene skill owns font acquisition and loading: HTML/slides use their [font loading contract](../../fonts-and-tailwind.md); video uses its local render dependencies. Evaluate actual glyphs and reading conditions across static and moving work.

## Choose character, then families

Describe the needed letterforms: narrow or broad, restrained or emphatic, high stroke contrast or even strokes, angular or rounded. Relate that character to the content and imagery. Use the [library's pairing examples](visual-library.md#typeface-starting-points) as starting points; choose by the actual letterforms and content rather than assigning a mandatory pair to a genre. Familiar fonts are valid; replacing them with unusual names cannot repair a generic composition.

Use at most two families unless supplied branding requires otherwise. Choose their jobs, not just their names. One can carry display statements while the other supports reading; a single family with contrasting real weights can also work. Load only the weights and styles used, and do not rely on simulated bold or italic.

For Chinese, choose the face for the Chinese glyphs themselves. A condensed Latin face changes only the Latin text. A Chinese display serif can give a place name a distinct silhouette; a heavy Chinese sans can give a short statement mass. Neither is a default for every travel or sports brief. Keep longer reading copy comfortable. Check the chosen family's actual glyph coverage and available weights before designing around it.

## Shape the real text

Before building a repeated page frame, set the actual headline and judge its silhouette against the subject and negative space. Decide which words deserve scale, what sits together and where the eye goes next. Use semantic line breaks for a meaningful phrase; do not let container width choose the most important break by accident.

When the first choice is a familiar face in a familiar title box, compare a meaningfully different letterform or word-block treatment on that same real headline in the scene's early rendered sample. Judge the silhouette, voice, visual mass and relationship to the subject, not the family name. Test the selected roles with the actual supporting words, labels or figures as well; a beautiful isolated title does not prove the working hierarchy. This comparison can share the existing prototype/evidence and needs no separate file, extra final font family or user approval step.

Treat display, statement, title, reading copy and caption as distinct roles. Roles can share a family. Apply them to the rendered elements: a 116px `h1` declaration has no effect when the actual headline uses another selector at ordinary reading size. Inspect the actual glyphs, size, weight and resulting composition.

Use the [library's scale examples](visual-library.md#scale-examples) for their declared static slide canvas only. Set sizes for the actual roles, language, viewing size/distance and, in timed work, reading opportunity. Static ratios and tiny furniture sizes are not video caption standards. A long scientific heading needs a different arrangement from a two-character destination name. Honour the genre's minimum sizes; do not shrink reading copy to fit overloaded content.

Build visible contrast into the chosen roles: large against small, heavy against light, upright against a real italic, dense against open. Give a focal statement enough scale and open space to become a compositional mass; let supporting copy recede while remaining comfortable to read. Carry that role through meaningful beats alongside quieter passages. Set actual sizes, widths and phrase breaks in the charter and inspect their realised proportions; many small size changes cannot supply a missing display hierarchy.

## Set the block, not just the font size

- Adjust width, scale and phrasing together. Avoid a lone final word or isolated Chinese punctuation. If wording must be exact, preserve it and change the arrangement instead.
- Use compact leading for short Latin display text only after checking ascenders and descenders. Start Chinese display text around 1.2–1.3 and reading copy around 1.6–1.8; inspect the actual face. Do not copy tight Latin leading or negative tracking onto Chinese paragraphs.
- Align by visible edges and baselines as well as CSS boxes. Oversized faces can paint outside a tight line box. Leave intentional room for glyph overhangs and the footer.
- Keep text over an image only where the crop offers a stable, legible field. Change the crop, move the text or add an appropriate backing when the subject competes with it. Do not distort an object's proportions to manufacture space.
- Use colour and emphasis to explain hierarchy. Do not make every sentence bold, accent-coloured or uppercase. Tiny letter-spaced metadata cannot replace readable supporting copy.

Keep type roles explicit in the scene's implementation. Set the chosen family, actual weight, size, leading and width on the elements that need them. A utility library does not choose headline composition.

## Type through time

Plan arrival, emphasis, reading and departure from the actual phrase and its role; these need not be four separate animations. A kinetic headline may use movement as expression. Essential explanatory copy needs a usable reading interval with sufficiently stable position, contrast and word grouping. A subject-following label can move when its attachment remains clear and its text remains readable.

Consider language, line length, actual display size and competing activity. Do not infer a universal reading duration from character count, or reuse a Latin word-by-word cadence for CJK phrases. Ensure the viewer can absorb both the visual action and text. When speech is present, avoid making unrelated dense copy compete with it; captions track actual speech rather than becoming another decorative headline.

Use motion to reveal meaning: a changed word can expose a contrast, spacing can express separation, and a word block can alter the visual hierarchy as the idea develops. Avoid arbitrary glyph fragmentation, constant drifting or a lengthy entrance that consumes the reading window. Check intermediate states for awkward line breaks, collisions and disappearing words, not only the final title frame.

Keep typography recognisable across time without freezing every title into one box. Timing, density, scale and emphasis can vary with the content while families and roles remain related. A practical caption track has its own reading and safe-area needs; it need not inherit the display title's expressive motion.

## Verify the rendered type

Wait for fonts through the scene's capture/render workflow. Check the intended face/weight, critical glyph coverage and actual output. A loaded font count, declared CSS family or coverage table alone does not prove that the headline uses that face; a collection may resolve another member and individual glyphs may fall back. Package the intended collection face in a supported portable format when necessary, using available tools rather than installing a new font toolchain during production. Obtain a suitable available font when that is simpler.

Use actual used-font diagnostics when the rendering workflow exposes them; otherwise inspect the critical rendered glyphs against the selected face and retain any uncertainty. Check both Chinese and Latin/numeral roles in mixed-language work. Do not approve an intended type treatment on the strength of resource loading alone, or call an unresolved fallback the selected face. These checks concern render evidence, not the editor's controls.

For static work, inspect full-size compositions and sequence contact sheets. For timed work, inspect meaningful states and their reading windows through temporal evidence at the intended size/speed when available. Check actual hierarchy, phrase breaks, isolated glyphs, overhangs, transient collisions and reading comfort. Judge reuse against meaning and continuity. Repair the affected composition or interval and inspect it again; SDK controls are not the subject of this review.
