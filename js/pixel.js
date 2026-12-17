/* pixel.js | Operasi piksel: aritmetika, logika, intensitas, ambang */

// Operasi dua operan per kanal: A (piksel) dengan Citra B, atau konstanta bila B kosong
function two(A, B, c, fn) {
  const o = new ImageData(A.width, A.height), s = A.data, d = o.data;
  for (let i = 0; i < s.length; i += 4) {
    for (let k = 0; k < 3; k++) d[i + k] = fn(s[i + k], B ? B.data[i + k] : c);
    d[i + 3] = 255;
  }
  o.info = (B ? 'Operan kedua: Citra B.' : `Citra B kosong, operan kedua = konstanta ${c}.`) + ' Hasil dijepit (clamp) ke 0-255.';
  return o;
}

const CONST = { k: 'c', l: 'Konstanta (dipakai jika Citra B kosong)', v: 50, min: 0, max: 255 };
const bin2 = (label, mk, extra) => ({ p: [CONST].concat(extra || []), f: (A, B, p) => two(A, B, p.c, mk(p)) });

const OPS_PIKSEL = {
  'Aritmetika: penjumlahan (A + B)': bin2('+', () => (a, b) => a + b),
  'Aritmetika: pengurangan (A - B)': bin2('-', () => (a, b) => a - b),
  'Aritmetika: perkalian (A x B / 255)': bin2('x', () => (a, b) => (a * b) / 255),
  'Aritmetika: pembagian (A / B x skala)': bin2('/', (p) => (a, b) => (a / Math.max(b, 1)) * p.s,
    [{ k: 's', l: 'Faktor skala hasil', v: 64, min: 1, max: 255 }]),
  'Logika: AND': bin2('&', () => (a, b) => a & b),
  'Logika: OR': bin2('|', () => (a, b) => a | b),
  'Logika: XOR': bin2('^', () => (a, b) => a ^ b),
  'Logika: NOT': { f: (A) => { const o = each(A, (r, g, b) => [255 - r, 255 - g, 255 - b]); o.info = "NOT bitwise 8-bit: s = 255 - r"; return o; } },
  'Intensitas: brightness': {
    p: [{ k: 'b', l: 'Nilai brightness', v: 50, min: -255, max: 255 }],
    f: (A, B, p) => { const o = each(A, (r, g, b) => [r + p.b, g + p.b, b + p.b]); o.info = `s = r + ${p.b}, dijepit ke 0-255`; return o; }
  },
  'Intensitas: contrast': {
    p: [{ k: 'a', l: 'Faktor kontras', v: 1.5, min: 0.1, max: 4, step: 0.1 }],
    f: (A, B, p) => { const o = each(A, (r, g, b) => [r, g, b].map((v) => 128 + p.a * (v - 128))); o.info = `s = 128 + ${p.a} (r - 128)`; return o; }
  },
  'Intensitas: image negative': { f: (A) => { const o = each(A, (r, g, b) => [255 - r, 255 - g, 255 - b]); o.info = 's = 255 - r'; return o; } },
  'Ambang: global thresholding': {
    p: [{ k: 'T', l: 'Ambang T', v: 128, min: 0, max: 255 }],
    f: (A, B, p) => { const o = binary(A, p.T); o.info = `Satu ambang T = ${p.T} untuk seluruh citra`; return o; }
  },
  'Ambang: adaptive thresholding (mean)': {
    p: [{ k: 'n', l: 'Ukuran blok (ganjil)', v: 15, min: 3, max: 51, step: 2 }, { k: 'C', l: 'Konstanta C', v: 8, min: -50, max: 50 }],
    f: (A, B, p) => adaptive(A, p.n, p.C)
  }
};

// Adaptive mean thresholding memakai integral image agar cepat
function adaptive(A, n, C) {
  const w = A.width, h = A.height, r = n >> 1, g = gray(A).data, W = w + 1;
  const I = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      I[(y + 1) * W + x + 1] = g[(y * w + x) * 4] + I[y * W + x + 1] + I[(y + 1) * W + x] - I[y * W + x];
  const o = new ImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w - 1, x + r), y0 = Math.max(0, y - r), y1 = Math.min(h - 1, y + r);
      const sum = I[(y1 + 1) * W + x1 + 1] - I[y0 * W + x1 + 1] - I[(y1 + 1) * W + x0] + I[y0 * W + x0];
      const mean = sum / ((x1 - x0 + 1) * (y1 - y0 + 1));
      const v = g[(y * w + x) * 4] > mean - C ? 255 : 0, i = (y * w + x) * 4;
      o.data[i] = o.data[i + 1] = o.data[i + 2] = v; o.data[i + 3] = 255;
    }
  }
  o.info = `T(x,y) = rata-rata blok ${n}x${n} - ${C}. Piksel putih jika gray > T(x,y).`;
  return o;
}
