# Read-only chat analysis -> single-file HTML report

Use when the user pastes an analyst prompt ("read my last 7 days of chats, honest facts only, expert views, plan, report.html") and a Telethon session exists.

## Steps
1. **Adapt the prompt to the real account first.** A pasted prompt may describe someone else (e.g. a business founder). Check the account owner and chat list; rewrite persona, expert panel and examples to the actual user, and say so in the report footer.
2. **Collect read-only** with one script (write_file, then run): hold the `.mohir.lock` flock, load the StringSession, `iter_dialogs()` skipping broadcast channels, bots and self, `iter_messages(limit=400)` back to now-7d. Never call `send_read_acknowledge`. Mask phones, emails, long key-like tokens and card numbers BEFORE saving; label voice/video/photo/file messages as placeholders. Save JSON to the scratch dir with chmod 600; re-save the session string and disconnect.
3. **Compute stats in code, not by eye:** own message count per day and per hour, median and p90 reply latency for private chats (their message followed by yours), per-chat medians (n>=5), chats whose last message is theirs with age in days and trailing count. Check any 'peak hour' claim against the per-chat breakdown before writing it.
4. **Read the substance** of the chats that matter (waiting-on-me list, heaviest chats, deadlines/payment/promise keywords in own messages) with short tail dumps (last ~9 messages, 130 chars). Ambiguous items are listed as 'ma'lumot yo'q', never interpreted.
5. **Honesty rules:** every conclusion carries chat + date + one-line quote; no guessing of motives; state that expert views are style-based, not quotes. Tag heuristic labels (e.g. 'javob shart emas' for rahmat/ok replies) as automatic guesses.
6. **Build report.html** with a Python generator (stats interpolated, curated lists hand-written): dark, mobile responsive, 5-line summary on top, tabs (Experts cards, Analysis with CSS bar charts, Unanswered with search + chat + type filters, Plan with checkboxes persisted in localStorage and a progress bar). Dates DD.MM.YYYY, user's language, no external deps. Save under ~/Documents/<topic>/ and deliver via MEDIA:.
7. **Verify:** open the file via file:// in browser_exec, count cards/rows, click a checkbox and read the progress text; inspect one card's text for duplicated labels. The default viewport is tiny, so screenshots show only the top.
8. Tell the user where the raw JSON lives and offer to delete it.
