import { use } from "react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CircleHelp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// Format lists and limits mirror the backend (convert-be enums and MAX_*_SIZE)
const TOOLS = [
  {
    key: "image",
    input: "JPEG, PNG, WebP, GIF, TIFF, BMP, AVIF, SVG",
    output: "JPEG, PNG, WebP, AVIF, TIFF",
    maxSize: "20 MB",
  },
  {
    key: "compress",
    input: "JPEG, PNG, WebP, AVIF, TIFF",
    output: null, // same format as the input
    maxSize: "20 MB",
  },
  {
    key: "video",
    input: "MP4, AVI, MOV, MKV, WebM, FLV, WMV, 3GP, M4V, TS, OGG, VOB",
    output: "MP4, WebM, AVI, MOV, MKV, FLV, TS, GIF · MP3, WAV, FLAC, AAC, OGG",
    maxSize: "500 MB",
  },
  {
    key: "audio",
    input: "MP3, WAV, FLAC, AAC, OGG, WMA, M4A, OPUS, AIFF",
    output: "MP3, WAV, FLAC, AAC, OGG, M4A, OPUS",
    maxSize: "100 MB",
  },
] as const;

const OPTIONS = ["quality", "videoQuality", "resolution", "trim", "bitrate", "palette"] as const;
const STEPS = ["add", "choose", "convert", "download"] as const;
const PRIVACY = ["images", "uploads", "results", "jobs"] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "HelpPage" });
  return { title: t("title"), description: t("subtitle") };
}

export default function HelpPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale(use(params).locale);
  const t = useTranslations("HelpPage");

  return (
    <main className="flex-1 flex flex-col p-4 gap-6 max-w-4xl mx-auto w-full">
      <section className="w-full rounded-lg border bg-gradient-to-br from-muted/50 to-muted px-6 py-8 text-center">
        <CircleHelp className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("subtitle")}</p>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>{t("formats.heading")}</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Small screens: one block per tool, a 4-column table is too cramped */}
          <dl className="space-y-4 text-sm sm:hidden">
            {TOOLS.map((tool) => (
              <div key={tool.key} className="border-b last:border-0 pb-3 last:pb-0">
                <dt className="font-medium">
                  {t(`formats.tools.${tool.key}`)}{" "}
                  <span className="font-normal text-muted-foreground">· {tool.maxSize}</span>
                </dt>
                <dd className="mt-1">
                  <span className="text-muted-foreground">{t("formats.input")}:</span> {tool.input}
                </dd>
                <dd>
                  <span className="text-muted-foreground">{t("formats.output")}:</span>{" "}
                  {tool.output ?? t("formats.sameAsInput")}
                </dd>
              </div>
            ))}
          </dl>
          <table className="w-full text-sm hidden sm:table">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="py-2 pr-4 font-medium">{t("formats.tool")}</th>
                <th className="py-2 pr-4 font-medium">{t("formats.input")}</th>
                <th className="py-2 pr-4 font-medium">{t("formats.output")}</th>
                <th className="py-2 font-medium whitespace-nowrap">{t("formats.maxSize")}</th>
              </tr>
            </thead>
            <tbody>
              {TOOLS.map((tool) => (
                <tr key={tool.key} className="border-b last:border-0 align-top">
                  <td className="py-2 pr-4 font-medium whitespace-nowrap">
                    {t(`formats.tools.${tool.key}`)}
                  </td>
                  <td className="py-2 pr-4">{tool.input}</td>
                  <td className="py-2 pr-4">{tool.output ?? t("formats.sameAsInput")}</td>
                  <td className="py-2 whitespace-nowrap">{tool.maxSize}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-muted-foreground">{t("formats.audioFromVideo")}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("options.heading")}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="space-y-3 text-sm">
            {OPTIONS.map((option) => (
              <div key={option}>
                <dt className="font-medium">{t(`options.${option}.name`)}</dt>
                <dd className="text-muted-foreground">{t(`options.${option}.text`)}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("howItWorks.heading")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal pl-5 space-y-2 text-sm">
            {STEPS.map((step) => (
              <li key={step}>{t(`howItWorks.${step}`)}</li>
            ))}
          </ol>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("privacy.heading")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc pl-5 space-y-2 text-sm">
            {PRIVACY.map((item) => (
              <li key={item}>{t(`privacy.${item}`)}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
