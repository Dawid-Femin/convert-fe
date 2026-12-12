import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

// Locale-aware replacements for next/link and next/navigation:
// hrefs and pathnames are written without the locale prefix ("/video"),
// the current locale is added/stripped automatically.
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
