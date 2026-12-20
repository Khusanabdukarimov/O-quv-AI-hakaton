---
name: telegram-desktop-group-admin
description: Use when asked to create Telegram groups or public links.
---

# Telegram groups: create + public links

For Mohir's class groups: derive the group list from the timetable (`~/.hermes/cache/scratch/dars_jadvali.md`), skip any grade he excludes, and name them `<grade> <Group> – Tarix`. Confirm names, link style and public/private first with one `clarify` call.

## Rules of the platform (apply before promising anything)
- Public usernames (`t.me/<name>`) must start with a LETTER, be 5-32 chars, a-z 0-9 _ only. A name like `8_colorado_tarix` is invalid: offer letter-first forms (e.g. `colorado8_tarix`) and say why before starting.
- A public username makes the group joinable/searchable by anyone: get explicit consent.
- Telegram requires at least one member to create a group. Use the user's own bot (@jigardars_bot) rather than a real person's account, and tell the user it can be removed afterwards.
- Usernames are globally unique; if one is taken, append a digit/suffix and report the final link.
- An account has a hard cap of 20 public usernames (groups AND channels). At the cap, typing a link opens a "Too Many Public Links" dialog listing the owner's existing public communities with Revoke buttons. Check the count BEFORE promising public links for N groups (Group type > Public on one group shows the dialog immediately). Never Revoke the user's existing communities yourself; offer private `t.me/+...` invite links (Group type > Private shows the link) or let the user pick which old links to revoke. Dismiss with OK, then Cancel out of Group type/Edit group so the group stays private.

## Desktop app flow (verified through group creation)
1. `open -a Telegram`, wait, `computer_use capture app=Telegram`. If the window is hidden, see the computer-use skill failure table.
2. Input needs `delivery_mode="foreground"` (background clicks are refused for this app).
3. Hamburger (top-left) → New Group → type the name into the focused field → Next → type `jigardars` in member search → click the bot → Create.
4. Re-capture after EVERY step; the screenshot attached to a click result can be one step stale.
5. Maximize the Telegram window first (click the green zoom button at the title bar, top-left ~(124,33) in a window capture). The default small window (~570 px wide) never opens the group-info side panel or the ⋮ menu; maximized, the info panel shows right away with Unmute / **Manage** / Video chat.
6. Link step (verified): Manage → Edit group dialog → **Group type** → click the "Public Group" radio → click the Link field and type the username (the `t.me/` prefix is already there) → wait ~2 s for the green "This link is available" → **Save** (group type dialog) → **Save** again (Edit group dialog). Re-open Group type or check the info panel to confirm "Public".
7. Hamburger menu (top-left of the chat list): My Profile, **New Group** (~(121,272) in the maximized capture), New Channel, Contacts… New Group opens with the name field focused.

## Driving the window reliably
- After maximizing, `capture app=Telegram` may pick a tiny stray window. Run `list_windows`, then `capture mode=vision pid=<pid> window_id=<id>` for the window titled with the group name; click coordinates are the pixel coordinates of that capture.
- Never `type` or click blind: if a capture/click returns `px_capture_unavailable`, an empty 0x0 capture, or Telegram vanishes from `list_windows`, STOP. Keystrokes sent anyway land in whatever app is frontmost (e.g. the Hermes window). Re-open with `osascript -e 'tell application "Telegram" to activate'` and re-capture; if screen capture stays down, tell the user to re-toggle Screen & System Audio Recording for Cua Driver/Hermes, or fall back to Telegram Web.
- Per group: create → open Manage → set public + link → confirm; do one group fully before starting the next.

## Prefer Telegram Web (the app route was slow and fragile)
- Start with Telegram Web via `browser_exec`: user scans the QR (Settings > Devices > Link Desktop Device), then drive the DOM; no screenshots/coords needed. The user complained about app-route speed.
- The `browser_exec` browser is a separate Chromium from the user's own Safari/Chrome: a Telegram Web login in THEIR browser is invisible to it. The QR must be scanned from the harness page, so say this up front instead of asking "are you logged in?".
- QR delivery: `new_tab('https://web.telegram.org/k/')`, wait ~10 s (a spinner shows first), `capture_screenshot()`, copy the shot into scratch and send it as `MEDIA:/abs/path.png`; verify with vision that the QR is drawn, not the spinner. The code expires in ~30 s and the tab can fall back to `about:blank`, so re-check `page_info()` and poll `document.body.innerText` for 'Log in by QR' vanishing right after the user says they scanned.
- App route fallbacks when capture is empty: `screencapture -x $TMPDIR/t.png` + vision_analyze still works; a swift CGEvent click helper (`~/.hermes/cache/scratch/clk x y`, point coords) clicks when pixel clicks are refused; after the user grants Screen Recording, quit/relaunch Telegram.
- Typing the username can append a stray char: verify the Link field before Save.
- Working app loop when the window is visible (verified): `osascript -e 'tell application "Telegram" to activate'`, click with `~/.hermes/cache/scratch/clk x y` (swift CGEvent helper, screen POINT coords = coordinates in a `screencapture -x` image downscaled to 1352 wide), `computer_use type delivery_mode=foreground` for text, then `screencapture -x` + vision_analyze after each click. Menu flow coordinates in the 1352x878 window: hamburger (39,91) > New Group (104,297) > Next (829,479) > member search (600,151), bot row (650,215), Create (823,747) > Manage (1190,276) > Group type (680,306) > Public radio (513,155) > Save. Search chats with the `– Tarix` query to find new groups (they are not in the Sodiq Groups folder).
- Blind clicks are harmful: stray clicks landed on file messages and opened PDFs in Preview (close with `osascript -e 'tell application "Preview" to quit'`). Never click without a fresh screenshot of the target.
- Link style agreed with Mohir: `<school><grade>_tarix` (AP grade 10: `<school>10_ap`). He said he would open the remaining groups himself; Colorado, Zurich, CALTECH, Columbia carry the logo avatar; All four (Colorado, Zurich, CALTECH, Columbia) ended Public with `<school>8_tarix` links once the user freed link slots; the cap, not the app, was the blocker.
- The QR cannot be scanned by the agent, so the app route is the working path once Screen Recording is granted; do not keep re-requesting QR scans.

## Working method (verified)
- Once Accessibility + Screen Recording are granted, skip computer_use clicks: compile a tiny Swift CGEvent click tool (`swiftc click.swift -o clk`, args x y in points) and use `osascript -e 'tell application "Telegram" to activate'` + `screencapture -x` + vision to read coordinates (screenshot at 1352x878 scale = click points). `computer_use type` with delivery_mode=foreground works for text.
- Group photo (verified for 4 groups, ~8 clicks each): chat row click -> info panel Manage (1288,275 when the panel is open; the header icon at ~(859,91) toggles it) -> camera circle (539,175) -> "Photo or video" (650,199) -> macOS file dialog opens on Desktop. Cmd+Shift+G typing is unreliable, so first `cp` the PNG to ~/Desktop, double-click the file row (read its y from a fresh screenshot), then Open (1058,524) -> crop editor "Set Photo" (842,740) -> Edit group "Save" (830,747). `rm` the Desktop copy afterwards. If the file row is not visible, type the filename with `osascript -e 'tell application "System Events" to keystroke "name"'` (computer_use type goes nowhere in the file dialog).
- The chat list re-sorts after every change (the edited group jumps to the top): re-screenshot before clicking a row. Stray clicks on the panel's link row open the Boosts dialog (close with its X at ~(859,122)).
- The user may pre-create groups himself; they appear in his folder (e.g. "Sodiq 2027s" tab) with names like `8 Columbia — Tarix` (em dash). Mention the dash mismatch; when he says to name them "as I said", edit Group name (click field, Cmd+A via `osascript keystroke "a" using command down`, type the en-dash name `8 Columbia – Tarix`, Save).
- "Chat history visible" request: Manage → Edit group → **Chat history for new members** row (only on PRIVATE groups, directly under Group type) → click "Visible" radio (~(538,372)) → its Save (806,522) → Edit group Save (830,747). Public groups have no such row (history is always visible): say so instead of hunting for it.
- The Manage panel's button positions differ per group/panel state (a stray click on that row opened the Start Video Chat dialog; Cancel it at once). Take a fresh screenshot per group before the first click and Cancel out of any dialog you did not intend.
- When the cap error appears after Group type → Public was set but the link failed, the Edit group dialog still shows "Public" locally: press Cancel, never Save, or the group is left half-converted.
- Logo recipe: Pillow in imgenv, 1024x1024 vertical navy gradient (#14213d->), gold (#fca311) ring + thin white inner ring, huge grade number, class name in white bold (font 135 for 6-8 letter names), gold rule, TARIX in light grey. Generate per class by sed-replacing the name in one script; check each with vision before uploading.
- Account was at 20/20 public links: ALWAYS reopen Edit group and confirm Group type reads Public after Save; a link can silently fail to stick.

## Shared-machine safety (user keeps working while you drive the app)
- The user may switch Telegram folders, resize the window or bring Hermes to the front between your steps (layout scale and chat positions then change). Chaining several `clk` clicks in ONE command is only safe right after a fresh screenshot confirming the same window state; otherwise the clicks hit Hermes/other panels (a bot profile opened, text landed in the Hermes composer).
- Before each chain: `osascript -e 'tell application "Telegram" to activate'`, `screencapture -x`, confirm folder + open chat + no stray dialog, then click. If the screenshot shows the user typing elsewhere, stop and report instead of retrying.
- After the user says "slot freed"/"continue": re-open Group type for the first group, expect "This link is available", Save, Save, then verify Public in the Edit group dialog.

## Preconditions to check first
- macOS Accessibility permission for the driver is the user's to grant (never click the permission dialogs yourself); if `osascript` reports error -1719 or windows keep losing focus, the app route is blocked.
- Fallback: Telegram Web (web.telegram.org/k) via `browser_exec` after the USER scans the QR code; never enter login codes or passwords.
