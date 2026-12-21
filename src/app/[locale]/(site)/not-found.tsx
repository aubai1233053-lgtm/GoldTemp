import { NotFoundText } from "@/components/site/not-found-text";
import { PageHydrated } from "@/components/site/page-hydrated";

export default function NotFound() {
  return (
    <section className="nf relative isolate flex min-h-[100svh] items-center justify-center overflow-clip pt-32 pb-24">
      <div aria-hidden="true" className="nf-aura" />
      <div className="shell relative">
        <NotFoundText />
      </div>
      <PageHydrated />
    </section>
  );
}
