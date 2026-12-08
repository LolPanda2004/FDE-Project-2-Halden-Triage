# B1: Tuning runs (classic model, 4,000 held-out complaints)

Each run changes one setting from `c2_baseline`. Sorted by macro-F1 (the selection metric).

| Run | Setting changed | Macro-F1 | Accuracy | Misroutes per 1,000 |
|---|---|---|---|---|
| b1_class_weight_balanced | class_weight: None -> balanced | 0.7522 | 0.8387 | 161.2 |
| b1_C_4 | C: 1.0 -> 4.0 | 0.7432 | 0.8690 | 131.0 |
| b1_ngram_1_1 | ngram_range: (1, 2) -> (1, 1) | 0.7281 | 0.8635 | 136.5 |
| c2_baseline | (none: baseline) | 0.6943 | 0.8615 | 138.5 |
| b1_ngram_1_3 | ngram_range: (1, 2) -> (1, 3) | 0.6914 | 0.8600 | 140.0 |
| b1_C_0.25 | C: 1.0 -> 0.25 | 0.5372 | 0.8117 | 188.3 |

Highest macro-F1: **b1_class_weight_balanced** (0.7522).

Per-desk F1 (winner vs baseline):

- b1_class_weight_balanced: Credit reporting 0.90, Debt collection 0.69, Cards 0.73, Bank and transfers 0.87, Mortgage 0.83, Student loan 0.86, Vehicle loan 0.64, Other lending 0.51
- c2_baseline: Credit reporting 0.92, Debt collection 0.69, Cards 0.75, Bank and transfers 0.86, Mortgage 0.81, Student loan 0.86, Vehicle loan 0.54, Other lending 0.12

## My choice and why accuracy misleads

**Winner: `b1_class_weight_balanced` (macro-F1 0.752, up from 0.694).** Accuracy misleads here because 60% of complaints are Credit reporting. Balancing makes the small desks count more in training, so a few borderline Credit reporting complaints now go to other desks (accuracy falls 2.3 points, from 86.2% to 83.9%, and misroutes rise from 138.5 to 161 per 1,000). In exchange, Other lending customers go from almost never being routed right (F1 0.12) to about half the time (0.51), and Vehicle loan rises from 0.54 to 0.64. Accuracy hides that gain because it mostly measures the big desk. The trade-off for Halden is about 23 more misroutes per 1,000 in total, but far fewer small-desk customers stuck in the re-route queue.
