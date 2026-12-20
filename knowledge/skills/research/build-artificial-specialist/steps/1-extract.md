STEP 1 of 5 — Collect the source material

Where to run: Claude Code, or the "Code" tab of the Claude desktop app, opened on an empty folder on
your computer. It needs access to files and a terminal — it will NOT work in a regular claude.ai chat.

PERSON:   <full name of the person you want on your board>
SOURCE:   <one or several, one per line:
           YouTube channel / playlist / video link
           public Telegram channel (t.me/…)
           website or blog link
           "files in this folder" (PDF, txt, docx)>
LANGUAGE: <main language they speak/write in, e.g. Uzbek, Russian, English>

You are helping a non-programmer build an AI "board member" from a real person's public material.
This is step 1 of 5: collect the material as plain text files, with full context, and classify it. Steps 2–5 come later in separate prompts.
Talk to me in the language I write to you in. Keep messages short and plain — no jargon.

Rules
- Work in the current folder. Create `1-raw/` for the output. Never delete or overwrite my files.
- Install anything you need yourself and tell me in one line. Mac: `brew` or `pip`. Windows: `pip`;
  if Python itself is missing, walk me through installing it from python.org, one step at a time.
- Only public material and only what already exists as text: YouTube's own captions, public posts,
  public pages, my files. Never download video or audio. No paid services, no API keys, no logins.
- At every ❓ stop and ask me with numbered options (your recommendation first). Never guess my answer.
- If there are several SOURCES, do each part below that applies, then one shared check (E) and list (F).

A) YouTube
1. Check youtube.com opens (curl). If not, tell me it may be blocked on this computer and stop.
2. List all videos and playlists (`yt-dlp --flat-playlist -J <channel>/videos` and `<channel>/playlists`).
   Group videos into rubrics — by playlist first, then by repeating title patterns (e.g. "Episode 12",
   "| Podcast", Shorts). Show a table: rubric · number of videos · total hours · dates.
   ❓ Which rubrics should I take? (several allowed; offer "all" and "all except Shorts")
3. For each chosen video check captions BEFORE using them. Do it in ONE slow pass (step 4's command
   also writes `<id>.info.json` — read the `subtitles` / `automatic_captions` / `language` keys there).
   NEVER run many yt-dlp calls in parallel: YouTube answers `HTTP Error 429 Too Many Requests` and blocks
   you for a while. If you get a 429: stop, wait 15–30 minutes, run the same command again (finished
   files are skipped). Before starting, make yt-dlp look like a normal browser: install `curl_cffi` into
   yt-dlp's Python (check with `yt-dlp --list-impersonate-targets` — "unavailable" means not installed).
   A private/deleted video returns `null` — skip it. Prefer creator-uploaded subtitles; otherwise the
   automatic track whose code ends in `-orig` (the original spoken language). Never use auto-translated tracks.
   Tell me how many have captions and how many don't. Videos without captions are skipped — usually the
   channel never set the video language, so YouTube never made captions.
4. Download captions only:
   `yt-dlp --skip-download --write-info-json --write-subs --write-auto-subs --sub-langs "<code>-orig,<code>" --sub-format json3 --sleep-requests 1 --sleep-interval 2 --max-sleep-interval 5 --sleep-subtitles 3 -o "1-raw/captions/%(id)s.%(ext)s" -a ids.txt`
   (slow on purpose: ~3–5 s per video, no 429.)
5. Save each video's metadata (title, date, duration, views, description, chapters, tags, playlists) to
   `1-raw/meta/<video_id>.json` — copy it from the `.info.json` above; don't make a second request per video.
6. Convert each to `1-raw/yt-<video_id>.txt`: a header with FULL context — title, link, date, duration,
   playlists, tags, the whole description (it usually names the guests and gives their bios), chapter
   list — then the transcript as `[mm:ss] text` lines. KEEP the `>>` marks at the start of a line —
   they show where the speaker changes (step 2 needs them). Insert chapter titles as `## [mm:ss] …`.
   Nothing is shortened or removed.

B) Public Telegram channel
1. Read the public web view `https://t.me/s/<channel>`, going back page by page with `?before=<post id>`,
   politely (a short pause between pages). A private channel can't be read — tell me and skip it.
2. For every post keep: text, date, link (`https://t.me/<channel>/<id>`), views, and whether it is
   forwarded from someone else.
   Show: number of posts, date range, how many are forwarded, how many have no text (photo/video only).
   ❓ Which posts? — all / only the last N years / only posts longer than ~50 words
   ❓ Forwarded posts are other people's words — skip them? (recommended: skip)
3. Save each post as `1-raw/tg-<id>.txt` with a header (date, link, views).
   Posts with only a photo/video and no text are skipped (the image is not read).

C) Website or blog
1. Check `robots.txt` and respect it. Find the pages: `sitemap.xml` first, otherwise follow links
   inside the same site only. Show the sections found (blog, articles, interviews, about…) with page counts.
   ❓ Which sections are the PERSON's own writing? (usually the blog/articles, not shop or contact pages)
2. For each chosen page keep only the main text — no menus, footers, comments, ads
   (e.g. with `trafilatura`). Save as `1-raw/web-<short-name>.txt` with a header (title, link, date if shown).
3. Go slowly (a short pause between pages). Stop and tell me if the site blocks us — never try to get around it.

D) Files in this folder
Convert every PDF / txt / docx into `1-raw/file-<name>.txt` with a header (title, author, year if known)
and page or chapter markers. If a PDF has no text layer (a scan), tell me — don't guess the text.

E) Check quality and show me one table per source:
- YouTube: coverage (last caption time ÷ video length, expect ~100%), words per minute (100–140 = normal
  speech), longest gap with no text, number of `>>` marks (say plainly which files have none), whether
  names / topic words from the title appear in the text (proves the text matches the video)
- Telegram and website: number of items, words per item, empty or near-empty items, duplicates
- Books: pages with text ÷ total pages
Flag anything odd.

F) Save `1-raw/sources.md`: #, source type, date, minutes / words / pages, status
(ok / no captions / skipped + why), title, link.

G) Classify every item (sub-agents in parallel, ~30 items per agent, up to 6 at a time; without
   sub-agents go batch by batch). Each agent gets, per item: title, date, length, number of `>>` marks,
   playlists, description, chapter titles and the first ~200 words. Playlists are unreliable — decide
   from all of it. One JSON object per item:
   - `format`: podcast_interview / razbor (a business breakdown) / panel_debate / pitch_to_investors /
     person_interviewed / solo_talk / speech / q_and_a / vlog / clip / post / article / book / other
   - `series`: the named rubric or show, or null
   - `person_role`: host / co_host / investor_panel / guest / solo / speaker_on_stage / absent / unclear
   - `people`: everyone EXCEPT the PERSON — name exactly as in the title/description (or a descriptive
     label if unnamed, e.g. "Founder of pitch #2"), role, one line about them, and where it came from
     (title / description / transcript / inferred). Never invent names.
   - `speaker_setup`: one line on how the voices are organised, e.g. "PERSON interviews one guest;
     PERSON asks, guest answers" — step 2 relies on this.
   - `confidence`: high / medium / low, and a short note if unsure.
   Every item must appear exactly once — check the count. Save `1-raw/classification.json` (keyed by id)
   and `1-raw/catalog.md` (items grouped by format, with counts and hours).
   Show me the catalog. ❓ Any format or series to leave out of the portrait? (e.g. vlogs, clips, music)

Finish with 3 lines: how many files are ready, how many words in total, and
"Next: paste the Step 2 prompt in this same folder."
