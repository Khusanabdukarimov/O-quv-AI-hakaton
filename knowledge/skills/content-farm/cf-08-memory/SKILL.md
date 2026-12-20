---
name: cf-08-memory
description: Use when posts are published. Log them and update rules.
version: 1.0.0
---

# Step 8 · Memory (log + rules)

## Purpose
The agent forgets between runs. Memory is two files. `log.jsonl` is the full history. `rules.md` is a short list of do/don't rules. Steps 3 (ideas) and 5 (texts) read `rules.md` first. This is how the farm learns from your choices and edits.

## Inputs (from previous step)
- `content-farm/04_choice/approved.json` (what you chose and skipped).
- `content-farm/07_publish/log.jsonl` (approvals, edits with diffs, rejects, links).
- `content-farm/08_memory/log.jsonl` and `rules.md` (current state).
- Read access to your own post metrics (Meta read API with the token in `.env`; Telegram and LinkedIn numbers if available).

## Steps
1. Append every new event to `08_memory/log.jsonl`: each choice, skip, edit, rejection and publish. One line each. Never edit or delete old lines.
2. For posts published 24 h ago and 72 h ago, read the metrics (reach, likes, comments, saves, shares where the platform gives them). Append a `result` line with the numbers and the time read.
3. Group the log by pattern: platform, topic, hook type, length, the reason given. Count how often each appears.
4. A pattern is rule-worthy only if it repeats at least 2–3 times with the same direction (for example, you cut the same kind of opening 3 times). One event is a note, not a rule.
5. If the reasons behind a pattern are unclear, ask the owner a short feedback interview in Telegram: 2–4 questions, each answerable in a few words. Log the answers.
6. Write or update rules in `rules.md`. Format: `DO/DON'T: <rule> — evidence: N (ids)`. Show the proposed changes to the owner and apply them after a yes.
7. Prune. Remove rules that were contradicted by newer evidence or have not mattered for a long time. Merge duplicates. Keep the file short (about 15 rules or fewer).
8. Confirm steps 3 and 5 are set to read `rules.md` before they work.

## Rules
- `log.jsonl` is append-only. Why: it is the evidence; changing it breaks trust in the rules.
- Update rules only after a pattern repeats 2–3 times. Why: one odd edit is not your taste.
- Every rule has an evidence count. A rule without evidence gets removed.
- Keep `rules.md` short. Why: it is read on every run; a long file wastes space and gets ignored.
- The owner approves rule changes. Why: the rules steer your voice.
- Never write that the agent "remembers". Say "the rule is in rules.md".
- Metrics are small-number noise early on. Do not make a rule from one post's reach.
- No secrets in log or rules.

## Output
- `content-farm/08_memory/log.jsonl`, lines like:
  `{"ts","type":"choice|skip|edit|reject|publish|result|interview","idea_id","platform","detail","reason","metrics":{"hours":24,"reach":0,"likes":0,"saves":0}}`
- `content-farm/08_memory/rules.md`, lines like:
  `- DO: open with the number first — evidence: 3 (idea 12, 15, 21)`
  `- DON'T: use "secrets" in titles — evidence: 2 (idea 7, 19)`
Steps 3 and 5 read `rules.md` at the start of every run.

## Pitfalls
- Turning one edit into a rule.
- Rules too vague ("be better"). Make them checkable.
- Letting `rules.md` grow forever.
- Rewriting history in `log.jsonl`.
- Asking a long questionnaire. Keep it to a few quick questions.
- Reading metrics too early (before 24 h) and calling them final.
- Rules that contradict each other. Resolve with the newest evidence and ask the owner.

## Done check
- [ ] All events from this week are appended to `log.jsonl`.
- [ ] 24 h / 72 h metrics were read for due posts, or "not available" is logged.
- [ ] Each rule has an evidence count and came from 2+ repeats (or an owner statement).
- [ ] The owner approved rule changes.
- [ ] `rules.md` is short and pruned.
- [ ] Steps 3 and 5 read `rules.md` first.
