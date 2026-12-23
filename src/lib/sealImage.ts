// 社印の写真・画像を、帳票に載せるPNGに変換する(ブラウザで実行)
const WORK = 900; // 処理するときの長辺
const OUT = 360; // 保存するときの長辺(印刷で約22mm)
const GRID = 8;

export async function makeSeal(file: Blob, removeBg: boolean): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, WORK / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * k));
  const h = Math.max(1, Math.round(bmp.height * k));
  const cv = canvas(w, h);
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const img = ctx.getImageData(0, 0, w, h);
  let clear = 0;
  for (let i = 3; i < img.data.length; i += 4) if (img.data[i] < 128) clear++;
  const already = clear > w * h * 0.05; // もともと背景が透明
  if (removeBg && !already) {
    cutPaper(img.data, w, h);
    keepMain(img.data, w, h);
    ctx.putImageData(img, 0, 0);
  }
  const box = removeBg || already ? inkBox(img.data, w, h) : { x: 0, y: 0, w, h };
  if (!box) throw new Error("印影が見つかりませんでした。白い紙に押した印影を、大きめに写してください");
  const s = Math.min(1, OUT / Math.max(box.w, box.h));
  const out = canvas(Math.max(1, Math.round(box.w * s)), Math.max(1, Math.round(box.h * s)));
  const o = out.getContext("2d")!;
  o.imageSmoothingQuality = "high";
  o.drawImage(cv, box.x, box.y, box.w, box.h, 0, 0, out.width, out.height);
  return out.toDataURL("image/png");
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

// 紙の色を場所ごとに見積もり(影やムラ対策)、紙との差が小さいところを透明にする
function cutPaper(d: Uint8ClampedArray, w: number, h: number) {
  const cell = (x0: number, x1: number, y0: number, y1: number) => {
    const px: [number, number, number, number][] = [];
    const step = Math.max(1, Math.floor(Math.sqrt(((x1 - x0) * (y1 - y0)) / 1500)));
    for (let y = y0; y < y1; y += step)
      for (let x = x0; x < x1; x += step) {
        const i = (y * w + x) * 4;
        // 赤い印影は緑・青が暗いので、いちばん暗い色で並べる
        px.push([Math.min(d[i], d[i + 1], d[i + 2]), d[i], d[i + 1], d[i + 2]]);
      }
    px.sort((a, b) => a[0] - b[0]);
    return px[Math.floor((px.length - 1) * 0.85)] ?? [255, 255, 255, 255];
  };
  const grid: number[][] = [];
  for (let gy = 0; gy < GRID; gy++)
    for (let gx = 0; gx < GRID; gx++) {
      const c = cell(Math.floor((gx * w) / GRID), Math.ceil(((gx + 1) * w) / GRID), Math.floor((gy * h) / GRID), Math.ceil(((gy + 1) * h) / GRID));
      grid.push(c);
    }
  // となりより急に暗いマスは、ほぼ印影だけなので、となりの紙の色を使う(ゆるやかに暗いマスは影)
  for (let pass = 0; pass < GRID; pass++) {
    const prev = grid.slice();
    for (let gy = 0; gy < GRID; gy++)
      for (let gx = 0; gx < GRID; gx++) {
        let best = prev[gy * GRID + gx];
        for (const [nx, ny] of [[gx - 1, gy], [gx + 1, gy], [gx, gy - 1], [gx, gy + 1]])
          if (nx >= 0 && ny >= 0 && nx < GRID && ny < GRID && prev[ny * GRID + nx][0] > best[0]) best = prev[ny * GRID + nx];
        if (prev[gy * GRID + gx][0] < best[0] * 0.65) grid[gy * GRID + gx] = best;
      }
  }
  const at = (x: number, y: number, ch: number) => {
    const fx = Math.min(GRID - 1, Math.max(0, (x / w) * GRID - 0.5));
    const fy = Math.min(GRID - 1, Math.max(0, (y / h) * GRID - 0.5));
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(GRID - 1, x0 + 1);
    const y1 = Math.min(GRID - 1, y0 + 1);
    const tx = fx - x0;
    const ty = fy - y0;
    const g = (a: number, b: number) => grid[b * GRID + a][ch];
    return (g(x0, y0) * (1 - tx) + g(x1, y0) * tx) * (1 - ty) + (g(x0, y1) * (1 - tx) + g(x1, y1) * tx) * ty;
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const n = [0, 1, 2].map((c) => Math.min(1, d[i + c] / Math.max(1, at(x, y, c + 1))));
      const t = Math.min(1, Math.max(0, (1 - Math.min(n[0], n[1], n[2]) - 0.18) / 0.27));
      const a = t * t * (3 - 2 * t);
      // 透けた分の紙の白を取り除いて、インクの色に戻す
      for (let c = 0; c < 3; c++) d[i + c] = a > 0 ? Math.max(0, (n[c] - (1 - a)) / a) * 255 : 255;
      d[i + 3] = a * 255;
    }
}

// いちばん大きなインクのかたまり(印影)だけを残し、離れたゴミや影を消す
function keepMain(d: Uint8ClampedArray, w: number, h: number) {
  const size = Math.max(4, Math.round(Math.max(w, h) / 60));
  const cw = Math.ceil(w / size);
  const ch = Math.ceil(h / size);
  const ink = new Array<number>(cw * ch).fill(0);
  const cellOf = (x: number, y: number) => Math.floor(y / size) * cw + Math.floor(x / size);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 100) ink[cellOf(x, y)]++;
  const group = new Array<number>(cw * ch).fill(-1);
  const min = size * size * 0.04;
  let best = -1;
  let bestInk = 0;
  for (let s = 0; s < ink.length; s++) {
    if (group[s] >= 0 || ink[s] < min) continue;
    const stack = [s];
    group[s] = s;
    let sum = 0;
    while (stack.length) {
      const c = stack.pop()!;
      sum += ink[c];
      const cx = c % cw;
      const cy = Math.floor(c / cw);
      // 文字と枠のすき間をまたげるように、3マス先までをひとかたまりとみなす
      for (let y = Math.max(0, cy - 3); y <= Math.min(ch - 1, cy + 3); y++)
        for (let x = Math.max(0, cx - 3); x <= Math.min(cw - 1, cx + 3); x++) {
          const n = y * cw + x;
          if (group[n] < 0 && ink[n] >= min) {
            group[n] = s;
            stack.push(n);
          }
        }
    }
    if (sum > bestInk) {
      best = s;
      bestInk = sum;
    }
  }
  // かたまりのとなりのマスまでは残す(線のふちが欠けないように)
  const keep = new Set<number>();
  group.forEach((g, c) => {
    if (g !== best || best < 0) return;
    for (let y = -1; y <= 1; y++)
      for (let x = -1; x <= 1; x++) if ((c % cw) + x >= 0 && (c % cw) + x < cw) keep.add(c + y * cw + x);
  });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!keep.has(cellOf(x, y))) d[(y * w + x) * 4 + 3] = 0;
}

// 印影のある範囲。細かいゴミは無視する
function inkBox(d: Uint8ClampedArray, w: number, h: number) {
  const cols = new Array<number>(w).fill(0);
  const rows = new Array<number>(h).fill(0);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 100) {
        cols[x]++;
        rows[y]++;
      }
  const range = (a: number[], min: number) => [a.findIndex((v) => v >= min), a.findLastIndex((v) => v >= min)];
  const [x0, x1] = range(cols, Math.max(2, h * 0.008));
  const [y0, y1] = range(rows, Math.max(2, w * 0.008));
  if (x0 < 0 || y0 < 0 || x1 - x0 < 8 || y1 - y0 < 8) return null;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}
