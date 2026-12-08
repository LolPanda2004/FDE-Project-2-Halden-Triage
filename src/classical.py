"""Classical router: TF-IDF + logistic regression, tracked in MLflow.
Run from the repo root:  .venv/Scripts/python src/classical.py
Reused by later phases (B1 tuning, B2 re-split, eval-40, drift).
"""
import os, time
from pathlib import Path
os.environ.setdefault("MLFLOW_DISABLE_AGENT_HINT", "1")

import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import mlflow
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix, classification_report, ConfusionMatrixDisplay
from config import SEED, DESKS

ROOT = Path(__file__).resolve().parent.parent
TRACKING_URI = f"sqlite:///{(ROOT / 'mlflow.db').as_posix()}"
EXPERIMENT = "halden-classical"

# Baseline settings (C2). B1 changes one of these at a time.
BASE_PARAMS = {
    "ngram_range": (1, 2),     # single words and word pairs
    "min_df": 2,               # ignore terms seen in only 1 complaint
    "max_features": 50000,
    "sublinear_tf": True,
    "C": 1.0,                  # regularisation strength (higher = less regularised)
    "class_weight": None,      # None = every complaint counts equally
    "max_iter": 1000,
}


def load_split():
    df = pd.read_csv(ROOT / "data" / "halden_sample.csv")
    split = pd.read_csv(ROOT / "data" / "split.csv")
    df = df.merge(split, on="complaint_id")
    return df[df.split == "train"], df[df.split == "test"]


def build(params):
    return Pipeline([
        ("tfidf", TfidfVectorizer(ngram_range=params["ngram_range"], min_df=params["min_df"],
                                  max_features=params["max_features"], sublinear_tf=params["sublinear_tf"])),
        ("clf", LogisticRegression(C=params["C"], class_weight=params["class_weight"],
                                   max_iter=params["max_iter"], random_state=SEED)),
    ])


def score(y_true, y_pred):
    acc = accuracy_score(y_true, y_pred)
    return {
        "accuracy": acc,
        "macro_f1": f1_score(y_true, y_pred, average="macro"),
        "misroutes_per_1000": (1 - acc) * 1000,
    }


def log_confusion(y_true, y_pred, name):
    cm = confusion_matrix(y_true, y_pred, labels=DESKS)
    pd.DataFrame(cm, index=DESKS, columns=DESKS).to_csv(ROOT / "reports" / f"{name}.csv")
    fig, ax = plt.subplots(figsize=(9, 8))
    ConfusionMatrixDisplay(cm, display_labels=DESKS).plot(ax=ax, xticks_rotation=45, colorbar=False)
    ax.set_title(name)
    fig.tight_layout()
    mlflow.log_figure(fig, f"{name}.png")
    plt.close(fig)
    mlflow.log_artifact(str(ROOT / "reports" / f"{name}.csv"))


def run(run_name, params=None, train=None, test=None, tags=None):
    params = {**BASE_PARAMS, **(params or {})}
    if train is None:
        train, test = load_split()
    mlflow.set_tracking_uri(TRACKING_URI)
    mlflow.set_experiment(EXPERIMENT)
    with mlflow.start_run(run_name=run_name):
        mlflow.set_tags({"router": "classical", **(tags or {})})
        mlflow.log_params({k: str(v) for k, v in params.items()})
        mlflow.log_params({"seed": SEED, "train_rows": len(train), "test_rows": len(test)})
        model = build(params)
        t0 = time.time()
        model.fit(train["narrative"], train["desk"])        # trained on the TRAIN split only
        mlflow.log_metric("train_seconds", time.time() - t0)
        pred = model.predict(test["narrative"])              # scored on the HELD-OUT split
        metrics = score(test["desk"], pred)
        mlflow.log_metrics(metrics)
        report = classification_report(test["desk"], pred, labels=DESKS, digits=3, zero_division=0)
        mlflow.log_text(report, "per_desk_report.txt")
        for desk, f1 in zip(DESKS, f1_score(test["desk"], pred, labels=DESKS, average=None, zero_division=0)):
            mlflow.log_metric(f"f1_{desk.replace(' ', '_')}", f1)
        log_confusion(test["desk"], pred, f"confusion_{run_name}")
        run_id = mlflow.active_run().info.run_id
    return model, metrics, report, run_id


if __name__ == "__main__":
    (ROOT / "reports").mkdir(exist_ok=True)
    model, metrics, report, run_id = run("c2_baseline")
    print("run_id:", run_id)
    print({k: round(v, 4) for k, v in metrics.items()})
    print(report)
