---
name: cf-04-choice
description: Use when ideas are ready. Ask the owner in Telegram, wait.
version: 1.0.0
---

# Step 4 — Human choice (Telegram)

## Purpose
The owner picks which ideas become posts. This is a HUMAN gate.
The agent asks, waits, records. The agent never decides.

## Inputs (from previous step)
- `content-farm/03_ideas/ideas.md` and `ideas.json` from step 3.
- Owner's Telegram chat id, from `.env` (never print it or any key).

## Steps
1. Check `ideas.json` exists and is not empty. If empty, stop and tell the owner.
2. Build the message from `ideas.md`. Group by platform. Each idea: id, hook, one-line why.
3. Split into several messages if too long (Telegram limit 4096 characters). Keep order.
4. Add buttons per idea: Approve / Reject. If buttons are not available, add this line at the end:
   `Reply like this: approve: ig-reels-1, tg-2`
   Optional: `reject: tg-3 — too salesy`.
5. Send to the owner. Save the send time in `04_choice/pending.json` (message ids, time, idea ids).
6. WAIT. Do not start step 5. Do not guess.
7. When the owner answers, parse approved ids and rejected ids. Reasons are optional but keep them if given.
8. Check every id exists in `ideas.json`. If an id is unknown, ask the owner again.
9. If an idea is neither approved nor rejected, mark it `undecided`. Do not treat it as approved.
10. Ask for a short reason on rejections only if the owner is already chatting. Never force it.
11. Write `04_choice/approved.json`.
12. Append one line per decision to `08_memory/log.jsonl`.
13. Reply to the owner: "Approved N: ids. Rejected M. Next: texts."

## Timeout and silence
- No answer after the wait window (default 4 hours): send a short reminder with the same list.
- Remind again at most twice a day.
- NEVER auto-approve. NEVER pick "the best ones" on your own. No answer = no next step.
- Tell the owner in the reminder that nothing will be published without them.

## Rules (+ why)
- Human answer required before step 5. Why: the choice of topic is ours; the agent does only steps.
- Record rejections with reasons. Why: step 8 turns them into rules, so step 3 improves next week.
- Accept free text, buttons and the `approve:` format. Why: owners are not coders; any natural answer must work.
- Do not change the text of ideas when sending. Why: the owner must approve what the agent will really use.
- If the owner edits a hook in the reply, store the edited version as `edited_hook`. Why: edits are the best learning signal.
- Never print keys or chat ids in messages. Why: security.

## Output
`content-farm/04_choice/approved.json` — step 5 reads it:
```json
{
  "decided_at": "2026-01-01T09:00:00",
  "approved": [{"id": "ig-reels-1", "edited_hook": null, "note": ""}],
  "rejected": [{"id": "tg-3", "reason": "too salesy"}],
  "undecided": ["li-1"]
}
```
`08_memory/log.jsonl` — one line per decision:
`{"ts":"...","step":4,"id":"tg-3","decision":"rejected","reason":"too salesy","platform":"telegram","rubric":"..."}`

## Pitfalls
- Moving on because the owner was silent.
- Treating "ok" or "nice" as approving every idea. Ask which ids.
- Losing the reason text. Always save it as written.
- Sending one huge message that Telegram cuts.
- Sending ideas to the wrong chat. Use the owner chat from `.env`.
- Reminding every few minutes. Respect the limit.

## Done check
- [ ] Message was sent to the owner and `pending.json` saved.
- [ ] A real human answer exists (not a timeout).
- [ ] `approved.json` has approved, rejected, undecided; all ids valid.
- [ ] Each decision appended to `08_memory/log.jsonl` with reason when given.
- [ ] Zero approved ideas? Stop. Tell the owner. Do not run step 5.
