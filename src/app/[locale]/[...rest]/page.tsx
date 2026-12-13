import { notFound } from "next/navigation";

// Catches every unknown path under a valid locale (e.g. /pl/does-not-exist)
// so it renders the translated [locale]/not-found.tsx inside the locale
// layout, instead of Next's default untranslated 404 page.
export default function CatchAllPage() {
  notFound();
}
