import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const ROOT_DIR = fileURLToPath(ROOT);
const TYPES = {
  '.svg': 'image/svg+xml',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json',
};

/** Turns README.md into a page with a light and a dark panel at GitHub's README width. */
export async function previewHtml({ inline = false } = {}) {
  const readme = await fs.readFile(new URL('README.md', ROOT), 'utf8');
  const cache = {};
  const src = async (p) => {
    if (!inline) return '/' + p;
    cache[p] ??=
      'data:image/svg+xml;base64,' +
      (await fs.readFile(new URL(p, ROOT))).toString('base64');
    return cache[p];
  };
  const panel = async (mode) => {
    let html = readme.replace(/<!--[\s\S]*?-->/g, '');
    for (const m of html.match(/<picture>[\s\S]*?<\/picture>/g) ?? []) {
      const img = m.match(/<img [^>]*>/)[0];
      const file =
        mode === 'dark'
          ? m.match(/srcset="([^"]+)"/)[1]
          : img.match(/src="([^"]+)"/)[1];
      html = html.replace(
        m,
        img.replace(/src="[^"]+"/, `src="${await src(file)}"`)
      );
    }
    return html.replace(/<a href/g, '<a target="_blank" rel="noopener" href');
  };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Profile README preview</title>
<style>
body{margin:0;font:14px system-ui,sans-serif;background:#8b949e22;color:#1f2328}
header{position:sticky;top:0;z-index:2;display:flex;gap:16px;align-items:center;padding:10px 20px;background:#fff;border-bottom:1px solid #d0d7de}
select{font:inherit;padding:4px}
.wrap{display:flex;flex-wrap:wrap;gap:24px;justify-content:center;padding:24px}
.panel{box-sizing:border-box;width:var(--w,888px);max-width:100%;padding:24px;border:1px solid #d0d7de;border-radius:8px}
.panel.light{background:#fff}.panel.dark{background:#0d1117;border-color:#30363d}
.panel h2{margin:0 0 12px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8b949e}
.panel p{margin:0 0 16px}.panel img{max-width:100%;height:auto;vertical-align:top}
</style></head><body>
<header><strong>Profile README preview</strong>
<label>README width <select id="w"><option value="888px">888px (repo page)</option><option value="728px">728px (profile page)</option><option value="390px">390px (phone)</option></select></label>
<span>Animations loop every 10-14 s</span></header>
<div class="wrap" id="wrap">
<section class="panel light"><h2>Light</h2>${await panel('light')}</section>
<section class="panel dark"><h2>Dark</h2>${await panel('dark')}</section>
</div>
<script>document.getElementById('w').onchange=e=>document.getElementById('wrap').style.setProperty('--w',e.target.value)</script>
</body></html>`;
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const si = process.argv.indexOf('--static');
  if (si > 0) {
    await fs.writeFile(
      process.argv[si + 1],
      await previewHtml({ inline: true })
    );
    console.log('Wrote', process.argv[si + 1]);
  } else {
    const port = Number(process.env.PORT) || 4173;
    const cardsDir = path.join(ROOT_DIR, 'profile', 'cards') + path.sep;
    http
      .createServer(async (req, res) => {
        try {
          const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
          if (url === '/') {
            res.writeHead(200, { 'Content-Type': TYPES['.html'] });
            return res.end(await previewHtml());
          }
          const file = path.join(ROOT_DIR, url);
          if (!file.startsWith(cardsDir)) {
            res.writeHead(404);
            return res.end('Not found');
          }
          res.writeHead(200, {
            'Content-Type':
              TYPES[path.extname(file)] ?? 'application/octet-stream',
          });
          res.end(await fs.readFile(file));
        } catch {
          res.writeHead(404);
          res.end('Not found');
        }
      })
      .listen(port, () => console.log(`Preview: http://localhost:${port}`));
  }
}
