"""B1: tuning runs for the classical router. Each run changes ONE setting from c2_baseline.
Run from the repo root:  .venv/Scripts/python src/tuning.py
Logs runs b1_* to MLflow experiment halden-classical and writes reports/b1_tuning.md. No LLM calls.
"""
import os
from pathlib import Path
os.environ.setdefault("MLFLOW_DISABLE_AGENT_HINT", "1")

import mlflow
import pandas as pd

from classical import run, TRACKING_URI, EXPERIMENT, BASE_PARAMS

ROOT = Path(__file__).resolve().parent.parent

# name -> (the one setting changed, its new value)
CHANGES = {
    "b1_class_weight_balanced": ("class_weight", "balanced"),   # small desks count more in training
    "b1_ngram_1_1":             ("ngram_range", (1, 1)),        # single words only
    "b1_ngram_1_3":             ("ngram_range", (1, 3)),        # add three-word phrases
    "b1_C_0.25":                ("C", 0.25),                    # stronger regularisation (simpler model)
    "b1_C_4":                   ("C", 4.0),                     # weaker regularisation (fits training data more closely)
}


def main():
    rows = []
    for name, (key, value) in CHANGES.items():
        _, m, _, rid = run(name, params={key: value}, tags={"phase": "B1", "changed": key})
        rows.append({"run": name, "changed": f"{key}: {BASE_PARAMS[key]} -> {value}", **m, "run_id": rid})
        print(name, {k: round(v, 4) for k, v in m.items()})

    mlflow.set_tracking_uri(TRACKING_URI)
    base = mlflow.search_runs(experiment_names=[EXPERIMENT], filter_string="tags.mlflow.runName = 'c2_baseline'").iloc[0]
    rows.insert(0, {"run": "c2_baseline", "changed": "(none: baseline)", "accuracy": base["metrics.accuracy"],
                    "macro_f1": base["metrics.macro_f1"], "misroutes_per_1000": base["metrics.misroutes_per_1000"],
                    "run_id": base["run_id"]})
    df = pd.DataFrame(rows).sort_values("macro_f1", ascending=False)
    winner = df.iloc[0]

    def recall_line(run_id):
        r = mlflow.get_run(run_id).data.metrics
        return ", ".join(f"{k[3:].replace('_', ' ')} {v:.2f}" for k, v in r.items() if k.startswith("f1_"))

    md = ["# B1: Tuning runs (classic model, 4,000 held-out complaints)", "",
          "Each run changes one setting from `c2_baseline`. Sorted by macro-F1 (the selection metric).", "",
          "| Run | Setting changed | Macro-F1 | Accuracy | Misroutes per 1,000 |", "|---|---|---|---|---|"]
    md += [f"| {r.run} | {r.changed} | {r.macro_f1:.4f} | {r.accuracy:.4f} | {r.misroutes_per_1000:.1f} |" for r in df.itertuples()]
    md += ["", f"Highest macro-F1: **{winner.run}** ({winner.macro_f1:.4f}).", "",
           "Per-desk F1 (winner vs baseline):", "",
           f"- {winner.run}: {recall_line(winner.run_id)}",
           f"- c2_baseline: {recall_line(base['run_id'])}"]
    (ROOT / "reports" / "b1_tuning.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print("\n".join(md))


if __name__ == "__main__":
    main()
