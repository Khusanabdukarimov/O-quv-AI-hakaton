---
name: wiut-assessment-support
description: Use when Mohir needs help with a WIUT viva or module task.
---
# Helping Mohir with WIUT module work (SSL viva, Assessment Matters, readings)

Mohir studies a WIUT teacher-education programme (modules such as Supporting Student Learning 7TTHE001C, Assessment Matters). Materials arrive as Telegram files; questions are often voice messages or replies to a file message.

## Steps
1. Find the real source before answering. A reply-to caption (e.g. the SSL revision pack message) means a file: look in `~/.hermes/cache/documents/native-inputs/*/` and in `~/Downloads/Telegram Desktop/` (`find ... -iname '*SSL*'`). Extract PDF text with `pypdfium2` (`get_textpage().get_text_range()`), docx with python-docx; scanned pages have no text layer, use `vision_analyze`.
2. For viva/exam questions read the task-brief pages (format, duration, criteria, question bank) rather than a generic study guide; a guide with reflection frameworks does not describe the exam format. State what is known from his own documents and what is not (time, room, tutor), and correct an earlier answer plainly when the brief shows it was a guess.
3. Viva facts already extracted from his pack: `references/ssl-viva-facts.md` (format, criteria, C-T-E-L-N). Start there, then verify against his file if he asks for a detail.
3b. Give preparation in his module's own structure (e.g. the C-T-E-L-N answer skeleton, the 6 criteria, dialogue phrases, last-hour checklist) with page references to his file.
4. Practice mode: act as the tutor, ask one question at a time, then score the answer against the criteria. Ask for his 3 changes (before / trigger / now / evidence / limit) first.

## Rules
- Academic integrity: the course allows AI as support (summaries, practice questions, talking-point outlines) but not as replacement. Never write his reflection, invent changes, evidence, classroom examples or quotes, and never script answers word for word; supply structure, questions and feedback, and say so.
- Quotes and author claims come from his files; tell him to check them against the original (the pack says so itself).
- Short "make 2 posts" requests: two self-contained posts (what/how it is assessed; how to answer), no extras, nothing sent anywhere.
- Voice messages that fail transcription: say so and ask for text; do not guess the content. If the cause is a provider-credit error (HTTP 402) in `scripts/openrouter_stt.py`, tell him to top up the provider balance.
