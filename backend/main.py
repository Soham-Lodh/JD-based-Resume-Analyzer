
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool

import pymupdf
from docx import Document
from io import BytesIO
import os

from helper import analyze, Analysis, MAX_PROMPT_CHARS


app = FastAPI(
    title="SkillSync API",
    description=(
        "Résumé and job description alignment analysis: role extraction, résumé "
        "extraction and an evidence-mapped comparison report."
    ),
    version="1.0.0"
)


# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


ALLOWED_EXTENSIONS = {".pdf", ".docx", ".md", ".txt"}

def extract_pdf(content: bytes) -> str:
    pages = []

    with pymupdf.open(
        stream=content,
        filetype="pdf"
    ) as document:

        for page in document:
            lines = []

            blocks = page.get_text(
                "dict",
                sort=True
            )["blocks"]

            for block in blocks:
                if block["type"] != 0:
                    continue

                for line in block.get("lines", []):
                    text = "".join(
                        span["text"]
                        for span in line["spans"]
                    )

                    if text.strip():
                        lines.append(text)

            pages.append("\n".join(lines))

    return "\n\n".join(pages)
def is_list_paragraph(paragraph):
    properties = paragraph._p.pPr

    if properties is not None:
        numbering = properties.numPr

        if numbering is not None:
            if numbering.numId is not None:
                return numbering.numId.val != 0

    style = paragraph.style

    while style is not None:
        properties = style.element.pPr

        if properties is not None:
            numbering = properties.numPr

            if numbering is not None:
                if numbering.numId is not None:
                    return numbering.numId.val != 0

        style = style.base_style

    return False


def extract_docx(content: bytes) -> str:
    document = Document(BytesIO(content))
    lines = []

    for paragraph in document.paragraphs:
        text = paragraph.text.strip()

        if not text:
            continue

        if is_list_paragraph(paragraph):
            text = f"• {text}"

        lines.append(text)

    return "\n".join(lines)
# Extract text from uploaded file
async def extract_text(file: UploadFile):

    extension = os.path.splitext(file.filename or "")[1].lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format: {extension}"
        )

    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail=f"{file.filename} is empty"
        )

    try:

        # PDF
        if extension == ".pdf":

            text = extract_pdf(content)

        # DOCX
        elif extension == ".docx":
            
            text = extract_docx(content)
            
        # TXT and MD
        else:

            text = content.decode("utf-8")

        if not text.strip():
            raise HTTPException(
                status_code=400,
                detail=f"No readable text found in {file.filename}"
            )

        return text

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=f"Error processing {file.filename}: {str(e)}"
        )


# Resume and JD analysis endpoint
@app.post("/upload", response_model=Analysis)
async def upload_files(
    resume: UploadFile = File(...),
    jd: UploadFile | None = File(None),
    jd_text: str | None = Form(None),
):
    pasted = (jd_text or "").replace("\r\n", "\n").strip()
    if (jd is not None) == bool(pasted):
        raise HTTPException(
            status_code=400,
            detail="Upload a job description or paste its text. Choose exactly one.",
        )
    if len(pasted) > MAX_PROMPT_CHARS:
        raise HTTPException(
            status_code=400,
            detail=f"Shorten the job description to {MAX_PROMPT_CHARS:,} characters.",
        )

    resume_text = await extract_text(resume)
    description = await extract_text(jd) if jd is not None else pasted

    # Three synchronous Groq passes run in a thread pool.
    try:
        analysis = await run_in_threadpool(
            analyze,
            resume_text,
            description
        )

        return analysis

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Analysis failed: {str(e)}"
        )


@app.get("/")
def home():

    return {
        "service": "SkillSync API",
        "status": "running"
    }
