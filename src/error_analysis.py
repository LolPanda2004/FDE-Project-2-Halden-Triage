"""B2: (1) the 3 desk pairs the B1 winner confuses most, with 5 misrouted complaints from each;
(2) a grouped re-split where complaints sharing the same first 60 characters stay on one side, compared with the first split.
Run from the repo root:  .venv/Scripts/python src/error_analysis.py
Writes reports/b2_error_analysis.md and reports/b2_resplit.md; logs runs b2_grouped_resplit_* (halden-classical). No LLM calls.
"""
import os
from pathlib import Path
os.environ.setdefault("MLFLOW_DISABLE_AGENT_HINT", "1")

import numpy as np
import pandas as pd
import mlflow
from sklearn.model_selection import StratifiedGroupKFold

from config import SEED, DESKS
from classical import run, build, load_split, score, BASE_PARAMS, TRACKING_URI, EXPERIMENT

ROOT = Path(__file__).resolve().parent.parent
WINNER = {"class_weight": "balanced"}          # B1 winner by macro-F1 (b1_class_weight_balanced)
PAIRS, PER_PAIR = 3, 5


def error_pairs():
    train, test = load_split()
    model = build({**BASE_PARAMS, **WINNER}).fit(train["narrative"], train["desk"])
    proba = model.predict_proba(test["narrative"])
    test = test.assign(pred=model.classes_[proba.argmax(1)], confidence=proba.max(1))
    wrong = test[test.desk != test.pred]
    counts = wrong.groupby(["desk", "pred"]).size().sort_values(ascending=False)
    md = ["# B2: The 3 desk pairs the tuned model (class_weight=balanced) confuses most", "",
          f"Held-out test: {len(test):,} complaints, {len(wrong):,} misrouted.", "",
          "| Rank | True desk -> sent to | Misrouted |", "|---|---|---|"]
    md += [f"| {i} | {t} -> {p} | {n} |" for i, ((t, p), n) in enumerate(counts.head(8).items(), 1)]
    md += ["", "The 5 complaints per pair are a random sample (seed 42), not hand-picked. Read each one and write ONE specific",
           "cause per pair (a word, company type, template or situation that pulls it to the wrong desk), not \"the text is similar\".", ""]
    for i, ((t, p), n) in enumerate(counts.head(PAIRS).items(), 1):
        sample = wrong[(wrong.desk == t) & (wrong.pred == p)].sample(n=min(PER_PAIR, n), random_state=SEED)
        md += [f"## Pair {i}: {t} -> {p} ({n} misrouted)", ""]
        for j, r in enumerate(sample.itertuples(), 1):
            text = r.narrative.replace("\n", " ")
            md += [f"**{i}.{j} Complaint {r.complaint_id}** (model {r.confidence:.0%} sure, product field: {r.product})", "",
                   f"> {text[:1200]}{' [...]' if len(text) > 1200 else ''}", ""]
        md += [f"**My cause for pair {i}:** _(write here)_", ""]
    (ROOT / "reports" / "b2_error_analysis.md").write_text("\n".join(md), encoding="utf-8")
    return counts.head(PAIRS)


def grouped_resplit():
    df = pd.read_csv(ROOT / "data" / "halden_sample.csv")
    groups = df["narrative"].str[:60]
    # 5 folds stratified by desk, grouped by opening -> one fold = ~20% test, no opening on both sides
    sgkf = StratifiedGroupKFold(n_splits=5, shuffle=True, random_state=SEED)
    tr_idx, te_idx = next(sgkf.split(df, df["desk"], groups))
    train, test = df.iloc[tr_idx], df.iloc[te_idx]
    shared = len(set(groups.iloc[tr_idx]) & set(groups.iloc[te_idx]))
    pd.DataFrame({"complaint_id": df.complaint_id, "split": np.where(np.isin(np.arange(len(df)), te_idx), "test", "train")}) \
        .to_csv(ROOT / "data" / "split_grouped.csv", index=False)

    results = {}
    for label, params in (("baseline", {}), ("balanced", WINNER)):
        _, m, _, rid = run(f"b2_grouped_resplit_{label}", params=params, train=train, test=test,
                           tags={"phase": "B2", "split": "grouped by first 60 chars"})
        results[label] = (m, rid)

    mlflow.set_tracking_uri(TRACKING_URI)
    def get(name):
        r = mlflow.search_runs(experiment_names=[EXPERIMENT], filter_string=f"tags.mlflow.runName = '{name}'").iloc[0]
        return {k: r[f"metrics.{k}"] for k in ("accuracy", "macro_f1", "misroutes_per_1000")}
    first = {"baseline": get("c2_baseline"), "balanced": get("b1_class_weight_balanced")}

    # how much of the first split's test set carried an opening also seen in training
    old_train, old_test = load_split()
    tr60 = set(old_train.narrative.str[:60])
    carried = old_test.narrative.str[:60].isin(tr60)
    model = build(BASE_PARAMS).fit(old_train.narrative, old_train.desk)
    pred = model.predict(old_test.narrative)
    acc_carried = (pred[carried.values] == old_test.desk[carried].values).mean()
    acc_fresh = (pred[~carried.values] == old_test.desk[~carried].values).mean()

    md = ["# B2: Grouped re-split (leakage check)", "",
          "First split: random stratified 80/20 (seed 42). Grouped split: stratified by desk AND grouped by the first 60",
          f"characters, so a repeated opening is never on both sides ({len(train):,} train / {len(test):,} test; openings on both sides: {shared}).", "",
          "| Settings | Split | Accuracy | Macro-F1 | Misroutes per 1,000 |", "|---|---|---|---|---|"]
    for label in ("baseline", "balanced"):
        f, g = first[label], results[label][0]
        md += [f"| {label} | first (random) | {f['accuracy']:.4f} | {f['macro_f1']:.4f} | {f['misroutes_per_1000']:.1f} |",
               f"| {label} | grouped | {g['accuracy']:.4f} | {g['macro_f1']:.4f} | {g['misroutes_per_1000']:.1f} |",
               f"| {label} | change | {g['accuracy'] - f['accuracy']:+.4f} | {g['macro_f1'] - f['macro_f1']:+.4f} | {g['misroutes_per_1000'] - f['misroutes_per_1000']:+.1f} |"]
    md += ["", "Inside the first split's test set (baseline model):", "",
           f"- {carried.sum():,} of {len(old_test):,} test complaints ({carried.mean():.1%}) start with an opening that also appears in training: accuracy {acc_carried:.3f}.",
           f"- The other {(~carried).sum():,} ({(~carried).mean():.1%}): accuracy {acc_fresh:.3f}.", "",
           "**My reading:** _(write here: did the first split leak test data into training? what does it say about real traffic, where templates also repeat?)_"]
    (ROOT / "reports" / "b2_resplit.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print("\n".join(md))


if __name__ == "__main__":
    print(error_pairs())
    grouped_resplit()
