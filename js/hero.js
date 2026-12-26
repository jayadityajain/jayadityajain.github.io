/* Hero: smear noise on the picture. Each patch is scored from its own pixels
   (Immerkaer's 1996 noise estimate), and patches that score too high are masked.
   The city moves on its own layer, so the score only ever sees the still picture plus noise. */
{
  const cv = document.getElementById('town'), g = cv.getContext('2d');
  const hero = document.getElementById('hero'), read = document.getElementById('town-read');
  const calm = Site.calm, LIMIT = 9;     // noise sigma, in grey levels, above which a patch is masked
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  let W = 0, H = 0, P, cols, rows, V, d, dMax = 2;
  let still, noisy, plus, minus, plusIm, minusIm;         // still picture and picture with noise, in screen pixels
  let sig, fade, stale, box = null, fresh = null;         // per patch; box holds all noise, fresh what is not uploaded yet
  let back, front, snap, tmp, water, lights = [];
  let mode, oldMode, masks = true, touched = false, demo = 0, T = 0, flip = -1, rise = -1, spread = [];

  const hour = +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Berlin' }).format(new Date());
  mode = oldMode = hour >= 7 && hour < 18 ? 'day' : 'night';

  /* ---------- pictures ---------- */
  function surfaces() {
    back = canvas(W * d, H * d); front = canvas(W * d, H * d);
    for (const [c, layer] of [[back, 'back'], [front, 'front']]) { const k = c.getContext('2d'); k.setTransform(c.width / W, 0, 0, c.height / H, 0, 0); drawRegensburg(k, W, H, SKIES[mode], layer); }
    const k = canvas(W, H).getContext('2d', { willReadFrequently: true });
    drawRegensburg(k, W, H, SKIES[mode], 'back'); drawRegensburg(k, W, H, SKIES[mode], 'front');
    return k.getImageData(0, 0, W, H).data;
  }

  function build() {
    const old = noisy && box && { still, noisy, W, H, V };
    W = Math.max(300, cv.clientWidth); H = Math.max(200, cv.clientHeight); d = Math.min(dMax, devicePixelRatio || 1);
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    P = W < 700 ? 24 : 36; cols = Math.ceil(W / P); rows = Math.ceil(H / P); V = Town.view(W, H);
    still = surfaces(); noisy = still.slice();
    plus = canvas(W, H); minus = canvas(W, H); plusIm = new ImageData(W, H); minusIm = new ImageData(W, H);
    snap = canvas(cv.width, cv.height); tmp = canvas(cv.width, cv.height);
    sig = new Float32Array(cols * rows); fade = new Float32Array(cols * rows); stale = new Set(); box = fresh = null; flip = -1;
    spread = Array.from(sig, () => [Math.random(), Math.random(), Math.random()]);

    water = new Path2D(); water.rect(-600, 460, 1212, 200); water.rect(612, 567, 1700, 90);
    Town.arches.forEach((x, i) => {        // the bridge tower hides the left part of the first arch
      const cut = i ? 0 : Math.acos(22 / 51), l = x - Math.cos(cut) * 51;
      water.moveTo(l, 567); water.lineTo(l, 514 - Math.sin(cut) * 51); water.arc(x, 514, 51, Math.PI + cut, 0); water.lineTo(x + 51, 562); water.closePath();
    });
    const l = -V.x / V.S, r = (W - V.x) / V.S;
    const floor = x => x > 700 ? Town.deck(x) - 1 : 446;    // the bridge hides what is below its deck
    lights = Town.windows().filter(([x, y]) => x > l - 10 && x < r && !(x > 440 && x < 716) && floor(x) - y > 5).map(([x, y, on]) => [x, y, on, Math.min(16, floor(x) - y)]);
    V.l = l; V.r = r; cast();
    if (old) carry(old);
    hero.dataset.sky = mode;
  }

  // after a resize, put the old noise back on the same spot of the city
  function carry(o) {
    const k = o.V.S / V.S;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const a = Math.round((x - V.x) * k + o.V.x), b = Math.round((y - V.y) * k + o.V.y);
      if (a < 0 || b < 0 || a >= o.W || b >= o.H) continue;
      const i = (y * W + x) * 4, j = (b * o.W + a) * 4;
      let any = false;
      for (let q = 0; q < 3; q++) { const n = o.noisy[j + q] - o.still[j + q]; if (n) { noisy[i + q] = still[i + q] + n; any = true; } }
      if (any) mark(x, y, 1, 1);
    }
  }

  /* ---------- noise and score ---------- */
  const join = (b, x, y, w, h) => b ? [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x + w), Math.max(b[3], y + h)] : [x, y, x + w, y + h];
  function mark(x, y, w, h) {
    box = join(box, x, y, w, h); fresh = join(fresh, x, y, w, h);
    for (let r = Math.floor(y / P); r <= Math.min(rows - 1, Math.floor((y + h - 1) / P)); r++)
      for (let c = Math.floor(x / P); c <= Math.min(cols - 1, Math.floor((x + w - 1) / P)); c++) stale.add(r * cols + c);
  }

  // sigma of one patch from its pixels only; the 3x3 kernel cancels flat areas and straight edges
  const L = new Float32Array(36 * 36), D = new Float32Array(34 * 34);
  function score(c, r) {
    const x = c * P, y = r * P, w = Math.min(P, W - x), h = Math.min(P, H - y);
    if (w < 4 || h < 4) return 0;
    for (let j = 0, i = 0; j < h; j++) for (let k = ((y + j) * W + x) * 4, e = k + w * 4; k < e; k += 4) L[i++] = .299 * noisy[k] + .587 * noisy[k + 1] + .114 * noisy[k + 2];
    let n = 0;
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const k = j * w + i;
      D[n++] = Math.abs(L[k-w-1] - 2*L[k-w] + L[k-w+1] - 2*L[k-1] + 4*L[k] - 2*L[k+1] + L[k+w-1] - 2*L[k+w] + L[k+w+1]);
    }
    return D.subarray(0, n).sort()[n >> 1] / 6 / .6745;   // median, so one hard edge does not count as noise
  }

  function smear(x, y, rad) {
    const x0 = Math.max(0, Math.floor(x - rad)), y0 = Math.max(0, Math.floor(y - rad));
    const w = Math.min(W, Math.ceil(x + rad)) - x0, h = Math.min(H, Math.ceil(y + rad)) - y0;
    if (w < 1 || h < 1) return;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const dx = x0 + i - x, dy = y0 + j - y, q = 1 - Math.sqrt(dx * dx + dy * dy) / rad; if (q <= 0) continue;
      const k = ((y0 + j) * W + x0 + i) * 4, n = (Math.random() + Math.random() + Math.random() - 1.5) * 150 * Math.min(1, q * 1.6);
      noisy[k] += n; noisy[k + 1] += n * .9; noisy[k + 2] += n * 1.1;
    }
    mark(x0, y0, w, h); wake();
  }

  // noise is shown as light added and light taken away, so it also lies over whatever moves below it
  function upload() {
    const [x0, y0, x1, y1] = fresh, a = plusIm.data, b = minusIm.data;
    for (let y = y0; y < y1; y++) for (let k = (y * W + x0) * 4, e = (y * W + x1) * 4; k < e; k += 4) {
      const r = noisy[k] - still[k], q = noisy[k + 1] - still[k + 1], s = noisy[k + 2] - still[k + 2], on = r || q || s ? 255 : 0;
      a[k] = r; a[k + 1] = q; a[k + 2] = s; b[k] = -r; b[k + 1] = -q; b[k + 2] = -s; a[k + 3] = b[k + 3] = on;
    }
    plus.getContext('2d').putImageData(plusIm, 0, 0, x0, y0, x1 - x0, y1 - y0);
    minus.getContext('2d').putImageData(minusIm, 0, 0, x0, y0, x1 - x0, y1 - y0);
    fresh = null;
  }

  /* ---------- the living city, in the 1600 x 620 space of scene.js ---------- */
  const mod = (a, n) => ((a % n) + n) % n;
  const glints = [[60,560,190],[330,592,120],[520,530,90],[700,584,210],[980,566,130],[1180,600,240],[1330,540,110],[1480,574,170],[-240,582,200],[1720,592,180],[200,500,90],[820,524,70],[1100,506,60],[-60,528,130],[1600,520,80],[420,612,150],[1290,614,120]];
  const clouds = [[260, 70, 1, 7], [820, 34, 1.25, 10], [1420, 96, .9, 6], [-160, 128, .75, 5], [1900, 60, 1.1, 8]];
  const toss = n => mod(Math.sin(n * 12.9898) * 43758.5453, 1);
  const stars = Array.from({ length: 46 }, (_, i) => [toss(i + 1) * 2800 - 600, toss(i + 90) * 270 - 70, 3 + i % 3 * 1.5, i * 1.7]);
  let boat, people = [], birds = null, nextBirds = 3, nextLight = 0;
  const shirts = ['#d63f26', '#2450a8', '#fff3da', '#ef7f4d'];

  function cast() {
    const r = Math.min(V.r, 2200);
    if (!boat) boat = { x: Math.min(1010, r - 90), way: -1 };
    if (!people.length) people = [
      { kind: 'bike', x: 740, v: 62, c: 0 }, { kind: 'walk', x: 850, v: -15, c: 1 }, { kind: 'walk', x: 872, v: -15, c: 3 },
      { kind: 'dog', x: 960, v: 18, c: 2 }, { kind: 'walk', x: 1260, v: 20, c: 0 }, { kind: 'bike', x: 1500, v: -54, c: 2 }, { kind: 'walk', x: 1420, v: -17, c: 1 }];
  }
  function flock(x, y, n = 6) { birds = { x, y, way: x > (V.l + V.r) / 2 ? -1 : 1, n, t: 0 }; }

  function live(s) {
    T += s;
    boat.x += boat.way * 34 * s;
    if (boat.x < V.l - 220) boat.way = 1; if (boat.x > Math.min(V.r, 2300) + 220) boat.way = -1;
    const end = Math.min(V.r + 40, 2290);
    for (const p of people) {
      p.x += p.v * s;
      if (p.x < 670) { p.v = Math.abs(p.v); p.x = 670; } if (p.x > end) { p.v = -Math.abs(p.v); p.x = end; }
    }
    if (birds) { birds.t += s; birds.x += birds.way * 95 * s; birds.y -= 13 * s; if (birds.x < V.l - 160 || birds.x > V.r + 160) { birds = null; nextBirds = T + 7; } }
    else if (T > nextBirds && mode === 'day') flock(V.l - 100, 200);
    if (mode === 'night' && T > nextLight && lights.length) { nextLight = T + .16 + Math.random() * .4; const w = lights[Math.random() * lights.length | 0]; w[2] = !w[2]; }
  }

  function world() {
    const c = SKIES[mode], night = mode === 'night', k = d * V.S;
    const R = (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(x, y, a, b); };
    const shape = (f, ...p) => { g.fillStyle = f; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
    const space = () => g.setTransform(k, 0, 0, k, V.x * d, V.y * d);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); space();

    if (night) for (const [x, y, a, f] of stars) { const z = a * (.65 + .35 * Math.sin(T * 1.6 + f)); if (Math.hypot(x - 1180, y - 150) > 95) R(x - z / 2, y - z / 2, z, z, c.sun); }
    const span = V.r - V.l + 440;
    for (const [x0, y, z, v] of clouds) {
      const x = V.l - 220 + mod(x0 - V.l + T * v, Math.max(span, 1500));
      g.fillStyle = night ? c.far : '#fff8e1'; g.fillRect(x, y, 150 * z, 20 * z); g.fillRect(x + 24 * z, y - 18 * z, 84 * z, 18 * z); g.fillRect(x + 42 * z, y - 36 * z, 36 * z, 18 * z);
      R(x + 18 * z, y + 20 * z, 96 * z, 9 * z, night ? '#33225a' : '#fbe08e');
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(front, 0, 0); space();

    if (night) { g.fillStyle = c.window; g.beginPath(); for (const [x, y, on, h] of lights) if (on) g.rect(x, y, 10, h); g.fill(); }

    // water: glints drift east with the Danube, which is to the left from here
    g.save(); g.clip(water); g.fillStyle = c.riverLight; g.beginPath();
    glints.forEach(([x0, y, a], i) => { const w = a * (.72 + .28 * Math.sin(T * .9 + i * 2)), x = V.l - 260 + mod(x0 - V.l + 260 - T * (10 + (y - 490) * .16), Math.max(span + 80, 1700)); g.roundRect(x + (a - w) / 2, y, w, 7, 3.5); });
    g.fill();
    if (night) { g.fillStyle = c.sun; for (let i = 0; i < 6; i++) g.fillRect(1180 - 44 + i * 5 + Math.sin(T * 1.3 + i) * 9, 520 + i * 16, 88 - i * 10, 5); }
    ship(c, night, R, shape); g.restore();

    g.save(); g.beginPath(); g.rect(704, 300, 1600, 200); g.clip();
    for (const p of people) if (!(night && p.kind === 'dog')) person(p, c, night, R);
    g.restore();
    Town.hands(g, c);

    if (birds && !night) {
      g.strokeStyle = c.ink; g.lineWidth = 3; g.lineJoin = 'miter'; g.beginPath();
      for (let i = 0; i < birds.n; i++) {
        const out = Math.min(1, birds.t * .9), x = birds.x - birds.way * (i * 25) * out, y = birds.y + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * 13 + Math.sin(T * 2 + i) * 4) * out, u = Math.sin(T * 9 + i * 1.3) * 6;
        g.moveTo(x - 10, y - u); g.lineTo(x, y); g.lineTo(x + 10, y - u);
      }
      g.stroke();
    }
  }

  function ship(c, night, R, shape) {
    g.save(); g.translate(boat.x, 1.5 * Math.sin(T * 1.7)); g.scale(-boat.way, 1);       // drawn with its bow to the left
    const hull = night ? '#b9a7c9' : '#fff3da', low = night ? '#8e2f45' : '#d63f26', glass = night ? '#ffc93c' : '#21142e';
    R(-44, 497, 86, 9, low); R(-38, 506, 80, 24, hull); R(42, 506, 10, 24, c.shade);
    for (let i = 0; i < 5; i++) R(-32 + i * 15, 511, 10, 11, glass);
    R(24, 482, 11, 16, c.ink); R(24, 486, 11, 4, '#f6c22d');
    shape(hull, -92, 528, 78, 528, 72, 556, -74, 556); shape(low, -83, 542, 75, 542, 72, 556, -74, 556);
    R(78, 508, 2.5, 22, c.ink); R(80, 508, 16 + 2 * Math.sin(T * 6), 5, '#fff'); R(80, 513, 16 + 2 * Math.sin(T * 6 + .6), 5, '#d63f26');
    g.fillStyle = night ? c.riverLight : '#fff'; for (let i = 0; i < 3; i++) g.fillRect(82 + i * 34 + mod(T * 22, 34) * .5, 553 + i % 2 * 4, 22 - i * 5, 4);
    R(-96, 555, 26, 4, night ? c.riverLight : '#fff');
    g.restore();
  }

  function person(p, c, night, R) {
    const way = Math.sign(p.v), step = T * Math.abs(p.v) * .32 + p.c, ink = c.ink, skin = night ? '#b98a93' : '#a85a3a';
    g.save(); g.translate(p.x, Town.deck(p.x) + 1); g.scale(way * 1.25, 1.25);
    g.strokeStyle = ink; g.lineWidth = 2.2; g.beginPath();
    if (p.kind === 'bike') {
      if (night) { g.fillStyle = 'rgba(255,201,60,.55)'; g.beginPath(); g.moveTo(12, -14); g.lineTo(58, -8); g.lineTo(58, 0); g.lineTo(30, 0); g.fill(); }
      const a = T * Math.abs(p.v) * .09, px = Math.cos(a) * 3.4, py = Math.sin(a) * 3.4;
      g.beginPath(); g.arc(-9, -6.5, 6, 0, 7); g.moveTo(15, -6.5); g.arc(9, -6.5, 6, 0, 7);
      g.moveTo(-9, -6.5); g.lineTo(-4, -14); g.lineTo(6, -14); g.lineTo(9, -6.5); g.moveTo(-4, -14); g.lineTo(0, -6); g.lineTo(6, -14); g.lineTo(6, -18); g.lineTo(9, -18);
      g.moveTo(-4, -17); g.lineTo(3 + px * .5, -12 + py * .4); g.lineTo(px, -5 + py); g.stroke();
      g.strokeStyle = shirts[p.c]; g.lineWidth = 5; g.beginPath(); g.moveTo(-4, -16); g.lineTo(1, -25); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(1, -24); g.lineTo(8, -18.5); g.stroke();
      g.fillStyle = skin; g.beginPath(); g.arc(3, -30, 3.4, 0, 7); g.fill(); R(-1, -34.5, 8, 3, ink);
    } else {
      const q = Math.sin(step) * 4.5;
      g.moveTo(0, -11); g.lineTo(q, 0); g.moveTo(0, -11); g.lineTo(-q, 0); g.stroke();
      R(-3.2, -22, 6.4, 12, shirts[p.c]); g.fillStyle = skin; g.beginPath(); g.arc(.6, -26, 3.4, 0, 7); g.fill(); R(-3, -30, 6.4, 2.6, ink);
      if (p.kind === 'dog') { R(13, -8, 10, 4.5, ink); R(21, -12, 5, 5, ink); R(14 + q * .4, -4, 1.8, 4, ink); R(20 - q * .4, -4, 1.8, 4, ink); g.lineWidth = 1; g.beginPath(); g.moveTo(3, -15); g.lineTo(21, -9); g.stroke(); }
    }
    g.restore();
  }

  /* ---------- patches that turn over or fly in ---------- */
  const SWEEP = 640, TURN = 280, late = (c, r) => (c + r * .45) / (cols + rows * .45) * SWEEP;
  const copy = to => { const k = to.getContext('2d'); k.globalCompositeOperation = 'copy'; k.drawImage(cv, 0, 0); };
  const patch = (from, c, r, x, y, a, b) => { const q = P * d, sx = c * q, sy = r * q, w = Math.min(q, cv.width - sx), h = Math.min(q, cv.height - sy); if (w > 0 && h > 0 && a > 0) g.drawImage(from, sx, sy, w, h, x * d, y * d, w * a, h * b); };

  function turning() {                   // day and night: a diagonal front of patches flips over
    copy(tmp); g.setTransform(1, 0, 0, 1, 0, 0);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const p = (flip - late(c, r)) / TURN; if (p >= 1) continue;
      if (p <= 0) { const x = Math.round(c * P * d), y = Math.round(r * P * d), h = Math.min(Math.round(P * d), cv.height - y); if (h > 0) g.drawImage(snap, x, y, cv.width - x, h, x, y, cv.width - x, h); break; }   // the rest of the row still waits
      const a = Math.abs(Math.cos(p * Math.PI)); g.fillStyle = '#21142e'; g.fillRect(c * P * d, r * P * d, P * d, P * d);
      patch(p < .5 ? snap : tmp, c, r, c * P + P * (1 - a) / 2, r * P, a, 1);
    }
  }
  function rising() {                    // first load: the city is put together from its patches
    copy(tmp); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = SKIES[mode].sky; g.fillRect(0, 0, cv.width, cv.height);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const [a, b, e] = spread[r * cols + c], p = Math.max(0, Math.min(1, (rise - (rows - 1 - r) / rows * 400 - e * 220) / 420)), q = 1 - (1 - p) ** 3;
      patch(tmp, c, r, c * P + (a - .5) * 260 * (1 - q) + P * (1 - q) / 2, r * P + (b - .8) * 200 * (1 - q) + P * (1 - q) / 2, q, q);
    }
  }

  /* ---------- frame ---------- */
  function paint(ms, bare) {
    world();
    if (rise >= 0) { rising(); rise += ms; if (rise > 1080) rise = -1; }
    if (flip >= 0) { turning(); flip += ms; if (flip > SWEEP + TURN) { flip = -1; oldMode = mode; } }
    if (bare) return;
    if (fresh) upload();
    if (stale.size) { let n = calm ? 1e9 : 90; for (const i of stale) { if (!n--) break; stale.delete(i); sig[i] = score(i % cols, Math.floor(i / cols)); } }
    g.setTransform(d, 0, 0, d, 0, 0);
    if (box) {
      const [x, y, x1, y1] = box, w = x1 - x, h = y1 - y; g.imageSmoothingEnabled = false;
      g.globalCompositeOperation = 'difference'; g.drawImage(minus, x, y, w, h, x, y, w, h);
      g.globalCompositeOperation = 'lighter'; g.drawImage(plus, x, y, w, h, x, y, w, h);
      g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true;
    }
    let n = 0; const f = ms / 16.7;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${P * .36}px "Atkinson Hyperlegible Next", Verdana, sans-serif`;
    for (let i = 0; i < sig.length; i++) {
      const bad = sig[i] > LIMIT; if (bad) n++;
      const goal = bad && masks ? 1 : 0;
      if (fade[i] !== goal) fade[i] = calm ? goal : Math.max(0, Math.min(1, fade[i] + (goal ? .09 : -.14) * f));
      if (!fade[i]) continue;
      const c = i % cols, r = Math.floor(i / cols), x = c * P, y = r * P, s = P * fade[i], o = (P - s) / 2;
      const day = (flip >= 0 && flip < late(c, r) + TURN / 2 ? oldMode : mode) === 'day', ink = SKIES[day ? 'day' : 'night'].ink;
      g.fillStyle = day ? ink : '#f6c22d'; g.fillRect(x + o, y + o, s, s);
      if (fade[i] > .9) { g.fillStyle = day ? '#f6c22d' : ink; g.fillText(Math.min(99, Math.round(sig[i])), x + P / 2, y + P / 2 + 1); }
    }
    const say = n ? `${n} of ${sig.length} patches ${masks ? 'masked' : 'corrupted, mask is off'}` : `${sig.length} patches, all clean`;
    if (read.textContent !== say) read.textContent = say;
  }
  let raf = 0, slow = 0, seen = 0;
  function wake() { if (calm && !raf) raf = requestAnimationFrame(() => { raf = 0; if (W) paint(16); }); }
  function frame(ms) {
    if (!W) return;
    live(ms / 1000); paint(ms || 16);
    if (d > 1 && T > 2 && ++seen <= 90) { slow += ms; if (seen === 90) { if (slow / 90 > 27) { dMax = 1; build(); } seen = slow = 0; } }   // too slow at full sharpness
  }

  /* ---------- controls ---------- */
  let last = null;
  const at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const drag = e => {
    const [x, y] = at(e), rad = W < 700 ? 34 : 52;
    if (last) { const n = Math.max(1, Math.ceil(Math.hypot(x - last[0], y - last[1]) / (rad * .5))); for (let i = 1; i <= n; i++) smear(last[0] + (x - last[0]) * i / n, last[1] + (y - last[1]) * i / n, rad); }
    else smear(x, y, rad);
    last = [x, y]; touched = true; rise = -1;
  };
  cv.addEventListener('pointerdown', e => {
    last = null; if (e.pointerType === 'mouse') cv.setPointerCapture(e.pointerId); drag(e);
    if (!birds) { const y = (last[1] - V.y) / V.S; if (y < 400) flock((last[0] - V.x) / V.S, y - 20); }     // startled birds
  });
  cv.addEventListener('pointermove', e => { if (e.buttons) drag(e); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { last = null; });

  hero.querySelector('.tools').addEventListener('click', e => { if (!W) e.stopPropagation(); }, true);   // nothing is drawn yet
  document.getElementById('town-clean').onclick = () => { touched = true; noisy.set(still); sig.fill(0); stale.clear(); if (box) fresh = box; if (fresh) upload(); box = null; wake(); };
  document.getElementById('town-noise').onclick = () => { touched = true; for (let i = 0; i < 9; i++) smear(Math.random() * W, H * (.2 + Math.random() * .75), W < 700 ? 40 : 70); };
  document.getElementById('town-mask').onclick = e => { masks = !masks; e.currentTarget.setAttribute('aria-pressed', masks); touched = true; wake(); };
  document.getElementById('town-sky').onclick = () => {
    if (!calm) { rise = -1; paint(0, true); copy(snap); wipe(); }
    oldMode = mode; mode = mode === 'day' ? 'night' : 'day'; birds = null; nextBirds = T + 2;
    const was = still; still = surfaces();                // the noise stays, only the picture under it changes
    if (box) { const n = noisy.slice(); for (let i = 0; i < n.length; i++) noisy[i] = still[i] + n[i] - was[i]; fresh = box; const old = sig.slice(); old.forEach((s, i) => { if (s) stale.add(i); }); }
    else noisy.set(still);
    flip = calm ? -1 : 0; hero.dataset.sky = mode; wake();
  };

  // the text above the picture changes along the same front: a copy in the old colours is cut away
  function wipe() {
    hero.querySelector('.hero-old')?.remove();
    const o = document.createElement('div'); o.className = 'hero-old'; o.inert = true; o.setAttribute('aria-hidden', 'true');
    for (const e of hero.querySelectorAll(':scope>nav,:scope>.intro')) o.append(e.cloneNode(true));
    for (const e of o.querySelectorAll('[id]')) e.removeAttribute('id');
    o.style.cssText = `height:${cv.offsetTop}px;background:${SKIES[mode].sky};color:${SKIES[mode].text}`;
    hero.append(o);
    o.animate({ clipPath: ['inset(0 0 0 0)', 'inset(0 0 0 100%)'] }, { delay: TURN / 2, duration: SWEEP * .9, easing: `steps(${cols})`, fill: 'both' }).onfinish = () => o.remove();
  }

  // opening move: one stroke of noise crosses the bridge, then waits for you
  function open() {
    const pt = t => [W * (.5 + .4 * t), H * (.76 - .34 * Math.sin(t * 2.6))], rad = () => W < 700 ? 30 : 46;
    if (calm) { for (let t = 0; t <= 1; t += .05) smear(...pt(t), rad()); return; }
    const step = () => { if (touched || demo > 1) return; smear(...pt(demo), rad()); demo += .03; setTimeout(step, 38); };
    setTimeout(step, 1300);
  }
  let timer = 0;
  new ResizeObserver(() => {
    if (!cv.clientWidth || (cv.clientWidth === W && cv.clientHeight === H)) return;
    if (!W) { build(); if (calm) wake(); else { rise = 0; paint(0); Site.loop(cv, frame); } open(); return; }
    clearTimeout(timer); timer = setTimeout(() => { build(); paint(16); }, 90);
  }).observe(cv);

  const clock = document.getElementById('clock');
  const tell = () => { clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' }).format(new Date()); wake(); };
  tell(); setInterval(tell, 15000);
}
