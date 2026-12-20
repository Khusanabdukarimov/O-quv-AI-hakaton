# Configuration, Toolsets & Voice

Edit with `hermes config edit` or `hermes config set section.key value`.
Full reference: https://hermes-agent.nousresearch.com/docs/user-guide/configuration

### Config Sections (most-used keys)

| Section | Key options |
|---------|-------------|
| `model` | `default`, `provider`, `base_url`, `api_key`, `context_length`, `aliases` |
| `agent` | `max_turns` (90), `tool_use_enforcement`, `service_tier`, `verify_on_stop` |
| `terminal` | `backend` (local/docker/ssh/modal/daytona/vercel_sandbox, or a plugin backend like singularity), `cwd`, `timeout` (180) |
| `compression` | `enabled`, `threshold` (0.50), `target_ratio` (0.20) |
| `display` | `skin`, `interface` (cli/tui), `language`, `show_reasoning`, `show_cost`, `pet` |
| `approvals` | `mode` (smart/manual/off), `timeout`, `cron_mode` |
| `stt` | `enabled`, `provider` (local/groq/openai/mistral/elevenlabs/deepinfra) |
| `tts` | `provider` (edge/elevenlabs/openai/minimax/mistral/neutts/gemini/piper/kittentts/deepinfra/xai) |
| `memory` | `memory_enabled`, `user_profile_enabled`, `provider`, `write_approval` |
| `security` | `redact_secrets`, `website_blocklist` |
| `browser` | `headed` (false), `engine` (auto/lightpanda), `executable_path` ("" = auto-detect Chromium), `user_data_dir` ("" = fresh ephemeral profile per session), `chromium_args` ([]), `command_timeout` (Chromium launch timeout floor), `cloud_provider`, `cdp_url`, `use_real_profile` |
| `delegation` | `model`, `provider`, `max_concurrent_children`, `max_iterations` (50), `max_spawn_depth` |
| `checkpoints` | `enabled`, `max_snapshots` (50) |
| `curator` | `enabled`, `consolidate` (false, opt-in aux-model consolidation), `interval_hours`, `stale_after_days` |

`hermes config check` reports sections missing from an older config.

### Toolsets

Enable/disable via `hermes tools` (interactive) or `hermes tools enable/disable NAME`.
Full enumeration: `TOOLSETS` dict in `toolsets.py` (`_HERMES_CORE_TOOLS` is the default bundle most platforms inherit).

| Toolset | What it provides |
|---------|-----------------|
| `web` / `search` | Web search + extraction / search-only subset |
| `browser` | `browser_exec` (Python CDP helpers), `browser_cdp`, `browser_dialog`, `browser_vault` — local Chromium, a cloud provider, or `/browser connect`. Disable this toolset to turn browsing off |
| `terminal` | Shell commands and process management |
| `file` | File read/write/search/patch |
| `code_execution` | Sandboxed Python execution |
| `coding` | Code-editing helpers (LSP-backed) |
| `computer_use` | Desktop GUI control (cua-driver) |
| `vision` | Image analysis |
| `image_gen` | Image generation and image-to-image editing |
| `video` / `video_gen` | Video analysis / video generation |
| `x_search` | X (Twitter) search (X OAuth or API key) |
| `tts` | Text-to-speech |
| `skills` | Skill browsing and management |
| `memory` | Persistent cross-session memory |
| `session_search` | Search past conversations |
| `context_engine` | Pluggable context-engine hooks |
| `project` | Named multi-folder workspace tools |
| `delegation` | Subagent task delegation |
| `cronjob` | Scheduled task management |
| `clarify` | Ask user clarifying questions |
| `todo` | In-session task planning |
| `kanban` | Multi-agent work-queue tools (gated to workers) |
| `debugging` | Extra introspection tools (off by default) |
| `safe` | Minimal low-risk toolset for locked-down sessions |
| `discord`, `discord_admin`, `feishu_doc`, `feishu_drive` | Service integrations (gated on their credentials). `homeassistant` (`ha_*` tools), `spotify` (`spotify_*` tools) and `yuanbao` (`yb_*` tools) are not built in: they come from the `homeassistant` / `spotify` / `yuanbao` catalog plugins (`hermes plugins install <name>`) |

Camofox is no longer built in: `hermes plugins install camofox` adds it as the `camofox` toolset with its own browser tools. Existing Camofox setups are migrated automatically on `hermes update`.

Tool changes take effect on `/reset` (new session) — never mid-conversation, to preserve prompt caching.

## Voice

### STT (Voice → Text)

Voice messages from messaging platforms are auto-transcribed.

```yaml
stt:
  enabled: true
  provider: local   # local (faster-whisper, free) | groq | openai | mistral | elevenlabs | deepinfra
  local:
    model: base     # tiny, base, small, medium, large-v3, turbo
```

Auto-detect priority: local faster-whisper (`python -c "import pm; pm.sync_venv(['stt-whisper'], explicit=True)"`) → Groq (`GROQ_API_KEY`, free tier) → OpenAI (`VOICE_TOOLS_OPENAI_KEY`) → Mistral Voxtral (`MISTRAL_API_KEY`) → xAI → ElevenLabs → DeepInfra.

#### Any other STT backend (e.g. an OpenRouter/Gemini model): command provider

The built-in list has no OpenRouter. Declare a command provider: `stt.providers.<name>` with `type: command`, then point `stt.provider` at that name. Placeholders in `command`: `{input_path}`, `{output_path}`, `{output_dir}`, `{format}`, `{language}`, `{model}`. The transcript is read from `{output_path}`, or from stdout if that file is empty.

```bash
PY=$(ls ~/.hermes/tools/python-3.*/bin/python3 | head -1)
for h in hermes <profile>; do   # every profile whose bot should transcribe
  $h config set --force stt.providers.or_gemini.type command
  $h config set --force stt.providers.or_gemini.command "$PY $HOME/.hermes/scripts/openrouter_stt.py {input_path} {output_path} {model} {language}"
  $h config set --force stt.providers.or_gemini.model google/gemini-3.7-flash
  $h config set --force stt.providers.or_gemini.language uz
  $h config set --force stt.providers.or_gemini.timeout 240
  $h config set stt.provider or_gemini
done
```

- **Use `--force` for `stt.providers.*`.** The config validator does not know the nested key and refuses it ("did you mean providers…"). `config get` then warns "not recognized", but the STT code does read it.
- **Write the provider block BEFORE `stt.provider`.** Otherwise transcription points at a missing provider in between.
- **The ready-made script is `scripts/openrouter_stt.py` (in this skill).** Copy it to `~/.hermes/scripts/`. It takes the key from `STT_OPENROUTER_API_KEY` (env, the profile `.env`, or the default `.env`), so the key is not shared with model routing. It converts ogg/webm voice notes to 16 kHz mp3 via ffmpeg (including the bundled `~/.hermes/tools/ffmpeg-*`), sends them as `input_audio` with an Uzbek-aware verbatim prompt, and prints the model used to stderr.
- **Gemini via OpenRouter intermittently fails on audio.** It returns empty content, or a spurious `403 "Gemini blocked the request: SAFETY"` on harmless speech. The 403 is deterministic for a given clip + request shape: a long multi-rule prompt plus `reasoning` on the default (Vertex) route trips it, while the same clip passes with a short prompt, without `reasoning`, or routed to AI Studio (`"provider": {"order": ["google-ai-studio"], "allow_fallbacks": true}`). So retrying the identical request is useless — vary it. Handle it like this:
  - send no `reasoning` field (or drop it on retry) and keep the prompt short;
  - on 403/408/429/5xx/network errors walk a variant chain: default → AI Studio route → short prompt → short + no reasoning + AI Studio → sibling models (`gemini-3.8-flash`, `gemini-3.6-flash`); then repeat the whole chain after ~5 s and ~20 s backoff;
  - reproduce a reported failure on the real cached clip (`~/.hermes/cache/audio/*.ogg`, failures logged in `logs/gateway.log` as "Voice transcription failed") and bisect the request shape before guessing;
  - surface the HTTP body in the error (and a plain-language reason, e.g. 402 = credits exhausted), because a bare `HTTPError 403` hides the SAFETY reason and the agent tells the user only what the error says.
- **Alternative wiring: a local OpenAI-compatible proxy.** A small HTTP server on `127.0.0.1:<port>` that accepts the multipart `file` field and returns `{"text": ...}` can sit behind the built-in openai provider: `stt.provider openai`, `stt.openai.base_url http://127.0.0.1:<port>/v1`, `stt.openai.model <anything but whisper-1>`. A localhost base_url needs no API key (a placeholder is sent). Set the model name explicitly: with `whisper-1` (the default) Hermes requests `response_format=text` and would show the raw JSON as the transcript. Hash-keyed caching in the proxy makes repeated clips free.
- **Make it self-healing, not just correct.** Run the proxy under a launchd agent with `KeepAlive`+`RunAtLoad` (set `PATH` in `EnvironmentVariables` — launchd does not see the bundled ffmpeg/node), expose `GET /health`, and add a second launchd job (`StartInterval` 120) that: curls `/health` and `launchctl kickstart -k` (or `bootstrap` if unloaded) the proxy; checks the gateway pid and runs `hermes gateway ensure --json` only when it is down (ensure is a no-op on a live gateway, so it never interrupts sessions, unlike `restart`); and sends a Telegram notice via `https://api.telegram.org/bot$TOKEN/sendMessage` (token + chat id read from `.env`) after each recovery or failed recovery. Verify by killing/booting out the proxy and running the watchdog once.
- **Pick audio-capable model ids from the API:** `curl -s https://openrouter.ai/api/v1/models` and filter `architecture.input_modalities` containing `audio`. Check the key's budget with `GET /api/v1/key`.
- **Test it standalone, the way the gateway runs it:** `env -i HOME=$HOME PATH=/usr/bin:/bin $PY ~/.hermes/scripts/openrouter_stt.py in.ogg out.txt <model> uz`. The child env is secret-scrubbed, so this proves the key lookup works. For test audio, make speech with the `text_to_speech` tool and convert it to ogg/opus with ffmpeg. Importing `tools.transcription_tools` with the bare bundled python fails, because Hermes deps live in pm/uv envs, not that interpreter.
- **No gateway restart is needed.** `load_config()` is cached on the file signature, so a running gateway picks STT changes up on the next voice note. `hermes gateway restart` refuses while chat turns are live, and `--yes` kills the current session.

### Telegram bot quick connect (non-interactive)

1. Validate the token: `curl -s https://api.telegram.org/bot$TOKEN/getMe` (shows the bot username).
2. Append `TELEGRAM_BOT_TOKEN=` to `~/.hermes/.env` (back the file up first; never echo the value back).
3. Get the user's numeric id without @userinfobot: ask them to message the bot, then read `from.id` from `getUpdates` (only works while no gateway is polling that token yet).
4. Append `TELEGRAM_ALLOWED_USERS=<id>` to `.env`, then restart the gateway. `hermes gateway restart` refuses while chat turns are live and `--yes` kills the current desktop session — ask the user before using it, and if they decline, tell them to run it themselves rather than retrying another way.
5. Verify in `logs/gateway.log`: `inbound message: platform=telegram ... chat=<id>` followed by `[Telegram] Sending response`.

**A second bot next to an already-connected one = a separate profile, no restart.** If the default profile already holds a `TELEGRAM_BOT_TOKEN`, do not overwrite it: ask whether to replace it or add the new bot as a separate profile. To add it: run `hermes profile create <name> --clone`, then append `TELEGRAM_BOT_TOKEN=` and `TELEGRAM_ALLOWED_USERS=` (copied from the default `.env`) plus `TELEGRAM_HOME_CHANNEL=<user id>` to `~/.hermes/profiles/<name>/.env`. The running multiplexed gateway connects the token within about 15 s (`profile list` shows the gateway as running). Verify with `profiles/<name>/logs/gateway.log`, which should show "Connected to Telegram (polling mode)". The bot's persona and job description go in `profiles/<name>/SOUL.md`. Each profile has its own config, so STT and other settings must be set per profile (`<name> config set ...`). The browser vault is per profile too: a profile bot that should log into a site whose login is saved in the default profile cannot see it and will ask the user for the password. Copy `~/.hermes/vault/vault.json.enc` and `vault.key` into `profiles/<name>/vault/` (chmod 600), check with `<name> vault list`, and remove stale duplicate handles there (`<name> vault rm <handle>`). Then name the handle in the skill the bot uses so it fills instead of asking.

If the user pastes a token/API key in chat, store it, verify it with one cheap API call (e.g. Apify `GET https://api.apify.com/v2/users/me` with `Authorization: Bearer`), then tell them once to rotate it (BotFather `/revoke`, openrouter.ai/keys, console.apify.com/settings/integrations) and where to put the new one themselves.

**"Give me a secure link to paste my key" = the dashboard Keys page.** Start it in the background (`terminal("hermes dashboard --no-open", background=true, notify=["http://"])`) and give `http://127.0.0.1:9119/env` (local only, writes `~/.hermes/.env` immediately, live sessions pick keys up without restart). To rotate an existing key the user clicks **Replace** on that key's card (⌘F the name; custom keys are listed under CUSTOM KEYS) — "Add a custom key" would create a duplicate name. For a service with a verified catalog plugin (e.g. `apify`), offer it via `manage_catalog` install; if the user skips it, the raw `.env` key still works and don't re-offer.

### TTS (Text → Voice)

| Provider | Env var | Free? |
|----------|---------|-------|
| Edge TTS (default) | None | Yes |
| ElevenLabs | `ELEVENLABS_API_KEY` | Free tier |
| OpenAI | `VOICE_TOOLS_OPENAI_KEY` | Paid |
| MiniMax | `MINIMAX_API_KEY` | Paid |
| Mistral | `MISTRAL_API_KEY` | Paid |
| Gemini | `GOOGLE_API_KEY` | Free tier |
| NeuTTS / Piper / KittenTTS (local) | None | Free |

Voice commands: `/voice on` (voice-to-voice), `/voice tts` (always voice), `/voice off`.
