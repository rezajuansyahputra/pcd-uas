/* color.js | Konversi warna: Grayscale, Biner, HSV, YCbCr + helper dasar */
// Semua hasil ditulis ke Uint8ClampedArray, jadi nilai otomatis dijepit ke 0-255.

function cp(A) { return new ImageData(new Uint8ClampedArray(A.data), A.width, A.height); }

// Terapkan f(r,g,b) -> [r,g,b] pada setiap piksel, kembalikan ImageData baru (alpha 255)
function each(A, f) {
  const o = new ImageData(A.width, A.height), s = A.data, d = o.data;
  for (let i = 0; i < s.length; i += 4) {
    const v = f(s[i], s[i + 1], s[i + 2]);
    d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255;
  }
  return o;
}

const lum = (r, g, b) => Math.round(0.299 * r + 0.587 * g + 0.114 * b);
const gray = (A) => each(A, (r, g, b) => { const y = lum(r, g, b); return [y, y, y]; });
const binary = (A, T) => each(A, (r, g, b) => { const v = lum(r, g, b) > T ? 255 : 0; return [v, v, v]; });

function rgb2hsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (mx === r) h = 60 * (((g - b) / d) % 6);
    else if (mx === g) h = 60 * ((b - r) / d + 2);
    else h = 60 * ((r - g) / d + 4);
  }
  if (h < 0) h += 360;
  return [h, mx ? (d / mx) * 100 : 0, mx * 100];
}

const OPS_WARNA = {
  'Citra asli': { f: (A) => cp(A) },
  'RGB ke Grayscale': {
    f: (A) => { const o = gray(A); o.info = 'Gray = 0.299 R + 0.587 G + 0.114 B (luminance, ITU-R BT.601)'; return o; }
  },
  'RGB ke Biner (thresholding)': {
    p: [{ k: 'T', l: 'Ambang T', v: 128, min: 0, max: 255 }],
    f: (A, B, p) => { const o = binary(A, p.T); o.info = `g = 255 jika gray > ${p.T}, selain itu 0`; return o; }
  },
  'RGB ke HSV': {
    p: [{ k: 'c', l: 'Kanal yang ditampilkan', o: ['H', 'S', 'V'], v: 'H' }],
    f: (A, B, p) => {
      const i = { H: 0, S: 1, V: 2 }[p.c], mx = [360, 100, 100][i];
      const o = each(A, (r, g, b) => { const v = Math.round((rgb2hsv(r, g, b)[i] / mx) * 255); return [v, v, v]; });
      o.info = `Kanal ${p.c} dari HSV ditampilkan sebagai keabuan. H: 0-360 derajat, S dan V: 0-100 persen, dipetakan ke 0-255.`;
      return o;
    }
  },
  'RGB ke YCbCr': {
    p: [{ k: 'c', l: 'Kanal yang ditampilkan', o: ['Y', 'Cb', 'Cr'], v: 'Y' }],
    f: (A, B, p) => {
      const i = { Y: 0, Cb: 1, Cr: 2 }[p.c];
      const o = each(A, (r, g, b) => {
        const v = [0.299 * r + 0.587 * g + 0.114 * b,
          128 - 0.168736 * r - 0.331264 * g + 0.5 * b,
          128 + 0.5 * r - 0.418688 * g - 0.081312 * b][i];
        return [v, v, v];
      });
      o.info = `Kanal ${p.c} dari YCbCr.\nY = 0.299R + 0.587G + 0.114B\nCb = 128 - 0.168736R - 0.331264G + 0.5B\nCr = 128 + 0.5R - 0.418688G - 0.081312B`;
      return o;
    }
  }
};
