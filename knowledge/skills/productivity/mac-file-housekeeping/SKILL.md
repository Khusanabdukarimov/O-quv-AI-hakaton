---
name: mac-file-housekeeping
description: Use when tidying the Mac. Dedupe to Trash, sort folders.
version: 1.0.0
author: Hermes Agent
license: MIT
metadata:
  hermes:
    tags: [macos, files, duplicates, organization, cleanup]
    related_skills: [obsidian]
---

# Mac file housekeeping (duplicates, junk, folder organization)

## When to Use
Use this skill when Mohir asks to tidy his computer ("kompyuterimni tartibla", "musor/duplikatlarni o'chir", "papkalarni tartibla"). Talk to him in Uzbek and keep the reports short: what moved where, how much was freed, and where the undo log lives.

## Standing preferences (Mohir)
- **The Desktop holds exactly 5 folders:** `Tarix`, `Taqdimotlar`, `Pedagogika`, `Rasm va video`, `Boshqa`. Do not leave loose files or other folders there, apart from `.localized`.
- **Every presentation (.pptx .ppt .key .pps) goes into `Taqdimotlar/<Tarix|Pedagogika|Boshqa>/`.** This includes presentations pulled out of lesson folders; keep their relative subpath there. Exported PDFs of presentations stay with their topic.
- **History lesson material goes into `Tarix/`:** darsliklar, AP, vedomostlar, testlar, to'garak, handouts.
- **Course and teacher-training material goes into `Pedagogika/`:** Zamonaviy Pedagog, ZP NN, WIUT, pedagogical books, Mahoratli Ustoz.
- **`Boshqa/` gets these subfolders:** Shaxsiy hujjatlar (CV, diplom, bank/xazna/uzum receipts, ETRF), Sayohat, Ingliz tili, Biznes va marketing, AI va dasturlar, Kitoblar va PDF, Boshqa hujjatlar, Arxivlar.
- **Never touch these folders:** `Documents/Obsidian`, `Documents/AI-mutaxassislar`, `Documents/Kontent-zavod`, `Documents/Zoom`. Other tools write to those paths. `~/Pictures/Photos Library` is also off limits.
- **When he says "Ha" or "hammasini", proceed with the proposed defaults.** Do not re-ask.

## Procedure
1. **Survey read-only first.**
   - Get `du -sh` and a file count for Desktop, Documents, Downloads and Pictures, plus `df -h /`.
   - Before anything destructive, report the findings and the plan in Uzbek.
   - Wait for confirmation once: the first deletion needs a yes. If the clarify form times out, summarize and end the turn. Do not act on silence.
2. **Scan for duplicates in Python.**
   - Group files by size, then by sha1, across Desktop, Documents and Downloads.
   - Skip the protected folders.
   - Skip `.git`, `node_modules` and venvs.
   - Never descend into package directories: `.app .key .pages .numbers .photoslibrary .bundle .rtfd .fcpbundle`. Deleting a "duplicate" image inside a .key package corrupts the Keynote file.
   - Skip files of 1 KB or less.
3. **Pick the keeper in each duplicate group with a sort key.**
   - Lower priority, in this order: `Downloads/Telegram Desktop`, then `Downloads`, then `Desktop/others`-style dump folders, then names with `(1)`, `copy`, `копия` or `nusxa`.
   - Among what is left, prefer deeper (more organized) paths.
   - Put grab-bag folders ahead of copy-suffix names in that priority. Otherwise a copy inside a meaningful course folder gets deleted in favour of one in a dump folder.
4. **Send items to Trash with `/usr/bin/trash <paths…>`, in batches of about 50.**
   - Do not use `mv ~/.Trash`: `/usr/bin/trash` keeps Finder's "Put Back".
   - Also trash junk: `.DS_Store`, `~$*` Office lock files, `.crdownload`/`.part`, and `.dmg` installers in Downloads.
   - Trash `.app` copies on the Desktop only when the same app exists in `/Applications`.
   - Write a JSON report of what was trashed and what was kept to `~/Documents`.
   - Afterwards, verify that every keeper still exists.
   - Tell the user the space frees only after he empties the Trash, and advise waiting a day or two before doing so.
5. **Plan the reorganization as a dry run.**
   - Use one script with `--show` and `--run` flags.
   - Map whole known folders to their targets (for example `AP NEW → Tarix/AP NEW`, `ZP 14 → Pedagogika/ZP 14`, `iPhone 14 pro → Rasm va video/`).
   - Classify loose files by filename keywords (see `references/classifier-rules.md`).
   - Check the dry-run buckets, especially the catch-alls (`Kitoblar va PDF`, `Boshqa hujjatlar`, `Taqdimotlar/Boshqa`), and widen the keywords until obvious history or pedagogy files stop landing there.
6. **Execute.**
   - Use `os.rename`; everything is on the same volume, so it is instant.
   - Resolve name collisions with a ` (2)` suffix.
   - Write the move log inside `try/finally` to `Desktop/Boshqa/tartiblash_jurnali_<date>.json`, so a mid-run crash still leaves an undo record.
7. **Post-pass.**
   - Walk `Tarix`, `Pedagogika`, `Boshqa` and `Rasm va video`, and move every presentation into `Taqdimotlar/<topic>/<relpath>`.
   - Merge tiny origin folders, such as images by source, into one `Turli rasmlar`.
   - Delete empty directories, but keep `Downloads/Telegram Desktop`, because Telegram writes there.
   - Verify with `ls -A ~/Desktop ~/Downloads ~/Documents` and per-folder `du`/file counts.
8. **Report** in a table: each folder, what is in it, file count and size. Then list what was left untouched, which buckets he should eyeball, and the undo-log path.

## Pitfalls
- **A target folder with the same name as a source folder:** rename the existing folder first (for example `Taqdimotlar → _Taqdimotlar_eski`), then move it. `os.rename(X, X/sub)` fails with EINVAL.
- **Uzbek filenames use `‘ ʻ ´ ’` instead of `'`, and may be Cyrillic.** Normalize with NFC, lowercase, and write regexes as `o.?zbek` and `mo.?g.?ul`. Include Cyrillic stems (`тарих`, `ўқувчи`, `дарс`).
- **Match "AP" as `(?<![a-z])ap(?![a-z])`.** A bare `ap[_ -]` hits `Map_`, `Recap` and similar.
- **Check personal-document patterns (CV, receipts, diplom) before topic patterns.** Otherwise a CV or receipt with "sinf" or "dars" in its name lands in Tarix.
- **Never print full listings of Downloads.** They run to thousands of lines and flood the context. Write the dry run to a scratch file and grep the buckets.
- **Long trash or move runs can exceed the 600 s foreground cap and get promoted to a background process.** Do not re-run them; wait on the process.
