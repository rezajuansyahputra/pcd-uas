/* geometry.js | Transformasi geometri dengan inverse mapping + nearest neighbor */

// f(x, y) memberi koordinat ASAL di citra sumber untuk piksel tujuan (x, y)
function warp(A, f) {
  const w = A.width, h = A.height, o = new ImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const q = f(x, y), u = Math.round(q[0]), v = Math.round(q[1]);
      if (u >= 0 && u < w && v >= 0 && v < h) {
        const i = (v * w + u) * 4, j = (y * w + x) * 4;
        o.data[j] = A.data[i]; o.data[j + 1] = A.data[i + 1]; o.data[j + 2] = A.data[i + 2]; o.data[j + 3] = 255;
      }
    }
  }
  return o; // piksel yang asalnya di luar citra dibiarkan transparan
}

const OPS_GEO = {
  'Translasi': {
    p: [{ k: 'tx', l: 'Tx (px, kanan positif)', v: 50, min: -800, max: 800 }, { k: 'ty', l: 'Ty (px, bawah positif)', v: 30, min: -800, max: 800 }],
    f: (A, B, p) => { const o = warp(A, (x, y) => [x - p.tx, y - p.ty]); o.info = `x' = x + ${p.tx}, y' = y + ${p.ty}\nMatriks: [[1,0,${p.tx}],[0,1,${p.ty}],[0,0,1]]`; return o; }
  },
  'Rotasi (terhadap pusat citra)': {
    p: [{ k: 'd', l: 'Sudut (derajat, searah jarum jam)', v: 45, min: -360, max: 360 }],
    f: (A, B, p) => {
      const r = (p.d * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), cx = A.width / 2, cy = A.height / 2;
      const o = warp(A, (x, y) => [c * (x - cx) + s * (y - cy) + cx, -s * (x - cx) + c * (y - cy) + cy]);
      o.info = `x' = x cos(t) - y sin(t), y' = x sin(t) + y cos(t), t = ${p.d} derajat = ${r.toFixed(3)} rad`;
      return o;
    }
  },
  'Scaling (terhadap pusat citra)': {
    p: [{ k: 'sx', l: 'Skala X', v: 1.5, min: 0.1, max: 4, step: 0.1 }, { k: 'sy', l: 'Skala Y', v: 1.5, min: 0.1, max: 4, step: 0.1 }],
    f: (A, B, p) => {
      const cx = A.width / 2, cy = A.height / 2;
      const o = warp(A, (x, y) => [(x - cx) / p.sx + cx, (y - cy) / p.sy + cy]);
      o.info = `x' = ${p.sx} x, y' = ${p.sy} y. Pemetaan mundur: asal = tujuan / skala (nearest neighbor).`;
      return o;
    }
  },
  'Flipping': {
    p: [{ k: 'm', l: 'Arah', o: ['Horizontal', 'Vertikal', 'Keduanya'], v: 'Horizontal' }],
    f: (A, B, p) => {
      const w = A.width, h = A.height, H = p.m !== 'Vertikal', V = p.m !== 'Horizontal';
      const o = warp(A, (x, y) => [H ? w - 1 - x : x, V ? h - 1 - y : y]);
      o.info = `Refleksi ${p.m}: Fx = ${H ? -1 : 1}, Fy = ${V ? -1 : 1}`;
      return o;
    }
  }
};
