export const BRAND = {
  name: "SkillSync",
  tagline: "Résumé intelligence, grounded in the role.",
  description:
    "SkillSync compares a résumé with a specific job description and returns an evidence-based alignment report: what matches, what is missing, why the score was given and what to improve next.",
  formats: ["PDF", "DOCX", "MD", "TXT"],
  maxFileSizeMb: 10,
} as const;

export const NAV_LINKS = [
  { label: "Overview", href: "#overview" },
  { label: "Workflow", href: "#workflow" },
  { label: "The report", href: "#report" },
  { label: "FAQ", href: "#faq" },
] as const;

export const ANALYSIS_DIMENSIONS = [
  {
    index: "01",
    title: "Relevant skills",
    detail: "Capabilities the résumé states that the role actually asks for.",
    tag: "Compare",
  },
  {
    index: "02",
    title: "Supporting evidence",
    detail: "Projects, scope and outcomes behind each claim — not keyword density.",
    tag: "Review",
  },
  {
    index: "03",
    title: "Missing requirements",
    detail: "Role requirements the document does not clearly support.",
    tag: "Identify",
  },
  {
    index: "04",
    title: "Actionable direction",
    detail: "Specific edits and skill gaps worth closing before you apply.",
    tag: "Improve",
  },
] as const;

export const WORKFLOW_STEPS = [
  {
    number: "01",
    title: "Upload the two documents",
    short: "Upload",
    description:
      "Choose the résumé you are sending and the exact job description you are targeting. Format, size and empty files are validated in the browser first.",
    output: "Validated files",
    icon: "upload",
  },
  {
    number: "02",
    title: "Extract readable text",
    short: "Extract",
    description:
      "The service reads the PDF or DOCX structure — including tables — and reduces both documents to clean text before any comparison begins.",
    output: "Plain text",
    icon: "file-text",
  },
  {
    number: "03",
    title: "Compare against the role",
    short: "Compare",
    description:
      "Requirements are matched to evidence in the résumé. Claims without support are not credited, so the result reflects what the document demonstrates.",
    output: "Evidence map",
    icon: "scan",
  },
  {
    number: "04",
    title: "Compose the report",
    short: "Report",
    description:
      "You receive a scored alignment report with matched skills, missing requirements, reasoning and a practical plan for the next application.",
    output: "Structured report",
    icon: "report",
  },
] as const;

export const FAQS = [
  {
    question: "How is the alignment score calculated?",
    answer:
      "The model compares evidence in your résumé with the requirements in the job description, then weights the overlap. Keywords without supporting evidence are not credited, so the score reflects what the document actually demonstrates.",
  },
  {
    question: "Which file formats can I upload?",
    answer:
      "PDF, DOCX, Markdown and TXT files up to 10 MB each. The backend extracts text from the documents to run the comparison.",
  },
  {
    question: "Are my documents stored?",
    answer:
      "SkillSync does not keep a copy of your files. Documents are read to extract text for the analysis request and are not saved to an account or a database.",
  },
  {
    question: "Is the score a hiring prediction?",
    answer:
      "No. It is a structured estimate of alignment between two documents, not a probability of being hired. Final hiring decisions belong to people.",
  },
  {
    question: "What makes a strong input pair?",
    answer:
      "Use the résumé you would actually submit and the full job posting for one specific role — not a generic summary. Specific inputs produce specific gaps and more useful recommendations.",
  },
] as const;

export const SITE_URL = (
  (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/+$/, "") ||
  (typeof window !== "undefined" ? window.location.origin : "https://skillsync.app")
).replace(/\/+$/, "");
