---
name: cf-02-analysis
description: Use when tagging posts and finding what flew and why.
version: 1.0.0
---

# Content farm · Step 2 · Analysis

## Purpose
Give every post labels from one fixed list, then count which labels fly. The result is facts for step 3, not opinions.

## Inputs
- `content-farm/01_collect/raw_*.jsonl` (from step 1).
- `content-farm/00_foundation/rubrics.md` (topic list).
- Our own posts: Instagram via Meta API (read only), Telegram channel stats if available. Variable `META_ACCESS_TOKEN` in `.env`. Never print it.

## Steps
1. Load all rows. Group them by platform type: `reels_shorts`, `youtube_long`, `telegram`, `carousel`, `linkedin`. Never mix groups in counts.
2. Load our own posts through the Meta API (read). Treat them as rows with `source=own`. If the token is missing, skip and say so in the report.
3. Tag every row with the FIXED list below. One value per field. Use only listed values. No new labels.
4. Compute **lift** = post views / author's median views. For own posts use our own median.
5. Give a verdict:
   - `flew` = lift >= 3
   - `average` = lift 1 to 3 (below 3)
   - `flopped` = lift < 1
   (Tunable. Where the metric is saves or reactions, use the same ratio on that metric.)
6. Mark `repeatable`: yes if we can make the same form or topic again; no for one-off news.
7. Write `why` for each hit: max 20 words, one concrete reason on THIS platform (for example "price in the first sentence"). If the transcript is empty, judge by hook and title and say so.
8. Aggregate per tag and per tag pair (topic x format, topic x hook_type, format x hook_type). Per platform group. For each cell: n posts, n flew, success rate.
9. Add **confidence**: n >= 8 = high, n >= 5 = medium, below 5 = low ("hypothesis"). Exclude `repeatable=no` from counts and report how many were excluded.
10. Compare our own posts with the market: which of our rubrics flew for us, which flopped.
11. Write `analysis.json` and a short human report `analysis.md` (max 1 page).

## Fixed tag list (put it in `02_analysis/tags.md` once; change only with the owner)
- `topic`: the rubric names from `rubrics.md` + `0 Outside our rubrics`.
- `hook_type`: question / number-or-money / myth-or-provocation / promised result / personal story / news-urgency / curiosity.
- `format` (depends on group):
  - reels_shorts: talking head / screen demo / text over video / sketch / montage / interview clip / trend sound
  - youtube_long: tutorial / review-test / interview / case breakdown / vlog-story / news
  - telegram: text / photo+text / album / video / voice / poll / repost-list
  - carousel: list-top-N / step-by-step / before-after / case / quote
  - linkedin: story / opinion / PDF carousel / poll
- `length`: short / medium / long (per group).
- `segment`: from `audience.md`.

## Rules
- Analysis is labels plus counting, not taste. Why: fresh labels every week make every post "unique" and give no conclusion.
- Never pool platforms. Hook, length and signal differ per platform. A topic that flies on 2+ groups is reported as "strongest topic".
- No ideas here. Ideas are step 3.
- Never invent facts about a post. Missing = `null`.
- Do not show one lucky post as a pattern. Mark low confidence clearly.
- If more than one third of repeatable hits are `0 Outside our rubrics`, say: "rubrics may be stale", and bring candidates to the owner. The owner decides.
- Posts with under 40 characters of text and no transcript: tag `too little text`. Do not guess.
- A post is tagged once. Keep a tags store so old posts are not re-tagged or re-paid.

## Output
`content-farm/02_analysis/analysis.json`:
```
{ "run": "YYYY-WW",
  "posts": [{url, group, source, topic, hook_type, format, length, segment, lift, verdict, repeatable, why}],
  "aggregates": [{group, combo: {topic, format}, n, flew, success_rate, confidence}],
  "own_vs_market": [...], "excluded_not_repeatable": N, "notes": [...] }
```
and `analysis.md`: top 3 winning combos, top 3 flops, own posts summary, what is low confidence, what is missing. Step 3 reads `analysis.json`; the owner reads `analysis.md`.

## Pitfalls
- Tagging with free text instead of the list. Validate: count of rows equals input, every value is allowed. Re-ask for the bad row only.
- Comparing a big account's views with a small one's. Always use lift against the author's own median.
- Meta token expired: own posts silently missing. Report it in the first line.
- News channels give mostly non-repeatable hits. That is normal.
- A platform with no data must be named in the report, not hidden.

## Done check
- [ ] Every input row has all tags from the allowed list.
- [ ] Counts are per platform group; no mixed totals.
- [ ] Each aggregate has n and confidence.
- [ ] Non-repeatable posts are excluded and counted.
- [ ] Own posts analysed, or the reason for skipping is written.
- [ ] `analysis.json` and `analysis.md` exist; report fits one page.
- [ ] No ideas and no key values appear in the files.
