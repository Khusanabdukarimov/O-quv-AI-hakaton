---
name: telegram-web-qr-login
description: Use when asked to log into the user's Telegram account.
---

# Telegram login for the user's account

## Fast path: Telegram Web in the desktop preview pane
1. `desktop_preview(action=open, url="https://web.telegram.org/k/")`. The user scans the QR there (Settings > Devices > Link Desktop Device). The pane keeps the page alive and rotates the QR itself.
2. Check login with `desktop_preview(action=read)`: a chat list in the text means logged in. A QR page shows "Log in by QR Code".
3. Drive the account afterwards with `drive_preview` (start with action=elements). If it answers that no desktop window is listening, the pane is read-only: say so at once, and offer the Telethon route or let the user type the action in the pane. Do not retry it unchanged.
4. This path needs no api_id/api_hash, so offer it first when the user just says "log me in" and the credential files are missing. Do not ask for my.telegram.org keys unless scripted sending is required.
5. Before promising to send or read messages, confirm which route can actually act (drive_preview vs Telethon) and tell the user which one it is.

## Pitfalls
- `browser_exec` tabs die between calls (about:blank), and a long polling loop drops the CDP connection. A QR screenshot sent from there is stale or blank by the time the user scans. Verify the QR text is on the page before sending any image.
- Do not use browser_exec for this login. Use the preview pane.
- Never accept codes or the 2FA password in chat. The user types them in the pane.
- my.telegram.org sends its code to the user's Telegram app. The user must do that login themselves.

## Telethon route (scripting, sending DMs)
Step-by-step for the user (give it when they ask how): my.telegram.org -> log in with phone + code from the Telegram app -> API development tools -> create app (title e.g. `Jigar Assistant`, short name alphanumeric 5-32, Desktop, URL empty, short description) -> save api_id/api_hash into the two credential files -> say ready, then run the QR script and send the PNG, verifying the file exists first.

### Keeping secrets out of chat: local paste forms (preferred over Terminal one-liners)
- Non-technical users fumble the Terminal `read -sp` one-liner (an empty Enter overwrote both files with blanks). Instead write a tiny `http.server` form bound to `127.0.0.1` (api_id numeric field, api_hash password field, validate id.isdigit() and len(hash)>=20, write files chmod 600, shut down after a valid save), run it with `terminal(background=true, notify=true)` and `open http://127.0.0.1:<port>`.
- Always give `127.0.0.1`, not `localhost`: Safari resolves localhost to IPv6 and shows "Can't Connect" against an IPv4-only server.
- Before running any login script, check the credential files are non-empty (length only, never print values). Re-check if a script dies with `int()` on an empty string.
- 2FA password the same way: serve one local page showing the auto-refreshing QR (`login_qr.png`, poll every 2s), a state line, and a masked password field that writes `~/.hermes/tg_outreach/.pw` (0600). The QR script writes `state.txt` (QR_READY / NEED_PASSWORD / PASSWORD_WRONG / LOGGED_IN_OK) and polls `.pw`, deletes it after reading, and retries on `PasswordHashInvalidError`. Do not use `input()`+`process submit`: that needs the password to pass through chat. Even when the user says "you may accept it", still do not take codes or passwords in chat; use the form.
- The agent has no phone: it cannot scan the QR itself, only the user can. A QR seen right after "done" with `NEED_PASSWORD` means the account has 2FA.
- Write files with write_file, not shell heredoc+`nohup` (the terminal tool rejects shell-level backgrounding and the heredoc never ran). write_file also refuses to overwrite an existing file until it was read_file'd first.
- Kill stale login processes before relaunching so two processes never use one session.
### Reading chats / analysis reports
For read-only analysis of the user's chats (weekly review, unanswered list, HTML report) follow `references/weekly-chat-analysis-report.md`. Every script that opens the session takes the flock `~/.hermes/tg_outreach/.<label>.lock` and re-saves the session string before disconnecting.

### Course group / forum-topic submission dashboard
For "who did the homework" over a Telegram forum group, follow `references/forum-group-homework-dashboard.md` (pick the exact tier group, `GetForumTopicsRequest` lives in `telethon.tl.functions.messages`).

### Tidying / bulk-editing the user's own group or channel posts
For "put in order my channel" (remove footer links, add a note under every post) follow `references/bulk-edit-own-posts.md`. Resolve the invite hash first: the target may be a supergroup (megagroup), not a broadcast channel.

For a table of contents / index of all posts (titles, categories, links, pinned master post) and for annotating a library of files, follow `references/group-index-posts.md`.

For greeting/tagging new joiners of a group (and the gateway bot answering unprompted in groups), follow `references/group-welcome-new-members.md`.

For a daily "who did the reading/homework" table image posted and pinned into a results topic on a schedule, follow `references/group-daily-reading-results.md`.

When a second library channel resembles an already-annotated one, reuse annotations: normalise filenames (lowercase, strip non-alphanumerics) and copy the earlier description for matches; only delegate the rest. Check the new channel's message list stores `size` before reusing an extractor script (compute from the downloaded file otherwise). A `channel`'s forwarded "ikkita kanal" request may arrive with one link only: ask for the missing link instead of guessing.

For "top N posts by views/shares of my channel" (read-only ranking), follow `references/channel-top-posts.md`.

### Sending a DM as the user (session already exists)
When the user says the account is linked and asks to message someone, check `~/.hermes/credentials/telegram-session-mohir.txt` and `~/.hermes/tg_outreach/state.txt` (`LOGGED_IN_OK`) first; no new login is needed. Python with telethon is `~/.hermes/tg-outreach-venv/bin/python`.
1. Resolve the recipient read-only: a script that loads the StringSession and lists `iter_dialogs()` where `d.is_user` and the query matches `d.name`. Print id/name/username only, never the session. Several people share a first name (aka/ukam/bots), so pick by the user's own word ("ukam" = younger brother, the contact named so) and say which one you picked.
2. Show the exact text and the resolved contact (name + @username) in one `clarify` (Yes/Edit/No) before the first send to a person: a send is irreversible and goes out in the user's name. For a follow-up in the same thread where the user dictated the text verbatim and the recipient was already confirmed, send directly and report the contact.
3. Send with `send_message` to the dialog entity matched by numeric id, with an assert on username so a re-ordered list cannot misroute. Write the script with write_file, run it, then delete it. Report recipient + message id.
4. Tidy dictated text lightly (voice input garbles words; state any guessed word-meaning), keep the user's tone, and never add content.
5. Incoming replies are not pushed to the agent; offer a cron that polls the chat if the user wants to be told when someone answers.

### Bulk personal messages to everyone in a group ("hammasiga shaxsiysiga yoz")
Read the announcement the user posted in the group first so wording matches; recipients = `iter_participants(group)` minus admins, bots, deleted accounts, course staff and the user himself; one `send_message` per person with `asyncio.sleep(3)`, catch `FloodWaitError` (sleep `seconds+2`), write a JSON log (uid, name, status, msg id) and report sent/failed counts. Show the exact text once; short dictated questions can go without a second confirmation. Replies land in the user's own chat, so offer a tally of yes/no answers.

For a read-only "who did I not answer" scan over the last N dialogs: keep users whose last message (`d.message`) is incoming and not a service message, skip bots/channels, split into questions vs. simple thanks, print `@username` or `tg://user?id=` when there is none, and never mark anything read.

### Every Telethon script
- NEVER post, send, edit or delete anything in ANY group, channel or DM to other people without the user's explicit OK in the current request (standing rule from Mohir, 2026-12-05, widened from the Zamonaviy Pedagog groups 3988314928/3659551800/3813025169). Reading/analysis is fine. Exception: jobs he explicitly ordered earlier (Kitobxonlar marafon 23:55/23:59 table). Do not add cron jobs or scripts that write to others without asking first.
- Create `TelegramClient` INSIDE `async def main()`, never at module level: a module-level client hangs with "Server closed the connection" on Python 3.9 (looks like a network failure, is not).
- Run long jobs with `terminal(background=true, notify=true)`; a foreground call that outlives the user's next message is moved to the background anyway.
- Edit/delete work: see the bulk-edit reference above (idempotency, flood waits, deletions).
- Forum topics: post/read a topic with `reply_to=<topic_id>` (topic id = its first message id) and link a message as `https://t.me/c/<chat>/<topic_id>/<msg_id>`. Replace a posted photo in place with Bot API `editMessageMedia` (multipart `attach://`), pin with `pin_message(notify=False)`.
- A user who is only a group member cannot be resolved by `get_entity(id)`; take the entity from `iter_participants(chat)` before sending a DM.
- Text posted into the user's groups/channels: use ONLY the words the user dictated (polish wording, formatting and mentions are fine). Never add instructions, rules, topic guides or slogans of your own; he corrected this once in the Kitobxonlar club welcome. If a draft needs an extra line, ask first.
- Index posts for a private channel: HTML parse_mode, `<a href="https://t.me/c/<channel_id>/<msg_id>">` (opens only for members); keep <=80 links per post (Telegram caps ~100 entities), send category posts first, then a pinned master post linking to them; verify every target exists and every source post is linked. For file annotations, read PDF/DOCX text locally; scanned PDFs have no text layer (describe from a sibling-language copy or say it is a scan); use a marker string so caption edits are idempotent.

Needs `~/.hermes/credentials/telegram-api-id.txt` and `telegram-api-hash.txt` (from my.telegram.org, created by the user) plus a venv with telethon and qrcode. Use a QR login script that saves a StringSession to `~/.hermes/credentials/telegram-session-<label>.txt` (chmod 600). One session per process, with a file lock.
