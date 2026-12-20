---
name: cf-06-visual
description: Use when texts are ready. Build carousel slides, Reels plan.
version: 1.0.0
---

# Step 6 · Visual (carousel + Reels)

## Purpose
Turn each approved text into something people can see. A carousel gets finished PNG slides. A Reels script gets a shot list, on-screen text and a cover. You film the Reels yourself.

## Inputs (from previous step)
- `content-farm/05_texts/<idea_id>_<platform>.md` (carousel and Reels texts only).
- `content-farm/00_foundation/` brand colors, fonts, logo, tone, face/photo library.
- `content-farm/08_memory/rules.md` (read first; may be empty on week 1).
- `content-farm/04_choice/approved.json` (which ideas are in play).

## Steps
1. Read `rules.md` and the brand file in `00_foundation/`. Note the colors (hex), the fonts and the safe margins.
2. For each approved idea with a carousel text, split the text into slides. Slide 1 = hook with the exact promise. Last slide = call to action. Middle slides = one idea each.
3. Write `slides.json` in `06_visual/<idea_id>/`: for each slide, `n`, `role` (cover, step, quote, cta), `headline`, `subtext`, `template`.
4. Build ONE HTML template per layout (cover, step, quote, cta) using only foundation colors and fonts. Reuse the same family for every slide.
5. Fill the template for each slide and render to PNG, 1080x1350 (4:5). Name files `slide_01.png`, `slide_02.png`, ...
6. Run the text check (see Rules): count words per slide, confirm nothing is cut off at the edges.
7. Open every PNG and look at it. Check on a small preview (about phone width). If text is hard to read, fix and render again.
8. For each approved Reels text, write `reels.md`: a shot table (`#`, seconds, source, what you say, what changes on screen, on-screen text). Sources: you on camera, screen recording, graphic.
9. Write the cover for the Reels: one PNG, 1080x1350 or 1080x1920, big title, same brand.
10. Write `06_visual/<idea_id>/manifest.json` and tell the owner the folder is ready for step 7.

## Rules
- One idea per slide. Why: people swipe fast; two ideas lose both.
- Max 15 words per slide (headline + subtext). Why: phone screen.
- Slide 1 must carry a specific promise, not a vague title. Why: it decides if they swipe.
- Brand colors and fonts only from `00_foundation/`. Never invent new ones. Why: the page must look like one brand.
- Body text at least 40 px, headline at least 70 px on 1080 wide. Contrast: dark on light or white on dark.
- Keep text inside 80 px margins. Why: the app crops edges.
- Reels: a visual change at least every 5 seconds. Hook text visible in the first frame. Text inside 12–75% of the height (app buttons cover the rest).
- Real photos only from the library. No AI-generated people unless the foundation allows it.
- Use only facts and numbers that are in the approved text. Do not add new ones.
- You do not publish anything in this step.

## Output
Per idea, folder `content-farm/06_visual/<idea_id>/`:
- `slide_01.png` ... `slide_NN.png` (1080x1350), carousel only.
- `slides.json` (carousel) with the fields from step 3.
- `reels.md` (shot list + on-screen text) and `cover.png`, Reels only.
- `manifest.json`: `{idea_id, platform, files:[...], checked:true, notes}`.
Step 7 reads `manifest.json` and the files it lists.

## Pitfalls
- Text looks fine in HTML but is cut in the PNG. Always check the rendered PNG, not the HTML.
- Fonts missing at render time, so the browser uses a default. Check the font in the image.
- Too many words because you copied the whole text. Cut. The caption holds the long text.
- A different style on every slide. Use one template family.
- Wrong size (not 1080x1350). Read the PNG size in code and fail if it is wrong.
- Reels shot list with only "talking head" for 40 seconds. Add changes.

## Done check
- [ ] Every approved carousel/Reels idea has a folder and a `manifest.json`.
- [ ] All PNGs are exactly 1080x1350 (checked in code).
- [ ] Each slide has 15 words or fewer, one idea.
- [ ] You opened every PNG and the text is readable at phone size.
- [ ] Colors and fonts match `00_foundation/`.
- [ ] Reels shot list has a change at least every 5 s and text on shot 1.
