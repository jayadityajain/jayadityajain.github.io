/* Scores: 486 squares, one per student. Only counts per 5-point bin are embedded (first bin 15 to 20, last 95 to 100). */
{
const root = document.getElementById('demo-scores');
const N = 486, B0 = 15, BINS = 17;
const bins = s => s.split(' ').map(Number);
const G = (name, short, color, m, mAvg, l, lAvg) => ({ name, short, color, math: { b: bins(m), avg: mAvg }, language: { b: bins(l), avg: lAvg } });
const SPLITS = {
  all: [G('All', 'All', '#f6c22d',
    '0 1 3 4 10 16 30 47 54 53 66 52 43 44 31 19 13', 66.38, '1 0 1 1 4 17 25 39 45 48 59 70 64 45 28 22 17', 69.00)],
  gender: [
    G('Female', 'Female', '#f4a48f', '0 1 3 3 8 9 14 28 33 24 43 20 19 14 11 9 6', 63.86, '0 0 1 1 0 7 6 6 21 26 27 38 37 24 19 18 14', 73.00),
    G('Male', 'Male', '#8fb0ec', '0 0 0 1 2 7 16 19 21 29 23 32 24 30 20 10 7', 68.95, '1 0 0 0 4 10 19 33 24 22 32 32 27 21 9 4 3', 64.93)],
  parents: [
    G('Parents: high school', 'High school', '#ef7f4d', '0 1 1 4 5 6 9 16 23 18 25 20 11 7 8 2 0', 62.24, '1 0 1 0 2 7 16 18 13 17 24 25 13 13 4 1 1', 63.53),
    G('Parents: associate’s degree', 'Associate’s', '#f6c22d', '0 0 1 0 2 6 14 16 21 16 21 15 15 23 12 8 7', 67.81, '0 0 0 1 2 6 5 15 19 16 18 20 31 15 12 13 4', 70.02),
    G('Parents: bachelor’s degree', 'Bachelor’s', '#f4a48f', '0 0 1 0 3 2 3 7 7 13 17 10 9 7 6 4 5', 68.44, '0 0 0 0 0 3 4 4 8 10 9 17 13 10 5 5 6', 72.06),
    G('Parents: master’s degree', 'Master’s', '#8fb0ec', '0 0 0 0 0 2 4 8 3 6 3 7 8 7 5 5 1', 69.75, '0 0 0 0 0 1 0 2 5 5 8 8 7 7 7 3 6', 75.53)]
};
const SAY = {
  'math all': 'In maths, most students scored between 50 and 80 points.',
  'language all': 'In language, most students scored between 50 and 80 points.',
  'math gender': 'In maths, male students average about 5 points more, but the two groups overlap a lot.',
  'language gender': 'In language, female students average about 8 points more, but the two groups overlap a lot.',
  'math parents': 'In maths, the average rises with parents’ education, from 62.24 to 69.75.',
  'language parents': 'In language, the average rises with parents’ education, from 63.53 to 75.53.'
};
const btn = (k, v, t) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="false">${t}</button>`;
root.innerHTML = `<div class="scores-bar">
  <div class="tools" role="group" aria-label="Subject">${btn('subject', 'math', 'Maths')}${btn('subject', 'language', 'Language')}</div>
  <div class="tools" role="group" aria-label="Split students by">${btn('split', 'all', 'Everyone')}${btn('split', 'gender', 'By gender')}${btn('split', 'parents', 'By parents’ education')}</div>
  </div>
  <p class="scores-say" aria-live="polite"></p>
  <canvas class="scores-cv" aria-hidden="true"></canvas>
  <small class="scores-note">Each square is one student, grouped in steps of 5 points. The upright line marks the group average.</small>
  <div class="scores-sr"></div>`;
const cv = root.querySelector('canvas'), say = root.querySelector('.scores-say'), sr = root.querySelector('.scores-sr');

const state = { subject: 'math', split: 'all' };
let g, W = 0, H = 0, L, dots = null, t = 1e4, started = Site.calm, fromRows = [], toRows = [];
const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2;
const clamp = p => p < 0 ? 0 : p > 1 ? 1 : p;

function layout() {
  const groups = SPLITS[state.split], n = groups.length, phone = W < 600;
  const mx = phone ? 14 : Math.max(32, W * .06), deck = 30, base = H - (phone ? 76 : 104);
  const binW = (W - 2 * mx) / BINS, rowH = (base - 4) / n, head = 30;
  const max = Math.max(...groups.flatMap(q => q[state.subject].b));
  let s = 18, cols;
  for (; s > 2.5; s -= .5) { cols = Math.max(1, Math.floor((binW - 3) / s)); if (Math.ceil(max / cols) * s <= rowH - head - 4) break; }
  cols = Math.max(1, Math.floor((binW - 3) / s));
  const targets = [], rows = [];
  groups.forEach((q, i) => {
    const d = q[state.subject], y = 4 + rowH * (i + 1), count = d.b.reduce((a, b) => a + b);
    rows.push({ top: y - rowH, y, x: mx + (d.avg - B0) / 85 * (W - 2 * mx), avg: d.avg, label: `${phone ? q.short : q.name}, ${count}`, color: q.color });
    d.b.forEach((c, b) => {
      const used = Math.min(cols, c), left = mx + binW * b + (binW - used * s) / 2;
      for (let k = 0; k < c; k++) targets.push({ x: left + (k % cols) * s, y: y - (Math.floor(k / cols) + 1) * s, s, c: q.color, bin: b });
    });
  });
  return { targets, rows, mx, base, deck, phone };
}
function waiting() {   // the class standing together before it sorts itself
  const cols = W < 600 ? 27 : 54, s = Math.min(16, (W - 40) / cols), x0 = (W - cols * s) / 2;
  return Array.from({ length: N }, (_, i) => ({ x: x0 + (i % cols) * s, y: 40 + Math.floor(i / cols) * s, s, c: '#fff3da' }));
}
function go(animate) {
  if (!W) return;
  const now = dots ? dots.map(pos) : null;
  fromRows = L ? L.rows : [];
  L = layout(); toRows = L.rows;
  const target = started ? L.targets : waiting();
  if (!now || !animate || Site.calm) { dots = target.map(d => ({ a: d, b: d, wait: 0 })); t = 1e4; fromRows = toRows; return paint(); }
  // match by horizontal order so each square takes a short, tidy path
  const src = now.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const dst = target.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  dots = dst.map((b, i) => ({ a: src[i], b, wait: (i * 137 % N) / N * 300 }));
  t = 0;
}
function pos(d) {
  const p = ease(clamp((t - d.wait) / 600));
  return { x: d.a.x + (d.b.x - d.a.x) * p, y: d.a.y + (d.b.y - d.a.y) * p, s: d.a.s + (d.b.s - d.a.s) * p, c: p < .5 ? d.a.c : d.b.c };
}
function paint() {
  const { mx, base, deck, phone } = L, font = w => `${w} ${phone ? 14 : 16}px "Atkinson Hyperlegible Next",Verdana,sans-serif`;
  const R = (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(x, y, a, b); };
  R(0, 0, W, H, '#2b1b4d');
  // the Stone Bridge carries the axis
  const water = H - 22;
  R(0, base, W, H - base, '#fbe7b4'); R(0, base + deck, W, 5, '#e2b765'); R(0, water, W, H - water, '#141034');
  const n = Math.max(3, Math.round(W / 150)), a = W / n, r = Math.min(a * .34, water - base - deck - 10);
  for (let i = 0; i < n; i++) {
    const x = a * (i + .5);
    const arch = (dx, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x + dx, water, a * .36, r, 0, Math.PI, 0); g.fill(); };
    arch(6, '#e2b765'); arch(0, '#2450a8');
    R(x - a * .2, water + 6, a * .4, 3, '#4e7ed0'); R(x - a * .08, water + 13, a * .25, 3, '#4e7ed0');
  }
  g.font = font(600); g.textBaseline = 'middle'; g.textAlign = 'center';
  for (let v = 20; v <= 100; v += phone ? 20 : 10) {
    const x = mx + (v - B0) / 85 * (W - 2 * mx);
    R(x - 1, base, 2, 6, '#21142e'); g.fillStyle = '#21142e';
    g.textAlign = v === 100 ? 'right' : 'center'; g.fillText(v, v === 100 ? x + 6 : x, base + 18);
  }
  if (!phone) { g.textAlign = 'left'; g.fillText('points', 8, base + 18); }
  for (const d of dots) { const p = pos(d), gap = p.s > 6 ? 2 : 1; R(p.x, p.y, p.s - gap, p.s - gap, p.c); }
  if (!started) return;
  const q = ease(clamp(t / 850));
  toRows.forEach((row, i) => {
    const from = fromRows[Math.min(i, fromRows.length - 1)] || row, mix = k => from[k] + (row[k] - from[k]) * q;
    const x = mix('x'), y = mix('y'), top = mix('top');
    if (i < toRows.length - 1) R(mx - 8, y, W - 2 * mx + 16, 3, '#5f4b80');
    R(x - 3, top + 24, 6, y - top - 24, '#141034'); R(x - 1.5, top + 24, 3, y - top - 24, '#ffffff');
    g.font = font(800); g.textAlign = 'left';
    R(mx - 8, top + 8, 10, 10, row.color);
    g.fillStyle = '#fff3da'; g.fillText(row.label + (phone ? '' : ' students'), mx + 8, top + 14);
    const labelEnd = mx + 16 + g.measureText(row.label + (phone ? '' : ' students')).width;
    const text = (phone ? '' : 'average ') + row.avg.toFixed(2), w = g.measureText(text).width + 12;
    const left = Math.min(W - w - 2, Math.max(labelEnd, x - w / 2));
    R(left, top + 2, w, 24, '#ffffff'); g.fillStyle = '#21142e'; g.fillText(text, left + 6, top + 15);
  });
}
function words() {
  const groups = SPLITS[state.split], subject = state.subject === 'math' ? 'Maths' : 'Language';
  say.textContent = SAY[state.subject + ' ' + state.split];
  root.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', state[b.dataset.k] === b.dataset.v));
  sr.innerHTML = `<table><caption>${subject} scores: number of students per 5-point step</caption><thead><tr><th>Group</th><th>Average</th>${Array.from({ length: BINS }, (_, i) => `<th>${B0 + 5 * i} to ${B0 + 5 * i + 5}</th>`).join('')}</tr></thead><tbody>${groups.map(q => `<tr><th>${q.name}</th><td>${q[state.subject].avg.toFixed(2)}</td>${q[state.subject].b.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
root.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  state[b.dataset.k] = b.dataset.v; started = true; words(); go(true);
});
words();
Site.fit(cv, (ctx, w, h) => { g = ctx; W = w; H = h; L = null; dots = null; go(false); })();
Site.loop(root, dt => { if (t < 950 && dots) { t += dt; paint(); } });
Site.once(cv, () => { if (!started) { started = true; go(true); } });
document.fonts?.ready.then(() => dots && paint());
}
