import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Eye, FileArchive, FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { EmptyState } from "@/components/States";
import { renderSafeMarkdown } from "@/utils/format";

const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "webp", "gif", "bmp"]);
const TEXT_EXTS = new Set(["txt", "md", "csv", "json", "xml"]);

export function FilePreviewCard({ blob, filename, label }) {
  const [open, setOpen] = useState(true);
  const [textContent, setTextContent] = useState("");
  const [objectUrl, setObjectUrl] = useState("");

  const ext = (filename?.split(".").pop() || "").toLowerCase();
  const isPdf = ext === "pdf";
  const isImage = IMAGE_EXTS.has(ext);
  const isHtml = ext === "html" || ext === "htm";
  const isText = TEXT_EXTS.has(ext);

  useEffect(() => {
    if (!blob) return undefined;
    let cancelled = false;
    let url = "";

    if (isPdf || isImage) {
      url = URL.createObjectURL(blob);
      queueMicrotask(() => {
        if (!cancelled) setObjectUrl(url);
      });
    } else if (isHtml || isText) {
      blob
        .text()
        .then((t) => {
          if (!cancelled) setTextContent(t);
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [blob, isPdf, isImage, isHtml, isText]);

  if (!blob || !filename) return null;

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="border-t">
      <div className="flex items-center justify-between bg-muted/40 px-4 py-2.5">
        <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Eye className="size-3.5" />
          <span className="truncate font-mono">{label}</span>
        </span>
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="h-7 text-xs">
            {open ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
            {open ? "Hide preview" : "Show preview"}
          </Button>
        </CollapsibleTrigger>
      </div>
      <CollapsibleContent className="p-4">
        {isPdf && objectUrl ? (
          <iframe
            src={objectUrl}
            title={filename}
            className="h-[52svh] w-full rounded-md border bg-white"
          />
        ) : isImage && objectUrl ? (
          <img
            src={objectUrl}
            alt={filename}
            className="mx-auto block max-h-[52svh] max-w-full rounded-md border object-contain"
          />
        ) : isHtml ? (
          <iframe
            sandbox=""
            srcDoc={textContent}
            title={filename}
            className="h-[52svh] w-full rounded-md border bg-white"
          />
        ) : isText ? (
          ext === "md" ? (
            <div
              className="md-prose max-h-[52svh] max-w-3xl overflow-auto rounded-md border bg-muted/20 p-5 text-sm leading-relaxed"
              dangerouslySetInnerHTML={{ __html: renderSafeMarkdown(textContent) }}
            />
          ) : (
            <pre className="max-h-[52svh] overflow-auto rounded-md border bg-muted/30 p-4 font-mono text-xs break-words whitespace-pre-wrap">
              {textContent.slice(0, 50000)}
            </pre>
          )
        ) : (
          <EmptyState
            className="border-0 py-8"
            icon={ext === "zip" ? FileArchive : FileQuestion}
            title={ext === "zip" ? "Multi-page archive ready" : `No inline preview for .${ext || "file"}`}
            description="Use the Download button above to save the converted output."
          />
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}

export default FilePreviewCard;
