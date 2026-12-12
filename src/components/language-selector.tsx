"use client";

import { useTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Globe } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { localeNames, type Locale } from '@/i18n/config';
import { routing } from '@/i18n/routing';
import { usePathname, useRouter } from '@/i18n/navigation';

export function LanguageSelector() {
  const t = useTranslations('Navigation');
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const currentLocale = useLocale();

  const handleLanguageChange = (newLocale: string | null) => {
    if (isPending || !newLocale) return;

    startTransition(() => {
      // pathname has no locale prefix; the router adds the new one
      router.push(pathname, { locale: newLocale as Locale });
    });
  };

  return (
    <Select
      value={currentLocale}
      // value -> label, so the trigger shows "Polski" rather than "pl"
      items={localeNames}
      onValueChange={handleLanguageChange}
      disabled={isPending}
    >
      <SelectTrigger 
        className="w-[130px] h-9" 
        aria-label={t('changeLanguage')}
      >
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4" />
          <SelectValue />
        </div>
      </SelectTrigger>
      <SelectContent>
        {routing.locales.map((locale) => (
          <SelectItem key={locale} value={locale}>
            {localeNames[locale]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
