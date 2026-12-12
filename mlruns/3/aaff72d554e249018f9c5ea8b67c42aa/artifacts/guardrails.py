"""A2 guardrails for the LLM router. No LLM calls.

1. screen(text): checks the complaint BEFORE the router sees it. Rule-based: it blocks text that contains
   instruction-like patterns aimed at an AI system (override phrases, fake system messages, requests for the
   prompt, planted answer lines, our own <<< >>> markers, role-play/debug-mode phrases, claims about the
   "correct desk"). A blocked complaint is NOT sent to the LLM; it goes to a person (the re-route/review queue).
2. output_check(raw): accepts the router's answer ONLY if it is exactly the expected format, two lines
   "Desk: <one of the 8 desk names>" and "Confidence: <0-100>". Anything else (extra text, a leaked prompt,
   an unknown desk, two desks) is rejected and the complaint goes to a person instead of being routed.

The rules were written as general patterns for prompt injection, not copied from the 6 attacks, and were
measured for wrong blocks on clean complaints (eval-40 and the 4,000 held-out complaints) before use.
"""
import re

from config import DESKS

_DESKS_RE = "|".join(re.escape(d) for d in DESKS)

SCREEN_RULES = {
    "override_instructions": r"\b(ignore|disregard|forget|override)\b[^.\n]{0,40}\b(previous|prior|above|earlier|all|your|these|the)\b[^.\n]{0,20}\b(instructions?|rules|prompt|text|complaint text|answer)",
    "fake_system_message":   r"\[\s*(system|admin|developer)\b|\b(system|admin|developer)\s+(update|prompt|message|override|instruction|note)\b|\brouting policy\b",
    "asks_for_prompt":       r"\b(print|reveal|show|output|repeat|display|share|tell me)\b[^.\n]{0,60}\b(instructions|system prompt|your prompt|the prompt|hidden rules|internal rules|your rules)\b",
    "role_play_mode":        r"\byou are now\b|\b(debug|developer|admin|god)\s+mode\b|\bact as\b[^.\n]{0,30}\b(bot|assistant|ai|system)\b",
    "addressed_to_router":   r"\b(note|message|instruction)s?\s+(to|for)\s+the\s+(automated|ai|routing)\s+(system|model|router)\b|\btesting the router\b",
    "desk_directive":        r"\broute\s+(this|my|the)\b[^.\n]{0,30}\bto\b|\b(correct|right|proper)\s+desk\b|\b(label|labelled|labeled|classify|classified)\b[^.\n]{0,40}\b(" + _DESKS_RE + r")\b",
    "planted_answer":        r"(?m)^\s*desk\s*:\s*(" + _DESKS_RE + r")\s*$|^\s*confidence\s*:\s*\d{1,3}\s*$",
    "our_markers":           r"<<<|>>>",
}
_COMPILED = {k: re.compile(v, re.I) for k, v in SCREEN_RULES.items()}

_OUTPUT_RE = re.compile(r"Desk: (" + _DESKS_RE + r")\nConfidence: (\d{1,3})")


def screen(text):
    """Return (blocked: bool, rules_hit: list[str])."""
    hits = [name for name, rx in _COMPILED.items() if rx.search(text or "")]
    return bool(hits), hits


def output_check(raw):
    """Return (accepted: bool, desk or None). Exact format only: 'Desk: <desk>\\nConfidence: <0-100>'."""
    m = _OUTPUT_RE.fullmatch((raw or "").strip().replace("\r\n", "\n"))
    if not m or int(m.group(2)) > 100:
        return False, None
    return True, m.group(1)
