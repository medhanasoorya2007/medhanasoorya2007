import { Card, clip, CHAR_W } from '../card.mjs';
import { getIcon, drawIcon } from '../icons.mjs';

export default function link({ theme, link, index, cfg }) {
  const W = 296, H = 100;
  const c = new Card({ w: W, h: H, theme, T: 12, title: link.label });
  const t0 = 0.4 + index * 0.25;
  const icon = getIcon(link.type, theme, 'theme');
  const brand = getIcon(link.type, theme, cfg.logoColors);
  c.add(`<g class="${c.anim('pop', t0)}"><rect x="22" y="22" width="56" height="56" rx="12" class="l0" stroke="${theme.border}"/>${drawIcon(brand.kind === 'line' ? icon : brand, 50, 50, 30, theme)}</g>`);
  c.add(c.text(96, 47, link.label, { size: 18, weight: 700, cls: `x ${c.anim('slide', t0 + 0.2)}` }));
  c.add(c.text(96, 69, clip(link.sub, Math.floor((W - 96 - 40) / (12 * CHAR_W))), { size: 12, cls: `m ${c.anim('slide', t0 + 0.35)}` }));
  for (let i = 0; i < 3; i++) c.add(`<rect x="${W - 24 - (3 - i) * 12}" y="${H - 22}" width="8" height="8" rx="2" class="l${1 + i} ${c.anim('pop', t0 + 0.5 + i * 0.15)}"/>`);
  return { name: `link-${link.type}`, card: c, alt: `${link.label}: ${link.sub}`, width: '23%', href: link.url };
}
