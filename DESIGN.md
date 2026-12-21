# The Gilded Arch — design system

The redesign of the Mohammed Al-Khafaji Jewelry site. It keeps the brand identity (`public/brand/identity-guide.jpg`:
Velvet Plum, Champagne Gold, Pearl Alabaster, Espresso Bronze and the calligraphic monogram) and every piece of
content, page and admin feature. What changed is how the site looks and moves. This file describes the site as built.

## Concept

A Baghdad gold house, seen the way gold is actually experienced: **molten** when it is poured, **polished** when light
catches it, and **framed by arches** — the pointed arches of Abbasid Baghdad and of the brand's own lobed emblem.
Gold is light, not paint: it appears where light hits (lines, highlights, emphasis, the cursor), never as big flat
fills (calls to action excepted).

## Palette

| Name | Hex | Role |
| --- | --- | --- |
| Velvet Plum | `#170D14` | Dark ground (`--color-plum`, theme-invariant; `--color-ink` in dark theme) |
| Night Plum | `#0E070C` | Deepest shadow behind the hero, editorial and molten surfaces (`--color-night`) |
| Champagne Gold | `#C5A059` | Brand gold: lines, labels, outlines, buttons (`--color-gold`) |
| Molten | `#F2D597` | Hot highlight where light hits: sweeps, specular, cursor (`--color-molten`) |
| Pearl Alabaster | `#F7F3EB` | Text on dark, light-theme ground (`--color-pearl`, theme-invariant) |
| Espresso Bronze | `#1C1613` | Text on light (`--color-on-gold`, light-theme `--color-ivory`) |

Theme tokens (`ink`, `ink-2`, `ink-3`, `ivory`, `mist`, `line`, `gold*`) flip between `html.dark` and `html.light`.
Surfaces that are always dark (hero, editorial, loader, mobile menu, lightbox) use the fixed `plum` / `night` / `pearl`
constants or re-declare the dark tokens inside themselves. Global light-theme rules (e.g. `html.light .eyebrow` →
deep gold) also reach into those surfaces: override them there.

## Type

- **Latin display:** Bodoni Moda, variable optical size, regular (preloaded) plus an italic face for emphasis only
  (`--font-bodoni-italic`, same family name, not preloaded). Its hairlines read like engraving.
- **Arabic display:** Aref Ruqaa **400 only** (preloaded; 700 is not loaded, so never set Arabic display type bold).
- **Body:** Urbanist 400/500 (Latin), Readex Pro 300/400/500 (Arabic; only its Arabic subset is preloaded).
- **`"Khafaji Digits"`** (`globals.css`): an embedded ten-glyph cut of Bodoni (0–9 only) placed first in the Arabic
  `--font-display`, because Ruqaa's 0 reads as ٥. Latin digits in Arabic display type render in Bodoni; Arabic-Indic
  digits stay in Ruqaa. Never write `var(--font-ruqaa)` directly — use `font-display` / `var(--font-display)`, or
  prefix it with `"Khafaji Digits",` (still to do: `.cm-counter` in `home.css`, the Arabic-name line on the piece page).
- **Arabic display spacing:** `:lang(ar) .display` gets line-height 1.3 (through `--tw-leading`, so Tailwind `text-*`
  sizes keep it; an explicit `leading-*` still wins) and `word-spacing: var(--display-word-space)` (0.1em: Ruqaa's
  own space is too tight). Partials that set running Arabic text in `--font-display` add the same word spacing.
- **`data-site` scoping:** the public site's shell (`(site)/layout.tsx`) carries `data-site`. Only there is the Arabic
  display face Ruqaa; the admin dashboard and its sign-in page (no `data-site`) use Readex Pro for Arabic display type
  and Bodoni in English (`:root:lang(ar):not(:has([data-site]))`).
- Use the `display` class for headlines. Sizes: hero up to `8.5rem` Latin / `6.5rem` Arabic; section titles
  `2.5–5.5rem` (the editorial headline and the store's name run larger); card titles `1.5–2rem`; body `1–1.0625rem`
  (Arabic `1.0625–1.125rem`, line-height 1.9).
- Casing: no tracked capitals anywhere. English display headings (section and page titles) are Title Case, matching the
  titles the owner types in the admin; labels, buttons, navigation, meta titles and messages are sentence case.
  Labels (`Eyebrow`, `.eyebrow`) are gold and led by the brand's rhombus; `Eyebrow`'s `index` prop is ignored (no
  numbered markers). Buttons (`.btn`) are sentence-case pills.
- `*asterisks*` in admin text become `.text-molten` (metallic type). Never split Arabic into letters — it breaks
  letter joining. Split by word.

## Layout

- **Every photograph lives in an arch** (`ArchFrame` / `ArchImage`, pointed by default). Thumbnails, credits rows and
  admin stay rectangular.
- Asymmetric, start-aligned compositions (right-aligned in Arabic), generous negative space, big type that may
  overlap an arch. Use logical properties (`ms-`, `me-`, `ps-`, `start-`, `end-`, `text-start`) so RTL mirrors;
  pointer-driven layers are the only physical ones.
- `.shell` is the page container (max 92rem). Breakpoints: `xs` 26rem, `sm` 40rem, `lg` 64rem, `3xl` 112rem.
- z-index: loader and lightbox 100 · cursor 90 · header 50 · mobile menu 40 · view-transition morphs 30 · page
  content < 30 (the piece page's sticky inquiry bar is 29, under the menu).

## Homepage, top to bottom

Each section has one signature moment; nothing else in it competes.

1. **Hero** (always plum, `hero.tsx`, `hero-arch.tsx`, `hero.css`). A dark molten field (pointer = lamp; veiled only
   behind the copy), the hero photo in a tall pointed arch on the end side, lit from behind the piece by a warm amber
   lamp (placed from `FOCAL` in `hero-arch.tsx`). The entrance is pure CSS from the first paint, held under the
   loader: the field pours in, the gold line draws from both feet and a small rhombus lights at the apex, the photo
   unveils, the headline rises word by word, then description, two magnetic CTAs (collections, WhatsApp) and the
   scroll cue. A pointer-tracked molten light moves over the headline (fine pointers). **Payoff:** the section pins for
   one screen while the arch opens into a monumental niche on its own side (crown under the header, standing on the
   floor, about half the width on desktop; centred, ~88% wide on phones), the photo moving in on the piece, and the
   niche's own line drawing from its feet to its apex; the headline shrinks into the bottom corner of the start side as
   a title card. Stacked layout on phones and portrait tablets (CSS query only). First paint is final: no layout shift.
2. **Collections marquee** (`collections-marquee.tsx`). Every collection name in ~8rem display type, alternating hollow
   and solid, rhombus separators, the other-language name small beside each like a hallmark; each links to its
   collection. Scroll speed pushes the band; hover or focus stops it and pours molten light through the letters.
3. **Brand intro** (`brand-intro.tsx`). A tall arch with a mihrab outline and, on a mat at its lower inner corner, a
   small detail arch (a close-up of a piece seen nowhere else on the page) that drifts faster as the section passes
   (CSS scroll timeline). The title rises; the paragraph brightens word by word (`ScrollFill`).
4. **Colonnade** (`collections-showcase.tsx`, `colonnade-arcade.tsx`, `colonnade.css`). Desktop with hover: one row of
   tall veiled arches (two rows above nine), names set vertically. They rise as a group while a gold line draws along
   the floor; then the first arch at the reading start opens by itself. The open arch (pointer, else keyboard focus,
   else the last one looked at) widens, lights its photo, climbs a gilded line to the apex, slides up name, count and
   "Explore collection" and spills light on the floor; the others narrow and step back. Slots keep fixed widths (arches
   slide and their clip-path polygons ease), so hovering never shifts layout. Phones, tablets and touch: a snapping
   swipe row whose start arch is "lit", photos drifting while swiped, a progress track and "Swipe to explore".
5. **Featured pieces — the vitrine** (`featured-*.tsx`, `featured.css`). A pinned screen: scrolling brings the pieces one
   at a time into a large lit niche at the start edge (warm glow behind it once it has opened); the rest wait in line at
   half size on the same baseline under a veil and leave toward the start edge; the row leans slightly with its speed.
   The current piece's name is set large above the queue, its words rising as it changes, beside a rolling `01 / 10`
   counter and a ticked progress line. Phones: the heading scrolls away first, then one large arch with the next peeking
   in, swipeable sideways. Short viewports (≤ 33rem tall) and no JS: a native snapping row with captions; reduced
   motion: a still grid with captions.
6. **Editorial** (`editorial.tsx`; always dark). The words are the moment: the photo sits on a sticky full-screen stage
   under a plum veil and slowly settles (1.16 → 1) while the copy scrolls over it. The headline is huge `.text-molten`,
   its first word at the reading start and the rest at the far edge; a band of light crosses it as it rises
   (scroll-linked). The paragraph, set as display type, gilds word by word as it is read while the veil thins
   (0.8 → 0.46), so the room lights up with the reading.
7. **Store intro — the shopfront** (`store-intro.tsx`). Symmetric, unlike the intro: the house name runs huge across the
   width like the sign over the door; the door, a tall centred arch, tucks its apex into the name's last line (a halo
   keeps the letters readable). As it scrolls up, two plum-lacquer leaves with gold lines swing open (CSS scroll
   timeline) and one band of light crosses the gold. Wide screens (≥ 1280px): the words flank the door, place line and
   links on the other side; narrower: sign, door, words, links, centred. Without scroll timelines or with reduced
   motion: no leaves, a timed `Sheen` sweep instead.
8. **Visit the store** (`visit-store.tsx`, shared with Contact). Live open-now badge (a breathing molten dot), hours with
   today highlighted and the Baghdad clock, address and phone, magnetic CTAs (directions, call, WhatsApp), and the
   Google map in a pointed arch with a caption plaque. While the map loads, or if it is blocked (a blocked frame still
   reports "loaded"), the brand emblem stands in the niche; when it arrives the emblem shrinks to a seal under the apex.
9. **Footer, compact** (see Site chrome).

## Inner pages

- **Page header** (`page-header.tsx` + `chrome-page-header.tsx`, server). The title rises word by word once the loader
  opens (`ChromeHold`), eyebrow and intro follow. Three variants:
  - *With a photo* (About; a collection with a photo of its own): the photo in a tall arch beside the title.
  - *Niche* (Collections, Gallery, Credits; a collection without a photo gets `niche={[]}`, the gold lines only): three
    pointed arches set one inside another draw up from their feet in turn; the innermost unveils the collections'
    covers one over another a few seconds apart and rests on the last (finite, paused off screen, a different start
    photo per page). On scroll the inner arches lag behind (CSS view timeline) so the niche deepens. Phones: no niche,
    a soft light behind the title.
  - *Compact* (Contact): a soft light only.
- **Collections** (`catalog-browser.tsx`, `catalog.css`): a vitrine wall — three columns stepping down (two on tablets,
  one alternating column on phones); incomplete last rows are composed (`wall.ts`). Filter chips with a sliding gold
  pill and a glint, a rolling count, cards that sink away and re-flow (layout animation), and one band of light around
  the cards in front once filtering settles (debounced while typing). Card hover/focus: a second outline outside the
  arch with a rhombus keystone; cursor "View".
- **Collection page**: grids hold full rows of three; one or two leftover pieces go first as a large feature card (arch
  with title, description and "View details") or a hung pair. The header photo never repeats a card that opens the page.
  An "other collections" rail follows.
- **Piece page** (`jewelry/[slug]`, `piece.css`): a CSS-only first-screen entrance held under the loader; the main photo
  in an arch niche with its lamp and ledge, the `Loupe` inside it, mini-arch thumbnails with a sliding molten indicator,
  "View fullscreen" → the lightbox. A molten inquiry pill (a sticky WhatsApp bar on phones, a floating pill in
  landscape; its shimmer runs 3 times), previous/next display links, related pieces. The card → piece photo morphs
  (`piece-${slug}`).
- **Gallery** (`gallery-wall.tsx`): a wall hung in rooms — bands of columns of arches drifting at different speeds that
  part and come back level, then one piece in a large lit arch with a label (collection, name rising, "View piece"),
  alternating sides. The lightbox is always dark, traps focus, zooms, swipes and wraps with the arrow keys.
- **About**: photo header, the house's words brightening (`ScrollFill`), two arches at different depths, a ledger of
  values engraved in large type (scroll-timeline lamp), a closing invitation with magnetic CTAs.
- **Contact**: compact header, the WhatsApp message form (typed text follows its own direction; a fallback "open it
  here" link), the map niche, hours and store details.
- **Credits**: rows whose hairlines draw as they scroll in. **404 / error**: the doorway — a tall arch that draws itself
  (after the loader) and fills with molten glow that follows a fine pointer like a lamp.

## Site chrome

- **Intro loader** (`page-loader.tsx`, first visit per session): a pointed-arch vessel draws its outline and fills with
  molten gold behind the monogram, then the screen opens through an arch growing from the centre. Server-rendered, so
  nothing shows before it. **It opens only when the page is ready to use** (`page-ready.ts`): the page's own content
  hydrated (every page ends in `<PageHydrated />`, inside its Suspense boundary where it has one; a new page needs it
  too), every photograph the page shows loaded (the lazy ones below are fetched under the loader, up to 60), its molten
  gold drawn, fonts in, the whole page drawn once unseen, and frames coming evenly again; at the latest after 12 s
  (`LOADER_CAP_MS`), and 14 s if the scripts never run (`LOADER_FAILSAFE_MS`). That unseen pass (`warmUp`) scrolls from
  top to bottom and back under the loader so photographs are decoded and the graphics card's programs built before the
  visitor's own first scroll; meanwhile `<html data-loader-warming>` shows what waits for its entrance (and holds
  mid-movement effects such as the arch's gleam in view: motion-molten.css lists them, a new one belongs there) and no
  `IntersectionObserver` reports, so every entrance still plays later. The gold's level follows the progress and reaches
  the brim just before it opens. `PageLoaderBoot` (an inline script, server HTML only) marks returning visitors with
  `data-loader-seen` before paint; the loader is then hidden by CSS and removed after hydration. It frees its WebGL
  context once open.
- **Header** (`header.tsx`): a frosted compact bar once the page moves (over the always-dark hero it keeps pearl text in
  both themes and becomes smoked plum glass), tucked away while reading down and back on the way up (kept in view only
  for keyboard focus). A molten drop rests under the current nav link and slides to the one being pointed at; a
  reading-progress hairline (hidden over the hero). Theme switch: a circular view-transition reveal. The language pill
  keeps the query string.
- **Mobile menu** (`chrome-menu.tsx`): a pointed arch rises over the whole screen onto a dark molten room. Focus loops
  through the links and visible header controls, the page behind is inert, Lenis stops, Escape and resize close it.
  `<html data-menu-open>` is set while it fully covers the page (the hero pauses its field).
- **Page transitions** (`template.tsx` → `chrome-page-transition.tsx`, keyed by path): the old page dims and sinks while
  the new one unveils through an arch rising from the foot of the screen, a molten hairline on its edge — between and
  within sections, not for query changes or back/forward. Focus moves to the new page's `h1` (or `<main>` when links
  precede it). Replaced pages are taken apart so nothing keeps them in memory.
- **Footer** (`footer.tsx`, `chrome-footer-frame.tsx`, `chrome-wordmark.tsx`). *Full* (collections, gallery, pieces,
  credits, 404): an invitation heading with WhatsApp and phone pills, links, address. *Compact* (`data-compact`, decided
  on the server for home, about and contact, which end on their own calls to action): links in one row of display
  type and the address. Both end on the house name as a huge wordmark filled with bright molten gold, cut out by
  blending (white type multiplies the canvas, the group screens onto the footer; inverted in light theme), poured up
  into the letters as the footer scrolls in.

## Motion language

Three verbs, used everywhere and nothing else:

1. **Pour** — molten gold (`MoltenGold`, WebGL). Only on: the loader, the hero (and its no-photo fallback), the footer
   wordmark, the mobile menu's room. Nowhere else.
2. **Gild** — light travels across gold once when it arrives, then rests: `.text-molten` passes once on arrival, once as
   it scrolls into view (scroll-driven where supported) and once more on hover/focus of it or its link/heading, in the
   reading direction (right to left in Arabic); outlines draw with a hot tip; `Sheen`. The pointer is a lamp (cursor,
   specular on gold type, the molten field).
3. **Unveil** — arches draw their outline then open onto the photo; headlines rise from behind a mask (`SplitReveal`);
   paragraphs brighten word by word (`ScrollFill`).

Plus responses to the visitor: magnetic calls to action (`Magnetic`), the gold ring cursor with context labels
(`data-cursor`), the loupe on piece photos (`Loupe`), arches widening on hover (colonnade), filter results that re-flow,
the shared-element morph from a piece card to the piece page.

- Timing: `--dur-fast` 0.35s (UI), `--dur-base` 0.9s (reveals), `--dur-slow` 1.6s (signature moments).
- Easing: `--ease-luxe` `cubic-bezier(0.22,1,0.36,1)` for entrances; `--ease-pour` `cubic-bezier(0.65,0,0.35,1)` for
  sweeps; `--ease-soft` for UI; scroll-scrubbed motion maps linearly. Motion's default transition is set in `Providers`.
- One orchestrated moment per screen. Scroll- and pointer-driven motion beats motion that plays on its own.
- **First screen**: entrances wait for the loader (`useLoaderGate`, or CSS keyed on `html[data-loader-seen]` /
  `[data-loader-opening]`), then play; CSS entrances carry a failsafe so slow hydration never replays or hides them.
- **Reduced motion** (`prefers-reduced-motion: reduce`, also `MotionConfig reducedMotion="user"`): the finished
  composition at once — no pins, transforms, parallax, marquee travel, custom cursor or smooth scroll; the molten field
  draws one still frame; opacity fades ≤ 0.2s at most.
- **No JavaScript**: everything visible. Anything hidden before its entrance carries `data-reveal`; the site layout
  ships `<noscript>` CSS that forces `[data-reveal]` visible. Controls that need JS (menu button, theme toggle) hide.
- Entrances never leave content invisible: `IntersectionObserver` / `whileInView` with a small `amount` and
  `once: true`, never gated on scroll position alone, and a CSS failsafe if hydration never happens.

## Shared building blocks (`src/components/motion/`)

Read a component's source before using it; every prop below is optional unless marked required. All are client
components ("use client") that server components can render with serialisable props.

| Component | Props and hooks |
| --- | --- |
| `MoltenGold` (`molten-gold.tsx`) | WebGL liquid gold that fills its **positioned** parent (`absolute inset-0`). `className`, `intensity` 0–1 (0.6), `speed` (1), `interactive` (true: the pointer is a lamp), `tone` `"dark"` (plum with gold folds, behind text) / `"bright"` (all-gold surface), `paused`, `onReady`, `scale` (fold size, >1 = finer). The canvas is **opaque**: to fill type or a shape, clip/mask a wrapper (or blend, as the footer wordmark does); `background-clip:text` cannot work. Bright highlights pass behind text, so put a scrim/veil behind text on the dark tone. The context is created only near the viewport, pauses offscreen / in hidden tabs / when `paused`, renders below CSS resolution (DPR ≤ 1.5, pixel cap), and is freed with its canvas on unmount (each engine draws on a fresh `.molten-gold__canvas`, which fades in after its first frame). Reduced motion: one still frame. No WebGL: the CSS gradient stays. Budget: the Pour surfaces only (≤ 5 contexts in the worst case, normally ≤ 2 live). |
| `GoldCursor` (`gold-cursor.tsx`) | Mounted once in the site layout; fine pointer + hover devices only, never with reduced motion. Element attributes, innermost wins: `data-cursor="view"` / `"drag"` or any `data-cursor-label="…"` → plum disc with the label; any other `data-cursor` value, links, buttons, labels → the ring grows; `data-cursor="hide"` → no custom cursor; `data-cursor="native"` → native cursor; `data-cursor-tone="ink"` (and `.btn-gold`) → dark ring over gold surfaces. Fields and iframes keep the native cursor; overlays at z-index ≥ 90 (lightbox, loader) get the native cursor. `useFinePointer()` hook: true only for hover + fine pointer with motion allowed. |
| `Magnetic` (`magnetic.tsx`) | `children` (required), `strength` 0–1 (0.3), `className` (wrapper, `inline-flex` by default; visual styles on it form the body that leans less than the content), `radius` px where the pull starts (56), `disabled`. CSS: `.magnetic`, `.magnetic-content`. |
| `Loupe` (`loupe.tsx`) | `src` (required, full-res URL), `children` (required), `zoom` (2.5), `size` px (190), `className` (`relative h-full w-full`), `disabled`, `hint` (corner caption), `as` `"div"`/`"span"`. Accounts for `object-cover` cropping and clips to its container (put it inside an `ArchFrame` so the lens follows the arch); sets `data-cursor="loupe"`. Fine pointer only. CSS: `.loupe`, `.loupe-lens`, `.loupe-hint`, `[data-loupe-active]`. |
| `Sheen` (`sheen.tsx`) | Pointer-following light: `children` (required), `className`, `as`, `intensity` 0–1 (0.7), `sweep` (one band of light the first time it scrolls into view; also on touch; reads on bright photos), `disabled`. It blends with what is behind it, so it also works as an overlay above a photo (`className="absolute inset-0"`). CSS: `.sheen`, `.sheen-light`, `.sheen-dim`, `.sheen-sweep`, `--sheen-strength`. |
| `SplitReveal` (`split-reveal.tsx`) | Headline rising word by word: `text` (required; `*emphasis*` → molten `<em>`), `as` (`h2`), `by` `"word"`/`"line"`, `trigger` `"load"`/`"view"` (view), `delay`, `stagger` (0.07 per word / 0.14 per line), `duration` (1), `amount` (0.2), `once` (true), `className`, `emClassName`, `id`, `style`. Real text for screen readers; Arabic split by words only; waits for fonts before grouping lines. Tune with `--sr-pad`, `--sr-pad-x`, `--sr-rot`. Emphasised words get one pass of light as they settle (held while the loader covers the page) and one more when a fine pointer reaches them; their metal is painted on an inner `.sr-gild` box padded to the mask, so Ruqaa dots and italic overhangs keep their gold. First-screen headlines: `trigger="load"`, mounted or delayed with `useLoaderGate()`. |
| `ScrollFill` (`scroll-fill.tsx`) | Words brighten as the block scrolls (both directions): `text` (required; blank lines = paragraphs), `className` (size/colour/leading), `from` (0.4), `offset` (default `["start 0.9", "center 0.6"]`: lit by the time it sits where people read; a block near the page end still fills). Writes one custom property (`--sf-fill`); unlit words never drop below `--sf-floor` (0.38 on dark, 0.47 in the light theme). |
| `Marquee` (`marquee.tsx`) | Endless band: `children` (required), `duration` s per loop (40), `reverse`, `scrollVelocity` (true), `className`, `label` (region name), `gap` (CSS length), `fade` (soft edges, true). RTL-aware; pauses on hover/focus; the duplicate copy is `aria-hidden` + `inert`; reduced motion / no JS: one centred wrapping row. CSS vars `--mq-gap`, `--mq-fade`. |
| `ArchFrame`, `ArchImage` (`arch.tsx`) | Pointed four-centred arch (rise 0.56 × width, aspect-locked to the width; frames wider than ~1.8:1 become domes, so prefer portrait ratios) or `shape="round"`. `ArchFrame`: `children` (required), `className` (size it), `outline` (true), `reveal` `"view"`/`"load"`/`"none"` (the outline draws from both corners to the apex while the photo unveils upward and settles from 1.14 zoom), `delay`, `parallax` (e.g. 0.08), `shape`, `gap` px (outline outside the photo, a mihrab niche), `outlineClassName` (stroke is `currentColor`), `overlay`, `mediaClassName`, `windowClassName`, `ratio`, `gild` (hot tip on the line, true), `amount` (0.15), **`ready`** (a real hold: while false the arch stays closed, e.g. `ready={useLoaderGate()}`), **`loaded`** (media loaded: a soft wait of at most 1.2 s once in view and ready — use this, never `ready`, for an image's onLoad), `onReveal`, `style`, `id`, `ref`. `ArchImage` = `ArchFrame` + `next/image` (sets `loaded` itself): `src`, `alt`, `sizes` (required), `quality`, `preload`/`priority`, `loading`, `fetchPriority`, `imgClassName`, `children` (above the photo, does not move). CSS hooks: `.arch-mask` / `.arch-mask-round` (on any element), `.arch-frame`, `.arch-window` (`--arch-fill` placeholder), `.arch-layer` (do not style its transform), `.arch-media` (hover zooms go here), `.arch-outline-svg` (`--arch-stroke`), `.arch-hover-zoom` (opt-in slow zoom + brighter line on hover/focus, also inside `.group`). A CSS failsafe opens arches after 5 s if scripts never hydrate. |
| `archPath`, `archSpring`, `archMaskPath` (`arch.tsx`) | `archPath(flatten 0–1, spring, shape)`: objectBoundingBox SVG path (0 = arch, 1 = rectangle; same commands for every value, so it interpolates). `archSpring(width, height, shape)`: the matching `spring` for a box. `archMaskPath(shape)`: the 100 × 1000 mask path behind `.arch-mask` (reuse it for custom masks, as the hero and colonnade do). |
| `Reveal`, `ImageReveal` (`components/ui/reveal.tsx`) | `Reveal({ children, delay, y = 24, as, className, …html attributes })` fades and rises on view. `ImageReveal({ children, className, delay, from: "bottom" \| "start" })` clip-path unveil (`start` mirrors in Arabic). Both usable from server components; CSS failsafe if hydration never happens. |
| Loader gate (`components/site/loader-gate.ts`) | `useLoaderGate()`: false while the intro loader covers the page, true as soon as it starts opening (immediately for returning visitors and client navigations; a timer after the loader's failsafe guarantees it). Also `LOADER_EXIT_EVENT` (`"khafaji:loader-exit"` on `window`), `LOADER_OPENING_ATTR` (`data-loader-opening` on `<html>` while it opens), `isLoaderGone()`. Returning visitors: `data-loader-seen` on `<html>` (session key `khafaji-loader-seen`). CSS-only entrances key on those attributes. |

Typography helpers live in `src/components/ui/typography.tsx` (`Emphasis`, `Eyebrow`, `Prose`, `SectionHeading`); global
classes in `globals.css`: `.shell`, `.display`, `.eyebrow`, `.btn` + `.btn-gold` / `.btn-outline` / `.btn-ghost`,
`.link-line`, `.text-gilded` (static metal), `.text-molten` (metal with one travelling band of light, see Gild),
`.hairline`, `.vitrine`.

## Stylesheets

- `globals.css` holds tokens, fonts, base and global classes, and imports the shared partials: `motion-molten.css`,
  `motion-interaction.css`, `motion-type.css`, `motion-arch.css`, `chrome.css`, `catalog.css`, `piece.css`, `pages.css`.
- The homepage's section partials — `hero.css`, `home.css`, `featured.css`, `colonnade.css` — are imported by
  `app/[locale]/(site)/page.tsx` only, so other routes do not download them. A route-level partial may use only theme
  variables that `globals.css` emits.
- Partials keep their rules in `@layer components`, so utilities passed through `className` and a consumer's own partial
  win. `hero.css` is deliberately unlayered (hero-only classes must beat the shared layer).
- One partial per owner; do not edit files you do not own.

## Shared names

- View transition of a piece's primary photo: `piece-${slug}` (piece card ↔ piece page), `share="morph"`,
  `default="none"`. Chrome: `site-header` (only while a transition runs, so the header's blur works at rest),
  `chrome-hairline`, `chrome-menu`; page classes `.chrome-exit` / enter.
- `<html>` attributes: `data-loader-seen`, `data-loader-opening`, `data-menu-open`, `.has-gold-cursor`, `.light` /
  `.dark`. `[data-site]` marks the public shell; `[data-reveal]` marks content hidden before its entrance.

## Performance rules

- Animate `transform`, `opacity` and `clip-path` only. No animated filters, blurs or masks on large layers; backdrop
  blur only on the header bar (and the lightbox arrows).
- **Nothing loops at rest.** Gild passes run once (plus one on hover/focus), shimmers a few times, niches stop on their
  last photo, so every page goes idle. The open-now dot's breathing (a live status) and the molten fields while on
  screen are the only continuous motion (still to fix: the 404 doorway's glow, `doorway-breathe … infinite` in
  `pages.css`). Offscreen work pauses.
- **No per-frame layout or style churn.** Scroll and pointer effects write Motion values or one custom property: at
  most one transform/opacity per element, only when it changed; geometry is measured on resize, never while scrolling;
  SVG paths and masks are static (the hero window's clip is the one scroll-scrubbed shape). Prefer CSS scroll-driven
  animations (`animation-timeline: view()`) for decorative scroll effects, with a still fallback; avoid new
  `useScroll({ target })` — Motion caches every tracked element for good.
- A section holding sticky children or view timelines uses `overflow: clip`, never `overflow: hidden` (which makes it
  the scroll container and freezes them).
- **No new WebGL.** `MoltenGold` stays on the four Pour surfaces; page headers, niches and arches are CSS/SVG. Under the
  loader the hero's field draws one frame, times the GPU and settles on a render scale it can afford (`calibrate`); it
  only starts to flow once uncovered.
- **Nothing heavy is left for the opening.** Work a first visit needs belongs under the loader (`page-ready.ts`), not in
  the first seconds after it. Rules keyed on the loader attributes must keep a class on their subject and must not make
  Chrome restyle the whole document when the attribute changes.
- Images: `next/image` with real `sizes`; only a page's first-screen photo preloads (hero, piece main photo, page-header
  photo); the logo goes through the optimizer at its shown size, lazily.
- Fonts: Bodoni regular, Urbanist, Ruqaa 400 and Readex's Arabic subset preload (four files); Bodoni italic loads on
  demand; add no weight that nothing draws.
- First paint is final (no layout shift at hydration); first-screen CSS entrances never wait for hydration.

## Accessibility rules

- Skip link to `#main`, landmarks, one `h1` per page, ordered headings (visually hidden ones where a section needs one).
- Keyboard: every effect reachable and visible with focus (arch-shaped focus lines where designed, a plain outline in
  forced-colours mode). After a client navigation focus lands on the `h1` (or `<main>`). Controls that fade out leave the
  tab order; sticky bars never cover the focused element. Overlays (menu, lightbox) trap focus, make the page inert,
  stop Lenis, close on Escape and restore focus.
- Screen readers: animated text stays real text; duplicates and echoes are `aria-hidden` (+ `inert` for copies with
  links); a link's name starts with its visible text; decorative photos inside a named link get `alt=""`;
  other-language fragments carry `lang` / `dir`; form fields follow the typed text's direction.
- Contrast: small gold text on pearl uses `gold-dark`; text over photos or molten gold sits on a veil, scrim or shadow;
  `ScrollFill` keeps its legibility floor.
- Touch: targets at least 44 × 44px; inputs at least 16px text (no iOS zoom); horizontal swipes never block vertical
  scrolling.
- Every feature works in Arabic (RTL, default) and English (LTR), dark and light themes, 360px phones to wide desktops,
  with reduced motion and without JavaScript.

## Engineering rules

- Next.js 16 (App Router, Cache Components, `proxy.ts`), React 19.3, Tailwind CSS 4, Motion (`motion/react`), Lenis.
  Read `node_modules/next/dist/docs/` before touching a Next.js API. Do not add `export const runtime`.
- Keep server components as server components; put interactivity in small client components. Scripts that must run
  before paint (theme, loader boot) are inline scripts in the server HTML only — never render `<script>` from a client
  render.
- **No new npm dependencies.** WebGL is hand-written. No external URLs: the CSP allows only same-origin scripts,
  styles, fonts and images (plus Vercel Blob images and the Google Maps frame). No `eval`, no blob workers.
- Keep all props, data flow, routes, SEO, JSON-LD, i18n and accessibility features. Do not invent facts (karats,
  weights, prices, history, awards).
- Strings go in both `src/i18n/dictionaries/en.ts` and `ar.ts` (foundation owner); during parallel work, keep a small
  local `{ ar, en }` copy object in the component and report it (still local: the colonnade's cursor/hint, the featured
  swipe hint, the contact form's "open it here" line).
- Admin (`/[locale]/<ADMIN_PATH>`) is out of scope and must keep working unchanged.
