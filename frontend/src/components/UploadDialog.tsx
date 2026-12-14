import { useId, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { FileText, TriangleAlert, Upload, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  ACCEPTED_EXTENSIONS,
  ACCEPTED_LABEL,
  MAX_FILE_SIZE,
  MAX_JD_CHARS,
  type JobDescription,
  formatBytes,
  getFileError,
} from "@/lib/analysis";
import { BRAND } from "@/lib/brand";
import { trackEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

type UploadDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAnalyze: (resume: File, jd: JobDescription) => void;
  error: string | null;
};

export function UploadDialog({ open, onOpenChange, onAnalyze, error }: UploadDialogProps) {
  const [resume, setResume] = useState<File | null>(null);
  const [jdFile, setJdFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"file" | "text">("file");
  const [draft, setDraft] = useState("");
  const jd = mode === "file" ? jdFile : draft.trim();
  const count = Array.from(draft.trim()).length;
  const tooLong = mode === "text" && count > MAX_JD_CHARS;
  const [resumeError, setResumeError] = useState<string | null>(null);
  const [jdError, setJdError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const updateFile = (key: "resume" | "jd", file: File | null) => {
    const issue = file ? getFileError(file) : null;
    if (key === "resume") {
      setResume(issue ? null : file);
      setResumeError(issue);
    } else {
      setJdFile(issue ? null : file);
      setJdError(issue);
    }
    setFormError(null);
    if (file && !issue) {
      trackEvent("file_selected", { slot: key, type: file.type || "unknown" });
    }
  };

  const submit = () => {
    if (!resume || !jd) {
      setFormError("Add both a résumé and a job description to continue.");
      return;
    }

    const resumeIssue = getFileError(resume);
    if (tooLong) return;
    const jdIssue = typeof jd === "string" ? null : getFileError(jd);
    setResumeError(resumeIssue);
    setJdError(jdIssue);
    if (resumeIssue || jdIssue) return;

    onAnalyze(resume, jd);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay fixed inset-0 z-[70] bg-black/70 backdrop-blur-[6px]" />
        <Dialog.Content className="modal-center fixed left-1/2 top-1/2 z-[71] max-h-[92vh] w-[min(94vw,700px)] overflow-y-auto rounded-[24px] border border-white/[0.1] bg-[linear-gradient(170deg,#0b1019,#060910_60%)] shadow-[0_60px_140px_-50px_rgba(0,0,0,0.95)] focus:outline-none">
          <div className="relative border-b border-white/[0.08] px-5 py-5 sm:px-7 sm:py-6">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
            <div className="flex items-start justify-between gap-5">
              <div>
                <p className="eyebrow">New assessment</p>
                <Dialog.Title className="mt-3 text-[22px] font-medium tracking-[-0.03em] text-foreground sm:text-2xl">
                  Add your résumé and job description.
                </Dialog.Title>
                <Dialog.Description className="mt-2 max-w-[52ch] text-[13px] leading-6 text-muted-foreground">
                  Upload your résumé, then attach the job posting or paste its text.
                </Dialog.Description>
              </div>
              <Dialog.Close
                className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-muted-foreground transition-colors hover:text-foreground"
                aria-label="Close dialog"
              >
                <X className="size-4" />
              </Dialog.Close>
            </div>
          </div>

          <div className="space-y-3 px-5 py-5 sm:px-7 sm:py-6">
            <FileField
              label="Candidate résumé"
              hint="The latest version of your résumé."
              file={resume}
              error={resumeError}
              onFileChange={(file) => updateFile("resume", file)}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <span className="text-[13.5px] font-medium text-foreground">Job description</span>
              <div
                role="group"
                aria-label="Job description input"
                className="flex rounded-xl border border-white/10 bg-black/25 p-1"
              >
                {(["file", "text"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={mode === option}
                    onClick={() => {
                      setMode(option);
                      setFormError(null);
                    }}
                    className={cn(
                      "rounded-lg px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary",
                      mode === option
                        ? "bg-primary/15 text-primary"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option === "file" ? "Upload file" : "Paste text"}
                  </button>
                ))}
              </div>
            </div>
            {mode === "file" ? (
              <FileField
                label="Role posting"
                hint="The posting or role requirements you are targeting."
                file={jdFile}
                error={jdError}
                onFileChange={(file) => updateFile("jd", file)}
              />
            ) : (
              <div className="space-y-2">
                <textarea
                  aria-label="Job description"
                  aria-describedby="jd-count"
                  aria-invalid={tooLong}
                  placeholder="Paste the full posting, including responsibilities and requirements…"
                  value={draft}
                  onChange={(event) => {
                    setDraft(event.target.value);
                    setFormError(null);
                  }}
                  className="block min-h-36 w-full resize-y rounded-[16px] border border-white/12 bg-white/[0.02] p-4 text-base leading-6 text-foreground transition-colors placeholder:text-muted-foreground/70 hover:border-white/20 focus:border-primary/70 focus:outline-none focus:ring-2 focus:ring-primary/15 aria-invalid:border-rose/60 sm:text-sm"
                />
                <p id="jd-count" className={cn("text-right text-xs tabular-nums", tooLong ? "text-rose" : "text-muted-foreground")}>
                  {tooLong && <span role="alert">Shorten the description to continue. </span>}
                  {count.toLocaleString()} / {MAX_JD_CHARS.toLocaleString()} characters
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground/70">
              {BRAND.formats.map((format) => (
                <span key={format}>{format}</span>
              ))}
              <span className="text-muted-foreground/40">·</span>
              <span>{MAX_FILE_SIZE / (1024 * 1024)} MB max each</span>
            </div>

            {(formError || error) && (
              <div
                className="flex items-start gap-3 rounded-xl border border-rose/30 bg-rose/[0.06] px-4 py-3 text-[13px] leading-6 text-rose"
                role="alert"
              >
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                <span>{formError || error}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-white/[0.08] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <p className="max-w-[34ch] text-[11px] leading-5 text-muted-foreground/70">
              SkillSync sends your inputs for analysis without saving a copy.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Dialog.Close asChild>
                <Button type="button" variant="ghost">
                  Cancel
                </Button>
              </Dialog.Close>
              <Button type="button" onClick={submit} disabled={!resume || !jd || tooLong}>
                Run assessment
              </Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type FileFieldProps = {
  label: string;
  hint: string;
  file: File | null;
  error: string | null;
  onFileChange: (file: File | null) => void;
};

function FileField({ label, hint, file, error, onFileChange }: FileFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const fieldId = useId();

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    const next = event.target.files?.[0];
    if (next) onFileChange(next);
    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const next = event.dataTransfer.files?.[0];
    if (next) onFileChange(next);
  };

  return (
    <div
      className={cn(
        "rounded-[16px] border border-dashed p-4 transition-colors duration-200 sm:p-5",
        dragging
          ? "border-primary/70 bg-primary/[0.06]"
          : "border-white/12 bg-white/[0.02] hover:border-white/20",
        error && "border-rose/50",
      )}
      onDragEnter={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={handleDrop}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13.5px] font-medium text-foreground">{label}</p>
          <p className="mt-1 text-[12px] leading-5 text-muted-foreground">{hint}</p>
        </div>
        <input
          ref={inputRef}
          id={fieldId}
          type="file"
          accept={ACCEPTED_EXTENSIONS.join(",")}
          onChange={handleInput}
          className="sr-only"
          aria-label={`Choose ${label.toLowerCase()} file`}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          className="shrink-0"
        >
          <Upload className="size-3.5" />
          {file ? "Replace" : "Choose file"}
        </Button>
      </div>

      {file ? (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/[0.08] bg-black/25 px-3 py-2.5">
          <FileText className="size-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-medium text-foreground">{file.name}</p>
            <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">
              {formatBytes(file.size)} · ready
            </p>
          </div>
          <button
            type="button"
            onClick={() => onFileChange(null)}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
            aria-label={`Remove ${label}`}
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : (
        <p className="mt-3 border-t border-dashed border-white/[0.08] pt-2.5 text-[11px] text-muted-foreground/60">
          Drag a file here, or choose one from your device. {ACCEPTED_LABEL}.
        </p>
      )}

      {error && (
        <p className="mt-2.5 text-[11.5px] font-medium text-rose" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
