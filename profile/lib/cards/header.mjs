import { Card, mix, rng, wrap } from '../card.mjs';
import { pixelText } from '../pixelfont.mjs';

export default function header({ cfg, theme, mode, photo }) {
  const W = 1280, H = 420;
  const c = new Card({ w: W, h: H, theme, T: 12, title: `${cfg.name} - ${cfg.role}` });
  const rand = rng(40);
  const L = theme.levels;

  // 7 shades of the accent, weakest to strongest
  const shades = Array.from({ length: 7 }, (_, i) => mix(L[1], L[4], i / 6));
  c.css.push(shades.map((s, i) => `.s${i}{fill:${s}}`).join(''));

  // ---- photo: 40x40 grid ----
  const P = 9, SQ = 7, X0 = 30, Y0 = 30, N = photo.n;
  c.add(`<defs><pattern id="e1" width="${P}" height="${P}" patternUnits="userSpaceOnUse"><rect width="${SQ}" height="${SQ}" rx="1.6" class="l0"/></pattern></defs>`);
  c.add(`<rect x="${X0}" y="${Y0}" width="${N * P}" height="${N * P}" fill="url(#e1)"/>`);
  const face = [];
  photo.cells.forEach((cell, i) => {
    if (cell.bg) return;
    const x = i % N, y = Math.floor(i / N);
    const strength = mode === 'dark' ? cell.v : 1 - cell.v;
    const shade = Math.round(strength * 6);
    const start = 0.25 + ((x + y) / (2 * N - 2)) * 2.2 + rand() * 0.12;
    face.push(`<rect x="${X0 + x * P}" y="${Y0 + y * P}" width="${SQ}" height="${SQ}" rx="1.6" class="${c.anim('pop', start)} s${shade}"/>`);
  });
  c.add(`<g>${face.join('')}</g>`);

  // ---- name: 5x7 pixel font on a contribution-style grid ----
  const name = pixelText(cfg.shortName.slice(0, 8));
  const GX = 470, GY = 42, availW = W - GX - 34, ROWS = 9;
  const p = Math.min(26, Math.floor(availW / (name.cols + 2)));
  const sq = p - 4;
  const gridCols = Math.floor(availW / p);
  const offC = Math.floor((gridCols - name.cols) / 2);
  const lit = new Map(name.cells.map(([cx, cy]) => [`${cx + offC},${cy + 1}`, cx]));
  c.add(`<defs><pattern id="e2" width="${p}" height="${p}" patternUnits="userSpaceOnUse"><rect width="${sq}" height="${sq}" rx="${Math.max(2, sq / 6)}" class="l0"/></pattern></defs>`);
  c.add(`<rect x="${GX}" y="${GY}" width="${gridCols * p}" height="${ROWS * p}" fill="url(#e2)"/>`);
  const noise = [], word = [];
  for (let r = 0; r < ROWS; r++) {
    for (let k = 0; k < gridCols; k++) {
      const key = `${k},${r}`;
      const x = GX + k * p, y = GY + r * p;
      const dice = rand();
      if (lit.has(key)) {
        const cx = lit.get(key);
        const frac = cx / Math.max(1, name.cols - 1);
        const rc = L[dice < 0.55 ? 0 : dice < 0.9 ? 1 : 2];
        word.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="${Math.max(2, sq / 6)}" class="${c.ignite(1.1 + frac * 3.2, 5.2 + frac * 2.4)}" style="--r:${rc}" fill="${L[3]}"/>`);
      } else if (dice > 0.7) {
        noise.push(`<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="${Math.max(2, sq / 6)}" class="l1"/>`);
      }
    }
  }
  c.add(`<g>${noise.join('')}</g>`, `<g>${word.join('')}</g>`);

  // ---- role + location ----
  let y = GY + ROWS * p + 44;
  wrap(cfg.role, Math.floor(availW / (19 * 0.6))).forEach((line, i) => {
    c.add(c.text(GX + 2, y + i * 28, line, { size: 19, weight: 700, cls: `x ${c.anim('slide', 1.0 + i * 0.2)}` }));
  });
  y += 28 * wrap(cfg.role, Math.floor(availW / (19 * 0.6))).length + 8;
  if (cfg.location) {
    c.add(`<rect x="${GX + 2}" y="${y - 10}" width="10" height="10" rx="2.5" class="l3 ${c.anim('pop', 1.5)}"/>`);
    c.add(c.text(GX + 22, y, cfg.location, { size: 15, cls: `m ${c.anim('slide', 1.6)}` }));
  }
  return { name: 'header', card: c, alt: `${cfg.name} - ${cfg.role}`, width: '100%' };
}
