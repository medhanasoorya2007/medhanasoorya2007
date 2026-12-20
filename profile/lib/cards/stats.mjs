import { Card } from '../card.mjs';

const ITEMS = [
  ['commits', 'commits'], ['pullRequests', 'PRs'], ['issues', 'issues'], ['stars', 'stars'], ['repos', 'repos']
];

export default function stats({ theme, data }) {
  const W = 630, H = 400, MAXB = 10, BH = 20, PITCH = 24, BW = 64;
  const c = new Card({ w: W, h: H, theme, T: 12, sample: data.sample, title: 'GitHub stats' });
  c.add(c.label('stats', 'git shortlog'), c.sampleBadge());
  const vals = ITEMS.map(([k]) => data.stats[k] ?? 0);
  const maxV = Math.max(...vals, 1);
  const base = H - 62;
  const slot = (W - 48) / ITEMS.length;
  ITEMS.forEach(([, label], t) => {
    const v = vals[t];
    // log scale so small numbers still show
    const n = v <= 0 ? 0 : Math.max(1, Math.round((Math.log(v + 1) / Math.log(maxV + 1)) * MAXB));
    const cx = 24 + slot * t + slot / 2;
    const t0 = 0.6 + t * 0.4;
    for (let i = 0; i < n; i++) {
      const lvl = 1 + Math.min(3, Math.floor((i / Math.max(1, MAXB - 1)) * 4));
      c.add(`<rect x="${cx - BW / 2}" y="${base - (i + 1) * PITCH + (PITCH - BH)}" width="${BW}" height="${BH}" rx="4" class="l${lvl} ${c.anim('drop', t0 + i * 0.1)}"/>`);
    }
    const top = base - n * PITCH + (PITCH - BH);
    c.add(c.text(cx, top - 12, String(v), { size: 20, weight: 700, cls: `x ${c.anim('fade', t0 + n * 0.1 + 0.1)}`, anchor: 'middle' }));
    c.add(c.text(cx, H - 30, label, { size: 13, cls: 'm', anchor: 'middle' }));
  });
  c.add(`<rect x="24" y="${base + 6}" width="${W - 48}" height="2" rx="1" class="l1"/>`);
  return { name: 'stats', card: c, alt: 'GitHub stats: ' + ITEMS.map(([k, l], i) => `${vals[i]} ${l}`).join(', '), width: '49%' };
}
