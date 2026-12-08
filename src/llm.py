"""llm_call(): one wrapper for all providers. Every call (incl. retries) is counted in call_log.csv."""
import csv, os, time
from datetime import datetime
from pathlib import Path
from dotenv import load_dotenv
from config import PROVIDER, MODELS, CALL_CAP

load_dotenv(Path(__file__).resolve().parent.parent / ".env")
LOG = Path(__file__).resolve().parent.parent / "call_log.csv"

def calls_used():
    if not LOG.exists():
        return 0
    with open(LOG, encoding="utf-8") as f:
        return sum(1 for _ in f) - 1

def _log(provider, model, purpose, ok, error=""):
    new = not LOG.exists()
    with open(LOG, "a", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        if new:
            w.writerow(["timestamp", "provider", "model", "purpose", "ok", "error"])
        w.writerow([datetime.now().isoformat(timespec="seconds"), provider, model, purpose, ok, error[:200]])

def _send(provider, model, prompt, temperature):
    if provider == "gemini":
        from google import genai
        from google.genai import types
        client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
        r = client.models.generate_content(
            model=model, contents=prompt,
            config=types.GenerateContentConfig(temperature=temperature))
        return r.text
    if provider in ("groq", "openrouter"):
        if provider == "groq":
            from groq import Groq
            client = Groq(api_key=os.environ["GROQ_API_KEY"])
        else:
            from openai import OpenAI
            client = OpenAI(base_url="https://openrouter.ai/api/v1",
                            api_key=os.environ["OPENROUTER_API_KEY"])
        r = client.chat.completions.create(
            model=model, temperature=temperature,
            messages=[{"role": "user", "content": prompt}])
        return r.choices[0].message.content
    raise ValueError(f"unknown provider {provider}")

def llm_call(prompt, purpose="", provider=None, model=None, temperature=0.0, retries=1):
    provider = provider or PROVIDER
    model = model or MODELS[provider]
    for attempt in range(retries + 1):
        if calls_used() >= CALL_CAP:
            raise RuntimeError(f"Call cap {CALL_CAP} reached. Stop and review.")
        try:
            text = _send(provider, model, prompt, temperature)
            _log(provider, model, purpose, True)
            return text
        except Exception as e:
            _log(provider, model, purpose, False, str(e))
            if attempt == retries:
                raise
            time.sleep(5)
