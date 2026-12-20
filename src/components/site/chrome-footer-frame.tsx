"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Pages that already end on their own contact calls to action: home (Visit), about (Plan your visit) and contact. */
const ENDS_WITH_CONTACT = /^\/[a-z]{2}(?:\/(?:about|contact))?\/?$/;

/**
 * The footer's own element. On pages that close with their own invitation to get in touch it turns
 * compact (data-compact): no second heading and pair of contact pills, only the links, the address and
 * the molten wordmark (chrome.css). Elsewhere it opens with the invitation.
 */
export function ChromeFooterFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const compact = ENDS_WITH_CONTACT.test(pathname);
  return (
    <footer className="chrome-footer relative isolate mt-auto overflow-clip" data-compact={compact || undefined}>
      {children}
    </footer>
  );
}
