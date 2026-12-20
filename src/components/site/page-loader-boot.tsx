"use client";

import { useSyncExternalStore } from "react";

export const LOADER_SESSION_KEY = "khafaji-loader-seen";
/** Set on <html> for visitors who already saw the intro loader this session; CSS then hides it. */
export const LOADER_SEEN_ATTR = "data-loader-seen";

const BOOT = `try{if(sessionStorage.getItem('${LOADER_SESSION_KEY}')==='1')document.documentElement.setAttribute('${LOADER_SEEN_ATTR}','')}catch(e){}`;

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
