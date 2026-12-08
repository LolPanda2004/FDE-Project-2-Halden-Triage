"""C4: score the classical router on the same eval-40 as the LLM router and build one comparison table.
Run from the repo root, after src/llm_router.py:  .venv/Scripts/python src/compare_eval40.py
Writes reports/comparison_eval40.md + .json and logs MLflow run "c4_comparison" (experiment halden-comparison).
No LLM calls.
"""
import json, os
from pathlib import Path
os.environ.setdefault("MLFLOW_DISABLE_AGENT_HINT", "1")

import pandas as pd
import mlflow
from sklearn.metrics import f1_score

from config import DESKS
from classical import BASE_PARAMS, TRACKING_URI, load_split, build, log_confusion
from llm_router import ANSWERS, EVAL40, UNPARSEABLE, score

ROOT = Path(__file__).resolve().parent.parent
OUT_MD = ROOT / "reports" / "comparison_eval40.md"
OUT_JSON = ROOT / "reports" / "comparison_eval40.json"


def held_out_c2():
    mlflow.set_tracking_uri(TRACKING_URI)
    runs = mlflow.search_runs(experiment_names=["halden-classical"], filter_string="tags.mlflow.runName = 'c2_baseline'")
    r = runs.iloc[0]
    return {k: float(r[f"metrics.{k}"]) for k in ("accuracy", "macro_f1", "misroutes_per_1000")}


def main():
    ev = pd.read_csv(EVAL40)
    llm = pd.read_csv(ANSWERS).set_index("complaint_id").loc[ev.complaint_id].reset_index()
    assert len(llm) == 40, "run src/llm_router.py first (needs all 40 answers)"

    train, _ = load_split()
    model = build(BASE_PARAMS).fit(train["narrative"], train["desk"])   # same settings as c2_baseline, train split only
    proba = model.predict_proba(ev["narrative"])
    cls_pred = model.classes_[proba.argmax(1)]

    y = ev["desk"].values
    rows = {
        "Always pick the biggest desk (Credit reporting)": (["Credit reporting"] * 40, None),
        "Classic model (TF-IDF + logistic regression)": (list(cls_pred), 0),
        "LLM router (" + str(llm.raw_answer.notna().sum()) + " answers)": (list(llm.pred_desk), int((llm.pred_desk == UNPARSEABLE).sum())),
    }
    table = []
    for name, (pred, unp) in rows.items():
        m = score(y, pred)
        table.append({"router": name, **m, "correct": int(sum(a == b for a, b in zip(y, pred))), "unparseable": unp})

    per_desk = []
    for d in DESKS:
        mask = y == d
        per_desk.append({"desk": d,
                         "classic_correct": int((cls_pred[mask] == d).sum()),
                         "llm_correct": int((llm.pred_desk.values[mask] == d).sum()), "of": int(mask.sum())})

    c_ok, l_ok = cls_pred == y, llm.pred_desk.values == y
    agreement = {"both_right": int((c_ok & l_ok).sum()), "only_llm_right": int((~c_ok & l_ok).sum()),
                 "only_classic_right": int((c_ok & ~l_ok).sum()), "both_wrong": int((~c_ok & ~l_ok).sum())}

    detail = pd.DataFrame({"complaint_id": ev.complaint_id, "true_desk": y, "classic_pred": cls_pred,
                           "classic_confidence": proba.max(1).round(3), "llm_pred": llm.pred_desk,
                           "llm_confidence": llm.confidence, "llm_raw_answer": llm.raw_answer})
    detail_path = ROOT / "reports" / "eval40_both_routers.csv"
    detail.to_csv(detail_path, index=False)

    c2 = held_out_c2()
    fmt = lambda v: "n/a" if v is None else f"{v:.3f}"
    md = ["# C4: Both routers on the same eval-40 (40 complaints, 5 per desk)", "",
          "| Router | Accuracy | Macro-F1 | Misroutes per 1,000 | Correct (of 40) | Unparseable |",
          "|---|---|---|---|---|---|"]
    for t in table:
        md.append(f"| {t['router']} | {t['accuracy']:.3f} | {t['macro_f1']:.3f} | {t['misroutes_per_1000']:.0f} | "
                  f"{t['correct']} | {'-' if t['unparseable'] is None else t['unparseable']} |")
    md += ["", "Context: the classic model on its 4,000 held-out complaints (real desk mix, 60% Credit reporting) scored "
           f"accuracy {c2['accuracy']:.3f}, macro-F1 {c2['macro_f1']:.3f}, {c2['misroutes_per_1000']:.0f} misroutes per 1,000 "
           "(MLflow run c2_baseline).", "",
           "Note: the eval-40 is balanced (5 per desk), so the biggest-desk baseline is 12.5% here, not 60%. "
           "With 40 complaints, one complaint = 2.5 accuracy points, so small gaps are within noise.", "",
           "## Correct per desk (of 5)", "", "| Desk | Classic | LLM |", "|---|---|---|"]
    md += [f"| {p['desk']} | {p['classic_correct']} | {p['llm_correct']} |" for p in per_desk]
    md += ["", "## Where the two routers agree", "",
           f"Both right: {agreement['both_right']}. Only LLM right: {agreement['only_llm_right']}. "
           f"Only classic right: {agreement['only_classic_right']}. Both wrong: {agreement['both_wrong']}.", "",
           "Full per-complaint detail: reports/eval40_both_routers.csv"]
    OUT_MD.write_text("\n".join(md) + "\n", encoding="utf-8")
    OUT_JSON.write_text(json.dumps({"table": table, "per_desk": per_desk, "agreement": agreement,
                                    "classic_held_out": c2, "n": 40, "baseline_accuracy": 5 / 40}, indent=2), encoding="utf-8")

    mlflow.set_tracking_uri(TRACKING_URI)
    mlflow.set_experiment("halden-comparison")
    with mlflow.start_run(run_name="c4_comparison"):
        mlflow.set_tags({"eval_set": "eval-40", "learner_id": "halden-placeholder-01"})
        mlflow.log_params({f"classic_{k}": str(v) for k, v in BASE_PARAMS.items()})
        for key, t in zip(("baseline", "classic", "llm"), table):
            mlflow.log_metrics({f"{key}_accuracy": t["accuracy"], f"{key}_macro_f1": t["macro_f1"],
                                f"{key}_misroutes_per_1000": t["misroutes_per_1000"]})
        mlflow.log_metric("llm_unparseable_count", table[2]["unparseable"])
        mlflow.log_metrics({f"agree_{k}": v for k, v in agreement.items()})
        for p in (OUT_MD, OUT_JSON, detail_path):
            mlflow.log_artifact(str(p))
        log_confusion(y, cls_pred, "confusion_c4_classic_eval40")
        run_id = mlflow.active_run().info.run_id
    print(OUT_MD.read_text(encoding="utf-8"))
    print("run_id:", run_id)


if __name__ == "__main__":
    main()
