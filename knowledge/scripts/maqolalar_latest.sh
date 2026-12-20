#!/bin/bash
# One-off: newest already-loaded articles (last 10 days) for a first digest.
cd "$HOME/Documents/AI-mutaxassislar/maqolalar" || exit 1
python3 - <<'EOF'
import json, pathlib, datetime as dt
m = [json.loads(l) for l in open("articles.jsonl") if l.strip()]
cut = (dt.date.today() - dt.timedelta(days=21)).isoformat()
new = sorted([a for a in m if (a["date"] or "") >= cut], key=lambda a: a["date"], reverse=True)
if not new: print("NO_NEW_ARTICLES"); raise SystemExit
print(f"NEW_ARTICLES: {len(new)}")
from collections import Counter
per = Counter(); pick = []
for a in new:
    if per[a["site"]] < 5: pick.append(a); per[a["site"]] += 1
for a in pick:
    body = pathlib.Path(a["file"]).read_text().split("\n\n", 1)[1]
    print(f"\n### {a['site_name']} | {a['date']} | {a['title']}\nURL: {a['url']}\nTEXT: {' '.join(body.split()[:220])}")
EOF
