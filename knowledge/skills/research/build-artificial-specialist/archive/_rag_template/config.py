import os
from pathlib import Path

# Corpus root. Default: the folder that contains _rag/ (parent of this file's dir).
# Override with RAG_ROOT env var to point one _rag/ install at a different corpus.
BASE_DIR = Path(os.environ.get("RAG_ROOT", Path(__file__).resolve().parent.parent))
STORE_DIR = Path(__file__).resolve().parent / "store"

# Credentials load order (first wins): corpus-local _rag/.env, then the GLOBAL
# skill key at ~/.claude/skills/build-artificial-specialist/archive/.env. Set the key ONCE globally and
# every build-artificial-specialist corpus on this machine picks it up — no per-folder setup.
def _load_env(_p):
    if _p.exists():
        for _line in _p.read_text().splitlines():
            _line = _line.strip()
            if _line and not _line.startswith("#") and "=" in _line:
                _k, _, _v = _line.partition("=")
                os.environ.setdefault(_k.strip(), _v.strip().strip('"').strip("'"))
_load_env(Path(__file__).resolve().parent / ".env")
_load_env(Path.home() / ".claude" / "skills" / "build-artificial-specialist" / "archive" / ".env")
_load_env(Path.home() / ".hermes" / "skills" / "research" / "build-artificial-specialist" / "archive" / ".env")
_load_env(Path.home() / "Desktop" / "openrouter.txt")  # Mohir's key file on the Desktop
_load_env(Path.home() / ".hermes" / ".env")  # Hermes global keys (OPENROUTER_API_KEY)
# On Mohir's Mac the OpenRouter key is stored as STT_OPENROUTER_API_KEY — reuse it.
if not os.environ.get("OPENROUTER_API_KEY") and os.environ.get("STT_OPENROUTER_API_KEY"):
    os.environ["OPENROUTER_API_KEY"] = os.environ["STT_OPENROUTER_API_KEY"]

# Embedding backend: "openrouter" (default — needs OPENROUTER_API_KEY, uses Gemini),
# "gemini" (direct AI Studio), "local" (BGE-M3, offline), or "openai"
EMBED_BACKEND = "openrouter"

# OpenRouter (proxies models via OpenAI-compatible API).
# Model IDs are read from env vars first so you can swap models without touching code —
# just `export OPENROUTER_EMBED_MODEL="google/gemini-embedding-2"` etc.
OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
OPENROUTER_EMBED_MODEL = os.environ.get("OPENROUTER_EMBED_MODEL", "google/gemini-embedding-2")
OPENROUTER_CHAT_MODEL = os.environ.get("OPENROUTER_CHAT_MODEL", "google/gemini-2.5-flash")
OPENROUTER_APP_NAME = "build-artificial-specialist"

# Direct Gemini (via AI Studio key)
GEMINI_EMBED_MODEL = "gemini-embedding-001"
GEMINI_CHAT_MODEL = "gemini-2.5-flash"

# OpenAI
OPENAI_EMBED_MODEL = "text-embedding-3-small"
OPENAI_CHAT_MODEL = "gpt-4o-mini"

# Local
LOCAL_MODEL = "BAAI/bge-m3"

# Chunking (transcripts are `[mm:ss] Spiker N: text` lines)
TRANSCRIPT_WINDOW = 50   # lines per chunk
TRANSCRIPT_OVERLAP = 10  # lines shared with next chunk

# Plain text / markdown / pdf paragraph chunking
PARAGRAPH_CHUNK_CHARS = 800
PARAGRAPH_CHUNK_OVERLAP = 100

# Retrieval
TOP_K = 8

# Hybrid retrieval (dense + BM25 fusion). See retrieve.py.
HYBRID_ENABLED = True
BM25_WEIGHT = 0.5           # dense weight = 1 - BM25_WEIGHT (used when FUSION="weighted")
FUSION = "weighted"         # "weighted" (per BM25_WEIGHT) or "rrf" (reciprocal rank fusion)
RRF_K = 60                  # RRF constant when FUSION="rrf"

# Ignore these folder names when walking BASE_DIR
IGNORE_DIRS = {"_rag", ".git", "__pycache__", ".DS_Store", "node_modules", ".venv", "venv"}
