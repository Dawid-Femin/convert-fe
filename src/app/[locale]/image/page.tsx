"use client";

import { useCallback, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslations } from 'next-intl';
import { toast } from "sonner";
import JSZip from "jszip";
import { Upload, Download, Loader2, X, Trash2 } from "lucide-react";
import { getFormats, convertImage, getImageMetadata } from "@/lib/api";
import { getImageWarnings, getImageInfos, ConversionWarnings } from "@/components/conversion-warnings";
import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";

type Status = "ready" | "converting" | "done" | "error";

interface FileEntry {
  id: string;
  file: File;
  preview: string;
  sourceFormat: string;
  targetFormat: string;
  quality: number;
  status: Status;
  result?: Blob;
  width?: number;
  height?: number;
  hasAlpha?: boolean;
}

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const QUALITY_FORMATS = ["jpeg", "webp", "avif"];

const MIME_TO_FORMAT: Record<string, string> = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/tiff": "tiff",
  "image/bmp": "bmp",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function baseName(filename: string) {
  return filename.replace(/\.[^.]+$/, "");
}

export default function Home() {
  const t = useTranslations('ImagePage');
  const tCommon = useTranslations('Common');
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [globalFormat, setGlobalFormat] = useState<string>("");
  const [dragOver, setDragOver] = useState(false);

  const { data: formats } = useQuery({
    queryKey: ["formats"],
    queryFn: getFormats,
  });

  const updateFile = useCallback((id: string, patch: Partial<FileEntry>) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }, []);

  const addFiles = useCallback(
    (incoming: FileList | File[]) => {
      const entries: FileEntry[] = [];
      for (const file of Array.from(incoming)) {
        if (file.size > MAX_FILE_SIZE) {
          toast.error(t('exceedsLimit', { filename: file.name }));
          continue;
        }
        const sourceFormat = MIME_TO_FORMAT[file.type] ?? "";
        entries.push({
          id: crypto.randomUUID(),
          file,
          preview: URL.createObjectURL(file),
          sourceFormat,
          targetFormat: globalFormat === sourceFormat ? "" : globalFormat,
          quality: 80,
          status: "ready",
        });
      }
      setFiles((prev) => [...prev, ...entries]);

      for (const entry of entries) {
        getImageMetadata(entry.file)
          .then((meta) =>
            updateFile(entry.id, {
              width: meta.width,
              height: meta.height,
              hasAlpha: meta.hasAlpha,
            }),
          )
          .catch(() => {});
      }
    },
    [globalFormat, updateFile, t],
  );

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => {
      const entry = prev.find((f) => f.id === id);
      if (entry) URL.revokeObjectURL(entry.preview);
      return prev.filter((f) => f.id !== id);
    });
  }, []);

  const clearAll = useCallback(() => {
    files.forEach((f) => URL.revokeObjectURL(f.preview));
    setFiles([]);
    setGlobalFormat("");
  }, [files]);

  const convertAllMutation = useMutation({
    mutationFn: async () => {
      const toConvert = files.filter(
        (f) => f.status !== "done" && f.targetFormat,
      );
      if (!toConvert.length) {
        toast.error(t('noFilesReady'));
        return;
      }

      for (const entry of toConvert) {
        updateFile(entry.id, { status: "converting" });
      }

      await Promise.allSettled(
        toConvert.map(async (entry) => {
          try {
            const quality = QUALITY_FORMATS.includes(entry.targetFormat)
              ? entry.quality
              : undefined;
            const blob = await convertImage(entry.file, entry.targetFormat, quality);
            updateFile(entry.id, { status: "done", result: blob });
          } catch {
            updateFile(entry.id, { status: "error" });
          }
        }),
      );
    },
    onSuccess: () => toast.success(t('conversionComplete')),
  });

  const downloadFile = (entry: FileEntry) => {
    if (!entry.result) return;
    const url = URL.createObjectURL(entry.result);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${baseName(entry.file.name)}.${entry.targetFormat}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadAll = async () => {
    const done = files.filter((f) => f.status === "done" && f.result);
    if (!done.length) return;

    const zip = new JSZip();
    done.forEach((entry) => {
      zip.file(`${baseName(entry.file.name)}.${entry.targetFormat}`, entry.result!);
    });
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "converted-images.zip";
    a.click();
    URL.revokeObjectURL(url);
  };

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
    },
    [addFiles],
  );

  const readyCount = files.filter((f) => f.targetFormat && f.status !== "done").length;
  const doneCount = files.filter((f) => f.status === "done").length;
  const isConverting = convertAllMutation.isPending;

  return (
    <main className="flex-1 flex flex-col items-center p-4 gap-6 max-w-4xl mx-auto w-full">
      <section className="w-full rounded-lg border bg-gradient-to-br from-muted/50 to-muted px-6 py-8 text-center">
        <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t('subtitle')}
        </p>
      </section>

      <Card className="w-full">
        <CardHeader>
          <CardTitle>{t('cardTitle')}</CardTitle>
          <CardDescription>
            {t('cardDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Drop zone */}
          <div
            role="button"
            tabIndex={0}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => document.getElementById("file-input")?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ")
                document.getElementById("file-input")?.click();
            }}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              dragOver
                ? "border-primary bg-primary/5"
                : "border-muted-foreground/25 hover:border-primary/50"
            }`}
          >
            <div className="flex flex-col items-center gap-2 text-muted-foreground">
              <Upload className="h-8 w-8" />
              <p>{t('dropZone')}</p>
              <p className="text-xs">{t('formats')}</p>
            </div>
            <input
              id="file-input"
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>

          {/* File list */}
          {files.length > 0 && (
            <>
              {/* Toolbar */}
              <div className="flex items-center gap-3 flex-wrap">
                <Select
                  value={globalFormat || null}
                  onValueChange={(v) => {
                    const fmt = v ?? "";
                    setGlobalFormat(fmt);
                    if (fmt) {
                      setFiles((prev) =>
                        prev.map((f) =>
                          f.status === "ready" && f.sourceFormat !== fmt
                            ? { ...f, targetFormat: fmt }
                            : f.status === "ready" && f.sourceFormat === fmt
                              ? { ...f, targetFormat: "" }
                              : f,
                        ),
                      );
                    }
                  }}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder={t('convertAllTo')} />
                  </SelectTrigger>
                  <SelectContent>
                    {formats?.output.map((f) => (
                      <SelectItem key={f} value={f}>
                        {f.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Button
                  onClick={() => convertAllMutation.mutate()}
                  disabled={isConverting || readyCount === 0}
                >
                  {isConverting && (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  )}
                  {isConverting ? t('converting') : t('convertCount', { count: readyCount })}
                </Button>

                <div className="flex-1" />

                {doneCount > 0 && (
                  <Button variant="outline" onClick={downloadAll}>
                    <Download className="h-4 w-4 mr-2" />
                    {t('downloadAll', { count: doneCount })}
                  </Button>
                )}

                <Button variant="ghost" onClick={clearAll} disabled={isConverting}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  {t('clear')}
                </Button>
              </div>

              {/* List */}
              <div className="space-y-2">
                {files.map((entry) => {
                  const showQuality =
                    QUALITY_FORMATS.includes(entry.targetFormat) &&
                    entry.status !== "done";

                  return (
                    <div
                      key={entry.id}
                      className="rounded-lg border p-3 space-y-2"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={entry.preview}
                          alt={entry.file.name}
                          className="h-10 w-10 rounded object-cover shrink-0"
                        />

                        <div className="min-w-0 flex-1">
                          <span className="text-sm truncate block">
                            {entry.file.name}
                          </span>
                          {entry.width && entry.height && (
                            <span className="text-xs text-muted-foreground">
                              {entry.width}×{entry.height}
                              {entry.hasAlpha && " · Alpha"}
                            </span>
                          )}
                        </div>

                        <Select
                          value={entry.targetFormat || null}
                          onValueChange={(v) =>
                            updateFile(entry.id, {
                              targetFormat: v ?? "",
                            })
                          }
                          disabled={
                            entry.status === "converting" ||
                            entry.status === "done"
                          }
                        >
                          <SelectTrigger className="w-28 shrink-0">
                            <SelectValue placeholder={t('format')} />
                          </SelectTrigger>
                          <SelectContent>
                            {formats?.output
                              .filter((f) => f !== entry.sourceFormat)
                              .map((f) => (
                                <SelectItem key={f} value={f}>
                                  {f.toUpperCase()}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>

                        <span className="text-xs text-muted-foreground text-right shrink-0 whitespace-nowrap">
                          {formatSize(entry.file.size)}
                          {entry.status === "done" && entry.result && (
                            <>
                              {" → "}
                              {formatSize(entry.result.size)}
                              {" "}
                              <span
                                className={
                                  entry.result.size < entry.file.size
                                    ? "text-green-600"
                                    : "text-red-600"
                                }
                              >
                                ({entry.result.size < entry.file.size ? "-" : "+"}
                                {Math.abs(
                                  Math.round(
                                    ((entry.result.size - entry.file.size) /
                                      entry.file.size) *
                                      100,
                                  ),
                                )}
                                %)
                              </span>
                            </>
                          )}
                        </span>

                        <span className="w-20 text-xs text-center shrink-0">
                          {entry.status === "ready" && (
                            <span className="text-muted-foreground">{tCommon('ready')}</span>
                          )}
                          {entry.status === "converting" && (
                            <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                          )}
                          {entry.status === "done" && (
                            <span className="text-green-600">{tCommon('done')}</span>
                          )}
                          {entry.status === "error" && (
                            <span className="text-red-600">{tCommon('error')}</span>
                          )}
                        </span>

                        {entry.status === "done" ? (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => downloadFile(entry)}
                            aria-label={t('download')}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        ) : (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => removeFile(entry.id)}
                            disabled={entry.status === "converting"}
                            aria-label={t('remove')}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>

                      {showQuality && (
                        <div className="flex items-center gap-3 pl-13">
                          <span className="text-xs text-muted-foreground w-20 shrink-0">
                            {t('quality', { quality: entry.quality })}
                          </span>
                          <Slider
                            min={1}
                            max={100}
                            step={1}
                            value={[entry.quality]}
                            onValueChange={(v) =>
                              updateFile(entry.id, {
                                quality: Array.isArray(v) ? v[0] : v,
                              })
                            }
                            className="flex-1"
                          />
                        </div>
                      )}

                      <ConversionWarnings
                        warnings={getImageWarnings(entry.sourceFormat, entry.targetFormat)}
                        infos={getImageInfos(entry.sourceFormat, entry.targetFormat)}
                      />
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
