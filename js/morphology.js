/* morphology.js | FITUR PILIHAN (NPM[9] = 2): Morfologi citra
   Erosion, Dilation, Opening, Closing dengan SE: square, rectangle, cross, diamond, line */

// Structuring element sebagai daftar offset [dx, dy] terhadap titik pusat
function makeSE(type, n) {
  const r = n >> 1;
  let w = r, h = r;
  if (type === 'rectangle') { w = r + 1; h = 1; } // lebar n+2, tinggi 3
  if (type === 'line') h = 0;                     // garis horizontal sepanjang n
  const pts = [];
  for (let dy = -h; dy <= h; dy++)
    for (let dx = -w; dx <= w; dx++) {
      const ok = type === 'cross' ? dx === 0 || dy === 0
        : type === 'diamond' ? Math.abs(dx) + Math.abs(dy) <= r : true;
      if (ok) pts.push([dx, dy]);
    }
  return { pts, w: 2 * w + 1, h: 2 * h + 1 };
}

function seText(se) {
  const on = new Set(se.pts.map((q) => q.join())), a = se.w >> 1, b = se.h >> 1;
  let s = '';
  for (let dy = -b; dy <= b; dy++) { for (let dx = -a; dx <= a; dx++) s += on.has(dx + ',' + dy) ? '1 ' : '0 '; s += '\n'; }
  return s;
}

// er = true: erosi (semua posisi SE harus 1, di luar citra dianggap 0)
// er = false: dilasi (minimal satu posisi SE bernilai 1)
function morph(m, w, h, pts, er) {
  const o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let ok = er;
      for (const [dx, dy] of pts) {
        const u = x + dx, v = y + dy, on = u >= 0 && u < w && v >= 0 && v < h && m[v * w + u] === 1;
        if (er && !on) { ok = false; break; }
        if (!er && on) { ok = true; break; }
      }
      o[y * w + x] = ok ? 1 : 0;
    }
  }
  return o;
}

function maskImg(m, w, h) {
  const o = new ImageData(w, h);
  for (let i = 0; i < m.length; i++) { const v = m[i] ? 255 : 0; o.data[i * 4] = o.data[i * 4 + 1] = o.data[i * 4 + 2] = v; o.data[i * 4 + 3] = 255; }
  return o;
}

function morphOp(A, p, which) {
  const w = A.width, h = A.height, g = gray(A).data, m = new Uint8Array(w * h);
  for (let i = 0; i < m.length; i++) m[i] = g[i * 4] > p.T ? 1 : 0; // objek = putih
  const se = makeSE(p.se, Number(p.n)), P = se.pts;
  const E = (x) => morph(x, w, h, P, true), D = (x) => morph(x, w, h, P, false);
  const R = { Erosion: () => E(m), Dilation: () => D(m), Opening: () => D(E(m)), Closing: () => E(D(m)) };
  const info = `SE ${p.se} ${se.w}x${se.h} (${P.length} elemen aktif):\n${seText(se)}`;

  if (which === 'Semua') { // mosaik 2x2: Erosion, Dilation / Opening, Closing
    const names = ['Erosion', 'Dilation', 'Opening', 'Closing'], o = new ImageData(w * 2, h * 2);
    names.forEach((nm, k) => {
      const im = maskImg(R[nm](), w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const a = (y * w + x) * 4, b = ((Math.floor(k / 2) * h + y) * w * 2 + (k % 2) * w + x) * 4;
          o.data[b] = o.data[b + 1] = o.data[b + 2] = im.data[a]; o.data[b + 3] = 255;
        }
    });
    o.labels = names; o.info = info;
    return o;
  }
  const o = maskImg(R[which](), w, h);
  o.info = info;
  return o;
}

const MP = [
  { k: 'T', l: 'Ambang biner T (objek = piksel lebih terang)', v: 128, min: 0, max: 255 },
  { k: 'se', l: 'Jenis SE', o: ['square', 'rectangle', 'cross', 'diamond', 'line'], v: 'square' },
  { k: 'n', l: 'Ukuran SE', o: [3, 5, 7], v: 3 }
];

const OPS_MORF = {
  'Erosion': { p: MP, f: (A, B, p) => morphOp(A, p, 'Erosion') },
  'Dilation': { p: MP, f: (A, B, p) => morphOp(A, p, 'Dilation') },
  'Opening (erosion lalu dilation)': { p: MP, f: (A, B, p) => morphOp(A, p, 'Opening') },
  'Closing (dilation lalu erosion)': { p: MP, f: (A, B, p) => morphOp(A, p, 'Closing') },
  'Bandingkan semua operasi (2x2)': { p: MP, f: (A, B, p) => morphOp(A, p, 'Semua') }
};
