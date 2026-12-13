import { defineRouting } from "next-intl/routing";
import { locales, defaultLocale } from "./config";

// Single source of truth for locale routing, shared by the proxy,
// request config and navigation helpers.
export const routing = defineRouting({
  locales,
  defaultLocale,
  // Every URL carries its locale, e.g. /en/video, /pl/video
  localePrefix: "always",
});
