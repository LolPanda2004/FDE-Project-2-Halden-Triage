# A3: Drift check (drift_window.csv, Nov-Dec 2025) vs held-out test

Held-out: 4,000 complaints (2023-09-01 to 2024-03-31). Drift window: 2,000 complaints (2025-11-01 to 2025-12-31).

## Desk mix

| Desk | Held-out share | Drift share | Change (points) |
|---|---|---|---|
| Credit reporting | 60.4% | 53.5% | -6.9 |
| Debt collection | 10.9% | 13.5% | +2.6 |
| Cards | 9.0% | 9.7% | +0.7 |
| Bank and transfers | 9.9% | 14.4% | +4.5 |
| Mortgage | 3.3% | 2.7% | -0.6 |
| Student loan | 3.1% | 1.4% | -1.7 |
| Vehicle loan | 1.9% | 2.5% | +0.6 |
| Other lending | 1.5% | 2.4% | +0.9 |

## Narrative length (characters)

| | Held-out | Drift |
|---|---|---|
| Median | 776 | 965 |
| 99th percentile | 4642 | 4791 |
| Share containing XXXX | 85.6% | 81.9% |

## Scores

| Model | Set | Accuracy | Macro-F1 | Misroutes per 1,000 | Always-biggest-desk baseline |
|---|---|---|---|---|---|
| c2 settings | held-out | 0.8615 | 0.6943 | 138.5 | 0.604 |
| c2 settings | drift | 0.8260 | 0.6516 | 174.0 | 0.535 |
| B1 winner (balanced) | held-out | 0.8387 | 0.7522 | 161.2 | 0.604 |
| B1 winner (balanced) | drift | 0.8485 | 0.7555 | 151.5 | 0.535 |

## Per-desk recall, c2 settings (held-out -> drift)

| Desk | Held-out | Drift | Change |
|---|---|---|---|
| Credit reporting | 0.97 | 0.98 | +0.01 |
| Debt collection | 0.60 | 0.58 | -0.02 |
| Cards | 0.74 | 0.65 | -0.09 |
| Bank and transfers | 0.90 | 0.87 | -0.02 |
| Mortgage | 0.74 | 0.72 | -0.01 |
| Student loan | 0.78 | 0.52 | -0.26 |
| Vehicle loan | 0.39 | 0.31 | -0.08 |
| Other lending | 0.07 | 0.06 | -0.01 |

**My finding:** _(write here: what changed, what did not, and is it important?)_

**What I would monitor in production:** _(write here)_
