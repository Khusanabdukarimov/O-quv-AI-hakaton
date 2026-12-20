# Greeting every new member of the user's group (forum or plain)

User asks: "tag each newly joined username and write welcome". Two parts: a one-time greeting for people already in, then an unattended watcher.

## Posting identity and topic
- Post with the Bot API (token in `~/.hermes/.env` as TELEGRAM_BOT_TOKEN), not the user's Telethon session: the message comes from the bot, the user is not impersonated. The bot must be an admin of the group (the user adds it); check with an admin listing before sending.
- Bot API chat id for a supergroup = `int("-100" + str(entity.id))`. Forum groups: pass `message_thread_id` of the introductions topic (list topics with `GetForumTopicsRequest` first; do not guess the id).
- Mention: `@username` when present; otherwise `<a href="tg://user?id=ID">Name</a>` (HTML parse_mode). Verify the response `entities` contain `mention`/`text_mention` for everyone, then read the message back via Telethon.
- Wording: use the user's own phrases, add nothing invented (no rules/schedules); name only topics that really exist.

## Watcher (no new joiner is noticed otherwise)
- Telethon reads join service messages (`MessageActionChatJoinedByLink`, `...JoinedByRequest`, `MessageActionChatAddUser`); `iter_messages(min_id=last_id)`, skip owner, the bot, other staff and bots.
- State file `{last_id, greeted[]}`; seed it with already-greeted ids and the current last message id BEFORE scheduling, or the first run re-greets everyone. State is saved after each successful send; a failed send aborts without advancing.
- Take a flock so overlapping cron runs cannot double-greet. Support a `--dry` flag that prints targets for all historical joins and sends nothing; run it before the real run.
- Schedule with `cronjob_manage(action=create, no_agent=true, script=<wrapper .sh in ~/.hermes/scripts>, schedule="every 3m", deliver=local, failure_deliver=telegram:<user id>)`; the script prints nothing when nobody joined. Confirm `last_status: ok` in `~/.hermes/cron/jobs.json` after the first scheduled tick (the first tick is up to one interval away; wait, do not assume).
- Tell the user the greeting runs only while the cron exists and within the poll interval.
- Finalise the greeting text BEFORE creating the cron: the cron posts with whatever text is in the script, so a later wording change leaves already-greeted people with the old text; fix them with `editMessageText` (rebuild the mention from the message entities).
- Keep the greeting to the user's dictated phrases only (welcome, glad to see you, hopeful wish for the campaign). Adding topic guides or slogans drew a correction.

## Tag-everyone reminder ("hammani ogohlantirib yubor")
One-off post into the reports topic from the bot: the user's own sentence as the only text (bold + one emoji), then every participant (`iter_participants` minus owner, bot, community manager) as `@username` or `tg://user?id=` links. Check the response `entities` count (members + 1 bold) and report how many were tagged; the real member count is often larger than an earlier roster.

## The gateway bot may answer in the group by itself
If the Hermes gateway bot is admin in the group and `telegram.require_mention` is off, it replies to the OWNER's own group posts as if addressed to it (it answered a pasted invite link twice). Fix: `hermes config set telegram.require_mention true` (never hand-edit config.yaml), then restart the gateway. `hermes gateway restart` refuses while this very chat turn is live; schedule it detached after the reply with `terminal(background=true, command="sleep 25 && hermes gateway restart --yes")`. Offer to delete the stray replies, do not delete unasked.
