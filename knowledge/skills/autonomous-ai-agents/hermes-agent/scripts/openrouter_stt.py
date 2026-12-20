#!/usr/bin/env python3
"""Hermes STT command provider: audio -> text via OpenRouter (Gemini audio models).

Usage: openrouter_stt.py INPUT OUTPUT [MODEL] [LANGUAGE]
Key: STT_OPENROUTER_API_KEY (or OPENROUTER_API_KEY) from env, $HERMES_HOME/.env or ~/.hermes/.env.
Config: see references/configuration.md ("command provider").
"""
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

DEFAULT_MODEL = "google/gemini-3.7-flash"
FALLBACK_MODEL = "google/gemini-3.5-flash"
SUPPORTED = {"wav", "mp3", "ogg", "flac", "aac", "aiff", "m4a"}


def _key() -> str:
    for name in ("STT_OPENROUTER_API_KEY", "OPENROUTER_API_KEY"):
        if os.environ.get(name):
            return os.environ[name]
    home = Path(os.environ.get("HERMES_HOME", Path.home() / ".hermes"))
    for env in (home / ".env", Path.home() / ".hermes/.env"):
        if env.exists():
            for line in env.read_text().splitlines():
                if line.startswith("STT_OPENROUTER_API_KEY="):
                    return line.split("=", 1)[1].strip().strip('"\'')
    sys.exit("STT_OPENROUTER_API_KEY not set")


def _ffmpeg() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    for p in sorted((Path.home() / ".hermes/tools").glob("ffmpeg-*/ffmpeg"), reverse=True):
        return str(p)
    return ""


def _prepare(src: Path, tmp: str) -> tuple[bytes, str]:
    ext = src.suffix.lower().lstrip(".")
    if ext in {"wav", "mp3", "flac"}:
        return src.read_bytes(), ext
    ff = _ffmpeg()
    if not ff:
        if ext in SUPPORTED:
            return src.read_bytes(), ext
        sys.exit(f"cannot convert .{ext}: ffmpeg not found")
    out = Path(tmp) / "audio.mp3"
    subprocess.run([ff, "-y", "-loglevel", "error", "-i", str(src), "-ac", "1", "-ar", "16000",
                    "-b:a", "48k", str(out)], check=True)
    return out.read_bytes(), "mp3"


def main() -> None:
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    model = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] else DEFAULT_MODEL
    lang = sys.argv[4] if len(sys.argv) > 4 else ""
    with tempfile.TemporaryDirectory() as tmp:
        data, fmt = _prepare(src, tmp)
    hint = f" The main language is probably '{lang}'." if lang and lang != "auto" else ""
    instruction = (
        "Transcribe this audio verbatim. The speaker is usually Uzbek (write Uzbek in Latin script, "
        "e.g. o', g', sh, ch) and may mix in Russian or English words; keep each word in its own language."
        + hint + " Output ONLY the transcript text - no comments, no quotes, no translation. "
        "If there is no speech at all, output: [no speech]")
    body = {
        "model": model, "temperature": 0, "max_tokens": 8192,  # no "reasoning" field: it raised SAFETY 403s
        "messages": [{"role": "user", "content": [
            {"type": "text", "text": instruction},
            {"type": "input_audio", "input_audio": {"data": base64.b64encode(data).decode(), "format": fmt}},
        ]}],
    }
    key = _key()
    text, last_err = "", ""
    # Gemini sometimes returns an empty reply or a spurious SAFETY 403: retry, then fall back.
    for attempt_model in (model, model, FALLBACK_MODEL):
        body["model"] = attempt_model
        req = urllib.request.Request(
            "https://openrouter.ai/api/v1/chat/completions", data=json.dumps(body).encode(),
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json", "X-Title": "Hermes STT"})
        try:
            with urllib.request.urlopen(req, timeout=240) as r:
                resp = json.load(r)
        except urllib.error.HTTPError as e:
            last_err = f"OpenRouter HTTP {e.code}: {e.read()[:500].decode(errors='replace')}"
            if e.code in (401, 402):
                break
            time.sleep(1)
            continue
        if "error" in resp:
            last_err = f"OpenRouter error: {resp['error']}"
            continue
        text = (resp["choices"][0]["message"].get("content") or "").strip()
        if text:
            print(f"[stt] model={attempt_model}", file=sys.stderr)
            break
    if not text and last_err:
        sys.exit(last_err)
    if text == "[no speech]":
        text = ""
    dst.write_text(text, encoding="utf-8")
    print(text)


if __name__ == "__main__":
    main()
