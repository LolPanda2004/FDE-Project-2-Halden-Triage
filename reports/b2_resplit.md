# B2: Grouped re-split (leakage check)

First split: random stratified 80/20 (seed 42). Grouped split: stratified by desk AND grouped by the first 60
characters, so a repeated opening is never on both sides (15,999 train / 4,001 test; openings on both sides: 0).

| Settings | Split | Accuracy | Macro-F1 | Misroutes per 1,000 |
|---|---|---|---|---|
| baseline | first (random) | 0.8615 | 0.6943 | 138.5 |
| baseline | grouped | 0.8605 | 0.7018 | 139.5 |
| baseline | change | -0.0010 | +0.0075 | +1.0 |
| balanced | first (random) | 0.8387 | 0.7522 | 161.2 |
| balanced | grouped | 0.8310 | 0.7403 | 169.0 |
| balanced | change | -0.0077 | -0.0118 | +7.7 |

Inside the first split's test set (baseline model):

- 940 of 4,000 test complaints (23.5%) start with an opening that also appears in training: accuracy 0.962.
- The other 3,060 (76.5%): accuracy 0.831.

**My reading:** The leakage was small. Removing every shared opening costs under 1 point of accuracy (baseline -0.1, balanced -0.8), so the first split's scores mostly hold. Templated complaints are easy (96% vs 83% inside the first test set), but real traffic also contains these templates (for example "In accordance with the Fair Credit Reporting act"), so they are partly what real traffic looks like, not just leakage. For complaints with genuinely new wording, about 83% is the honest expectation.
