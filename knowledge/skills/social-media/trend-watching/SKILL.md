---
name: trend-watching
description: "Use when asked for trends. Weekly viral-content scan."
---

# trend-watching — Kontent-zavod, 1-qadam (Kumar & Solo sxemasi)

Collects what "flew" this week on Telegram, YouTube and sites for Mohir's two projects (ustoz =
@Ustoz_kundaligi, pedagog = Zamonaviy Pedagog; the tarix/AP project was dropped by Mohir 2026-11-22), labels each hit
with fixed parameters and writes a report that feeds step 2 (Анализ) / step 3 (Идеи).
Method = Kumar & Solo (@solokumi #318, #145, #143, #450): wide source list → metric filter (outlier vs. the
channel's own median, views/subscribers, ER — not absolute views) → hook → parametrisation (rubrika /
podrubrika / format) → which parameters win.

Free sources only (Mohir's decision 2026-11-22). Instagram POST metrics need a paid parser (Apify) — ask before
adding; building the Instagram account base is free (see "Instagram account base" below) and Mohir asked for it
explicitly without Apify.

## Files
- Workspace: `~/Documents/Kontent-zavod/`
  - `0-fundament/fundament.md` — who we are, projects, **fixed parameter lists** (use only these values)
  - `0-fundament/sources.txt` — `platform | account/URL | role | project | [keywords]`; `#` = disabled
  - `1-trendlar/<date>/` — `raw.json`, `hits.json`, `hits.csv`, `status.md`, `labels.json`, `report.md`
  - `1-trendlar/seen.json` — hits already reported (never repeated)
- Scripts: `scripts/collect.py` (stdlib), `scripts/report.py`.
  `SKILL_DIR=~/.hermes/skills/social-media/trend-watching`

## Run (weekly, Mon 08:00 in the scheme, or on request "trendlarni yig'")
1. `python3 "$SKILL_DIR/scripts/collect.py"` (~3–4 min for ~35 sources). Options: `--days-tg 14 --days-yt 30
   --days-site 14 --min-outlier 1.5 --only telegram,youtube,site --dry` (`--dry` = don't touch seen.json; use
   it for tests). Read `status.md`: any `error` source → report it, suggest a fix in sources.txt.
2. Read `fundament.md`, then every hit in `hits.json` (hook + text). Write `labels.json`:
   `{"<id>": {"rubrika", "podrubrika", "hook_turi", "nega", "moslash"}}` — rubrika/hook_turi ONLY from
   fundament.md lists; product ads of other businesses → `rubrika: reklama` (dropped). `nega` = why it flew
   (1 line, from the evidence: numbers, hook, topic). `moslash` = how Mohir could adapt it for which project
   (only for the strong ones). Label every hit — report.py lists unlabelled ones.
   Many hits (>40): write labels in a Python dict keyed by hit index, then map to ids (fewer mistakes).
3. `python3 "$SKILL_DIR/scripts/report.py" ~/Documents/Kontent-zavod/1-trendlar/<date>` → `report.md`.
4. Reply to Mohir in Uzbek (Latin), ≤12 lines: counts, top 3 winning parameters (rubrika/hook/format with
   numbers), top 5 hits to adapt with links, source errors. Send `report.md` via MEDIA if he wants detail.

## Building / extending the source list
1. Mine the user's own channel for neighbours — accounts mentioned or forwarded in its posts are the
   adjacent audience (Kumar's "qo'shni"): page `t.me/s/Ustoz_kundaligi?before=<id>` ×8, count
   `(?:t\.me/|@)(\w{5,})` matches and `tgme_widget_message_forwarded_from_name" href="https://t.me/([^/"]+)`.
2. Big competitors from catalogues (`uz.tgstat.com/education`, web_search "<niche> telegram kanal");
   YouTube handles from web_search/nexlev/vidiq; sites need a working RSS (test with curl: 200 + `<?xml`).
3. Verify every new line before keeping it: `collect.py --dry --only <platform>` → comment out errors and
   0-post sources with the reason (private, inactive since <date>, no RSS). General news feeds → add a
   keywords column, otherwise they flood the hits.

## Instagram account base (Kumar's 3 baskets, no Apify)
Kumar (#143, #145): collect ~30 accounts × 30 posts to start; all with good ER. Baskets and weights:
**format liderlari** (main weight, ≥ half the list — whoever executes the format best, niche optional),
**qo'shnilar** (same client: Uzbek teachers + parents — psychologists, parenting doctors, publishers, edu news,
ministry, eMaktab), **raqobatchilar** (small weight — Uzbek teacher-of-teachers bloggers). Output file:
`~/Documents/Kontent-zavod/0-fundament/instagram-akkauntlar.md` (table per basket: handle | followers | why) —
extend it, don't start a new one. Next step for Mohir: an empty IG account following the whole list.
1. Ask Kumar first (`kumar-solo/3-library/ask.py "<вопрос по-русски>" --full`) and open the reply with his
   take + post links, then the lists.
2. Candidates: `web_search "<name> instagram"` for every Telegram source in sources.txt and for people on
   `shaxs.uz/en/category/education-blogger`; global teacher format leaders with ER from
   `hafi.pro/top/most-followed-instagram/teachers` (table rows `| #N | @handle ... | followers | growth | ER |`).
   Uzbek edu reels leaders (IELTS/English teacher-bloggers) count as format leaders — same language/culture.
3. Verify each handle in `browser_exec`: open `https://www.instagram.com/<h>/` logged out and parse
   `meta[name=description]` = `"<N> Followers, <N> Following, <N> Posts - <Name> on Instagram: "<bio>"`;
   title "Profile isn't available" = wrong handle. Try 2–3 spellings (`name_surname`, `namesurname`, `name1`).
   Check the bio matches the person (same-name accounts are common) and mark unconfirmed ones.
4. Visit ≤25 profiles per `browser_exec` call and append results to a JSON file after each batch — long
   loops drop the CDP connection ("no close frame") and lose the rest; re-run from where it stopped.
5. Telegram `t.me/s/<ch>` pages rarely contain instagram.com links and logged-out IG profiles show no
   "related accounts" — don't rely on either for discovery.
6. Report honestly: ER only where a ranking provides it; list Telegram sources with no/empty IG account.

## Metrics (what collect.py computes)
- `outlier` = views / median views of that source in the collected window (≥4 posts needed). Hit ≥ 1.5.
- `reach` = views / subscribers. `er` = reactions(likes) / views, %.
- Telegram: `t.me/s/<channel>` — views, reactions, subscribers, format from HTML; forwarded posts excluded
  from scoring; private channels / no web preview → error "not a public channel".
- YouTube: channel RSS `feeds/videos.xml?channel_id=` — last 15 uploads, views, likes, date; subscribers
  from the channel page header (`"content":"495K subscribers"`; the first "X subscribers" on the page is
  NOT the channel's). Hits only inside `--days-yt`, but all 15 form the median.
- Sites: RSS/Atom, no public metrics → every new article (optionally filtered by keywords, 5th column) is a
  candidate; label them but don't count them in metric tables.

## Pitfalls
- `@oqituvchi` and similar big "teacher" channels are mostly product ads with reactions off (ER 0) — label
  `reklama`; if a source is >70% ads two weeks in a row, suggest disabling it.
- Telegram views keep growing for days: posts <2 days old are under-rated; that's acceptable for a weekly run.
- Channels go private/inactive: when a source returns 0 posts, check the last post date
  (`curl -s https://t.me/s/<ch> | grep -o '<time datetime="[^"]*"' | tail -1`) and comment it out with a reason.
- Apostrophe variants (o‘ ʻ ' ’) are normalised for site keyword filters — keep keywords in plain `'`.
- Kumar's next steps (not this skill): 2 · Анализ = why it flew (visual/montage via Gemini), 3 · Идеи = 10 ideas
  per rubric. Ask Kumar via `~/Documents/AI-mutaxassislar/kumar-solo/CLAUDE.md` when designing them.
