import fs from 'node:fs/promises';
import subsetFont from 'subset-font';

const FONT_DIR = new URL('../../node_modules/@fontsource/jetbrains-mono/files/', import.meta.url);
const fontCache = {};
async function fontFile(weight) {
  fontCache[weight] ??= await fs.readFile(new URL(`jetbrains-mono-latin-${weight}-normal.woff2`, FONT_DIR));
  return fontCache[weight];
}

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const CHAR_W = 0.6; // JetBrains Mono advance width in em

export function wrap(text, maxChars) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxChars) { if (cur) lines.push(cur); cur = w; }
    else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}
export function clip(text, maxChars) {
  const s = String(text);
  return s.length <= maxChars ? s : s.slice(0, Math.max(0, maxChars - 3)) + '...';
}

// Animation kinds. Each animates between hidden (from) and finished (to).
const KINDS = {
  pop:   { from: 'opacity:0;transform:scale(0)', peak: 'opacity:1;transform:scale(1.2)', to: 'opacity:1;transform:scale(1)', out: 'opacity:0;transform:scale(.6)', dur: 0.34, origin: '50% 50%' },
  fade:  { from: 'opacity:0', to: 'opacity:1', out: 'opacity:0', dur: 0.4, origin: '50% 50%' },
  slide: { from: 'opacity:0;transform:translateX(-16px)', to: 'opacity:1;transform:translateX(0)', out: 'opacity:0;transform:translateX(0)', dur: 0.45, origin: '50% 50%' },
  drop:  { from: 'opacity:0;transform:translateY(-90px)', peak: 'opacity:1;transform:translateY(5px)', to: 'opacity:1;transform:translateY(0)', out: 'opacity:0;transform:translateY(0)', dur: 0.4, origin: '50% 50%' },
  flip:  { from: 'opacity:0;transform:scaleX(0)', peak: 'opacity:1;transform:scaleX(1.06)', to: 'opacity:1;transform:scaleX(1)', out: 'opacity:0;transform:scaleX(0)', dur: 0.5, origin: '50% 50%' },
  growY: { from: 'opacity:1;transform:scaleY(0)', to: 'opacity:1;transform:scaleY(1)', out: 'opacity:0;transform:scaleY(1)', dur: 1, origin: '50% 0%', linear: true },
  growX: { from: 'opacity:1;transform:scaleX(0)', to: 'opacity:1;transform:scaleX(1)', out: 'opacity:0;transform:scaleX(1)', dur: 1, origin: '0% 50%', linear: true }
};

const q = (t) => Math.round(t / 0.04) * 0.04;

export class Card {
  /**
   * @param {object} o { w, h, theme, T (loop seconds), sample }
   */
  constructor({ w, h, theme, T = 12, sample = false, title = '' }) {
    Object.assign(this, { w, h, theme, T, sample, title });
    this.clearAt = T - 1.3;
    this.kf = new Map();
    this.css = [];
    this.parts = [];
    this.chars = { 400: new Set(), 700: new Set() };
  }

  add(...s) { this.parts.push(...s.flat().filter(Boolean)); return this; }

  /** Returns class names for an element that builds at `start` seconds. */
  anim(kind, start, o = {}) {
    const K = KINDS[kind];
    const T = this.T;
    const dur = o.dur ?? K.dur;
    const s = Math.min(q(start), this.clearAt - 0.5);
    const c = o.clear ?? this.clearAt;
    const cd = o.cd ?? 0.4;
    const key = [kind, s.toFixed(2), dur.toFixed(2), c.toFixed(2), cd].join('|');
    if (!this.kf.has(key)) {
      const pct = (t) => `${Math.min(100, (t / T) * 100).toFixed(2)}%`;
      const ease = K.linear ? 'linear' : 'cubic-bezier(.2,.8,.3,1)';
      const fr = [[0, K.from], [s, K.from]];
      if (K.peak) fr.push([s + dur * 0.6, K.peak]);
      fr.push([Math.min(s + dur, c - 0.05), K.to], [c, K.to], [c + cd, K.out], [T, K.out]);
      const body = fr.map(([t, css]) => `${pct(t)}{${css};animation-timing-function:${ease}}`).join('');
      const id = this.kf.size;
      this.kf.set(key, { id, body, origin: K.origin });
    }
    return `an a${this.kf.get(key).id}`;
  }

  /** Header name squares: random colour, light up, sweep, back to random. */
  ignite(start, sweep) {
    const T = this.T;
    const key = `ig|${q(start).toFixed(2)}|${q(sweep).toFixed(2)}`;
    if (!this.kf.has(key)) {
      const L = this.theme.levels[3];
      const pct = (t) => `${((t / T) * 100).toFixed(2)}%`;
      const c = this.clearAt;
      const fr = [
        [0, 'var(--r)'], [q(start), 'var(--r)'], [q(start) + 0.25, L],
        [q(sweep), L], [q(sweep) + 0.2, this.theme.glow], [q(sweep) + 0.7, L],
        [c, L], [c + 0.5, 'var(--r)'], [T, 'var(--r)']
      ];
      const body = fr.map(([t, f]) => `${pct(t)}{fill:${f}}`).join('');
      this.kf.set(key, { id: this.kf.size, body, origin: '50% 50%' });
    }
    return `an a${this.kf.get(key).id}`;
  }

  /** text element (also records the characters for font subsetting). */
  text(x, y, str, { size = 14, weight = 400, fill, cls = '', anchor = 'start', extra = '' } = {}) {
    const s = String(str);
    for (const ch of s) this.chars[weight === 700 ? 700 : 400].add(ch);
    const f = fill ? ` fill="${fill}"` : '';
    const a = anchor !== 'start' ? ` text-anchor="${anchor}"` : '';
    return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}"${f}${a} class="t ${cls}"${extra ? ' ' + extra : ''}>${esc(s)}</text>`;
  }

  /** Small "● name  command" label in the top-left, like a terminal tab. */
  label(name, cmd) {
    const t = this.theme;
    return [
      `<rect x="26" y="25" width="9" height="9" rx="2" class="l3"/>`,
      this.text(44, 34, name, { size: 13, weight: 700, cls: 'x' }),
      this.text(44 + (name.length + 2) * 13 * CHAR_W, 34, cmd, { size: 12, cls: 'm' })
    ];
  }

  sampleBadge() {
    if (!this.sample) return '';
    const label = 'Sample data';
    const w = label.length * 7.2 + 18;
    return [
      `<rect x="${this.w - w - 22}" y="19" width="${w}" height="22" rx="6" class="bd"/>`,
      this.text(this.w - 22 - w / 2, 34, label, { size: 12, cls: 'm', anchor: 'middle' })
    ];
  }

  async build() {
    const { w, h, theme: t, T } = this;
    let fonts = '';
    for (const wt of [400, 700]) {
      const chars = [...this.chars[wt]].join('');
      if (!chars) continue;
      const buf = await subsetFont(await fontFile(wt), chars + ' ', { targetFormat: 'woff2' });
      fonts += `@font-face{font-family:JBM;font-weight:${wt};src:url(data:font/woff2;base64,${buf.toString('base64')}) format('woff2')}`;
    }
    const levels = t.levels.map((c, i) => `.l${i}{fill:${c}}`).join('');
    const anims = [...this.kf.values()]
      .map((k) => `@keyframes k${k.id}{${k.body}}.a${k.id}{animation:k${k.id} ${T}s infinite both;transform-box:fill-box;transform-origin:${k.origin}}`)
      .join('');
    const css = `${fonts}.t{font-family:JBM,'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace}.x{fill:${t.text}}.m{fill:${t.muted}}.bd{fill:none;stroke:${t.border};stroke-width:1}${levels}${this.css.join('')}${anims}@media (prefers-reduced-motion:reduce){.an{animation:none!important}}`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(this.title)}"><title>${esc(this.title)}</title><style>${css}</style><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="14" fill="${t.card}" stroke="${t.border}"/>${this.parts.join('')}</svg>\n`;
  }
}

// ---- colour helpers ----
const hex2 = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, f) => {
  const A = hex2(a), B = hex2(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * f).toString(16).padStart(2, '0')).join('');
};
export const lum = (h) => { const [r, g, b] = hex2(h); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; };

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
