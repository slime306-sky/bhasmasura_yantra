import { useMemo, useState } from "react";
import { Check, Copy, Download, Eye, FileCode2, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SectionCards } from "@/components/section-cards";
import { saveBlob } from "@/utils/download";
import { copyToClipboard, formatBytes, renderSafeMarkdown } from "@/utils/format";

export function MarkItDownPanel({ result, onClear }) {
  const [view, setView] = useState("raw");
  const [copied, setCopied] = useState(false);

  const safeHtml = useMemo(() => (view === "preview" ? renderSafeMarkdown(result?.markdown || "") : ""), [view, result?.markdown]);

  if (!result) return null;

  const outFilename = `${(result.filename || "output").replace(/\.[^/.]+$/, "")}.md`;

  const stats = [
    { title: "Input Size", value: formatBytes(result.bytes_in) },
    { title: "Output Characters", value: (result.chars_out ?? 0).toLocaleString() },
    { title: "Output Lines", value: (result.lines_out ?? 0).toLocaleString() },
    { title: "Elapsed Time", value: `${result.elapsed_ms ?? 0} ms` },
  ];

  const handleCopy = async () => {
    const ok = await copyToClipboard(result.markdown || "");
    if (ok) {
      setCopied(true);
      toast.success("Markdown copied to clipboard");
      setTimeout(() => setCopied(false), 1400);
    }
  };

  const handleDownload = () => {
    saveBlob(new Blob([result.markdown || ""], { type: "text/markdown;charset=utf-8" }), outFilename);
  };

  return (
    <div className="space-y-4">
      <SectionCards items={stats} />

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b pb-4">
          <div className="min-w-0">
            <CardTitle className="truncate font-mono text-sm">{result.filename}</CardTitle>
            {result.title && <p className="truncate text-xs text-muted-foreground">{result.title}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Tabs value={view} onValueChange={setView}>
              <TabsList className="h-8">
                <TabsTrigger value="raw" className="gap-1.5 px-2.5 text-xs">
                  <FileCode2 className="size-3.5" />
                  Raw
                </TabsTrigger>
                <TabsTrigger value="preview" className="gap-1.5 px-2.5 text-xs">
                  <Eye className="size-3.5" />
                  Preview
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <Button variant="outline" size="sm" className="h-8" onClick={handleCopy}>
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button size="sm" className="h-8" onClick={handleDownload}>
              <Download className="size-3.5" />
              Download .md
            </Button>
            <Button variant="ghost" size="sm" className="h-8" onClick={onClear} aria-label="Clear result">
              <Trash2 className="size-3.5" />
              Clear
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[58svh]">
            {view === "raw" ? (
              <pre className="p-5 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap">
                {result.markdown}
              </pre>
            ) : (
              <div
                className="md-prose max-w-3xl p-6 text-sm leading-relaxed"
                dangerouslySetInnerHTML={{ __html: safeHtml }}
              />
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

export default MarkItDownPanel;
