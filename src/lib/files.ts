import JSZip from "jszip";

/** Human-readable size: "512 B", "12.3 KB", "4.5 MB". */
export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** File name without its last extension: "clip.final.mp4" -> "clip.final". */
export function baseName(filename: string) {
  return filename.replace(/\.[^.]+$/, "");
}

/** Saves a Blob to the user's downloads under the given file name. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Packs the files into a ZIP archive and downloads it. */
export async function downloadZip(
  files: { name: string; blob: Blob }[],
  zipName: string,
) {
  const zip = new JSZip();
  files.forEach(({ name, blob }) => zip.file(name, blob));
  downloadBlob(await zip.generateAsync({ type: "blob" }), zipName);
}
