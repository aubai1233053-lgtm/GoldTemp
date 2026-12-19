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

1. **Pour** — molten gold (`MoltenGold`, WebGL). Only on signature surfaces: loader, hero, footer wordmark band.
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

| Component | Purpose |
| --- | --- |
| `MoltenGold` (`molten-gold.tsx`) | WebGL liquid gold. Props: `className`, `intensity` 0–1, `speed`, `interactive`, `tone` "dark"/"bright", `paused`, `onReady`. Fills its positioned parent. Pauses offscreen and in hidden tabs; static frame for reduced motion; CSS gradient fallback without WebGL. |
| `GoldCursor` (`gold-cursor.tsx`) | Mounted once in the site layout. Fine pointer + hover devices only. Ring grows over links/buttons; `data-cursor="view" data-cursor-label="…"` shows a label. |
| `Magnetic` (`magnetic.tsx`) | Wrap a CTA so it leans toward the pointer. `strength` 0–1. |
| `Loupe` (`loupe.tsx`) | Jeweler's loupe over a photo: `src` (full-res URL), `zoom`, `size`. Fine pointer only. |
| `Sheen` (`sheen.tsx`) | A band of light that follows the pointer across a surface. |
| `SplitReveal` (`split-reveal.tsx`) | Headline rising word by word (`by="word"`) or line by line, `trigger` "load"/"view", supports `*emphasis*`. |
| `ScrollFill` (`scroll-fill.tsx`) | Paragraph(s) whose words brighten as they scroll through the viewport. |
| `Marquee` (`marquee.tsx`) | Endless band, `duration`, `reverse`, `scrollVelocity`, `label`. RTL-aware. |
| `ArchFrame`, `ArchImage`, `archPath` (`arch.tsx`) | Pointed-arch frame with gold outline drawing, unveil on view, inner parallax; `archPath(flatten, spring)` for SVG clip paths (0 = arch, 1 = rectangle). |
| `Reveal`, `ImageReveal` (`components/ui/reveal.tsx`) | Generic entrance wrappers (existing API). |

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
