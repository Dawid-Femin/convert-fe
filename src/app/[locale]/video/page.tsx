"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from 'next-intl';
import { toast } from "sonner";
import JSZip from "jszip";
import { Upload, Download, Loader2, X, Trash2, Video, Scissors } from "lucide-react";
import {
  getVideoFormats,
  submitVideoConversion,
  getVideoJobStatus,
  downloadVideoJob,
} from "@/lib/api";
import { ConversionWarnings, getVideoWarnings } from "@/components/conversion-warnings";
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

interface FileEntry {
  id: string;
  file: File;
  sourceFormat: string;
  targetFormat: string;
  quality: number;
  resolution: string;
  trimStart: number;
  trimEnd: number;
  trimEnabled: boolean;
  duration: number;
  status: Status;
  jobId?: string;
  progress: number;
  result?: Blob;
  error?: string;
  width?: number;
  height?: number;
}

const MAX_FILE_SIZE = 500 * 1024 * 1024;
// CRF scales differ per encoder: libx264 (mp4) is 0-51, libvpx-vp9 (webm) 0-63.
// Defaults give comparable visual quality on both.
const QUALITY_SETTINGS: Record<string, { default: number; max: number }> = {
  mp4: { default: 23, max: 51 },
  webm: { default: 32, max: 63 },
};

/** Patch for switching an entry's target format; resets quality to that format's default. */
function targetFormatPatch(targetFormat: string): { targetFormat: string; quality?: number } {
  const settings = QUALITY_SETTINGS[targetFormat];
  return settings ? { targetFormat, quality: settings.default } : { targetFormat };
}

const AUDIO_EXTRACT_FORMATS = ["mp3", "wav", "flac", "aac", "ogg"];
const POLL_INTERVAL = 1500;

const ORIGINAL_RESOLUTION = "original";

const RESOLUTIONS = [
  { label: "", value: "" }, // label comes from translations (Resolutions.original)
  { label: "1920×1080", value: "1920x1080" },
  { label: "1280×720", value: "1280x720" },
  { label: "854×480", value: "854x480" },
  { label: "640×360", value: "640x360" },
];

const VIDEO_MIME_TO_FORMAT: Record<string, string> = {
  "video/mp4": "mp4",
  "video/x-msvideo": "avi",
  "video/quicktime": "mov",
  "video/x-matroska": "mkv",
  "video/webm": "webm",
  "video/x-flv": "flv",
  "video/x-ms-wmv": "wmv",
  "video/3gpp": "3gp",
  "video/x-m4v": "m4v",
  "video/mp2t": "ts",
  "video/ogg": "ogg",
  "video/x-ms-vob": "vob",
};

function getVideoInfo(file: File): Promise<{ width: number; height: number; duration: number }> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      resolve({
        width: video.videoWidth,
        height: video.videoHeight,
        duration: video.duration,
      });
      URL.revokeObjectURL(video.src);
    };
    video.onerror = () => {
      URL.revokeObjectURL(video.src);
      reject();
    };
    video.src = URL.createObjectURL(file);
  });
}

/**
 * True when the chosen resolution is larger than the source video in either
 * dimension. False for audio targets and when the source size is unknown
 * (the browser could not read the video's metadata).
 */
function isUpscale(entry: FileEntry): boolean {
  if (!entry.resolution || AUDIO_EXTRACT_FORMATS.includes(entry.targetFormat)) return false;
  if (!entry.width || !entry.height) return false;
  const [width, height] = entry.resolution.split("x").map(Number);
  return width > entry.width || height > entry.height;
}

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function baseName(filename: string) {
  return filename.replace(/\.[^.]+$/, "");
}

export default function VideoPage() {
  const t = useTranslations('VideoPage');
  const tCommon = useTranslations('Common');
  const tResolutions = useTranslations('Resolutions');
  // value -> label, also passed to <Select items> so the trigger shows the label
  const resolutionItems = RESOLUTIONS.map((r) => ({
    value: r.value || ORIGINAL_RESOLUTION,
    label: r.value ? r.label : tResolutions('original'),
  }));
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [globalFormat, setGlobalFormat] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  // Guards against duplicate work when a poll tick or a download outlives the
  // 1.5 s interval: without them every tick re-downloaded a completed job,
  // e.g. 48 downloads of one file on a 400 KB/s connection.
  const pollInFlightRef = useRef(false);
  const downloadingRef = useRef(new Set<string>());

  const { data: formats } = useQuery({
    queryKey: ["videoFormats"],
    queryFn: getVideoFormats,
  });

  const updateFile = useCallback((id: string, patch: Partial<FileEntry>) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }, []);

  // Poll active jobs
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
            const status = await getVideoJobStatus(jobId);
            if (status.status === "completed") {
              // Download in the background so other jobs keep updating; a job
              // already being downloaded is not requested again
              if (downloadingRef.current.has(jobId)) continue;
              downloadingRef.current.add(jobId);
              downloadVideoJob(jobId)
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
        const sourceFormat = VIDEO_MIME_TO_FORMAT[file.type] ?? "";
        if (!sourceFormat) {
          toast.error(t('unsupportedFormat', { filename: file.name }));
          continue;
        }
        entries.push({
          id: crypto.randomUUID(),
          file,
          sourceFormat,
          quality: QUALITY_SETTINGS.mp4.default,
          ...targetFormatPatch(globalFormat === sourceFormat ? "" : globalFormat),
          resolution: "",
          trimStart: 0,
          trimEnd: 0,
          trimEnabled: false,
          duration: 0,
          status: "ready",
          progress: 0,
        });
      }
      setFiles((prev) => [...prev, ...entries]);

      for (const entry of entries) {
        getVideoInfo(entry.file)
          .then(({ width, height, duration }) =>
            updateFile(entry.id, { width, height, duration, trimEnd: Math.floor(duration) }),
          )
          .catch(() => {});
      }
    },
    [globalFormat, updateFile, t],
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
        const quality = QUALITY_SETTINGS[entry.targetFormat]
          ? entry.quality
          : undefined;
        const resolution = entry.resolution || undefined;
        const { jobId } = await submitVideoConversion(
          entry.file,
          entry.targetFormat,
          quality,
          resolution,
          entry.trimEnabled && entry.trimStart > 0 ? String(entry.trimStart) : undefined,
          entry.trimEnabled && entry.trimEnd < entry.duration ? String(entry.trimEnd) : undefined,
        );
        updateFile(entry.id, { status: "pending", jobId });
      } catch {
        updateFile(entry.id, { status: "failed", error: t('uploadFailed') });
      }
    }
  }, [files, updateFile, t]);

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
    const done = files.filter((f) => f.status === "completed" && f.result);
    if (!done.length) return;
    const zip = new JSZip();
    done.forEach((entry) =>
      zip.file(`${baseName(entry.file.name)}.${entry.targetFormat}`, entry.result!),
    );
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "converted-videos.zip";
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
            onClick={() => document.getElementById("video-input")?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ")
                document.getElementById("video-input")?.click();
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
              id="video-input"
              type="file"
              accept="video/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) addFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </div>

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
                            ? { ...f, ...targetFormatPatch(fmt) }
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
                    {formats?.output.filter((f) => !AUDIO_EXTRACT_FORMATS.includes(f)).map((f) => (
                      <SelectItem key={f} value={f}>
                        {f.toUpperCase()}
                      </SelectItem>
                    ))}
                    <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">{t('audioOnly')}</div>
                    {formats?.output.filter((f) => AUDIO_EXTRACT_FORMATS.includes(f)).map((f) => (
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

              {/* File list */}
              <div className="space-y-2">
                {files.map((entry) => {
                  const showQuality =
                    entry.targetFormat in QUALITY_SETTINGS &&
                    entry.status === "ready";

                  return (
                    <div key={entry.id} className="rounded-lg border p-3 space-y-2">
                      <div className="flex items-center gap-3">
                        <Video className="h-10 w-10 text-muted-foreground shrink-0" />

                        <div className="min-w-0 flex-1">
                          <span className="text-sm truncate block">
                            {entry.file.name}
                          </span>
                          {entry.width && entry.height && (
                            <span className="text-xs text-muted-foreground">
                              {entry.width}×{entry.height}
                            </span>
                          )}
                        </div>

                        <Select
                          value={entry.targetFormat || null}
                          onValueChange={(v) =>
                            updateFile(entry.id, targetFormatPatch(v ?? ""))
                          }
                          disabled={entry.status !== "ready"}
                        >
                          <SelectTrigger className="w-28 shrink-0">
                            <SelectValue placeholder={t('format')} />
                          </SelectTrigger>
                          <SelectContent>
                            {formats?.output
                              .filter((f) => f !== entry.sourceFormat && !AUDIO_EXTRACT_FORMATS.includes(f))
                              .map((f) => (
                                <SelectItem key={f} value={f}>
                                  {f.toUpperCase()}
                                </SelectItem>
                              ))}
                            <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">{t('audioOnly')}</div>
                            {formats?.output
                              .filter((f) => AUDIO_EXTRACT_FORMATS.includes(f))
                              .map((f) => (
                                <SelectItem key={f} value={f}>
                                  {f.toUpperCase()}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>

                        <span className="text-xs text-muted-foreground text-right shrink-0 whitespace-nowrap">
                          {formatSize(entry.file.size)}
                          {entry.status === "completed" && entry.result && (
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

                        <span className="w-24 text-xs text-center shrink-0">
                          {entry.status === "ready" && (
                            <span className="text-muted-foreground">{tCommon('ready')}</span>
                          )}
                          {entry.status === "uploading" && (
                            <span className="text-muted-foreground">{tCommon('uploading')}</span>
                          )}
                          {(entry.status === "pending" || entry.status === "active") && (
                            <span className="flex items-center justify-center gap-1">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              {entry.progress}%
                            </span>
                          )}
                          {entry.status === "completed" && (
                            <span className="text-green-600">{tCommon('done')}</span>
                          )}
                          {entry.status === "failed" && (
                            <span className="text-red-600" title={entry.error}>{tCommon('error')}</span>
                          )}
                        </span>

                        {entry.status === "completed" ? (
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
                            disabled={entry.status !== "ready"}
                            aria-label={t('remove')}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>

                      {/* Progress bar for active conversions */}
                      {(entry.status === "pending" || entry.status === "active") && (
                        <div className="w-full bg-muted rounded-full h-1.5">
                          <div
                            className="bg-primary h-1.5 rounded-full transition-all"
                            style={{ width: `${entry.progress}%` }}
                          />
                        </div>
                      )}

                      {/* Quality + Resolution + Trim controls */}
                      {entry.status === "ready" && entry.targetFormat && !AUDIO_EXTRACT_FORMATS.includes(entry.targetFormat) && (
                        <div className="flex items-center gap-4 pl-13 flex-wrap">
                          {showQuality && (
                            <div className="flex flex-col gap-1 flex-1 min-w-[200px]">
                              <div className="flex items-center gap-3">
                                <span className="text-xs text-muted-foreground w-20 shrink-0">
                                  {t('crf', { crf: entry.quality })}
                                </span>
                                <Slider
                                  min={0}
                                  max={QUALITY_SETTINGS[entry.targetFormat].max}
                                  step={1}
                                  value={[entry.quality]}
                                  onValueChange={(v) =>
                                    updateFile(entry.id, { quality: Array.isArray(v) ? v[0] : v })
                                  }
                                  className="flex-1"
                                />
                              </div>
                              <span className="text-xs text-muted-foreground">
                                {t('crfHint')}
                              </span>
                            </div>
                          )}
                          <Select
                            // "" in state means original size; ORIGINAL_RESOLUTION exists only as
                            // the Select item value, so it is never sent to the backend.
                            value={entry.resolution || ORIGINAL_RESOLUTION}
                            items={resolutionItems}
                            onValueChange={(v) =>
                              updateFile(entry.id, { resolution: v && v !== ORIGINAL_RESOLUTION ? v : "" })
                            }
                          >
                            <SelectTrigger className="w-36 shrink-0">
                              <SelectValue placeholder={t('resolution')} />
                            </SelectTrigger>
                            <SelectContent>
                              {resolutionItems.map((r) => (
                                <SelectItem key={r.value} value={r.value}>
                                  {r.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      {entry.status === "ready" && entry.duration > 0 && (
                        <div className="space-y-2 pl-13">
                          <Button
                            size="sm"
                            variant={entry.trimEnabled ? "secondary" : "outline"}
                            className="text-xs"
                            onClick={() =>
                              updateFile(entry.id, {
                                trimEnabled: !entry.trimEnabled,
                                ...(!entry.trimEnabled ? {} : { trimStart: 0, trimEnd: Math.floor(entry.duration) }),
                              })
                            }
                          >
                            <Scissors className="h-3 w-3 mr-1" />
                            {entry.trimEnabled
                              ? t('trimRange', { start: formatTime(entry.trimStart), end: formatTime(entry.trimEnd) })
                              : t('trim')}
                          </Button>
                          {entry.trimEnabled && (
                            <div className="flex items-center gap-3">
                              <span className="text-xs text-muted-foreground shrink-0 w-12 text-right">
                                {formatTime(entry.trimStart)}
                              </span>
                              <Slider
                                min={0}
                                max={Math.floor(entry.duration)}
                                step={1}
                                value={[entry.trimStart, entry.trimEnd]}
                                onValueChange={(v) => {
                                  if (Array.isArray(v) && v.length === 2) {
                                    updateFile(entry.id, { trimStart: v[0], trimEnd: v[1] });
                                  }
                                }}
                                className="flex-1"
                              />
                              <span className="text-xs text-muted-foreground shrink-0 w-12">
                                {formatTime(entry.trimEnd)}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {isUpscale(entry) && (
                        <ConversionWarnings
                          warnings={[]}
                          infos={[{ key: "upscalingWarning" }]}
                        />
                      )}

                      <ConversionWarnings
                        warnings={getVideoWarnings(entry.sourceFormat, entry.targetFormat)}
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
