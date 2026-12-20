# The Gilded Arch — design system

The redesign of the Mohammed Al-Khafaji Jewelry site. It keeps the brand identity (`public/brand/identity-guide.jpg`:
Velvet Plum, Champagne Gold, Pearl Alabaster, Espresso Bronze and the calligraphic monogram) and every piece of
content, page and admin feature. What changes is how the site looks and moves.

## Concept

A Baghdad gold house, seen the way gold is actually experienced: **molten** when it is poured, **polished** when light
catches it, and **framed by arches** — the pointed arches of Abbasid Baghdad and of the brand's own lobed emblem.
Gold is light, not paint: it appears where light hits (lines, highlights, emphasis, the cursor), never as big flat
fills (calls to action excepted).

## Palette

| Name | Hex | Role |
| --- | --- | --- |
| Velvet Plum | `#170D14` | Dark ground (`--color-plum`, theme-invariant; `--color-ink` in dark theme) |
| Night Plum | `#0E070C` | Deepest shadow behind the hero and molten surfaces (`--color-night`) |
| Champagne Gold | `#C5A059` | Brand gold: lines, labels, outlines, buttons (`--color-gold`) |
| Molten | `#F2D597` | Hot highlight where light hits: sweeps, specular, cursor (`--color-molten`) |
| Pearl Alabaster | `#F7F3EB` | Text on dark, light-theme ground (`--color-pearl`, theme-invariant) |
| Espresso Bronze | `#1C1613` | Text on light (`--color-on-gold`, light-theme `--color-ivory`) |

Theme tokens (`ink`, `ink-2`, `ink-3`, `ivory`, `mist`, `line`, `gold*`) still flip between dark and light themes.
Surfaces that are always dark (hero, loader, editorial band) use the fixed `plum` / `night` / `pearl` constants.

## Type

- **Latin display:** Bodoni Moda (variable, optical size). Its hairlines read like engraving. Italic for emphasis.
- **Arabic display:** Aref Ruqaa 400/700 — reed-pen Ruqaa calligraphy, the counterpart of the calligraphic wordmark.
- **Body:** Urbanist (Latin), Readex Pro (Arabic).
- Use the `display` class for headlines (`font-display`). Sizes: hero up to `8.5rem` Latin / `6.5rem` Arabic; section
  titles `2.5–5.5rem`; card titles `1.5–2rem`; body `1–1.0625rem` (Arabic `1.0625–1.125rem`, line-height 1.9).
- No tracked capitals for labels, buttons or navigation. Labels (`Eyebrow`, `.eyebrow`) are sentence case, gold,
  led by the brand's rhombus. Buttons (`.btn`) are sentence-case pills.
- `*asterisks*` in admin text become `.text-molten` (metallic type with a slow travelling band of light). Never
  split Arabic into letters — it breaks letter joining. Split by word.

## Layout

- **Every photograph lives in an arch** (`ArchFrame` / `ArchImage`, pointed by default). Cards, hero, intro, store,
  collections, featured pieces. Small thumbnails and admin stay rectangular.
- Asymmetric, start-aligned compositions (right-aligned in Arabic), generous negative space, big type that may
  overlap an arch. Use logical properties (`ms-`, `me-`, `ps-`, `start-`, `end-`, `text-start`) so RTL mirrors.
- `.shell` is the page container (max 92rem). Breakpoints: `xs` 26rem, `sm` 40rem, `lg` 64rem, `3xl` 112rem.
- z-index scale: loader 100 · cursor 90 · header 50 · mobile menu 40 · page content < 30.

### Homepage, top to bottom

1. **Hero** (always plum): molten gold field (dark tone, pointer = lamp), the hero photo in a tall arch, the
   headline in huge display type rising word by word with a gilding sweep, description, two calls to action
   (collections, WhatsApp). On scroll the arch widens until the photo fills the screen, then the page moves on.
2. **Collections marquee**: an endless band of collection names (Arabic and English) in outlined display type; each
   name links to its collection; scroll speed pushes it.
3. **Brand intro**: arch photo with a small detail arch; title rises; the paragraph brightens word by word as it scrolls.
4. **Collections colonnade**: a row of tall arches like an arcade; hovering one widens it to reveal the photo, name
   and count. Phone: a horizontal, snap-scrolling row of arches.
5. **Featured pieces**: the sticky horizontal strip, now arch cards, with velocity skew and a running counter.
6. **Editorial**: full-bleed photo that slowly settles (zooms out) as you scroll, words of the text gild as you go.
7. **Store intro**: arch photo with a light sweep, text, links.
8. **Visit the store**: live opening status with a breathing dot, hours, map framed by an arch, magnetic CTAs.
9. **Footer**: a huge wordmark filled with molten gold, links, contact.

## Motion language

Three verbs, used everywhere and nothing else:

1. **Pour** — molten gold (`MoltenGold`, WebGL). Only on signature surfaces: loader, hero, footer wordmark band, the
   mobile menu's room.
2. **Gild** — light travels across gold once when it arrives (`.text-molten`, outlines drawing, `Sheen`), and the
   pointer acts as a lamp (cursor, specular highlight on gold type, molten field).
3. **Unveil** — arches draw their gold outline then open onto the photo; headlines rise from behind a mask
   (`SplitReveal`); paragraphs brighten word by word (`ScrollFill`).

Plus responses to the visitor: magnetic calls to action (`Magnetic`), the gold ring cursor with context labels
(`data-cursor`), the jeweler's loupe on piece photos (`Loupe`), arches widening on hover, filter results that
re-flow (layout animation), a shared-element morph from a piece card to the piece page.

- Timing: `--dur-fast` 0.35s (UI), `--dur-base` 0.9s (reveals), `--dur-slow` 1.6s (signature moments).
- Easing: `--ease-luxe` `cubic-bezier(0.22,1,0.36,1)` for entrances; `--ease-pour` `cubic-bezier(0.65,0,0.35,1)` for
  sweeps; scroll-scrubbed motion maps linearly. Motion's default transition is set in `Providers`.
- One orchestrated moment per screen. Scroll- and pointer-driven motion beats motion that plays on its own.
- **Reduced motion** (`prefers-reduced-motion: reduce`, also via `MotionConfig reducedMotion="user"`): no transforms,
  no parallax, no marquee travel, no custom cursor, no smooth scroll; the molten field draws one still frame; content
  appears immediately (opacity fades of ≤0.2s at most).
- **No JavaScript**: content must still be visible. Anything hidden before its entrance carries `data-reveal`; the
  site layout ships `<noscript>` CSS that forces `[data-reveal]` visible.
- Entrance animations must never leave content invisible: trigger with `IntersectionObserver`/`whileInView` with a
  small `amount` and `once: true`, and never gate content on scroll position alone.

## Shared building blocks (`src/components/motion/`)

Read a component's source before using it; every prop below is optional unless marked required. All are client
components ("use client") that server components can render with serialisable props.

| Component | Props and hooks |
| --- | --- |
| `MoltenGold` (`molten-gold.tsx`) | WebGL liquid gold that fills its **positioned** parent (`absolute inset-0`). `className`, `intensity` 0–1 (0.6), `speed` (1), `interactive` (true: the pointer is a lamp), `tone` `"dark"` (plum with gold folds, behind text) / `"bright"` (all-gold surface), `paused`, `onReady`, `scale` (fold size, >1 = finer). The canvas is **opaque**: to fill type or a shape, clip/mask a wrapper (or blend, as the footer wordmark does); `background-clip:text` cannot work. Bright highlights pass behind text, so put a scrim/veil behind text on the dark tone. The context is created only when it nears the viewport, pauses offscreen / in hidden tabs / when `paused`, is freed (with its canvas) on unmount, and each engine draws on a fresh canvas (`.molten-gold__canvas`, fades in after its first frame). Reduced motion: one still frame. No WebGL: the CSS gradient stays. Budget: at most ~5 live contexts on any page (loader, hero, footer wordmark, open mobile menu); browsers drop contexts past ~16. |
| `GoldCursor` (`gold-cursor.tsx`) | Mounted once in the site layout; fine pointer + hover devices only, never with reduced motion. Element attributes, innermost wins: `data-cursor="view"` / `"drag"` or any `data-cursor-label="…"` → plum disc with the label; any other `data-cursor` value, links, buttons, labels → the ring grows; `data-cursor="hide"` → no custom cursor; `data-cursor="native"` → native cursor; `data-cursor-tone="ink"` (and `.btn-gold`) → dark ring over gold surfaces. Fields and iframes keep the native cursor; overlays at z-index ≥ 90 (lightbox, loader) get the native cursor. `useFinePointer()` hook: true only for hover + fine pointer with motion allowed. |
| `Magnetic` (`magnetic.tsx`) | `children` (required), `strength` 0–1 (0.3), `className` (wrapper, `inline-flex` by default; visual styles on it form the body that leans less than the content), `radius` px where the pull starts (56), `disabled`. CSS: `.magnetic`, `.magnetic-content`. |
| `Loupe` (`loupe.tsx`) | Jeweler's loupe: `src` (required, full-res URL), `children` (required), `zoom` (2.5), `size` px (190), `className` (`relative h-full w-full`), `disabled`, `hint` (corner caption), `as` `"div"`/`"span"`. Accounts for `object-cover` cropping and clips to its container (put it inside an `ArchFrame` so the lens follows the arch); sets `data-cursor="loupe"`. Fine pointer only. CSS: `.loupe`, `.loupe-lens`, `.loupe-hint`, `[data-loupe-active]`. |
| `Sheen` (`sheen.tsx`) | Pointer-following light: `children` (required), `className`, `as`, `intensity` 0–1 (0.7), `sweep` (one band of light crosses the surface the first time it scrolls into view; also on touch; reads on bright photographs too), `disabled`. It blends with what is behind it, so it also works as an overlay above a photo (`className="absolute inset-0"`). CSS (components layer, utilities win): `.sheen`, `.sheen-light`, `.sheen-dim`, `.sheen-sweep`, `--sheen-strength`. |
| `SplitReveal` (`split-reveal.tsx`) | Headline rising word by word: `text` (required; `*emphasis*` → molten metal `<em>`), `as` (`h2`), `by` `"word"`/`"line"`, `trigger` `"load"`/`"view"` (view), `delay`, `stagger`, `duration` (1), `amount` (0.2), `once` (true), `className`, `emClassName`, `id`, `style`. Real text for screen readers; Arabic split by words only. Tune with `--sr-pad`, `--sr-pad-x`, `--sr-rot`. Emphasised words: one pass of light as they settle (in reading order, held while the intro loader covers the page), one more when a fine pointer reaches the gold; nothing runs at rest. Their metal is painted on an inner `.sr-gild` box padded to the mask, so Ruqaa dots and italic overhangs outside the line box keep their gold. First-screen headlines: `trigger="load"` and mount (or delay) it with `useLoaderGate()`. |
| `ScrollFill` (`scroll-fill.tsx`) | Words brighten as the block scrolls (both directions): `text` (required; blank lines = paragraphs), `className` (size/colour/leading), `from` (0.4), `offset` (Motion `useScroll` offset; default `["start 0.9", "center 0.6"]`: lit by the time it sits where people read). Unlit words never drop below a legibility floor (`--sf-floor`: 0.38 on dark ≈ 3.3:1, 0.47 in the light theme ≈ 3:1), whatever `from` asks. |
| `Marquee` (`marquee.tsx`) | Endless band: `children` (required), `duration` s per loop (40), `reverse`, `scrollVelocity` (true), `className`, `label` (region name), `gap` (CSS length), `fade` (soft edges, true). RTL-aware; pauses on hover/focus; the duplicate copy is `aria-hidden` + `inert`; reduced motion / no JS: one centred wrapping row. CSS vars `--mq-gap`, `--mq-fade`. |
| `ArchFrame`, `ArchImage` (`arch.tsx`) | Pointed four-centred arch (rise 0.56 × width, aspect-locked to the width; frames wider than ~1.8:1 become domes, so prefer portrait ratios) or `shape="round"`. `ArchFrame`: `children` (required), `className` (size it), `outline` (true), `reveal` `"view"`/`"load"`/`"none"` (the outline draws from both corners to the apex while the photo unveils upward and settles from 1.14 zoom), `delay`, `parallax` (e.g. 0.08), `shape`, `gap` px (outline outside the photo, a mihrab niche), `outlineClassName` (stroke is `currentColor`), `overlay`, `mediaClassName`, `windowClassName`, `ratio`, `gild` (hot tip on the line, true), `amount` (0.15), **`ready`** (a real hold: while false the arch stays closed however long, e.g. `ready={useLoaderGate()}`), **`loaded`** (media loaded; a soft wait of at most 1.2 s once in view and ready — use this, not `ready`, for an image's onLoad), `onReveal`, `style`, `id`, `ref`. `ArchImage` = `ArchFrame` + `next/image` (sets `loaded` itself): `src`, `alt`, `sizes` (required), `quality`, `preload`/`priority`, `loading`, `fetchPriority`, `imgClassName`, `children` (above the photo, does not move). CSS hooks: `.arch-mask` / `.arch-mask-round` (on any element), `.arch-frame`, `.arch-window` (`--arch-fill` placeholder), `.arch-layer` (do not style its transform), `.arch-media` (hover zooms go here), `.arch-outline-svg` (`--arch-stroke`), `.arch-hover-zoom` (opt-in slow zoom + brighter line on hover/focus, also inside `.group`). A CSS failsafe opens arches if scripts never hydrate. |
| `archPath`, `archSpring`, `archMaskPath` (`arch.tsx`) | `archPath(flatten 0–1, spring, shape)`: objectBoundingBox SVG path (0 = arch, 1 = rectangle; same commands for every value, so it interpolates). `archSpring(width, height, shape)`: the matching `spring` for a box. `archMaskPath(shape)` regenerates the CSS mask paths. |
| `Reveal`, `ImageReveal` (`components/ui/reveal.tsx`) | `Reveal({ children, delay, y = 24, as, className, …html attributes })` fades and rises on view. `ImageReveal({ children, className, delay, from: "bottom" \| "start" })` clip-path unveil (`start` mirrors in Arabic). Both usable from server components; CSS failsafe if hydration never happens. |
| Loader gate (`components/site/loader-gate.ts`) | `useLoaderGate(fallbackMs = 3200)`: false while the intro loader covers the page, true as soon as it starts opening (immediately for returning visitors; the fallback timer guarantees it). Also `LOADER_EXIT_EVENT` (`"khafaji:loader-exit"` on `window`), `LOADER_OPENING_ATTR` (on `<html>` while it opens) and `isLoaderGone()`. The loader (`page-loader.tsx`) frees its WebGL context once it has opened and is removed for returning visitors. |

Typography helpers live in `src/components/ui/typography.tsx` (`Emphasis`, `Eyebrow`, `Prose`, `SectionHeading`); global
classes in `globals.css`: `.shell`, `.display`, `.eyebrow`, `.btn` + `.btn-gold` / `.btn-outline` / `.btn-ghost`,
`.link-line`, `.text-gilded` (static metal), `.text-molten` (metal with a travelling band of light), `.hairline`,
`.vitrine`. The motion partials (`motion-*.css`) keep component defaults in `@layer components`, so a consumer's
utilities and its own partial override them.

## Shared names

- View transition name of a piece's primary photo: `piece-${slug}` (piece card ↔ piece page main image), with
  `share="morph"` and `default="none"`.

## Engineering rules

- Next.js 16 (App Router, Cache Components, `proxy.ts`), React 19.3, Tailwind CSS 4, Motion (`motion/react`), Lenis.
  Read `node_modules/next/dist/docs/` before touching a Next.js API. Do not add `export const runtime`.
- Keep server components as server components where they are; put interactivity in small client components.
- **No new npm dependencies.** WebGL is hand-written. No external URLs: the CSP allows only same-origin scripts,
  styles, fonts and images (plus Vercel Blob images and the Google Maps frame). No `eval`, no blob workers.
- Keep all props, data flow, routes, SEO, JSON-LD, i18n and accessibility features (skip link, landmarks, focus
  styles, keyboard support, focus traps, labels). Do not invent facts (karats, weights, prices, history, awards).
- New strings go in both `src/i18n/dictionaries/en.ts` and `ar.ts` — only the foundation owner edits those; during
  parallel work, keep a small local `{ ar, en }` copy object in your component and report it.
- Each redesign owner styles with Tailwind classes and their own partial in `src/styles/` (imported by
  `globals.css`). Do not edit files you do not own.
- Every interactive or animated element must work in Arabic (RTL, default) and English (LTR), dark and light themes,
  from 360px phones to wide desktops, with keyboard, with reduced motion and without JavaScript.
- Admin (`/[locale]/<ADMIN_PATH>`) is out of scope and must keep working unchanged.
- Performance: animate `transform`/`opacity`/`clip-path`; avoid layout thrash in scroll handlers (use Motion values);
  pause offscreen work; cap WebGL resolution; images stay `next/image` with correct `sizes`.
