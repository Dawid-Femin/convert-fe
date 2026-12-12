"use client";

import { useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// 3.1 — Interface
interface MobileNavProps {
  open: boolean;
  onClose: () => void;
  links: Array<{ href: string; label: string }>;
}

export function MobileNav({ open, onClose, links }: MobileNavProps) {
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  // 3.8 — Focus first Nav_Link when opened
  useEffect(() => {
    if (open && linkRefs.current[0]) {
      linkRefs.current[0].focus();
    }
  }, [open]);

  // 3.7 — Close on Escape key
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  // 3.8 — Focus trap: cycle Tab within panel
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key !== "Tab") return;

      const focusableLinks = linkRefs.current.filter(
        (ref): ref is HTMLAnchorElement => ref !== null
      );
      if (focusableLinks.length === 0) return;

      const firstEl = focusableLinks[0];
      const lastEl = focusableLinks[focusableLinks.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        }
      } else {
        if (document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    },
    []
  );

  return (
    // 3.2 — Full-screen overlay with role="dialog", aria-modal="true", fixed, z-[60] (above Navbar z-50)
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      className={cn(
        // 3.2 — Fixed positioning, full viewport, z-index above Navbar
        "fixed inset-0 z-[60] flex flex-col",
        // 3.3 — CSS transition on translateX (300ms)
        "transition-transform duration-300 ease-in-out",
        // 3.9 — shadcn/ui color tokens for dark mode compatibility
        "bg-background text-foreground",
        // 3.3 — Slide-in/out animation
        open ? "translate-x-0 pointer-events-auto" : "translate-x-full pointer-events-none"
      )}
      onKeyDown={handleKeyDown}
    >
      {/* 3.4 — Vertical list of Nav_Links with min 44px touch target */}
      <nav className="flex flex-col gap-2 px-6 pt-20">
        {links.map(({ href, label }, index) => (
          <Link
            key={href}
            href={href}
            ref={(el) => {
              linkRefs.current[index] = el;
            }}
            // 3.6 — Close menu on Nav_Link click
            onClick={onClose}
            className={cn(
              // 3.4 — Min 44px touch target height
              "min-h-[44px] flex items-center px-4 rounded-md text-lg font-medium transition-colors",
              // 3.5 & 3.9 — Active link highlighted with accent, others with muted
              pathname === href
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
            )}
            tabIndex={open ? 0 : -1}
          >
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
