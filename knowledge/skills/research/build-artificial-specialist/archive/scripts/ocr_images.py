#!/usr/bin/env python3
"""ocr_images.py — walk a corpus folder, find images without <basename>.ocr.md
sidecars, and print one self-contained sub-agent prompt per image.

Usage:
    python3 ocr_images.py "<absolute corpus folder>"

The output is meant to be consumed by an orchestrator that spawns ONE
vision sub-agent per printed prompt. Every prompt embeds the OCR rubric
inline and names EXACTLY one input + one output path, so parallel
sub-agents can never share a file path (do-not-repeat gotcha).
"""

import argparse
import os
import subprocess
import sys
from pathlib import Path

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".tiff"}
HEIC_EXTS = {".heic", ".heif"}
SKIP_DIRS = {"_rag", ".git", "__pycache__", ".DS_Store", "node_modules", ".venv", "venv"}


def _rubric_text() -> str:
    """Load OCR_RUBRIC.md from the template dir so this stays in sync."""
    here = Path(__file__).resolve().parent
    rubric_path = here.parent / "_rag_template" / "OCR_RUBRIC.md"
    if rubric_path.exists():
        return rubric_path.read_text(encoding="utf-8")
    # fallback (should never happen if the skill is installed intact)
    return (
        "1. Matn o'zbek tilida deb faraz qil.\n"
        "2. Faqat rasmda haqiqatan yozilganini yoz.\n"
        "3. Noaniq so'zni kontekstga mos o'zbekcha so'z bilan almashtir.\n"
        "4. Boshqa til (masalan ruscha) yozilgan bo'lsa — o'zgartirmasdan qoldir.\n"
        "5. Ishonch <90% bo'lgan so'zdan keyin «?» qo'y."
    )


def _walk_images(corpus: Path):
    for root, dirs, files in os.walk(corpus):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
        for fname in sorted(files):
            p = Path(root) / fname
            ext = p.suffix.lower()
            if ext in IMAGE_EXTS or ext in HEIC_EXTS:
                yield p


def _sidecar_for(image: Path) -> Path:
    return image.with_suffix(image.suffix + ".ocr.md") if False else \
        image.parent / (image.stem + ".ocr.md")


def _prompt_for(image: Path, sidecar: Path, corpus: Path, rubric: str) -> str:
    rel_img = image.relative_to(corpus)
    rel_side = sidecar.relative_to(corpus)
    is_heic = image.suffix.lower() in HEIC_EXTS
    heic_note = ""
    if is_heic:
        jpg = image.with_suffix(".jpg")
        heic_note = (
            f"\nPRE-CONVERT (macOS): the source is HEIC. Run first:\n"
            f"    sips -s format jpeg \"{image}\" --out \"{jpg}\"\n"
            f"Then OCR the resulting JPG.\n"
        )
    return (
        f"OCR one Uzbek handwritten note.\n"
        f"\n"
        f"INPUT  (exactly one file): \"{image}\"\n"
        f"OUTPUT (exactly this path): \"{sidecar}\"\n"
        f"(relative to corpus: {rel_img}  →  {rel_side})\n"
        f"{heic_note}"
        f"\n"
        f"RUBRIC (verbatim — the user's hard requirement):\n"
        f"{rubric}\n"
        f"\n"
        f"Do NOT read or write any other file. If you cannot read the image, "
        f"write a sidecar containing only:  \"# <basename>\\n> <parent folder>\\n\\n[unreadable]\"\n"
        f"Report back with the «?» count from `grep -c '«?»' \"{sidecar}\"`."
    )


def main():
    ap = argparse.ArgumentParser(description="Print one OCR prompt per image lacking a sidecar.")
    ap.add_argument("corpus", help="absolute path to the corpus folder")
    args = ap.parse_args()

    corpus = Path(args.corpus).resolve()
    if not corpus.is_dir():
        print(f"error: '{corpus}' is not a directory", file=sys.stderr)
        sys.exit(2)

    rubric = _rubric_text()
    todo = []
    seen_outputs = set()  # invariant: never emit two prompts writing the same path
    for img in _walk_images(corpus):
        sidecar = _sidecar_for(img)
        if sidecar.exists():
            continue
        if str(sidecar) in seen_outputs:
            # Two images collapsed to the same sidecar (rare — e.g. foo.jpg + foo.png).
            # Disambiguate by embedding the original suffix.
            sidecar = img.parent / (img.name + ".ocr.md")
            if sidecar.exists() or str(sidecar) in seen_outputs:
                continue
        seen_outputs.add(str(sidecar))
        todo.append((img, sidecar))

    if not todo:
        print("all images already have sidecars — nothing to OCR.")
        return

    print(f"{len(todo)} image(s) need OCR. Spawn ONE vision sub-agent per prompt below.\n")
    for i, (img, sidecar) in enumerate(todo, 1):
        print(f"═══ PROMPT {i}/{len(todo)} ═══")
        print(_prompt_for(img, sidecar, corpus, rubric))
        print()


if __name__ == "__main__":
    main()
