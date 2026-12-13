"use client";

import { useTranslations } from "next-intl";
import { Download, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatSize } from "@/lib/files";

/**
 * Display state of a file row. Pages map their own statuses onto it
 * (e.g. image "converting" and video "active" are both "working").
 */
export type FileRowState = "ready" | "uploading" | "working" | "done" | "error";

/** "1.2 MB" or, once a result exists, "1.2 MB → 800.0 KB (-33%)". */
export function SizeChange({ original, result }: { original: number; result?: number }) {
  return (
    <span className="text-xs text-muted-foreground text-right shrink-0 whitespace-nowrap">
      {formatSize(original)}
      {result !== undefined && (
        <>
          {" → "}
          {formatSize(result)}{" "}
          <span className={result < original ? "text-green-600" : "text-red-600"}>
            ({result < original ? "-" : "+"}
            {Math.abs(Math.round(((result - original) / original) * 100))}
            %)
          </span>
        </>
      )}
    </span>
  );
}

/**
 * Status cell. "working" shows a spinner, with the percentage when
 * `progress` is given (queued video/audio jobs).
 */
export function FileStatus({
  state,
  progress,
  error,
  className,
}: {
  state: FileRowState;
  progress?: number;
  error?: string;
  className?: string;
}) {
  const t = useTranslations("Common");
  return (
    <span className={cn("text-xs text-center shrink-0", className)}>
      {state === "ready" && <span className="text-muted-foreground">{t("ready")}</span>}
      {state === "uploading" && <span className="text-muted-foreground">{t("uploading")}</span>}
      {state === "working" &&
        (progress === undefined ? (
          <Loader2 className="h-4 w-4 animate-spin mx-auto" />
        ) : (
          <span className="flex items-center justify-center gap-1">
            <Loader2 className="h-3 w-3 animate-spin" />
            {progress}%
          </span>
        ))}
      {state === "done" && <span className="text-green-600">{t("done")}</span>}
      {state === "error" && (
        <span className="text-red-600" title={error}>
          {t("error")}
        </span>
      )}
    </span>
  );
}

/** Download button once the file is done, otherwise a remove button. */
export function FileActions({
  done,
  onDownload,
  onRemove,
  removeDisabled,
}: {
  done: boolean;
  onDownload: () => void;
  onRemove: () => void;
  removeDisabled: boolean;
}) {
  const t = useTranslations("Common");
  return done ? (
    <Button size="icon" variant="ghost" onClick={onDownload} aria-label={t("download")}>
      <Download className="h-4 w-4" />
    </Button>
  ) : (
    <Button
      size="icon"
      variant="ghost"
      onClick={onRemove}
      disabled={removeDisabled}
      aria-label={t("remove")}
    >
      <X className="h-4 w-4" />
    </Button>
  );
}
