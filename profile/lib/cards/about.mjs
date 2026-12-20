import { createHash } from 'node:crypto';
import { Card, CHAR_W, clip } from '../card.mjs';

export default function about({ cfg, theme }) {
  const W = 1280, STEP = 44, n = cfg.about.length;
  const H = 84 + n * STEP + 14;
  const c = new Card({ w: W, h: H, theme, T: 12, title: 'About, as a git log' });
  c.css.push(`.h{fill:${theme.levels[3]}}`);
  c.add(c.label('about', 'git log --graph'));
  const y0 = 86, LX = 48;
  // branch line draws down as commits appear
  c.add(`<rect x="${LX - 1.5}" y="${y0}" width="3" height="${(n - 1) * STEP}" rx="1.5" class="l2 ${c.anim('growY', 0.7, { dur: (n - 1) * 0.75 })}"/>`);
  cfg.about.forEach((e, i) => {
    const y = y0 + i * STEP;
    const t = 0.7 + i * 0.75;
    const hash = createHash('sha1').update(e.msg).digest('hex').slice(0, 7);
    const head = i === 0;
    const hx = 82;
    c.add(`<rect x="${LX - 6}" y="${y - 6}" width="12" height="12" rx="3" class="${head ? 'l4' : 'l3'} ${c.anim('pop', t)}"/>`);
    const parts = [];
    parts.push(c.text(hx, y + 5, hash, { size: 14, cls: 'h' }));
    let mx = hx + 7 * 14 * CHAR_W + 14;
    if (head) {
      parts.push(c.text(mx, y + 5, '(HEAD -> main)', { size: 14, weight: 700, cls: 'h' }));
      mx += 14 * 14 * CHAR_W + 14;
    }
    const maxChars = Math.floor((W - mx - 150) / (14 * CHAR_W));
    parts.push(c.text(mx, y + 5, clip(e.msg, maxChars), { size: 14, cls: 'x' }));
    parts.push(c.text(W - 32, y + 5, e.when, { size: 13, cls: 'm', anchor: 'end' }));
    c.add(`<g class="${c.anim('slide', t + 0.1)}">${parts.join('')}</g>`);
  });
  return { name: 'about', card: c, alt: 'About me as a git log: ' + cfg.about.map((e) => `${e.msg} (${e.when})`).join('; '), width: '100%' };
}
