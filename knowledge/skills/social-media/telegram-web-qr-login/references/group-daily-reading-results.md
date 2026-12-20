# Daily reading/homework results image for a forum group (reading marathon)

User: "every day check the reports topic, post a who-did/didn't table as a picture into the results topic and pin it". Script lives in `~/.hermes/scripts/` (Telethon venv has Pillow), two no-agent crons.

## Design decisions
- Read the group's rules/announcement topic and the template message first: they give the deadline, minimum pages, penalty rule and the report format. Derive state from THOSE rules (on time + min pages = ok, short, late after deadline, missing), never invent rules. The OWNER then overrides the penalty rules in chat; apply them as he says and keep the legend text in the image in sync. Current rules he set: a late report costs NO minus (cell stays orange so lateness is visible); minus only for a missing day or fewer than the minimum pages; an on-time audio/voice report counts as done (green "A", no pages added to the total, no minus); the first campaign day is forgiven for short reports (minus only from day 2).
- Collect: `iter_messages(chat, reply_to=<reports topic>)`, convert `m.date` UTC -> UTC+5, group by (sender_id, calendar day). Roster = `iter_participants` minus owner, the bot and the community-manager account, plus anyone who posted. Match by id, never by name.
- Pages: parse "14 - 26 betlar" as end-start+1 (inclusive); fall back to "N bet/sahifa"; show "?" when no number found and "A" for voice/audio reports (cannot count pages; offer transcription). Book: regex `Kitob:` line, or a quoted title before "kitobini"; leave blank rather than guess. Show the latest book per person in a Kitob column.
- Image: PIL at 2x supersampling, light vivid violet-pink header (the user wants bright colours), rows = people sorted by total pages, columns = campaign days, colour-coded cells with page counts, totals (pages/days/ball) and a legend; verify with vision_analyze. Day columns after today stay grey.
- Cron: `55 23 * * *` collect snapshot, `59 23 * * *` publish (re-collects, `sendPhoto` with `message_thread_id` of the results topic via curl -F, unpin the previous pinned id kept in a state file, `pinChatMessage` with `disable_notification`). Publish is a no-op before the start date. Closed topics still accept bot posts when the bot is admin with pin/manage-topics rights (check with `getChatMember`).
- The cron may fire before the owner's correction lands: after changing the rules, re-render the same day from the saved snapshot (`marafon_snapshot.json`, call `render()` with that date) and replace the posted picture with `editMessageMedia`; do not re-collect after midnight, the calendar day would shift.
- Public note to one participant ("forgive, add 2 pages, from tomorrow a minus"): post it in the reports topic from the bot, tag the person (`@username` or `tg://user?id=`), keep the owner's sentences and numbers, add nothing.
- To answer "when do you check?": read the two cron entries in `~/.hermes/cron/jobs.json` (`last_run_at`, `next_run_at`, `last_status`) and the snapshot (`taken`, per-person report list) instead of answering from memory.
- Replace a posted picture with `editMessageMedia` (`media={"type":"photo","media":"attach://p"}` + `-F p=@file`) instead of re-sending.

## Pitfalls
- PIL without raqm cannot shape Arabic names: fall back to `@username` or `ID n`, and keep a `NAME_OVERRIDE` {id: label} map for names the user supplies. Strip emoji and other glyphs Arial lacks from names at collection time (they render as boxes).
- A first preview with invented rows must carry a visible "NAMUNA" label and fictional names; the real-data preview is sent next to it.
- Pre-start trial day: when the user says today is "day 0" and wants only zeros, build a one-off simple table (name, book, send time, "0"), not the 30-day grid, and do not count the owner's own sample report.
- Reports sent after midnight land on the new calendar day; state this limit.
- Use the Telethon venv python (`~/.hermes/tg-outreach-venv/bin/python`) for Pillow; the scratch `imgenv` may be missing.
