# Installing a skill the user sends (zip / folder, often written for Claude Code)

Procedure, in order:

1. **Unpack to scratch, not into skills/:** `mkdir $TMPDIR/x && cd $TMPDIR/x && unzip -q <zip>`; list files.
2. **Read SKILL.md fully + skim scripts.** Security pass: `grep -rnE "curl|wget|rm -rf|sudo|api[_-]?key|token|http"`
   over *.py/*.sh — look for exfiltration, hidden network calls, destructive commands. Check that no
   bundled `.env` with someone else's key is shipped.
3. **Install:** `cp -R <dir> $HERMES_HOME/skills/<category>/<name>`; keep the untouched original as
   `references/SKILL.original.md` (or the package's own reference dir) before rewriting.
4. **Adapt to Hermes + this user** — third-party skills carry the author's environment:
   - Paths: `~/.claude/skills/...` → the Hermes skill dir; author's personal folders → a neutral default.
   - Author's personal rules ("reply in Russian", their name, their publishing steps) → replace with THIS
     user's preferences from the user profile (language, address style).
   - Claude Code tools → Hermes: Agent tool / `claude -p` → `delegate_task`; haiku/sonnet/opus per wave →
     children inherit the model; AskUserQuestion → `clarify`; `CLAUDE.md` talk files → also write `AGENTS.md`.
   - Referenced companion skills that weren't shipped → fold their role into the installed SKILL.md.
   - Hardcoded key lookups (e.g. `config.py` loading `~/.claude/.../.env`) → add `~/.hermes/.env`; if the
     user's key exists under a different var name, map it in code (grep `.env` var NAMES only, never print values).
   - Description: ≤60 chars, `Use when <trigger>.` form.
5. **Rewriting SKILL.md after `cp`:** `write_file` refuses an unread existing file — either read it fully
   first or delete it (original already saved in step 3) and write fresh.
6. **Verify for real:** `skill_view(name)` loads; run the skill's core pipeline on a 2-file throwaway
   fixture in scratch (e.g. setup → ingest → query) and check output; then delete the fixture.
7. **Report to the user** in their language: what it does (jobs + example trigger phrases), what was adapted,
   what was verified vs. not yet run.
