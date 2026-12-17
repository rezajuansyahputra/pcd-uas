/* histogram.js | Analisis histogram (gray, RGB, normalisasi), stretching, matching */

// Histogram 256 bin. c = 0/1/2 untuk R/G/B, c = 3 untuk grayscale (luminance)
function hist(A, c) {
  const h = new Uint32Array(256), s = A.data;
  for (let i = 0; i < s.length; i += 4) h[c < 3 ? s[i + c] : lum(s[i], s[i + 1], s[i + 2])]++;
  return h;
}

function drawHist(cv, A, mode) {
  const x = cv.getContext('2d'), H = cv.height, top = H - 14;
  x.fillStyle = '#f7f8fa'; x.fillRect(0, 0, 256, H);
  if (mode === 'rgb') {
    const hs = [0, 1, 2].map((c) => hist(A, c)), mx = Math.max(...hs.map((h) => Math.max(...h)));
    ['#d62828', '#2a9d3a', '#2b2d8f'].forEach((col, k) => {
      x.strokeStyle = col; x.beginPath();
      for (let i = 0; i < 256; i++) { const y = H - (hs[k][i] / mx) * top; i ? x.lineTo(i, y) : x.moveTo(i, y); }
      x.stroke();
    });
  } else {
    const h = hist(A, 3), mx = Math.max(...h);
    x.fillStyle = '#2b2d8f';
    for (let i = 0; i < 256; i++) { const bh = Math.round((h[i] / mx) * top); x.fillRect(i, H - bh, 1, bh); }
    if (mode === 'norm') {
      x.fillStyle = '#e8590c'; x.font = '11px sans-serif';
      x.fillText('P(r) maks = ' + (mx / (A.width * A.height)).toFixed(4) + ', jumlah P = 1', 4, 11);
    }
  }
}

// Histogram stretching (min-max) pada seluruh kanal
function stretch(A) {
  const s = A.data;
  let lo = 255, hi = 0;
  for (let i = 0; i < s.length; i += 4) for (let k = 0; k < 3; k++) { lo = Math.min(lo, s[i + k]); hi = Math.max(hi, s[i + k]); }
  const o = each(A, (r, g, b) => [r, g, b].map((v) => (hi > lo ? ((v - lo) * 255) / (hi - lo) : v)));
  o.info = `Stretching: s = (r - ${lo}) x 255 / (${hi} - ${lo}). Rentang ${lo}-${hi} diregangkan menjadi 0-255.`;
  return o;
}

// Histogram matching (specification): CDF citra A dipetakan ke CDF citra B, per kanal
function matching(A, B) {
  if (!B) { const o = cp(A); o.info = 'Histogram matching butuh Citra B sebagai referensi. Unggah Citra B dulu.'; return o; }
  const o = cp(A), n = A.width * A.height;
  for (let c = 0; c < 3; c++) {
    const ha = hist(A, c), hb = hist(B, c), cdfB = [], lut = new Uint8Array(256);
    let ca = 0, cb = 0, j = 0;
    for (let i = 0; i < 256; i++) { cb += hb[i]; cdfB[i] = cb / n; }
    for (let i = 0; i < 256; i++) {
      ca += ha[i];
      while (j < 255 && cdfB[j] < ca / n) j++;
      lut[i] = j;
    }
    for (let i = c; i < o.data.length; i += 4) o.data[i] = lut[A.data[i]];
  }
  o.info = 'Histogram matching: untuk tiap kanal, nilai r diganti z terkecil dengan CDF_B(z) >= CDF_A(r).';
  return o;
}

const OPS_HIST = {
  'Analisis histogram (tanpa mengubah citra)': {
    f: (A) => { const o = cp(A); o.info = 'Ganti "Mode histogram" di panel kiri: Grayscale, RGB, atau Normalisasi.'; return o; }
  },
  'Histogram stretching': { f: (A) => stretch(A) },
  'Histogram matching (referensi: Citra B)': { f: (A, B) => matching(A, B) }
};
