# C1 Audit: halden_sample.csv

Rows: 20,000. Missing values: 0.

## Desk mix
| desk               |   complaints |   share |   train |   test |
|:-------------------|-------------:|--------:|--------:|-------:|
| Credit reporting   |        12086 |  0.6043 |    9669 |   2417 |
| Debt collection    |         2189 |  0.1094 |    1751 |    438 |
| Bank and transfers |         1972 |  0.0986 |    1577 |    395 |
| Cards              |         1800 |  0.09   |    1440 |    360 |
| Mortgage           |          664 |  0.0332 |     531 |    133 |
| Student loan       |          617 |  0.0308 |     494 |    123 |
| Vehicle loan       |          377 |  0.0188 |     302 |     75 |
| Other lending      |          295 |  0.0148 |     236 |     59 |

## Audit measures
| Measure | Value |
|---|---|
| Most common desk | Credit reporting |
| Accuracy of always predicting it | 0.604 |
| Median narrative length (chars) | 790 |
| 99th percentile length (chars) | 4826 |
| Share of narratives containing XXXX | 0.850 |
| Narratives sharing first 60 chars with another (exact) | 5,174 (in 981 groups) |
| Same, ignoring capitalisation | 5,319 |

## Most repeated openings
| narrative                                                    |   count |
|:-------------------------------------------------------------|--------:|
| In accordance with the Fair Credit Reporting act. The List o |     400 |
| In accordance with the Fair Credit Reporting Act. The List o |     188 |
| When I reviewed my credit report, I discovered that some of  |     112 |
| XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX XXXX  |      84 |
| Im submitting a complaint to you today to inform you I was t |      75 |

## Split
Stratified by desk, test_size=0.2, random_state=42: 16,000 train / 4,000 test.
Openings (first 60 chars) present on both sides: 460; test rows carrying one: 940.

## What the baseline means (my reading)
A router that always predicts Credit reporting already scores 0.604 accuracy, so 60.4% is the starting line, not zero. If our model reaches about 86%, its real contribution is the gap of roughly 26 points, and we need to understand which desks and which signals in the text produced that gain. Overall accuracy is driven by the largest desks. A router could misroute every complaint for the four smallest desks (about 10% of traffic) and still score around 90%, so those failures stay hidden behind the big-desk successes. For that reason we report macro-F1, which weighs all eight desks equally, plus a per-desk breakdown, so we can see where each desk improves or fails and find the problems specific to each one.
