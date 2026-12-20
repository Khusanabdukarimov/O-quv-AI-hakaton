---
name: kitobxon-marafon
description: Use when touching the Kitobxonlar 30 reading-marathon group.
---
# Kitobxonlar 30 | Marafon

Telegram forum group (invite 0bhET7EoPDhiOTVi, chat id -1005787455328, Mohir owns it, @Jigariston_bot is admin). Topics: 3 daily reports ("Kunlik mutola xulosasini yuboring"), 57 results ("Natijalar oynasi"), 5 Tanishuv, 27 E'lon, 2 Kutubxona. Marathon counts from 2026-12-01, 30 days.

## Machinery
- `~/.hermes/scripts/kitobxon_marafon.py` (collect | publish | preview [--demo]); run with `~/.hermes/tg-outreach-venv/bin/python` (Telethon + Pillow). Wrappers `kitobxon_marafon_collect.sh` / `_publish.sh`.
- No-agent crons: 23:55 collect, 23:59 publish (image to topic 57 via bot sendPhoto, unpins the previous one, pins the new). To fix an already-posted image: re-render and `editMessageMedia` on the pinned message.
- The pinned results message id is stored in `~/.hermes/scripts/marafon_state.json` (`pinned`); `editMessageMedia` it after any parser/rule fix instead of posting again.
- Welcome-greeting cron was REMOVED on the user's request; do not recreate it. Only the two scheduled jobs above are authorised to write into the group; every other post (book list, streak image, reminders, warnings) needs the user's explicit request in that turn.

## Scoring rules the user set (encoded in table())
- Report deadline 23:50; reading minimum 10 pages (pages = end-start+1 from "14 - 26 betlar").
- -1 ball only for a missing day or fewer than 10 pages. Late reports get NO minus (cell stays orange). Day 1 (Dec 1) low-page minus was forgiven.
- +1 ball per completed day (10+ pages or an on-time audio; a late report counts if 10+ pages). Ball column shows plus − minus (green +N, red −N, 0 plain).
- Audio report on time = green "A", no minus, pages not counted.
- Row order (user rule 2026-12-17, in `table()` sort): 1) people with no `miss` cell at all come first; 2) then by ball (plus − minus); 3) then by total pages; then name. Late reports and <10-page days still count as submitted, so only a fully missing day pushes someone down (the top reader by pages can rank 5th). Previous order (pages first) is in `kitobxon_marafon.py.bak5`. Changing the order is a public-table edit: re-render and `editMessageMedia` the pinned message, never post a new one.
- Table has a Kitob column (from "Kitob: ..."); names with emoji/Arabic are cleaned or fall back to @username; NAME_OVERRIDE maps ids to names.

## Pitfalls seen
- One person writing from two Telegram profiles (old profile left/not in the group, new one added): map old id -> new id in `ALIAS` in kitobxon_marafon.py (collect() rewrites report uids and drops the old id from people). Without it the old reports show as a separate «ID …» row and the new profile gets 3+ miss cells and is hidden. Find the old id by searching reports for the same book/text pattern; confirm identity with the user first. Then re-collect, re-render and `editMessageMedia` the pinned message.
- Do not `import kitobxon_marafon` just to read data: some paths call collect() and overwrite the snapshot; use json.load on marafon_snapshot.json instead.
- A report sent 00:00-05:59 whose text carries yesterday's date (e.g. 03.12.2026 sent at 00:00:13) is counted for that date as a LATE report (eff_day in kitobxon_marafon.py); otherwise the person shows red for the day and loses a ball.
- The 23:59 cron can start late (Mac asleep / gateway restart). `today()` returns yesterday before 12:00, and `publish YYYY-MM-DD` re-posts a given day; otherwise the image gets the wrong date and every cell of the new day is red.
- Page parsing must accept `Sahifalar: 33–49`, `Oʻqidim: 19-29` (ʻ/ʼ normalised) without the word "bet" and without a colon, and the keyboard variants `Öqidim 48-65`, `Oqidim` (ö -> o', apostrophe optional); two ranges on one line stay `?`. When the user asks "nega bet aniqlanmagan", print the raw report text and the parse result first: the cause is almost always an unseen spelling of the keyword, fix the regex and test it on the raw string before re-collecting. Text-only explanatory messages ("xulosani yozish kechikdi") legitimately stay unparsed; list the leftovers instead of guessing pages. After changing the parser: re-collect, re-render, `editMessageMedia` on the posted message.
- A green "A" (or orange A) cell appears ONLY when a report has audio and its pages parsed to None, so a participant asking "why A instead of pages?" is a parser gap, not a scoring choice. Print the raw texts of that person's None-page reports first. Formats the parser must also accept: a bare range line with no keyword (`1-20 ✅`, `32-48 ✅`, `48-62✅`) and `O'qidim: 50+` (= 50 pages, as the user dictated). After widening the regex, diff `pages` per report id between the old and new snapshot (copy the snapshot first) to see whom else it changes, and tell the user about every other person whose cell moved. Messages by the owner that are not reports (e.g. a reminder written in the reports topic) are collected as reports with pages None; mention it when they land on the day being published.
- To render a past day without importing the module's side effects: with the tg-outreach venv python, `exec(compile(src[:src.index("asyncio.run(main())")], "km", "exec"), ns)` then call `ns["table"]`/`ns["render"](snap, date, out)` on the saved snapshot (system python lacks telethon), view it with vision, then `editMessageMedia` (curl -F `media={"type":"photo","media":"attach://f","caption":...}` -F `f=@png`) on the pinned id after confirming via `getChat` that the pinned caption is that day. Keep a `.bakN` copy of the script before each parser patch.
- A report line starting with `+` (e.g. `+ Visible Learning 5+bet`) is extra reading from another book: `parse_pages` adds its pages to the day's total. Without it a day with 8 + 3 pages shows as under 10 and loses a ball. The user states such extras in plain words, so re-collect, re-render and `editMessageMedia` after fixing the parser.
- After a parser/alias fix that changes today's numbers, re-render the pinned image for the latest published day and edit the pinned message (id from marafon_state.json); check the pinned id is the day you think (the 23:59 cron may already have replaced it) and eyeball the render with vision for the affected rows.
- Verify a cron result by reading its output file in ~/.hermes/cron/output/<job_id>/ and the pinned message, not only last_status.

## Participants and visibility (user's standing rules)
- Mohir is a normal participant of the table (not in EXCLUDE); only the bot and the community manager are excluded.
- People with 3+ cells of `miss` (no report at all that day) are hidden from the table (`HIDE_MISSED = 3` in `table()`); they do not come back later. Apply the same filter to any derived list (books, streaks) and never name hidden people.
- Extra posts into topic 57 (not pinned, separate from the daily image): (1) "who reads which book": one text message, bullet per person with the book title from their reports (use `parse_book`; when it is empty read the report's first lines, e.g. a title right after the book emoji or the first line; take the latest report's book; clean quotes/author tails); no titles invented. (2) a separate PNG listing "davomiy o'qiyotganlar" (a report on every completed day) and "eng ko'p o'qiganlar" (top 5 by total pages), data cut at the last completed day and stated on the image. Check the image with vision before sending.
- Ambiguous rule wording ("3 tadan ko'p topshirmaganlar") -> one `clarify` with concrete options before changing a public table; then patch the script, re-render and `editMessageMedia` the pinned message.

## Posting rules
- Write ONLY what the user dictated (he corrected extra rules/slogans once). Polishing wording is fine; adding rules, deadlines, topic guides or slogans is not.
- Tone toward participants: plain and respectful, no hearts or pet-name warmth (he asked for a heart to be removed from warnings). Emojis only as light decoration, ask when unsure.
- A message meant for one person goes to their DM from Mohir's Telethon session (the "shaxsiysiga" wording), never the group. If a group copy was already posted, delete it (`delete_messages`) and say so. Resolve the recipient through `iter_participants` of the group: `get_entity(id)` raises ValueError for users never met in a dialog.
- Reminders to everybody ("hammani ogohlantir"): one bot message in topic 3 mentioning every participant (@username, else `tg://user?id=` link), excluding Mohir, the bot and the community manager; only the dictated sentence plus a light emoji.
- Sent DMs can be corrected in place with `edit_message(entity, id, new_text)`; verify afterwards by re-reading.
- The gateway must keep `telegram.require_mention: true`, otherwise the bot auto-replies to the user's own group posts. `hermes gateway restart` refuses while the current chat turn is live: start `sleep 25 && hermes gateway restart --yes` as a background process and end the turn.

## Warning participants who skipped days
1. Re-run `collect`, then `table(snap, last_completed_day)`; recipients = rows with `minus >= 2` or 2+ `miss` cells (three points removes someone from the group, so day 3 is the last chance).
2. Skip anyone who already sent a report today. Send one personal DM each from Mohir's session, 3 s apart, ask what blocks them, no extra threats beyond the user's own words.
3. Report sent / skipped / failed per person; first names that are just "." or an initial read badly, mention it.
