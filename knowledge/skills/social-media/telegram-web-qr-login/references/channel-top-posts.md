# "Top N posts of my channel" (views / shares ranking)

Used for: "the 10 most shared / most viewed pedagogical posts of the last year from my channel". Read-only; nothing is changed in the channel.

## Steps
1. Pull the window with code: `iter_messages(ent, limit=None)` and stop when `m.date < since` (messages arrive newest first). Public channel: `c.get_entity("username")`; private: resolve the invite hash. Keep per post: id, date, `views`, `forwards`, reactions (`sum(r.count for r in m.reactions.results)` when `m.reactions`), replies, text, media type, `bool(m.fwd_from)`. Dump to JSON first.
2. Ranking: views alone favours old posts (counts accumulate) and shares are the stronger signal. Use `score = views + 25 * forwards`, print the top 30 by views AND by forwards AND by score, and say which ranking the final list follows. State the weighting in the answer so the user can ask for a different one.
3. Drop posts that are not the asked topic BEFORE ranking, with the reason listed in the answer: forwarded-in posts (`fwd_from`), course/lesson announcements and ads, personal/religious/sports posts when the user asked for pedagogy, posts shorter than ~80 chars unless the short text is the content (a quote post can be a legitimate hit; judge by the text).
4. Same text posted twice (re-posts): keep one, mention the other and its numbers.
5. Read the full opening of every borderline candidate before keeping it; the top-by-score list contains many off-topic hits (viral life-advice posts rank first) and the user wants only what he calls pedagogical. Tell him which off-topic hit was highest so he can overrule the filter, and offer the next 2 posts below the cut.
6. Answer: numbered list, one line each: title (first line), date, views, shares, reactions, link `https://t.me/<username>/<id>`; then excluded categories, the re-post note, and the caveat that counts accumulate with age.

## Pitfalls
- `m.views` / `m.forwards` can be None: use `or 0`.
- Reaction totals mix all emoji types; say so.
- Do not describe a post's topic from the first line alone when it is a hook (a joke, a quote): read the body before classifying it as pedagogical.
