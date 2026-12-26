/* Imaging: two views on one stage.
   1. A drawn skin lesion is cut into 14 x 14 patches that line up and enter a vision transformer. The damage is real pixel work.
   2. Drawn retina photos go through a small convolutional network to a result card and a PDF page. */
{
  const root = document.getElementById('demo-imaging');
  const INK = '#21142e', SUN = '#f6c22d', RED = '#d63f26', BLUE = '#2450a8', LIGHT = '#4e7ed0', CREAM = '#fff3da', NIGHT = '#141034';
  const N = 14, SIZE = 448, CELL = SIZE / N, LIMIT = 9;      // LIMIT: noise sigma in grey levels, as in js/hero.js
  const KINDS = [['clean', 'Clean', 86.45], ['blur', 'Blur', 85.19], ['bright', 'Brightness', 85.13], ['jpeg', 'JPEG', 83.07], ['salt', 'Salt and pepper', 71.38], ['gauss', 'Gaussian noise', 71.12]];
  const NOTE = { clean: 'Undamaged photo', blur: 'Blurred photo', bright: 'Brighter photo', jpeg: 'JPEG at quality 30', salt: 'Salt and pepper on about 10% of pixels', gauss: 'Gaussian noise, sigma 0.2' };
  const EYES = [['Diabetic retinopathy', [88, 5, 7]], ['Glaucoma', [6, 83, 11]], ['Healthy', [3, 5, 92]]];
  const NAMES = ['Diabetic retinopathy', 'Glaucoma', 'Healthy'];

  root.innerHTML = `
  <div class="im-switch" role="group" aria-label="Choose a project">
    <button data-go="skin" aria-pressed="true">Skin lesions under noise</button>
    <button data-go="eye" aria-pressed="false">Retina photo app</button>
  </div>
  <div class="im-view im-skin">
    <div class="im-scene">
      <canvas class="im-cv" role="img" aria-label="A drawn skin lesion is cut into 196 square patches. The patches line up and enter the vision transformer one after another."></canvas>
      <div class="im-chart">
        <p class="im-cap">Test accuracy of the plain model on about 1,500 photos from the public HAM10000 dataset</p>
        <div class="im-cols" role="group" aria-label="Pick the damage to the photo">
          <span class="im-ax" style="--at:0"><i>0%</i></span><span class="im-ax" style="--at:50"><i>50%</i></span><span class="im-ax" style="--at:100"><i>100%</i></span>
          ${KINDS.map(([k, n, v]) => `<button class="im-col" data-kind="${k}" aria-pressed="${k === 'clean'}" style="--v:${v}"><span class="im-track"><i></i><b>${v}%</b></span><span class="im-name">${n}</span></button>`).join('')}
          <span class="im-mark" aria-hidden="true"></span>
        </div>
      </div>
    </div>
    <div class="im-foot">
      <div><p class="im-out" aria-live="polite"></p><p>Pick a kind of damage to try it on the photo. The model reads each photo as a line of 196 patches.</p></div>
      <div><button class="im-mask" aria-pressed="false">Dim noisy patches</button><p class="im-why"></p></div>
      <small>Drawings made for this page, not patient photos.</small>
    </div>
  </div>
  <div class="im-view im-eye" hidden>
    <div class="im-scene">
      <canvas class="im-cv" role="img" aria-label="A large drawn eye, three drawn retina photos, and a convolutional network that turns the chosen photo into smaller and smaller grids."></canvas>
      <div class="im-paper">
        <div class="im-card"><p class="im-from"></p><p class="im-class"></p>
          ${NAMES.map(n => `<div class="im-bar"><span>${n}</span><b></b><i><u></u></i></div>`).join('')}
        </div>
        <div class="im-pdf"><p><b>Report</b> <span>PDF page</span></p>
          ${EYES.map((e, i) => `<div><canvas width="96" height="96" aria-hidden="true"></canvas><span>Photo ${i + 1}</span><b>${e[0]}</b></div>`).join('')}
        </div>
      </div>
    </div>
    <div class="im-foot">
      <div><p class="im-out" aria-live="polite"></p><div class="tools" role="group" aria-label="Choose a photo to read">${EYES.map((e, i) => `<button data-photo="${i}" aria-pressed="${!i}">Photo ${i + 1}</button>`).join('')}</div></div>
      <p>The app takes several photos at once. In the network, a small window slides over each photo and passes a smaller, simpler grid to the next layer. The last layer gives one confidence value per class.</p>
      <small>Drawings made for this page, not patient photos. The confidence values are invented samples.</small>
    </div>
  </div>
  <canvas class="im-wipe" aria-hidden="true"></canvas>`;

  const $ = (s, el = root) => el.querySelector(s), $$ = (s, el = root) => [...el.querySelectorAll(s)];
  const mk = (w, h = w) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const cl = t => Math.max(0, Math.min(1, t)), ease = t => 1 - (1 - cl(t)) ** 3, io = t => (t = cl(t)) < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  const mix = (a, b, t) => a + (b - a) * t;
  const rng = s => () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0) >>> 0) / 4294967296;
  const poly = (g, f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const box = (g, f, x, y, w, h) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  const type = (g, s, x, y, px = 16, f = INK, al = 'center', wt = 800) => { g.font = `${wt} ${px}px "Atkinson Hyperlegible Next", Verdana, sans-serif`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = f; g.fillText(s, x, y); };

  /* ---------- the lesion and its damage ---------- */
  const lesion = mk(SIZE);
  {
    const g = lesion.getContext('2d'), r = rng(7);
    const blob = (x, y, R, f, seed, wob = .16, sq = 1) => {
      g.fillStyle = f; g.beginPath();
      for (let i = 0; i <= 90; i++) { const a = i / 90 * Math.PI * 2, q = R * (1 + wob * (Math.sin(a * 3 + seed) * .5 + Math.sin(a * 5 + seed * 2) * .32 + Math.sin(a * 9 + seed * 3) * .18)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * sq); }
      g.fill();
    };
    box(g, '#f7b79c', 0, 0, SIZE, SIZE); poly(g, '#f4a48f', [SIZE, 0], [SIZE, SIZE], [90, SIZE]);
    for (let i = 0; i < 70; i++) { const x = r() * SIZE, y = r() * SIZE; box(g, r() > .5 ? '#ec9379' : '#fcc9b0', x, y, 5, 5); }
    blob(228, 226, 158, '#d97a5c', 1.2, .2, .93); blob(226, 224, 136, '#a34a35', 2.1, .22, .92);
    blob(244, 236, 108, '#7a2f30', 3.4, .26, .9); blob(204, 206, 62, '#4a1d33', .6, .3); blob(290, 262, 42, '#4a1d33', 4.2, .32);
    blob(262, 178, 26, '#5b5f9c', 2.6, .2); blob(168, 262, 22, '#d97a5c', 5, .25);
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, q = 70 + r() * 62; g.fillStyle = '#4a1d33'; g.beginPath(); g.arc(228 + Math.cos(a) * q, 226 + Math.sin(a) * q * .9, 2.5 + r() * 4, 0, 7); g.fill(); }
    g.strokeStyle = '#3a1a26'; g.lineWidth = 3;
    for (const [a, b, c, d, e, f] of [[20, 90, 150, 60, 230, 128], [330, 440, 350, 330, 428, 268], [60, 400, 120, 330, 142, 250], [300, 20, 330, 90, 412, 112]]) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); g.stroke(); }
  }
  const spot = i => { const c = i % N - 8.4, r = (i / N | 0) - 4.6; return Math.hypot(c * .8, r) + Math.sin(i * 2.3) * .5 < 4.3; };   // the damaged part when masking is shown

  function boxBlur(im, R) {
    const { width: w, height: h, data: d } = im, t = new Uint8ClampedArray(d.length), n = 2 * R + 1;
    const pass = (s, o, len, lines, step, jump) => { for (let l = 0; l < lines; l++) for (let c = 0; c < 3; c++) { let sum = 0; const at = k => l * jump + Math.max(0, Math.min(len - 1, k)) * step + c; for (let k = -R; k <= R; k++) sum += s[at(k)]; for (let k = 0; k < len; k++) { o[at(k)] = sum / n; o[at(k) + 3 - c] = 255; sum += s[at(k + R + 1)] - s[at(k - R)]; } } };
    for (let i = 0; i < 3; i++) { pass(d, t, w, h, 4, w * 4); pass(t, d, h, w, w * 4, 4); }
  }
  /* returns a canvas; part = only the patches in spot() are damaged */
  async function damage(kind, part) {
    const out = mk(SIZE), g = out.getContext('2d', { willReadFrequently: true }); g.drawImage(lesion, 0, 0);
    if (kind === 'clean') return out;
    if (kind === 'jpeg') {
      const s = mk(224); s.getContext('2d').drawImage(lesion, 0, 0, 224, 224);
      const im = new Image(); im.src = s.toDataURL('image/jpeg', .3); await im.decode(); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, SIZE, SIZE);
    } else {
      const im = g.getImageData(0, 0, SIZE, SIZE), d = im.data, r = rng(kind === 'salt' ? 3 : 5);
      if (kind === 'blur') boxBlur(im, 4);
      else if (kind === 'bright') for (let i = 0; i < d.length; i++) { if (i % 4 < 3) d[i] *= 1.45; }
      else for (let y = 0; y < SIZE; y += 2) for (let x = 0; x < SIZE; x += 2) {     // one step = one pixel of a 224 x 224 photo
        const u = r(), add = [0, 0, 0].map(() => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r()) * 51);
        for (const k of [0, 4, SIZE * 4, SIZE * 4 + 4]) for (let c = 0; c < 3; c++) { const q = (y * SIZE + x) * 4 + k + c; if (kind === 'gauss') d[q] += add[c]; else if (u < .1) d[q] = u < .05 ? 0 : 255; }
      }
      g.putImageData(im, 0, 0);
    }
    if (part && (kind === 'salt' || kind === 'gauss')) for (let i = 0; i < N * N; i++) if (!spot(i)) { const x = i % N * CELL, y = (i / N | 0) * CELL; g.drawImage(lesion, x, y, CELL, CELL, x, y, CELL, CELL); }
    return out;
  }
  /* Immerkaer's noise estimate per patch, from its own pixels; median as in the hero */
  function scores(cv) {
    const s = mk(224), g = s.getContext('2d', { willReadFrequently: true }); g.drawImage(cv, 0, 0, 224, 224);
    const d = g.getImageData(0, 0, 224, 224).data, L = new Float32Array(224 * 224), sig = [], avg = [];
    for (let i = 0; i < L.length; i++) L[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2];
    for (let p = 0; p < N * N; p++) {
      const x = p % N * 16, y = (p / N | 0) * 16, v = [], m = [0, 0, 0];
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
        const k = (y + j) * 224 + x + i; for (let c = 0; c < 3; c++) m[c] += d[k * 4 + c] / 256;
        if (i && j && i < 15 && j < 15) v.push(Math.abs(L[k-225] - 2*L[k-224] + L[k-223] - 2*L[k-1] + 4*L[k] - 2*L[k+1] + L[k+223] - 2*L[k+224] + L[k+225]));
      }
      v.sort((a, b) => a - b); sig.push(v[v.length >> 1] / 6 / .6745); avg.push(`rgb(${m.map(Math.round)})`);
    }
    return { sig, avg };
  }

  /* ---------- view 1 ---------- */
  const skin = $('.im-skin'), sc = $('.im-cv', skin);
  let kind = 'clean', masks = false, pic = lesion, info = scores(lesion), t1 = 1e9, step = 20, ran1 = false, dim = new Float32Array(N * N), job = 0, dirty1 = true, geo1;
  const LIFT = 460, SPEED = () => geo1.bs * 1.25 / step;
  const total = () => N * N * step + LIFT + geo1.len / SPEED() + 200;

  function layout1(w, h) {
    const narrow = w < 560, base = h - (narrow ? 34 : 60), q = { w, h, narrow, base };
    if (narrow) { q.S = Math.min(w * .8, 284); q.px = 4; q.py = 8; q.mw = 104; q.mh = 160; q.mx = w - q.mw - 16; q.bs = 17; q.by = base - 40; q.x0 = 14; }
    else { q.S = Math.min(w * .52, base - 62, 470); q.px = 5; q.py = base - q.S - 40; q.mw = Math.min(196, w * .25); q.mh = q.S + 20; q.mx = w - q.mw - 34; q.bs = 24; q.by = base - 74; q.x0 = q.px + q.S + 26; }
    q.ps = q.S / N; q.len = q.mx - q.x0; return q;
  }
  function draw1(g, w, h) {
    const q = geo1 = layout1(w, h), { S, px, py, ps, base, bs, by, mx, mw, mh, x0, len, narrow } = q;
    g.clearRect(0, 0, w, h);
    const end = total(), playing = t1 < end + 700, sp = SPEED(), gap = playing ? ease(t1 / 350) : 1, sh = Math.max(10, mw * .16);
    // easel
    if (!narrow) { poly(g, '#a92a1b', [px + S * .2, base], [px + S * .28, py + S], [px + S * .34, py + S], [px + S * .27, base]); poly(g, '#a92a1b', [px + S * .8, base], [px + S * .72, py + S], [px + S * .66, py + S], [px + S * .73, base]); }
    box(g, '#c78a14', px + 10, py + 10, S + 6, S + 6); box(g, INK, px - 4, py - 4, S + 8, S + 8);
    // belt
    const x1 = narrow ? 0 : px + S + 8;
    box(g, INK, x1, by + bs / 2 + 4, mx - x1 + 4, 10); box(g, '#5b3f6e', x1, by + bs / 2 + 4, mx - x1 + 4, 3);
    if (!narrow) for (const x of [x1 + 14, mx - 34]) { box(g, INK, x, by + bs / 2 + 12, 10, base - by - bs / 2 - 12); }
    // the model: stacked layers with a face that shows which patches have arrived
    const layers = narrow ? 5 : 7, fy = base - mw - (narrow ? 4 : 34), lh = (mh - (base - fy)) / layers - 3;
    for (let i = 0; i < layers; i++) { const y = fy - (i + 1) * (lh + 3), on = playing && (t1 / 130 | 0) % layers === i && t1 > LIFT && t1 < end; box(g, on ? CREAM : [RED, LIGHT][i % 2], mx + 8, y, mw - 8, lh); box(g, on ? '#e2b765' : ['#a92a1b', BLUE][i % 2], mx + mw, y, sh - 6, lh); }
    box(g, INK, mx, fy, mw, base - fy); poly(g, '#0e0818', [mx + mw, fy], [mx + mw + sh, fy + sh * .5], [mx + mw + sh, base], [mx + mw, base]);
    const m = mw - 20, mc = m / N, mx0 = mx + 10, my0 = fy + 10;
    // patch pictures
    const patch = (i, x, y, s) => { g.drawImage(pic, i % N * CELL, (i / N | 0) * CELL, CELL, CELL, x, y, s, s); if (dim[i] > .01) { g.globalAlpha = dim[i] * .8; box(g, INK, x, y, s, s); g.globalAlpha = 1; } };
    const num = ps >= 27;
    for (let i = 0; i < N * N; i++) {
      const c = i % N, r = i / N | 0, t = playing ? t1 - 300 - i * step : 1e9, back = !playing || t1 > end + (c + r) * 14, inn = LIFT + len / sp;
      const cx = px + c * ps, cy = py + r * ps, d = gap * Math.max(1, ps * .05);
      if (t < 0 || back) { patch(i, cx + d, cy + d, ps - 2 * d); if (num && dim[i] > .85) type(g, Math.min(99, Math.round(info.sig[i])), cx + ps / 2, cy + ps / 2 + 1, 14, SUN); }
      else box(g, '#3a2763', cx + d, cy + d, ps - 2 * d, ps - 2 * d);
      const lit = !playing || t > inn;
      box(g, lit ? info.avg[i] : '#3a2763', mx0 + c * mc, my0 + r * mc, mc - 1, mc - 1);
      if (lit && dim[i] > .01) { g.globalAlpha = dim[i] * .8; box(g, INK, mx0 + c * mc, my0 + r * mc, mc - 1, mc - 1); g.globalAlpha = 1; }
    }
    g.save(); g.beginPath(); g.rect(0, 0, mx, h); g.clip();
    if (playing) for (let i = 0; i < N * N; i++) {
      const t = t1 - 300 - i * step; if (t < 0 || t > LIFT + len / sp + 60) continue;
      const cx = px + (i % N + .5) * ps, cy = py + ((i / N | 0) + .5) * ps;
      if (t < LIFT) { const k = io(t / LIFT), s = mix(ps * 1.12, bs, k); patch(i, mix(cx, x0, k) - s / 2, mix(cy, by, k) - Math.sin(k * Math.PI) * (narrow ? 10 : 46) - s / 2, s); }
      else patch(i, x0 + (t - LIFT) * sp - bs / 2, by - bs / 2, bs);
    }
    const rest = playing ? cl((t1 - end - 250) / 300) : 1;
    if (rest) { g.globalAlpha = rest; const n = Math.floor(len / (bs * 1.25)); for (let i = 0; i < n; i++) { const p = 98 + (n - i), x = mx - (n - i) * bs * 1.25; g.globalAlpha = rest; patch(p, x, by - bs / 2, bs); } g.globalAlpha = 1; }
    g.restore();
    // names on the ground
    if (narrow) { type(g, '196 patches', 4, base + 18, 15, INK, 'left'); type(g, 'Vision transformer', w - 2, base + 18, 15, INK, 'right'); }
    else { type(g, 'One photo, cut into 196 patches', px, base + 24, 17, INK, 'left'); type(g, 'Vision transformer', mx + mw / 2, base + 24, 17); }
  }
  Site.fit(sc, draw1);
  const paint1 = () => geo1 && draw1(sc.getContext('2d'), geo1.w, geo1.h);

  function say1() {
    const [, name, v] = KINDS.find(k => k[0] === kind), n = info.sig.filter(s => s > LIMIT).length, noise = kind === 'salt' || kind === 'gauss';
    $('.im-out', skin).textContent = kind === 'clean' ? `${NOTE.clean}: the plain model gets ${v}% right.` : `${NOTE[kind]}: ${v}% right, ${(86.45 - v).toFixed(2)} points below clean.`;
    $('.im-why', skin).textContent = !masks ? 'My team’s idea: score the noise in every patch, so the model pays less attention to the bad ones.'
      : noise ? `${n} of 196 patches score above ${LIMIT} and are dimmed. Here the noise covers only part of the photo, to show the idea. The accuracy is for the plain model, without dimming.`
      : `${n ? n + ' patches are' : 'No patch is'} dimmed, because the score looks for pixel noise. Try salt and pepper or Gaussian noise. The accuracy is for the plain model, without dimming.`;
    $$('.im-col').forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === kind));
    $('.im-mask').setAttribute('aria-pressed', masks);
    $('.im-cols').style.setProperty('--now', v);
  }
  async function run1(fast) {
    const id = ++job, p = await damage(kind, masks); if (id !== job) return;
    pic = p; info = scores(p); step = fast ? 10 : 20; t1 = Site.calm ? 1e9 : 0; dirty1 = true; say1();
    if (Site.calm) { info.sig.forEach((s, i) => dim[i] = masks && s > LIMIT ? 1 : 0); paint1(); }
  }
  $('.im-cols').onclick = e => { const b = e.target.closest('.im-col'); if (b) { kind = b.dataset.kind; ran1 = true; skin.classList.add('im-up'); run1(true); } };
  $('.im-mask').onclick = () => { masks = !masks; ran1 = true; skin.classList.add('im-up'); run1(true); };
  say1();
  Site.loop(sc, dt => {
    if (Site.calm || !geo1) return;
    let go = dirty1; dirty1 = false;
    if (t1 < total() + 900) { t1 += dt; go = true; }
    for (let i = 0; i < dim.length; i++) { const to = masks && info.sig[i] > LIMIT ? 1 : 0; if (dim[i] !== to) { dim[i] = to ? Math.min(1, dim[i] + dt / 350) : Math.max(0, dim[i] - dt / 250); go = true; } }
    if (go) paint1();
  });
  if (Site.calm) skin.classList.add('im-up');
  else Site.once($('.im-scene', skin), () => { skin.classList.add('im-up'); if (!ran1) run1(false); });

  /* ---------- view 2 ---------- */
  function retina(k) {
    const cv = mk(384), g = cv.getContext('2d'), r = rng(11 + k);
    const dot = (x, y, R, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); };
    box(g, NIGHT, 0, 0, 384, 384); dot(192, 192, 178, '#ef7f4d');
    g.save(); g.beginPath(); g.arc(192, 192, 178, 0, 7); g.clip();
    poly(g, '#e06a3c', [300, 0], [384, 0], [384, 384], [120, 384]); dot(222, 200, 44, '#c93a22'); dot(222, 200, 15, '#8e2417');
    const ox = 104, oy = 188;
    const vessel = (x, y, a, len, wd, turn, d) => {
      g.strokeStyle = d % 2 ? '#8e2417' : '#a92a1b'; g.lineCap = 'round';
      for (let i = 0; i < len; i++) { const nx = x + Math.cos(a) * 9, ny = y + Math.sin(a) * 9; g.lineWidth = Math.max(1.6, wd * (1 - i / len * .6)); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; a += turn + (r() - .5) * .16; if (d && i % 7 === 5) vessel(x, y, a + (i % 2 ? .75 : -.75), len * .45 | 0, wd * .55, -turn * .4, d - 1); }
    };
    vessel(ox, oy, -1.1, 32, 9, .05, 2); vessel(ox, oy, 1.1, 32, 9, -.05, 2); vessel(ox, oy, -1.75, 20, 7, -.05, 2); vessel(ox, oy, 1.75, 20, 7, .05, 2); vessel(ox, oy, -.55, 15, 4, .02, 1); vessel(ox, oy, .5, 15, 4, -.02, 1);
    dot(ox, oy, 34, '#f6c22d'); dot(ox, oy, k === 1 ? 26 : 12, CREAM);
    if (k === 0) { for (let i = 0; i < 20; i++) { const a = r() * 6.28, q = 60 + r() * 95; dot(212 + Math.cos(a) * q, 196 + Math.sin(a) * q, 3 + r() * 6, '#7a1c14'); } for (let i = 0; i < 13; i++) box(g, '#fbe7b4', 214 + r() * 90, 226 + r() * 66, 8, 8); }
    g.restore(); return cv;
  }
  const pics = [0, 1, 2].map(retina);
  /* real downsampled grids of the photo, sorted into four flat colours */
  const grids = pics.map(p => [12, 6, 3].map(n => {
    const s = mk(n), g = s.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, n, n);
    const d = g.getImageData(0, 0, n, n).data, L = Array.from({ length: n * n }, (_, i) => .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2]), o = [...L].sort((a, b) => a - b);
    return L.map(v => ['#3a2763', '#d63f26', '#f4a48f', CREAM][Math.min(3, o.indexOf(v) / o.length * 4 | 0)]);
  }));
  const eye = $('.im-eye'), ec = $('.im-cv', eye), card = $('.im-card');
  let cur = 0, t2 = Site.calm ? 1e9 : -1, shown = '', geo2, look = [0, 0], aim = [0, 0], first2 = true, drop = false;
  const FLY = 550, SCAN = 1700, READ0 = () => drop ? 900 : 0;

  function card2(state) {
    if (state === shown) return; shown = state;
    const [name, vals] = EYES[cur], done = state !== 'read';
    $('.im-from').textContent = `Photo ${cur + 1}`; $('.im-class').textContent = done ? name : 'Reading…';
    $$('.im-bar').forEach((b, i) => { b.classList.toggle('im-top', done && i === cur); $('b', b).textContent = done ? vals[i] + '%' : ''; $('u', b).style.transform = `scaleX(${done ? vals[i] / 100 : 0})`; });
    if (state === 'pdf') eye.classList.add('im-out2');
    $('.im-out', eye).textContent = done ? `Photo ${cur + 1}: ${name.toLowerCase()}, ${vals[cur]}% confidence (sample value).` : `The network is reading photo ${cur + 1}.`;
  }
  function layout2(w, h) {
    const n = w < 560, base = h - (n ? 34 : 60);
    if (n) return { w, h, n, base, ex: w * .25, ey: 84, ew: w * .245, pw: 64, F: Math.min(160, w * .45), fx: w - Math.min(160, w * .45) - 4, fy: 14, maps: [[w * .3, 78], [w * .3 + 104, 50], [w * .3 + 176, 28]], my: 250 };
    const F = Math.min(w * .3, base - 90, 290), fx = w * .405, s = Math.min(92, (w - fx - F - 90) / 1.96), m0 = fx + F + 24;
    return { w, h, n, base, ex: w * .195, ey: base * .33, ew: w * .185, pw: Math.min(118, w * .118), F, fx, fy: (base - F) * .42, maps: [[m0, s], [m0 + s + 22, s * .62], [m0 + s * 1.62 + 44, s * .34]], my: (base - F) * .42 + F / 2 };
  }
  function draw2(g, w, h) {
    const q = geo2 = layout2(w, h), { n, base, ex, ey, ew, pw, F, fx, fy, maps, my } = q, t = t2 < 0 ? 0 : t2, a = t - READ0(), scan = cl((a - FLY) / SCAN);
    g.clearRect(0, 0, w, h);
    const open = t2 < 0 || t > 520 || !drop ? 1 : Math.max(.06, Math.abs(1 - 2 * cl(t / 520)));
    // light from the pupil to the back of the eye
    const ix = ex + look[0] * ew * .16, iy = ey + look[1] * ew * .07;
    poly(g, LIGHT, [ix, iy - ew * .1], [fx, fy], [fx, fy + F], [ix, iy + ew * .1]);
    // eye
    const alm = (s, up, dn) => { g.beginPath(); g.moveTo(ex - ew * s, ey); g.quadraticCurveTo(ex, ey - ew * up, ex + ew * s, ey); g.quadraticCurveTo(ex, ey + ew * dn, ex - ew * s, ey); };
    alm(1.05, 1.5, 1.3); g.fillStyle = '#f4a48f'; g.fill(); g.save(); g.clip(); poly(g, '#e98a5d', [ex + ew * .1, ey + ew], [ex + ew * 1.1, ey - ew], [ex + ew * 1.1, ey + ew]); g.restore();
    g.save(); alm(.88, 1.05 * open, .88 * open); g.fillStyle = CREAM; g.fill(); g.clip();
    const disc = (R, f, a0 = 0, a1 = 7) => { g.fillStyle = f; g.beginPath(); g.moveTo(ix, iy); g.arc(ix, iy, R, a0, a1); g.fill(); };
    disc(ew * .42, INK); disc(ew * .385, '#ef7f4d'); for (let i = 0; i < 14; i++) disc(ew * .385, i % 2 ? '#f6c22d' : '#ef7f4d', i / 14 * 6.2832, (i + 1) / 14 * 6.2832); disc(ew * .28, '#c93a22'); disc(ew * .2, INK);
    box(g, '#fff', ix + ew * .07, iy - ew * .17, ew * .1, ew * .1);
    g.restore();
    g.strokeStyle = INK; g.lineWidth = Math.max(4, ew * .045); g.beginPath(); g.moveTo(ex - ew * .9, ey); g.quadraticCurveTo(ex, ey - ew * 1.05 * open, ex + ew * .9, ey); g.stroke();
    for (let i = 1; i < 10; i++) { const k = i / 10, x = mix(ex - ew * .88, ex + ew * .88, k), y = ey - ew * 1.05 * open * 2 * k * (1 - k), d = (k - .5) * ew * .28; poly(g, INK, [x - 4, y], [x + 4, y], [x + d, y - ew * .17]); }
    // frame with the photo being read
    if (!n) { for (const x of [fx + F * .16, fx + F * .78]) { box(g, INK, x, fy + F, 14, base - fy - F); box(g, '#0e0818', x + 9, fy + F, 5, base - fy - F); } }
    box(g, '#1a3a80', fx + 8, fy + 8, F + 6, F + 6); box(g, INK, fx - 6, fy - 6, F + 12, F + 12);
    const fly = io(a / FLY);
    if (t2 < 0 || fly >= 1) g.drawImage(pics[cur], fx, fy, F, F);
    // the photos
    pics.forEach((p, i) => {
      const k = drop && t2 >= 0 ? ease((t - i * 170) / 520) : 1, x = i * (pw + (n ? 8 : 14)), y = mix(-pw - 30, base - pw - 6, k);
      box(g, i === cur ? SUN : CREAM, x, y - 6, pw + 6, pw + 12); g.drawImage(p, x + 5, y, pw - 4, pw - 4);
    });
    if (t2 >= 0 && a > 0 && fly < 1) { const x0 = cur * (pw + (n ? 8 : 14)) + 5, y0 = base - pw - 6, s = mix(pw - 4, F, fly); g.drawImage(pics[cur], mix(x0, fx, fly), mix(y0, fy, fly), s, s); }
    // network: each grid fills as the window moves
    const G = 12, at = Math.min(G * G - 1, scan * G * G | 0), reading = scan > 0 && scan < 1;
    maps.forEach(([x, s], m) => {
      const c = [12, 6, 3][m], cs = s / c, y = my - s / 2, fill = t2 < 0 ? 0 : cl(scan * 1.12 - m * .06) * c * c;
      for (let k = 2; k; k--) { box(g, '#0e0818', x + k * 7, y - k * 7, s + 4, s + 4); box(g, k % 2 ? RED : SUN, x + k * 7, y - k * 7, s, s); }
      box(g, INK, x - 3, y - 3, s + 6, s + 6);
      for (let i = 0; i < c * c; i++) box(g, i < fill ? grids[cur][m][i] : '#3a2763', x + i % c * cs, y + (i / c | 0) * cs, cs - (cs > 9 ? 1 : .5), cs - (cs > 9 ? 1 : .5));
    });
    if (reading) {
      const ws = F / G * 3, wx = fx + Math.min(F - ws, at % G * F / G), wy = fy + Math.min(F - ws, (at / G | 0) * F / G), [x, s] = maps[0], cs = s / G, cx = x + at % G * cs, cy = my - s / 2 + (at / G | 0) * cs;
      g.strokeStyle = SUN; g.lineWidth = 2; g.beginPath(); g.moveTo(wx + ws, wy); g.lineTo(cx, cy); g.moveTo(wx + ws, wy + ws); g.lineTo(cx, cy + cs); g.stroke();
      g.lineWidth = 4; g.strokeRect(wx, wy, ws, ws); box(g, SUN, cx - 1, cy - 1, cs + 2, cs + 2);
    }
    if (n) { type(g, 'Convolutional network', w * .3, my + 58, 15, CREAM, 'left'); type(g, 'Photos dropped in', 0, base + 18, 15, CREAM, 'left'); }
    else { type(g, 'Photos dropped in', 0, base + 24, 17, CREAM, 'left'); type(g, 'Photo being read', fx + F / 2, base + 24, 17, CREAM); type(g, w < 760 ? 'Network' : 'Convolutional network', maps[0][0] - 4, base + 24, 17, CREAM, 'left'); }
  }
  Site.fit(ec, draw2);
  const frame2 = () => geo2 && draw2(ec.getContext('2d'), geo2.w, geo2.h);
  $$('.im-pdf canvas').forEach((c, i) => c.getContext('2d').drawImage(pics[i], 0, 0, 96, 96));
  function run2(i, all) {
    cur = i; drop = all; $$('[data-photo]').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    shown = ''; if (Site.calm) { card2('pdf'); frame2(); return; }
    t2 = 0; card2('read');
  }
  $('.im-foot .tools', eye).onclick = e => { const b = e.target.closest('[data-photo]'); if (b) run2(+b.dataset.photo, false); };
  card2('read');
  eye.addEventListener('pointermove', e => { const b = ec.getBoundingClientRect(); if (geo2) aim = [Math.max(-1, Math.min(1, (e.clientX - b.left - geo2.ex) / 300)), Math.max(-1, Math.min(1, (e.clientY - b.top - geo2.ey) / 300))]; });
  Site.loop(ec, dt => {
    if (Site.calm || !geo2 || t2 < 0) return;
    const end = READ0() + FLY + SCAN; let go = false;
    if (t2 < end + 1200) { t2 += dt; go = true; card2(t2 < end ? 'read' : t2 < end + 600 ? 'card' : 'pdf'); }
    if (Math.abs(aim[0] - look[0]) + Math.abs(aim[1] - look[1]) > .01) { look = look.map((v, i) => v + (aim[i] - v) * Math.min(1, dt / 120)); go = true; }
    if (go) frame2();
  });

  /* ---------- switch, with a wipe of square patches ---------- */
  const wipe = $('.im-wipe'); let turn = 0;
  function show(v) {
    root.dataset.view = v; skin.hidden = v !== 'skin'; eye.hidden = v === 'skin';
    if (v === 'eye' && first2) { first2 = false; run2(0, true); }
  }
  $('.im-switch').onclick = e => {
    const b = e.target.closest('[data-go]'), v = b && b.dataset.go; if (!v || b.getAttribute('aria-pressed') === 'true') return;
    $$('[data-go]').forEach(x => x.setAttribute('aria-pressed', x === b));
    if (Site.calm) return show(v);
    const id = ++turn, g = wipe.getContext('2d'), t0 = performance.now(), col = v === 'eye' ? BLUE : SUN; let done = false;
    const step = now => {
      if (id !== turn) return;
      const t = (now - t0) / 300, out = t > 1.55; if (t > 1.5 && !done) { done = true; show(v); }
      const W = wipe.width = wipe.clientWidth, H = wipe.height = wipe.clientHeight, P = Math.max(48, W / 14), cs = Math.ceil(W / P), rs = Math.ceil(H / P);
      g.fillStyle = col;
      for (let r = 0; r < rs; r++) for (let c = 0; c < cs; c++) { const d = (c / cs + r / rs) * .25, k = out ? 1 - ease(t - 1.55 - d) : ease((t - d) * 1.1), s = P * k; if (s > .5) g.fillRect(c * P + (P - s) / 2 - .5, r * P + (P - s) / 2 - .5, s + 1, s + 1); }
      if (t < 3.1) requestAnimationFrame(step); else g.clearRect(0, 0, W, H);
    };
    requestAnimationFrame(step);
  };
  if (document.fonts) document.fonts.ready.then(() => { paint1(); frame2(); });
}
