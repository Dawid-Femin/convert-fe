import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

export const config = {
  // All pathnames except API routes, Next.js internals and files with an
  // extension (favicon.ico, images...). Paths without a locale, e.g. /video,
  // are redirected to the preferred locale instead of returning 404.
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
