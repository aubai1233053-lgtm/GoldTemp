"use client";

import { useSyncExternalStore } from "react";

const THEME_BOOT = `(function(){try{var k='khafaji-theme';var t=localStorage.getItem(k);var d=document.documentElement;d.classList.remove('light','dark');if(t==='light'||t==='dark')d.classList.add(t);else if(window.matchMedia('(prefers-color-scheme: light)').matches)d.classList.add('light');else d.classList.add('dark');}catch(e){document.documentElement.classList.add('dark');}})();`;

const subscribe = () => () => {};

/**
 * FOUC-prevention theme boot: a plain inline script, first in <body>, so the browser runs it while
 * parsing, before anything paints and without waiting for Next's runtime (next/script's
 * beforeInteractive only queued it for the runtime, so light-theme visitors first saw the dark theme).
 *
 * It only exists in the server HTML (and while hydrating it), like PageLoaderBoot. A render that happens
 * purely on the client (a language switch remounting the root layout, a not-found recovery) skips it: a
 * script React creates on the client never runs and React warns about it. ThemeGuard keeps the class
 * on <html> through those renders.
 */
export function ThemeScript() {
  const fromServer = useSyncExternalStore(
    subscribe,
    () => false,
    () => true,
  );
  if (!fromServer) return null;
  return <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />;
}
