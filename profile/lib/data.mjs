import fs from 'node:fs/promises';
import { rng } from './card.mjs';

const DATA = new URL('../data/github.json', import.meta.url);
const iso = (d) => d.toISOString().slice(0, 10);

export async function loadData() {
  try {
    const d = JSON.parse(await fs.readFile(DATA, 'utf8'));
    return { ...d, sample: false, days: flatten(d.calendar.weeks) };
  } catch {
    return sampleData();
  }
}

function flatten(weeks) {
  return weeks.flat().map((d) => ({ date: d.date, count: d.count, weekday: new Date(d.date + 'T00:00:00Z').getUTCDay() }));
}

/** Clearly-labelled placeholder numbers, used only when nothing has been fetched yet. */
function sampleData() {
  const rand = rng(2007);
  const days = [];
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  for (let i = 364; i >= 0; i--) {
    const d = new Date(end - i * 864e5);
    const r = rand();
    const burst = Math.sin(i / 23) > 0.2 ? 0.25 : 0;
    const count = r < 0.45 - burst ? 0 : Math.floor(rand() * 7) + 1;
    days.push({ date: iso(d), count, weekday: d.getUTCDay() });
  }
  return {
    sample: true,
    stats: { commits: 128, pullRequests: 14, issues: 6, stars: 3, repos: 10 },
    languages: [
      { name: 'JavaScript', size: 46 }, { name: 'CSS', size: 27 }, { name: 'C', size: 12 },
      { name: 'HTML', size: 8 }, { name: 'TypeScript', size: 5 }, { name: 'Python', size: 2 }
    ],
    days
  };
}

/** Lay days out in week columns (Sunday on top), like the GitHub graph. */
export function toGrid(days) {
  const first = days[0].weekday;
  return days.map((d, i) => ({ ...d, col: Math.floor((i + first) / 7), row: d.weekday, i }));
}

export function levelOf(count, max) {
  if (!count) return 0;
  return Math.min(4, Math.max(1, Math.ceil((count / max) * 4)));
}

export function streaks(days) {
  let best = { len: 0, from: -1, to: -1 };
  let run = 0;
  days.forEach((d, i) => {
    if (d.count > 0) {
      run++;
      if (run > best.len) best = { len: run, from: i - run + 1, to: i };
    } else run = 0;
  });
  // current streak: the latest day may still be empty (today), that does not break it
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  let cur = 0, curTo = i;
  while (i >= 0 && days[i].count > 0) { cur++; i--; }
  return {
    longest: best,
    current: { len: cur, from: cur ? i + 1 : -1, to: cur ? curTo : -1 }
  };
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function fmtDate(s, withYear = true) {
  const [y, m, d] = s.split('-').map(Number);
  return `${MON[m - 1]} ${d}${withYear ? ', ' + y : ''}`;
}
export const monthName = (s) => MON[Number(s.slice(5, 7)) - 1];

/** Split 100 squares between languages (largest remainder). */
export function languageSquares(languages, maxNamed = 5) {
  const list = [...languages].filter((l) => l.size > 0).sort((a, b) => b.size - a.size);
  if (!list.length) return [];
  let top = list.slice(0, maxNamed);
  const rest = list.slice(maxNamed).reduce((s, l) => s + l.size, 0);
  if (rest > 0) top.push({ name: 'Other', size: rest });
  const total = top.reduce((s, l) => s + l.size, 0);
  const raw = top.map((l) => (l.size / total) * 100);
  const sq = raw.map(Math.floor);
  let left = 100 - sq.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left-- > 0) sq[i]++; });
  return top.map((l, i) => ({ name: l.name, pct: raw[i], squares: sq[i] }));
}
