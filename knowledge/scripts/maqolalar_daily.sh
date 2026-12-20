#!/bin/bash
# Daily pedagogy-articles collector for the 20:30 Telegram digest.
# Fetches new articles from 10 sites, adds them to the library, prints a compact list for the agent.
cd "$HOME/Documents/AI-mutaxassislar/maqolalar" || exit 1
PY="$HOME/Documents/AI-mutaxassislar/.venv/bin/python"
"$PY" -W ignore collect.py --daily > _work/daily.log 2>&1
python3 3-library/build.py >> _work/daily.log 2>&1
"$PY" -W ignore - <<'EOF'
import json, pathlib
new = json.loads(pathlib.Path("_work/new_today.json").read_text())
if not new:
    print("NO_NEW_ARTICLES"); raise SystemExit
print(f"NEW_ARTICLES: {len(new)}")
for a in new[:25]:
    body = pathlib.Path(a["file"]).read_text().split("\n\n", 1)[1]
    excerpt = " ".join(body.split()[:220])
    print(f"\n### {a['site_name']} | {a['date']} | {a['title']}\nURL: {a['url']}\nTEXT: {excerpt}")
if len(new) > 25: print(f"\n(+{len(new)-25} more, titles only:)\n" + "\n".join(f"- {a['site_name']}: {a['title']} {a['url']}" for a in new[25:]))
EOF
