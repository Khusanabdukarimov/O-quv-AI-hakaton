#!/usr/bin/env bash
# setup_corpus.sh — bootstrap a corpus folder for build-artificial-specialist (archive job).
#
# Usage: setup_corpus.sh "<absolute path to corpus folder>"
#
# - Creates <folder>/_rag/ if missing, copying the template files into it.
# - Creates <folder>/_rag/.venv and installs requirements.txt.
# - If _rag/ already exists, reuses it and installs any missing deps.
#
# Paths are always quoted — corpora under ~/secondbrain/ have double-space names.

set -euo pipefail

if [ $# -lt 1 ]; then
  echo "usage: setup_corpus.sh <corpus folder>" >&2
  exit 2
fi

CORPUS="$1"
if [ ! -d "$CORPUS" ]; then
  echo "error: '$CORPUS' is not a directory" >&2
  exit 2
fi

SKILL_DIR="$(cd "$(dirname "$0")/.." && pwd)"
TEMPLATE="$SKILL_DIR/_rag_template"
if [ ! -d "$TEMPLATE" ]; then
  echo "error: template dir not found at '$TEMPLATE'" >&2
  exit 2
fi

RAG="$CORPUS/_rag"
if [ -d "$RAG" ]; then
  echo "reusing existing _rag/ at: $RAG"
else
  echo "creating _rag/ at: $RAG"
  mkdir -p "$RAG"
  # copy every template file EXCEPT store/ (never exists) and __pycache__/
  find "$TEMPLATE" -maxdepth 1 -mindepth 1 \
    ! -name '__pycache__' ! -name 'store' -print0 \
    | xargs -0 -I{} cp -R "{}" "$RAG/"
fi

# Every _rag/ needs an __init__.py so `from _rag import ...` works. Ingest and
# retrieve both do `sys.path.insert(0, parent)` then import the package.
if [ ! -f "$RAG/__init__.py" ]; then
  : > "$RAG/__init__.py"
fi

cd "$RAG"

if [ ! -d ".venv" ]; then
  echo "creating venv…"
  python3 -m venv .venv
fi

# shellcheck disable=SC1091
source .venv/bin/activate
python -m pip install --quiet --upgrade pip
python -m pip install --quiet -r requirements.txt

echo
echo "✓ _rag/ ready at: $RAG"
echo "  next steps (from the corpus folder):"
echo "    source \"$RAG/.venv/bin/activate\""
echo "    python \"$RAG/ingest.py\""
echo "    python \"$RAG/retrieve.py\" \"savolingiz\" --k 5"
