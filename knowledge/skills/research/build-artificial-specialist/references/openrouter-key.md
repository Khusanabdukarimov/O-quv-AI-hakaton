# Getting an OpenRouter key from the user safely

Mohir prefers a plain **`.txt`** file (opens in TextEdit on double-click; `.env` does not).

1. Create `~/Desktop/openrouter.txt`, `chmod 600`, with comment lines: get the key at
   https://openrouter.ai/keys → paste after `OPENROUTER_API_KEY=` → Cmd+S → never send it in chat.
2. When the user says it's filled: read it with a regex `sk-or-[A-Za-z0-9_-]+` (users paste the key on its
   own line, not after `=`), print only counts/lengths, never the value.
3. Validate: `GET https://openrouter.ai/api/v1/key` with `Authorization: Bearer <key>` → print limit/usage only.
   Then one real embedding call (`POST /api/v1/embeddings`, model `google/gemini-embedding-2`) → print dim (3072).
4. Write `OPENROUTER_API_KEY=<key>` into `~/.hermes/.env` (drop any old line first) — `config.py` loads it.
5. Tell the user the Desktop copy is no longer needed; delete it when they agree.
