---
name: cf-05-texts
description: Use when ideas are approved. Writes one text per platform.
version: 1.0.0
---

# Step 5 — Texts

## Purpose
Write the final text for every approved idea, in the native format of its platform.
The agent writes. The human approves later in step 7.

## Inputs (from previous step)
- `content-farm/04_choice/approved.json` (use `edited_hook` if present).
- `content-farm/03_ideas/ideas.json` (full card per id).
- `content-farm/00_foundation/` — voice rules, banned words, audience, facts we may state.
- `content-farm/08_memory/rules.md` — read first.

## Steps
1. Read `rules.md`, then the foundation voice section and the banned-word list.
2. For each approved id, load its card from `ideas.json`.
3. Pick the platform format (see table below).
4. Write the text. Start from the hook (the edited one if the owner changed it).
5. Use only facts from the foundation or the card. If a fact is missing, write around it or leave a `[FACT NEEDED: ...]` marker. Do not guess.
6. Add the CTA/keyword from the card.
7. Self-check (below). Fix and re-check until clean. Do at most 3 rounds.
8. Save to `05_texts/<idea_id>_<platform>.md` (example: `ig-reels-1_instagram.md`).
9. After all files exist, list them to the owner in one short summary. Do not publish.

## Platform formats
| Platform | Format |
|---|---|
| Telegram post | Strong first line. 600-1200 characters. Short paragraphs. One useful thing the reader can use tomorrow. One CTA. |
| LinkedIn post | Hook line, then a case: before -> what we did -> after. Only real results from the foundation. Plain professional tone. 900-1500 characters. |
| Instagram carousel | Slide-by-slide copy. Slide 1 = cover hook. Slides 2-7 = one thought each, max ~25 words. Last slide = save/CTA. |
| Reels script | Table with time, say, show. Hook in the first 3 seconds. A change of shot or line about every 5 seconds. 20-45 seconds. End with CTA. |

If an idea covers several platforms, write one file per platform. Each is rewritten for its format, not copy-pasted.

## Self-check (every file)
- [ ] Voice matches the foundation (tone, person, sentence length).
- [ ] No banned words. Search the text for each one.
- [ ] No invented facts: every number, name, result, price is in the foundation.
- [ ] Hook is in the first line / first 3 seconds.
- [ ] One idea per text. One CTA.
- [ ] Language is the one the foundation sets for that platform.
- [ ] No leftover trend wording or copied lines from the source.
- [ ] Obeys `rules.md`.

## Rules (+ why)
- One text per approved idea per platform. Why: the owner approved those ideas, not others.
- Never write for rejected or undecided ideas. Why: the human gate is the boundary.
- No invented facts, prices, results, testimonials. Why: a false claim under our name is our problem.
- Write in the owner's voice, not a generic AI voice. Avoid filler, hype and cliches. Why: readers leave when it sounds machine-made.
- Keep the form from the trend, topic from us. Why: that is the whole method.
- Do not publish. Why: approval is step 7.

## Output
`content-farm/05_texts/<idea_id>_<platform>.md`. Each file:
```
---
idea_id: ig-reels-1
platform: instagram
format: reels
language: ...
status: draft
---
<the text, or the script table, or slides 1..N>

Self-check: voice ok, banned words none, facts ok
```
Step 6 (visual) reads these files for carousel and Reels. Step 7 shows them to the owner.

## Pitfalls
- Same text pasted on all platforms.
- Hook weaker than the approved one. Keep the approved hook or the edited one.
- Reels script with a long intro. The hook must land within 3 seconds.
- Carousel slides overloaded with text.
- LinkedIn case with made-up results.
- Skipping the banned-word search.
- Marker `[FACT NEEDED]` left silently. Report it to the owner.

## Done check
- [ ] A file exists for every approved id x its platform(s). Count matches.
- [ ] Each file passed the self-check.
- [ ] No file for rejected/undecided ideas.
- [ ] Any `[FACT NEEDED]` markers are listed in the summary.
- [ ] Nothing was published.
