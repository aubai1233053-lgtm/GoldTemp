import type { ReactNode } from "react";
import { cn, paragraphs, splitEmphasis } from "@/lib/utils";

/** Renders text where *words in asterisks* become gold italic highlights. */
export function Emphasis({ text, emClassName }: { text: string; emClassName?: string }) {
  return (
    <>
      {splitEmphasis(text).map((part, i) =>
        part.em ? (
          <em key={i} className={cn("text-gilded italic [:lang(ar)_&]:not-italic", emClassName)}>
            {part.text}
          </em>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}

export function Eyebrow({ children, className, index }: { children: ReactNode; className?: string; index?: string }) {
  return (
    <p className={cn("eyebrow flex items-center gap-4", className)}>
      {index && <span className="font-display text-sm tracking-normal text-gold-light/80">{index}</span>}
      <span className="h-px w-10 bg-gold/60" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function Prose({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("space-y-5 text-[0.98rem] leading-[1.9] text-mist [:lang(ar)_&]:text-[1.05rem]", className)}>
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
  index?: string;
  align?: "start" | "center";
  className?: string;
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn(align === "center" && "mx-auto max-w-3xl text-center", className)}>
      {eyebrow && <Eyebrow index={index} className={cn(align === "center" && "justify-center")}>{eyebrow}</Eyebrow>}
      <Tag className="display mt-6 text-[2.6rem] text-ivory sm:text-6xl lg:text-7xl">
        <Emphasis text={title} />
      </Tag>
      {text && (
        <p className={cn("mt-6 max-w-xl leading-relaxed text-mist [:lang(ar)_&]:text-lg", align === "center" && "mx-auto")}>
          {text}
        </p>
      )}
    </div>
  );
}
