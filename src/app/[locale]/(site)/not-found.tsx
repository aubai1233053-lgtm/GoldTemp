import { GemMark } from "@/components/brand/logo";
import { NotFoundText } from "@/components/site/not-found-text";

export default function NotFound() {
  return (
    <section className="relative flex min-h-[80svh] items-center justify-center overflow-hidden pt-32 pb-24">
      <GemMark className="pointer-events-none absolute size-[40rem] text-gold/[0.04]" strokeWidth={0.3} />
      <div className="shell relative text-center">
        <p className="font-display text-8xl font-light text-gilded sm:text-9xl">404</p>
        <NotFoundText />
      </div>
    </section>
  );
}
