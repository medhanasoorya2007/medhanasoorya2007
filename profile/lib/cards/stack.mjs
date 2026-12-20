import { Card, CHAR_W } from '../card.mjs';
import { getIcon, drawIcon } from '../icons.mjs';

export default function stack({ cfg, theme }) {
  const W = 1280, PER = 8, PAD = 28;
  const rows = Math.ceil(cfg.stack.length / PER);
  const TILE = 124, GAP = (W - PAD * 2 - PER * TILE) / (PER - 1);
  const H = 70 + rows * TILE + (rows - 1) * GAP + PAD;
  const c = new Card({ w: W, h: H, theme, T: 12, title: 'Tech stack' });
  c.add(c.label('stack', 'ls ~/stack'));
  cfg.stack.forEach((name, i) => {
    const col = i % PER, row = Math.floor(i / PER);
    const x = PAD + col * (TILE + GAP), y = 62 + row * (TILE + GAP);
    const icon = getIcon(name, theme, cfg.logoColors);
    const size = name.length > 10 ? 11 : 13;
    c.add(`<g class="${c.anim('flip', 0.5 + i * 0.17)}">` +
      `<rect x="${x}" y="${y}" width="${TILE}" height="${TILE}" rx="14" class="l0" stroke="${theme.border}"/>` +
      drawIcon(icon, x + TILE / 2, y + 48, 46, theme) +
      c.text(x + TILE / 2, y + TILE - 20, name, { size, cls: 'x', anchor: 'middle' }) +
      `</g>`);
  });
  return { name: 'stack', card: c, alt: 'Tech stack: ' + cfg.stack.join(', '), width: '100%' };
}
