# SkillSync

SkillSync compares a résumé with a specific job description and returns an evidence-based
alignment report: matched skills, missing requirements, the reasoning behind the score and a
practical improvement plan.

## Structure

```
frontend/   React 19 + TypeScript + Vite + Tailwind CSS v4 (shadcn-style component layer)
backend/    FastAPI service: extracts document text and requests the analysis model
```

## Run locally

Backend (from `backend/`, with `GROQ_API_KEY` in `.env`):

```bash
uvicorn main:app --reload
```

Frontend (from `frontend/`):

```bash
npm install
cp .env.example .env   # set VITE_API_BASE_URL, optionally analytics and site URL
npm run dev
```

## Frontend environment

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Origin of the FastAPI service (`POST /upload`). |
| `VITE_SITE_URL` | Canonical origin for SEO tags, sitemap and analytics paths. |
| `VITE_GA_MEASUREMENT_ID` | GA4 measurement id. Analytics stays off when empty. |

Analytics loads only after visitor consent. Update the canonical domain in `index.html`,
`public/robots.txt` and `public/sitemap.xml` if the site is deployed elsewhere.
