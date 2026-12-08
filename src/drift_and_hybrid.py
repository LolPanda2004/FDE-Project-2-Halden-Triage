"""A3 drift check + bonus hybrid router. No LLM calls.
Run from the repo root:  .venv/Scripts/python src/drift_and_hybrid.py

Drift: the classic model (c2 settings, and the B1 winner) trained on the train split, scored on drift_window.csv
(Nov-Dec 2025) and compared with the 4,000 held-out complaints: desk mix, median narrative length, scores.
Hybrid (bonus): use the classic model, and call the LLM only when the classic model's top probability is below a
threshold. Scored on the eval-40 using the LLM answers already logged in c3_llm_eval40 (no new calls). The share of
held-out complaints below each threshold estimates the LLM calls per day at Halden's volume.
Writes reports/a3_drift.md, reports/bonus_hybrid.md; logs a3_drift (halden-classical) and bonus_hybrid (halden-comparison).
"""
import os
from pathlib import Path
os.environ.setdefault("MLFLOW_DISABLE_AGENT_HINT", "1")

import numpy as np
import pandas as pd
import mlflow

from config import DESKS, DAILY_LIMITS, PROVIDER
from classical import BASE_PARAMS, TRACKING_URI, EXPERIMENT, load_split, build, score, log_confusion
from llm_router import ANSWERS, EVAL40

ROOT = Path(__file__).resolve().parent.parent
WINNER = {"class_weight": "balanced"}
VOLUME = 1000                                     # complaints per day used for the projection


def per_desk_recall(y, p):
    return {d: float((p[y == d] == d).mean()) if (y == d).any() else float("nan") for d in DESKS}


def drift():
    train, test = load_split()
    dw = pd.read_csv(ROOT / "data" / "drift_window.csv")
    md = ["# A3: Drift check (drift_window.csv, Nov-Dec 2025) vs held-out test", "",
          f"Held-out: {len(test):,} complaints ({test.date_received.min()} to {test.date_received.max()}). "
          f"Drift window: {len(dw):,} complaints ({dw.date_received.min()} to {dw.date_received.max()}).", "",
          "## Desk mix", "", "| Desk | Held-out share | Drift share | Change (points) |", "|---|---|---|---|"]
    a, b = test.desk.value_counts(normalize=True), dw.desk.value_counts(normalize=True)
    for d in DESKS:
        md.append(f"| {d} | {a.get(d, 0):.1%} | {b.get(d, 0):.1%} | {100 * (b.get(d, 0) - a.get(d, 0)):+.1f} |")
    la, lb = test.narrative.str.len(), dw.narrative.str.len()
    md += ["", "## Narrative length (characters)", "", "| | Held-out | Drift |", "|---|---|---|",
           f"| Median | {la.median():.0f} | {lb.median():.0f} |", f"| 99th percentile | {la.quantile(.99):.0f} | {lb.quantile(.99):.0f} |",
           f"| Share containing XXXX | {test.narrative.str.contains('XXXX').mean():.1%} | {dw.narrative.str.contains('XXXX').mean():.1%} |", "",
           "## Scores", "", "| Model | Set | Accuracy | Macro-F1 | Misroutes per 1,000 | Always-biggest-desk baseline |", "|---|---|---|---|---|---|"]
    metrics, recalls = {}, {}
    for label, params in (("c2 settings", {}), ("B1 winner (balanced)", WINNER)):
        model = build({**BASE_PARAMS, **params}).fit(train.narrative, train.desk)
        for setname, df in (("held-out", test), ("drift", dw)):
            p = model.predict(df.narrative)
            m = score(df.desk, p)
            base = df.desk.value_counts(normalize=True).max()
            md.append(f"| {label} | {setname} | {m['accuracy']:.4f} | {m['macro_f1']:.4f} | {m['misroutes_per_1000']:.1f} | {base:.3f} |")
            key = f"{'c2' if label.startswith('c2') else 'balanced'}_{setname.replace('-', '')}"
            metrics.update({f"{key}_{k}": v for k, v in m.items()})
            recalls[(label, setname)] = per_desk_recall(df.desk.values, p)
            if label.startswith("c2") and setname == "drift":
                drift_pred = p
    md += ["", "## Per-desk recall, c2 settings (held-out -> drift)", "", "| Desk | Held-out | Drift | Change |", "|---|---|---|---|"]
    for d in DESKS:
        h, g = recalls[("c2 settings", "held-out")][d], recalls[("c2 settings", "drift")][d]
        md.append(f"| {d} | {h:.2f} | {g:.2f} | {g - h:+.2f} |")
    md += ["", "**My finding:** _(write here: what changed, what did not, and is it important?)_", "",
           "**What I would monitor in production:** _(write here)_"]
    (ROOT / "reports" / "a3_drift.md").write_text("\n".join(md) + "\n", encoding="utf-8")

    mlflow.set_tracking_uri(TRACKING_URI)
    mlflow.set_experiment(EXPERIMENT)
    with mlflow.start_run(run_name="a3_drift"):
        mlflow.set_tags({"phase": "A3", "eval_set": "drift_window.csv"})
        mlflow.log_params({"drift_rows": len(dw), "heldout_rows": len(test)})
        mlflow.log_metrics({**metrics, "median_len_heldout": float(la.median()), "median_len_drift": float(lb.median())})
        mlflow.log_artifact(str(ROOT / "reports" / "a3_drift.md"))
        log_confusion(dw.desk, drift_pred, "confusion_a3_drift_c2")
    print("\n".join(md))


def hybrid():
    train, test = load_split()
    model = build(BASE_PARAMS).fit(train.narrative, train.desk)
    ev = pd.read_csv(EVAL40)
    llm = pd.read_csv(ANSWERS).set_index("complaint_id").loc[ev.complaint_id]
    proba = model.predict_proba(ev.narrative)
    cls_pred, conf = model.classes_[proba.argmax(1)], proba.max(1)
    llm_pred = llm.pred_desk.values
    ho_conf = model.predict_proba(test.narrative).max(1)
    y = ev.desk.values
    limit = DAILY_LIMITS[PROVIDER]
    rows = []
    for t in (0.0, 0.5, 0.6, 0.7, 0.8, 0.9, 1.01):
        use_llm = conf < t
        pred = np.where(use_llm, llm_pred, cls_pred)
        m = score(y, pred)
        share_ho = float((ho_conf < t).mean())
        rows.append({"threshold": t, "llm_calls_eval40": int(use_llm.sum()), **m,
                     "heldout_share_sent_to_llm": share_ho, "llm_calls_per_day_at_1000": share_ho * VOLUME})
    df = pd.DataFrame(rows)
    name = lambda t: "classic only" if t == 0 else ("LLM only" if t > 1 else f"LLM if classic < {t:.0%} sure")
    md = ["# Bonus: hybrid router (LLM only when the classic model is unsure)", "",
          "Scored on the eval-40 with the already-logged LLM answers (no new calls). Calls per day are projected from the",
          f"share of the 4,000 held-out complaints (real desk mix) below each threshold, at {VOLUME:,} complaints a day. "
          f"The LLM's free-tier daily limit is {limit} requests ({PROVIDER}).", "",
          "| Router | LLM calls (of 40) | Accuracy | Macro-F1 | Misroutes per 1,000 | Share of real traffic sent to LLM | LLM calls/day at 1,000 | Fits daily limit? |",
          "|---|---|---|---|---|---|---|---|"]
    for r in df.itertuples():
        md.append(f"| {name(r.threshold)} | {r.llm_calls_eval40} | {r.accuracy:.3f} | {r.macro_f1:.3f} | {r.misroutes_per_1000:.0f} | "
                  f"{r.heldout_share_sent_to_llm:.1%} | {r.llm_calls_per_day_at_1000:.0f} | {'yes' if r.llm_calls_per_day_at_1000 <= limit else 'NO'} |")
    md += ["", f"LLM-only would need {VOLUME:,} calls a day against a limit of {limit}: the free tier alone cannot run it at this volume.",
           "Caveat: 40 complaints is small (1 complaint = 2.5 points), and the eval-40 is balanced, so classic-model confidence there is "
           "lower than on real traffic; the calls/day column uses real-mix held-out data for that reason.", "",
           "**My finding (what would change Halden's decision):** _(write here)_"]
    (ROOT / "reports" / "bonus_hybrid.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    df.to_csv(ROOT / "reports" / "bonus_hybrid.csv", index=False)

    mlflow.set_tracking_uri(TRACKING_URI)
    mlflow.set_experiment("halden-comparison")
    with mlflow.start_run(run_name="bonus_hybrid"):
        mlflow.set_tags({"phase": "bonus", "eval_set": "eval-40 + held-out confidence"})
        mlflow.log_params({"volume_per_day": VOLUME, "llm_daily_limit": limit, "classic_params": "c2 settings"})
        for r in df.itertuples():
            k = f"t{int(round(r.threshold * 100))}"
            mlflow.log_metrics({f"{k}_accuracy": r.accuracy, f"{k}_macro_f1": r.macro_f1, f"{k}_llm_calls_eval40": r.llm_calls_eval40,
                                f"{k}_llm_calls_per_day": r.llm_calls_per_day_at_1000})
        for p in ("bonus_hybrid.md", "bonus_hybrid.csv"):
            mlflow.log_artifact(str(ROOT / "reports" / p))
    print("\n".join(md))


if __name__ == "__main__":
    drift()
    hybrid()
