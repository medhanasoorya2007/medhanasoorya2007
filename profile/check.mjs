import fs from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const ROOT = new URL('../', import.meta.url);
const dir = new URL('profile/cards/', ROOT);
const pngDir = process.argv.includes('--png') ? process.argv[process.argv.indexOf('--png') + 1] : null;
if (pngDir) await fs.mkdir(pngDir, { recursive: true });

const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.svg')).sort();
let bad = 0;
const fail = (f, msg) => { bad++; console.log(`FAIL ${f}: ${msg}`); };

for (const f of files) {
  const svg = await fs.readFile(new URL(f, dir), 'utf8');
  // 1. well-formed XML (xmllint when available) and renders
  try { execFileSync('xmllint', ['--noout', new URL(f, dir).pathname], { stdio: 'pipe' }); }
  catch (e) { if (e.code !== 'ENOENT') fail(f, 'not well-formed XML: ' + String(e.stderr).split('\n')[0]); }
  try {
    const img = sharp(Buffer.from(svg), { density: 72 });
    const meta = await img.metadata();
    if (!meta.width || !meta.height) fail(f, 'no size');
    if (pngDir) await img.png().toFile(`${pngDir}/${f.replace('.svg', '.png')}`);
  } catch (e) { fail(f, 'does not render: ' + e.message); }
  // 2. GitHub rules: no scripts, no external files, no hover, animation only via CSS keyframes
  if (/<script|<foreignObject|\son[a-z]+\s*=/i.test(svg)) fail(f, 'contains script or event handler');
  if (/(href|src)\s*=\s*["'](?!data:|#)/i.test(svg) || /url\(\s*["']?https?:/i.test(svg) || /@import/.test(svg)) fail(f, 'references an outside file');
  if (/:hover/.test(svg)) fail(f, 'uses hover');
  if (/<animate|<set\b/.test(svg)) fail(f, 'uses SMIL instead of CSS keyframes');
  if (!/@keyframes/.test(svg)) fail(f, 'no animation');
  if (!/prefers-reduced-motion/.test(svg)) fail(f, 'no reduced-motion rule');
  if (!/font\/woff2;base64/.test(svg)) fail(f, 'font not embedded');
  const kb = Buffer.byteLength(svg) / 1024;
  if (kb > 600) fail(f, `large file (${kb.toFixed(0)} KB)`);
  const loop = /animation:k\d+ ([\d.]+)s/.exec(svg);
  if (loop && (loop[1] < 10 || loop[1] > 14)) fail(f, `loop length ${loop[1]}s is outside 10-14s`);
  console.log(`ok   ${f.padEnd(28)} ${kb.toFixed(0).padStart(4)} KB  loop ${loop ? loop[1] + 's' : '-'}`);
}

// light + dark pairs, and README references
const names = new Set(files.map((f) => f.replace(/-(light|dark)\.svg$/, '')));
for (const n of names) for (const m of ['light', 'dark']) if (!files.includes(`${n}-${m}.svg`)) fail(n, `missing ${m}`);
const readme = await fs.readFile(new URL('README.md', ROOT), 'utf8');
for (const f of files) if (!readme.includes(`profile/cards/${f}`)) fail(f, 'not used in README.md');
for (const img of readme.match(/<img [^>]*>/g) ?? []) if (!/alt="[^"]+"/.test(img)) fail('README.md', 'image without alt text');
console.log(bad ? `\n${bad} problem(s)` : `\nAll ${files.length} SVGs are valid.`);
process.exit(bad ? 1 : 0);
