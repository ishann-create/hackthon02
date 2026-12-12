# HOLOCRON 2026 · 90-second demo

Before starting the timer, use a fresh browser profile. In Settings, enable **Always use local checks only** and keep the budget at 100 million operations per second. Return to Dashboard. This makes the demonstration reproducible even if Gemini is slow. To show hybrid analysis separately, turn off local-only mode, load the original demo and run an AI audit. Scores and findings can vary across model runs. Keep your actual history intact.

**0–12 seconds · Dashboard**

“An incorrect sample can derail a contest. AlgoLens helps setters catch that before publication. We’ll review a deliberately flawed problem, Maximum Pair Sum, entirely with local checks.”

Click **Run Demo Audit**.

**12–32 seconds · Findings**

“The score is 64. Two issues block publication. N can be one, so a pair of distinct indices might not exist. And look at the negative sample. The two largest values are minus two and minus five. Their sum is minus seven, but the supplied answer says minus ten.”

Open **Findings**, filter to **Critical**, then expand the second finding.

**32–48 seconds · Complexity**

“Two hundred thousand squared gives forty billion units of growth against a one-second heuristic budget of a hundred million. Changing the growth model to linear puts it inside the budget. That’s an estimate, so we still need benchmarks.”

Open **Complexity** and select **O(N)**.

**48–62 seconds · Edge Cases**

“Even after fixing runtime, starting the maximum at zero can break negative arrays. We can copy a compact regression test directly into our test plan.”

Open **Edge Cases** and copy **All negative**.

**62–82 seconds · Compare**

“The corrected revision requires distinct positions and a minimum size of two. It tracks two maxima, handles negatives and duplicates, and fixes the sample. We can now inspect each category and every issue that disappeared.”

Click **Audit corrected demo**, then **Compare revisions**. Point out the 36-point gain.

**82–90 seconds · Export**

“Reviewers can save the findings as a PDF. The score summarizes the checks we ran. Independent testing still matters.”

Open the original report and click **Export Report**.

## Technical explanation for judges

AlgoLens separates arithmetic from semantic judgment. The same growth functions power the server and playground. Local checks derive their results from the submission. Gemini can add a structured review of reasoning, interpretations and shortcuts when the server has a key. The backend validates its response and preserves the local analysis if the provider fails. Deterministic scoring exposes category coverage and gives confirmed critical issues veto power. Reference code is treated as text, never executed. The product reviews unpublished tasks and does not generate contestant solutions.
