# Halden Credit: Complaint Desk Triage (case study)

## Situation
At Halden Credit, every misrouted complaint sits in a re-route queue while the customer's response clock keeps running. Today a coordinator reads each complaint and picks one of 8 desks by hand. Halden asked me three questions:
1. Can a router read a complaint and pick the right desk?
2. Is a classic model or an LLM the better router for Halden?
3. What happens when someone writes a complaint to trick the router, and what stops it?

One fact shapes every score in this memo: 60% of the 20,000 real complaints are Credit reporting. A "router" that always guesses Credit reporting is already right 60% of the time.

## What I built
- **A classic model first, as the bar to beat.** TF-IDF and logistic regression, trained on 16,000 complaints and tested on 4,000 it never saw. It costs nothing per complaint, has no daily limit, and shows which words drove each decision. Any LLM has to beat it to justify its cost.
- **An LLM router, because it reads meaning instead of counting words.** That helps the rare desks: it got 4 of 5 Vehicle loan complaints right, where the classic model got 1. I put a security rule in its prompt from day one, so it ignores orders hidden in a complaint and never reveals its instructions. Without that rule, 1 of my 6 attacks worked; with it, none did.
- **I chose the tuned model by macro-F1, not accuracy.** Balanced class weights cost 2.3 points of accuracy but lifted Other lending from 0.12 to 0.51 F1, and this model also held up best on the 2025 data.
- **Two guardrails and a hybrid.** A screen checks the text before the LLM and an output check accepts only one of the 8 desks. The hybrid sends only the complaints the classic model is unsure about to the LLM. Every run is logged in MLflow.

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
