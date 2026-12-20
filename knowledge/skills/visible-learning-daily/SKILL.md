---
name: visible-learning-daily
description: Use when Mohir asks about the daily Visible Learning job.
---

# Visible Learning daily (Hattie)

Mohir asked (2026-12-14) for the book Visible Learning sent in daily parts: Uzbek summary, hard-term glossary, and a picture drawn by me.

## Setup
- Cron job `7ca586883e2f`, daily 08:00, delivers to his Telegram DM (origin). Skill used: uzbek-text-and-telegram-posts.
- `~/.hermes/scripts/hattie_daily/`: `build_units.py` splits `~/Documents/AI-mutaxassislar/john-hattie/1-raw/file-*.txt` into 23 parts (units.json, from ch03 part 1 to Appendix B; preface, ch01, ch02 were sent earlier by hand); `next.py` prints the next part (`--status`, `--advance`; state.json); `card.py spec.json out.png` draws the infographic (title, big numbers, d bars with 0,40 line, key points, glossary).
- Pictures are copied to `~/Documents/Visible-Learning-kunlik/unit_NN.png`.
- Progress lives in `state.json` (`python3 next.py --status`), not in this file.

## Manual "send now" requests
- Each `cronjob run` of the job sends the NEXT part and advances `state.json`, so "send it now" before 08:00 pulls tomorrow's part forward; tell Mohir which day comes at 08:00 and that two parts may arrive the same day.
- Do not re-send a part that the job already delivered; if he asks "send the first one" check `--status` first. He asks again even when the job reports "delivered" (the job's own message does not reliably reach him): treat a repeated ask as "did not arrive" and relay the verified text plus the `MEDIA:` image path yourself, once.
- A cron result notification only says the job finished; whether he saw the job's own message is unconfirmed, so after every manual run paste the verified summary plus the `MEDIA:` image path into the chat and name which day number comes at 08:00.
- Cron-run output is written by a fast model in ~30 s: after each run read `~/.hermes/cron/output/7ca586883e2f/<latest>.md` (the `## Response` section) and check every quote, d value, percent and hour count against `1-raw/file-<key>.txt` (normalise whitespace, find the phrase, read the nearest `## [p.N]`) BEFORE relaying it. Drop or label anything that is the model's own arithmetic (e.g. "the other 52%") or its own gloss (e.g. a CLE definition).
- A phrase search hit is not proof: the same d (e.g. 0.49) occurs under other influences in the same chapter. Collect hits only inside the unit's page range and read the 100 characters around each to confirm it belongs to the influence the summary claims; drop any figure whose context does not match.
- A quote the cron summary attributes to Hattie may be another researcher's conclusion that Hattie reports (read the sentence before it); attribute it to that author.
- Tell him plainly if a figure is another author's result that Hattie cites.
- Chapters 6-10 put one influence's d in three places (summary table, prose, chart label) and they can disagree (class size: table 0.21, prose 0.13). Check chart numbers against the text, give both values, name the one used, and make the infographic spec use the same number as the message.
- Qualify every d with its study population. A prose passage may say the meta-analyses were university-only (small-group learning 0.49 is tertiary; the school figure is within-class grouping 0.16-0.25) or only about special groups. Read the 300 characters around the table row, not just the row, before calling a d "for school".
- `cronjob run` accepts a transient `prompt` that is added for that fire only: use it for one-off extra rules (e.g. "label the study level of each d") when the stored prompt lacks them; fold a rule that proved necessary into the stored prompt with `update`.
- "Today's part" / "the next day" requests: read `--status` plus the sent dates in `state.json` and the current clock before triggering anything; if 08:00 has not fired yet, today's part is still unsent and the scheduled run will then send the following one.
- The cron summary's picture text and its message can disagree (infographic spec built from table values, message from prose); when you relay, tell him the message numbers win and that you did not re-open the picture unless you did.
- Corrections must be sent as a corrected message (what was wrong, the right number and page), not a silent rewrite.
- Appendix tables (ch04 first page, Appendix B) carry d/CLE/rank rows; quote them from the table, with the page.

## Lessons
- The 08:00 run can end `blocked_config` ("No Anthropic credentials found" in cron env, also seen 2026-12-11) and Telegram delivery can fail when the network drops; check `last_status`/`last_error` in `~/.hermes/cron/jobs.json` when a day's part is missing, then a manual `cronjob run` normally works. The durable fix (`hermes auth add anthropic`) is the user's to do.
- In card.py every block's draw closure must bind its own H/lines/blocks via default args, or the last block's values leak into all of them.
- Verify quotes and numbers against the raw file (normalise whitespace, search the phrase) before trusting the cron summary; the page marker is `## [p.N]`, pages are PDF pages.
- Hattie's category table (2.1): school 0.23 < home 0.31 < student 0.40 < teaching 0.42 < curricula 0.45 < teacher 0.49; differences among the middle four are within standard error, do not rank them.
- Mark history-lesson ideas as "my suggestion, not in the book".
- Follow-up questions ("what is X", "difference between X and Y") are answered from the raw chapter passage with its page, plus the exact definition wording and the table row; build the answer from that passage, not from memory, and flag when the book only distinguishes terms by purpose/duration rather than a formal definition.
