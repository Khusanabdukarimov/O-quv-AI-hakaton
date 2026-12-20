---
name: uzbek-text-and-telegram-posts
description: Use when Uzbek Cyrillic needs Latin or a Telegram post.
---

# Uzbek Cyrillic to Latin and Telegram posts

User is an Uzbek teacher writing in Uzbek; replies, notes, and materials are in
Uzbek unless asked otherwise. Input often arrives as a `.docx` in Cyrillic.

## Procedure

1. Extract the text (`microsoft-office` skill: `docx_read.py --text`, or
   python-docx paragraphs). Do not ask the user to paste it.
2. Convert with `scripts/cyr2lat.py SRC.docx OUT.json` (writes `cyr` and `lat`
   paragraph lists; run it with the documents env python). It implements the
   current official alphabet: o' and g' use U+02BB, the separator uses U+02BC
   (taʼsir, yaʼni), x/q/h/sh/ch/j/y as usual, ts for the Cyrillic ts letter
   (s at word start), ye at word start or after a vowel, ALL-CAPS words stay
   all caps.
3. Proof-read the output, not just the script: list words with the separator,
   ts, ye and loanwords and check each. Loanwords follow Uzbek spelling
   ("scenario" is ssenariy, not stsenariy). Fix by targeted replace; do not
   hand-retype the text.
4. Keep the author's words. Fix only obvious typos and a stray space before a
   suffix after parentheses, and TELL the user each change. Leave colloquial
   words as written.
5. Verify mechanically: assert no Cyrillic remains, and compare the word
   multiset of the final post text with the converted source; the only
   differences must be the declared fixes.

## Same file sent again

When the user re-sends a docx with the same name, diff its paragraphs (and
the converted `lat`) against the stored conversion before redoing work; if
identical, reuse the saved post and say so in one line. "One post, no
additions, no comments from you" means the reply is the post text only, with
the agreed spelling fixes already applied (apply them silently, mention
nothing).

## "Qayta yoz" / "write it in the same form"

After a Cyrillic docx or pasted text, a bare "rewrite" or "same form as
before" means: Latin conversion + the post layout from the previous post, same
author sentences (not a stylistic rewrite). Pasted text that is a different
part of a series gets the same treatment; list the few spelling fixes after the
post. Keep source typos (e.g. "izohlarisiz") fixed consistently across parts,
and when the user says "only one thing to fix" apply that fix silently and
return the post alone.

## Spelling correction of a short text

- Return the corrected text only (no change list, no framing) when the user
  says "just the text" or asks to fix text they will post; a one-line note of
  what changed is allowed only on the first pass if they did not say so.
- Write the correct Uzbek letters: oʻ/gʻ with U+02BB, separator U+02BC
  (sunʼiy), not ´ ` or a plain quote. Fix the pasted-in bad marks first.
- If "the text above" is ambiguous, correct the user's most recent own
  message and say which one you used.

## Telegram post formatting

- Default to ONE post (<= 4096 characters, print the length). The user finds a
  multi-message split too fragmented. If the text does not fit, SHORTEN it by
  deleting whole low-value sentences (opening filler, restated intros,
  "P.S." promos of a next post) and keep the substantive items (examples,
  exercises, conclusions) verbatim. Never paraphrase to shorten: rewritten
  sentences show up as new words in the word-diff check. Split into numbered
  messages only if the user asks for it.
- The post itself starts at the title and ends at the final sentence: no
  greeting, framing line or sign-off inside it. On the FIRST delivery of a
  new text, list removed sentences and fixes after the post; once the user
  asks for "the post only" (or you are delivering the final version with the
  signature), the reply is the post and nothing else: no length line, no
  change list, no "saved to" note (the user copies the whole reply to the
  channel and objects to every extra line). Keep the change list in the saved
  file or the scratch notes instead.
- Make it easy to read: short paragraphs, bold title, parallel items as
  bullets, numbered sections with a bold heading and bold labels for repeated
  fields, a thin divider between thematic blocks, a pointing emoji only where
  the text leads into a list.
- Do not reword the author's text; only restructure, or drop whole sentences
  when the length limit forces it (and say which ones).
- Deliver the post text directly in the reply (user copies it to the channel),
  separated by dividers, and save the same text to a file in the scratch dir.
  Offer to send to a channel only if a channel/chat ID is given.
- Ask the user to read the Latin text once before publishing; machine
  conversion can still miss word-specific spellings.

## Channel signature (Ustoz kundaligi / Farosat series)

- When the user sends an attribution block (e.g. "Ustoz kundaligi jamoasi
  (psixol. f. d. P.S. Ergashev ilmiy tahriri ostida)" + "@Ustoz_kundaligi") and
  says to add it at the end, append it as the last two lines of the post and
  count it inside the 4096 limit (count visible characters without `**`; no
  non-BMP chars here, so len() equals Telegram's count).
- Budget the limit BEFORE choosing which sentences to drop: if the signature
  pushes the post over, first remove the thin divider line (formatting, not
  author text), then drop whole sentences. Re-run the length check and the
  word-multiset diff after each change. Keep the length and the exact-limit
  remark out of the final reply; a post sitting exactly at 4096 is valid, so
  do not hedge about it.
- Source typos: fix the clear ones (e.g. Cyrillic typo giving "boʻyilab" ->
  "boʻylab", "oʻnga" -> "unga", double spaces); on the first delivery list
  them after the post and flag ambiguous ones ("partga tagiga") instead of
  guessing; in the final post-only reply apply them silently.
- Same article re-sent (same title as a saved post): check the saved
  `farosat_*_post*.md` first and say it is the same text before redoing work.
