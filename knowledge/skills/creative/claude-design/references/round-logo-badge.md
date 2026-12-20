# Round logo / channel avatar drawn in code (Pillow)

Use for "make a logo for my Telegram channel/group, bright colours, round symbol, professional". No image-generation credit is needed and text comes out spelled correctly (image models garble lettering). The user's explicit colour brief (e.g. "bright") overrides the anti-slop advice against saturated gradients; keep it controlled: one gradient family, one accent, a dark band for text contrast.

## Recipe (Pillow + numpy; the imgenv venv has both, run with `env -u PYTHONPATH -u VIRTUAL_ENV PYTHONNOUSERSITE=1`)
1. Work on a 2048 px canvas, deliver 1024 px (`LANCZOS`) for supersampling. Fonts from `/System/Library/Fonts/Supplemental/`: `Arial Rounded Bold.ttf` (lettering), `Arial Black.ttf` (big numerals).
2. Layers, outside in: gradient disc (violet -> magenta -> orange, diagonal, built with `np.interp` per channel) + white ring; dark indigo lettering band (ring with a transparent hole); inner warm disc (yellow -> orange) with faint white sun-ray wedges clipped to the disc; the symbol (open book: two bezier-edged pages, darker cover peeking below, spine shadow, text lines, ribbon bookmark); a few 4-point sparkles placed INSIDE the inner disc (any sparkle near the band collides with letters).
3. Arc text, upright and left-to-right (rendered per glyph on its own RGBA layer, anchor `mm`, rotated, composited at the polar point):
   - top string: centre angle 90 deg, glyph offset goes clockwise, `theta = 90deg - s`, rotate glyph by `theta_deg - 90`;
   - bottom string: centre angle 270 deg, offset goes counter-clockwise, `theta = 270deg + s`, rotate by `theta_deg - 270`;
   - position `(C + r*cos(theta), C - r*sin(theta))`; `s` = cumulative glyph advance / radius; PIL `rotate` is counter-clockwise. Guessing the signs gave scrambled, mirrored letters on the first render.
4. Text on the logo = the channel name only (top arc the name, bottom arc the number/period). Do not add slogans or words the user did not give (a first draft added "CHALLENGE"; it was removed).
5. Outputs: `logo_square.png` (gradient fills the corners, so Telegram's circular crop never shows transparency; this is the one to upload) and `logo_transparent.png` (round, transparent corners, for reuse elsewhere).

## Verification
- Assert the lettering strings in the build script (`"KITOBXONLAR"` letter by letter) and also zoom a crop of each arc with vision: a small full-logo view returned no letters at all.
- Check: letters inside the band, stars not touching letters, big numeral centred on its page and clear of the page curve, nothing clipped at the ring.
- Tell the user the logo was not set on the channel (changing the avatar is their action) and that it must stay legible at avatar size: symbol large, lettering in the ring only.
