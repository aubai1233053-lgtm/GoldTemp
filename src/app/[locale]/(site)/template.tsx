import { ViewTransition, type ReactNode } from "react";

/**
 * Route transition for the site's pages (styles: src/styles/chrome.css, "Page transitions"). A template
 * remounts when the page changes, so its ViewTransition exits with the old page and enters with the
 * new one: the old page dims and sinks while the new one unveils through a pointed arch rising from
 * the foot of the screen, a molten hairline on its edge. Only those two classes animate
 * (default="none"), so shared-element morphs inside the pages (piece-${slug}, share="morph") keep
 * their own animation; browser back / forward skips view transitions (scroll restoration stays
 * intact), and reduced motion turns it all off.
 */
export default function SiteTemplate({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="chrome-enter" exit="chrome-exit" default="none">
      <div className="chrome-page">{children}</div>
    </ViewTransition>
  );
}
