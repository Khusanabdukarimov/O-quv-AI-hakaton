/** The accent's shades for both themes from one hex: the text ones are moved until they read at 4.5:1 or more. */
type Rgb = [number, number, number];
const parse = (hex: string): Rgb => { const h = hex.replace('#', ''), s = h.length === 3 ? [...h].map(c => c + c).join('') : h; return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)) as Rgb; };
const hex = (c: Rgb) => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const mix = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Rgb;
const lum = (c: Rgb) => { const [r, g, b] = c.map(v => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: Rgb, b: Rgb) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const WHITE: Rgb = [255, 255, 255], BLACK: Rgb = [0, 0, 0];
const until = (c: Rgb, toward: Rgb, ground: Rgb, min: number) => { let t = 0, out = c; while (contrast(out, ground) < min && t < 1) out = mix(c, toward, (t += 0.04)); return out; };

export function accentVars(base: string) {
  const c = parse(base);
  const fill = until(c, BLACK, WHITE, 4.6), ink = until(c, BLACK, WHITE, 6.2), light = until(c, WHITE, [60, 60, 64], 5);
  const soft = (a: number) => `rgb(${c.map(Math.round).join(' ')} / ${a})`;
  return {
    light: { '--accent': hex(ink), '--accent2': hex(mix(ink, BLACK, 0.15)), '--accent-fill': hex(fill), '--accent-bg': soft(0.1), '--accent-border': soft(0.28), '--accent-tile': hex(c) },
    dark: { '--accent': hex(light), '--accent2': hex(mix(light, WHITE, 0.3)), '--accent-fill': hex(fill), '--accent-bg': soft(0.24), '--accent-border': soft(0.46), '--accent-tile': hex(c) },
  };
}

export function applyAccent(base: string) {
  const { light, dark } = accentVars(base);
  const css = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `${k}:${v}`).join(';');
  const el = document.createElement('style');
  el.textContent = `:root{${css(light)}}:root.dark{${css(dark)}}`;
  document.head.append(el);
}
