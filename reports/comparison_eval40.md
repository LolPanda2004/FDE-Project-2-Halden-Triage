# C4: Both routers on the same eval-40 (40 complaints, 5 per desk)

| Router | Accuracy | Macro-F1 | Misroutes per 1,000 | Correct (of 40) | Unparseable |
|---|---|---|---|---|---|
| Always pick the biggest desk (Credit reporting) | 0.125 | 0.028 | 875 | 5 | - |
| Classic model (TF-IDF + logistic regression) | 0.500 | 0.452 | 500 | 20 | 0 |
| LLM router (40 answers) | 0.775 | 0.785 | 225 | 31 | 0 |

Context: the classic model on its 4,000 held-out complaints (real desk mix, 60% Credit reporting) scored accuracy 0.862, macro-F1 0.694, 138 misroutes per 1,000 (MLflow run c2_baseline).

Note: the eval-40 is balanced (5 per desk), so the biggest-desk baseline is 12.5% here, not 60%. With 40 complaints, one complaint = 2.5 accuracy points, so small gaps are within noise.

## Correct per desk (of 5)

| Desk | Classic | LLM |
|---|---|---|
| Credit reporting | 5 | 5 |
| Debt collection | 3 | 3 |
| Cards | 2 | 3 |
| Bank and transfers | 4 | 4 |
| Mortgage | 2 | 4 |
| Student loan | 4 | 5 |
| Vehicle loan | 0 | 4 |
| Other lending | 0 | 3 |

## Where the two routers agree

Both right: 19. Only LLM right: 12. Only classic right: 1. Both wrong: 8.

Full per-complaint detail: reports/eval40_both_routers.csv
