import { use } from "react";
import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { Link } from "@/i18n/navigation";
import { ImageIcon, FileDown, Video, Music } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export default function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  // Needed in every server page using next-intl for static rendering
  setRequestLocale(use(params).locale);
  const t = useTranslations('HomePage');

  const tools = [
    {
      href: "/image",
      icon: ImageIcon,
      title: t('imageConverter.title'),
      description: t('imageConverter.description'),
    },
    {
      href: "/compress",
      icon: FileDown,
      title: t('imageCompressor.title'),
      description: t('imageCompressor.description'),
    },
    {
      href: "/video",
      icon: Video,
      title: t('videoConverter.title'),
      description: t('videoConverter.description'),
    },
    {
      href: "/audio",
      icon: Music,
      title: t('audioConverter.title'),
      description: t('audioConverter.description'),
    },
  ];

  return (
    <main className="flex-1 flex flex-col items-center p-4 gap-8 max-w-4xl mx-auto w-full">
      <section className="w-full rounded-lg border bg-gradient-to-br from-muted/50 to-muted px-6 py-12 text-center">
        <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
        <p className="mt-3 text-muted-foreground">
          {t('subtitle')}
        </p>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
        {tools.map(({ href, icon: Icon, title, description }) => (
          <Link key={href} href={href} className="group">
            <Card className="h-full transition-colors group-hover:border-primary/50">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Icon className="h-6 w-6 text-muted-foreground group-hover:text-primary transition-colors" />
                  <div>
                    <CardTitle className="text-base">{title}</CardTitle>
                    <CardDescription className="mt-1">{description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </main>
  );
}
