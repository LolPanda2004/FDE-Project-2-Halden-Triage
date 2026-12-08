# Halden Credit: Complaint Desk Triage (case study)

<!-- DRAFT SKELETON. Write every sentence yourself (viva). Delete the "Facts" and "Guide" notes before submitting.
     Limit: one page. Reflection questions to cover: Q1 (Results), Q2 (What I would deploy), Q3-Q4 (Risks), Q5 (What I would monitor). -->

## Situation
<!-- Facts: Halden routes free-text complaints to 8 desks; a misroute waits in a re-route queue while the customer's response clock runs.
     Data: 20,000 real CFPB complaints; very uneven (Credit reporting 60.4%, Other lending 1.5%).
     Guide: In 2-3 sentences: what problem, why it costs Halden, what you were asked to decide. -->

## What I built
<!-- Facts: (1) classic router: TF-IDF (words + word pairs) + logistic regression, trained on 16,000, tested on 4,000 held-out (stratified, seed 42);
     (2) LLM router: Gemini 3.5 Flash-Lite, temperature 0, prompt with 8 desk descriptions, a security rule, and a "Desk / Confidence" answer
     format, plus a written mapping rule (0 unparseable of 40); (3) everything logged in MLflow; (4) optional accessible console.
     Guide: 3-4 short bullets. Say WHY each choice (cheap/explainable vs no training data needed). -->

## Results
| Router (same 40 complaints, 5 per desk) | Accuracy | Macro-F1 | Misroutes per 1,000 |
|---|---|---|---|
| Always pick the biggest desk | 0.125 | 0.028 | 875 |
| Classic model | 0.675 | 0.638 | 325 |
| LLM router | 0.750 | 0.748 | 250 |

<!-- Facts: classic on 4,000 held-out = accuracy 0.862, macro-F1 0.694 vs 0.604 baseline (+26 points, not 86).
     Weak desks (held-out recall): Other lending 7%, Vehicle loan 39%. 317 of 554 classic mistakes went to Credit reporting.
     LLM: 8 of its 10 mistakes went to Credit reporting; self-confidence 98% when right vs 87% when wrong.
     Your C4 observation: reports/c4_business_observation.md (paste or shorten it here).
     Q1 Guide: what does the 60% "always biggest desk" score say about reading 86% accuracy? Why macro-F1 next to it? -->

## What I would deploy
<!-- Finish in Phase 7. Q2 Guide: which router, and which ONE number would change your mind (e.g. LLM accuracy on a bigger test,
     attack success rate, daily call limit vs complaint volume)? -->

## Risks
<!-- Finish in Phase 6-7. Q3 Guide: where does each router fail and who is hurt (e.g. Other lending customers almost always misrouted)?
     Q4 Guide: what did the guardrail cost (wrongly blocked clean complaints) and was it worth it?
     Also: placeholder learner ID (halden-placeholder-01) used because none was issued. -->

## What I would monitor
<!-- Finish in Phase 7. Q5 Guide: what would you check every week? (desk mix vs training, per-desk recall esp. small desks,
     re-route queue size, LLM unparseable count + call usage, attack/guardrail blocks, drift in narrative length) -->
