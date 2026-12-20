import { Card, CHAR_W, wrap, clip } from '../card.mjs';

export function projectsHeading({ cfg, theme }) {
  const c = new Card({ w: 1280, h: 96, theme, T: 12, title: 'Projects' });
  c.add(c.label('projects', 'ls ~/projects'));
  const n = cfg.projects.length;
  c.add(c.text(28, 74, `${n} selected repositories`, { size: 16, weight: 700, cls: `x ${c.anim('slide', 0.4)}` }));
  // a row of squares that fills left to right
  const cols = 14;
  for (let i = 0; i < cols; i++) {
    c.add(`<rect x="${1280 - 28 - (cols - i) * 18}" y="58" width="13" height="13" rx="3" class="l${1 + (i % 4)} ${c.anim('pop', 0.5 + i * 0.12)}"/>`);
  }
  return { name: 'projects-heading', card: c, alt: 'Projects', width: '100%' };
}

export function projectCard({ theme, project, index }) {
  const W = 630, H = 196;
  const c = new Card({ w: W, h: H, theme, T: 12 + (index % 2), title: `Repository ${project.name}` });
  const L = theme.levels;
  const t0 = 0.4 + (index % 2) * 0.15;
  const palette = [L[4], L[3], L[2], theme.extra[0], theme.extra[1]];
  let hash = 0;
  for (const ch of project.language) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  c.add(`<rect x="28" y="28" width="16" height="16" rx="4" class="l3 ${c.anim('pop', t0)}"/>`);
  c.add(`<rect x="32" y="32" width="8" height="8" rx="2" class="l1 ${c.anim('pop', t0 + 0.15)}"/>`);
  c.add(c.text(56, 42, clip(project.name, 36), { size: 19, weight: 700, cls: `x ${c.anim('slide', t0 + 0.1)}` }));
  wrap(project.description, Math.floor((W - 60) / (14 * CHAR_W))).slice(0, 2).forEach((line, i) => {
    c.add(c.text(30, 82 + i * 24, line, { size: 14, cls: `m ${c.anim('slide', t0 + 0.4 + i * 0.2)}` }));
  });
  let x = 30;
  const y = H - 38;
  let at = t0 + 0.9;
  if (project.language) {
    c.add(`<g class="${c.anim('pop', at)}"><rect x="${x}" y="${y - 11}" width="13" height="13" rx="3" fill="${palette[hash % palette.length]}"/></g>`);
    c.add(c.text(x + 22, y, project.language, { size: 13, cls: `x ${c.anim('fade', at)}` }));
    x += 22 + project.language.length * 13 * CHAR_W + 22;
  }
  for (const tag of project.tags.slice(0, 3)) {
    const w = tag.length * 12 * CHAR_W + 22;
    at += 0.25;
    c.add(`<g class="${c.anim('pop', at)}"><rect x="${x}" y="${y - 17}" width="${w}" height="26" rx="6" class="l0" stroke="${theme.border}"/>` +
      c.text(x + w / 2, y, tag, { size: 12, cls: 'm', anchor: 'middle' }) + '</g>');
    x += w + 8;
  }
  return { name: `project-${index + 1}`, card: c, alt: `${project.name}: ${project.description}`, width: '49%', href: project.url };
}

export function moreCard({ cfg, theme, index }) {
  const W = 630, H = 196;
  const c = new Card({ w: W, h: H, theme, T: 12, title: 'All repositories' });
  const t0 = 0.6;
  c.add(c.text(W / 2, 92, 'See all repositories', { size: 19, weight: 700, cls: `x ${c.anim('slide', t0)}`, anchor: 'middle' }));
  c.add(c.text(W / 2, 120, `github.com/${cfg.username}`, { size: 14, cls: `h ${c.anim('slide', t0 + 0.2)}`, anchor: 'middle' }));
  c.css.push(`.h{fill:${theme.levels[3]}}`);
  for (let i = 0; i < 12; i++) {
    c.add(`<rect x="${W / 2 - 108 + i * 18}" y="150" width="13" height="13" rx="3" class="l${1 + (i % 4)} ${c.anim('pop', t0 + 0.4 + i * 0.1)}"/>`);
  }
  return { name: `project-${index + 1}`, card: c, alt: 'See all repositories on GitHub', width: '49%', href: `https://github.com/${cfg.username}?tab=repositories` };
}
