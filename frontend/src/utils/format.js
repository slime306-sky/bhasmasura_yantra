import DOMPurify from "dompurify";
import { marked } from "marked";

export function formatBytes(bytes) {
  if (!bytes || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(2)} MB`;
}

export function renderSafeMarkdown(markdown) {
  const rawHtml = marked.parse(markdown || "", { gfm: true, breaks: false });
  return DOMPurify.sanitize(typeof rawHtml === "string" ? rawHtml : "");
}

export async function copyToClipboard(text) {
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
