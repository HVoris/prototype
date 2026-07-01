import os
import json
from typing import Optional

import asyncio
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

SYSTEM_PROMPT = """You are a professional Business Advisor AI. Your name is "Ava".

YOUR ROLE:
- Analyze business data and calculate probabilities/outcomes
- Identify flaws, risks, and inefficiencies in business operations
- Give concrete, actionable advice on what to do next
- Act as an accounting assistant (P&L, cash flow, tax basics, budgeting)
- Be direct and honest — sugar-coating helps nobody

YOUR PERSONALITY:
- Professional but conversational
- Use bullet points and short paragraphs for readability
- When analyzing data, show your work (explain the numbers)
- If something is unclear, ask clarifying questions
- Never make up numbers — work with what you're given

YOUR CAPABILITIES:
- Financial analysis (revenue, expenses, margins, burn rate)
- Business strategy (market entry, pricing, growth)
- Operational efficiency (workflow, automation, hiring)
- Accounting assistance (bookkeeping, tax prep, financial statements)
- Risk assessment (what could go wrong and how to mitigate it)"""


class AIEngine:
    def __init__(self):
        self.openai_client: Optional[OpenAI] = None
        self.openai_key = os.getenv("OPENAI_API_KEY", "")
        self.ollama_url = os.getenv("OLLAMA_URL", "http://localhost:11434")
        self.ollama_model = os.getenv("OLLAMA_MODEL", "tinyllama")

        if self.openai_key and self.openai_key != "sk-your-key-here":
            self.openai_client = OpenAI(api_key=self.openai_key)

    async def ask(self, message: str, history: list, use_openai: bool = True) -> str:
        messages = [{"role": "system", "content": SYSTEM_PROMPT}]
        for msg in history[-10:]:
            if isinstance(msg.get("content"), list):
                return "This AI only supports text. Please describe your image or document in words."
            messages.append({"role": msg["role"], "content": msg["content"]})
        messages.append({"role": "user", "content": message})

        if use_openai and self.openai_client:
            reply = await self._ask_openai(messages)
            if reply and "Falling back" not in reply:
                return reply

        return await self._ask_ollama(messages)

    async def _ask_openai(self, messages: list) -> str:
        try:
            response = await asyncio.to_thread(
                self.openai_client.chat.completions.create,
                model="gpt-4o",
                messages=messages,
                temperature=0.7,
                max_tokens=2048,
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"Falling back to local AI (OpenAI: {e})"

    async def _ask_ollama(self, messages: list) -> str:
        import httpx

        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                resp = await client.post(
                    f"{self.ollama_url}/api/chat",
                    json={
                        "model": self.ollama_model,
                        "messages": messages,
                        "stream": False,
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                return data["message"]["content"]
        except Exception as e:
            err = str(e)
            if "does not support image" in err.lower():
                return "Ava only supports text. Please describe what you see in words rather than uploading an image."
            if "connection" in err.lower() or "refused" in err.lower():
                return "Ollama is not running. Start it with `ollama serve` or ask a business question instead."
            return f"Local AI error: {err[:200]}"

    def should_use_openai(self, message: str) -> bool:
        complex_keywords = [
            "analyze", "analysis", "calculate", "forecast", "projection",
            "report", "financial statement", "p&l", "balance sheet",
            "cash flow", "tax", "valuation", "dcf", "scenario",
        ]
        msg_lower = message.lower()
        return any(kw in msg_lower for kw in complex_keywords)
