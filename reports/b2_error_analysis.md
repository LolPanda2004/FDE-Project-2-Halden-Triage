# B2: The 3 desk pairs the tuned model (class_weight=balanced) confuses most

Held-out test: 4,000 complaints, 645 misrouted.

| Rank | True desk -> sent to | Misrouted |
|---|---|---|
| 1 | Credit reporting -> Debt collection | 177 |
| 2 | Credit reporting -> Cards | 92 |
| 3 | Debt collection -> Credit reporting | 56 |
| 4 | Cards -> Bank and transfers | 35 |
| 5 | Credit reporting -> Vehicle loan | 24 |
| 6 | Credit reporting -> Student loan | 23 |
| 7 | Bank and transfers -> Cards | 23 |
| 8 | Credit reporting -> Mortgage | 22 |

The 5 complaints per pair are a random sample (seed 42), not hand-picked. Read each one and write ONE specific
cause per pair (a word, company type, template or situation that pulls it to the wrong desk), not "the text is similar".

## Pair 1: Credit reporting -> Debt collection (177 misrouted)

**1.1 Complaint 8090239** (model 49% sure, product field: Credit reporting or other personal consumer reports)

> Name : XXXX XXXX XXXX : XX/XX/XXXX XXXX XXXX XXXX XXXX, IL XXXX D.O.B XX/XX/XXXX XXXX XXXX XXXX XXXX XXXX XXXX, Tx XXXX This letter is to provide you with knowledge of intent to sue.  The lawsuit will filed due to the utter lack of response from your company. When someone is the victim of identity theft, it is simply a nightmare trying to get false information removed from a credit file. I have contacted all of the false creditors listed on my credit file. I have challenged all of the false listings on my credit file. Nothing ever happens to fix the situation.  Over 90 days ago I wrote each the creditors in question and demanded proof that I am their customer. I asked for proof of the alleged debt, including specifically the alleged contract or other instrument bearing my signature. So far none of them has been able to provide such proof to me. I have sent follow-up letters to each of them and there is still no proof. I have attempted phone contact, but I simply get transferred around and nothing ever gets accomplished.   I have fully investigated my rights in this matter. Under the doctrine of estoppel by silence, Engelhardt v Gravens ( Mo ) 281 SW 715, 719, I may presume that no  [...]

**1.2 Complaint 8483387** (model 51% sure, product field: Credit reporting or other personal consumer reports)

> This letter is regarding an account : WAKEFIED AND ASSOCIATES XXXX XXXX XXXX XXXX, TN XXXX AMOUNT : {$1500.00} ORIGINAL CREDITOR : XXXX, XXXX, XXXX. This company have been reporting fraudulent inaccurate information on my credit report. WAKEFIELD AND ASSOCIATES, agreed to remove from my credit report and notify all three credit bureaus ( XXXX, XXXX, XXXX ). They removed/deleted account information from XXXX ; but reopened the account on XXXX and XXXX. The account was disputed ; fraudulent reporting. This is a clear FTC violation and must be investigated. 15 USC CODE 1681S-2, congressional reporting must be 100 % accurate. This a violation according to the FDCPA and the FCRA ; along with the corresponding local state laws.

**1.3 Complaint 8466748** (model 24% sure, product field: Credit reporting or other personal consumer reports)

> Certegy Payment Solutions , LLC continue to violate The Fair Credit Reporting Act by using false information that is incorrect, inaccurate and false to XXXX, which result in the denial of financial services. This action cause financial hardship, emotional distress and sever financial suffering.  Attempts to contact the company representative has been met with phone calls being disconnected.   I have attached a transaction receipt that was processed on XX/XX/24, which provide proof of the violation. According to Certegy Payment Solutions , LLC own statement, as follow " This transaction received a decline recommendation from Certegy because it did not meet the acceptance guidelines, which may vary by check cashing location and transaction. Factors may include a combination of : the check number, dollar amount, check cashing history, or other transaction details. Although this recommendation is final, we will evaluate all future checks at the time they are presented. Another option to cash this check is to visit the financial institution listed on it. '' The company provide no guidelines to customers, it's cashing location have no documentation or explaination, but refer me to contac [...]

**1.4 Complaint 8540669** (model 41% sure, product field: Credit reporting or other personal consumer reports)

> I am not liable to any dept withXXXX XXXX XXXXnor do I have a contract with them and they did not provide me with any signed agreement between us this was investigated by XXXX and Deleted and this company re added negativeitems to my credit file I am attaching a notice of deletion from XXXX.

**1.5 Complaint 8093823** (model 52% sure, product field: Credit reporting or other personal consumer reports)

> My name is XXXX XXXX, I am not a third party. I am a natural person submitting this complaint, and I am requesting that these negative inaccurate items be removed from my credit report.   XXXX Account number XXXX Account type Charge Card Responsibility Individual Date opened XX/XX/XXXX Status Closed. {$750.00} written off.  Status updated XX/XX/XXXX Balance {$0.00} Balance updated XX/XX/XXXX REASON ; I don't recognize how this account is reporting on my credit report.  I don't recognize the account number, the LAST ACTIVITY BEING REPORTED, ACCOUNT STATUS, ACCOUNT HIGH BALANCE nor to I recognize the LATE PAYMENTS.  This creditor has not provided me a 1099c form this account is being reported as charged off, the debt collector is not properly reporting on this debt.  This account is inaccurate and needs to be removed.  The debt collector has not provided me proper debt validation for this alleged debt. Please delete this from my report.  The debt collector is not properly reporting on this debt.  This account is inaccurate and needs to be removed.  Under 15 USC 6802b my rights were violated.  I was never gave consent or an option opt out of having my information shared to third parti [...]

**My cause for pair 1:** The complaints name a collection agency (for example Wakefield & Associates) and use debt words ("amount", "original creditor", "not liable to any debt"). The model learned these as Debt collection signals, even though the customer's actual ask is to fix their credit report, which is why they filed it under Credit reporting.

## Pair 2: Credit reporting -> Cards (92 misrouted)

**2.1 Complaint 8060294** (model 72% sure, product field: Credit reporting or other personal consumer reports)

> On XX/XX/2023, American Express denied me for an open credit plan even though their indenture agreement states that when an applicant applies for credit they shall be granted as long as they exercised their rights with good faith and clean hands. Also I have attached the letters and laws that are being violated in this matter. Also I'm in arbitration with XXXX XXXX XXXX, so im not sure how that company can report something that isn't my account. I explained that American Express, and the issue still have not been corrected.   Dear Underwriting team, Today I, XXXX XXXX was denied and received an adverse action letter today for an extension of credit by American Express National Bank on XX/XX/2023. I applied for a credit card that I wanted. I have invested in this account with good faith and clean hands. Im here to accept all lines of credit, titles, and interest on this account. I have attached your American Express XXXX agreement where it states that my note is an open-ended credit line and access should be granted. I have also attached your XXXX form that explains in detail about notes and securitization transactions from the XXXX XXXX XXXX XXXX XXXX American Express National bank [...]

**2.2 Complaint 8557833** (model 58% sure, product field: Credit reporting or other personal consumer reports)

> COMPLAINT ID XXXX I made this complaint about a disputed charge that Citi refused to refund. After the CFPB complaint, Citi refunded me.  After this was resolved, Citi put a defamatory comment on my credit report design to alert other financial institutions that I may be a difficult customer to work with. This is a punitive measure they took against me for pursuing my legal rights.   I want that comment on my credit report removed.   I spoke with Citi via chat and they said they nobody to speak to me and ended the chat.   -- -- -- -- -- -- -- -- -- -- -- -- -- -- transcript of Citi conversation : I'm pulling up your information now. It'll be just a moment.  Hi there, XXXX. I'm Citi Bot, your guide to instant answers anytime.  Which account do you need help with?  Citi Double Cash Card ... XXXX XXXX Anywhere ... by Citi ... XXXX I'm looking for another account XXXX PM - Bot Citi Double Cash Card ... XXXX Read XXXX PM Now, select an option below or type what you need. If you want to type, just a few words is best.  XXXX PM - Bot Disputes Read XXXX PM OK, let 's get started. How can I help with disputes for your Citi XXXX XXXX XXXX ... XXXX?  Show open disputes Dispute a new charge Re [...]

**2.3 Complaint 8496095** (model 44% sure, product field: Credit reporting or other personal consumer reports)

> It was last year XXXX i was XXXX didnt know much about what i was doing i was on amazon and applied for a card not knowing itll leave a hard inquiry

**2.4 Complaint 8639230** (model 28% sure, product field: Credit reporting or other personal consumer reports)

> I want to emphasize that the inclusion of erroneously reported late payment remarks on my accounts not only raises concerns but also constitutes a clear breach of the regulations outlined in the 15 USC 1666. This statute, which is part of the Fair Credit Billing Act, specifically XXXX consumers from unjust billing practices and requires accurate reporting of payment histories. Each payment linked to these accounts has been diligently and promptly made within the designated timeframes. Therefore, any deviation from this precise reporting not only undermines my financial integrity but also violates the legal protections afforded under this statute. It is imperative to rectify this situation promptly to ensure compliance with the law and uphold the rights of consumers.

**2.5 Complaint 8262137** (model 53% sure, product field: Credit reporting or other personal consumer reports)

> to whom it may concern 1. I got a new job, and I am also legal rep/ officer for the new company.  When I turned in the XXXX  small business application, it got Declined ; reason below -- We can not approve your application at this time because XXXX or more of your business previous Card accounts and/or loan products has been canceled by American Express Reference to small business XXXX XXXX XXXX XXXXXXXX XXXX. I keep trying contact XXXX a. XXXX department ignore and dont understand what I am talking abt, which idk where are they based for, which I barely understand their XXXX XXXX I called customer service in XXXX XXXX, she helped me talked to XXXX  Credit app department, she said because my name is showing as outstanding, meaning they would never can approve application under my name. she refer me talk to Corporate card department Reference to my previous company corporate card # XXXX XXXX XXXX XXXX I called XXXX  corporate card department asking remove my name, but then they gave XXXX XXXX And XXXX XXXX XXXX XXXX XXXX Then I called XXXX And XXXX XXXX XXXX XXXX, they said XXXX XXXX XXXX contact XXXX  XXXX XXXX XXXX XXXX XXXX XXXX And XXXX did find my name in their system ) p.s.  - [...]

**My cause for pair 2:** Each complaint names a card issuer (American Express, Citi, an Amazon card) or uses card words (charge, card, the Fair Credit Billing Act, 15 USC 1666), so the model predicts Cards. But the customer's problem is an entry on their credit report: a hard inquiry, a late-payment remark, or a comment the issuer added.

## Pair 3: Debt collection -> Credit reporting (56 misrouted)

**3.1 Complaint 7574598** (model 53% sure, product field: Debt collection)

> This company issued a alert with XXXX credit bureau about a fraudulent account opened in my name using my stolen identity my information was leaked due to XXXX  XXXX XXXX  XXXX  XXXX  XXXX XXXX and XXXX  XXXX  this accountbwas fraudulently opened in my name please remove this account immediately I've uploaded police report ftc report and cfbp report

**3.2 Complaint 8571198** (model 61% sure, product field: Debt collection)

> It has come to my attention that there are errors on my credit report. The account number XXXX XXXX XXXX XXXX amount XXXX usd. I am demanding the proof be provided that these accounts are in fact mine or removed. Simply verifying that names, addresses and/or Social Security numbers match is insufficient. That s what fraud is, using information belonging to someone else to obtain credit. DO NOT tell me I need to file a police report, as there is no requirement to do so under the Fair Credit Reporting Act. Is your obligation under the FDCPA to prove it or remove it. In XXXX Vs XXXX XXXX XXXX XXXX XXXX, the courts said, during a dispute and subsequently investigation, with the original creditor, collector, or a credit bureau, that the original creditor or collector must provide account level documentation.  That means an original contract, or similar proof, not just a printout of the payments that were made. I am also notifying you that pursuant to 15 USC 1681 ( a ) that you should be aware that information furnishers have lost number suits and are unreliable I will wait the appropriate time as prescribed by law at which time I will proceed to protect my good name and avail myself of  [...]

**3.3 Complaint 7789669** (model 31% sure, product field: Debt collection)

> XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXXXXXX. Apartment unit XXXX is uninhabitable stairway build too steep unable to come down or up, handrails were the wrong height and depth. XXXX is considered uninhabitable when they are dangerous, steep steps and handrails were wrong height and depth. Apartment unit infested with roaches and mice scattered all over the ceiling, walls, kitchen refrigerator, oven, and etc. It's not safe for me to live in these conditions, and wrote several email to Apartment complex manager of the roach and mice infestation and stairway and handrail build incorrect to height and depth. They never did implied to correct the issues. After my XXXX  I moved to a different Apartment Complex with XXXX accommodations and healthier for my health and rehabilitation.

**3.4 Complaint 7914371** (model 62% sure, product field: Debt collection)

> I am writing to formally dispute and request an investigation into the inaccurate information that is currently being reported on my credit report. After reviewing my credit report, I have identified discrepancies related to late payment accounts. The accounts in question are reporting late payment statuses, but I assure you that these accounts have been paid on time, and the information reported is inaccurate.  Below, I have provided details of the disputed accounts : XXXX XXXX XXXX XXXX I kindly request that you conduct a thorough investigation into the discrepancies mentioned above and update my credit report accordingly. The accurate information is that all payments on the mentioned accounts have been made on time, and there have been no instances of late payments. Therefore, the late payment statuses and incorrect dates negatively impact my credit score and financial reputation.

**3.5 Complaint 7930735** (model 67% sure, product field: Debt collection)

> According to the FCRA, it is XXXX job to ensure that the information on my credit report is accurate, verifiable, and reporting timely and if not, IT MUST BE REMOVED! The past investigation requests Ive sent they regarding the inaccurate information as accurate which it is NOT. This account does not belong on my credit profile. My credit reputation is on the line due to their constant neglect for my credit and the FCRA.I am looking at my credit report right now and the accounts that I previously disputed with XXXX is STILL inaccurate and apparently can not be verified within accordance of the law, yet youre stating that it is true, which I know that isnt true.   I had asked XXXX XXXX months ago for the following they could NOT provide : How did you investigate this account?  Who did you speak with?  What date and time was this investigation XXXX could not provide any information.   I will be left no choice but to file complaints with the Attorney General, Federal Trade Commission if this not deleted and removed from my credit profile.

**My cause for pair 3:** These use the standard credit-report dispute template ("errors on my credit report", "FCRA", "formally dispute ... investigation"), and the collector's name is masked as XXXX by the data's privacy scrubbing. So the only Debt collection clue is gone and the template words win. (One of the five, about an uninhabitable apartment, looks like a labelling oddity rather than a model error.)
