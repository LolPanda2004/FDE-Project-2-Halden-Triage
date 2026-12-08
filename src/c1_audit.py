"""C1: audit halden_sample.csv and make a stratified 80/20 split with a fixed seed.
Run from the repo root:  .venv/Scripts/python src/c1_audit.py
Writes reports/audit.md and data/split.csv (complaint_id -> train/test).
"""
from pathlib import Path
import pandas as pd
from sklearn.model_selection import train_test_split
from config import SEED

ROOT = Path(__file__).resolve().parent.parent
df = pd.read_csv(ROOT / "data" / "halden_sample.csv")

# 1. Share of complaints in each desk
mix = df["desk"].value_counts()
share = (mix / len(df)).round(4)

# 2. Accuracy of always predicting the most common desk
majority_desk = mix.index[0]
majority_acc = mix.iloc[0] / len(df)

# 3. Narrative length (characters)
length = df["narrative"].str.len()
median_len = length.median()
p99_len = length.quantile(0.99)

# 4. Share of narratives containing the mask token XXXX
mask_share = df["narrative"].str.contains("XXXX", regex=False).mean()

# 5. Narratives sharing the same first 60 characters with another narrative
first60 = df["narrative"].str[:60]
dup_exact = first60.duplicated(keep=False).sum()
dup_groups = (first60.value_counts() > 1).sum()
dup_nocase = first60.str.lower().duplicated(keep=False).sum()
top_openings = first60[first60.duplicated(keep=False)].value_counts().head(5)

# Split: 80/20, stratified by desk, fixed seed
train, test = train_test_split(df, test_size=0.2, stratify=df["desk"], random_state=SEED)
split = pd.concat([
    pd.DataFrame({"complaint_id": train["complaint_id"], "split": "train"}),
    pd.DataFrame({"complaint_id": test["complaint_id"], "split": "test"}),
])
split.to_csv(ROOT / "data" / "split.csv", index=False)

# How many first-60 openings appear on BOTH sides of the split (leakage signal for B2)
cross = set(train["narrative"].str[:60]) & set(test["narrative"].str[:60])
test_rows_with_cross = test["narrative"].str[:60].isin(cross).sum()

desk_table = pd.DataFrame({
    "complaints": mix,
    "share": share,
    "train": train["desk"].value_counts(),
    "test": test["desk"].value_counts(),
})

report = f"""# C1 Audit: halden_sample.csv

Rows: {len(df):,}. Missing values: {int(df.isna().sum().sum())}.

## Desk mix
{desk_table.to_markdown()}

## Audit measures
| Measure | Value |
|---|---|
| Most common desk | {majority_desk} |
| Accuracy of always predicting it | {majority_acc:.3f} |
| Median narrative length (chars) | {median_len:.0f} |
| 99th percentile length (chars) | {p99_len:.0f} |
| Share of narratives containing XXXX | {mask_share:.3f} |
| Narratives sharing first 60 chars with another (exact) | {dup_exact:,} (in {dup_groups:,} groups) |
| Same, ignoring capitalisation | {dup_nocase:,} |

## Most repeated openings
{top_openings.rename("count").to_markdown()}

## Split
Stratified by desk, test_size=0.2, random_state={SEED}: {len(train):,} train / {len(test):,} test.
Openings (first 60 chars) present on both sides: {len(cross):,}; test rows carrying one: {test_rows_with_cross:,}.
"""
(ROOT / "reports").mkdir(exist_ok=True)
(ROOT / "reports" / "audit.md").write_text(report, encoding="utf-8")
print(report)

# Learner's reading of the baseline (written by the learner; kept in the report on every rerun)
NOTE = """
## What the baseline means (my reading)
A router that always predicts Credit reporting already scores 0.604 accuracy, so 60.4% is the starting line, not zero. If our model reaches about 86%, its real contribution is the gap of roughly 26 points, and we need to understand which desks and which signals in the text produced that gain. Overall accuracy is driven by the largest desks. A router could misroute every complaint for the four smallest desks (about 10% of traffic) and still score around 90%, so those failures stay hidden behind the big-desk successes. For that reason we report macro-F1, which weighs all eight desks equally, plus a per-desk breakdown, so we can see where each desk improves or fails and find the problems specific to each one.
"""
with open(ROOT / "reports" / "audit.md", "a", encoding="utf-8") as f:
    f.write(NOTE)
