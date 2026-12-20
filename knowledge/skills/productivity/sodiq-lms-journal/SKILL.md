---
name: sodiq-lms-journal
description: Use when filling attendance in Sodiq School LMS.
---

# Sodiq School LMS journal (app.sodiqschool.uz)

Teacher (Mohir) journal tasks: mark attendance, fill lesson topic (Mavzu) and homework, find unfilled lessons.

## Login (never type the password)
0. A login is usually already saved: call `browser_vault action=list` first and use the existing Sodiq School LMS handle with `action=fill`. Do not ask the user for the password or tell them to run `hermes vault add` when a handle exists. The vault is per profile: the lesson bot (profile `jigardars`) sees only its own `~/.hermes/profiles/jigardars/vault/`. If its list is empty but the default profile has the login, copy the default `vault/vault.json.enc` and `vault/vault.key` into the profile's `vault/` (chmod 600), then check with `jigardars vault list`. Secrets stay encrypted and never enter the chat. Keep one LMS handle per profile so the bot cannot pick a stale duplicate.
1. `browser_exec(local=true)`: open `https://app.sodiqschool.uz/sign-in`; fields `input[name=login]`, `input[name=password]`.
2. Only when nothing is saved: `fill_input('input[name="login"]', <login>)` yourself (username only), then `browser_vault action=save_login target=browser label=...` (user types the password in a masked prompt; it also fills it). Reload /sign-in and retype the login first, otherwise save_login says "open the login page first".
3. Submit with `document.querySelector('button[type=submit]').click()`. If the site says wrong login/password, the saved password was mistyped: call save_login again (overwrites). Do not retry blindly; repeated failures can lock the account.
4. A password pasted in chat is never used; tell the user to change it. The user's own browser window is not controllable (no browser window visible to computer_use, drive_preview bridge may be missing), so log in inside the automation browser instead of waiting for them to log in elsewhere.

## Bulk attendance
- Dashboard `/` lists unfilled lessons ("Toldirilmagan darslar") with a "Jurnalni ochish" link each (`/journal/<id>?date=YYYY-MM-DD&view=full`). Column "Yetishmaydi" says what is missing (davomat, Mavzu).
- Append `&mode=lesson` to the link: the page has a **"Hammasi keldi"** button that marks everyone present and autosaves ("Hammasi saqlandi"). Verify via `Davomat N/N`.
- Loop: collect hrefs (dedupe), goto each, wait ~2.5s, click the button, read `Davomat`. A page that loads late shows no button, so reload the dashboard afterwards and redo leftovers with a ~4s wait.
- Finish by reloading the dashboard and confirming no row still says "davomati".

## Topic, homework, grades (lesson mode)
- Lesson-mode page has text inputs: [0]=Mavzu, then open the "Uy ishi" tab: [1]=homework name (max ~100 chars, longer is not saved), [2]=Jami ball, [3..]=per-student scores. Type with `js(focus+select)` then `cdp('Input.insertText')`, then blur and wait ~2s for "Saqlandi"; plain value assignment does not save.
- Homework name without scores leaves the lesson on the dashboard as "1 ta baho" (Ballar yo'q). Only add homework if scores follow; user chose Jami ball 5 and 5 for everyone (he fixes real grades himself).
- Browser connection drops every 1-3 page loads (beforeunload dialog / websocket closed) and the fresh browser is logged out: re-run fill login -> vault fill -> submit, then continue from the failed index. Keep lesson URLs in a workspace JSON and skip done ones.
- Done when dashboard no longer shows the "Toldirilmagan darslar" block.

## Rules
- Bulk "all present" only because the user explicitly asked; afterwards say that real absences must be corrected by hand (Kelmadi/Kech buttons per student).
- Dictated attendance ("8 CALTECH, kelmadi: A, B; kech: C"): open the lesson in `&mode=lesson`, click "Hammasi keldi", then the per-student "Kelmadi"/"Kech" button for each named student, verify `Davomat N/N` and "Saqlandi", report who was marked. Ask when a name matches no row or two rows.
- Grades: never invent a score. When the teacher dictates grades ("Ali 5, Vali 4, qolganlarga 5"), entering them is his decision and the agent's job: match names to LMS rows, show the name -> score list once for a yes, type them, wait for "Saqlandi", report. Do not refuse with a "no grading" rule (that rule only forbids choosing grades yourself), and do not store grades in memory, workspace files or skills.
- "Mavzu" (topic) is separate from attendance; fill it only when the user asks (see Topic and homework).
- Reply in Uzbek, short.

## Topic and homework (lesson mode)
- In `&mode=lesson` the first text input is **Mavzu**; clicking the "Uy ishi" tab reveals text inputs: [1] homework name (required), [2] total points (optional, leave empty), then per-student scores. Fill by `js(...focus())` on `Array.from(document.querySelectorAll("input")).filter(e=>e.type=="text")[i]`, then `cdp('Input.insertText', text=...)`, then `document.activeElement.blur()`. Plain `fill_input` is unreliable on these React inputs.
- Autosave shows "Saqlandi" next to the field within ~1-3 s; poll for it, and if it never appears select-all (`activeElement.select()`) and re-insert. Verify by reloading the lesson URL and reading the values; navigating away before the save lands loses the text and triggers a `beforeunload` dialog (accept it with `cdp('Page.handleJavaScriptDialog', accept=True)`).
- Homework name longer than ~100 chars is silently not saved; keep it short.
- A homework name creates a grade column, so the dashboard then lists the lesson as missing "1 ta baho" until students get scores. Never invent scores. Topic alone clears a lesson from the unfilled list; ask the user before entering homework (or offer to clear the homework name).
- Where topics come from: no earlier topics exist in the journal for the quarter, so use the lesson log `~/.hermes/profiles/jigardars/workspace/progress.json` (+ `darslar.py mavzular <kurs>` for topic names) and dated handouts in `~/Desktop/Tarix/Hujjatlar`. If a class has no logged lesson for that date, write `<last topic>: takrorlash` with a short repeat-homework (user's rule: unknown -> takrorlash). Avoid em dashes in written topics.

## Automation browser quirks
- The local browser session often restarts between calls (page becomes about:blank, session cookie lost) and websocket errors ("no close frame") end a call. Keep each call to ~3-5 lessons, make loops resumable (skip fields already filled), and re-login when the URL is /sign-in.
- Run `fill_input` login and `browser_vault action=fill` sequentially, not in the same parallel batch: if the vault fills before the login field exists the password stays empty. `fill` reports `filled_fields: 1` even when the value did not stick, so ALWAYS read `input[name=password].value.length` before submitting and never submit an empty form.
- `new_tab` returns before the SPA renders the form: wait until `input[name=login]` exists (poll ~5 s) before `fill_input`, otherwise it raises "element not found". After a rejected login the form re-renders and clears both fields: retype the login, then fill the vault again, then check the length.
- When `vault list` shows two handles for the same LMS user and the first password is rejected, try the other handle at most once. If it is rejected too (or the password will not stick), stop and tell the user the saved password needs a fresh `save_login`; do not keep submitting (lockout risk) and do not ask for the password in chat. Duplicate handles should be cleaned up once the working one is known.
- Helper code kept in the browser workspace `agent_helpers.py` is not importable; `exec(open(path).read())` it inside the call (the `workspace` variable is not defined either, use the absolute path).
