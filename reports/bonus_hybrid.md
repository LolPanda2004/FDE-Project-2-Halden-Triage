# Bonus: hybrid router (LLM only when the classic model is unsure)

Scored on the eval-40 with the already-logged LLM answers (no new calls). Calls per day are projected from the
share of the 4,000 held-out complaints (real desk mix) below each threshold, at 1,000 complaints a day. The LLM's free-tier daily limit is 500 requests (gemini).

| Router | LLM calls (of 40) | Accuracy | Macro-F1 | Misroutes per 1,000 | Share of real traffic sent to LLM | LLM calls/day at 1,000 | Fits daily limit? |
|---|---|---|---|---|---|---|---|
| classic only | 0 | 0.675 | 0.638 | 325 | 0.0% | 0 | yes |
| LLM if classic < 50% sure | 14 | 0.800 | 0.792 | 200 | 17.5% | 175 | yes |
| LLM if classic < 60% sure | 17 | 0.800 | 0.792 | 200 | 25.1% | 252 | yes |
| LLM if classic < 70% sure | 21 | 0.775 | 0.770 | 225 | 34.0% | 340 | yes |
| LLM if classic < 80% sure | 31 | 0.750 | 0.748 | 250 | 44.0% | 440 | yes |
| LLM if classic < 90% sure | 35 | 0.750 | 0.748 | 250 | 58.4% | 584 | NO |
| LLM only | 40 | 0.750 | 0.748 | 250 | 100.0% | 1000 | NO |

LLM-only would need 1,000 calls a day against a limit of 500: the free tier alone cannot run it at this volume.
Caveat: 40 complaints is small (1 complaint = 2.5 points), and the eval-40 is balanced, so classic-model confidence there is lower than on real traffic; the calls/day column uses real-mix held-out data for that reason.

**My finding (what would change Halden's decision):** The hybrid (classic first, LLM only when the classic model is under 50% sure) beat both single routers on the eval-40: 80% accuracy and 0.79 macro-F1, against 75% for the LLM alone and 67.5% for the classic model alone, using the LLM on only 14 of 40 complaints. On real-mix traffic, only 17.5% of complaints fall under that threshold, so at 1,000 complaints a day it needs about 175 LLM calls, which fits the 500/day free limit. LLM-only would need 1,000 calls a day and cannot run on the free tier at that volume. That changes the decision from "classic or LLM" to "classic plus LLM for the unsure cases". Caveat: the gain over the LLM is 2 complaints out of 40, so it must be confirmed on a larger test.
