import { useEffect, useState } from "react";
import { ArrowRight, Check, Copy, Download, FileIcon, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { saveBlob } from "@/utils/download";
import { copyToClipboard, formatBytes } from "@/utils/format";
import { FilePreviewCard } from "./FilePreviewCard";

const PREVIEWABLE_INPUTS = new Set(["pdf", "png", "jpg", "jpeg", "webp", "gif", "bmp", "txt", "md", "csv", "html"]);
const COPYABLE_OUTPUTS = new Set(["txt", "md", "csv", "html", "json", "xml"]);

export function ConverterPanel({
  file,
  targets,
  selectedTarget,
  onSelectTarget,
  autoDownload,
  onAutoDownloadChange,
  converting,
  output,
  onConvert,
  onClear,
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Enter" && file && selectedTarget && !converting) {
        const tag = document.activeElement?.tagName;
        if (tag !== "BUTTON" && tag !== "INPUT" && tag !== "TEXTAREA") {
          e.preventDefault();
          onConvert();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [file, selectedTarget, converting, onConvert]);

  if (!file) return null;

  const srcExt = (file.name.split(".").pop() || "").toLowerCase();
  const outExt = (output?.filename?.split(".").pop() || "").toLowerCase();
  const canCopyOutput = Boolean(output?.blob && COPYABLE_OUTPUTS.has(outExt));

  const handleCopyOutput = async () => {
    if (!output?.blob) return;
    const text = await output.blob.text();
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopied(true);
      toast.success("Converted text copied");
      setTimeout(() => setCopied(false), 1400);
    }
  };

  const previewBlob = output?.blob || (PREVIEWABLE_INPUTS.has(srcExt) ? file : null);
  const previewFilename = output?.filename || file.name;
  const previewLabel = output ? `Output: ${output.filename}` : `Input: ${file.name}`;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b pb-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted">
            <FileIcon className="size-4" />
          </span>
          <div className="min-w-0">
            <CardTitle className="truncate font-mono text-sm">{file.name}</CardTitle>
            <p className="font-mono text-xs text-muted-foreground tabular-nums">
              {formatBytes(file.size)} · .{srcExt}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Switch id="auto-download" checked={autoDownload} onCheckedChange={onAutoDownloadChange} />
            <Label htmlFor="auto-download" className="cursor-pointer text-xs text-muted-foreground">
              Auto-download
            </Label>
          </div>
          <Button variant="ghost" size="sm" className="h-8" onClick={onClear} disabled={converting}>
            <Trash2 className="size-3.5" />
            Clear
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Target format</Label>
          <ToggleGroup
            type="single"
            value={selectedTarget}
            onValueChange={(v) => v && onSelectTarget(v)}
            className="flex flex-wrap justify-start gap-1.5"
          >
            {targets.map((fmt) => (
              <ToggleGroupItem
                key={fmt}
                value={fmt}
                variant="outline"
                size="sm"
                className="font-mono text-xs uppercase data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              >
                .{fmt}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {output ? (
              <>
                <Badge variant="outline" className="border-success/30 bg-success/10 font-mono text-success">
                  Ready
                </Badge>
                <span className="font-mono tabular-nums">
                  {output.filename} · {formatBytes(output.blob.size)} · {output.elapsedMs} ms
                </span>
              </>
            ) : (
              <span className="flex items-center gap-1.5">
                Press <Kbd>Enter</Kbd> to convert
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canCopyOutput && (
              <Button variant="outline" size="sm" onClick={handleCopyOutput}>
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copied ? "Copied" : "Copy text"}
              </Button>
            )}
            {output && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => saveBlob(output.blob, output.filename)}
              >
                <Download className="size-3.5" />
                Download
              </Button>
            )}
            <Button size="sm" onClick={onConvert} disabled={converting || !selectedTarget}>
              {converting ? <Spinner /> : <ArrowRight className="size-3.5" />}
              Convert to .{selectedTarget}
            </Button>
          </div>
        </div>
      </CardContent>

      {previewBlob && (
        <FilePreviewCard
          key={`${previewLabel}:${previewBlob.size}`}
          blob={previewBlob}
          filename={previewFilename}
          label={previewLabel}
        />
      )}
    </Card>
  );
}

export default ConverterPanel;
