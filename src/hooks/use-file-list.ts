"use client";

import { useCallback, useState } from "react";

/**
 * State of a converter page's file list. `onRemove` runs for every entry
 * that leaves the list (remove or clear), e.g. to revoke a preview URL.
 */
export function useFileList<T extends { id: string }>(onRemove?: (entry: T) => void) {
  const [files, setFiles] = useState<T[]>([]);

  const addFiles = useCallback((entries: T[]) => {
    setFiles((prev) => [...prev, ...entries]);
  }, []);

  const updateFile = useCallback((id: string, patch: Partial<T>) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }, []);

  const removeFile = useCallback(
    (id: string) => {
      // Side effects stay outside the state updater, which React may call twice
      const entry = files.find((f) => f.id === id);
      if (entry) onRemove?.(entry);
      setFiles((prev) => prev.filter((f) => f.id !== id));
    },
    [files, onRemove],
  );

  const clearFiles = useCallback(() => {
    if (onRemove) files.forEach(onRemove);
    setFiles([]);
  }, [files, onRemove]);

  return { files, setFiles, addFiles, updateFile, removeFile, clearFiles };
}
