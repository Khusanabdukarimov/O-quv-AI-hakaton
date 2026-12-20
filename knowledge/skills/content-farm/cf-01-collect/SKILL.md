---
name: cf-01-collect
description: Use when collecting fresh posts from all platforms.
version: 1.0.0
---

# Content farm · Step 1 · Collect

## Purpose
Gather recent posts from our source list on every platform at the same time, find the hits, and save them in one format for step 2. No judging of topics here.

## Inputs
- `content-farm/00_foundation/sources.md` (accounts in 3 groups, per platform).
- `.env` variables: `APIFY_API_TOKEN` (Instagram), `OPENROUTER_API_KEY` (audio to text). Names only; never print values.
- Last run's `content-farm/01_collect/` files, to skip posts already seen.
- Monday 08:00 schedule starts this step.

## Steps
1. Read `sources.md`. Count accounts per group. If any group has fewer than 5, stop and tell the owner.
2. Check cost first (see Cost limits). If the estimate is over the limit, stop and ask.
3. Start four collectors in parallel. Do not wait for one before starting the next:
   - **Instagram** via Apify (Reels and carousels). Public data only. Our own Instagram login is never used.
   - **Telegram** channels via the public preview page `t.me/s/<channel>`. Free. No account needed.
   - **YouTube** channels (long videos and Shorts). Free listing; captions where available.
   - **Websites / RSS** feeds: title, date, first paragraph, link. Only for topic hints (no view numbers).
4. For every account take posts of the last 14 days. Also take the last 30-40 older posts (older than 48 hours) to compute the account's normal level.
5. Compute the account median views over those older posts. An account with fewer than 8 such posts is skipped and listed in the report.
6. Mark a post as a **hit** when ALL are true:
   - age is 2 to 21 days,
   - views >= 20,000 (tunable),
   - views >= 3x the author's own median (tunable),
   - the format can be repeated by us (not a one-off news event).
   Telegram has no reliable views norm, so there a hit = reactions per view >= 2x the channel's median ratio.
7. Keep at most 3 hits per account, so one news channel cannot flood the table.
8. Download hit videos right away. Instagram video links expire in hours or days.
9. Transcribe the audio of hits only (see below). Save the first sentence as `hook`. For text posts the hook is the first line.
10. Append every row to `content-farm/01_collect/raw_<platform>.jsonl`. Write a 10-line summary for the log.

## Account groups (how each is used)
| Group | Gives us | Notes |
|---|---|---|
| competitors | TOPICS | what our market is talking about |
| adjacent | TOPICS | same audience, other product |
| leaders | FORM | hooks, edits, structure from any niche |
- Minimum 5 accounts per group.
- Every cycle, review leaders: keep an account that produced hits in the last two cycles. Drop one with no hit in two cycles. Add new ones found from "related accounts", hashtags and the owner's tips. Save changes to `sources.md` and tell the owner.

## Cost limits
- Apify: the student sets a monthly spend limit in the Apify account. Also keep a local file `01_collect/spend.jsonl` with date, estimate, platform.
- Rough price: about 2 USD per 1,000 Instagram posts (check Apify's current menu; prices change). Before each run: estimate = posts x price. If this month's spend + estimate is above the limit, do NOT start. Report it.
- Apify answers 401/402/403/429: stop Instagram, spend nothing, report "Instagram skipped". Other platforms continue.
- Download videos from links already in the Apify result. Never pay twice for the same video.
- Transcribe hits only, once per post. Extract mono audio first; it is cheaper and gives the same text.

## Rules
- Never use the owner's personal Telegram account or any login for scraping. Why: risk of a ban.
- Never invent a number. Missing = `null`.
- Never score from page snippets. Numbers come only from the collector.
- Skip posts younger than 48 hours. Why: views are still growing and the median is unfair.
- Thresholds above are tunable. Change them in `01_collect/config.json` and note why.
- TikTok is not used if the audience cannot reach it.

## Output
`content-farm/01_collect/raw_instagram.jsonl`, `raw_telegram.jsonl`, `raw_youtube.jsonl`, `raw_web.jsonl`. One JSON per line:
`platform, group, account, url, date, format, views, followers, account_median_views, x_median, likes, comments, shares, hook, transcript, is_hit`.
Step 2 reads these files. Also `01_collect/summary.md` (accounts read, skipped, hits, cost).

## Pitfalls
- YouTube auto-dubbed tracks: pick the caption track in the video's own language, not the first one.
- No caption track at all: mark `no_captions`, use the title as hook. Do not pay Apify for it.
- News channels give many "hits" that are one-off. Keep the cap of 3 and let step 2 mark them non-repeatable.
- A run that tests the method should use minimum data. Do not download everything.
- A fixed list misses new trends. Always add a few discovered accounts each cycle.

## Done check
- [ ] Every platform has a file, or a clear "skipped: reason" line.
- [ ] Each group has at least 5 accounts read.
- [ ] Spend estimate was checked and logged; under the limit.
- [ ] Hits have transcript and hook, or `no_captions`.
- [ ] No row has an invented number.
- [ ] Leaders list reviewed; changes written to `sources.md`.
- [ ] No key was printed anywhere.
