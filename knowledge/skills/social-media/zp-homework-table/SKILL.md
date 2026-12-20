---
name: zp-homework-table
description: Use when Mohir wants ZP homework tables checked or updated.
---
# Zamonaviy Pedagog uyga vazifa jadvali (Standart + Premium)

Groups: Standart 3988314928 (tasks topic 145, submissions 77), Premium 3813025169 (tasks 70, submissions 63). Basic has no homework topic: do not touch it.

## Machinery (permanent)
- `~/.hermes/scripts/zp_hw/run.sh` = `dump.py` (Telethon, read-only) -> `build.py` (PIL tables, top-3 with medals) -> `edit_msgs.py` (Bot API). Run it directly to refresh now.
- It EDITS the 6 existing messages (Standart 685/686/687, Premium 698/699/700: sent photo, not-sent photo, top-3 text); captions carry `Yangilandi: dd.mm.yyyy HH:MM`. It never posts new messages.
- No-agent crons (Asia/Tashkent): `dd16d6936f9a` 08:30 and `bce7f928edd1` 22:00 daily (ordered by Mohir 2026-12-09), failures go to the DM.
- `edit_msgs.py` treats Telegram "message is not modified" as OK and retries network resets.

## Rules
- Assignment windows are the 7 dates in `build.py` list `A`; a new assignment announced in the tasks topic must be appended there, otherwise replies after the last window all land in the last column (dates mean send date, not task). Check with `recent_admin.py` (admin posts since 16 Nov).
- Staff excluded: admins + Malika/Arofat Mentor ids in `build.py`. Names with emoji are cleaned; same person with a second profile: ask Mohir, then merge by id.
- Writing into these groups only on Mohir's explicit order; the daily jobs are such an order.

## Pitfalls
- Scratch folder is pruned after 24 h idle: keep working copies under `~/.hermes/scripts/zp_hw/`.
- Network resets on editMessageText happen; re-run only the failed edit.
