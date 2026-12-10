import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type ScrollImageProps = {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  imgClassName?: string;
  travel?: number;
  startScale?: number;
  quality?: number;
  preload?: boolean;
  children?: ReactNode;
};

/** Framed photograph — visible immediately (no scroll unveil). */
export function ScrollImage({
  src,
  alt,
  sizes,
  className,
  imgClassName,
  quality = 80,
  preload = false,
  children,
}: ScrollImageProps) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        quality={quality}
        preload={preload || undefined}
        className={cn("object-cover", imgClassName)}
      />
      {children}
    </div>
  );
}

export function ScrollRevealImage({
  src,
  alt,
  sizes,
  className,
  quality = 80,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  quality?: number;
}) {
  return <ScrollImage src={src} alt={alt} sizes={sizes} quality={quality} className={className} />;
}
