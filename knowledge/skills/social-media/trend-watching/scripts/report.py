#!/usr/bin/env python3
"""Build the weekly trend report from hits.json + labels.json (labels written by the agent).

labels.json: {"<hit id>": {"rubrika": "...", "podrubrika": "...", "hook_turi": "...", "nega": "why it flew, 1 line",
                           "moslash": "how to adapt for us, 1 line (optional)"}}
Hits labelled rubrika=reklama are dropped. Unlabelled hits are listed at the end so nothing is lost silently.

Usage: python3 report.py <run dir>   (e.g. ~/Documents/Kontent-zavod/1-trendlar/2026-11-22)
Writes <run dir>/report.md and prints its path.
"""
import collections, json, pathlib, sys

run = pathlib.Path(sys.argv[1]).expanduser().resolve()
hits = json.loads((run / "hits.json").read_text())
raw = json.loads((run / "raw.json").read_text())
labels = json.loads((run / "labels.json").read_text()) if (run / "labels.json").exists() else {}


def fmt_n(n):
    if n is None: return "–"
    return f"{n/1e6:.1f}M" if n >= 1e6 else f"{n/1e3:.1f}K" if n >= 1e3 else str(n)


# baseline: share of each format in ALL collected posts vs. in hits (did this format over-perform?)
scored = [p for p in raw if p.get("outlier") is not None]
kept = [h for h in hits if labels.get(h["id"], {}).get("rubrika") != "reklama"]
unl = [h for h in kept if h["id"] not in labels]
lab = [h for h in kept if h["id"] in labels]
ads = len(hits) - len(kept)
metric_hits = [h for h in lab if h["platform"] != "site"]

L = [f"# Trendlar — {run.name}", "",
     f"Yig'ildi: {len(raw)} post · hit: {len(hits)} · reklama chiqarildi: {ads} · tahlilda: {len(lab)}"
     + (f" · belgilanmagan: {len(unl)}" if unl else ""), ""]


def table(key, title, items):
    c = collections.Counter(labels[h["id"]][key] for h in items)
    if not c: return
    L.extend([f"## {title}", "", "| qiymat | hitlar | o'rtacha outlier |", "|---|---|---|"])
    for k, n in c.most_common():
        outs = [h["outlier"] for h in items if labels[h["id"]][key] == k and h.get("outlier")]
        L.append(f"| {k} | {n} | {sum(outs)/len(outs):.2f} |" if outs else f"| {k} | {n} | – |")
    L.append("")


table("rubrika", "Qaysi rubrika uchdi", metric_hits)
table("hook_turi", "Qaysi hook turi uchdi", metric_hits)

fc_all = collections.Counter((p["platform"], p["format"]) for p in scored)
fc_hit = collections.Counter((h["platform"], h["format"]) for h in metric_hits)
L.extend(["## Format: hitlardagi ulushi vs. umumiy ulushi", "", "| platforma · format | hitlarda | hammasida |",
          "|---|---|---|"])
for (pl, f), n in fc_hit.most_common():
    L.append(f"| {pl} · {f} | {100*n/max(1,len(metric_hits)):.0f}% | {100*fc_all[(pl, f)]/max(1,len(scored)):.0f}% |")
L.append("")

for proj in sorted({h["project"] for h in lab}):
    L.extend([f"## Loyiha: {proj}", ""])
    for h in [x for x in lab if x["project"] == proj]:
        lb = labels[h["id"]]
        m = (f"{fmt_n(h['views'])} ko'rish · outlier {h['outlier']} · ER {h['er']}%"
             if h.get("outlier") is not None else "maqola")
        L.append(f"- **{lb['rubrika']} / {lb.get('podrubrika','')}** · {h['format']} · {h['source']} · {m}  ")
        L.append(f"  Hook ({lb.get('hook_turi','')}): «{h['hook'][:160]}» — [havola]({h['url']})  ")
        if lb.get("nega"): L.append(f"  Nega uchdi: {lb['nega']}  ")
        if lb.get("moslash"): L.append(f"  Bizga: {lb['moslash']}")
    L.append("")

if unl:
    L.extend(["## Belgilanmagan hitlar", ""] + [f"- {h['source']} · {h['hook'][:100]} — {h['url']}" for h in unl] + [""])

(run / "report.md").write_text("\n".join(L))
print(run / "report.md")
