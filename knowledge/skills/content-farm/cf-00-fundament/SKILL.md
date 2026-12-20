---
name: cf-00-fundament
description: Use when starting the farm or editing who-we-are files.
version: 1.0.0
---

# Content farm · Step 0 · Foundation

## Purpose
Write down who we are, who we talk to and how we sound. Every later step reads these files. Without them the farm copies other people's content instead of making ours.

## Inputs
- The owner's answers (interview in Telegram, one block at a time).
- Real material the owner already has: call notes, chat questions, price list, case results, old posts, reviews.
- Nothing from an earlier step. This is the first step.

## Steps
1. Create the workspace: `content-farm/00_foundation/`. Create empty files named below.
2. Interview the owner in Telegram. Ask 3-5 questions at a time. Wait for the answer. Do not fill gaps yourself.
3. Write `company.md`: what we sell, products and services, who we are NOT, success measure (leads, not views).
4. Write `audience.md`: 2-4 segments. For each: who they are, top 3 pains, top objections, the words they use. Take the words from real chats and calls.
5. Write `offer.md`: the one main offer, what the client gets, the next step (the call to action) we want.
6. Write `proof_bank.md`: real cases, numbers, screenshots, quotes. Each item has a date and a source. Mark anything unverified as `UNVERIFIED`.
7. Write `voice.md`: how we sound, per channel. Add 5 "do" examples, 5 "don't" examples, banned words and clichés, rules for numbers and emojis.
8. Write `rubrics.md`: 6-10 content rubrics (recurring post types). For each: name, the pain or objection it answers, funnel stage, and one example title. Mark the type: `jab` (useful / proof), `hook` (reach), `ask` (direct sale). Suggested weekly rhythm: three jabs, one hook.
9. Write `sources.md`: the trendwatch list (see "Sources list" below). Step 1 reads it.
10. Build the expert brain (see below). Write `expert/` files.
11. Read each file back to the owner in short form. Ask: "Is this true? What is missing?" Fix it.
12. Save the owner's OK with a date at the top of each file: `approved: DD.MM.YYYY`.

## Sources list (`sources.md`)
- Three groups, with a handle or URL on every line:
  - `competitors` = same product or same audience. They give us TOPICS.
  - `adjacent` = businesses or educators with our audience but another product. They give TOPICS too.
  - `leaders` = trend leaders from ANY niche who are strong in format. They give us FORM.
- Minimum 5 accounts per group. Better 10+. More than half the list should be leaders.
- Platforms: Instagram, Telegram, YouTube, websites/RSS. List them in separate sections.
- Check that every handle exists before saving. Never invent a handle.
- Write a one-line reason for each account.

## Expert brain (the farm's mind)
The farm needs one "expert" file set, so ideas and texts sound like a person who thinks, not a generic AI. Four layers:
1. **Knowledge**: what the expert knows. Own posts, lessons, call transcripts, cases. Keep a source and date on each fact.
2. **Thinking**: how the expert decides. Which questions he asks first, what he checks, what he refuses to recommend. Write it as short steps, plus a "NEVER DO" list of robot habits (bullet-list answers, "there are many ways", hedging).
3. **Voice**: sentence length, favourite words, humour, what he never says.
4. **Values**: what the expert stands for and will not sell or promise.

Three tests before approval:
- **Source test.** Ask a question from the base. The answer must name a source. Ask something not in the base. The answer must be "not in the base", not a guess.
- **Difference test.** Ask the same question to a plain AI and to the expert files. Show both answers side by side. They must differ in reasoning order, not only in words.
- **Voice and values test.** Write one short post. The owner asks: "Would I sign this? Does it break a value?" If no, fix the layer that failed.

## Rules
- Only the owner's real facts. No invented cases, numbers or quotes. Why: one fake case kills trust in every later post.
- No private data of clients (names, phones) in these files. Use "a client from retail" instead.
- One voice for all channels. Tone changes by format only.
- Keep each file under about 2 pages. Why: later steps load them into every prompt; long files waste money and blur the rules.
- Rubrics are hypotheses until step 8 shows results. Do not call any rubric "proven" now.
- Keys stay in `.env` only. Never write a key into these files.

## Output
Folder `content-farm/00_foundation/`:
```
company.md  audience.md  offer.md  proof_bank.md
voice.md    rubrics.md   sources.md  expert/{knowledge,thinking,voice,values}.md
```
Step 1 reads `sources.md`. Step 2 reads `rubrics.md`. Steps 3 and 5 read everything.

## Pitfalls
- The owner says "everyone is our audience". Push for 2-4 named segments.
- Copying a competitor's voice. Voice comes from the owner's own old posts and speech.
- Rubrics that are just topics ("AI news"). A rubric answers one pain or objection.
- A sources list that is all competitors. Then every idea is a copy. Keep leaders above half.
- Skipping the read-back. Unapproved files make step 5 texts sound wrong.

## Done check
- [ ] All 6 main files plus 4 expert files exist.
- [ ] Each has `approved:` date from the owner.
- [ ] Audience has at least 2 segments, each with 3 pains.
- [ ] Proof bank items all have a source; unverified ones are marked.
- [ ] 6-10 rubrics, each tied to a pain or objection.
- [ ] `sources.md` has at least 5 checked accounts in each of the 3 groups.
- [ ] All three expert tests passed and were shown to the owner.
- [ ] No keys, no client personal data in any file.
