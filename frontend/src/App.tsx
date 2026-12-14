import { useCallback, useEffect, useRef, useState } from "react";

import { Navbar } from "@/components/Navbar";
import { UploadDialog } from "@/components/UploadDialog";
import { AnalysisTheater } from "@/components/AnalysisTheater";
import { ResultsView } from "@/components/ResultsView";
import { HomeView } from "@/components/sections/HomeView";
import { SiteFooter } from "@/components/SiteFooter";
import { ConsentNotice } from "@/components/ConsentNotice";
import { useSeo } from "@/lib/seo";
import { trackEvent } from "@/lib/analytics";
import {
  API_BASE_URL,
  sendFiles,
  validateAnalysis,
  type Analysis,
  type JobDescription,
} from "@/lib/analysis";

type View = "home" | "processing" | "results";
type Status = "running" | "ready" | "error";

export default function App() {
  const [view, setView] = useState<View>("home");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [description, setDescription] = useState<JobDescription | null>(null);
  const jdName = typeof description === "string" ? "Pasted job description" : description?.name;
  const [uploadProgress, setUploadProgress] = useState<number | null>(0);
  const [status, setStatus] = useState<Status>("running");
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [attempt, setAttempt] = useState(0);

  const requestToken = useRef(0);
  const startedAt = useRef(0);

  useSeo({
    title:
      view === "home"
        ? "SkillSync — Résumé & Job Description Alignment Report"
        : view === "processing"
          ? "Analysing documents · SkillSync"
          : "Your alignment report · SkillSync",
    description:
      view === "results"
        ? "Your SkillSync alignment report: matched skills, missing requirements and the reasoning behind the score."
        : "SkillSync compares your résumé with a specific job description and returns an evidence-based alignment score, matched skills, missing requirements and a practical improvement plan.",
    path: "/",
    noindex: view !== "home",
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [view]);

  const openAssessment = useCallback(() => {
    requestToken.current += 1;
    setView("home");
    setDialogError(null);
    setError(null);
    setStatus("running");
    setUploadProgress(0);
    setDialogOpen(true);
    trackEvent("assessment_dialog_open");
  }, []);

  const startAnalysis = (resume: File, jd: JobDescription) => {
    if (!API_BASE_URL) {
      setDialogError(
        "The analysis API is not configured. Add VITE_API_BASE_URL to the frontend environment and restart.",
      );
      return;
    }

    const token = requestToken.current + 1;
    requestToken.current = token;
    startedAt.current = performance.now();

    setResumeFile(resume);
    setDescription(jd);
    setDialogOpen(false);
    setDialogError(null);
    setAnalysis(null);
    setError(null);
    setElapsedMs(0);
    setStatus("running");
    setUploadProgress(0);
    setAttempt((value) => value + 1);
    setView("processing");

    trackEvent("assessment_started", {
      resume_type: resume.name.split(".").pop()?.toLowerCase() ?? "unknown",
      jd_type: typeof jd === "string" ? "text" : jd.name.split(".").pop()?.toLowerCase() ?? "unknown",
    });

    sendFiles(
      resume,
      jd,
      (progress) => {
        if (token === requestToken.current) setUploadProgress(progress);
      },
      () => {
        if (token === requestToken.current) setUploadProgress(100);
      },
    )
      .then((response) => {
        if (token !== requestToken.current) return;
        const validated = validateAnalysis(response);
        setAnalysis(validated);
        setElapsedMs(performance.now() - startedAt.current);
        setStatus("ready");
        trackEvent("assessment_completed", { score: validated.score });
      })
      .catch((cause: unknown) => {
        if (token !== requestToken.current) return;
        const message =
          cause instanceof Error ? cause.message : "An unexpected error occurred.";
        setError(message);
        setStatus("error");
        trackEvent("assessment_failed", { reason: message.slice(0, 80) });
      });
  };

  const retry = () => {
    if (!resumeFile || !description) {
      openAssessment();
      return;
    }
    trackEvent("assessment_retry");
    startAnalysis(resumeFile, description);
  };

  const cancel = () => {
    requestToken.current += 1;
    setView("home");
    setStatus("running");
    setError(null);
    setUploadProgress(0);
    trackEvent("assessment_cancelled");
  };

  const completeAnalysis = useCallback(() => {
    if (!analysis) return;
    setView("results");
    trackEvent("report_viewed", { score: analysis.score });
  }, [analysis]);

  const goHome = useCallback(() => {
    setView("home");
  }, []);

  return (
    <div className="app-shell">
      <div className="app-grain" aria-hidden="true" />

      <Navbar
        activeView={view}
        onStartAssessment={openAssessment}
        onHome={goHome}
      />

      {view === "home" && (
        <div key="home" className="fade-in">
          <HomeView onStartAssessment={openAssessment} />
          <SiteFooter onStartAssessment={openAssessment} />
        </div>
      )}

      {view === "processing" && resumeFile && jdName && (
        <AnalysisTheater
          key={`theater-${attempt}-${status === "error" ? "error" : "live"}`}
          resumeName={resumeFile.name}
          jdName={jdName}
          uploadProgress={uploadProgress}
          status={status}
          error={error}
          onComplete={completeAnalysis}
          onRetry={retry}
          onCancel={cancel}
        />
      )}

      {view === "results" && analysis && resumeFile && jdName && (
        <ResultsView
          analysis={analysis}
          resumeName={resumeFile.name}
          jdName={jdName}
          elapsedMs={elapsedMs}
          onNewAssessment={openAssessment}
        />
      )}

      <UploadDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (open) setDialogError(null);
        }}
        onAnalyze={startAnalysis}
        error={dialogError}
      />

      <ConsentNotice />
    </div>
  );
}
