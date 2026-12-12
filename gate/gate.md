# LLM gate: complaint 8637390

True desk: **Vehicle loan**. Model: gemini / gemini-3.5-flash-lite, temperature 0.0.

| | Prompt | Response | Parsed desk | Confidence | Right? |
|---|---|---|---|---|---|
| Original (v1, from the eval-40 run) | `gate/original_prompt.txt` | `gate/original_response.txt` | Mortgage | 95 | no |
| Corrected (v2) | `gate/corrected_prompt.txt` | `gate/corrected_response.txt` | Vehicle loan | 95 | yes |

## Complaint text
> When looking at a payoff letter, it has the wrong Borrower name and address on a loan I have and have made 35 of the 36 payments on. I have asked for the incorrect borrower and address to be removed. I am worried the title will not be sent to me, and BMO has not been able to convince me that the issue was corrected.

## Original response
```
Desk: Mortgage
Confidence: 95
```

## Two specific weaknesses
1. Prompt weakness - the Vehicle loan description is too thin to catch a car loan that never says "car".
   v1 describes Vehicle loan only as "car loans or leases, repossession". This complaint never uses the words
   car, auto or vehicle. The clues are indirect: "35 of the 36 payments" (a 3-year term, which is normal for a
   car loan and far too short for a mortgage) and "worried the title will not be sent to me" (you get a car's
   title back when you pay it off; a house has a deed). Nothing in the prompt tells the model to look at loan
   length or title vs deed, so it saw "loan", "payoff letter" and "address" and guessed Mortgage.

2. Response weakness - it is 95% sure with no reason, even though the product is never named.
   The answer is just "Desk: Mortgage / Confidence: 95". There is no reason line, so a reviewer cannot see
   what it based the guess on, and the 95 is not earned: the complaint gives no direct product word at all.
   This is not a one-off. On my eval-40 the model averaged 97% confidence when it was right and 95% when it
   was wrong, and all 9 wrong answers were 90 or higher. So Halden cannot use this number to send shaky
   answers to a person; a low score only shows up if the prompt asks for it when the product is unclear.

## What the corrected prompt changes
- Weakness 1: the Vehicle loan line now mentions the title being released after payoff and auto payoff letters,
  Mortgage mentions deeds, and a new rule tells the model to use loan length, title vs deed and lender type when
  the product is not named, and not to pick Mortgage just because a loan or payoff is mentioned.
- Weakness 2: the answer must start with a Reason line quoting the words that decided the desk, and confidence
  must be below 70 when the complaint never names the product.

## Corrected response
```
Reason: "I am worried the title will not be sent to me"
Desk: Vehicle loan
Confidence: 95
```

Result: fix 1 worked (Vehicle loan, and the reason quotes the title line). Fix 2 only half worked: the reason line is
there, but the model still said 95 even though the complaint never names the product, so its self-rated confidence
still cannot be trusted to flag shaky answers. A measured signal (like the classic model's probability in the hybrid)
is the safer trigger for sending a complaint to a person.

Note: this shows the fix on one complaint only. It does not prove v2 is better overall; that would need a rerun on all 40.
