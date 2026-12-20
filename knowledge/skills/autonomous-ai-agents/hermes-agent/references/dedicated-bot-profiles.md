# Dedicated messaging bot as its own profile (Telegram recipe)

Use when the user hands over a new bot token ("shu botni ula", "connect this bot") and wants a role-specific assistant (lesson-prep bot, ops bot, …).

## Procedure
1. **Validate the token and check for conflicts first.**
   - `curl -s https://api.telegram.org/bot<TOKEN>/getMe` confirms the token and gives the @username.
   - Compare it with `TELEGRAM_BOT_TOKEN` in `$HERMES_HOME/.env` (print SAME/DIFFERENT, never the value).
   - If a different bot is already live, ask: separate profile (both keep running) or replace. Do not overwrite silently; that kills the existing bot.
2. **Create the profile:** `hermes profile create <name> --clone`. The clone copies config, skills, memories and SOUL. A running multiplexed gateway picks the profile up automatically as soon as it has a token, so no restart is needed. The profile also gets a CLI alias (`<name> chat -q`, `<name> cron …`).
3. **Add the secrets to the profile's `.env`.** Append to `~/.hermes/profiles/<name>/.env`:
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_ALLOWED_USERS`, copied from the default profile, otherwise strangers can use the bot;
   - `TELEGRAM_HOME_CHANNEL`, the user's id (the DM chat id equals the user id).
4. **Verify the connection.** Wait about 15–30 s, then check `~/.hermes/profiles/<name>/logs/gateway.log` for "Connected to Telegram (polling mode)" and `set_my_commands OK`.
5. **Write SOUL.md as a job description.** Cover: who it serves, goal, what it DOES (numbered, with file paths and skills to load), the human-approval loop, what it does NOT do, edge cases, and the three parts (intelligence / body / instruction). See the template below.
   - The cloned SOUL.md was never read in this session, so `write_file` refuses to overwrite it. `read_file` it first.
6. **Keep durable data in the profile workspace.** Put data the bot needs (timetables, lists) in `~/.hermes/profiles/<name>/workspace/`, never in scratch, because scratch is pruned after 24h.
7. **Use cron for recurring pushes.** Write the script in `~/.hermes/profiles/<name>/scripts/`, then:
   `<name> cron create "0 8 * * 1-5" --name "..." --script x.py --no-agent --deliver telegram:<chat_id> --timezone <TZ>`
   - With `--no-agent` there is no LLM cost and the output is deterministic. Empty stdout means nothing is sent, which makes weekends/holidays silent for free.
   - One script can serve variants (today / tomorrow): give each cron job a tiny wrapper script that appends a flag (`--ertangi`) and `runpy`s the main script. Do not use a symlink and branch on `Path(__file__).name`: the cron runner resolves the path, so the variant flag is lost and the job silently runs the wrong mode or prints nothing.
   - Files and images: print the caption text, then one `MEDIA:/abs/path` line per file. The scheduler extracts those lines from no-agent output too and sends each file as an attachment (pdf, docx, png). Use this to push files that a `<name> chat -q` CLI run produced, because CLI runs cannot deliver MEDIA to Telegram.
   - One-off pushes and tests: `<name> cron create "<min> <hour> <day> <month> *" ... --repeat 1`. Change a recurring time with `<name> cron edit <id> --schedule "0 20 * * *"`.
   - To cancel a single day's run, have the script exit silently when a marker file such as `workspace/skip_<mode>_<YYYY-MM-DD>` exists, and give one-off test wrappers a `--majburiy` flag that ignores it. Do not pause and resume the job for this.
   - A proposal/approval push (evening "tomorrow's topics") must show items the user already approved for that date as approved, not compute the next item past them. Exclude log entries dated on or after the target date when simulating proposals, then fill those slots from the approved entries.
   - Test the date logic with a `--sana YYYY-MM-DD` override (or by monkeypatching `datetime.now`) on specific weekdays before scheduling.
   - Prove delivery with `<name> cron run <id>` and look for `delivered to telegram:<id>` in `profiles/<name>/logs/agent.log` (`empty stdout — silent run` means nothing was sent). Pick a job whose script prints output today.
   - Long generation jobs (several material bundles): run one `<name> chat -q` per bundle in parallel in the background. Tell each run that the approvals are already recorded and that it must not touch the progress file, so the runs do not race on it. Then spot-check pages and push all files with one MEDIA cron.
8. **Prove the instruction works.** Run `<name> chat -q "<realistic request>"` and an edge-case request (e.g. "send this to the students' group", "change the schedule").
   - Check it marks drafts, asks for approval, refuses out-of-scope sends, and did not write files without approval (diff the target folder).
   - Report these runs as evidence. The agent cannot take Telegram screenshots, so tell the user exactly which 2–3 messages to send and screenshot.

## SOUL.md job-description skeleton
```
# LAVOZIM YO'RIQNOMASI / JOB DESCRIPTION: <bot>
1. Kim uchun / Who I serve
2. Maqsad / Goal (assistant, not replacement; final decision = human)
3. Nima QILAMAN / What I do: numbered; each item tagged sensor / sintezator(synthesizer) / qiluvchi(doer), with paths + skills
4. Ish tartibi / Approval loop: request -> "📝 QORALAMA" draft -> "Tasdiqlaysizmi ✅ / o'zgartiray ✏️" -> act only on explicit yes
5. Nima QILMAYMAN / What I don't do: no sends to third parties/groups, no grading/judging people, no personal data, no edits/deletes without OK, no invented facts (flag "⚠️ tekshiring")
6. Chegara holatlar / Edge cases: holiday/no data, stale data, one-off vs permanent change, unclear/voice message, file >20 MB, tool failure (say so, offer alternative), unknown sender
7. Uch qism / Three parts: intellekt (model), tana (gateway, files, cron, tools), instruksiya (this file + skills)
```
This structure also matches the "build your own AI agent" course rubric (Zamonaviy Pedagog-style) on the points it scores: real task, reason for choosing it, three parts, detailed does/doesn't/edge-case instruction, human keeps the decision, evidence. When the user needs a homework write-up, add a report covering exactly those points, with a placeholder for the screenshots only.

## BPMN process diagram for the write-up
Rubrics ask for the BPMN step the agent automates. Do not leave a placeholder for it: draw a BPMN of the process.

**What the diagram contains**
- **One pool, three lanes:** Human (teacher), AI agent, System (cron/Telegram/storage).
- **Events:** a timer start event (cron times) and a bold end event.
- **Gateways:** exclusive gateways (×) for each decision. Typical ones are "input clear?" (no → one clarifying question back to the human task) and "Approve?" (no → loop back to the draft task, yes → doer task).
- **Flows:** solid sequence flows within a lane; dashed message flows between human and agent/system lanes; a data store for saved files.
- **Annotations and legend:** text annotations for the rules and the three parts. Colour tasks by agent type (sensor blue, synthesizer purple, doer green, human amber) and add a legend.

Hand-write it as SVG and route the arrows orthogonally so loop-backs run above the task row.

**Render to PNG without image libraries.** Open the file in `browser_exec` and capture it:
```
new_tab('file:///…/x.svg')
wait_for_load()
cdp('Emulation.setDeviceMetricsOverride', width=W, height=H, deviceScaleFactor=2, mobile=False)
cdp('Page.captureScreenshot', format='png', clip={…})
```
Then base64-decode the result to a file. Look at the PNG before sending it.

**Finish:** embed it with a relative markdown image link in the report, keep the SVG next to it for edits, and add a short lane-by-lane explanation saying which steps are automated and which stay with the human. Say plainly that it is a new diagram, not the user's earlier one, and offer to align it if they send theirs.
