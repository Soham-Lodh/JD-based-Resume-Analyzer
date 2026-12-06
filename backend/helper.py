
import os
import json

from groq import Groq
from dotenv import load_dotenv
from pydantic import BaseModel, Field


# Load environment variables
load_dotenv()

# Initialize Groq
client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)

model = "openai/gpt-oss-120b"


# Expected response structure
class Analysis(BaseModel):
    score: int = Field(..., ge=0, le=100)
    skills_matched: str
    skills_missing: str
    improvements: str
    reason: str


# Generate JSON schema from Pydantic model
schema = Analysis.model_json_schema()


# System prompt
message1 = {
    "role": "system",
    "content": f"""
    You are a strict HR recruiter and ATS evaluator
    at a technology company.

    Your job is to analyze a candidate's resume against
    the provided Job Description.

    Follow these rules:

    1. Evaluate the candidate's skills against the JD.
    2. Identify matching skills.
    3. Identify missing skills.
    4. Give a score between 0 and 100.
    5. Suggest improvements to increase employability.
    6. Explain why the company should or should not
       hire the candidate.
    7. Identify suspicious claims and inconsistencies.
    8. Do not give credit for keywords without
       supporting evidence in the resume.
    9. Be strict and objective.

    Return your response strictly following this schema in a JSON object format with no additional text or explanations:

    {json.dumps(schema)}
    """
}


def analyze(resume, jd):

    message2 = {
        "role": "user",
        "content": f"""
        JOB DESCRIPTION:

        {jd}

        CANDIDATE RESUME:

        {resume}
        """
    }

    messages = [message1, message2]

    response = client.chat.completions.create(
        model=model,
        messages=messages,
        response_format={"type": "json_object"},
        max_tokens=4096,
        temperature=0.3
    )

    answer = response.choices[0].message.content

    # Convert JSON string into Python dictionary
    parsed_answer = json.loads(answer)

    # Validate response using Pydantic
    return Analysis(**parsed_answer)
