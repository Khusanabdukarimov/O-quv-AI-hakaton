#!/usr/bin/env bash
# Maslahatchi evals (SOT365 evals/cases.json dan ko'chirilgan): cases.json ni haqiqiy Gemini API orqali /ai/chat da ishlatadi.
# GEMINI_API_KEY bo'lmasa o'tkazib yuboriladi. Ixtiyoriy: GEMINI_MODEL, GEMINI_HARD_MODEL, CASE=<id>.
set -euo pipefail
cd "$(dirname "$0")/../.."
if [ -z "${GEMINI_API_KEY:-}" ]; then
  echo "SKIP: GEMINI_API_KEY o'rnatilmagan — jonli evals ishlamaydi (deterministik testlar: go test ./internal/api -run Maslahatchi)"
  exit 0
fi
GO="${GO:-$(command -v go || echo /opt/homebrew/bin/go)}"
MASLAHATCHI_EVAL=1 "$GO" test ./internal/api -run 'TestMaslahatchiLiveEvals' -count=1 -v -timeout 15m
