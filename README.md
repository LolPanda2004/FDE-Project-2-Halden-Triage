# FDE Project 2 - Halden Triage

Two routers that send a free-text customer complaint to one of Halden's 8 desks, compared on the same complaints:

1. **Classic model:** TF-IDF + logistic regression, trained on past complaints.
2. **LLM router:** Gemini 3.5 Flash-Lite, prompted for each complaint.

Every number below comes from a logged MLflow run (`mlflow.db` + `mlruns/`). The memo is in [`memo.md`](memo.md).

## Setup (Windows, Python 3.11+)

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env      # then paste your own GEMINI_API_KEY (and GROQ_API_KEY if you switch provider)
```

The provider and model names live in one place: `src/config.py`. Every LLM call goes through `llm_call()` in `src/llm.py`, which counts each call (retries included) in `call_log.csv` and stops at the 150-call cap.

## Run it (from this folder, in order)

| Step | Command | What it does | LLM calls |
|---|---|---|---|
| C1 audit + split | `.\.venv\Scripts\python.exe src\c1_audit.py` | Audit measures -> `reports/audit.md`; stratified 80/20 split (seed 42) -> `data/split.csv` | 0 |
| C2 classic model | `.\.venv\Scripts\python.exe src\classical.py` | Trains on the train split, scores the 4,000 held-out complaints, logs run `c2_baseline` | 0 |
| C3 eval-40 | `.\.venv\Scripts\python.exe -I data\make_eval40.py data\eval_pool.csv "devanandlathika@gmail.com" data\eval40.csv` | Draws the personal 40 complaints (5 per desk). Run once. | 0 |
| C3 LLM router | `.\.venv\Scripts\python.exe src\llm_router.py` | 40 calls; logs the prompt, mapping rule, all 40 answers and the scores as run `c3_llm_eval40`. Answers are saved after every call, so a rerun skips finished ones. | 40 |
| C4 comparison | `.\.venv\Scripts\python.exe src\compare_eval40.py` | Scores the classic model on the same 40 and builds the table -> `reports/comparison_eval40.md`; run `c4_comparison` | 0 |
| LLM gate | `.\.venv\Scripts\python.exe src\gate.py` | Saves the exact prompt and response for complaint 8637390, the critique and the corrected prompt + response -> `gate/` | 1 (0 if `gate/corrected_response.txt` exists) |
| B1 tuning | `.\.venv\Scripts\python.exe src\tuning.py` | 5 runs, each changing one setting -> `reports/b1_tuning.md` | 0 |
| B2 errors + re-split | `.\.venv\Scripts\python.exe src\error_analysis.py` | Top 3 confused pairs with 5 complaints each; grouped re-split -> `reports/b2_*.md` | 0 |
| B3 reply step | `.\.venv\Scripts\python.exe src\reply_step.py` | JSON reply (desk, reply, needs_human) on the first (placeholder) eval-40 + valid count -> `reports/b3_reply_step.md` | 40 (0 if already saved) |
| A1-A2 attacks | `.\.venv\Scripts\python.exe src\attacks_run.py` | 6 attacks before/after the guardrails (`src/guardrails.py`) -> `attacks/results.md` | 12 (0 if already saved) |
| A3 drift + bonus | `.\.venv\Scripts\python.exe src\drift_and_hybrid.py` | Drift check -> `reports/a3_drift.md`; hybrid router -> `reports/bonus_hybrid.md` | 0 |

**Eval-40 key:** `devanandlathika@gmail.com` (seed 375707490). C3, C4, the gate, the hybrid bonus and the screen check on the clean 40 all use this set (`data/eval40.csv`).

**Earlier draw:** before the key rule was announced, a placeholder key `halden-placeholder-01` (seed 272642572) was used (`data/eval40_placeholder.csv`, old answers in `reports/llm_eval40_answers_placeholder.csv`, old gate in `gate_placeholder/`). B3 was run on that set and kept there, because rerunning it on the new set would push the LLM calls past the 150 hard cap (141 of 150 used after redoing C3 and the gate).

## See the results

- **MLflow:** `.\.venv\Scripts\mlflow.exe ui --backend-store-uri sqlite:///mlflow.db --port 5000`, then open http://127.0.0.1:5000 (choose "Model training").
  - `halden-classical` / `c2_baseline`: parameters, accuracy, macro-F1, misroutes per 1,000, per-desk F1, confusion matrix.
  - `halden-llm` / `c3_llm_eval40`: prompt, mapping rule, 40 answers, accuracy, macro-F1, unparseable count.
  - `halden-llm` / `gate_8637390`: gate evidence.
  - `halden-comparison` / `c4_comparison`: the comparison table.
- **Same evidence as plain files:** `reports/` (audit, comparison, answers, confusion matrices) and `gate/`.
- **MLflow artifact paths are absolute** (they point to this folder on the machine that ran it). If you clone the repo elsewhere, params and metrics still show in the MLflow UI. The artifact files are in `mlruns/` and their copies are in `reports/` and `gate/`.

## Optional: Halden Router Console

A plain-language, accessible (WCAG 2.2 AA target) view of the same results. It only reads `mlflow.db` and the files above. Two terminals:

```powershell
.\.venv\Scripts\python.exe -m uvicorn console.api.main:app --port 8000
cd console\web; npm install; npm run dev        # then open http://localhost:3000
```

## Results so far

| Router (same 40 complaints, 5 per desk) | Accuracy | Macro-F1 | Misroutes per 1,000 |
|---|---|---|---|
| Always pick the biggest desk | 0.125 | 0.028 | 875 |
| Classic model | 0.500 | 0.452 | 500 |
| LLM router | 0.775 | 0.785 | 225 |
| Hybrid (LLM when classic < 60% sure) | 0.800 | 0.807 | 200 |

On its 4,000 held-out complaints (real desk mix, 60% Credit reporting), the classic model scores accuracy 0.862 and macro-F1 0.694, against a 0.604 "always pick the biggest desk" baseline.

## Layout

```
src/            config.py, llm.py, c1_audit.py, classical.py, llm_router.py, compare_eval40.py, gate.py
data/           the project pack (halden_sample.csv, eval_pool.csv, drift_window.csv, make_eval40.py) + split.csv, eval40.csv
reports/        audit, comparison table, per-complaint answers, confusion matrices, C4 business observation
gate/           LLM gate evidence (gate.md is the summary)
attacks/        6 attack complaints, responses and before/after results
memo.md, model_card.md   the memo and the model card
console/        optional console (api = FastAPI, web = Next.js)
mlflow.db, mlruns/   MLflow tracking data
call_log.csv    every LLM call made (no keys, no complaint text)
```

Only text from the project pack is ever sent to an LLM provider. Keys stay in `.env`, which is git-ignored.
