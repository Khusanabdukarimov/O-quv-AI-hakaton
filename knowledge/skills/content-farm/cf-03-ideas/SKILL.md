---
name: cf-03-ideas
description: Use when analysis is done and ideas are needed. Makes cards.
version: 1.0.0
---

# Step 3 — Ideas

## Purpose
Turn the analysis ("why it flew") into concrete idea cards.
Formula: **idea = trend FORM x our PAIN/topic**.
The form comes from other people's winners. The topic comes only from us (the foundation).
Output is a list a human can approve in step 4.

## Inputs (from previous steps)
- `content-farm/02_analysis/analysis.json` — winning combos (with success_rate), flop patterns, source links.
- `content-farm/00_foundation/` — who we are, audience pains, rubrics, voice rules, banned words, facts we may state.
- `content-farm/08_memory/rules.md` — rules learned from past human edits. Read it FIRST. It may be empty on week one. That is fine.

## Steps
1. Read `08_memory/rules.md`. List the rules you must obey.
2. Read the foundation. List rubrics, platforms we publish on, audience pains, allowed facts.
3. Read `analysis.json`. Split it into: winning combos, flop patterns, source trend links.
4. Compute the quota:
   - Base: 1 idea per rubric x platform. Use 2 if the rubric is central for us.
   - Bonus: +1 for each rubric whose winning combo has `success_rate >= threshold`. Default threshold 0.6. The student may change it.
   - Hard cap: 20 ideas in total. If over, drop the weakest bonus ideas first.
5. Group the work: platform first, then rubric inside the platform.
6. For each slot, pick a winning FORM from the analysis (hook type, format, structure).
7. Pick one PAIN or topic from the foundation that fits the rubric. Do not take a topic from the trend.
8. Combine them into a card. Fill every field (see Output).
9. Write the hook in our voice. Follow voice rules and banned words.
10. Fill `why` with evidence: which analysis item, which combo, which number from the analysis.
11. Copy the source trend link from the analysis. One link per idea.
12. Check the card against the flop list and memory rules. Rewrite or drop if it matches.
13. Give stable ids: `<platform>-<format>-<n>` for Instagram (`ig-reels-1`, `ig-carousel-2`), `<platform>-<n>` for others (`tg-3`, `li-1`, `yt-1`).
14. Write `ideas.json` and `ideas.md`. Count the cards. Check the cap.

## Rules (+ why)
- Every idea cites analysis evidence. Why: ideas without data are guesses, and guesses are what step 2 exists to remove.
- Never put numbers, prices, results or promises into a hook unless the client or company stated them in the foundation. Why: invented claims damage trust and can be false advertising.
- Avoid patterns the analysis marked as flop. Why: we already paid for that lesson.
- Do not copy the trend's topic or text. Take only its form. Why: copying is weak and risky; our topic is what makes it ours.
- Follow `rules.md` over your own taste. Why: it holds what the human corrected before.
- Ids are stable. A rerun keeps ids for the same idea. Why: step 4 and memory refer to ids.
- One idea = one platform = one format. Why: each platform needs its own native form.
- Do not generate more than the cap. Why: a human must read all of them in step 4.

## Output
Two files in `content-farm/03_ideas/`. Step 4 reads both.

`ideas.json` — a list of cards:
```json
{
  "id": "ig-reels-1",
  "platform": "instagram",
  "format": "reels",
  "rubric": "rubric name from foundation",
  "hook": "first line, in our voice",
  "why": "which analysis evidence, e.g. combo X, success_rate 0.7",
  "trend_link": "https://... source trend",
  "cta": "call to action or keyword",
  "pain": "which foundation pain/topic"
}
```

`ideas.md` — the same cards for humans, grouped `## Platform` then `### Rubric`. Each card is 5 short lines: id + hook, format, why, source link, CTA. End with a count line: `Total: N ideas (cap 20)`.

## Pitfalls
- Hooks with invented numbers ("3x more clients"). Remove them.
- Ideas that are just the trend's topic with new words.
- Ten ideas on one platform and zero on another.
- Skipping `rules.md` because it is empty. Still open it and say it is empty.
- Renumbering ids on every run.
- Using a banned word in a hook.
- Missing source link. A card without a link is incomplete.

## Done check
- [ ] `ideas.json` and `ideas.md` exist and match (same ids).
- [ ] Total <= 20. Quota formula applied.
- [ ] Every card has all fields: id, platform, format, rubric, hook, why, trend_link, cta.
- [ ] No hook has a number or promise absent from the foundation.
- [ ] No card matches a flop pattern or a memory rule.
- [ ] Grouped by platform, then rubric.
- [ ] Nothing sent to anyone yet. Step 4 sends.
