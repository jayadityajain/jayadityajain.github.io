/* Footer picture: a clear layer over #town2 with moving water, windows that light up, sky and a boat.
   It reads the drawing itself (rendered once in marker colours) to learn where water, sky and windows are,
   so it keeps fitting when the drawing changes. */
{
  const foot = document.getElementById('contact'), town = document.getElementById('town2');
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  cv.id = 'contact-life'; cv.setAttribute('aria-hidden', 'true'); town.after(cv);

  const RIVER = 1, SKY = 2, SUN = 3, PANE = 4, mark = n => '#00ff0' + n;
  const rnd = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  let m = null;                                             // everything known about the current drawing
  let lit = 0, boat = 0, moored = 0, clock = 0;             // windows on, trip 0..1, ms since mooring, ms on screen

  /* draw the city off screen with some palette colours swapped */
  function render(W, H, d, sky, swap, read) {
    const c = canvas(W, H), g = c.getContext('2d', { willReadFrequently: !!read }), pal = SKIES[sky], keep = { ...pal };
    let T = null; const scale = g.scale;
    g.scale = function (a, b) { scale.call(this, a, b); T = T || this.getTransform(); };
    g.setTransform(d, 0, 0, d, 0, 0);
    try { Object.assign(pal, swap); drawRegensburg(g, W / d, H / d, pal); } finally { Object.assign(pal, keep); }
    return { c, g, T };
  }

  function build() {
    const sky = foot.dataset.sky, w = town.clientWidth, h = town.clientHeight;
    if (!sky || !w || !h || !SKIES[sky]) return;
    const d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d), night = sky === 'night';
    const map = render(W, H, d, sky, { window: mark(PANE), river: mark(RIVER), riverLight: mark(RIVER), sky: mark(SKY), sun: mark(SUN) }, true);
    const px = map.g.getImageData(0, 0, W, H).data, kind = new Uint8Array(W * H);
    for (let i = 0, j = 0; i < kind.length; i++, j += 4) if (px[j] === 0 && px[j + 1] === 255 && px[j + 2] < 5) kind[i] = px[j + 2];

    // the scene's own scale rule, or the transform it really used if that is close to it
    const S0 = Math.max(w / 2600, h / 655) * d; let k = S0, ox = (W - 1600 * S0) * (w < 700 ? .3 : .5), oy = H - 620 * S0;
    if (map.T && map.T.a > S0 * .5 && map.T.a < S0 * 2) { k = map.T.a; ox = map.T.e; oy = map.T.f; }
    const next = { sky, night, w, h, W, H, k, ox, oy, left: -ox / k, right: (W - ox) / k, panes: [], glints: [], echoes: [], stars: [] };

    // water: free stretches of river in a few rows, each with some drifting glints
    let n = 0;
    for (let y = 466; y < 620; y += 13) {
      const row = Math.round(oy + y * k); if (row < 0 || row >= H) continue;
      for (let x = 0, a = -1; x <= W; x++) {
        const wet = x < W && kind[row * W + x] === RIVER;
        if (wet && a < 0) a = x;
        if (!wet && a >= 0) {
          const len = (x - a) / k;
          if (len > 50) for (let i = 0; i < Math.max(1, len / 230); i++, n++) next.glints.push({ y: (row - oy) / k, a: (a - ox) / k + 3, b: (x - ox) / k - 3, at: rnd(n), size: 26 + rnd(n + 50) * 54 * (y / 540), beat: 2600 + rnd(n + 90) * 2600, seed: rnd(n + 7) });
          a = -1;
        }
      }
    }
    if (night) {
      // windows: every connected patch of window colour
      const stack = [];
      for (let i = 0; i < kind.length; i++) if (kind[i] === PANE) {
        let x0 = W, x1 = 0, y0 = H, y1 = 0, size = 0; stack.push(i); kind[i] = 9;
        while (stack.length) {
          const p = stack.pop(), x = p % W, y = (p - x) / W; size++;
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
          if (x && kind[p - 1] === PANE) { kind[p - 1] = 9; stack.push(p - 1); }
          if (x < W - 1 && kind[p + 1] === PANE) { kind[p + 1] = 9; stack.push(p + 1); }
          if (y && kind[p - W] === PANE) { kind[p - W] = 9; stack.push(p - W); }
          if (y < H - 1 && kind[p + W] === PANE) { kind[p + W] = 9; stack.push(p + W); }
        }
        if (size > 1) { const x = Math.max(0, x0 - 2), y = Math.max(0, y0 - 2); next.panes.push({ x, y, w: Math.min(W, x1 + 3) - x, h: Math.min(H, y1 + 3) - y }); }
      }
      next.panes.forEach((p, i) => p.order = rnd(i + 3)); next.panes.sort((a, b) => a.order - b.order);
      next.dark = render(W, H, d, sky, { window: '#2f2150' }).c;
      // a lit window shows in the water when nothing but the quay is below it
      next.panes.forEach((p, i) => {
        const x = Math.round(p.x + p.w / 2); let y = Math.round(oy + 455 * k);
        const end = y + 14 * k; while (y < end && kind[y * W + x] !== RIVER) y++;
        if (y < end && i % 2) next.echoes.push({ i, x: (x - ox) / k, y: (y - oy) / k + 9 });
      });
      for (let i = 0; i < Math.round(20 + w / 22); i++) {
        const x = Math.round(rnd(i + 200) * (W - 1)), y = Math.round(rnd(i + 400) * H * .55);
        let clear = Math.hypot((x - ox) / k - 1180, (y - oy) / k - 150) > 80; const r = Math.round(5 * d);
        for (const [a, b] of [[0, 0], [-r, 0], [r, 0], [0, -r], [0, r]]) { const u = x + a, v = y + b; if (u < 0 || v < 0 || u >= W || kind[v * W + u] !== SKY) clear = false; }
        if (clear) next.stars.push({ x, y, r: (i % 6 ? 1.1 + rnd(i) * .7 : 3.6) * d, beat: 2200 + rnd(i + 9) * 3800, seed: rnd(i + 31) });
      }
    } else {
      // clouds pass behind roofs and hills: keep only what lies on sky or sun, one pixel over the edge
      const M = H * .7 | 0, img = new ImageData(W, M);
      for (let y = 0; y < M; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, on = q => kind[q] === SKY || kind[q] === SUN;
        if (on(i) || (x && on(i - 1)) || (x < W - 1 && on(i + 1)) || (y && on(i - W))) img.data[i * 4 + 3] = 255;
      }
      next.mask = canvas(W, M); next.mask.getContext('2d').putImageData(img, 0, 0); next.air = canvas(W, M);
    }
    if (m && m.sky !== sky) lit = 0;                        // evening starts again
    m = next; cv.width = W; cv.height = H;
    if (Site.calm) { lit = m.panes.length; boat = 1; moored = 1e5; clock = 1500; }
    draw();
  }

  const place = () => {                                     // exact to a fraction of a pixel, so covers meet the drawing
    const f = foot.getBoundingClientRect(), r = town.getBoundingClientRect();
    cv.style.left = r.left - f.left - foot.clientLeft + 'px'; cv.style.top = r.top - f.top - foot.clientTop + 'px'; cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
  };

  function draw() {
    const g = ctx, t = clock, { W, H, k, ox, oy, night } = m, pal = SKIES[m.sky];
    const R = (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(x, y, a, b); };
    const P = (f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);

    if (night) {
      for (const s of m.stars) {
        const r = s.r * (.55 + .45 * Math.sin(t / s.beat * 6.283 + s.seed * 6.283)), big = s.r > 3 * W / m.w;
        if (big) { R(s.x - r, s.y - s.r * .16, r * 2, s.r * .32, pal.text); R(s.x - s.r * .16, s.y - r, s.r * .32, r * 2, pal.text); }
        else R(s.x - r, s.y - r, r * 2, r * 2, pal.text);
      }
      // a window that is off is covered by its dark twin; switching on pulls the cover up like a blind
      m.panes.forEach((p, i) => { const off = Math.ceil(p.h * (1 - ease(lit - i))); if (off > 0) g.drawImage(m.dark, p.x, p.y, p.w, off, p.x, p.y, p.w, off); });
    } else {
      const a = m.air.getContext('2d'), span = m.right - m.left + 420;
      a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'source-over'; a.clearRect(0, 0, W, m.air.height);
      a.setTransform(k, 0, 0, k, ox, oy);
      [[.13, 70, 1, 9], [.5, 24, .72, 6], [.83, 112, .86, 12], [.33, 168, .5, 5]].forEach(([at, y, z, v]) => {
        const x = m.left - 210 + (at * span + t / 1000 * v) % span;
        for (const [dx, dy, l] of [[46, 0, 92], [8, 22, 176], [-24, 44, 236]]) { a.fillStyle = '#fff3da'; a.fillRect(x + dx * z, y + dy * z, l * z, 23 * z); a.fillStyle = '#fbdc7f'; a.fillRect(x + (dx + l * .7) * z, y + dy * z, l * .3 * z, 23 * z); }
      });
      a.setTransform(1, 0, 0, 1, 0, 0); a.globalCompositeOperation = 'destination-in'; a.drawImage(m.mask, 0, 0);
      g.drawImage(m.air, 0, 0);
    }

    g.setTransform(k, 0, 0, k, ox, oy);
    for (const q of m.glints) {
      const c = t / q.beat + q.seed, len = q.size * Math.sin(c % 1 * Math.PI), span = q.b - q.a, turn = Math.floor(c);
      const x = q.a + (rnd(turn * 3.7 + q.at * 99) * span + c % 1 * 16) % span, a = Math.max(q.a, x - len / 2), b = Math.min(q.b, x + len / 2);
      if (b - a > 2) R(a, q.y, b - a, 4.5, q.seed > .8 ? (night ? '#6c62b8' : '#fff3da') : night ? '#4a4290' : '#7fa4e4');
    }
    for (const e of m.echoes) { const on = ease(lit - e.i); if (on) for (let r = 0; r < 3; r++) { const l = (17 - r * 4) * on * (.75 + .25 * Math.sin(t / 420 + e.x + r * 2)); R(e.x - l / 2 + Math.sin(t / 700 + r + e.x) * 2, e.y + r * 11, l, 4, pal.window); } }

    /* landing stage by the cathedral, with a post for the rope */
    const wood = night ? '#a8794f' : '#e2b765', wood2 = night ? '#6f4a3c' : '#b0702f', low = night ? '#3f2a38' : '#7c4524';
    R(228, 506, 9, 46, low); R(300, 506, 9, 46, low); R(262, 506, 9, 38, low);
    P(wood, [246, 458], [330, 458], [314, 506], [222, 506]); P(wood2, [222, 506], [314, 506], [314, 517], [222, 517]); P(low, [330, 458], [330, 469], [314, 517], [314, 506]);
    g.strokeStyle = wood2; g.lineWidth = 2; for (const f of [.25, .5, .75]) { g.beginPath(); g.moveTo(246 + 84 * f, 458); g.lineTo(222 + 92 * f, 506); g.stroke(); }
    R(296, 466, 14, 34, low); R(293, 462, 20, 8, pal.stone);

    /* the boat: a flat Danube barge with its lantern on the bow, bow to the left */
    const from = Math.min(m.right - 40, 2000), go = 1 - boat, x = 452 + (from - 452) * go, near = ease(1 - go * (from - 452) / 420);
    const moving = boat < 1 ? 1 : 0, bob = Math.sin(t / 620) * 1.8, y = 593 - 15 * near + bob, tilt = Math.sin(t / 830) * .012;
    const O = '#ef7f4d', D = '#a92a1b', glass = night ? '#ffc93c' : '#fff3da';
    if (moving) for (let i = 0; i < 6; i++) { const c = (t / 1100 + i / 6) % 1; R(x + 96 + c * 130, y + 9 + (i % 3) * 6, 34 * (1 - c), 4, night ? '#6c62b8' : '#fff3da'); }
    if (night) for (let r = 0; r < 4; r++) { const l = (46 - r * 8) * (.8 + .2 * Math.sin(t / 300 + r * 1.9)); R(x - 104 - l / 2 + Math.sin(t / 520 + r) * 3, y + 14 + r * 10, l, 5, '#ffc93c'); }
    const rope = ease((moored - 150) / 420);
    if (rope) { const bx = x - 96, by = y - 20, tx = bx + (303 - bx) * rope, ty = by + (480 - by) * rope - Math.sin(rope * Math.PI) * 30; g.strokeStyle = '#fff3da'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo((bx + tx) / 2, Math.max(by, ty) + 14 * rope, tx, ty); g.stroke(); }
    g.save(); g.translate(x, y); g.rotate(tilt);
    // boatman: steers with a pole, then waves
    const push = moving ? Math.sin(t / 520) : 0, hail = ease((moored - 620) / 300), wave = hail * (moored < 4200 ? Math.sin((moored - 620) / 130) * .32 : 0);
    g.save(); g.translate(56, -14); g.rotate(push * .05);
    if (!hail) { g.save(); g.translate(20, -52); g.rotate(.2 + push * .1); R(-2.5, -52, 5, 142, wood); g.restore(); }
    R(-11, -30, 10, 34, night ? '#8f7aa8' : '#21142e'); R(2, -30, 10, 34, night ? '#5f4b80' : '#3a2763');
    P('#d63f26', [-13, -70], [13, -70], [16, -26], [-15, -26]); P(D, [4, -70], [13, -70], [16, -26], [6, -26]);
    R(-13, -72, 26, 7, '#f6c22d'); R(-9, -90, 18, 19, '#f4a48f'); R(3, -90, 6, 19, '#e98a5d'); R(-15, -93, 28, 6, '#fff3da'); R(-9, -104, 18, 12, '#fff3da');
    const arm = (ax, ay, r, l) => { g.save(); g.translate(ax, ay); g.rotate(r); R(-4.5, -3, 9, l, '#d63f26'); R(-5, l - 4, 10, 10, '#f4a48f'); g.restore(); };
    arm(11, -63, -.95 + push * .1 + hail * .8, 28); arm(-10, -63, (1 - hail) * (-.8 + push * .1) + hail * 2.6 + wave, 32);
    g.restore();
    P(O, [-126, -26], [108, -20], [92, 12], [-92, 12]); P(D, [-92, 12], [-101, 0], [98, 0], [92, 12]); P('#fff3da', [-126, -26], [108, -20], [106, -14], [-120, -19]);
    R(-40, -30, 44, 12, '#2450a8'); R(-10, -30, 14, 12, night ? '#141034' : '#1b3c80');
    if (hail) { g.save(); g.translate(-70, -27); g.rotate(.02); g.globalAlpha = hail; R(0, -3, 158, 5, wood); g.restore(); }
    // lantern on its hook
    g.strokeStyle = night ? wood2 : low; g.lineWidth = 5; g.beginPath(); g.moveTo(-94, -20); g.lineTo(-94, -86); g.lineTo(-116, -86); g.stroke();
    g.save(); g.translate(-114, -84); g.rotate(Math.sin(t / 540) * (moving ? .1 : .05));
    R(-1.5, 0, 3, 8, '#21142e'); P('#21142e', [-12, 14], [0, 5], [12, 14]); R(-9, 14, 18, 22, glass); R(3, 14, 6, 22, night ? '#ef9f2d' : '#e2b765'); R(-1, 14, 2, 22, '#21142e'); R(-11, 36, 22, 5, '#21142e');
    g.restore(); g.restore();
  }

  function frame(dt) {
    if (!m) return;
    clock += dt;
    const r = town.getBoundingClientRect(), seen = Math.max(0, Math.min(1, (innerHeight - r.top) / (r.height || 1)));
    const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 12;
    if (lit < m.panes.length) lit = Math.max(lit, Math.min(m.panes.length * (end ? 1 : seen), lit + dt * m.panes.length / 5200));
    if (boat < 1) {
      const goal = end ? 1 : seen * .6, left = goal - boat, way = Math.max(300, Math.min(m.right - 40, 2000) - 452);
      if (left > 0) boat += Math.min(left, dt / 1000 * Math.max(.02, Math.min(270 / way, left * 1.5)));
      if (boat > .998) boat = 1;
    } else moored += dt;
    draw();
  }

  let wait = 0;
  new ResizeObserver(() => { place(); clearTimeout(wait); wait = setTimeout(build, m ? 140 : 0); }).observe(town);
  new ResizeObserver(place).observe(foot);
  new MutationObserver(() => { if (!m || m.sky !== foot.dataset.sky) build(); }).observe(foot, { attributeFilter: ['data-sky'] });
  if (!Site.calm) Site.loop(town, frame);
}
