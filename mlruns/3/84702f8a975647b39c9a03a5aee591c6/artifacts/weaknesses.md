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
