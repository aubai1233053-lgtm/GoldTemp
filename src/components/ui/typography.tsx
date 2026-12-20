import type { ReactNode } from "react";
import { cn, paragraphs, splitEmphasis } from "@/lib/utils";

/** Renders text where *words in asterisks* become gold italic highlights. */
export function Emphasis({ text, emClassName }: { text: string; emClassName?: string }) {
  return (
    <>
      {splitEmphasis(text).map((part, i) =>
        part.em ? (
          <em key={i} className={cn("text-molten italic [:lang(ar)_&]:not-italic", emClassName)}>
            {part.text}
          </em>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}

/**
 * Section label, led by the brand's rhombus. `index` is accepted for call-site compatibility but no
 * longer rendered: the homepage sections are not a sequence, so numbering them said nothing.
 */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string; index?: string | number }) {
  return (
    <p className={cn("eyebrow inline-flex items-center gap-2.5", className)}>
      <span aria-hidden="true" className="inline-block size-[0.4rem] shrink-0 rotate-45 bg-current" />
      <span className="leading-none">{children}</span>
    </p>
  );
}

export function Prose({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("space-y-5 text-base leading-[1.75] text-mist [:lang(ar)_&]:text-[1.0625rem] [:lang(ar)_&]:leading-[1.9]", className)}>
      {paragraphs(text).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  text,
  index,
  align = "start",
  className,
  as: Tag = "h2",
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  index?: string | number;
  align?: "start" | "center";
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn(align === "center" && "mx-auto max-w-3xl text-center", className)}>
      {eyebrow && (
        <Eyebrow index={index} className={cn(align === "center" && "justify-center")}>
          {eyebrow}
        </Eyebrow>
      )}
      <Tag className="display mt-6 text-[2.4rem] text-ivory sm:text-5xl lg:text-6xl">
        <Emphasis text={title} />
      </Tag>
      {text && (
        <p className={cn("mt-6 max-w-xl text-base leading-[1.75] text-mist [:lang(ar)_&]:text-lg [:lang(ar)_&]:leading-[1.9]", align === "center" && "mx-auto")}>
          {text}
        </p>
      )}
    </div>
  );
}
