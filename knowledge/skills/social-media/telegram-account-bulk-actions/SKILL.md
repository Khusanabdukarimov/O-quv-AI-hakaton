---
name: telegram-account-bulk-actions
description: Use when Mohir asks to bulk-archive or count Telegram chats.
---
# Bulk actions on Mohir's own Telegram account (Telethon)

Class of task: reorganise his chat list (archive groups/channels, count chats, list pinned ones). These change only his account's view, not other people's chats, so they are fine on his explicit order; sending, editing or deleting messages is NOT covered (standing rule: ask first).

## Setup
- Run with `~/.hermes/tg-outreach-venv/bin/python`; session string, api id and hash are in `~/.hermes/credentials/telegram-session-mohir.txt`, `telegram-api-id.txt`, `telegram-api-hash.txt` (read them in code, never print). Pattern: `TelegramClient(StringSession(...), api_id, api_hash)`, `await c.connect()`.
- Work in `~/.hermes/cache/scratch/<task>/`.

## Archive everything except pinned (recipe)
1. Read-only pass first: `iter_dialogs(folder=0, limit=None)`; de-duplicate by `d.id` (pinned dialogs come out twice, which inflates counts). Classify: `d.is_channel and not d.is_group` = channel, `d.is_group` = group, rest = people/bots. Report counts and the pinned list.
2. Archive only groups/channels that are not pinned: `await c.edit_folder([d.entity ...], 1)` in chunks of 20-40, ~1.5 s apart, retry on `FloodWaitError` (sleep `e.seconds+1`). 700 chats take a few minutes: run as a background process. Leave people and bots alone unless he names them.
3. Write an undo list (`id`, name, kind) BEFORE archiving; unarchive with `edit_folder(entity, 0)`.
4. Verify with a fresh `iter_dialogs(folder=0, limit=None)` and `folder=1`: expect 0 non-pinned groups/channels left in folder 0. A clean exit code is not proof: ~125 active groups were back in the main list at the first check (unmuted active groups can resurface on new messages); re-run the archive on whatever is left and re-check at once.
5. Tell him which working groups just disappeared from the main list (marafon, course groups, class groups), that unmuted chats can resurface on new messages, and the two fixes: Telegram setting to keep archived chats archived, or muting them (muting changes notifications, so only on his OK). Offer to restore specific chats from the undo list.

## Collecting files from a group he is in ("yukla")
Class: he sends a group invite link and wants its books/articles saved. Reading and downloading only; no join, no message, nothing marked read.
1. Resolve the link without joining: `await c(CheckChatInviteRequest(hash))`; `ChatInviteAlready` carries the chat he already belongs to (find it in `iter_dialogs` by `entity.id`). If the result is a plain invite (not a member), joining changes his account: do it only when the order clearly says so, and tell him.
2. Scan: `iter_messages(ent, limit=None)`, keep messages with `m.document` (name from `DocumentAttributeFilename`, size, caption, id) and URLs; save `scan.json`; print counts by extension, total MB, files over 20 MB. Telethon (MTProto) downloads big files fine; the 20 MB limit applies only to bot API.
3. Write the downloader to a file first and run it as a background process (the terminal refuses `nohup`); `download_media(m, file=path)` per message, skip files already present with the same size, compare final size with the scanned size, log failures.
4. Triage by caption + names before ingesting (duplicates across languages, fiction, self-help, scans); the same book often appears 2-3 times in different alphabets. See build-artificial-specialist for adding books to the Q&A library.

## Pitfalls
- Counting from one unfiltered `iter_dialogs` mixes folders and duplicates: always filter by folder and de-duplicate.
- Do not mark anything read and do not message any chat while listing.
