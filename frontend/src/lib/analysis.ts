export type Analysis = {
  score: number;
  skills_matched: string;
  skills_missing: string;
  improvements: string;
  reason: string;
};

export type ApiError = {
  detail?: string | { msg?: string }[];
  message?: string;
};

export const ACCEPTED_EXTENSIONS = [".pdf", ".docx", ".md", ".txt"];
export const ACCEPTED_LABEL = "PDF, DOCX, MD, or TXT";
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const REQUEST_TIMEOUT_MS = 180_000;
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

export function getFileError(file: File): string | null {
  const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();

  if (!ACCEPTED_EXTENSIONS.includes(extension)) {
    return `Use a ${ACCEPTED_LABEL} file.`;
  }
  if (file.size === 0) {
    return "This file is empty. Choose another file.";
  }
  if (file.size > MAX_FILE_SIZE) {
    return "File size must be 10 MB or less.";
  }
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateAnalysis(value: unknown): Analysis {
  if (!value || typeof value !== "object") {
    throw new Error("The analysis service returned an empty or invalid response.");
  }

  const candidate = value as Record<string, unknown>;
  const score = Number(candidate.score);
  const textFields: (keyof Omit<Analysis, "score">)[] = [
    "skills_matched",
    "skills_missing",
    "improvements",
    "reason",
  ];

  if (!Number.isFinite(score) || score < 0 || score > 100) {
    throw new Error("The analysis service returned a score outside the 0–100 range.");
  }

  for (const field of textFields) {
    if (typeof candidate[field] !== "string") {
      throw new Error(`The analysis service omitted the "${field}" field.`);
    }
  }

  return {
    score: Math.round(score),
    skills_matched: candidate.skills_matched as string,
    skills_missing: candidate.skills_missing as string,
    improvements: candidate.improvements as string,
    reason: candidate.reason as string,
  };
}

export function getApiError(status: number, responseText: string): string {
  let payload: ApiError | null = null;

  try {
    payload = JSON.parse(responseText) as ApiError;
  } catch {
    // The backend may answer with plain text or an HTML error page.
  }

  if (typeof payload?.detail === "string") return payload.detail;
  if (Array.isArray(payload?.detail) && payload.detail.length > 0) {
    return payload.detail.map((item) => item.msg || "Invalid request").join("; ");
  }
  if (payload?.message) return payload.message;

  if (status === 404) return "The upload endpoint was not found. Confirm that the backend exposes POST /upload.";
  if (status === 413) return "The server rejected the upload because the request is too large.";
  if (status >= 500) return "The analysis service could not complete this report. Try again in a moment.";
  return `The analysis service returned HTTP ${status}. Check the documents and try again.`;
}

export function sendFiles(
  resume: File,
  jd: File,
  onProgress: (percentage: number | null) => void,
  onUploadComplete: () => void,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();

    formData.append("resume", resume);
    formData.append("jd", jd);

    xhr.open("POST", `${API_BASE_URL}/upload`);
    xhr.timeout = REQUEST_TIMEOUT_MS;

    xhr.upload.onprogress = (event) => {
      onProgress(event.lengthComputable ? Math.round((event.loaded / event.total) * 100) : null);
    };

    xhr.upload.onload = () => {
      onProgress(100);
      onUploadComplete();
    };

    xhr.onload = () => {
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(getApiError(xhr.status, xhr.responseText)));
        return;
      }

      try {
        resolve(JSON.parse(xhr.responseText) as unknown);
      } catch {
        reject(new Error("The analysis service returned a response that was not valid JSON."));
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Could not reach the analysis service. Confirm that the API is running and allows this origin.",
        ),
      );
    };

    xhr.ontimeout = () => {
      reject(new Error("The analysis timed out after three minutes. Try again or check the API logs."));
    };

    xhr.onabort = () => reject(new Error("The upload was cancelled."));
    xhr.send(formData);
  });
}

/** Splits a model-written list into individual, presentable items. */
export function parseList(value: string, limit = 14): string[] {
  const items = value
    .split(/[,;\n•·|]+/)
    .map((item) =>
      item
        .replace(/^[\s\-–—*\d.)]+/, "")
        .replace(/[.:]\s*$/, "")
        .trim(),
    )
    .filter((item) => item.length > 1 && item.length < 120);

  const unique = Array.from(new Set(items.map((item) => item)));
  return unique.slice(0, limit);
}

export function scoreVerdict(score: number): { label: string; note: string; tone: "strong" | "partial" | "limited" | "low" } {
  if (score >= 80) {
    return {
      label: "Strong alignment",
      note: "The document already evidences most of what this role asks for.",
      tone: "strong",
    };
  }
  if (score >= 60) {
    return {
      label: "Partial alignment",
      note: "A credible fit with a few requirements that need clearer evidence.",
      tone: "partial",
    };
  }
  if (score >= 40) {
    return {
      label: "Limited alignment",
      note: "Parts of the role are supported; several core requirements are not.",
      tone: "limited",
    };
  }
  return {
    label: "Low alignment",
    note: "The résumé reads as a weak match for this specific description.",
    tone: "low",
  };
}
