#!/usr/bin/env python3
"""
build_video.py — "1 daqiqada tushuntirish" uslubidagi 16:9 o'zbekcha explainer video yig'uvchi.

Kirish: sahna rejasi (plan.json) + rasmlar + (ixtiyoriy) har bir gap uchun ovoz fayli.
Chiqish: 1920x1080, 25 fps, H.264 + AAC MP4 (Ken Burns zoom, sarlavhalar, raqamli kartalar,
ro'yxatlar, subtitr pufakchalari, yumshoq o'tishlar, -14 LUFS ovoz).

Talablar: Python 3.9+, Pillow (pip install pillow), ffmpeg + ffprobe (PATH da).
Ishlatish:
    python build_video.py plan.json -o video.mp4
    python build_video.py plan.json -o preview.mp4 --preview      # 960x540, tez tekshiruv
    python build_video.py plan.json --stills out_dir               # har sahnadan 1 ta PNG kadr
Plan formati: references/plan-format.md ga qarang.
"""
import argparse
import sys
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
SKILL = HERE.parent

# ---------------------------------------------------------------- uslub
ACCENT = (37, 99, 235)          # ko'k aksent (chiziq, raqam belgisi, bullet)
WHITE = (255, 255, 255)
CARD = (16, 20, 32, 215)        # karta foni
CARD_EDGE = (255, 255, 255, 40)
PILL = (14, 17, 27, 205)        # subtitr pufakchasi
MUTED = (220, 224, 235)

FONT_CANDIDATES = {
    "head": ["Montserrat-Bold.ttf", "Montserrat-SemiBold.ttf", "arialbd.ttf", "Arial Bold.ttf", "DejaVuSans-Bold.ttf", "LiberationSans-Bold.ttf"],
    "body": ["Inter-Regular.ttf", "Inter-Medium.ttf", "Montserrat-Regular.ttf", "arial.ttf", "Arial.ttf", "DejaVuSans.ttf", "LiberationSans-Regular.ttf"],
    "body_b": ["Inter-SemiBold.ttf", "Inter-Bold.ttf", "Montserrat-SemiBold.ttf", "arialbd.ttf", "DejaVuSans-Bold.ttf", "LiberationSans-Bold.ttf"],
}
FONT_DIRS = [SKILL / "assets" / "fonts", Path.home() / ".fonts", Path("/usr/share/fonts"), Path("/usr/local/share/fonts"),
             Path("/Library/Fonts"), Path("/System/Library/Fonts"), Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts"]
_font_cache = {}


def find_font(kind):
    if kind in _font_cache:
        return _font_cache[kind]
    for name in FONT_CANDIDATES[kind]:
        for d in FONT_DIRS:
            if not d.exists():
                continue
            hit = next(iter(d.rglob(name)), None) if d.is_dir() else None
            if hit:
                _font_cache[kind] = str(hit)
                return _font_cache[kind]
    _font_cache[kind] = None
    return None


def font(kind, size):
    path = find_font(kind)
    return ImageFont.truetype(path, size) if path else ImageFont.load_default()


# ---------------------------------------------------------------- yordamchilar
def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit(f"Xato: {' '.join(map(str, cmd[:4]))}...\n{r.stderr[-1500:]}")
    return r.stdout


def duration_of(path):
    if shutil.which("ffprobe"):
        return float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]).strip())
    # ffprobe yo'q (Hermes ffmpeg build): ffmpeg -i chiqishidan Duration ni o'qiymiz
    import re
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path)], capture_output=True, text=True)
    m = re.search(r"Duration: (\d+):(\d+):(\d+\.?\d*)", r.stderr)
    if not m:
        sys.exit(f"Davomiylik aniqlanmadi: {path}")
    h, mi, se = m.groups()
    return int(h) * 3600 + int(mi) * 60 + float(se)


def wrap(draw, text, fnt, max_w):
    lines = []
    for para in str(text).split("\n"):
        words, cur = para.split(), ""
        for w in words:
            t = (cur + " " + w).strip()
            if draw.textlength(t, font=fnt) <= max_w or not cur:
                cur = t
            else:
                lines.append(cur)
                cur = w
        lines.append(cur)
    return lines


def text_block(text, fnt, max_w, color=WHITE, spacing=1.12, align="left", shadow=True):
    """Matnni shaffof RGBA rasmga chizadi (soya bilan)."""
    probe = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    lines = wrap(probe, text, fnt, max_w)
    asc, desc = fnt.getmetrics()
    lh = int((asc + desc) * spacing)
    w = int(max(probe.textlength(l, font=fnt) for l in lines)) + 12
    h = lh * len(lines) + 12
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for i, l in enumerate(lines):
        lw = d.textlength(l, font=fnt)
        x = 6 + (w - 12 - lw if align == "right" else (w - 12 - lw) / 2 if align == "center" else 0)
        y = 6 + i * lh
        if shadow:
            d.text((x + 2, y + 3), l, font=fnt, fill=(0, 0, 0, 120))
        d.text((x, y), l, font=fnt, fill=color)
    if shadow:
        sh = im.filter(ImageFilter.GaussianBlur(6))
        base = Image.new("RGBA", im.size, (0, 0, 0, 0))
        base.alpha_composite(sh)
        base.alpha_composite(im)
        im = base
    return im


def rounded(size, radius, fill, outline=None, width=2):
    im = Image.new("RGBA", size, (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, size[0] - 1, size[1] - 1], radius=radius, fill=fill, outline=outline, width=width)
    return im


class El:
    """Ekrandagi element: rasm, pozitsiya, paydo bo'lish vaqti, animatsiya turi."""

    def __init__(self, img, x, y, t_in, t_out=None, anim="up", dur=0.45):
        self.img, self.x, self.y, self.t_in, self.t_out, self.anim, self.dur = img, int(x), int(y), t_in, t_out, anim, dur

    def state(self, t):
        if t < self.t_in:
            return None
        p = min(1.0, (t - self.t_in) / self.dur)
        e = 1 - (1 - p) ** 3                                    # ease-out cubic
        a = e
        if self.t_out is not None and t > self.t_out - 0.25:
            a *= max(0.0, (self.t_out - t) / 0.25)
        dx = dy = 0
        if self.anim == "up":
            dy = int((1 - e) * 36)
        elif self.anim == "left":
            dx = int((1 - e) * -60)
        elif self.anim == "right":
            dx = int((1 - e) * 60)
        return a, dx, dy


# ---------------------------------------------------------------- sahna qurilishi
def load_bg(path, W, H, mode):
    img = Image.open(path).convert("RGB")
    s = max(W * 1.12 / img.width, H * 1.12 / img.height)        # zoom uchun zaxira
    img = img.resize((int(img.width * s), int(img.height * s)), Image.LANCZOS)
    if mode == "blur":                                            # matnli sahnalar: xira + qorong'i
        img = img.filter(ImageFilter.GaussianBlur(max(6, W // 160)))
        img = Image.blend(img, Image.new("RGB", img.size, (8, 10, 16)), 0.45)
    elif mode == "dim":
        img = Image.blend(img, Image.new("RGB", img.size, (8, 10, 16)), 0.25)
    return img


def gradient(W, H, side):
    """Matn tomonni qorong'ilashtiruvchi gradient."""
    g = Image.new("L", (W, 1))
    for x in range(W):
        f = x / W if side == "right" else 1 - x / W
        g.putpixel((x, 0), int(200 * max(0.0, (f - 0.35) / 0.65) ** 1.2))
    g = g.resize((W, H))
    im = Image.new("RGBA", (W, H), (6, 8, 14, 255))
    im.putalpha(g)
    return im


def build_scene(sc, W, H, t0, dur, line_times):
    k = W / 1920                                                 # masshtab (preview uchun)
    M = int(110 * k)
    layout = sc.get("layout", "photo")
    els, over = [], []
    hf = lambda s: font("head", int(s * k))
    bf = lambda s: font("body", int(s * k))
    bb = lambda s: font("body_b", int(s * k))
    T = lambda off: t0 + off

    def accent_bar(x, y, w=60):
        return rounded((int(w * k), int(6 * k)), int(3 * k), ACCENT + (255,))

    if layout == "intro":
        over.append(gradient(W, H, "left"))
        y = int(150 * k)
        if sc.get("kicker"):
            els.append(El(accent_bar(0, 0), M, y + int(12 * k), T(0.2), anim="left"))
            els.append(El(text_block(sc["kicker"].upper(), bf(30), W, MUTED, shadow=False), M + int(72 * k), y - int(6 * k), T(0.25), anim="left"))
            y += int(70 * k)
        tb = text_block(sc.get("title", ""), hf(124), int(W * 0.62))
        els.append(El(tb, M - 6, y, T(0.35)))
        y += tb.height + int(10 * k)
        if sc.get("subtitle"):
            sb = text_block(sc["subtitle"], bf(42), int(W * 0.45), MUTED)
            els.append(El(sb, M - 6, y, T(0.7)))
            y += sb.height + int(26 * k)
        if sc.get("tags"):
            fnt = bf(28)
            parts = Image.new("RGBA", (W, int(50 * k)), (0, 0, 0, 0))
            d = ImageDraw.Draw(parts)
            x = 0
            for i, tg in enumerate(sc["tags"]):
                if i:
                    d.rectangle([x + 20 * k, 8 * k, x + 24 * k, 42 * k], fill=ACCENT)
                    x += int(46 * k)
                d.text((x, 6 * k), tg.upper(), font=fnt, fill=WHITE)
                x += int(d.textlength(tg.upper(), font=fnt))
            els.append(El(parts.crop((0, 0, x + 10, parts.height)), M, y, T(1.0)))
        bg_mode = "plain"

    elif layout in ("title", "title_left", "title_right"):
        side = sc.get("align", "right" if layout == "title_right" else "left")
        over.append(gradient(W, H, side))
        tb = text_block(sc.get("title", ""), hf(92), int(W * 0.45), align=side)
        x = W - M - tb.width if side == "right" else M
        y = int(H * 0.36) - tb.height // 2
        bar_x = W - M - int(60 * k) if side == "right" else M
        els.append(El(accent_bar(0, 0), bar_x, y - int(24 * k), T(0.2), anim=side))
        els.append(El(tb, x, y, T(0.3), anim=side))
        yy = y + tb.height + int(10 * k)
        for i, note in enumerate(sc.get("notes", [])):
            nb = text_block(note, bf(34), int(W * 0.45), MUTED, align=side)
            tn = line_times[min(i + 1, len(line_times) - 1)] if sc.get("notes_follow_lines") else T(0.8 + i * 0.5)
            els.append(El(nb, W - M - nb.width if side == "right" else M, yy, tn, anim=side))
            yy += nb.height + int(6 * k)
        bg_mode = "dim" if sc.get("blur") is False else ("blur" if sc.get("blur") else "dim")

    elif layout == "cards":
        tb = text_block(sc.get("title", ""), hf(70), int(W * 0.8))
        els.append(El(tb, M - 6, int(80 * k), T(0.2)))
        items = sc.get("items", [])
        n = max(1, len(items))
        gap = int(46 * k)
        cw = (W - 2 * M - gap * (n - 1)) // n
        ch = int(230 * k)
        y = int(H * 0.42)
        fnt, nf = bf(40), bb(36)
        for i, it in enumerate(items):
            card = rounded((cw, ch), int(26 * k), CARD, CARD_EDGE, 2)
            d = ImageDraw.Draw(card)
            bs = int(68 * k)
            badge = rounded((bs, bs), int(14 * k), ACCENT + (255,))
            bd = ImageDraw.Draw(badge)
            num = str(i + 1)
            bd.text(((bs - bd.textlength(num, font=nf)) / 2, bs * 0.12), num, font=nf, fill=WHITE)
            if sc.get("number_top"):
                card.alpha_composite(badge, ((cw - bs) // 2, int(34 * k)))
                tx = text_block(it, fnt, cw - int(60 * k), align="center", shadow=False)
                card.alpha_composite(tx, ((cw - tx.width) // 2, int(34 * k) + bs + int(14 * k)))
            else:
                card.alpha_composite(badge, (int(34 * k), int(38 * k)))
                tx = text_block(it, fnt, cw - bs - int(90 * k), shadow=False)
                card.alpha_composite(tx, (int(34 * k) + bs + int(30 * k), int(32 * k)))
            t_in = line_times[min(i, len(line_times) - 1)] if sc.get("cards_follow_lines") else T(0.6 + i * min(0.9, dur / (n + 2)))
            cx = M + i * (cw + gap)
            els.append(El(card, cx, y, t_in, anim="up"))
            if sc.get("arrows") and i < n - 1:
                ar = Image.new("RGBA", (gap, int(30 * k)), (0, 0, 0, 0))
                ad = ImageDraw.Draw(ar)
                ad.line([(6, 15 * k), (gap - 10, 15 * k)], fill=ACCENT, width=max(2, int(4 * k)))
                ad.polygon([(gap - 4, 15 * k), (gap - 16, 7 * k), (gap - 16, 23 * k)], fill=ACCENT)
                els.append(El(ar, cx + cw, y + ch // 2 - int(15 * k), t_in + 0.3, anim="left"))
        bg_mode = "blur"

    elif layout == "bullets":
        side = sc.get("align", "left")
        over.append(gradient(W, H, side))
        tb = text_block(sc.get("title", ""), hf(72), int(W * 0.42))
        y = int(H * 0.3)
        els.append(El(accent_bar(0, 0), M, y - int(22 * k), T(0.2), anim="left"))
        els.append(El(tb, M - 6, y, T(0.3), anim="left"))
        y += tb.height + int(16 * k)
        items = sc.get("items", [])
        for i, it in enumerate(items):
            row = text_block(it, bf(36), int(W * 0.4), MUTED)
            dot = Image.new("RGBA", (row.width + int(36 * k), row.height), (0, 0, 0, 0))
            dd = ImageDraw.Draw(dot)
            r = int(7 * k)
            dd.ellipse([0, row.height // 2 - r - 2, 2 * r, row.height // 2 + r - 2], fill=ACCENT)
            dot.alpha_composite(row, (int(30 * k), 0))
            t_in = line_times[min(i, len(line_times) - 1)] if sc.get("items_follow_lines") else T(0.7 + i * min(0.8, dur / (len(items) + 2)))
            els.append(El(dot, M, y, t_in, anim="left"))
            y += row.height + int(4 * k)
        bg_mode = "plain"

    elif layout == "outro":
        y = int(H * 0.34)
        if sc.get("kicker"):
            els.append(El(accent_bar(0, 0), M, y + int(12 * k), T(0.2), anim="left"))
            els.append(El(text_block(sc["kicker"].upper(), bf(28), W, MUTED, shadow=False), M + int(72 * k), y - int(6 * k), T(0.25), anim="left"))
            y += int(64 * k)
        tb = text_block(sc.get("text", ""), hf(78), int(W * 0.68))
        els.append(El(tb, M - 6, y, T(0.4)))
        y += tb.height + int(26 * k)
        line = rounded((int(W * 0.56), max(2, int(2 * k))), 1, (255, 255, 255, 70))
        els.append(El(line, M, y, T(0.8), anim="left"))
        if sc.get("footer"):
            els.append(El(text_block(sc["footer"], bf(28), W, MUTED, shadow=False), M, y + int(16 * k), T(0.9)))
        bg_mode = "blur"
    else:                                                        # photo
        bg_mode = "plain"
    return els, over, bg_mode


def subtitle_el(text, W, H, t_in, t_out):
    k = W / 1920
    fnt = font("body", int(40 * k))
    tb = text_block(text, fnt, int(W * 0.62), align="center", shadow=False)
    pad_x, pad_y = int(34 * k), int(14 * k)
    pill = rounded((tb.width + 2 * pad_x, tb.height + 2 * pad_y - int(6 * k)), int(18 * k), PILL)
    pill.alpha_composite(tb, (pad_x, pad_y - int(6 * k)))
    return El(pill, (W - pill.width) // 2, H - int(58 * k) - pill.height, t_in, t_out, anim="fade", dur=0.18)


# ---------------------------------------------------------------- vaqt jadvali
def make_timeline(plan, base):
    gap = plan.get("line_gap", 0.25)
    scene_gap = plan.get("scene_gap", 0.35)
    t, out, audio_parts = 0.3, [], []
    for sc in plan["scenes"]:
        start = t
        lines = []
        for ln in sc.get("lines", []):
            if isinstance(ln, str):
                ln = {"text": ln}
            ap = ln.get("audio")
            if ap:
                ap = (base / ap) if not Path(ap).is_absolute() else Path(ap)
                d = duration_of(ap)
                audio_parts.append((t, ap))
            else:
                d = ln.get("duration", 0.9 + 0.062 * len(ln["text"]))
            lines.append({"text": ln["text"], "t": t, "d": d})
            t += d + gap
        if not lines:
            t += sc.get("duration", 2.5)
        t += sc.get("hold", 0) + scene_gap
        out.append({"sc": sc, "start": start, "end": t, "lines": lines})
    for i in range(len(out) - 1):
        out[i]["end"] = out[i + 1]["start"]
    out[-1]["end"] += plan.get("tail", 1.2)
    return out, audio_parts, out[-1]["end"]


# ---------------------------------------------------------------- render
def render(plan_path, out_path, preview=False, stills=None):
    plan = json.load(open(plan_path, encoding="utf-8"))
    base = Path(plan_path).resolve().parent
    W, H = (960, 540) if preview else tuple(plan.get("size", [1920, 1080]))
    fps = 15 if preview else plan.get("fps", 25)
    tl, audio_parts, total = make_timeline(plan, base)
    xfade = plan.get("crossfade", 0.45)

    scenes = []
    for item in tl:
        sc = item["sc"]
        line_times = [l["t"] for l in item["lines"]] or [item["start"]]
        els, over, mode = build_scene(sc, W, H, item["start"], item["end"] - item["start"], line_times)
        for l in item["lines"]:
            els.append(subtitle_el(l["text"], W, H, l["t"], l["t"] + l["d"] + 0.1))
        bg = load_bg(base / sc["image"], W, H, mode)
        flat = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        for o in over:
            flat.alpha_composite(o)
        z = sc.get("zoom", "in")
        scenes.append({"bg": bg, "over": flat, "els": els, "start": item["start"], "end": item["end"], "zoom": z, "pan": sc.get("pan", 0)})
        print(f"  sahna {len(scenes):02d} [{sc.get('layout', 'photo'):8s}] {item['start']:6.2f}-{item['end']:6.2f}s  {len(item['lines'])} gap")

    def frame_of(s, t):
        p = (t - s["start"]) / max(0.01, s["end"] - s["start"])
        p = min(1, max(0, p))
        zf = 1.0 + 0.07 * (p if s["zoom"] == "in" else 1 - p if s["zoom"] == "out" else 0)
        bg = s["bg"]
        cw, ch = int(W * 1.1 / zf), int(H * 1.1 / zf)
        cw, ch = min(cw, bg.width), min(ch, bg.height)
        cx = (bg.width - cw) / 2 + s["pan"] * (p - 0.5) * (bg.width - cw)
        cy = (bg.height - ch) / 2
        fr = bg.crop((int(cx), int(cy), int(cx) + cw, int(cy) + ch)).resize((W, H), Image.BILINEAR).convert("RGBA")
        fr.alpha_composite(s["over"])
        for e in s["els"]:
            st = e.state(t)
            if not st:
                continue
            a, dx, dy = st
            if a <= 0.01:
                continue
            img = e.img
            if a < 0.99:
                img = img.copy()
                img.putalpha(img.getchannel("A").point(lambda v: int(v * a)))
            fr.alpha_composite(img, (max(0, e.x + dx), max(0, e.y + dy)))
        return fr

    if stills:
        Path(stills).mkdir(parents=True, exist_ok=True)
        for i, s in enumerate(scenes):
            t = min(s["end"] - 0.05, s["start"] + max(2.5, (s["end"] - s["start"]) * 0.8))
            frame_of(s, t).convert("RGB").save(Path(stills) / f"scene_{i + 1:02d}.png")
        print(f"Kadrlar: {stills}")
        return

    tmp = Path(tempfile.mkdtemp(prefix="expl_"))
    video = tmp / "video.mp4"
    enc = subprocess.Popen(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                            "-r", str(fps), "-i", "-", "-c:v", "libx264", "-preset", "veryfast" if preview else "medium", "-crf", "20",
                            "-pix_fmt", "yuv420p", str(video)], stdin=subprocess.PIPE)
    n = int(math.ceil(total * fps))
    for f in range(n):
        t = f / fps
        cur = next((s for s in scenes if s["start"] <= t < s["end"]), scenes[-1])
        fr = frame_of(cur, t)
        idx = scenes.index(cur)
        if idx > 0 and t < cur["start"] + xfade:                # krossfeyd oldingi sahnadan
            prev = frame_of(scenes[idx - 1], t)
            fr = Image.blend(prev, fr, (t - cur["start"]) / xfade)
        if t < 0.4:
            fr = Image.blend(Image.new("RGBA", (W, H), (0, 0, 0, 255)), fr, t / 0.4)
        if t > total - 0.6:
            fr = Image.blend(Image.new("RGBA", (W, H), (0, 0, 0, 255)), fr, max(0, (total - t) / 0.6))
        enc.stdin.write(fr.convert("RGB").tobytes())
        if f % (fps * 5) == 0:
            print(f"  render {t:5.1f}/{total:.1f}s", flush=True)
    enc.stdin.close()
    enc.wait()

    # ovoz: gaplar + ixtiyoriy musiqa, -14 LUFS
    audio = tmp / "audio.wav"
    inputs, flt = [], []
    for j, (t, ap) in enumerate(audio_parts):
        inputs += ["-i", str(ap)]
        ms = int(t * 1000)
        flt.append(f"[{j}]aresample=48000,aformat=channel_layouts=stereo,adelay={ms}|{ms}[a{j}]")
    labels = "".join(f"[a{j}]" for j in range(len(audio_parts)))
    m = len(audio_parts)
    if plan.get("music"):
        inputs += ["-stream_loop", "-1", "-i", str(base / plan["music"])]
        flt.append(f"[{m}]aresample=48000,aformat=channel_layouts=stereo,volume={plan.get('music_volume', 0.12)},atrim=0:{total},"
                   f"afade=t=in:d=1.5,afade=t=out:st={max(0, total - 2.5)}:d=2.5[mus]")
        labels += "[mus]"
        m += 1
    if m:
        flt.append(f"{labels}amix=inputs={m}:normalize=0,apad=whole_dur={total},atrim=0:{total},loudnorm=I=-14:TP=-1.5:LRA=11[out]")
        run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *inputs, "-filter_complex", ";".join(flt), "-map", "[out]", "-ar", "48000", str(audio)])
    else:
        run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", str(total), str(audio)])
    run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(video), "-i", str(audio), "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
         "-shortest", "-movflags", "+faststart", str(out_path)])
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"Tayyor: {out_path}  ({total:.1f} s)")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="O'zbekcha 16:9 explainer video yig'uvchi")
    ap.add_argument("plan")
    ap.add_argument("-o", "--out", default="video.mp4")
    ap.add_argument("--preview", action="store_true", help="960x540, 15 fps tez tekshiruv")
    ap.add_argument("--stills", help="har sahnadan PNG kadr saqlanadigan papka (render qilmasdan)")
    a = ap.parse_args()
    for tool in ("ffmpeg",):
        if not shutil.which(tool):
            sys.exit(f"{tool} topilmadi — o'rnating va PATH ga qo'shing.")
    print("Shriftlar:", {k: Path(find_font(k)).name if find_font(k) else "default" for k in FONT_CANDIDATES})
    render(a.plan, a.out, a.preview, a.stills)
