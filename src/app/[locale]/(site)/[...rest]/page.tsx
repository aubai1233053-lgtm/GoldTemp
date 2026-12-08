import { notFound } from "next/navigation";

/** Unknown URLs inside a locale render the localized 404 page (with site navigation). */
export default function CatchAll() {
  notFound();
}
