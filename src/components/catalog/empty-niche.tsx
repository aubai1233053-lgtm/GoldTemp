import { BrandMark } from "@/components/brand/logo";
import { ArchFrame } from "@/components/motion/arch";
import { cn } from "@/lib/utils";

/**
 * An empty niche: the arch draws its gold line around the house's monogram — the vitrine is waiting
 * for its pieces. Used by the empty catalogue / search result and an empty collection.
 */
export function EmptyNiche({ className, reveal = "load" }: { className?: string; reveal?: "load" | "view" | "none" }) {
  return (
    <ArchFrame
      className={cn("catalog-niche aspect-[3/4] w-24 sm:w-28", className)}
      reveal={reveal}
      gap={6}
      outlineClassName="text-gold"
    >
      <span className="absolute inset-x-0 bottom-[16%] mx-auto block size-12 opacity-80 sm:size-14">
        <BrandMark />
      </span>
    </ArchFrame>
  );
}
