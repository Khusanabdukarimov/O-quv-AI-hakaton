"""Shared: OpenRouter key, embeddings, tokenizer."""
import json, os, pathlib, re, time, urllib.request
LIB = pathlib.Path(__file__).resolve().parent
MODEL = os.environ.get("OPENROUTER_EMBED_MODEL", "google/gemini-embedding-2")


def load_key():
    for p in (LIB / ".env", pathlib.Path.home() / ".hermes" / ".env"):
        if p.exists():
            for l in p.read_text().splitlines():
                k, _, v = l.strip().partition("=")
                if k in ("OPENROUTER_API_KEY", "STT_OPENROUTER_API_KEY") and v.strip():
                    os.environ.setdefault(k, v.strip().strip('"\''))
    return os.environ.get("OPENROUTER_API_KEY") or os.environ.get("STT_OPENROUTER_API_KEY")


def embed(texts, key):
    out = []
    for i in range(0, len(texts), 32):
        body = json.dumps({"model": MODEL, "input": texts[i:i + 32]}).encode()
        for attempt in range(4):
            try:
                req = urllib.request.Request("https://openrouter.ai/api/v1/embeddings", data=body, headers={
                    "Authorization": "Bearer " + key, "Content-Type": "application/json",
                    "X-Title": "build-artificial-specialist"})
                d = json.load(urllib.request.urlopen(req, timeout=90))
                out += [x["embedding"] for x in sorted(d["data"], key=lambda x: x["index"])]
                break
            except Exception as e:
                if attempt == 3: raise
                time.sleep(2 ** attempt)
    return out


def tokenize(t):  # shared with ask.py
    return re.findall(r"\w+", t.lower())


