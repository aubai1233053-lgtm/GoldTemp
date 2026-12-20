import type { ReactNode } from "react";
import { ChromePageTransition } from "@/components/site/chrome-page-transition";

/**
 * Route transition for the site's pages (styles: src/styles/chrome.css, "Page transitions"). The old
 * page dims and sinks while the new one unveils through a pointed arch rising from the foot of the
 * screen, a molten hairline on its edge. ChromePageTransition keys its <ViewTransition> by the path, so
 * this plays for every change of page, not only when the template remounts (a new top-level
 * section). Only those two classes animate (default="none"), so shared-element morphs inside the pages
 * (piece-${slug}, share="morph") keep their own animation; browser back / forward skips view
 * transitions (scroll restoration stays intact), and reduced motion turns it all off.
 */
export default function SiteTemplate({ children }: { children: ReactNode }) {
  return <ChromePageTransition>{children}</ChromePageTransition>;
}
