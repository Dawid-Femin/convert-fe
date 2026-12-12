import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

type Params = { params: Promise<{ locale: string }> };

/**
 * generateMetadata for a page whose namespace has cardTitle/cardDescription.
 * The locale layout's title template appends the app name.
 */
export function pageMetadata(namespace: string) {
  return async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace });
    return { title: t("cardTitle"), description: t("cardDescription") };
  };
}
