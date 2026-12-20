import fs from 'node:fs/promises';
import { loadData } from './lib/data.mjs';
import { photoCells } from './lib/photo.mjs';
import { buildReadme } from './lib/readme.mjs';
import header from './lib/cards/header.mjs';
import about from './lib/cards/about.mjs';
import stack from './lib/cards/stack.mjs';
import stats from './lib/cards/stats.mjs';
import languages from './lib/cards/languages.mjs';
import streak from './lib/cards/streak.mjs';
import { projectsHeading, projectCard, moreCard } from './lib/cards/projects.mjs';
import link from './lib/cards/links.mjs';
import footer from './lib/cards/footer.mjs';

const ROOT = new URL('../', import.meta.url);
const cfg = JSON.parse(await fs.readFile(new URL('profile/config.json', ROOT), 'utf8'));
const data = await loadData();
const photo = await photoCells(cfg, ROOT);
if (photo.placeholder) console.log('! profile/avatar.jpg not found: drawing a placeholder bust instead.');
if (data.sample) console.log('! No fetched data (profile/data/github.json): cards are labelled "Sample data".');

await fs.mkdir(new URL('profile/cards/', ROOT), { recursive: true });
for (const f of await fs.readdir(new URL('profile/cards/', ROOT))) {
  if (f.endsWith('.svg')) await fs.rm(new URL(`profile/cards/${f}`, ROOT));
}

let manifest = [];
for (const mode of ['light', 'dark']) {
  const theme = cfg.theme[mode];
  const ctx = { cfg, theme, mode, data, photo };
  const list = [
    header(ctx), about(ctx), stack(ctx), stats(ctx), languages(ctx), streak(ctx), projectsHeading(ctx),
    ...cfg.projects.map((project, index) => projectCard({ theme, project, index })),
    ...(cfg.projects.length % 2 ? [moreCard({ cfg, theme, index: cfg.projects.length })] : []),
    ...cfg.links.map((l, index) => link({ theme, link: l, index, cfg })),
    footer(ctx)
  ];
  for (const c of list) {
    await fs.writeFile(new URL(`profile/cards/${c.name}-${mode}.svg`, ROOT), await c.card.build());
  }
  manifest = list;
}
await fs.writeFile(new URL('README.md', ROOT), buildReadme(manifest));
console.log(`Rendered ${manifest.length} cards x 2 themes and README.md`);
