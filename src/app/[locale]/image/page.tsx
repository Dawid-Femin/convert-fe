"use client";

import { useCallback, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useTranslations } from 'next-intl';
import { toast } from "sonner";
import { Download, Loader2, Trash2 } from "lucide-react";
import { getFormats, convertImage, getImageMetadata } from "@/lib/api";
import { getImageWarnings, getImageInfos, ConversionWarnings } from "@/components/conversion-warnings";
import { baseName, downloadBlob, downloadZip } from "@/lib/files";
import { DropZone } from "@/components/converter/drop-zone";
import { FileActions, FileStatus, SizeChange, type FileRowState } from "@/components/converter/file-row";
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

const FILE_ROW_STATE: Record<Status, FileRowState> = {
  ready: "ready",
  converting: "working",
  done: "done",
  error: "error",
};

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

export default function Home() {
  const t = useTranslations('ImagePage');
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [globalFormat, setGlobalFormat] = useState<string>("");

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
    downloadBlob(entry.result, `${baseName(entry.file.name)}.${entry.targetFormat}`);
  };

  const downloadAll = async () => {
    const done = files.filter((f) => f.status === "done" && f.result);
    if (!done.length) return;
    await downloadZip(
      done.map((entry) => ({ name: `${baseName(entry.file.name)}.${entry.targetFormat}`, blob: entry.result! })),
      "converted-images.zip",
    );
  };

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
          <DropZone
            accept="image/*"
            onFiles={addFiles}
            title={t('dropZone')}
            hint={t('formats')}
          />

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

                        <SizeChange
                          original={entry.file.size}
                          result={entry.status === "done" ? entry.result?.size : undefined}
                        />

                        <FileStatus
                          state={FILE_ROW_STATE[entry.status]}
                          className="w-20"
                        />

                        <FileActions
                          done={entry.status === "done"}
                          onDownload={() => downloadFile(entry)}
                          onRemove={() => removeFile(entry.id)}
                          removeDisabled={entry.status === "converting"}
                        />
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
