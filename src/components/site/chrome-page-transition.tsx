"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState, ViewTransition, type ReactNode, type RefObject } from "react";

/**
 * The route transition's boundary (styles: chrome.css, "Page transitions"). In the browser it is
 * keyed by the path, so every change of page plays it — between sections, and also inside one (the
 * catalog → a collection, one piece → another), where the template itself would stay mounted.
 * Query-string changes (the catalog's filters) keep the same page and do not.
 *
 * The path is only read in the browser: on the server usePathname() is URL data, which would turn
 * every page under a catch-all or not-yet-generated param into a blocking dynamic hole (Next's
 * prerender error "encountered URL data outside <Suspense>"). Keys never reach the DOM, so the server
 * markup (unkeyed) and the hydrated tree (keyed) are identical.
 */
export function ChromePageTransition({ children }: { children: ReactNode }) {
  return typeof window === "undefined" ? <Boundary>{children}</Boundary> : <KeyedByPath>{children}</KeyedByPath>;
}

/**
 * The part of a path that the (site) template is keyed by: its first segment ("/en/collections/rings"
 * → "/en/collections"; the home page is "/en"). Next remounts the template when that changes.
 */
const sectionOf = (path: string) => path.split("/").slice(0, 3).join("/");

/** The page last shown, across template instances (null until the document's first page has mounted). */
let shownPath: string | null = null;

function KeyedByPath({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const pageRef = useRef<HTMLDivElement>(null);
  // Next keeps the last few routes alive in hidden <Activity> boundaries, and their templates still
  // see every new path. Re-keying a hidden one would rebuild its whole page, offscreen, on every
  // navigation (and the replaced copies were retained: thousands of detached nodes per round trip).
  // So a template re-keys only for paths of its own section, i.e. only while it is the one on screen.
  const [page, setPage] = useState(() => ({ section: sectionOf(pathname), key: pathname }));
  if (pathname !== page.key && sectionOf(pathname) === page.section) setPage({ section: page.section, key: pathname });

  useParkIdsWhileHidden(pageRef, page.key);
  useArrivalFocus(page.key, pageRef);
  useReleaseReplaced(page.key, pageRef);

  return (
    <Boundary key={page.key} pageRef={pageRef}>
      {children}
    </Boundary>
  );
}

/**
 * Next keeps pages it has hidden (display: none) in the document: the last pages of other sections,
 * and after a language switch the other language's whole site. Their ids then existed twice (#main,
 * #hero-title, #site-links…) and the hidden copy could come first, so the skip link, aria-labelledby
 * or label[for] could resolve to an invisible element. While its root is hidden, a keeper parks the
 * ids inside it (data-chrome-id) and puts them back when it shows again, before paint.
 * - The page's keeper (KeyedByPath) looks after the page; the layout's (Header, `site`) looks after
 *   the rest of its [data-site] shell and leaves the pages (.chrome-page) to theirs, so a page that
 *   stays hidden when its language comes back keeps its ids parked.
 * - Each keeper restores only what it parked. A replaced page (removed, not hidden) is left alone.
 */
export function useParkIdsWhileHidden(ref: RefObject<Element | null>, key?: string, site = false) {
  const parked = useRef<Element[]>([]);
  useLayoutEffect(() => {
    for (const el of parked.current) {
      const id = el.getAttribute("data-chrome-id");
      el.removeAttribute("data-chrome-id");
      if (id && !el.id) el.id = id;
    }
    parked.current = [];
    const root = site ? ref.current?.closest("[data-site]") : ref.current;
    if (!root) return;
    return () => {
      // After the commit, once React has hidden (or removed) it.
      queueMicrotask(() => {
        if (!root.isConnected || root.getClientRects().length > 0) return;
        for (const el of root.querySelectorAll("[id]")) {
          if (site && el.closest(".chrome-page")) continue;
          el.setAttribute("data-chrome-id", el.id);
          el.removeAttribute("id");
          parked.current.push(el);
        }
      });
    };
  }, [ref, key, site]);
}

/**
 * Once a page has been replaced (re-keyed, or its template unmounted) and its DOM is detached, take
 * that DOM apart. A stray reference to any one element of a detached tree keeps the whole tree alive,
 * and Motion keeps such references for good (its scroll-timeline cache holds every element a
 * useScroll({ target }) ever tracked, e.g. a parallax arch's), so each replaced page stayed in memory
 * whole. Taken apart, a stray reference holds one empty element. A page hidden by Next (an
 * <Activity> that may be shown again) is still connected and is left alone.
 */
function useReleaseReplaced(key: string, pageRef: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const root = pageRef.current;
    if (!root) return;
    return () => {
      // After React has removed it and the view transition has taken its snapshot.
      window.setTimeout(() => {
        if (root.isConnected) return;
        const all = root.querySelectorAll("*");
        for (let i = all.length - 1; i >= 0; i--) all[i].remove();
      }, 1500);
    };
  }, [key, pageRef]);
}

/**
 * After a client navigation the control that was followed (a card, an arch, "next piece") has left
 * with the old page, so focus falls to <body> and the next Tab would start after the whole new page,
 * at the footer. Start the new page at its top instead, as a fresh page load would: at its heading
 * (Next's route announcer reads the new title), or at <main> when controls come before the heading
 * (a piece page's breadcrumbs and photographs), so the next Tab reaches them. Focus that is still
 * somewhere live and visible (the header's controls, the menu button, the footer's links, or a field
 * the new page focused itself) stays where it is. The document's first page is left alone: there
 * the skip link comes first.
 */
function useArrivalFocus(key: string, pageRef: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const previous = shownPath;
    shownPath = key;
    // First page of the document, or the same page again (Strict Mode re-runs, an <Activity> re-show).
    if (previous === null || previous === key) return;
    const active = document.activeElement as HTMLElement | null;
    const lost = !active || active === document.body || !active.isConnected || active.getClientRects().length === 0;
    if (!lost) return;
    // This page's own <main> (a hidden copy of the other language's site has one too).
    const main = pageRef.current?.closest<HTMLElement>("main") ?? null;
    const heading = pageRef.current?.querySelector<HTMLElement>("h1");
    const target = heading && !controlBefore(heading, main) ? heading : main;
    if (!target) return;
    if (!target.hasAttribute("tabindex")) {
      target.setAttribute("tabindex", "-1");
      target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
    }
    // A reading start point, not a control: no focus ring (chrome.css).
    target.setAttribute("data-chrome-focus", "");
    target.addEventListener("blur", () => target.removeAttribute("data-chrome-focus"), { once: true });
    target.focus({ preventScroll: true });
  }, [key, pageRef]);
}

/** Whether a visible control comes before `el` inside <main> (in tab order, roughly). */
function controlBefore(el: HTMLElement, main: HTMLElement | null) {
  if (!main) return false;
  for (const c of main.querySelectorAll<HTMLElement>("a[href], button, input, select, textarea, [tabindex]")) {
    if (c === el || !(c.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)) break;
    if (c.tabIndex >= 0 && !c.closest("[inert]") && c.getClientRects().length > 0) return true;
  }
  return false;
}

function Boundary({ children, pageRef }: { children: ReactNode; pageRef?: RefObject<HTMLDivElement | null> }) {
  return (
    <ViewTransition enter="chrome-enter" exit="chrome-exit" default="none">
      <div ref={pageRef} className="chrome-page">
        {children}
      </div>
    </ViewTransition>
  );
}
