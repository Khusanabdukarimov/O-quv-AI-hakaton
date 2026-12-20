# Forum group (topics) -> homework/submission dashboard

For "who submitted / who did not / on which day" over a Telegram course group (Mohir's Zamonaviy Pedagog cohorts). Read-only; uses the existing Telethon session (`~/.hermes/tg-outreach-venv/bin/python`, StringSession from `credentials/telegram-session-mohir.txt`).

## Steps
1. Identify the right group first. Cohorts come in tiers/copies with near-identical names (Basic / Standart / Premium, old numbered groups, call-centre copies, duplicate non-forum stubs). The invite link the user pastes may point to a DIFFERENT tier than the one he names. Resolve the link with `await c(CheckChatInviteRequest(hash))` (`ChatInviteAlready` gives the title), list `iter_dialogs()` filtered by a keyword, pick the `megagroup and forum` entity matching the tier he said, and state which one you used.
2. List topics: `from telethon.tl.functions.messages import GetForumTopicsRequest` (in `messages`, NOT `channels`), call `await c(GetForumTopicsRequest(peer=ent, offset_date=0, offset_id=0, offset_topic=0, limit=100))`. Telethon calls go through `await c(Request)`; there is no `c.invoke`.
3. Homework is usually split across two topics: an announcements topic (teacher's assignments + deadlines) and a "submit here" topic; learners also post into the announcements topic. Dump both with `iter_messages(ent, reply_to=<topic_id>, limit=None)`, and members with `iter_participants(ent)`. Save JSON under scratch (`zp14_standart/`): id, date (UTC+5), sender_id, name, username, text, media type.
4. Exclude staff (the teacher and the community-manager account) from the counts. Match people by `sender_id`, never by name: two display names that look alike (e.g. "Nilufar" / "A.Nilufar") can be different accounts; say so instead of merging.
5. Senders absent from `iter_participants` (left the group) still count as submitters; show them with a marker and report the split (e.g. 94 members + 2 left = 96).
6. All tiers in one dashboard when he asks ("Basic va Premiumni ham, alohida ustun"): dump each tier group the same way (topic names differ per tier: Basic has "Uyga vazifa e'loni" + "Uyga vazifangizni yuboring", learners submit into the announcement topic too, so count every non-staff message in every topic whose title contains "vazifa"). One row per (person, tier) with a coloured Tarif badge column, tier filter buttons that also filter the no-submission list and the log, per-tier KPI cards, and a note that some people sit in several tiers (count unique ids for the grand total). Staff = teacher id + the community-manager account (username `ZP_jamoasi`), excluded per group.
7. Look: he asked for a BRIGHTER palette after the first dark version. Default to a light vivid theme (violet-pink-orange gradient header, tier colours blue/green/amber, gradient KPI cards), not dark slate.
8. Build one self-contained HTML dashboard (python script writing the file): KPI cards (total / submitted / none / %), people x date matrix (cell = message count, hover = media kinds + text start, sticky name column, name filter), per-day bar chart, assignments table from the teacher's announcements, no-submission list, per-person log with timestamps. Render it in browser_exec (`file://` URL) and screenshot to check; cross-check 2-3 people's per-day counts against the raw JSON before sending. Send as `MEDIA:/abs/path.html` and tell him to open it in a real browser after downloading.

## Picture variant ("rasmli ro'yxat")
When he asks for the result as an image (not HTML): two PNGs built with Pillow at 2x (violet-pink header, Latin/Cyrillic Arial).
1. Matrix of submitters: rows = people sorted by tasks done, one column per assignment, green cell with the first send date (dd.mm), grey = none, a `n/N` total, legend lines inside the canvas.
2. Names-only list of people who never submitted (3 columns, numbered).
- Assignments = the teacher's/assistant's task posts (announcement topic; the assistant admin's posts carry deadlines too). Bind each message to the LAST assignment posted before it; the first window starts at the earliest "send the task here" post, not at the first formal homework post. Late senders fall into the next column: say so in the legend and the report.
- Count learners' posts in the announcement topic as submissions too (merge both topics).
- Exclude every admin: list them with `iter_participants(ent, filter=ChannelParticipantsAdmins)` (teacher, bot, assistant admin, community manager) instead of guessing ids.
- Names: strip emoji/Arabic/rare glyphs (keep U+0020-024F, Cyrillic) and fall back to `@username` / `ID n`; truncate with an ellipsis, never mid-word clipping; mark people absent from `iter_participants` as "(chiqqan)".
- The scratch dumps get purged: re-dump before building, and send the PNGs to the user's DM (not the group) unless told otherwise.

## Posting the picture list into the group itself
When the user makes the assistant admin and asks for a homework table "in a separate topic": create it with Bot API `createForumTopic` (name e.g. "Uyga vazifa jadvali"), send both PNGs as one `sendMediaGroup` (multipart, `attach://a`, `attach://b`), then one text message with the top 3 most active (medal emoji, name, @username when the person has one, task count). Verify by reading the three messages back with Telethon (right topic id, photo/photo/text). Premium and Standart tiers use the same builder; staff ids per group = admins + course staff accounts (read their names from `iter_participants`).

## Refreshing an already-posted table ("jadvalni yangila")
The three posted messages (album photo 1, photo 2, top-3 text) are the bot's own, so they can be edited in place when the user asks for an update; no new post.
1. Re-dump members/tasks/submissions, check the announcement topic for assignments newer than the last window (none -> later submissions keep landing in the last column; say so), rebuild both PNGs and the summary, and diff old/new counts and top 3 for the report.
2. `editMessageMedia` (multipart `attach://f`, new caption with the new counts) for each photo; `editMessageText` for the top 3. Telegram answers "message is not modified" when the text is identical: that is success, not an error.
3. Look at both new PNGs before editing the group (names, medals, no clipping).
4. Group posts are gated by the standing no-write rule: only edit/post when the user's current request names this action (a refresh request is enough; unrelated work never is).

## Mass DM to a whole group's members
For "write to everyone privately" (e.g. a lesson reminder): recipients = `iter_participants` minus admins, staff, bots, deleted; first read the user's own announcement in the group so the DM matches it; one short message per person from Mohir's session, 3 s pause, handle FloodWait, log JSON (uid, msg id, status), report sent N of M. Replies land in the user's DMs, so say so and offer to tally the yes/no answers.

## Honest limits to state in the report
- "Who submitted the most": rank by number of assignment windows covered, tie-break by message count; list the ties explicitly and say the order can shift by a place or two because late sends are bound to the next window.
- It counts submissions, not correctness (most are photos/files).
- Lesson number is known only when the learner wrote it (`N-dars`); otherwise only the date.
- A single day with many messages can be a late catch-up; deadlines are known only where the announcement gives one.
- Offer the sibling tiers (Basic/Premium) and a late-submission or reminder list as follow-ups.
