---
name: cf-07-approval-publish
description: Use when visuals are ready. Get approval, then publish.
version: 1.0.0
---

# Step 7 · Human approval, then publish

## Purpose
The owner sees the full post (text + visual) in Telegram and decides. Only an explicit Approve publishes. Edits and rejections are saved with a reason so step 8 can learn.

## Inputs (from previous step)
- `content-farm/05_texts/<idea_id>_<platform>.md`
- `content-farm/06_visual/<idea_id>/manifest.json` and its files.
- Keys in `.env` only: `TELEGRAM_BOT_TOKEN`, owner chat id, channel id, `META_ACCESS_TOKEN`, Instagram business account id, LinkedIn token.

## Steps
1. List ready posts: every `manifest.json` with `checked:true` and no entry yet in `07_publish/log.jsonl`.
2. For each post, send a full preview to the owner in Telegram: the final text, then the images (as an album for a carousel), then the platform name and planned time.
3. Add three buttons under the preview: **Approve**, **Edit**, **Reject**. Save the message id.
4. Wait. Do nothing else with that post. Remind the owner once if there is no answer (see Rules).
5. If **Reject**: ask in one short message "Why?" with 3–4 quick reasons plus free text. Log it. Stop for this post.
6. If **Edit**: ask what to change. Apply it. Save the diff (before / after) and the reason. Go back to step 2 and send a new preview.
7. If **Approve**: publish with the platform API.
   - Telegram: bot sends text and photos to the channel.
   - Instagram: Meta Graph API. Upload each image as a child container, create the carousel container, then call publish. For Reels, create a video container, wait until its status is FINISHED, then publish.
   - LinkedIn: post text (and image) through the LinkedIn API.
8. Read the post back from the platform. Confirm it is live and the text matches. Get the public link.
9. Append one line to `07_publish/log.jsonl` (see Output). Send the owner the link.
10. If publishing or read-back fails, do not retry blindly. Tell the owner what failed and log `status:"failed"`.

## Rules
- Never publish without an explicit Approve for this exact version. Why: your name is on it, and a post cannot be fully undone.
- Silence is not approval. Why: a missed message must not become a public post.
- After any edit, the owner approves again. Why: the approved version must be the published version.
- Tokens only from `.env`. Never print them, never write them in logs or messages.
- Publish one post at a time. Verify before the next one.
- Instagram video containers need time. Poll the status; do not publish before FINISHED.
- Reels are filmed by the human. Do not publish a Reels post until the video file exists and was previewed too.
- Save every edit as a diff with a reason. Why: step 8 turns repeated edits into rules.
- Remind once after the usual delay (for example 24 h). After that, leave the post waiting.

## Output
Append-only `content-farm/07_publish/log.jsonl`, one JSON per line:
`{"ts","idea_id","platform","decision":"approved|edited|rejected","version","diff":{"before","after"},"reason","status":"live|failed|not_published","url","published_at","checked_live":true}`
Step 8 reads this file and the reasons in it.

## Pitfalls
- Sending only text without images. The owner must see exactly what will go live.
- Publishing the old version after an edit.
- Treating a button press on an old preview as approval for a new one. Match the message id.
- Instagram image not reachable by a public URL, or wrong size. Check before the container call.
- Marking "live" without reading the post back.
- Putting a token in an error message.

## Done check
- [ ] Every published post had an Approve on the same version.
- [ ] Each published post was read back and its link is in `log.jsonl`.
- [ ] Every edit has a diff and a reason; every reject has a reason (or "no reason given").
- [ ] Nothing was published for posts with no answer.
- [ ] No token appears in any file or message.
