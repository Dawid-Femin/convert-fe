"use client";

import { ImageIcon } from "lucide-react";
import { useTranslations } from "next-intl";

export function Footer() {
  const t = useTranslations("Footer");
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t mt-auto py-6 text-center text-sm text-muted-foreground">
      <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <ImageIcon className="h-4 w-4" />
          <span>{t("copyright", { year: currentYear })}</span>
        </div>
        <div className="flex gap-4">
          <a href="#" className="hover:text-foreground transition-colors">
            {t("terms")}
          </a>
          <a href="#" className="hover:text-foreground transition-colors">
            {t("privacy")}
          </a>
          <a href="#" className="hover:text-foreground transition-colors">
            {t("contact")}
          </a>
        </div>
      </div>
    </footer>
  );
}
