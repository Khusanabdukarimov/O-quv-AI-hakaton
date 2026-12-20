# Durable & Background Systems

Four systems run alongside the main conversation loop. Quick reference
here; full developer notes live in `AGENTS.md`, user-facing docs under
`website/docs/user-guide/features/`.

### Delegation (`delegate_task`)

Spawn a subagent with an isolated context + terminal session.

- **Single:** `delegate_task(goal, context)`.
- **Batch:** `delegate_task(tasks=[{goal, ...}, ...])` runs children in
  parallel, capped by `delegation.max_concurrent_children` (default 3).
- **Background:** `delegate_task(background=true)` returns a handle
  immediately and keeps the parent loop going; the child's result
  re-enters the conversation as a new turn when it finishes.
- **Roles:** `leaf` (default; cannot re-delegate) vs `orchestrator`
  (can spawn its own workers, bounded by `delegation.max_spawn_depth`).
- **Not durable.** A backgrounded child is still process-local — if the
  parent process exits, the child is lost. For work that must outlive
  the process, use `cronjob` or
  `terminal(background=True, notify_on_complete=True)`.

Config: `delegation.*` in `config.yaml`.

### Cron (scheduled jobs)

Durable scheduler — `cron/jobs.py` + `cron/scheduler.py`. Drive it via
the `cronjob` tool, the `hermes cron` CLI (`list`, `add`, `edit`,
`pause`, `resume`, `run`, `remove`), or the `/cron` slash command.

- **Schedules:** duration (`"30m"`, `"2h"`), "every" phrase
  (`"every monday 9am"`), 5-field cron (`"0 9 * * *"`), or ISO timestamp.
- **Per-job knobs:** `skills`, `model`/`provider` override, `script`
  (pre-run data collection; `no_agent=True` makes the script the whole
  job), `context_from` (chain job A's output into job B), `workdir`
  (run in a specific dir with its `AGENTS.md` / `CLAUDE.md` loaded),
  multi-platform delivery.
- **Invariants:** 3-minute hard interrupt per run, `.tick.lock` file
  prevents duplicate ticks across processes, cron sessions pass
  `skip_memory=True` by default, and cron deliveries are framed with a
  header/footer instead of being mirrored into the target gateway
  session (keeps role alternation intact).

**No-agent script jobs (cheap daily reminders):** `<profile> cron create "0 7 * * *" --name ... --script x.py --no-agent --deliver telegram:<chat_id> --timezone Asia/Tashkent`. Scripts live in `$HERMES_HOME/scripts/` of that profile.
- Stdout is delivered verbatim. A `MEDIA:/abs/path.png` line in stdout is sent as a native photo/file and stripped from the text, so a script can send generated images. Empty stdout means the run is silent, which is the right way to skip days with nothing to report.
- Do not make job variants by symlinking one script under another name and branching on `Path(__file__).name`. The scheduler resolves the symlink, so the variant runs as the original and silently does the wrong thing. Use a 3-line wrapper file that appends a flag (`--ertangi`) to `sys.argv` and runs the main script with `runpy.run_path`.
- The job runs under the bare bundled python (no Pillow, etc.). For PIL rendering, fall back at the top of the script: on ImportError, `os.execv` into `~/.hermes/environments/documents/*/venv/bin/python` (or the path from `hermes pm environment documents --extra documents --extra documents-pdf`), and guard with an env flag to avoid loops. If no interpreter is found, fall back to text output.
- Verify the real run, not just the script. Use `<profile> cron run <id>`, wait about 70 s (it fires on the next tick), then grep `profiles/<p>/logs/agent.log` for the job id. "delivered to telegram:..." means it was sent. "empty stdout — silent run" means nothing went out. Do not claim a reminder arrived from `cron runs` showing `completed`, because a silent run is also `completed`.
- Test date-dependent scripts with a `--sana YYYY-MM-DD` override and under `env -i HOME=$HOME PATH=/usr/bin:/bin` to mimic the scrubbed cron environment.
- **One-off sends** ("send it at 16:15 as a test"): `cron create "15 16 23 11 *" ... --repeat 1`. A one-shot whose minute has already passed (or that you `edit` to a past minute) is rescheduled a YEAR later, not run now. When the requested time is under a minute away or past, run the job with `cron run <id>` and `cron remove` it after delivery.
- **Skip one scheduled run without pausing the job:** have the script check a marker file (`workspace/skip_<job>_<YYYY-MM-DD>`) and exit silently; a `--majburiy` flag (added by a test wrapper) ignores the marker.
- **A long task that must land at a fixed time:** start the work in the background first, then schedule a no-agent "deliver" script at the deadline that sends whatever is finished (MEDIA lines), lists what is still running, and records what it sent in a JSON state file so a second run sends only the rest.
- **Posting from a script to a Telegram group the user owns:** check access first with `getChat?chat_id=@<public_username>` (gives id/type) and `getChatMember?chat_id=@<group>&user_id=<bot id>` (needs `administrator`/`member`), then `sendMessage` with `chat_id=@<username>`; the bot token is in the profile `.env`. Keep the group list in a JSON file and write the per-group sender as a workspace tool the bot can call; a cron script that posts to groups should print a report (or a question for the owner when data is missing) as its stdout, which is what reaches the owner.
- **SOUL.md / rule changes do not reach an open gateway chat.** The system prompt is built once per session, so after editing a profile's SOUL.md tell the user to send `/new` before testing the new behaviour in Telegram.

User docs: https://hermes-agent.nousresearch.com/docs/user-guide/features/cron

### Curator (skill lifecycle)

Background maintenance for agent-created skills. Tracks usage, marks
idle skills stale, archives stale ones, keeps a pre-run tar.gz backup
so nothing is lost.

- **CLI:** `hermes curator <verb>` — `status`, `usage`, `run`, `pause`,
  `resume`, `pin`, `unpin`, `archive`, `restore`, `list-archived`, `prune`,
  `backup`, `rollback`.
- **Slash:** `/curator <subcommand>` mirrors the CLI.
- **Scope:** only touches skills with `created_by: "agent"` provenance.
  Bundled + hub-installed skills are off-limits. **Never deletes** —
  max destructive action is archive. Pinned skills are exempt from
  every auto-transition and every LLM review pass.
- **Cost:** the deterministic inactivity/prune sweep runs for free. The
  aux-model "consolidate overlapping skills into umbrellas" pass is
  **off by default** — opt in with `curator.consolidate: true` or
  `hermes curator run --consolidate`. Routine background curation costs
  zero tokens.
- **Telemetry:** sidecar at `~/.hermes/skills/.usage.json` holds
  per-skill `use_count`, `view_count`, `patch_count`,
  `last_activity_at`, `state`, `pinned`.

Config: `curator.*` (`enabled`, `interval_hours`, `min_idle_hours`,
`stale_after_days`, `archive_after_days`, `backup.*`).
User docs: https://hermes-agent.nousresearch.com/docs/user-guide/features/curator

### Kanban (multi-agent work queue)

Durable SQLite board for multi-profile / multi-worker collaboration.
Users drive it via `hermes kanban <verb>`; dispatcher-spawned workers
see a focused `kanban_*` toolset gated by `HERMES_KANBAN_TASK`, and
orchestrator profiles can opt into the broader `kanban` toolset. Normal
sessions still have zero `kanban_*` schema footprint unless configured.

- **CLI verbs (common):** `init`, `create`, `list` (alias `ls`),
  `show`, `assign`, `link`, `unlink`, `comment`, `complete`, `block`,
  `unblock`, `archive`, `tail`. Less common: `watch`, `stats`, `runs`,
  `log`, `dispatch`, `daemon`, `gc`.
- **Worker/orchestrator toolset:** `kanban_show`, `kanban_complete`,
  `kanban_block`, `kanban_heartbeat`, `kanban_comment`, `kanban_create`,
  `kanban_link`; profiles that explicitly enable the `kanban` toolset
  outside a dispatcher-spawned task also get `kanban_list` and
  `kanban_unblock` for board routing.
- **Dispatcher** runs inside the gateway by default
  (`kanban.dispatch_in_gateway: true`) — reclaims stale claims,
  promotes ready tasks, atomically claims, spawns assigned profiles.
  Auto-blocks a task after `failure_limit` consecutive spawn failures
  (default 2; configurable via `kanban.failure_limit` or per-task
  `max_retries`).
- **Isolation:** board is the hard boundary (workers get
  `HERMES_KANBAN_BOARD` pinned in env); tenant is a soft namespace
  within a board for workspace-path + memory-key isolation.

Project-linked tasks (worktree + branch by default under a Project's primary folder, when it has one):
`references/projects-and-folders.md`.
User docs: https://hermes-agent.nousresearch.com/docs/user-guide/features/kanban
