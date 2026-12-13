"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from 'next-intl';
import { toast } from "sonner";
import { Download, Loader2, Trash2, Music } from "lucide-react";
import {
  getAudioFormats,
  submitAudioConversion,
  getAudioJobStatus,
  downloadAudioJob,
} from "@/lib/api";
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

type Status = "ready" | "uploading" | "pending" | "active" | "completed" | "failed";

const FILE_ROW_STATE: Record<Status, FileRowState> = {
  ready: "ready",
  uploading: "uploading",
  pending: "working",
  active: "working",
  completed: "done",
  failed: "error",
};

interface FileEntry {
  id: string;
  file: File;
  sourceFormat: string;
  targetFormat: string;
  bitrate: number;
  status: Status;
  jobId?: string;
  progress: number;
  result?: Blob;
  error?: string;
}

const MAX_FILE_SIZE = 100 * 1024 * 1024;
const BITRATE_FORMATS = ["mp3", "aac", "ogg", "opus"];
const POLL_INTERVAL = 1500;

const AUDIO_MIME_TO_FORMAT: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/flac": "flac",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
  "audio/x-ms-wma": "wma",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/opus": "opus",
  "audio/aiff": "aiff",
  "audio/x-aiff": "aiff",
};

export default function AudioPage() {
  const t = useTranslations('AudioPage');
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [globalFormat, setGlobalFormat] = useState("");
  const pollRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  // Guards against duplicate work when a poll tick or a download outlives the
  // 1.5 s interval: without them every tick re-downloaded a completed job,
  // e.g. 48 downloads of one file on a 400 KB/s connection.
  const pollInFlightRef = useRef(false);
  const downloadingRef = useRef(new Set<string>());

  const { data: formats } = useQuery({
    queryKey: ["audioFormats"],
    queryFn: getAudioFormats,
  });

  const updateFile = useCallback((id: string, patch: Partial<FileEntry>) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }, []);

  useEffect(() => {
    const activeJobs = files.filter(
      (f) => f.jobId && (f.status === "pending" || f.status === "active"),
    );

    if (!activeJobs.length) {
      if (pollRef.current) clearInterval(pollRef.current);
      return;
    }

    pollRef.current = setInterval(async () => {
      // Skip this tick while the previous one is still waiting for responses
      if (pollInFlightRef.current) return;
      pollInFlightRef.current = true;
      try {
        for (const entry of activeJobs) {
          const jobId = entry.jobId;
          if (!jobId) continue;
          try {
            const status = await getAudioJobStatus(jobId);
            if (status.status === "completed") {
              // Download in the background so other jobs keep updating; a job
              // already being downloaded is not requested again
              if (downloadingRef.current.has(jobId)) continue;
              downloadingRef.current.add(jobId);
              downloadAudioJob(jobId)
                .then((blob) =>
                  updateFile(entry.id, { status: "completed", progress: 100, result: blob }),
                )
                .catch(() => {
                  // keep polling; the next tick retries the download
                })
                .finally(() => downloadingRef.current.delete(jobId));
            } else if (status.status === "failed") {
              updateFile(entry.id, { status: "failed", error: status.error });
            } else {
              updateFile(entry.id, {
                status: status.status === "active" ? "active" : "pending",
                progress: status.progress,
              });
            }
          } catch {
            // keep polling
          }
        }
      } finally {
        pollInFlightRef.current = false;
      }
    }, POLL_INTERVAL);

    return () => clearInterval(pollRef.current);
  }, [files, updateFile]);

  const addFiles = useCallback(
    (incoming: FileList | File[]) => {
      const entries: FileEntry[] = [];
      for (const file of Array.from(incoming)) {
        if (file.size > MAX_FILE_SIZE) {
          toast.error(t('exceedsLimit', { filename: file.name }));
          continue;
        }
        const sourceFormat = AUDIO_MIME_TO_FORMAT[file.type] ?? "";
        if (!sourceFormat) {
          toast.error(t('unsupportedFormat', { filename: file.name }));
          continue;
        }
        entries.push({
          id: crypto.randomUUID(),
          file,
          sourceFormat,
          targetFormat: globalFormat === sourceFormat ? "" : globalFormat,
          bitrate: 192,
          status: "ready",
          progress: 0,
        });
      }
      setFiles((prev) => [...prev, ...entries]);
    },
    [globalFormat, t],
  );

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setFiles([]);
    setGlobalFormat("");
  }, []);

  const convertAll = useCallback(async () => {
    const toConvert = files.filter((f) => f.status === "ready" && f.targetFormat);
    if (!toConvert.length) {
      toast.error(t('noFilesReady'));
      return;
    }

    for (const entry of toConvert) {
      updateFile(entry.id, { status: "uploading" });
      try {
        const bitrate = BITRATE_FORMATS.includes(entry.targetFormat)
          ? entry.bitrate
          : undefined;
        const { jobId } = await submitAudioConversion(
          entry.file,
          entry.targetFormat,
          bitrate,
        );
        updateFile(entry.id, { status: "pending", jobId });
      } catch {
        updateFile(entry.id, { status: "failed", error: t('uploadFailed') });
      }
    }
  }, [files, updateFile, t]);

  const downloadFile = (entry: FileEntry) => {
    if (!entry.result) return;
    downloadBlob(entry.result, `${baseName(entry.file.name)}.${entry.targetFormat}`);
  };

  const downloadAll = async () => {
    const done = files.filter((f) => f.status === "completed" && f.result);
    if (!done.length) return;
    await downloadZip(
      done.map((entry) => ({ name: `${baseName(entry.file.name)}.${entry.targetFormat}`, blob: entry.result! })),
      "converted-audio.zip",
    );
  };

  const readyCount = files.filter((f) => f.targetFormat && f.status === "ready").length;
  const doneCount = files.filter((f) => f.status === "completed").length;
  const isProcessing = files.some(
    (f) => f.status === "uploading" || f.status === "pending" || f.status === "active",
  );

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
          <DropZone
            accept="audio/*"
            onFiles={addFiles}
            title={t('dropZone')}
            hint={t('formats')}
          />

          {files.length > 0 && (
            <>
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
                  onClick={convertAll}
                  disabled={isProcessing || readyCount === 0}
                >
                  {isProcessing && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  {isProcessing ? t('processing') : t('convertCount', { count: readyCount })}
                </Button>

                <div className="flex-1" />

                {doneCount > 0 && (
                  <Button variant="outline" onClick={downloadAll}>
                    <Download className="h-4 w-4 mr-2" />
                    {t('downloadAll', { count: doneCount })}
                  </Button>
                )}

                <Button variant="ghost" onClick={clearAll} disabled={isProcessing}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  {t('clear')}
                </Button>
              </div>

              <div className="space-y-2">
                {files.map((entry) => {
                  const showBitrate =
                    BITRATE_FORMATS.includes(entry.targetFormat) &&
                    entry.status === "ready";

                  return (
                    <div key={entry.id} className="rounded-lg border p-3 space-y-2">
                      <div className="flex items-center gap-3">
                        <Music className="h-10 w-10 text-muted-foreground shrink-0" />

                        <div className="min-w-0 flex-1">
                          <span className="text-sm truncate block">
                            {entry.file.name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {entry.sourceFormat.toUpperCase()}
                          </span>
                        </div>

                        <Select
                          value={entry.targetFormat || null}
                          onValueChange={(v) =>
                            updateFile(entry.id, { targetFormat: v ?? "" })
                          }
                          disabled={entry.status !== "ready"}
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
                          result={entry.status === "completed" ? entry.result?.size : undefined}
                        />

                        <FileStatus
                          state={FILE_ROW_STATE[entry.status]}
                          progress={entry.progress}
                          error={entry.error}
                          className="w-24"
                        />

                        <FileActions
                          done={entry.status === "completed"}
                          onDownload={() => downloadFile(entry)}
                          onRemove={() => removeFile(entry.id)}
                          removeDisabled={entry.status !== "ready"}
                        />
                      </div>

                      {(entry.status === "pending" || entry.status === "active") && (
                        <div className="w-full bg-muted rounded-full h-1.5">
                          <div
                            className="bg-primary h-1.5 rounded-full transition-all"
                            style={{ width: `${entry.progress}%` }}
                          />
                        </div>
                      )}

                      {showBitrate && (
                        <div className="flex items-center gap-3 pl-13">
                          <span className="text-xs text-muted-foreground w-24 shrink-0">
                            {t('bitrate', { bitrate: entry.bitrate })}
                          </span>
                          <Slider
                            min={32}
                            max={320}
                            step={32}
                            value={[entry.bitrate]}
                            onValueChange={(v) =>
                              updateFile(entry.id, { bitrate: Array.isArray(v) ? v[0] : v })
                            }
                            className="flex-1"
                          />
                        </div>
                      )}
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
