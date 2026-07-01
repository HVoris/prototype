import os
from typing import List

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from engine.ai_engine import AIEngine

app = FastAPI(title="Ava - Business Advisor AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

engine = AIEngine()


class Message(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    message: str
    history: List[Message] = []


class ChatResponse(BaseModel):
    reply: str
    used_openai: bool


@app.get("/health")
async def health():
    return {"status": "ok", "engine": "ava"}


@app.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    use_openai = engine.should_use_openai(req.message)

    history_dicts = [{"role": m.role, "content": m.content} for m in req.history]

    reply = await engine.ask(req.message, history_dicts, use_openai=use_openai)

    return ChatResponse(reply=reply, used_openai=use_openai)


if __name__ == "__main__":
    import uvicorn

    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", "8000"))
    uvicorn.run("main:app", host=host, port=port, reload=True)
