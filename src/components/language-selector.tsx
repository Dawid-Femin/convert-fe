"use client";

import { usePathname, useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { Globe } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { locales, localeNames, type Locale } from '@/i18n/config';

export function LanguageSelector() {
  const t = useTranslations('Navigation');
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Extract current locale from pathname
  const currentLocale = pathname.split('/')[1] as Locale;

  const handleLanguageChange = (newLocale: string | null) => {
    if (isPending || !newLocale) return;

    startTransition(() => {
      // Replace locale in pathname
      const segments = pathname.split('/');
      segments[1] = newLocale;
      const newPathname = segments.join('/');
      
      router.push(newPathname);
      router.refresh();
    });
  };

  return (
    <Select
      value={currentLocale}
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
        {locales.map((locale) => (
          <SelectItem key={locale} value={locale}>
            {localeNames[locale]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
