/**
 * What the intro loader waits for: the page behind it being ready to be used, not just downloaded.
 * Everything here runs in the browser, on the first visit of a session only.
 */
import { LOADER_WARMING_ATTR } from "./page-loader-boot";

/** The loader opens by this time whatever happens, measured from the start of the page load. */
export const LOADER_CAP_MS = 12_000;

/** At most this many photographs are fetched ahead, in page order (a long catalogue keeps the rest lazy). */
const MAX_IMAGES = 60;
/** The page is drawn once under the loader in steps of this share of the screen, for at most this long. */
const WARM_STEP = 0.6;
const WARM_MAX_MS = 2_500;
/** The longest one step waits for its photographs to decode. */
const WARM_DECODE_MS = 120;
/** The browser is keeping up: this many frames in a row no longer than CALM_FRAME_MS… */
const CALM_FRAMES = 6;
const CALM_FRAME_MS = 40;
/** …and nothing has finished downloading for this long (Next prefetches the links in view)… */
const QUIET_MS = 160;
/** …or this much time has gone by (a slow device may never be calm). */
const CALM_MAX_MS = 1_500;

/** Asks every MoltenGold on the page to start now instead of when it is scrolled near (molten-gold.tsx). */
export const WARM_UP_EVENT = "khafaji:warm-up";

let resolveHydrated: () => void = () => {};
const pageHydrated = new Promise<void>((resolve) => {
  resolveHydrated = resolve;
});

/**
 * Called once the page's own content is interactive (<PageHydrated />). The page hydrates on its own,
 * well after the site's shell (and the loader in it) on a slow device: up to two seconds later.
 */
export function markPageHydrated() {
  resolveHydrated();
}

const windowLoaded = () =>
  document.readyState === "complete"
    ? Promise.resolve()
    : new Promise<void>((resolve) => window.addEventListener("load", () => resolve(), { once: true }));

const fontsLoaded = () => document.fonts.ready.then(
  () => undefined,
  () => undefined,
);

/** Loaded, or failed: a broken photograph never holds the page back. */
const imageSettled = (img: HTMLImageElement) =>
  img.complete
    ? Promise.resolve()
    : new Promise<void>((resolve) => {
        img.addEventListener("load", () => resolve(), { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });

const onFirstScreen = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
};

const insideLoader = (el: Element) => el.closest("[data-page-loader]") !== null;

/**
 * Fetches the page's photographs now, the lazy ones further down included, so none is left to
 * download while the visitor scrolls. Photographs this screen size does not show (display: none) stay lazy.
 */
function loadImages(onProgress: (done: number) => void): Promise<unknown> {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const images = [...document.images]
    .filter((img) => !insideLoader(img) && img.getClientRects().length > 0 && (!saveData || onFirstScreen(img)))
    .slice(0, MAX_IMAGES);
  let done = 0;
  return Promise.all(
    images.map((img) => {
      const first = onFirstScreen(img);
      if (img.loading === "lazy" && !img.complete) {
        if (!first) img.fetchPriority = "low";
        img.loading = "eager";
      }
      return imageSettled(img)
        .then(() => (first ? img.decode().catch(() => undefined) : undefined))
        .then(() => onProgress(++done / images.length));
    }),
  );
}

/** The page's molten gold has compiled its shader and drawn (or fallen back to its gradient). */
function moltenDrawn(): Promise<void> {
  return new Promise((resolve) => {
    const check = () => {
      const waiting = [...document.querySelectorAll("[data-molten]:not([data-molten-ready])")].some(
        (el) => !insideLoader(el) && el.getClientRects().length > 0,
      );
      if (waiting) requestAnimationFrame(check);
      else resolve();
    };
    check();
  });
}

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Scrolls through the page once, unseen, so that the browser decodes each photograph, draws each
 * section and builds the graphics card's programs for its effects now. Done on the visitor's first
 * scroll instead, each of those dropped frames (about ten stutters of 50–120 ms on a fast desktop).
 *
 * While <html> carries LOADER_WARMING_ATTR: content that waits for its entrance is shown and the
 * loader's screen stops hiding the page from the browser's own culling (motion-molten.css), and no
 * IntersectionObserver reports anything (page-loader-boot.tsx).
 */
async function warmUp(isOver: () => boolean): Promise<void> {
  const root = document.documentElement;
  const start = performance.now();
  const from = window.scrollY;
  const step = Math.max(200, window.innerHeight * WARM_STEP);
  const end = root.scrollHeight - window.innerHeight;
  const decoded = new Set<HTMLImageElement>();
  const go = (top: number) => window.scrollTo({ top, behavior: "instant" });

  root.setAttribute(LOADER_WARMING_ATTR, "");
  try {
    for (let top = 0; !isOver() && performance.now() - start < WARM_MAX_MS; top = Math.min(top + step, end)) {
      go(top);
      const fresh = [...document.images].filter((img) => !decoded.has(img) && img.complete && !insideLoader(img) && onFirstScreen(img));
      fresh.forEach((img) => decoded.add(img));
      if (fresh.length) await Promise.race([Promise.all(fresh.map((img) => img.decode().catch(() => undefined))), pause(WARM_DECODE_MS)]);
      await nextFrame();
      await nextFrame();
      if (top >= end) break;
    }
  } finally {
    go(from);
    // Let the observers' last (unheard) reports pass, then hide what still waits, without a transition.
    await nextFrame();
    await nextFrame();
    await pause(0);
    await nextFrame();
    root.setAttribute(LOADER_WARMING_ATTR, "ending");
    void document.body.offsetWidth;
    root.removeAttribute(LOADER_WARMING_ATTR);
  }
}

/** The work all of this set off is over: frames come evenly again and the network has gone quiet. */
function calm(): Promise<void> {
  return new Promise((resolve) => {
    const start = performance.now();
    let last = start;
    let lastDownload = start;
    let even = 0;
    const downloads = new PerformanceObserver(() => {
      lastDownload = performance.now();
    });
    downloads.observe({ type: "resource" });
    const step = () => {
      const now = performance.now();
      even = now - last <= CALM_FRAME_MS ? even + 1 : 0;
      last = now;
      if ((even >= CALM_FRAMES && now - lastDownload >= QUIET_MS) || now - start >= CALM_MAX_MS) {
        downloads.disconnect();
        resolve();
      } else {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  });
}

/**
 * Resolves when the page can be shown without anything left to catch up on. `onProgress` reports 0–1.
 * It has no time limit of its own: the loader races it against LOADER_CAP_MS, and `isOver` tells
 * whether it has opened without waiting any longer.
 */
export async function pageReady(onProgress: (done: number) => void, isOver: () => boolean): Promise<void> {
  await pageHydrated;
  onProgress(0.1);
  window.dispatchEvent(new Event(WARM_UP_EVENT));
  await Promise.all([loadImages((done) => onProgress(0.1 + 0.6 * done)), moltenDrawn(), windowLoaded(), fontsLoaded()]);
  onProgress(0.7);
  // A page opened at an anchor, or in a tab nobody looks at (no frames there), is left where it is.
  if (!isOver() && !window.location.hash && !document.hidden) await warmUp(isOver);
  onProgress(0.9);
  await calm();
  onProgress(1);
}
