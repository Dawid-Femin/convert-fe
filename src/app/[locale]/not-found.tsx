"use client";

import { ImageOff } from "lucide-react";
import { useTranslations } from 'next-intl';
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations('NotFound');

  return (
    <main className="flex-1 flex items-center justify-center px-4">
      <div className="text-center space-y-4">
        <ImageOff className="h-16 w-16 mx-auto text-muted-foreground" />
        <h1 className="text-5xl font-bold tracking-tight">{t('title')}</h1>
        <p className="text-muted-foreground text-lg">
          {t('message')}
        </p>
        <Link href="/">
          <Button>{t('goHome')}</Button>
        </Link>
      </div>
    </main>
  );
}
