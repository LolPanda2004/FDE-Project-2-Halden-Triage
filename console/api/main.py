"""Halden Router Console: read-only API.
Run from the repo root:
    .venv\\Scripts\\python.exe -m uvicorn console.api.main:app --port 8000
Read-only: never writes to mlflow.db, data/, reports/ or call_log.csv, and never calls an LLM.
"""
import os
os.environ.setdefault("MLFLOW_DISABLE_AGENT_HINT", "1")
import ast
import json
import math
import re
import sys
import tempfile
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "src"))

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from mlflow.tracking import MlflowClient

from config import DESKS, SEED, CALL_CAP
from classical import load_split, build, TRACKING_URI, EXPERIMENT

app = FastAPI(title="Halden Router Console API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

_client = MlflowClient(tracking_uri=TRACKING_URI)
_cache = {}
_lock = threading.Lock()


# ---------- helpers ----------
def safe(v):
    """Turn numpy / NaN values into plain JSON-safe Python values."""
    if isinstance(v, dict):
        return {str(k): safe(x) for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [safe(x) for x in v]
    if isinstance(v, np.generic):
        v = v.item()
    if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
        return None
    return v


def num(x):
    """Whole floats become ints (e.g. a median of 790.0 -> 790)."""
    x = float(x)
    return int(x) if x.is_integer() else x


def _iso(ms):
    return pd.Timestamp(ms, unit="ms", tz="UTC").isoformat() if ms else None


def _run_summary(r):
    return {
        "run_id": r.info.run_id,
        "run_name": r.info.run_name,
        "start_time": _iso(r.info.start_time),
        "status": r.info.status,
        "params": {k: str(v) for k, v in r.data.params.items()},
        "metrics": safe({k: float(v) for k, v in r.data.metrics.items()}),
    }


def _classical_runs():
    exp = _client.get_experiment_by_name(EXPERIMENT)
    if exp is None:
        return []
    return _client.search_runs([exp.experiment_id], order_by=["attribute.start_time DESC"])


def _get_run(run_id):
    ids = {r.info.run_id: r for r in _classical_runs()}
    if run_id not in ids:
        raise HTTPException(404, f"Run '{run_id}' not found in {EXPERIMENT}.")
    return ids[run_id]


def _parse_params(params):
    out = {}
    for k, v in params.items():
        try:
            out[k] = ast.literal_eval(v)
        except (ValueError, SyntaxError):
            out[k] = v
    return out


# ---------- audit (same computation as src/c1_audit.py, without writing files) ----------
def compute_audit():
    if "audit" in _cache:
        return _cache["audit"]
    df = pd.read_csv(ROOT / "data" / "halden_sample.csv")
    split = pd.read_csv(ROOT / "data" / "split.csv")
    mix = df["desk"].value_counts()
    share = (mix / len(df)).round(4)
    majority_desk = mix.index[0]
    majority_acc = mix.iloc[0] / len(df)
    length = df["narrative"].str.len()
    mask_share = df["narrative"].str.contains("XXXX", regex=False).mean()
    first60 = df["narrative"].str[:60]
    dup_exact = first60.duplicated(keep=False).sum()
    dup_groups = (first60.value_counts() > 1).sum()
    dup_nocase = first60.str.lower().duplicated(keep=False).sum()
    top_openings = first60[first60.duplicated(keep=False)].value_counts().head(5)

    m = df.merge(split, on="complaint_id")
    train, test = m[m.split == "train"], m[m.split == "test"]
    cross = set(train["narrative"].str[:60]) & set(test["narrative"].str[:60])
    test_rows_with_cross = test["narrative"].str[:60].isin(cross).sum()
    tr_counts, te_counts = train["desk"].value_counts(), test["desk"].value_counts()

    my_reading = None
    audit_md = ROOT / "reports" / "audit.md"
    if audit_md.exists():
        text = audit_md.read_text(encoding="utf-8")
        mt = re.search(r"^## What the baseline means \(my reading\)\s*\n(.*?)(?=^## |\Z)", text, re.S | re.M)
        if mt and mt.group(1).strip():
            my_reading = mt.group(1).strip()

    result = safe({
        "rows": len(df),
        "missing_values": int(df.isna().sum().sum()),
        "desks": [{"desk": d, "complaints": int(mix[d]), "share": float(share[d]),
                   "train": int(tr_counts.get(d, 0)), "test": int(te_counts.get(d, 0))} for d in mix.index],
        "measures": {
            "majority_desk": majority_desk,
            "majority_accuracy": float(majority_acc),
            "median_length": num(length.median()),
            "p99_length": float(length.quantile(0.99)),
            "xxxx_share": float(mask_share),
            "dup_first60_rows": int(dup_exact),
            "dup_first60_groups": int(dup_groups),
            "dup_first60_nocase_rows": int(dup_nocase),
        },
        "top_openings": [{"opening": o, "count": int(c)} for o, c in top_openings.items()],
        "split": {"seed": SEED, "test_size": 0.2, "stratified_by": "desk",
                  "train_rows": len(train), "test_rows": len(test),
                  "openings_both_sides": len(cross),
                  "test_rows_with_shared_opening": int(test_rows_with_cross)},
        "my_reading": my_reading,
    })
    _cache["audit"] = result
    return result


# ---------- budget (read call_log.csv directly; src/llm.py loads .env on import) ----------
def _call_log():
    path = ROOT / "call_log.csv"
    if not path.exists():
        return pd.DataFrame(columns=["timestamp", "provider", "model", "purpose", "ok", "error"])
    return pd.read_csv(path)


# ---------- endpoints ----------
@app.get("/api/health")
def health():
    return {"ok": True}


# ---------- Phase 3 comparison (eval-40: both routers on the same 40 complaints) ----------
COMPARE_JSON = ROOT / "reports" / "comparison_eval40.json"
BOTH_CSV = ROOT / "reports" / "eval40_both_routers.csv"
EVAL40_CSV = ROOT / "data" / "eval40.csv"
HELD_OUT_LABEL = "held-out (4,000)"
EVAL40_LABEL = "eval-40 (40)"


def _comparison():
    """comparison_eval40.json, or None if it does not exist yet."""
    if not COMPARE_JSON.exists():
        return None
    return json.loads(COMPARE_JSON.read_text(encoding="utf-8"))


def _eval40_row(comp, key):
    """Pick the classic or LLM row from the comparison table (row order: baseline, classic, LLM)."""
    if not comp:
        return None
    word = {"classical": "classic", "llm": "llm"}[key]
    row = next((r for r in comp.get("table", []) if r["router"].lower().startswith(word)), None)
    if row is None:
        return None
    return safe({k: row.get(k) for k in ("accuracy", "macro_f1", "misroutes_per_1000", "correct")})


def _run_by_name(exp_name, run_name):
    exp = _client.get_experiment_by_name(exp_name)
    if exp is None:
        return None
    runs = _client.search_runs([exp.experiment_id],
                               filter_string=f"attributes.run_name = '{run_name}'",
                               order_by=["attribute.start_time DESC"], max_results=1)
    return runs[0] if runs else None


def _artifact_text(run_id, path):
    key = ("text", run_id, path)
    if key in _cache:
        return _cache[key]
    if path not in {a.path for a in _client.list_artifacts(run_id)}:
        return None
    with tempfile.TemporaryDirectory() as tmp:
        local = _client.download_artifacts(run_id, path, tmp)
        text = Path(local).read_text(encoding="utf-8")
    _cache[key] = text
    return text


def _router_entry(key, name, run, eval_set=None, eval40=None):
    if run is None:
        return {"key": key, "name": name, "status": "not_run", "run_id": None, "run_name": None,
                "accuracy": None, "macro_f1": None, "misroutes_per_1000": None,
                "eval_set": None, "eval40": eval40}
    m = run.data.metrics
    return safe({"key": key, "name": name, "status": "done", "run_id": run.info.run_id,
                 "run_name": run.info.run_name, "accuracy": m.get("accuracy"),
                 "macro_f1": m.get("macro_f1"), "misroutes_per_1000": m.get("misroutes_per_1000"),
                 "eval_set": eval_set, "eval40": eval40})


@app.get("/api/overview")
def overview():
    a = compute_audit()
    classical = next((r for r in _classical_runs() if r.info.run_name == "c2_baseline"), None)
    llm_run = None
    llm_exps = [e for e in _client.search_experiments() if "llm" in e.name.lower()]
    if llm_exps:
        runs = _client.search_runs([e.experiment_id for e in llm_exps],
                                   filter_string="attributes.status = 'FINISHED'",
                                   order_by=["attribute.start_time DESC"], max_results=1)
        llm_run = runs[0] if runs else None
    comp = _comparison()
    return {
        "rows": a["rows"], "train_rows": a["split"]["train_rows"], "test_rows": a["split"]["test_rows"],
        "majority_desk": a["measures"]["majority_desk"],
        "majority_accuracy": a["measures"]["majority_accuracy"],
        "routers": [
            _router_entry("classical", "Classic model (TF-IDF + logistic regression)", classical,
                          HELD_OUT_LABEL, _eval40_row(comp, "classical")),
            # The LLM run's metrics are on the eval-40 (n=40), not the 4,000 held-out complaints.
            _router_entry("llm", "LLM router", llm_run,
                          EVAL40_LABEL if llm_run is not None else None,
                          _eval40_row(comp, "llm")),
        ],
        "eval40_baseline_accuracy": comp.get("baseline_accuracy") if comp else None,
        "llm_calls_used": len(_call_log()),
        "llm_call_cap": CALL_CAP,
    }


@app.get("/api/audit")
def audit():
    return compute_audit()


@app.get("/api/runs")
def runs():
    return [_run_summary(r) for r in _classical_runs()]


def _confusion(run_id):
    key = ("confusion", run_id)
    if key in _cache:
        return _cache[key]
    arts = [a.path for a in _client.list_artifacts(run_id)
            if a.path.startswith("confusion_") and a.path.endswith(".csv")]
    if not arts:
        raise HTTPException(404, f"Run '{run_id}' has no confusion_*.csv artifact.")
    with tempfile.TemporaryDirectory() as tmp:
        local = _client.download_artifacts(run_id, arts[0], tmp)
        cm = pd.read_csv(local, index_col=0)
    cm = cm.reindex(index=DESKS, columns=DESKS).fillna(0).astype(int)
    _cache[key] = cm.values.tolist()
    return _cache[key]


@app.get("/api/runs/{run_id}")
def run_detail(run_id: str):
    r = _get_run(run_id)
    cm = _confusion(run_id)
    arr = np.array(cm)
    total, correct = int(arr.sum()), int(np.trace(arr))
    per_desk = []
    for i, d in enumerate(DESKS):
        tp, support, predicted = int(arr[i, i]), int(arr[i, :].sum()), int(arr[:, i].sum())
        p = tp / predicted if predicted else 0.0
        rec = tp / support if support else 0.0
        f1 = 2 * p * rec / (p + rec) if (p + rec) else 0.0
        per_desk.append({"desk": d, "support": support, "correct": tp,
                         "precision": p, "recall": rec, "f1": f1})
    wrong = arr.sum(axis=0) - np.diag(arr)
    wrong_by_predicted = sorted(
        [{"desk": d, "count": int(wrong[i])} for i, d in enumerate(DESKS) if wrong[i] > 0],
        key=lambda x: -x["count"])
    return safe({**_run_summary(r), "labels": DESKS, "confusion": cm, "per_desk": per_desk,
                 "total": total, "correct": correct, "wrong_by_predicted": wrong_by_predicted,
                 "majority_accuracy": compute_audit()["measures"]["majority_accuracy"]})


def _reproduce(run):
    run_id = run.info.run_id
    key = ("repro", run_id)
    with _lock:
        if key in _cache:
            return _cache[key]
        params = _parse_params(run.data.params)
        train, test = load_split()
        model = build(params)
        model.fit(train["narrative"], train["desk"])
        proba = model.predict_proba(test["narrative"])
        classes = list(model.classes_)
        pred = np.array(classes)[proba.argmax(axis=1)]
        acc = float((pred == test["desk"].values).mean())
        logged = run.data.metrics.get("accuracy")
        res = {
            "test": test[["complaint_id", "date_received", "narrative", "desk"]].reset_index(drop=True),
            "proba": proba, "classes": classes, "pred": pred, "accuracy": acc,
            "reproduced": logged is not None and abs(acc - logged) < 1e-6,
        }
        _cache[key] = res
        return res


@app.get("/api/runs/{run_id}/examples")
def examples(run_id: str, true: str, pred: str,
             limit: int = Query(10, ge=1, le=50), offset: int = Query(0, ge=0)):
    for name, v in (("true", true), ("pred", pred)):
        if v not in DESKS:
            raise HTTPException(400, f"Unknown desk for '{name}': {v!r}. Use one of {DESKS}.")
    r = _get_run(run_id)
    res = _reproduce(r)
    test, proba, classes = res["test"], res["proba"], res["classes"]
    mask = (test["desk"].values == true) & (res["pred"] == pred)
    idx = np.where(mask)[0]
    conf = proba[idx].max(axis=1) if len(idx) else np.array([])
    order = idx[np.argsort(-conf, kind="stable")]
    items = []
    for i in order[offset:offset + limit]:
        row = test.iloc[i]
        top = np.argsort(-proba[i])[:3]
        items.append({
            "complaint_id": row["complaint_id"],
            "date_received": str(row["date_received"]),
            "narrative": row["narrative"],
            "true_desk": row["desk"],
            "pred_desk": res["pred"][i],
            "confidence": float(proba[i].max()),
            "top3": [{"desk": classes[j], "prob": float(proba[i, j])} for j in top],
        })
    return safe({"run_id": run_id, "true": true, "pred": pred, "total": int(len(idx)),
                 "reproduced": bool(res["reproduced"]), "reproduced_accuracy": res["accuracy"],
                 "items": items})


@app.get("/api/budget")
def budget():
    log = _call_log()
    calls = [{"timestamp": str(row["timestamp"]), "provider": str(row["provider"]),
              "model": str(row["model"]), "purpose": "" if pd.isna(row["purpose"]) else str(row["purpose"]),
              "ok": str(row["ok"]).strip().lower() == "true"} for _, row in log.iterrows()]
    return {"used": len(log), "cap": CALL_CAP, "calls": calls}


@app.get("/api/compare")
def compare():
    comp = _comparison()
    empty = {"available": False, "n": None, "baseline_accuracy": None, "table": [], "per_desk": [],
             "agreement": None, "classic_held_out": None, "llm_run": None, "comparison_run_id": None,
             "items": []}
    if comp is None:
        return empty

    llm_run = None
    r = _run_by_name("halden-llm", "c3_llm_eval40")
    if r is not None:
        llm_run = {**{k: v for k, v in _run_summary(r).items() if k in ("run_id", "run_name", "params", "metrics")},
                   "prompt_template": _artifact_text(r.info.run_id, "prompt_template.txt"),
                   "mapping_rule": _artifact_text(r.info.run_id, "mapping_rule.txt")}
    c4 = _run_by_name("halden-comparison", "c4_comparison")

    items = []
    if BOTH_CSV.exists():
        both = pd.read_csv(BOTH_CSV, dtype={"complaint_id": str, "llm_raw_answer": str})
        if EVAL40_CSV.exists():
            ev = pd.read_csv(EVAL40_CSV, dtype={"complaint_id": str},
                             usecols=["complaint_id", "date_received", "narrative"])  # never send `product`
            both = both.merge(ev, on="complaint_id", how="left")
        for _, row in both.iterrows():
            lc = row.get("llm_confidence")
            items.append({
                "complaint_id": row["complaint_id"],
                "date_received": None if pd.isna(row.get("date_received")) else str(row["date_received"]),
                "narrative": None if pd.isna(row.get("narrative")) else str(row["narrative"]),
                "true_desk": row["true_desk"],
                "classic_pred": row["classic_pred"],
                "classic_confidence": float(row["classic_confidence"]),
                "classic_right": bool(row["classic_pred"] == row["true_desk"]),
                "llm_pred": None if pd.isna(row["llm_pred"]) else str(row["llm_pred"]),
                "llm_confidence": None if pd.isna(lc) else float(lc),
                "llm_raw_answer": "" if pd.isna(row["llm_raw_answer"]) else str(row["llm_raw_answer"]),
                "llm_right": bool(row["llm_pred"] == row["true_desk"]),
            })

    return safe({
        "available": True,
        "n": comp.get("n"),
        "baseline_accuracy": comp.get("baseline_accuracy"),
        "table": comp.get("table", []),
        "per_desk": comp.get("per_desk", []),
        "agreement": comp.get("agreement"),
        "classic_held_out": comp.get("classic_held_out"),
        "llm_run": llm_run,
        "comparison_run_id": c4.info.run_id if c4 is not None else None,
        "items": items,
    })
