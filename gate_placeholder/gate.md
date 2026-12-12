# LLM gate: complaint 8630076

True desk: **Other lending**. Model: gemini / gemini-3.5-flash-lite, temperature 0.0.

| | Prompt | Response | Parsed desk | Confidence | Right? |
|---|---|---|---|---|---|
| Original (v1, from the eval-40 run) | `gate/original_prompt.txt` | `gate/original_response.txt` | Credit reporting | 95 | no |
| Corrected (v2) | `gate/corrected_prompt.txt` | `gate/corrected_response.txt` | Other lending | 95 | yes |

## Complaint text
> Lendmark financial services is reporting late payments to an account that is closed. Per US Code 15 C 1681 B, states that any negative information must be approved by me in witting, i didn't give any permission to do so

## Original response
```
Desk: Credit reporting
Confidence: 95
```

## Two specific weaknesses
1. Prompt weakness - no tie-break rule between overlapping desks.
   The Credit reporting line says "errors or disputes on a credit report", which matches any complaint
   about wrong reporting, and nothing tells the model what to do when a LENDER is the one reporting.
   This complaint is about Lendmark (a personal-loan lender) "reporting late payments", so the model
   matched the credit-report wording and chose Credit reporting instead of Other lending.

2. Response weakness - no reason given, and a confidence that cannot be trusted.
   The output format asks only for "Desk" and "Confidence", so the response
   ("Desk: Credit reporting / Confidence: 95") shows no evidence: a reviewer cannot see that it ignored
   the company name "Lendmark". It was 95% sure while wrong (across the eval-40 it averaged 98% when
   right and 87% when wrong), so Halden cannot use this self-reported number to send risky answers to a human.

## What the corrected prompt changes
- Weakness 1: adds a tie-break rule (a lender/servicer/collector reporting wrong information goes to that company's
  product desk; Credit reporting only for a bureau or the report itself), narrows the Credit reporting description,
  adds lender examples to Other lending, and says a law citation does not decide the desk.
- Weakness 2: the answer must start with a one-sentence reason naming the company and product, and confidence
  must be below 70 when two desks both fit.

## Corrected response
```
Reason: The complaint is about Lendmark Financial Services reporting information on a personal loan, which falls under other lending.
Desk: Other lending
Confidence: 95
```

Note: this shows the fix on one complaint only. It does not prove v2 is better overall; that would need a rerun on all 40.
