#!/bin/bash
# Zamonaviy Pedagog (Standart + Premium) uyga vazifa jadvalini yangilab, mavjud 6 ta xabarni tahrirlaydi
cd "$(dirname "$0")" || exit 1
PY=$(ls -d "$HOME"/.hermes/environments/documents/gen-*/venv/bin/python | head -1)
set -e
"$HOME/.hermes/tg-outreach-venv/bin/python" dump.py
"$PY" build.py
python3 edit_msgs.py
