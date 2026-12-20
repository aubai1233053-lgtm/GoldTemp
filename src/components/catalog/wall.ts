/**
 * Where each piece hangs on the catalogue wall (CSS in catalog.css, "The wall"). Pure and server-safe:
 * used by the client CatalogBrowser and the server collection page alike.
 *
 * - Phone (one column): the arches alternate between the start and the end edge (`alt`).
 * - Tablet (two columns, the second hung lower): an odd piece out at the end is centred under the pair
 *   above (`c2 = "m"`), hung as low as the second column so it never meets the card above it.
 * - Desktop (three columns stepping down and back): an incomplete last row is composed instead of left
 *   ragged — one piece out hangs in the middle like a pendant, two flank the middle (`c3`).
 *
 * Offsets come from the item's slot in the list (set in JS), not :nth-child, so a filtered list re-flows
 * with layout animation instead of jumping.
 */
export type WallSlot = {
  alt: 0 | 1;
  c2: "0" | "1" | "m";
  c3: 0 | 1 | 2;
};

export function wallSlots(n: number): WallSlot[] {
  const rem3 = n % 3;
  const rem2 = n % 2;
  return Array.from({ length: n }, (_, i) => {
    let c3 = (i % 3) as 0 | 1 | 2;
    if (rem3 === 1 && i === n - 1) c3 = 1;
    else if (rem3 === 2 && n > 2 && i === n - 1) c3 = 2;
    const c2: WallSlot["c2"] = rem2 === 1 && i === n - 1 ? "m" : i % 2 === 1 ? "1" : "0";
    return { alt: (i % 2) as 0 | 1, c2, c3 };
  });
}

/**
 * How low the last row hangs, so the wall reserves exactly that much room below it (no awkward gap):
 * `tail2` for two columns ("1" when its last row holds a lowered card), `tail3` for three ("1" middle
 * column, "2" the slightly lowered third, "0" none).
 */
export function wallTail(slots: WallSlot[]): { tail2: "0" | "1"; tail3: "0" | "1" | "2" } {
  const n = slots.length;
  // A single piece stands centred at the top of the wall, not lowered (wallGridAttrs: data-solo).
  if (n <= 1) return { tail2: "0", tail3: "0" };
  const last3 = slots.slice(n - (n % 3 || 3));
  const tail3 = last3.some((s) => s.c3 === 1) ? "1" : last3.some((s) => s.c3 === 2) ? "2" : "0";
  const last2 = slots.slice(n - (n % 2 || 2));
  const tail2 = last2.some((s) => s.c2 !== "0") ? "1" : "0";
  return { tail2, tail3 };
}

/** The data attributes for the grid itself. */
export function wallGridAttrs(slots: WallSlot[]) {
  const { tail2, tail3 } = wallTail(slots);
  return { "data-tail2": tail2, "data-tail3": tail3, "data-solo": slots.length === 1 ? "" : undefined } as const;
}

/** The data attributes for one wall item. */
export function wallAttrs(slot: WallSlot) {
  return { "data-alt": slot.alt, "data-c2": slot.c2, "data-c3": slot.c3 } as const;
}

/**
 * A collection page composes its wall from full rows of three: what does not fill a row leads it at the
 * top instead of trailing as a lone piece at the foot. One piece over → a feature (the arch with its label
 * and description beside it); two → a pair of large arches. So 1 piece is a feature, 2 a pair, 4 a
 * feature and a row of three, 5 a pair and a row of three. (The catalogue browser keeps the plain wall:
 * its results re-flow as the visitor filters.)
 */
export function wallLead(n: number): 0 | 1 | 2 {
  return (n % 3) as 0 | 1 | 2;
}
