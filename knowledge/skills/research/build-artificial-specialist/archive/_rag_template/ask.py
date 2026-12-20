"""OpenRouter-backed Q&A CLI (default: Gemini via OpenRouter).

Usage:
    python ask.py "sizning savolingiz"
    python ask.py "sizning savolingiz" --k 5
"""

import argparse
import os
import sys
from pathlib import Path

_PARENT = Path(__file__).resolve().parent.parent
if str(_PARENT) not in sys.path:
    sys.path.insert(0, str(_PARENT))

from _rag import config, retrieve

NO_KEY_MESSAGE = """OPENROUTER_API_KEY o'rnatilmagan. Ikki variant:
  1) export OPENROUTER_API_KEY=... qilib qayta urinib ko'ring
     (kalitni oling: https://openrouter.ai/keys).
  2) Yoki `python retrieve.py "savolingiz"` orqali xom kontekstni oling
     va Claude Code o'zi javob yozsin."""

SYSTEM_PROMPT = """Siz o'zbek tilida javob beradigan yordamchi. Faqat berilgan
KONTEXT ichidagi ma'lumot asosida javob bering. Agar javob kontekstda yo'q
bo'lsa, "Bu haqda kontekstda ma'lumot yo'q" deb ayting — hech narsa to'qimang.
Har bir da'voni manba bilan ko'rsating: [Day X · fayl · vaqt]."""

USER_TEMPLATE = """KONTEXT:
---
{context}
---

SAVOL: {query}

JAVOB (o'zbekcha, iqtiboslar bilan):"""


def build_user_message(query: str, hits: list[dict]) -> str:
    blocks = [f"{retrieve.citation(hit)}\n{hit['text']}" for hit in hits]
    context = "\n\n".join(blocks)
    return USER_TEMPLATE.format(context=context, query=query)


def main():
    parser = argparse.ArgumentParser(description="OpenRouter-backed Q&A over the local RAG store.")
    parser.add_argument("query", help="Savolingiz")
    parser.add_argument("--k", type=int, default=config.TOP_K, help="Nechta chunk ishlatish")
    args = parser.parse_args()

    api_key = os.environ.get("OPENROUTER_API_KEY")
    if not api_key:
        print(NO_KEY_MESSAGE)
        sys.exit(0)

    try:
        from openai import OpenAI
    except ImportError:
        print("openai kutubxonasi topilmadi. `pip install openai` qiling.")
        sys.exit(1)

    hits = retrieve.search(args.query, args.k)
    user_msg = build_user_message(args.query, hits)

    client = OpenAI(
        api_key=api_key,
        base_url=config.OPENROUTER_BASE_URL,
        default_headers={
            "HTTP-Referer": "https://github.com/anthropics/claude-code",
            "X-Title": config.OPENROUTER_APP_NAME,
        },
    )
    resp = client.chat.completions.create(
        model=config.OPENROUTER_CHAT_MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_msg},
        ],
        temperature=0.2,
    )
    print(resp.choices[0].message.content)

    print("\n\nManbalar:")
    for hit in hits:
        print(retrieve.citation(hit))


if __name__ == "__main__":
    main()
