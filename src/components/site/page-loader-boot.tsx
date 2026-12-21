"use client";

import { useSyncExternalStore } from "react";

export const LOADER_SESSION_KEY = "khafaji-loader-seen";
/** Set on <html> for visitors who already saw the intro loader this session; CSS then hides it. */
export const LOADER_SEEN_ATTR = "data-loader-seen";

/** Set on <html> while the loader is opening (before LOADER_SEEN_ATTR is set at the end). */
export const LOADER_OPENING_ATTR = "data-loader-opening";
/**
 * If the site's scripts never run (a failed download), nothing opens the loader: this script then takes
 * it away, a little after the loader's own limit (LOADER_CAP_MS in page-ready.ts).
 */
export const LOADER_FAILSAFE_MS = 14_000;

/** Set on <html> while page-ready.ts draws the page once under the loader (warmUp). */
export const LOADER_WARMING_ATTR = "data-loader-warming";
/** Fired on window around that pass (detail: true at its start, false after its end): observers go quiet. */
export const LOADER_QUIET_EVENT = "khafaji:loader-quiet";

/*
 * On a first visit it also wraps IntersectionObserver, before any other script can create one: while
 * the page is scrolled through under the loader, no observer hears about it. Every "scrolled into
 * view" entrance therefore still waits for the visitor, and no link prefetches early. An observer that
 * missed a report looks at its elements afresh afterwards (observing again always reports), so it
 * knows where they really are, also when the window was turned or resized meanwhile.
 */
const BOOT =
  `(function(r,s){try{if(sessionStorage.getItem('${LOADER_SESSION_KEY}')==='1')return s()}catch(e){}` +
  `var O=window.IntersectionObserver,q=false,m=new Map();if(O){window.IntersectionObserver=class extends O{constructor(c,o){` +
  `super(function(e,i){if(!q)return c.call(i,e,i);var t=m.get(i);if(!t)m.set(i,t=new Set());e.forEach(function(x){t.add(x.target)})},o)}` +
  `unobserve(t){var s=m.get(this);if(s)s.delete(t);super.unobserve(t)}disconnect(){m.delete(this);super.disconnect()}};` +
  `addEventListener('${LOADER_QUIET_EVENT}',function(e){q=e.detail;if(q)return;var l=m;m=new Map();` +
  `l.forEach(function(s,i){s.forEach(function(t){i.unobserve(t);i.observe(t)})})})}` +
  `setTimeout(function(){if(!r.hasAttribute('${LOADER_OPENING_ATTR}'))s()},${LOADER_FAILSAFE_MS})` +
  `})(document.documentElement,function(){document.documentElement.setAttribute('${LOADER_SEEN_ATTR}','')})`;

const subscribe = () => () => {};

/**
 * Inline script that must sit immediately before <PageLoader /> in server-rendered markup: the
 * browser runs it while parsing, so returning visitors are marked before the loader can paint.
 *
 * It only exists in the server HTML (and while hydrating it). A render that happens purely on the
 * client (an error or not-found recovery) skips it, because a script React creates on the client
 * never runs and React warns about it; by then the attribute has long been set anyway.
 */
export function PageLoaderBoot() {
  const fromServer = useSyncExternalStore(
    subscribe,
    () => false,
    () => true,
  );
  if (!fromServer) return null;
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}
