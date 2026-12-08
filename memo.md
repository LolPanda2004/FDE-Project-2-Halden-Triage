# Halden Credit: Complaint Desk Triage (case study)

## Situation
Halden Credit sends every free-text complaint to one of 8 desks by hand. A complaint sent to the wrong desk waits in a re-route queue while the customer's response clock keeps running. I was asked to find out whether a router can pick the desk, whether a classic model or an LLM is the better router, and what happens when someone writes a complaint to manipulate it. The data is 20,000 real CFPB complaints, and it is very uneven: 60.4% are Credit reporting and 1.5% are Other lending.

## What I built
- **Classic router:** TF-IDF on words and word pairs, with logistic regression, trained on 16,000 complaints and tested on 4,000 held-out ones (stratified, seed 42). It is free, fast and explainable. Tuned in 5 one-change runs; balanced class weights won on macro-F1.
- **LLM router:** Gemini 3.5 Flash-Lite at temperature 0, with a prompt that describes the 8 desks, a security rule and a strict "Desk / Confidence" answer, plus a written rule that maps each answer to a desk (0 unparseable of 40).
- **Guardrails:** a rule-based screen before the LLM and an output check that accepts only one of the 8 desks.
- **Hybrid (bonus):** the classic model first, and the LLM only when the classic model is under 50% sure.
- Everything is logged in MLflow. There is also a small accessible console that explains the results.

## Results
| Router (same 40 complaints, 5 per desk) | Accuracy | Macro-F1 | Misroutes per 1,000 |
|---|---|---|---|
| Always pick the biggest desk | 0.125 | 0.028 | 875 |
| Classic model | 0.675 | 0.638 | 325 |
| LLM router | 0.750 | 0.748 | 250 |
| Hybrid (LLM only when classic < 50% sure) | 0.800 | 0.792 | 200 |

On the 4,000 held-out complaints the classic model scores 86.2%, but always picking Credit reporting already scores 60.4%. The model adds about 26 points, not 86, and accuracy hides the small desks: Other lending recall is 7%. That is why I report macro-F1 next to accuracy. At 1,000 complaints a day the LLM router would send about 250 complaints to the re-route queue, against about 325 for the classic model: about 75 fewer customers waiting a day. These 40 complaints are evenly split across desks while real traffic is 60% the easy desk, and the gap is only 3 complaints, so the real saving is probably smaller.

## What I would deploy
The **hybrid**. It scored highest on the eval-40 (80%) and needs only about 175 LLM calls a day at 1,000 complaints, within the 500/day free limit; LLM-only would need 1,000. **What would change my mind:** if a larger test (200+ complaints) does not show the hybrid clearly above classic-only, or if volume passes about 2,850 complaints a day (17.5% of them would then exceed 500 calls).

## Risks
- **Who is hurt:** Other lending and Vehicle loan customers. Both routers send their complaints to Credit reporting, where they wait in the re-route queue.
- **Drift:** in Nov-Dec 2025 the c2 model lost 3.5 points of accuracy (Student loan recall 0.78 -> 0.52). The balanced model held steady.
- **Guardrail cost:** without the prompt's security rule, 1 of 6 attacks (a fake system message) moved a Debt collection complaint to Student loan; with the guardrails, 0 of 6 worked. The screen wrongly blocked 0 of 40 clean complaints and 2 of 4,000 held-out ones. One wrong block costs the same as one misroute (a person routes it by hand while the clock runs). That is about 1 every 2 days, so it is worth it.
- **Limits:** results rest on 40 complaints, the screen was written knowing the 6 attacks, and a placeholder learner ID was used because none was issued.

## What I would monitor
Every week:
1. Desk mix and median narrative length against the training data.
2. Per-desk recall on a small labelled sample, especially the small desks.
3. Re-route queue size, LLM calls per day against the 500 limit, and rejected outputs.
4. Screen blocks, false alarms and new attack patterns.
