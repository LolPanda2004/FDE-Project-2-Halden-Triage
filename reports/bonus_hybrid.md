# Bonus: hybrid router (LLM only when the classic model is unsure)

Scored on the eval-40 with the already-logged LLM answers (no new calls). Calls per day are projected from the
share of the 4,000 held-out complaints (real desk mix) below each threshold, at 1,000 complaints a day. The LLM's free-tier daily limit is 500 requests (gemini).

| Router | LLM calls (of 40) | Accuracy | Macro-F1 | Misroutes per 1,000 | Share of real traffic sent to LLM | LLM calls/day at 1,000 | Fits daily limit? |
|---|---|---|---|---|---|---|---|
| classic only | 0 | 0.500 | 0.452 | 500 | 0.0% | 0 | yes |
| LLM if classic < 50% sure | 20 | 0.725 | 0.732 | 275 | 17.5% | 175 | yes |
| LLM if classic < 60% sure | 28 | 0.800 | 0.807 | 200 | 25.1% | 252 | yes |
| LLM if classic < 70% sure | 30 | 0.800 | 0.807 | 200 | 34.0% | 340 | yes |
| LLM if classic < 80% sure | 34 | 0.775 | 0.785 | 225 | 44.0% | 440 | yes |
| LLM if classic < 90% sure | 35 | 0.775 | 0.785 | 225 | 58.4% | 584 | NO |
| LLM only | 40 | 0.775 | 0.785 | 225 | 100.0% | 1000 | NO |

LLM-only would need 1,000 calls a day against a limit of 500: the free tier alone cannot run it at this volume.
Caveat: 40 complaints is small (1 complaint = 2.5 points), and the eval-40 is balanced, so classic-model confidence there is lower than on real traffic; the calls/day column uses real-mix held-out data for that reason.

**My finding (what would change Halden's decision):** The hybrid only beats the LLM alone if the classic model hands over enough of the hard cases. At the 50% setting it sent 20 of 40 complaints to the LLM and scored 72.5%, which is worse than the LLM alone (77.5%), because the classic model was confidently wrong on several small-desk complaints and kept them. At the 60% setting it sent 28 of 40 and scored 80% (macro-F1 0.81), slightly above the LLM alone and far above the classic model alone (50%). On real-mix traffic only 25% of complaints fall under 60%, so at 1,000 complaints a day that is about 252 LLM calls, inside the 500/day free limit, while LLM-only needs 1,000 a day and cannot run on the free tier. So the decision for Halden is not "classic or LLM" but "classic first, LLM for the unsure quarter". Two honest caveats: I picked 60% after seeing these 40 results, and the gain over the LLM is 1 complaint out of 40, so the threshold must be checked on a fresh, larger sample before go-live.
