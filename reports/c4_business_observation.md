# C4: Business observation

Source table: `reports/comparison_eval40.md` (MLflow run `c4_comparison`, experiment `halden-comparison`).

At 1,000 complaints a day, the LLM router would send about 250 complaints to the re-route queue, compared with about 325 for the classic model (scaled from 10 vs 13 wrong on the same 40 complaints). That means about 75 fewer customers a day waiting for a manual re-route. However, the 40 test complaints are split evenly across the 8 desks, while real traffic is 60% Credit reporting, the easiest desk (the classic model makes only about 139 mistakes per 1,000 on real-mix data). With a gap of only 3 complaints out of 40, the real daily saving is probably smaller and should be confirmed on a larger test before switching routers.
