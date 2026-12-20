# Table-of-contents (index) posts for the user's own Telegram group/channel

Used for "list every post by name with a link, sorted, in 4-5 posts" (a methods group of ~250 posts became 4 category posts + 1 pinned master post). Pair with `bulk-edit-own-posts.md` for edits/deletes.

## Link formats
- Private group/channel (no username): `https://t.me/c/<channel_id>/<msg_id>` (confirm once with `ExportMessageLinkRequest(channel=ent, id=..., thread=False)`). Only members can open it, and it dies when the post is deleted: tell the user both facts.
- Public: `https://t.me/<username>/<msg_id>`.

## Pipeline
1. Dump every own post with code: id, text, kind (photo / video from `DocumentAttributeVideo` / file / audio / text), `DocumentAttributeFilename` file name, grouped_id. File names often name captionless posts better than any guess.
2. Title + category: slice the posts into 4 contiguous slices (neighbouring ids belong together, e.g. a work posted in three languages) and give each to a subagent. Fixed category list; title <= 55 chars in the post's script; forbid `[ ] ( ) < >` in titles (they break links); same method in two formats gets a dash suffix (`- PDF`, `- Word`); a post with no name and no usable caption must get the bare title `Video`/`Rasm`, never an invented description. Verify the JSON by code (every id present, categories valid).
3. Put the bare `Video`/`Rasm` posts in their own bucket and number them (`Video 1`, `Rasm 3`) instead of guessing a category.
4. Build posts with `parse_mode="html"`: `<b>` headings with counts, `<a href=URL>title</a>` lines, continuous numbering across all posts. Escape titles with `html.escape(t, quote=False)` (the default turns `'` into `&#x27;`). Keep each post's visible text ~2300 chars so 250 entries give 4-5 posts (hard max 4096); split a long category with a `(davomi)` header.
5. Send the category posts first and keep their ids; then write the master post (one line per category with a link to the first post holding it, plus counts) by EDITING the existing pinned post if there is one, else send and `pin_message(notify=False)`.
6. Do not write promises the agent cannot keep into the post ("updates automatically"); strip such a line if one slipped in.

## Index of one forum topic (lessons / video course)
- "Darslar qismi" may be a topic with another name (e.g. `Video darslik`): list topics first and map his phrase to the topic that really holds the lessons; say which one you used.
- Link inside a forum topic: `https://t.me/c/<channel_id>/<topic_id>/<msg_id>`.
- Dump the topic (`iter_messages(reply_to=topic_id)`) with kind, duration, file name, caption. Such topics mix lesson videos, link-only posts (photo preview + YouTube URL), slide/PDF files and chat noise. Build one line per lesson from its own caption (number + topic + speaker); files posted right after a video hang under that lesson as sub-lines; leftover files go to a "Qo'shimcha fayllar" block; lessons without a stated topic keep the bare number (no invented title); odd numbering (missing 13, two 15s, "Bonus") is kept as written and reported.
- Order by date, not by number, when numbers repeat. One post, pinned (`pin_message(notify=False)`), sent with `reply_to=<topic_id>` through Telethon as the owner. Verify every URL's last id resolves to a real non-service message.
- Chat noise inside the topic ("+++", "??", stray downloads) is listed to the user with ids; deletion only after he says so.

## Verify by re-reading the chat
- Count `MessageEntityTextUrl` entities == number of entries; every target id exists (`get_messages(ent, ids=[...])`); every own post appears exactly once; the master post is pinned; spot-check 5-6 link texts against the target posts. (Entity offsets are UTF-16: slicing a Python string with them is off after emoji, which is a display artifact, not a bad link.)

## Scope questions
- If the target (group vs public channel) or content (all posts vs one type) is ambiguous and the `clarify` times out, build the posts and show them; send only after the user confirms. A one-line follow-up ("put all names in one post in the group") is the confirmation for that exact scope.

## File-library channels (annotating each document)
- Download with `get_messages(ent, ids=id)` then `download_media`; skip video and files > ~35 MB. ~0.7 GB over ~330 files takes 10+ minutes: run it as a background job with `notify`.
- Extract the first ~1500 chars per file locally (pypdf first 4 pages, python-docx paragraphs) into one JSON with a script-based language guess (Cyrillic with ў қ ғ ҳ = Uzbek Cyrillic, other Cyrillic = Russian, Latin = English or Uzbek Latin). Scanned PDFs (no text layer), `.doc`, `.djvu`, images and videos give no text.
- Libraries often hold one work in 3 languages in consecutive posts: hand contiguous id slices (cut only at work boundaries) to subagents; each returns per id `{work, title, author, lang, cat, about (<=330 chars), who (<=120), scan}`. A scanned copy is described from a readable sibling-language copy and flagged; with no sibling, the annotation says the content could not be read. Subagents must not guess from titles; verify JSON by code and read a random sample of 5 before applying.
- Read what the files really are before naming categories: files named like lesson plans turned out to be quiz question packs, so the category was renamed after the content check.
- Annotation block appended under the file (keep the existing caption, bold title line + labelled lines): `📖 Title — Author`, `📝 Nima haqida: ...`, `👥 Kimga foydali: ...`, `🌐 Til: ...`. The marker string `Nima haqida:` makes the edit idempotent. Show `skan nusxa` only for PDFs flagged as scans (not for videos/images) and omit the language line for video/image posts. Dry-run, pilot 3 posts, read them back, then run all in a background job (flood pauses make 330 edits take ~45 min).
- Index: group files into works by the `work` key so the three language copies share one line with links `EN · UZ kirill · RU` (label duplicates `RU 2`); single-file works link on the title. Keep <= 80 links per post (Telegram entity cap ~100 including bold). Duplicate uploads in the channel are listed, not deleted, unless asked.
