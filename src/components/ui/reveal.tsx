import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type RevealProps = HTMLAttributes<HTMLElement> & {
  children: ReactNode;
  delay?: number;
  y?: number;
  as?: "div" | "section" | "li" | "article" | "figure";
};

/**
 * Layout wrapper kept for call-site compatibility.
 * Scroll-gated entrance motion was removed — content is visible immediately.
 */
export function Reveal({ children, delay: _delay, y: _y, as = "div", className, ...rest }: RevealProps) {
  const Tag = as;
  return (
    <Tag className={cn(className)} {...rest}>
      {children}
    </Tag>
  );
}

export function ImageReveal({ children, className }: { children: ReactNode; className?: string; delay?: number }) {
  return <div className={className}>{children}</div>;
}
