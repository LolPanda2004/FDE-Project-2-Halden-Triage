# Model card: Halden complaint router (hybrid)

**What it is.** A two-stage router. A TF-IDF + logistic regression model (c2 settings, trained on 16,000 complaints) picks the desk. When its top probability is below 50%, the complaint goes instead to an LLM router (Gemini 3.5 Flash-Lite, temperature 0, prompt v1 with a security rule), guarded by a rule-based input screen and a strict output check (`src/guardrails.py`). Code: `src/classical.py`, `src/llm_router.py`, `src/drift_and_hybrid.py`.

**Intended use.** Suggest one of Halden's 8 desks for an incoming free-text complaint so it reaches the right team faster. Anything the screen blocks or the output check rejects goes to a person.

**Data.** 20,000 public CFPB complaints from Sep 2023 to Mar 2024, already scrubbed of personal data (XXXX masking). Very uneven: Credit reporting is 60.4% and Other lending 1.5%. 80/20 stratified split, seed 42. A personal eval-40 (5 per desk, drawn with my email as the key, seed 375707490) and a drift window (2,000 complaints, Nov-Dec 2025).

**Metrics.**

| Set | Accuracy | Macro-F1 | Misroutes per 1,000 |
|---|---|---|---|
| Classic, 4,000 held-out (baseline 0.604) | 0.862 | 0.694 | 138.5 |
| Classic, drift window (baseline 0.535) | 0.826 | 0.652 | 174.0 |
| Hybrid at 60%, eval-40 (baseline 0.125) | 0.800 | 0.807 | 200 |

LLM calls: about 252 a day at 1,000 complaints, against a free-tier limit of 500. Attacks: 0 of 6 succeeded with the guardrails (1 of 6 without the prompt's security rule). The screen wrongly blocks 0 of 40 eval-40 and 2 of 4,000 held-out complaints.

**Known failure modes.**
- Small desks are often misrouted (classic recall: Other lending 7%, Vehicle loan 39%). Most mistakes land on Credit reporting.
- Complaints about a lender or collector that read like credit-report disputes get pulled to Credit reporting.
- After drift, Student loan recall fell from 0.78 to 0.52.
- The LLM's self-reported confidence is not reliable (97% when right, 95% when wrong; all 9 mistakes were 90 or higher).
- The screen's rules were written knowing the 6 test attacks, so new phrasings may pass it.
- Hybrid results rest on only 40 complaints.

**Must never be used for.** Deciding a complaint's outcome, refunds, credit decisions, or anything about the customer; replying to customers without a person reviewing; routing complaints that contain unmasked personal data to an external LLM; or any data outside Halden's complaint flow. It only suggests a desk.
