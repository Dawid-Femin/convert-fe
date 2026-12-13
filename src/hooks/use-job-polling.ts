"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";

const POLL_INTERVAL = 1500;

/** Fields of a file entry that the polling reads and updates. */
export interface JobFile {
  id: string;
  jobId?: string;
  status: "ready" | "uploading" | "pending" | "active" | "completed" | "failed";
  progress: number;
  result?: Blob;
  error?: string;
}

/** What the backend's GET /{video|audio}/jobs/:id returns. */
export interface JobStatusResponse {
  status: "pending" | "active" | "completed" | "failed";
  progress: number;
  /** Set by the backend for failed jobs; older backends send only `error`. */
  errorCode?: "unreadable_input" | "conversion_failed";
  error?: string;
}

interface UseJobPollingOptions {
  files: JobFile[];
  getStatus: (jobId: string) => Promise<JobStatusResponse>;
  download: (jobId: string) => Promise<Blob>;
  updateFile: (id: string, patch: Partial<JobFile>) => void;
}

/**
 * Polls the backend every 1.5 s for files whose job is pending or active,
 * updates their status and progress, and downloads the result once the job
 * has completed.
 */
export function useJobPolling({ files, getStatus, download, updateFile }: UseJobPollingOptions) {
  const t = useTranslations("Common.jobErrors");
  const pollRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  // Guards against duplicate work when a poll tick or a download outlives the
  // interval: without them every tick re-downloaded a completed job,
  // e.g. 48 downloads of one file on a 400 KB/s connection.
  const pollInFlightRef = useRef(false);
  const downloadingRef = useRef(new Set<string>());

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
            const status = await getStatus(jobId);
            if (status.status === "completed") {
              // Download in the background so other jobs keep updating; a job
              // already being downloaded is not requested again
              if (downloadingRef.current.has(jobId)) continue;
              downloadingRef.current.add(jobId);
              download(jobId)
                .then((blob) =>
                  updateFile(entry.id, { status: "completed", progress: 100, result: blob }),
                )
                .catch(() => {
                  // keep polling; the next tick retries the download
                })
                .finally(() => downloadingRef.current.delete(jobId));
            } else if (status.status === "failed") {
              // Shown in the user's language; the backend's English text is not used
              updateFile(entry.id, {
                status: "failed",
                error: t(
                  status.errorCode === "unreadable_input" ? "unreadableInput" : "conversionFailed",
                ),
              });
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
  }, [files, getStatus, download, updateFile, t]);
}
