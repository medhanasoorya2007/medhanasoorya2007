import * as si from 'simple-icons';
import { lum } from './card.mjs';

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const index = new Map();
for (const v of Object.values(si)) {
  if (v && v.title && v.path) { index.set(norm(v.title), v); index.set(norm(v.slug), v); }
}

// Simple line icons (24x24, stroke) for anything simple-icons doesn't have.
const LINE = {
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7.5 10.5v6M7.5 7.5v.01M11.5 16.5v-6M11.5 13a2.8 2.8 0 0 1 5.6 0v3.5"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7.5 12 13.5l8.5-6"/>',
  code: '<path d="M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5M13.5 5l-3 14"/>'
};

/** Returns { kind:'brand', path, color } or { kind:'line', body } */
export function getIcon(name, theme, mode = 'brand') {
  const key = norm(name);
  const brand = index.get(key);
  if (brand) {
    let color = '#' + brand.hex;
    const l = lum(color);
    if (mode === 'theme') color = theme.levels[3];
    else if ((lum(theme.card) < 0.5 && l < 0.28) || (lum(theme.card) >= 0.5 && l > 0.9)) color = theme.text;
    return { kind: 'brand', path: brand.path, color };
  }
  return { kind: 'line', body: LINE[key] ?? LINE.code };
}

/** Draw an icon centred at cx,cy with the given size. */
export function drawIcon(icon, cx, cy, size, theme) {
  const x = cx - size / 2, y = cy - size / 2, s = size / 24;
  if (icon.kind === 'brand') {
    return `<path d="${icon.path}" fill="${icon.color}" transform="translate(${x} ${y}) scale(${s})"/>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${theme.text}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icon.body}</g>`;
}
