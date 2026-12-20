#!/usr/bin/env python3
"""
plan.json dagi har bir gap uchun bepul Microsoft Edge TTS (o'zbekcha) bilan audio yaratadi
va "audio" yo'llarini plan.json ga yozib qo'yadi.

    pip install edge-tts
    python make_tts_edge.py plan.json                 # erkak: uz-UZ-SardorNeural
    python make_tts_edge.py plan.json --voice uz-UZ-MadinaNeural --rate +5%

Agar gapda "say" maydoni bo'lsa, ovoz shu matndan yaratiladi (masalan yillar so'z bilan).
ElevenLabs kabi boshqa TTS ishlatilsa, shu skript o'rniga o'sha vositada vo/SS_GG.mp3 fayllarini yarating.
"""
import argparse
import sys
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import asyncio
import json
from pathlib import Path

import edge_tts


async def main(plan_path, voice, rate):
    p = Path(plan_path)
    plan = json.load(open(p, encoding="utf-8"))
    (p.parent / "vo").mkdir(exist_ok=True)
    for si, sc in enumerate(plan["scenes"], 1):
        new = []
        for li, ln in enumerate(sc.get("lines", []), 1):
            if isinstance(ln, str):
                ln = {"text": ln}
            rel = f"vo/{si:02d}_{li:02d}.mp3"
            await edge_tts.Communicate(ln.get("say", ln["text"]), voice, rate=rate).save(str(p.parent / rel))
            ln["audio"] = rel
            new.append(ln)
            print("ok", rel, ln["text"][:60])
        sc["lines"] = new
    json.dump(plan, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("plan.json yangilandi.")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("plan")
    ap.add_argument("--voice", default="uz-UZ-SardorNeural")
    ap.add_argument("--rate", default="+0%")
    a = ap.parse_args()
    asyncio.run(main(a.plan, a.voice, a.rate))
