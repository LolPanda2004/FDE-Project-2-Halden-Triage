# C4: Business observation

Source table: `reports/comparison_eval40.md` (MLflow run `c4_comparison`, experiment `halden-comparison`).

At 1,000 complaints a day, the LLM router would send about 225 complaints to the re-route queue, compared with about 500 for the classic model (scaled from 9 vs 20 wrong on the same 40 complaints). That is about 275 fewer customers a day waiting for someone to re-route their complaint by hand. Most of the gap is on the small desks: the classic model got 0 of 5 Vehicle loan and 0 of 5 Other lending complaints right, the LLM got 4 and 3. But these 40 are split evenly across the 8 desks, while real traffic is 60% Credit reporting, the easiest desk (on real-mix data the classic model makes only about 139 mistakes per 1,000). So the real daily saving is much smaller than 275, and it should be measured on a real-mix sample before switching routers.
