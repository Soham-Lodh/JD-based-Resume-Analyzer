
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool

from PyPDF2 import PdfReader
from docx import Document
from io import BytesIO
import os

from new_helper import analyze, Analysis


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

            reader = PdfReader(BytesIO(content))

            text = "\n".join(
                page.extract_text() or ""
                for page in reader.pages
            )

        # DOCX
        elif extension == ".docx":

            document = Document(BytesIO(content))

            text = "\n".join(
                paragraph.text
                for paragraph in document.paragraphs
            )

            for table in document.tables:
                for row in table.rows:
                    text += "\n" + " | ".join(
                        cell.text for cell in row.cells
                    )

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
    jd: UploadFile = File(...)
):

    # Extract content
    resume_text = await extract_text(resume)
    jd_text = await extract_text(jd)

    # Three synchronous Groq passes run in a thread pool.
    try:
        analysis = await run_in_threadpool(
            analyze,
            resume_text,
            jd_text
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
