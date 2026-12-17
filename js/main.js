/* main.js | Upload, tab, kontrol dinamis, tampil hasil + histogram */

const OPS = {
  'Warna': OPS_WARNA,
  'Piksel': OPS_PIKSEL,
  'Histogram': OPS_HIST,
  'Geometri': OPS_GEO,
  'Morfologi (pilihan)': OPS_MORF
};

const $ = (id) => document.getElementById(id);
const MAX = 500; // sisi terpanjang citra, agar proses piksel tetap ringan
let A = null, B = null, imgB = null, cat = Object.keys(OPS)[0];

function load(file, cb) {
  const im = new Image();
  im.onload = () => cb(im);
  im.src = URL.createObjectURL(file);
}

function toData(im, w, h, cv) {
  cv.width = w; cv.height = h;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.drawImage(im, 0, 0, w, h); // hanya menampilkan; pemrosesan dilakukan manual
  return x.getImageData(0, 0, w, h);
}

// Citra B selalu disamakan ukurannya dengan Citra A
function prepB() { if (A && imgB) B = toData(imgB, A.width, A.height, $('cB')); }

$('fA').onchange = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  load(f, (im) => {
    const r = Math.min(1, MAX / Math.max(im.width, im.height));
    A = toData(im, Math.round(im.width * r), Math.round(im.height * r), $('cA'));
    prepB(); run();
  });
};
$('fB').onchange = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  load(f, (im) => { imgB = im; prepB(); run(); });
};

function renderTabs() {
  $('tabs').innerHTML = '';
  Object.keys(OPS).forEach((k) => {
    const b = document.createElement('button');
    b.textContent = k;
    b.className = k === cat ? 'on' : '';
    b.onclick = () => { cat = k; renderTabs(); fillOps(); };
    $('tabs').appendChild(b);
  });
}

const spec = () => OPS[cat][$('op').value];

function fillOps() {
  $('op').innerHTML = Object.keys(OPS[cat]).map((n) => `<option>${n}</option>`).join('');
  renderParams(); run();
}

function renderParams() {
  $('params').innerHTML = (spec().p || []).map((q) => q.o
    ? `<label>${q.l}<select data-k="${q.k}">${q.o.map((o) => `<option ${o == q.v ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`
    : `<label>${q.l}<input type="number" data-k="${q.k}" value="${q.v}" min="${q.min}" max="${q.max}" step="${q.step || 1}"></label>`).join('');
  $('params').querySelectorAll('[data-k]').forEach((el) => { el.onchange = run; });
}

function getP() {
  const p = {};
  $('params').querySelectorAll('[data-k]').forEach((el) => { p[el.dataset.k] = isNaN(el.value) ? el.value : Number(el.value); });
  return p;
}

function run() {
  if (!A) return;
  const t0 = performance.now();
  const R = spec().f(A, B, getP());
  const c = $('cR'), x = c.getContext('2d');
  c.width = R.width; c.height = R.height;
  x.putImageData(R, 0, 0);
  if (R.labels) { // label mosaik perbandingan morfologi
    x.fillStyle = '#e8590c'; x.font = 'bold 18px sans-serif';
    R.labels.forEach((t, i) => x.fillText(t, (i % 2) * (R.width / 2) + 8, Math.floor(i / 2) * (R.height / 2) + 22));
  }
  drawHist($('hA'), A, $('hmode').value);
  drawHist($('hR'), R, $('hmode').value);
  $('info').textContent = (R.info || '') + `\nWaktu proses: ${(performance.now() - t0).toFixed(0)} ms`;
}

$('op').onchange = () => { renderParams(); run(); };
$('hmode').onchange = run;

$('reset').onclick = () => { cat = Object.keys(OPS)[0]; $('hmode').value = 'gray'; renderTabs(); fillOps(); };

$('dl').onclick = () => {
  if (!A) return;
  $('cR').toBlob((b) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'hasil-meja-citra.png'; a.click();
  }, 'image/png');
};

renderTabs();
fillOps();
