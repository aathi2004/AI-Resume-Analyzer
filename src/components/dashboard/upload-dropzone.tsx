"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { UploadCloud, FileText, Loader2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn, formatBytes } from "@/lib/utils";
import { MAX_RESUME_BYTES, ACCEPTED_RESUME_TYPES } from "@/lib/constants";

interface ResumeUploadDropzoneProps {
  onComplete?: (resumeId: string) => void;
}

type Stage = "idle" | "selected" | "uploading" | "extracting" | "done" | "error";

export function ResumeUploadDropzone({ onComplete }: ResumeUploadDropzoneProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setDragging] = useState(false);

  const reset = useCallback(() => {
    setFile(null);
    setStage("idle");
    setProgress(0);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const validate = useCallback((f: File): string | null => {
    if (!ACCEPTED_RESUME_TYPES.includes(f.type as (typeof ACCEPTED_RESUME_TYPES)[number])) {
      return "Only PDF files are supported.";
    }
    if (f.size > MAX_RESUME_BYTES) {
      return `File is larger than ${formatBytes(MAX_RESUME_BYTES)}.`;
    }
    if (f.size === 0) return "File is empty.";
    return null;
  }, []);

  const onFile = useCallback(
    (f: File) => {
      const err = validate(f);
      if (err) {
        setError(err);
        setStage("error");
        toast.error(err);
        return;
      }
      setError(null);
      setFile(f);
      setStage("selected");
    },
    [validate]
  );

  const onPick = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) onFile(f);
    },
    [onFile]
  );

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragging(false);
      const f = e.dataTransfer.files?.[0];
      if (f) onFile(f);
    },
    [onFile]
  );

  const upload = useCallback(async () => {
    if (!file) return;
    setStage("uploading");
    setProgress(0);
    setError(null);

    // XHR is used so we get upload progress events; fetch() doesn't expose those.
    const body = new FormData();
    body.append("file", file);

    try {
      const result: { resumeId?: string; error?: string; upgradeRequired?: boolean } =
        await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("POST", "/api/resumes/upload");
          xhr.upload.onprogress = (evt) => {
            if (evt.lengthComputable) {
              const pct = Math.round((evt.loaded / evt.total) * 100);
              setProgress(pct);
              // Once bytes are fully sent, the server is still extracting +
              // inserting. Flip to "extracting" so the UI doesn't look stuck.
              if (pct >= 100) setStage("extracting");
            }
          };
          xhr.onload = () => {
            try {
              const parsed = JSON.parse(xhr.responseText || "{}");
              if (xhr.status >= 200 && xhr.status < 300) resolve(parsed);
              else reject(parsed);
            } catch (err) {
              reject(err);
            }
          };
          xhr.onerror = () => reject(new Error("Network error"));
          xhr.ontimeout = () => reject(new Error("Upload timed out"));
          xhr.timeout = 90_000;
          xhr.send(body);
        });

      if (!result.resumeId) throw new Error(result.error ?? "Upload failed");

      setStage("done");
      toast.success("Resume uploaded", { description: "Text extracted and ready to analyze." });
      onComplete?.(result.resumeId);
      router.push(`/dashboard/resumes/${result.resumeId}`);
      router.refresh();
    } catch (err) {
      const message =
        err && typeof err === "object" && "error" in err && typeof err.error === "string"
          ? err.error
          : err instanceof Error
            ? err.message
            : "Upload failed";
      setError(message);
      setStage("error");
      toast.error(message);
    }
  }, [file, onComplete, router]);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (stage === "idle" || stage === "selected" || stage === "error") setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cn(
        "rounded-xl border-2 border-dashed bg-muted/20 transition-colors p-8 text-center",
        isDragging ? "border-primary bg-primary/5" : "border-input",
        (stage === "uploading" || stage === "extracting") && "bg-primary/5"
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={onPick}
      />

      {stage === "idle" || stage === "error" ? (
        <div className="flex flex-col items-center gap-3">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <UploadCloud className="h-6 w-6" />
          </div>
          <div>
            <p className="font-medium">Drop your PDF here</p>
            <p className="text-xs text-muted-foreground mt-1">
              or click to browse · up to {formatBytes(MAX_RESUME_BYTES)}
            </p>
          </div>
          <Button onClick={() => inputRef.current?.click()} size="sm" className="mt-2">
            Choose file
          </Button>
          {stage === "error" && error && (
            <p className="text-xs text-destructive mt-2">{error}</p>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-3 max-w-full">
            <div className="h-10 w-10 shrink-0 rounded-md bg-primary/10 text-primary inline-flex items-center justify-center">
              <FileText className="h-5 w-5" />
            </div>
            <div className="text-left min-w-0">
              <p className="font-medium truncate">{file?.name}</p>
              <p className="text-xs text-muted-foreground">{file && formatBytes(file.size)}</p>
            </div>
            {stage === "selected" && (
              <Button onClick={reset} variant="ghost" size="icon" aria-label="Remove file">
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          {stage === "selected" && (
            <div className="flex gap-2">
              <Button onClick={upload} className="gap-2">
                <UploadCloud className="h-4 w-4" /> Upload and analyze
              </Button>
              <Button onClick={reset} variant="outline">
                Cancel
              </Button>
            </div>
          )}

          {(stage === "uploading" || stage === "extracting" || stage === "done") && (
            <div className="w-full max-w-md space-y-2">
              <Progress value={stage === "done" ? 100 : progress} />
              <p className="text-xs text-muted-foreground flex items-center justify-center gap-1.5">
                {stage !== "done" && <Loader2 className="h-3 w-3 animate-spin" />}
                {stage === "uploading" && `Uploading… ${progress}%`}
                {stage === "extracting" && "Extracting text from PDF…"}
                {stage === "done" && "Done"}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
