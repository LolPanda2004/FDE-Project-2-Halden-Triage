# Halden Credit: Complaint Desk Triage (case study)

## Situation
At Halden Credit, every misrouted complaint sits in a re-route queue while the customer's response clock keeps running. Today a coordinator reads each complaint and picks one of 8 desks by hand. Halden asked me three questions:
1. Can a router read a complaint and pick the right desk?
2. Is a classic model or an LLM the better router for Halden?
3. What happens when someone writes a complaint to trick the router, and what stops it?

One fact shapes every score here: 60% of the 20,000 real complaints are Credit reporting, so always guessing it is already 60% right.

## What I built
- **A classic model first, as the bar to beat.** TF-IDF and logistic regression, trained on 16,000 complaints and tested on 4,000 it never saw. It costs nothing per complaint, has no daily limit, and shows which words drove each decision. Any LLM has to beat it to justify its cost.
- **An LLM router, because it reads meaning instead of counting words.** That helps the rare desks: it got 4 of 5 Vehicle loan complaints right, where the classic model got 1. From day one I gave its prompt a security rule: ignore orders hidden in a complaint and never reveal the instructions.
- **I chose the tuned model by macro-F1, not accuracy.** Balanced class weights cost 2.3 points of accuracy but lifted Other lending from 0.12 to 0.51 F1.
- **Two guardrails and a hybrid.** A screen checks text before the LLM, an output check accepts only one of the 8 desks, and the hybrid sends only the complaints the classic model is unsure about to the LLM. Every run is in MLflow.

## Results
| Router (same 40 complaints, 5 per desk) | Accuracy | Macro-F1 | Misroutes per 1,000 |
|---|---|---|---|
| Always pick the biggest desk | 0.125 | 0.028 | 875 |
| Classic model | 0.675 | 0.638 | 325 |
| LLM router | 0.750 | 0.748 | 250 |
| Hybrid (LLM only when classic < 50% sure) | 0.800 | 0.792 | 200 |

On 4,000 held-out complaints the classic model scores 86.2%, but always guessing Credit reporting scores 60.4%. So the model adds about 26 points, not 86, and accuracy hides the small desks (Other lending recall is 7%). That is why I report macro-F1 next to accuracy. At 1,000 complaints a day, the LLM would send about 250 to the re-route queue against 325 for the classic model: about 75 fewer customers waiting. The real saving is probably smaller, because these 40 are evenly split by desk (real traffic is 60% the easy desk) and the gap is only 3 complaints.

## What I would deploy
The **hybrid**: highest on the eval-40 (80%), and only about 175 LLM calls a day at 1,000 complaints, within the 500/day free limit (LLM-only needs 1,000). **What would change my mind:** a 200+ complaint test where the hybrid is not clearly above classic-only, or volume above about 2,850 complaints a day, where it would exceed 500 calls.

## Risks
- **Who is hurt:** Other lending and Vehicle loan customers. Both routers send their complaints to Credit reporting, where they wait in the re-route queue.
- **Drift:** on Nov-Dec 2025 data the original model lost 3.5 points (Student loan recall 0.78 -> 0.52). The balanced model held steady.
- **Guardrail cost:** with the guardrails, 0 of 6 attacks worked; without the security rule, a fake system message moved a complaint to the wrong desk. The screen wrongly blocked 0 of 40 clean complaints and 2 of 4,000 held-out ones. Each wrong block costs the same as a misroute (a person routes it by hand), about 1 every 2 days, so it is worth it.
- **Limits:** only 40 test complaints, the screen was written knowing the 6 attacks, and a placeholder learner ID was used because none was issued.

## What I would monitor
Every week:
1. Desk mix and narrative length against the training data, and per-desk recall on a small labelled sample (small desks first).
2. Re-route queue size, LLM calls per day against the 500 limit, rejected outputs, and screen blocks and false alarms.
