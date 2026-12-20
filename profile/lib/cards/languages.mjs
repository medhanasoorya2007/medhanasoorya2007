import { Card, CHAR_W, clip } from '../card.mjs';
import { languageSquares } from '../data.mjs';

export default function languages({ theme, data }) {
  const W = 630, H = 400, CELL = 26, P = 30;
  const c = new Card({ w: W, h: H, theme, T: 12, sample: data.sample, title: 'Languages' });
  c.add(c.label('languages', 'by code size'), c.sampleBadge());
  const L = theme.levels;
  const palette = [L[4], L[3], L[2], theme.extra[0], theme.extra[1], L[1]];
  const langs = languageSquares(data.languages).map((l, i) => ({ ...l, color: l.name === 'Other' ? theme.muted : palette[i % palette.length] }));
  const GX = 32, GY = 72;
  c.add(`<defs><pattern id="e3" width="${P}" height="${P}" patternUnits="userSpaceOnUse"><rect width="${CELL}" height="${CELL}" rx="5" class="l0"/></pattern></defs>`);
  c.add(`<rect x="${GX}" y="${GY}" width="${P * 10}" height="${P * 10}" fill="url(#e3)"/>`);
  let idx = 0;
  const squares = [];
  for (const l of langs) {
    for (let k = 0; k < l.squares; k++, idx++) {
      const x = idx % 10, y = Math.floor(idx / 10);
      squares.push(`<rect x="${GX + x * P}" y="${GY + y * P}" width="${CELL}" height="${CELL}" rx="5" fill="${l.color}" class="${c.anim('pop', 0.5 + idx * 0.05)}"/>`);
    }
  }
  c.add(`<g>${squares.join('')}</g>`);
  if (!langs.length) c.add(c.text(GX + 150, GY + 150, 'No language data yet', { size: 14, cls: 'm', anchor: 'middle' }));
  const LX = GX + P * 10 + 34;
  langs.forEach((l, i) => {
    const y = 96 + i * 34;
    const pct = (l.pct < 10 ? l.pct.toFixed(1) : Math.round(l.pct)) + '%';
    const nameMax = Math.floor((W - LX - 24 - 52) / (13 * CHAR_W));
    c.add(`<g class="${c.anim('slide', 1 + i * 0.45)}"><rect x="${LX}" y="${y - 11}" width="13" height="13" rx="3" fill="${l.color}"/>` +
      c.text(LX + 22, y, clip(l.name, nameMax), { size: 13, cls: 'x' }) +
      c.text(W - 28, y, pct, { size: 13, cls: 'm', anchor: 'end' }) + '</g>');
  });
  return { name: 'languages', card: c, alt: 'Languages: ' + langs.map((l) => `${l.name} ${Math.round(l.pct)}%`).join(', '), width: '49%' };
}
