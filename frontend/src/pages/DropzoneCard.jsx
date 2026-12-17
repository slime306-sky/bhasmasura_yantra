import { FileUp, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FileUpload, FileUploadDropzone, FileUploadTrigger } from "@/components/ui/file-upload";
import { Kbd } from "@/components/ui/kbd";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";

const MARKITDOWN_FORMATS = [".pdf", ".docx", ".pptx", ".xlsx", ".html", ".csv", ".json", ".xml", ".zip", ".txt"];
const CONVERTER_FORMATS = [".pdf", ".docx", ".odt", ".xlsx", ".csv", ".pptx", ".md", ".html", ".png", ".jpg", ".webp"];

export function DropzoneCard({ mode, maxFileMb, busy, progress, onSelectFile }) {
  const isMd = mode === "markitdown";
  const formats = isMd ? MARKITDOWN_FORMATS : CONVERTER_FORMATS;

  return (
    <FileUpload
      value={[]}
      onValueChange={(files) => {
        if (files?.[0]) onSelectFile(files[0]);
      }}
      maxFiles={1}
      disabled={busy}
      className="w-full"
    >
      <FileUploadDropzone className="gap-3 rounded-xl border-dashed bg-card p-8 text-center transition-colors">
        <div className="flex size-11 items-center justify-center rounded-lg border bg-muted text-foreground">
          {busy ? <Spinner className="size-5" /> : <Upload className="size-5" />}
        </div>

        <div className="space-y-1">
          <p className="text-sm font-semibold">
            {busy
              ? "Processing file..."
              : isMd
                ? "Drop a document to extract Markdown"
                : "Drop a file to convert between formats"}
          </p>
          <p className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <span>Drop anywhere on the page, paste with</span>
            <Kbd>Ctrl</Kbd>+<Kbd>V</Kbd>
            <span>or browse below · up to {maxFileMb || 50} MB</span>
          </p>
        </div>

        <FileUploadTrigger asChild>
          <Button type="button" size="sm" disabled={busy}>
            <FileUp className="size-4" />
            Choose file
          </Button>
        </FileUploadTrigger>

        {busy && progress > 0 && progress < 100 && (
          <div className="w-full max-w-xs space-y-1">
            <Progress value={progress} className="h-1.5" />
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">Uploading {progress}%</p>
          </div>
        )}

        <div className="flex max-w-xl flex-wrap justify-center gap-1.5 pt-1">
          {formats.map((ext) => (
            <Badge key={ext} variant="secondary" className="font-mono text-[11px] font-normal">
              {ext}
            </Badge>
          ))}
        </div>
      </FileUploadDropzone>
    </FileUpload>
  );
}

export default DropzoneCard;
