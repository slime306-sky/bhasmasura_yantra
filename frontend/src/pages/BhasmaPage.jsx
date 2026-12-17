import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRightLeft, Download, ExternalLink, FileText, History, Sparkles, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/PageHeader";
import { ErrorState } from "@/components/States";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useConvertFile, useFormats, useHealth, useMarkItDown } from "@/app/query/useBhasma";
import { useBhasmaStore } from "@/store/useBhasmaStore";
import { saveBlob } from "@/utils/download";
import { formatBytes } from "@/utils/format";
import { DropzoneCard } from "./DropzoneCard";
import { MarkItDownPanel } from "./MarkItDownPanel";
import { ConverterPanel } from "./ConverterPanel";

export function BhasmaPage() {
  const mode = useBhasmaStore((s) => s.mode);
  const setMode = useBhasmaStore((s) => s.setMode);
  const autoDownload = useBhasmaStore((s) => s.autoDownload);
  const setAutoDownload = useBhasmaStore((s) => s.setAutoDownload);

  const { data: health } = useHealth();
  const { data: formatsData } = useFormats();
  const formatMap = useMemo(() => formatsData?.targets || {}, [formatsData]);

  const markitdown = useMarkItDown();
  const convertFile = useConvertFile();

  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [mdResult, setMdResult] = useState(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedTarget, setSelectedTarget] = useState("");
  const [convertedOutput, setConvertedOutput] = useState(null);
  const [history, setHistory] = useState([]);
  const [isDraggingPage, setIsDraggingPage] = useState(false);

  const srcExt = (selectedFile?.name?.split(".").pop() || "").toLowerCase();
  const availableTargets = (formatMap[srcExt] || []).filter((t) => t !== srcExt);

  const handleIncomingFile = useCallback(
    async (file) => {
      if (!file) return;
      setErrorMessage("");
      if (mode === "markitdown") {
        setMdResult(null);
        setUploadProgress(0);
        try {
          const data = await markitdown.mutateAsync({ file, onProgress: setUploadProgress });
          setMdResult(data);
        } catch (err) {
          setErrorMessage(err?.message || "Failed to convert file to Markdown.");
        } finally {
          setUploadProgress(0);
        }
        return;
      }

      const ext = (file.name.split(".").pop() || "").toLowerCase();
      const targets = (formatMap[ext] || []).filter((t) => t !== ext);
      if (!targets.length) {
        setSelectedFile(null);
        setConvertedOutput(null);
        const msg = `Unsupported source format: .${ext || "?"}`;
        setErrorMessage(msg);
        toast.error(msg);
        return;
      }
      setSelectedFile(file);
      setSelectedTarget(targets[0]);
      setConvertedOutput(null);
    },
    [mode, formatMap, markitdown],
  );

  // Global drag-and-drop and clipboard paste support across the entire window.
  useEffect(() => {
    let counter = 0;
    const onDragEnter = (e) => {
      e.preventDefault();
      counter += 1;
      setIsDraggingPage(true);
    };
    const onDragLeave = (e) => {
      e.preventDefault();
      counter = Math.max(0, counter - 1);
      if (counter === 0) setIsDraggingPage(false);
    };
    const onDragOver = (e) => e.preventDefault();
    const onDrop = (e) => {
      e.preventDefault();
      counter = 0;
      setIsDraggingPage(false);
      const dropped = e.dataTransfer?.files?.[0];
      if (dropped) handleIncomingFile(dropped);
    };
    const onPaste = (e) => {
      const pastedFile = e.clipboardData?.files?.[0];
      if (pastedFile) {
        handleIncomingFile(pastedFile);
        return;
      }
      const html = e.clipboardData?.getData("text/html");
      if (html) {
        handleIncomingFile(new File([html], "pasted.html", { type: "text/html" }));
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setErrorMessage("");
    };

    document.addEventListener("dragenter", onDragEnter);
    document.addEventListener("dragleave", onDragLeave);
    document.addEventListener("dragover", onDragOver);
    document.addEventListener("drop", onDrop);
    window.addEventListener("paste", onPaste);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("dragenter", onDragEnter);
      document.removeEventListener("dragleave", onDragLeave);
      document.removeEventListener("dragover", onDragOver);
      document.removeEventListener("drop", onDrop);
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [handleIncomingFile]);

  const handleRunConvert = useCallback(async () => {
    if (!selectedFile || !selectedTarget) return;
    setErrorMessage("");
    setUploadProgress(0);
    try {
      const result = await convertFile.mutateAsync({
        file: selectedFile,
        targetFormat: selectedTarget,
        onProgress: setUploadProgress,
      });
      setConvertedOutput(result);
      setHistory((prev) => [
        { id: `${Date.now()}-${result.filename}`, filename: result.filename, size: result.blob.size, blob: result.blob },
        ...prev.slice(0, 5),
      ]);
      if (autoDownload) {
        saveBlob(result.blob, result.filename);
      }
    } catch (err) {
      setErrorMessage(err?.message || "File conversion failed.");
    } finally {
      setUploadProgress(0);
    }
  }, [selectedFile, selectedTarget, autoDownload, convertFile]);

  const busy = markitdown.isPending || convertFile.isPending;

  return (
    <div className="relative flex min-h-svh flex-col bg-background text-foreground">
      {isDraggingPage && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="rounded-xl border-2 border-dashed border-foreground/40 bg-card px-8 py-6 text-center shadow-lg">
            <p className="text-sm font-semibold">Drop file anywhere to process</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Active tool: {mode === "markitdown" ? "MarkItDown" : "File Converter"}
            </p>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur lg:px-6">
        <div className="flex items-center gap-2.5 text-sm font-semibold tracking-tight">
          <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Sparkles className="size-4" />
          </span>
          <span>Bhasmasura Yantra</span>
        </div>

        <Separator orientation="vertical" className="hidden h-4 sm:block" />

        <Tabs
          value={mode}
          onValueChange={(next) => {
            setMode(next);
            setErrorMessage("");
          }}
        >
          <TabsList className="h-8">
            <TabsTrigger value="markitdown" className="gap-1.5 px-3 text-xs">
              <FileText className="size-3.5" />
              MarkItDown
            </TabsTrigger>
            <TabsTrigger value="converter" className="gap-1.5 px-3 text-xs">
              <ArrowRightLeft className="size-3.5" />
              File Converter
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="ml-auto flex items-center gap-2">
          {health?.max_file_mb && (
            <Badge variant="outline" className="hidden font-mono text-[11px] sm:inline-flex">
              Max {health.max_file_mb} MB
            </Badge>
          )}
          <Button variant="outline" size="sm" className="h-8" asChild>
            <a href="/portal">
              Portal
              <ExternalLink className="size-3.5" />
            </a>
          </Button>
          <ThemeToggle />
        </div>
      </header>

      <main className="@container/content mx-auto w-full max-w-5xl flex-1 space-y-6 p-6 lg:p-8">
        <PageHeader
          title={mode === "markitdown" ? "Document to Markdown" : "Universal File Converter"}
          description={
            mode === "markitdown"
              ? "Extract clean, structured Markdown from PDFs, Office documents, spreadsheets, HTML, CSV, JSON, and ZIP archives."
              : "Convert between PDF, Office documents, spreadsheets, presentations, Markdown, HTML, and raster images."
          }
        />

        <DropzoneCard
          mode={mode}
          maxFileMb={health?.max_file_mb}
          busy={busy}
          progress={uploadProgress}
          onSelectFile={handleIncomingFile}
        />

        {errorMessage && (
          <ErrorState
            title="Conversion error"
            message={errorMessage}
            onRetry={
              mode === "converter" && selectedFile
                ? handleRunConvert
                : () => setErrorMessage("")
            }
          />
        )}

        {mode === "markitdown" && (
          <MarkItDownPanel result={mdResult} onClear={() => setMdResult(null)} />
        )}

        {mode === "converter" && (
          <ConverterPanel
            file={selectedFile}
            targets={availableTargets}
            selectedTarget={selectedTarget}
            onSelectTarget={(fmt) => {
              setSelectedTarget(fmt);
              setConvertedOutput(null);
            }}
            autoDownload={autoDownload}
            onAutoDownloadChange={setAutoDownload}
            converting={convertFile.isPending}
            output={convertedOutput}
            onConvert={handleRunConvert}
            onClear={() => {
              setSelectedFile(null);
              setConvertedOutput(null);
              setErrorMessage("");
            }}
          />
        )}

        {history.length > 0 && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <History className="size-4 text-muted-foreground" />
                Recent conversions
              </CardTitle>
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setHistory([])}>
                <Trash2 className="size-3.5" />
                Clear
              </Button>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {history.map((item) => (
                <Button
                  key={item.id}
                  variant="outline"
                  size="sm"
                  className="h-8 font-mono text-xs"
                  onClick={() => saveBlob(item.blob, item.filename)}
                >
                  <Download className="size-3.5" />
                  <span className="max-w-48 truncate">{item.filename}</span>
                  <span className="text-muted-foreground tabular-nums">({formatBytes(item.size)})</span>
                </Button>
              ))}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}

export default BhasmaPage;
