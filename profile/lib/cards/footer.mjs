import { Card, CHAR_W, mix } from '../card.mjs';

export default function footer({ theme }) {
  const W = 1280, H = 150;
  const c = new Card({ w: W, h: H, theme, T: 12, title: 'git push origin main: Everything up-to-date' });
  const cmd = '$ git push origin main';
  const size = 17;
  [...cmd].forEach((ch, i) => {
    if (ch === ' ') return;
    c.add(c.text(36 + i * size * CHAR_W, 50, ch, { size, cls: `${i === 0 ? 'h' : 'x'} ${c.anim('fade', 0.4 + i * 0.05, { dur: 0.05 })}` }));
  });
  c.css.push(`.h{fill:${theme.levels[3]}}`);
  // cursor block
  c.add(`<rect x="${36 + cmd.length * size * CHAR_W + 2}" y="36" width="10" height="17" rx="2" class="l3 ${c.anim('fade', 0.3, { dur: 0.1 })}"/>`);
  // progress bar of squares
  const N = 48, P = 24, X0 = 36, Y = 74;
  for (let i = 0; i < N; i++) {
    c.add(`<rect x="${X0 + i * P}" y="${Y}" width="19" height="19" rx="4" class="l0"/>`);
    const lvl = 1 + Math.min(3, Math.floor((i / N) * 4));
    c.add(`<rect x="${X0 + i * P}" y="${Y}" width="19" height="19" rx="4" class="l${lvl} ${c.anim('pop', 1.9 + i * 0.07)}"/>`);
  }
  const done = 1.9 + N * 0.07 + 0.3;
  c.add(`<rect x="36" y="114" width="12" height="12" rx="3" class="l4 ${c.anim('pop', done)}"/>`);
  c.add(c.text(58, 125, 'Everything up-to-date', { size: 15, weight: 700, cls: `x ${c.anim('slide', done + 0.1)}` }));
  return { name: 'footer', card: c, alt: 'git push origin main. Everything up-to-date', width: '100%' };
}
