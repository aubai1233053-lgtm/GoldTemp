"use client";

import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { pick, type Locale } from "@/i18n/config";
import type { PieceDTO } from "@/lib/types";

type NameState = "now" | "leaving" | "idle";

/** Words with their trailing space kept inside (shaped in the display face, see .fs-nw in featured.css). */
function words(text: string) {
  const parts = text.trim().split(/\s+/);
  return parts.map((word, i) => (i < parts.length - 1 ? `${word} ` : word));
}

const NameItem = memo(function NameItem({
  collection,
  title,
  state,
  side,
}: {
  collection: string | null;
  title: string;
  state: NameState;
  side: "past" | "next";
}) {
  return (
    <li className="fs-ni" data-state={state} data-side={side}>
      {collection ? <p className="fs-ni-col">{collection}</p> : null}
      <p className="display fs-ni-title" dir="auto">
        {words(title).map((word, i) => (
          <span key={i} className="fs-nw">
            <span style={{ "--i": i } as CSSProperties}>{word}</span>
          </span>
        ))}
      </p>
    </li>
  );
});

/**
 * The name of the piece in the light, set large above the queue (desktop) or the row (phones). Every name
 * is laid out in the same grid cell, so the block keeps the height of the longest and never jumps; only
 * the current one shows. Its words rise in as the piece arrives; the one leaving sinks away (or rises
 * away, scrolling back). A visual echo of the card links, which carry the names: aria-hidden.
 *
 * It renders shown (server HTML, and a section already on screen when scripts arrive). If the section is
 * still below the fold at hydration the name is put away unseen and rises once the section comes into
 * view, with the arches drawing their lines.
 */
export function FeaturedName({
  locale,
  pieces,
  index,
  counter,
}: {
  locale: Locale;
  pieces: PieceDTO[];
  /** The piece in the light. */
  index: number;
  /** The counter, at the end of the block on desktop. */
  counter?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(true);
  const [leaving, setLeaving] = useState<number | null>(null);
  const [last, setLast] = useState(index);

  // Remember which name just left the light (state derived during render, no extra effect pass).
  if (index !== last) {
    setLeaving(last);
    setLast(index);
  }

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) return;
    setEntered(false);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setEntered(true);
        io.disconnect();
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const current = entered ? index : -1;

  return (
    <div ref={ref} aria-hidden="true" className="fs-name" data-fs-name="">
      <ol className="fs-name-stack">
        {pieces.map((piece, i) => (
          <NameItem
            key={piece.id}
            collection={piece.collection ? pick(locale, piece.collection.nameAr, piece.collection.nameEn) : null}
            title={pick(locale, piece.titleAr, piece.titleEn)}
            state={i === current ? "now" : i === leaving && entered ? "leaving" : "idle"}
            side={i < index ? "past" : "next"}
          />
        ))}
      </ol>
      {counter}
    </div>
  );
}
