import fastapi
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel
from dotenv import load_dotenv
from google import genai
import os

load_dotenv()

app = fastapi.FastAPI(title="Between")

app.mount("/static", StaticFiles(directory="static"), name="static")
templates = Jinja2Templates(directory="templates")

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))


class AnalyzeInput(BaseModel):
    situation: str
    person_type: str
    goal: str
    readiness: str


class BetweenResponse(BaseModel):
    underneath: str
    difficulty: str
    need: str
    next_step: str
    gentle_message: str
    honest_message: str
    boundary_message: str


@app.get("/", response_class=HTMLResponse)
async def home(request: Request):
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={})

@app.post("/analyze")
async def analyze(data: AnalyzeInput):
    if not data.situation.strip():
        return JSONResponse(
            status_code=400,
            content={"error": "Please describe what you are dealing with."}
        )

    prompt = f"""
You are an emotionally careful reflection assistant inside an app called Between.

Your job is to help users understand:
1. what they may actually be feeling,
2. why the situation feels hard to address,
3. what they may need,
4. the gentlest realistic next step,
5. possible wording they can use.

Rules:
- Be calm, thoughtful, and non-judgmental.
- Do not sound clinical.
- Do not overclaim certainty.
- Use language like "you may be" or "it may feel".
- Do not diagnose mental health conditions.
- Do not tell the user to make extreme decisions.
- Keep advice practical, gentle, and emotionally safe.
- Keep each field concise and readable.

Situation: {data.situation}
Who this is about: {data.person_type}
What the user wants most: {data.goal}
How ready they feel: {data.readiness}
""".strip()

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config={
                "response_mime_type": "application/json",
                "response_schema": BetweenResponse,
            },
        )

        if getattr(response, "parsed", None):
            result = response.parsed
            if isinstance(result, BetweenResponse):
                return result.model_dump()
            return result

        validated = BetweenResponse.model_validate_json(response.text)
        return validated.model_dump()

    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={"error": f"Something went wrong: {str(e)}"}
        )