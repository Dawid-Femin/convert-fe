"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from 'next-intl';
import { ImageIcon, Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSelector } from "@/components/language-selector";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MobileNav } from "@/components/mobile-nav";
import { useLockBodyScroll } from "@/hooks/use-lock-body-scroll";
import { useMediaQuery } from "@/hooks/use-media-query";

export function Navbar() {
  const t = useTranslations('Navigation');
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Extract locale from pathname
  const locale = pathname.split('/')[1] || 'en';

  const links = [
    { href: `/${locale}/image`, label: t('image') },
    { href: `/${locale}/video`, label: t('video') },
    { href: `/${locale}/audio`, label: t('audio') },
    { href: `/${locale}/compress`, label: t('compress') },
    { href: `/${locale}/docs`, label: t('docs') },
  ];

  const isDesktop = useMediaQuery("(min-width: 640px)");

  // Close the overlay when the viewport grows past the sm breakpoint.
  // Adjusting state during render (instead of in an effect) avoids an
  // extra render pass: https://react.dev/learn/you-might-not-need-an-effect
  if (isDesktop && open) {
    setOpen(false);
  }

  useLockBodyScroll(open);

  return (
    <>
      <nav className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-5xl mx-auto flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-6">
            <Link href={`/${locale}`} className="flex items-center gap-2 font-semibold">
              <ImageIcon className="h-5 w-5" />
              <span>Converter</span>
            </Link>
            <div className="hidden sm:flex items-center gap-1">
              {links.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "px-3 py-1.5 text-sm rounded-md transition-colors",
                    pathname === href
                      ? "bg-accent text-accent-foreground font-medium"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                  )}
                >
                  {label}
                </Link>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1">
            <LanguageSelector />
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              className="sm:hidden"
              onClick={() => setOpen(!open)}
              aria-label={t('toggleMenu')}
              aria-expanded={open}
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </nav>

      <MobileNav open={open} onClose={() => setOpen(false)} links={links} />
    </>
  );
}
