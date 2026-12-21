import fs from 'node:fs/promises';
import sharp from 'sharp';

const N = 40;

// Stand-in bust (only used when profile/avatar.jpg does not exist yet).
const PLACEHOLDER = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400">
<rect width="400" height="400" fill="#fff"/>
<defs><radialGradient id="g" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#eee"/><stop offset="1" stop-color="#555"/></radialGradient></defs>
<path d="M40 400c8-90 60-120 160-120s152 30 160 120z" fill="url(#g)"/>
<rect x="170" y="230" width="60" height="70" fill="#777"/>
<ellipse cx="200" cy="165" rx="72" ry="88" fill="url(#g)"/>
<path d="M126 150c0-70 40-95 80-95s70 30 68 90c-20-30-50-45-90-42-30 2-45 20-58 47z" fill="#222"/>
</svg>`;

/**
 * Reads the photo, crops to the face area and returns 40x40 cells:
 * { bg: boolean, v: 0..1 brightness } (v is brightness, 1 = brightest).
 */
export async function photoCells(cfg, root) {
  let input;
  let placeholder = false;
  try {
    input = await fs.readFile(new URL(cfg.avatar.path, root));
  } catch {
    input = Buffer.from(PLACEHOLDER);
    placeholder = true;
  }
  const { width, height } = await sharp(input)
    .rotate()
    .toBuffer({ resolveWithObject: true })
    .then((b) => b.info);
  const zoom = Math.max(1, cfg.avatar.zoom ?? 1);
  const side = Math.round(Math.min(width, height) / zoom);
  const left = Math.max(
    0,
    Math.min(
      width - side,
      Math.round((cfg.avatar.focusX ?? 0.5) * width - side / 2)
    )
  );
  const top = Math.max(
    0,
    Math.min(
      height - side,
      Math.round((cfg.avatar.focusY ?? 0.45) * height - side / 2)
    )
  );
  const base = sharp(input)
    .rotate()
    .flatten({ background: '#ffffff' })
    .extract({ left, top, width: side, height: side });
  const toRaw = (pipe) =>
    pipe
      .resize(N, N, { fit: 'fill', kernel: 'lanczos3' })
      .removeAlpha()
      .raw()
      .toBuffer();
  // plain downsample: used to find the background
  const data = await toRaw(base.clone());
  // local-contrast boosted downsample: used for the shading, so dark clothes and hair keep their detail
  const mid = await base
    .clone()
    .resize(N * 4, N * 4, { fit: 'fill', kernel: 'lanczos3' })
    .toBuffer();
  const enh = await toRaw(
    sharp(mid).clahe({ width: N, height: N, maxSlope: 4 })
  );

  const px = (i) => [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  // background colour = median of the border cells
  const border = [];
  for (let k = 0; k < N; k++)
    border.push(px(k), px((N - 1) * N + k), px(k * N), px(k * N + N - 1));
  const med = [0, 1, 2].map(
    (c) =>
      border.map((p) => p[c]).sort((a, b) => a - b)[
        Math.floor(border.length / 2)
      ]
  );

  // flood fill from the edge over cells that look like the background
  const bg = new Array(N * N).fill(false);
  const stack = [];
  const THR = cfg.avatar.bgTolerance ?? 14;
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= N || y >= N) return;
    const i = y * N + x;
    if (bg[i] || dist(px(i), med) > THR) return;
    bg[i] = true;
    stack.push([x, y]);
  };
  for (let k = 0; k < N; k++) {
    push(k, 0);
    push(k, N - 1);
    push(0, k);
    push(N - 1, k);
  }
  while (stack.length) {
    const [x, y] = stack.pop();
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  // brightness of the subject, stretched to use the full range
  const L = Array.from(
    { length: N * N },
    (_, i) =>
      (0.299 * enh[i * 3] + 0.587 * enh[i * 3 + 1] + 0.114 * enh[i * 3 + 2]) /
      255
  );
  const subj = L.filter((_, i) => !bg[i]).sort((a, b) => a - b);
  const lo = subj[Math.floor(subj.length * 0.03)] ?? 0;
  const hi = subj[Math.floor(subj.length * 0.97)] ?? 1;
  const gamma = cfg.avatar.gamma ?? 0.75;
  const cells = L.map((v, i) => ({
    bg: bg[i],
    v: Math.pow(Math.min(1, Math.max(0, (v - lo) / (hi - lo || 1))), gamma),
  }));
  return { n: N, cells, placeholder };
}
