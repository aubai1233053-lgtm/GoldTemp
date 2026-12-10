export const LOADER_SESSION_KEY = "khafaji-loader-seen";
/** Set on <html> for visitors who already saw the intro loader this session; CSS then hides it. */
export const LOADER_SEEN_ATTR = "data-loader-seen";

const BOOT = `try{if(sessionStorage.getItem('${LOADER_SESSION_KEY}')==='1')document.documentElement.setAttribute('${LOADER_SEEN_ATTR}','')}catch(e){}`;

/**
 * Inline script that must sit immediately before <PageLoader /> in server-rendered markup: the
 * browser runs it while parsing, so returning visitors are marked before the loader can paint.
 */
export function PageLoaderBoot() {
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}
