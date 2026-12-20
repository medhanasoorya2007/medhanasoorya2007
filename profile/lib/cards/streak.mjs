import { Card } from '../card.mjs';
import { toGrid, levelOf, streaks, fmtDate, monthName } from '../data.mjs';

export default function streak({ theme, data }) {
  const W = 1280, H = 300, P = 17.2, CELL = 13.4;
  const c = new Card({ w: W, h: H, theme, T: 14, sample: data.sample, title: 'Contribution streak' });
  c.add(c.label('streak', 'git log --since="1 year ago"'), c.sampleBadge());
  const days = toGrid(data.days);
  const max = Math.max(1, ...days.map((d) => d.count));
  const GX = 30, GY = 84;
  const cols = days[days.length - 1].col + 1;
  // month labels
  let lastMonth = '';
  days.forEach((d) => {
    const m = monthName(d.date);
    if (d.row === 0 && m !== lastMonth && d.col < cols - 2) { lastMonth = m; c.add(c.text(GX + d.col * P, GY - 12, m, { size: 11, cls: 'm' })); }
  });
  const cells = days.map((d) => {
    const lvl = levelOf(d.count, max);
    return `<rect x="${(GX + d.col * P).toFixed(1)}" y="${GY + d.row * P}" width="${CELL}" height="${CELL}" rx="3" class="${lvl ? 'l' + lvl : 'l0'}${lvl ? ' ' + c.anim('pop', 0.3 + (d.col / cols) * 2.4) : ''}"/>`;
  });
  // empty days stay drawn from the start; active days pop in left to right
  c.add(`<g>${cells.join('')}</g>`);

  // longest streak lights up day by day
  const s = streaks(days);
  const lg = s.longest;
  if (lg.len > 0) {
    const step = Math.min(0.12, 5 / lg.len);
    for (let i = lg.from; i <= lg.to; i++) {
      const d = days[i];
      c.add(`<rect x="${(GX + d.col * P - 1.2).toFixed(1)}" y="${GY + d.row * P - 1.2}" width="${CELL + 2.4}" height="${CELL + 2.4}" rx="4" fill="${theme.levels[4]}" stroke="${theme.text}" stroke-width="1.4" class="${c.anim('pop', 3.6 + (i - lg.from) * step, { dur: 0.3 })}"/>`);
    }
  }
  // legend
  const LY = GY + 7 * P + 26;
  c.add(c.text(GX, LY + 10, 'Less', { size: 11, cls: 'm' }));
  for (let i = 0; i < 5; i++) c.add(`<rect x="${GX + 36 + i * 18}" y="${LY}" width="13" height="13" rx="3" class="l${i}"/>`);
  c.add(c.text(GX + 36 + 5 * 18 + 6, LY + 10, 'More', { size: 11, cls: 'm' }));
  if (lg.len > 0) {
    c.add(`<rect x="${GX + 220}" y="${LY - 1.2}" width="15.4" height="15.4" rx="4" fill="${theme.levels[4]}" stroke="${theme.text}" stroke-width="1.4"/>`);
    c.add(c.text(GX + 244, LY + 10, 'longest streak', { size: 11, cls: 'm' }));
  }

  // numbers beside the graph
  const total = days.reduce((a, d) => a + d.count, 0);
  const range = (a, b) => (a < 0 ? 'no active days' : a === b ? fmtDate(days[a].date) : `${fmtDate(days[a].date)} - ${fmtDate(days[b].date)}`);
  const SX = GX + cols * P + 36;
  const blocks = [
    [String(total), 'total contributions', `${fmtDate(days[0].date)} - ${fmtDate(days[days.length - 1].date)}`],
    [`${s.current.len} days`, 'current streak', range(s.current.from, s.current.to)],
    [`${lg.len} days`, 'longest streak', range(lg.from, lg.to)]
  ];
  blocks.forEach(([big, cap, dates], i) => {
    const y = 76 + i * 72;
    c.add(`<g class="${c.anim('slide', 0.8 + i * 0.5)}">` +
      c.text(SX, y + 24, big, { size: 28, weight: 700, cls: 'x' }) +
      c.text(SX, y + 44, cap, { size: 12, cls: 'h2' }) +
      c.text(SX, y + 60, dates, { size: 11, cls: 'm' }) + '</g>');
  });
  c.css.push(`.h2{fill:${theme.levels[3]}}`);
  return {
    name: 'streak', card: c,
    alt: `Contribution streak: ${total} contributions in the last year, current streak ${s.current.len} days, longest streak ${lg.len} days`,
    width: '100%'
  };
}
