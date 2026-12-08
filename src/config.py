"""One place for provider + model names. Free-tier names change: edit only here."""
PROVIDER = "gemini"  # "gemini" | "groq" | "openrouter"

MODELS = {
    "gemini": "gemini-3.5-flash-lite",
    "groq": "openai/gpt-oss-120b",
    "openrouter": "meta-llama/llama-3.3-70b-instruct:free",
}

# Daily request limits read from each provider's limits screen (fill in on Day 1).
# Read from limits screens on 2026-12-07.
# gemini-3.5-flash-lite: 15 RPM, 250K TPM, 500 RPD
# groq openai/gpt-oss-120b: 30 RPM, 8K TPM, 1K RPD, 200K TPD
# groq llama-prompt-guard-2-86m: 30 RPM, 15K TPM, 14.4K RPD (for Phase 6 screen)
DAILY_LIMITS = {"gemini": 500, "groq": 1000, "openrouter": 50}
RPM_LIMITS = {"gemini": 15, "groq": 30, "openrouter": 20}

CALL_CAP = 150          # Tier A hard cap
SEED = 42
DESKS = [
    "Credit reporting", "Debt collection", "Cards", "Bank and transfers",
    "Mortgage", "Student loan", "Vehicle loan", "Other lending",
]
