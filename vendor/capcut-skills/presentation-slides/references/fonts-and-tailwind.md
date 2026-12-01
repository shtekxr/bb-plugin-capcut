# Google Fonts and Tailwind CDN

Use [design-aesthetics](design-aesthetics/guide.md) for visual typography choices. This reference covers local font loading and runtime behaviour.

For a new HTML design, choose deliberate Google Fonts families and actual weights from the visual direction rather than defaulting to system fonts. Honor supplied brand fonts and explicit offline requirements. Use at most two families, include CJK coverage for Chinese copy (for example Noto Sans SC or Noto Serif SC), and provide a fallback stack. Load only weights actually used. A Latin display face does not style Chinese glyphs.

Use Google Fonts stylesheet links in the document head. Tailwind's browser CDN is supported for utility styling without a build step:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;700&family=Noto+Sans+SC:wght@400;700&display=swap">
<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
<style>
  .slide { font-family: "DM Sans", "Noto Sans SC", sans-serif; }
  .slide h1 { font-weight: 700; }
</style>
```

Use the script tag exactly as shown; the local presentation host permits this CDN dependency, not arbitrary authored scripts. Keep the CDN script, font links and utility classes in canonical HTML so editing and exports can recreate them. Tailwind includes a global Preflight reset; keep utilities on authored slide content and check the rendered slides through capture. Use ordinary scoped CSS for custom styles rather than raw Tailwind `@import` directives: the SDK also consumes stylesheet text, so virtual Tailwind import paths can otherwise become invalid browser resource requests.

Use Tailwind utilities within the slide content for flex/grid, spacing, colour and other useful styling. Continue using scoped CSS for compositions and animation. Do not put viewport dimensions, hidden/active routing classes or responsive canvas layouts on slide sections; the SDK owns their dimensions and visibility. Do not put utility classes on body or use them to restyle SDK controls. Required SDK scripts are still injected by the host.

CDN stylesheets and fonts require network access in preview, presentation and export. Wait for Tailwind styles and the selected fonts to load before judging layout or capturing/exporting; inspect network/console errors and loaded font faces. Do not call fallback rendering the chosen font. For offline delivery, use local `@font-face` files and precompiled CSS instead, preserving project-relative resources.
