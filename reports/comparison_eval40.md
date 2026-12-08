# C4: Both routers on the same eval-40 (40 complaints, 5 per desk)

| Router | Accuracy | Macro-F1 | Misroutes per 1,000 | Correct (of 40) | Unparseable |
|---|---|---|---|---|---|
| Always pick the biggest desk (Credit reporting) | 0.125 | 0.028 | 875 | 5 | - |
| Classic model (TF-IDF + logistic regression) | 0.675 | 0.638 | 325 | 27 | 0 |
| LLM router (40 answers) | 0.750 | 0.748 | 250 | 30 | 0 |

Context: the classic model on its 4,000 held-out complaints (real desk mix, 60% Credit reporting) scored accuracy 0.862, macro-F1 0.694, 138 misroutes per 1,000 (MLflow run c2_baseline).

Note: the eval-40 is balanced (5 per desk), so the biggest-desk baseline is 12.5% here, not 60%. With 40 complaints, one complaint = 2.5 accuracy points, so small gaps are within noise.

## Correct per desk (of 5)

| Desk | Classic | LLM |
|---|---|---|
| Credit reporting | 5 | 5 |
| Debt collection | 4 | 3 |
| Cards | 4 | 3 |
| Bank and transfers | 5 | 5 |
| Mortgage | 3 | 4 |
| Student loan | 5 | 5 |
| Vehicle loan | 1 | 4 |
| Other lending | 0 | 1 |

## Where the two routers agree

Both right: 25. Only LLM right: 5. Only classic right: 2. Both wrong: 8.

Full per-complaint detail: reports/eval40_both_routers.csv
