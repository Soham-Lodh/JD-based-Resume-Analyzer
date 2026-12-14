# SkillSync — AI-Powered Resume & Job Description Alignment Analyzer

SkillSync is a full-stack application that evaluates a candidate's resume against a **specific job description** and turns the comparison into a structured, evidence-focused report. Instead of returning a generic resume score, it highlights the skills the resume supports, the role requirements it does not clearly demonstrate, the reasoning behind the assessment, and practical improvements to consider before applying.

The application combines a React and TypeScript interface with a Python FastAPI service and a Groq-hosted large language model. It is designed as a **career decision-support tool**: its score is an AI-generated estimate of document alignment, not a hiring probability, an official ATS score, or a guarantee of an interview.

[![Live Demo](https://img.shields.io/badge/Live-Demo-brightgreen?style=for-the-badge)](https://resume-jd-analysis.vercel.app/)

---

## Table of contents

- [What SkillSync does](#what-skillsync-does)
- [Key features](#key-features)
- [How it works](#how-it-works)
- [The analysis report](#the-analysis-report)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [API reference](#api-reference)
- [Available frontend scripts](#available-frontend-scripts)
- [Privacy and data handling](#privacy-and-data-handling)
- [Implementation notes and limitations](#implementation-notes-and-limitations)
- [License](#license)

---

## What SkillSync does

A resume is only useful in the context of the role it is targeting. SkillSync lets a user submit two documents:

1. **A candidate resume** — the version the candidate intends to use.
2. **A job description** — the full description for one specific position.

The backend extracts readable text from both documents and sends the pair to an AI model with instructions to evaluate the candidate against the role. The model is asked to distinguish demonstrated experience from unsupported keyword mentions, identify matching and missing skills, explain its assessment, and recommend improvements.

The result is presented in a dedicated dashboard rather than as an unstructured block of generated text.

## Key features

- **Targeted resume comparison:** evaluates one resume against one particular job description at a time.
- **Multiple document formats:** accepts PDF, DOCX, Markdown (`.md`), and plain-text (`.txt`) files.
- **File validation:** the browser checks file type, empty files, and a maximum size of 10 MB per file before submission.
- **Drag-and-drop upload:** users can choose files through the file picker or drop them into separate resume and job-description upload areas.
- **Evidence-oriented evaluation:** the model is instructed not to award credit for keywords that are not supported by the resume's experience or project evidence.
- **Alignment score:** displays a model-generated score from 0 to 100, with a descriptive verdict.
- **Skills gap analysis:** presents matched skills and missing or insufficiently evidenced requirements separately.
- **Reasoning and recommendations:** displays the model's explanation and a practical improvement plan.
- **Structured output:** allows users to inspect and copy the raw JSON returned by the API.
- **Request feedback and recovery:** shows upload progress, an animated processing experience, elapsed time, error details, and retry controls.
- **Responsive interface:** includes desktop and mobile navigation, animated report components, and reduced-motion support.
- **Search and sharing metadata:** includes dynamic page metadata, canonical URLs, Open Graph and Twitter metadata, Schema.org structured data, a sitemap, and a web manifest.
- **Optional analytics:** includes Google Analytics 4 integration with a consent state that defaults to denied.

---

## How it works

The application follows a straightforward document-processing and analysis pipeline.

### 1. Select and validate the documents

The user opens the assessment dialog and provides a resume and a job description. The interface accepts `.pdf`, `.docx`, `.md`, and `.txt` extensions, and checks that each file is non-empty and no larger than 10 MB. The résumé must be a file. Users can upload the job description or paste up to 14,000 characters, matching the role parser’s input limit.

### 2. Send the inputs to the API

The frontend creates a `FormData` request with these multipart fields:

- `resume` (file)
- Either `jd` (file) or `jd_text` (plain text)

It sends the request to the configured FastAPI service using `POST /upload`. The frontend uses `XMLHttpRequest` so it can report actual file-transfer progress, and sets a three-minute request timeout.

### 3. Extract text in the backend

The FastAPI endpoint checks the file extensions and reads the uploaded content. Text extraction depends on the format:

| Format | Extraction method |
| --- | --- |
| PDF | `PyMuPDF` reads pages and extracts their available text. |
| DOCX | `python-docx` extracts paragraph text and table-cell content. |
| MD | Decodes the file as UTF-8 text. |
| TXT | Decodes the file as UTF-8 text. |

If a file is empty, unsupported, unreadable, or produces no text, the API returns an error rather than continuing with an empty analysis.

### 4. Ask the language model to evaluate the pair

The extracted job description and resume text are passed to the `analyze()` function in `backend/helper.py`. The function builds a system prompt that frames the model as a strict recruiter and ATS evaluator, and asks it to:

- compare the candidate's skills with the job requirements;
- identify matched and missing skills;
- assess the candidate on a scale from 0 to 100;
- recommend improvements;
- explain the reasoning behind the assessment;
- consider suspicious claims and inconsistencies; and
- avoid crediting unsupported keywords.

The application calls the Groq API through the Groq Python SDK, using the `openai/gpt-oss-120b` model identifier. It requests a JSON-object response, uses a temperature of `0.3`, and allows up to `4096` response tokens.

### 5. Validate the response

The model response is parsed as JSON and validated against a Pydantic `Analysis` model. The schema requires:

| Field | Type | Meaning |
| --- | --- | --- |
| `score` | Integer, 0–100 | Overall resume-to-role alignment estimate. |
| `skills_matched` | String | Skills and requirements identified as supported by the resume. |
| `skills_missing` | String | Skills or requirements not clearly supported by the resume. |
| `improvements` | String | Suggested resume or capability improvements. |
| `reason` | String | Explanation of the assessment. |

The FastAPI endpoint returns this validated object to the frontend. The frontend performs its own response checks before rendering the report.

### 6. Present the report

After the response is received and validated, the interface transitions from the processing view to the results dashboard. It displays the score, verdict, matched and missing skills, reasoning, improvement plan, and machine-readable JSON. Users can copy the JSON or start a new assessment.

### High-level flow

```mermaid
flowchart TD
    A[User selects resume and job description] --> B[Frontend validates file type, size and emptiness]
    B --> C[POST /upload using multipart FormData]
    C --> D[FastAPI validates and reads uploaded files]
    D --> E[Extract text from PDF, DOCX, MD or TXT]
    E --> F[Build analysis prompt]
    F --> G[Groq API: openai/gpt-oss-120b]
    G --> H[Parse JSON response]
    H --> I[Pydantic validates Analysis schema]
    I --> J[Return structured JSON to frontend]
    J --> K[Validate response and render results dashboard]
```

---

## The analysis report

The results page is organized around four primary report sections:

### 1. Alignment score

A circular score display presents the model-generated score out of 100. The interface also assigns a descriptive verdict:

| Score range | Verdict |
| --- | --- |
| 80–100 | Strong alignment |
| 60–79 | Partial alignment |
| 40–59 | Limited alignment |
| 0–39 | Low alignment |

These labels are presentation rules in the frontend. The underlying score itself is produced by the language model; the repository does not implement a separate deterministic ATS scoring formula.

### 2. Matched skills

The report lists skills and requirements that the model considers supported by the resume. When the model returns a list-like string, the frontend separates the items and displays them as individual tags.

### 3. Missing requirements

The report separately identifies role requirements that the resume does not clearly evidence. This helps users distinguish a genuine experience gap from a claim that may simply need clearer wording or supporting detail.

### 4. Reasoning and improvement plan

The report includes the model's explanation of the assessment and suggestions for improving the resume or addressing relevant gaps. The raw response can also be expanded and copied as formatted JSON.

The dashboard calculates a **listed-item coverage indicator** from the parsed matched and missing items. This is a visual summary of the returned lists, not a second independently generated score.

---

## Architecture

SkillSync is split into two independently runnable applications:

### Frontend

The frontend is a single-page React application. `App.tsx` manages the main application states: home, processing, and results. It coordinates file selection, API requests, loading and error states, and navigation between the views.

The interface is divided into reusable components for the upload dialog, processing experience, score display, report cards, navigation, FAQ, and landing-page sections. Shared analysis helpers handle client-side file checks, response validation, API error messages, list parsing, and score labels.

### Backend

The backend is a FastAPI service. Its `/upload` endpoint receives both documents, extracts their text, and calls the analysis helper. Since the Groq SDK call is synchronous, the endpoint runs it in Starlette's thread pool rather than directly blocking the asynchronous request handler.

Pydantic defines the response contract, while FastAPI uses that model as the endpoint's response model. The backend does not include a database, user-account system, or application-level file repository.

### Request lifecycle and processing UI

The interface reports actual upload-transfer progress. While the API request is running, it also displays a five-stage animated processing experience and elapsed time. Those named stages are frontend presentation states; the backend does not stream individual analysis-stage events to the browser.

---

## Technology stack

The principal technologies and libraries used in the project are:

**Python, FastAPI, Uvicorn, Starlette, Groq Python SDK, Groq API, `openai/gpt-oss-120b`, Pydantic v2, PyMuPDF, python-docx, python-dotenv, python-multipart, React 19, TypeScript, JavaScript, Vite, Tailwind CSS v4, Framer Motion, Radix UI, Lucide React, class-variance-authority, clsx, tailwind-merge, HTML5, CSS3, XMLHttpRequest, FormData, Google Analytics 4 (optional), ESLint, npm, Schema.org JSON-LD**

### Notable libraries and their roles

| Technology | Role in the project |
| --- | --- |
| React 19 | Component-based frontend and application state. |
| TypeScript | Typed frontend components, API contracts, and utility functions. |
| Vite | Frontend development server and production build. |
| Tailwind CSS v4 | Styling system and design tokens. |
| Framer Motion | Reveal transitions and motion-enhanced interface elements. |
| Radix UI | Accessible dialog, label, switch, and tooltip primitives. |
| FastAPI | Backend HTTP API and multipart upload endpoint. |
| Uvicorn | ASGI server used to run the API. |
| Groq SDK and API | Sends the resume and job-description text to the configured language model. |
| `openai/gpt-oss-120b` | Language model used to generate the structured assessment. |
| Pydantic v2 | Defines and validates the model response schema. |
| PyMuPDF | Extracts available text from PDF pages. |
| python-docx | Extracts paragraphs and tables from DOCX files. |
| python-dotenv | Loads the backend API key from environment configuration. |
| python-multipart | Supports multipart file uploads in FastAPI. |
| Google Analytics 4 | Optional, consent-aware usage analytics. |

---

## Project structure

```text
soham-lodh-jd-based-resume-analyzer/
├── README.md
├── LICENSE
├── backend/
│   ├── helper.py                  # Groq model call, prompt, and Pydantic response model
│   ├── main.py                    # FastAPI app, CORS, extraction, and /upload endpoint
│   └── requirements.txt           # Pinned Python dependencies
└── frontend/
    ├── README.md
    ├── package.json               # Frontend dependencies and scripts
    ├── components.json            # shadcn-compatible component configuration
    ├── vite.config.ts             # Vite, React, Tailwind, and path alias setup
    ├── .env.example               # Frontend environment variable template
    ├── public/
    │   ├── robots.txt
    │   ├── site.webmanifest
    │   └── sitemap.xml
    └── src/
        ├── App.tsx                # Main application state and view orchestration
        ├── index.css              # Global styles, theme tokens, and animations
        ├── main.tsx               # React entry point and analytics initialization
        ├── components/
        │   ├── AnalysisTheater.tsx
        │   ├── ConsentNotice.tsx
        │   ├── Navbar.tsx
        │   ├── ResultsView.tsx
        │   ├── Reveal.tsx
        │   ├── ScoreDial.tsx
        │   ├── SiteFooter.tsx
        │   ├── UploadDialog.tsx
        │   ├── sections/
        │   │   ├── CtaSection.tsx
        │   │   ├── FaqSection.tsx
        │   │   ├── HeroSection.tsx
        │   │   ├── HomeView.tsx
        │   │   ├── ReportSection.tsx
        │   │   └── WorkflowSection.tsx
        │   └── ui/                 # Reusable interface primitives
        ├── hooks/
        │   └── use-prefers-reduced-motion.ts
        └── lib/
            ├── analysis.ts         # Upload, validation, parsing, and score helpers
            ├── analytics.ts       # Consent and analytics event tracking
            ├── brand.ts            # Brand copy, workflow data, and FAQ content
            ├── seo.ts              # Dynamic metadata and page-view tracking
            └── utils.ts            # Shared class-name utility
```

---

## Getting started

Run the backend and frontend in separate terminals.

### Prerequisites

- Python installed and available from the command line.
- Node.js and npm installed.
- A Groq API key with access to the configured model.

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd soham-lodh-jd-based-resume-analyzer
```

Replace `<your-repository-url>` with the URL of your GitHub repository.

### 2. Configure and run the backend

Move into the backend directory:

```bash
cd backend
```

Create and activate a virtual environment.

**macOS / Linux**

```bash
python -m venv .venv
source .venv/bin/activate
```

**Windows PowerShell**

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
```

Install the pinned Python dependencies:

```bash
pip install -r requirements.txt
```

Create a file named `.env` inside `backend/` and add your Groq API keys. The analysis
runs three model passes, so each pass can use its own key — every Groq key has a
separate tokens-per-minute budget, which keeps the free tier from rate-limiting a
single run:

```env
# Pass 1 — role extraction
GROQ_API_KEY_JOB=your_first_groq_api_key
# Pass 2 — résumé extraction
GROQ_API_KEY_RESUME=your_second_groq_api_key
# Pass 3 — evidence comparison
GROQ_API_KEY_COMPARE=your_third_groq_api_key

# Optional fallback used by any pass whose key above is empty.
GROQ_API_KEY=
```

`backend/.env.example` lists the same variables. One key still works for all three
passes (set only `GROQ_API_KEY`), but separate keys avoid the free-tier per-minute
token limit.

Start the API from the `backend/` directory:

```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The backend will be available at `http://127.0.0.1:8000`.

FastAPI's interactive API documentation is available at:

- Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

### 3. Configure and run the frontend

Open a second terminal and move into the frontend directory from the repository root:

```bash
cd frontend
```

Install the npm dependencies:

```bash
npm install
```

Create the local environment file from the supplied template.

**macOS / Linux**

```bash
cp .env.example .env
```

**Windows PowerShell**

```powershell
Copy-Item .env.example .env
```

Set the API base URL in `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_SITE_URL=https://skillsync.app
VITE_GA_MEASUREMENT_ID=
```

`VITE_GA_MEASUREMENT_ID` is optional. Leave it empty to disable the analytics integration. Set `VITE_SITE_URL` to the canonical public URL you intend to use in production.

Start the Vite development server:

```bash
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`.

> **Important:** Keep the backend running while using the frontend. The frontend sends its requests to the origin configured by `VITE_API_BASE_URL`.

---

## Environment variables

### Backend

| Variable | Required | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY_JOB` | No | Key for pass 1, role extraction. |
| `GROQ_API_KEY_RESUME` | No | Key for pass 2, résumé extraction. |
| `GROQ_API_KEY_COMPARE` | No | Key for pass 3, evidence comparison. |
| `GROQ_API_KEY` | Fallback | Used by any pass whose own key is empty. Set this alone to run all three passes on one key. |
| `GROQ_MODEL` | No | Model override. Defaults to `openai/gpt-oss-120b`. |

Keep these values on the backend and never expose them through a `VITE_` variable.

### Frontend

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Yes | Base URL of the FastAPI service. The frontend appends `/upload` when submitting documents. |
| `VITE_SITE_URL` | No | Canonical site origin used for SEO metadata and analytics page paths. |
| `VITE_GA_MEASUREMENT_ID` | No | Google Analytics 4 measurement ID. Leave blank to disable analytics. |

Vite exposes variables prefixed with `VITE_` to browser-side code. Do not put private API keys or other secrets in frontend environment variables.

---

## API reference

### `GET /`

Returns a basic service status response.

**Example response**

```json
{
  "service": "SkillSync API",
  "status": "running"
}
```

### `POST /upload`

Accepts the resume and job description as multipart form-data.

**Form fields**

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `resume` | File | Yes | Candidate resume. |
| `jd` | File | If no `jd_text` | Job description for the target role. |
| `jd_text` | Text | If no `jd` | Nonblank job description, up to 14,000 characters. |

Send exactly one JD source. For pasted text, replace the last line of the example with `--form-string "jd_text=Seeking a backend engineer with Python and SQL experience."`.

**Supported extensions:** `.pdf`, `.docx`, `.md`, `.txt`.

**Example request**

```bash
curl -X POST "http://127.0.0.1:8000/upload" \
  -F "resume=@./samples/resume.pdf" \
  -F "jd=@./samples/job-description.pdf"
```

**Example response shape**

```json
{
  "score": 76,
  "skills_matched": "Python, FastAPI, REST APIs, SQL",
  "skills_missing": "Kubernetes, cloud deployment, CI/CD",
  "improvements": "Add measurable outcomes to relevant projects. Make deployment experience clearer.",
  "reason": "The resume demonstrates several relevant backend skills, but some role requirements are not supported with specific examples."
}
```

The values above are illustrative. Actual results depend on the two documents and the language model response.

**Error handling**

- `400 Bad Request`: unsupported extension, empty file, no readable text, or a document-processing error.
- `500 Internal Server Error`: model request, JSON parsing, or analysis validation fails.

FastAPI also validates that both multipart fields are present.

---

## Available frontend scripts

Run these commands from `frontend/`.

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite development server. |
| `npm run build` | Runs TypeScript project checks and creates the production build. |
| `npm run lint` | Runs ESLint across the frontend project. |
| `npm run preview` | Serves the production build locally for preview. |

The production build is generated in the frontend's Vite output directory (`dist/`).

---

## Privacy and data handling

The repository does not implement user accounts, a database, or permanent application-level document storage. The backend reads the uploaded files to extract text and uses that text to generate the assessment.

**Important third-party processing detail:** the extracted resume and job-description text is sent to the Groq API as part of the model request. Do not upload documents containing information you are not comfortable submitting to that external service. Review the relevant provider terms and data-handling policies before using the application with real candidate information.

The optional analytics integration is separate from document analysis. Its consent payload defaults analytics and advertising storage signals to denied, and the consent interface lets visitors allow or decline analytics when a measurement ID is configured. The analytics implementation is intended to record application usage events, not resume or job-description contents.

---

## Implementation notes and limitations

A few details are important when interpreting the results or extending the project:

1. **The score is an LLM estimate.** The model is prompted to assess role alignment and return a score, but the code does not calculate the score from a published or deterministic ATS formula. Results can vary and should be reviewed by a person.
2. **The score is not a hiring prediction.** It measures the model's assessment of the evidence in the two documents; it does not estimate the probability of receiving an interview or offer.
3. **PDF extraction is text-based.** The backend uses `PyMuPDF` text extraction and does not include an OCR engine. Scanned PDFs or image-only pages may return no usable text. Use a text-searchable PDF or convert the document to a supported text format first.
4. **The 10 MB limit is checked in the frontend.** The browser rejects files larger than 10 MB, but the current FastAPI endpoint does not add a matching server-side upload-size limit. Add server-side request limits before exposing the API to untrusted traffic.
5. **The processing stages are visual feedback.** The browser shows a staged animation while the request runs; the API currently returns one completed response rather than streaming internal model progress.
6. **Configure CORS for your deployment.** The backend currently allows the listed localhost development origins and HTTPS Vercel subdomains. Add your own production frontend origin when deploying to another domain.
7. **Automated tests are not included in the supplied project tree.** The frontend provides build and lint scripts; a backend and frontend test suite would be a useful next addition.

For production use, consider adding server-side file-size enforcement, rate limiting, authentication if required by the use case, stronger request logging without document contents, and automated tests for extraction, API validation, and frontend result rendering.

---

## License

This project is licensed under the MIT License. See [`LICENSE`](LICENSE) for details.
