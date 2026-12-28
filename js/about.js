{
const sec = document.getElementById('about'), mount = document.getElementById('demo-about');
if (sec && mount) {
  const cv = document.createElement('canvas'); mount.append(cv);
  const back = document.createElement('canvas');
  /* one quiet palette: sand and plum on ink, yellow only for the route */
  const INK = '#21142e', Y = '#f6c22d', CREAM = '#f3e6cc', STONE = '#dfcfb2', SAND = '#c9b699', SHADE = '#a8937a', ROOF = '#7a5c86', ROOFD = '#5d4470', HILL = '#30203f', WATER = '#3a2850', RIPPLE = '#56406e';

  /* rows: chronological, with where the marker is for each */
  const table = sec.querySelector('table'), body = table.tBodies[0];
  const [msc, intern, btech] = [...body.rows];
  body.append(btech, intern, msc);
  table.setAttribute('role', 'table'); body.setAttribute('role', 'rowgroup');
  [...body.rows].forEach(r => { r.setAttribute('role', 'row'); r.cells[0].setAttribute('role', 'rowheader'); r.cells[1].setAttribute('role', 'cell'); });
  const stops = [[btech, 0, 0], [intern, .42, .36], [msc, 1, .92]]; // row, marker position, lights up at

  let W = 0, H = 0, dpr = 1, ctx, A, C, B, cur = Site.calm ? 1 : 0, hover = null, drawn = -1;

  const pt = t => [(1 - t) ** 2 * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1]];
  const kit = g => ({
    R: (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(x, y, a, b); },
    P: (f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); },
    O: (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); },
    L: (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
  });

  /* Bhopal: 600 wide, ground at y = 0 */
  function bhopal(g) {
    const { R, P, O, L } = kit(g);
    O(120, -330, 66, CREAM);
    P(HILL, [-700, -90], [-700, -150], [60, -185], [250, -140], [420, -190], [600, -90]);
    const house = (x, w, h, f) => { R(x, -100 - h, w, h, f); R(x + w * .72, -100 - h, w * .28, h, 'rgba(33,20,46,.2)'); R(x - 3, -106 - h, w + 6, 7, ROOFD); for (let i = 8; i < w - 14; i += 22) for (let j = 14; j < h - 14; j += 28) { R(x + i, -100 - h + j, 9, 14, INK); } };
    [[-260,80,80,SAND],[-180,90,60,STONE],[-90,86,96,CREAM],[-4,70,62,SAND],[66,66,90,STONE],[420,70,74,SAND],[490,70,52,CREAM]].forEach(a => house(...a));
    const dome = (x, y, r) => { g.fillStyle = CREAM; g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r * 1.35, y - r * 1.05, x - r * .15, y - r * 1.2, x, y - r * 1.75); g.bezierCurveTo(x + r * .15, y - r * 1.2, x + r * 1.35, y - r * 1.05, x + r, y); g.fill();
      g.fillStyle = SHADE; g.beginPath(); g.moveTo(x, y - r * 1.75); g.bezierCurveTo(x + r * .15, y - r * 1.2, x + r * 1.35, y - r * 1.05, x + r, y); g.lineTo(x + r * .35, y); g.bezierCurveTo(x + r * .7, y - r * .9, x + r * .1, y - r, x, y - r * 1.75); g.fill();
      L(SHADE, 3, [x, y - r * 1.72], [x, y - r * 1.72 - 16]); O(x, y - r * 1.72 - 18, 4, SHADE); };
    R(160, -200, 240, 100, SAND); R(340, -200, 60, 100, SHADE);
    dome(280, -200, 58); dome(200, -200, 34); dome(360, -200, 34);
    for (let i = 0; i < 5; i++) { const x = 176 + i * 45; g.fillStyle = INK; g.beginPath(); g.moveTo(x, -100); g.lineTo(x, -148); g.quadraticCurveTo(x + 2, -168, x + 14, -176); g.quadraticCurveTo(x + 26, -168, x + 28, -148); g.lineTo(x + 28, -100); g.fill(); }
    for (const x of [134, 400]) { R(x, -330, 30, 230, SAND); R(x + 20, -330, 10, 230, SHADE); for (const y of [-310, -250, -190]) R(x - 6, y, 42, 8, CREAM); dome(x + 15, -330, 18); }
    const palm = (x, y, h) => { L(ROOFD, 9, [x, y], [x + 8, y - h * .55], [x + 4, y - h]); for (const [dx, dy] of [[-54,16],[-44,-20],[-8,-40],[34,-28],[54,8]]) { g.fillStyle = ROOFD; g.beginPath(); g.moveTo(x + 4, y - h); g.quadraticCurveTo(x + 4 + dx * .5, y - h + dy - 22, x + 4 + dx, y - h + dy + 12); g.quadraticCurveTo(x + 4 + dx * .45, y - h + dy - 4, x + 4, y - h); g.fill(); } };
    R(-700, -100, 1270, 9, SHADE);
    g.fillStyle = WATER; g.beginPath(); g.moveTo(-700, -91); g.lineTo(570, -91); g.lineTo(640, 4); g.lineTo(-700, 4); g.fill();
    [[20,-72,120],[190,-52,190],[90,-28,80],[380,-20,130],[300,-76,70]].forEach(([x, y, a]) => R(x, y, a, 6, RIPPLE));
    for (const [x, a] of [[176, 20], [266, 30], [356, 20]]) R(x, -88, a, 5, SAND);
    P(INK, [430, -52], [520, -52], [503, -36], [448, -36]); P(CREAM, [470, -110], [470, -57], [508, -57]); L(INK, 3, [470, -112], [470, -52]);
    palm(52, -92, 150); palm(96, -92, 110); palm(470, -96, 128);
  }

  /* Regensburg: 600 wide, ground at y = 0, shapes after js/scene.js */
  function regensburg(g) {
    const { R, P, O, L } = kit(g);
    O(548, -290, 34, CREAM);
    P(HILL, [0, -90], [160, -185], [330, -150], [480, -200], [1300, -130], [1300, -90]);
    const house = (x, w, h, f) => { const y = -100 - h; R(x, y, w, h, f); R(x + w * .72, y, w * .28, h, 'rgba(33,20,46,.18)'); P(ROOF, [x - 5, y], [x + w / 2, y - w * .52], [x + w + 5, y]); P(ROOFD, [x + w / 2, y - w * .52], [x + w + 5, y], [x + w * .64, y]); for (let i = 8; i < w - 14; i += 24) for (let j = 14; j < h - 14; j += 30) R(x + i, y + j, 10, 15, INK); };
    [[40,70,64,SAND],[370,76,72,STONE],[446,84,60,CREAM],[530,72,88,SAND],[602,86,66,SAND],[688,80,80,CREAM],[768,90,58,STONE]].forEach(a => house(...a));
    R(190, -250, 180, 150, STONE); P(ROOF, [184, -248], [214, -302], [368, -302], [374, -248]);
    for (const x of [130, 212]) { R(x, -338, 66, 238, STONE); R(x + 44, -338, 22, 238, SHADE); P(STONE, [x - 4, -338], [x + 33, -470], [x + 70, -338]); P(SHADE, [x + 33, -470], [x + 70, -338], [x + 42, -338]); L(SHADE, 3, [x + 33, -468], [x + 33, -488]); L(SHADE, 3, [x + 26, -480], [x + 40, -480]); for (const y of [-314, -250]) { g.fillStyle = INK; g.beginPath(); g.moveTo(x + 14, y + 42); g.lineTo(x + 14, y + 14); g.quadraticCurveTo(x + 23, y - 6, x + 32, y + 14); g.lineTo(x + 32, y + 42); g.fill(); } }
    O(322, -218, 14, INK); O(322, -218, 5, STONE); for (let i = 0; i < 3; i++) R(286 + i * 30, -190, 12, 70, INK);
    R(-10, -91, 1400, 95, WATER);
    [[60,-60,150],[250,-28,110],[400,-12,160],[520,-70,90],[700,-36,130]].forEach(([x, y, a]) => R(x, y, a, 6, RIPPLE));
    g.fillStyle = STONE; g.fillRect(40, -104, 1300, 62); R(40, -92, 1300, 6, SHADE);
    for (let i = 0; i < 12; i++) { const x = 108 + i * 108; g.fillStyle = SHADE; g.beginPath(); g.arc(x + 6, -42, 40, Math.PI, 0); g.fill(); g.fillStyle = WATER; g.beginPath(); g.arc(x, -42, 36, Math.PI, 0); g.fill(); P(STONE, [x + 42, -18], [x + 54, -42], [x + 66, -18]); P(SHADE, [x + 54, -42], [x + 66, -18], [x + 54, -18]); }
    R(36, -250, 68, 208, CREAM); R(82, -250, 22, 208, SHADE); P(ROOF, [28, -248], [52, -312], [88, -312], [112, -248]); P(ROOFD, [88, -312], [112, -248], [80, -248]); O(63, -218, 17, INK); O(63, -218, 14, CREAM); L(INK, 3, [63, -229], [63, -218], [71, -214]);
    g.fillStyle = INK; g.beginPath(); g.arc(70, -130, 18, Math.PI, 0); g.lineTo(88, -92); g.lineTo(52, -92); g.fill();
  }

  function label(g, text, sub, x, y) {
    const face = '"Atkinson Hyperlegible Next", Verdana, sans-serif';
    g.textBaseline = 'alphabetic'; g.font = `700 19px ${face}`; const a = g.measureText(text).width;
    g.font = `400 16px ${face}`; const w = Math.max(a, g.measureText(sub).width);
    x = Math.max(20, Math.min(W - w - 20, x - w / 2));
    g.fillStyle = SAND; g.fillText(sub, x, y + 22);
    g.font = `700 19px ${face}`; g.fillStyle = CREAM; g.fillText(text, x, y);
  }

  function paintBack() {
    back.width = cv.width; back.height = cv.height;
    const g = back.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { R, P } = kit(g);
    const narrow = W < 760, foot = 76;
    const s = narrow ? Math.min(.9, W / 600) : Math.max(.5, Math.min(.92, W / 1800));
    const bg = narrow ? H * .4 : H - foot, rg = H - foot, rx = W - 600 * s;
    R(0, 0, W, H, INK);
    if (!narrow) P(HILL, [0, rg], [0, rg - 90 * s], [W * .3, rg - 60 * s], [W * .46, rg - 120 * s], [W * .6, rg - 70 * s], [W * .75, rg - 110 * s], [W, rg - 90 * s], [W, rg]);
    g.save(); g.translate(0, bg); g.scale(s, s); bhopal(g); g.restore();
    if (narrow) R(0, bg, W, 1, RIPPLE);
    g.save(); g.translate(rx, rg); g.scale(s, s); regensburg(g); g.restore();
    R(0, rg, W, H - rg, INK); R(0, rg, W, 1, RIPPLE);

    A = [narrow ? W * .46 : 360 * s, Math.max(36, bg - 380 * s)]; B = [rx + 420 * s, rg - 390 * s];
    C = narrow ? [W * 1.08, H * .3] : [W * .5, 124 - (A[1] + B[1]) / 2];
    const [mx, my] = pt(.42);
    if (!narrow) label(g, 'AI internship', '2025 to 2026', mx, my + 44); // no room on phones, the card below says it
    label(g, 'Bhopal', 'B.Tech., 2022 to 2026', 280 * s, bg + 30);
    label(g, 'Regensburg', 'M.Sc., since 2026', rx + 320 * s, rg + 30);
    drawn = -1;
  }

  function paint() {
    if (!ctx) return;
    const g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const line = (to, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 80; i++) g.lineTo(...pt(to * i / 80)); g.stroke(); };
    line(1, RIPPLE, 1.5); line(cur, Y, 2.5);
    for (const [, t] of stops) { const [x, y] = pt(t), on = cur >= t - .03; g.fillStyle = INK; g.fillRect(x - 8, y - 8, 16, 16); g.fillStyle = on ? Y : SHADE; g.fillRect(x - 5, y - 5, 10, 10); }
    const [x, y] = pt(cur); g.fillStyle = INK; g.fillRect(x - 11, y - 11, 22, 22); g.fillStyle = Y; g.fillRect(x - 8, y - 8, 16, 16);
    let now = stops[0];
    for (const s of stops) { const on = cur >= s[2] - .002; s[0].classList.toggle('about-on', on); if (on) now = s; }
    for (const s of stops) s[0].classList.toggle('about-now', s === now);
  }

  const scrollP = () => {
    if (Site.calm) return 1;
    const r = mount.getBoundingClientRect(), vh = innerHeight;
    return Math.max(0, Math.min(1, (vh * .7 - r.top) / (vh * .66)));
  };
  const step = dt => {
    const target = hover ?? scrollP();
    cur = Site.calm ? target : cur + (target - cur) * (1 - Math.exp(-dt / 160));
    if (Math.abs(target - cur) < .001) cur = target;
    if (cur !== drawn) { drawn = cur; paint(); }
  };
  const run = Site.fit(cv, (g, w, h) => { W = w; H = h; ctx = g; dpr = cv.width / w; paintBack(); paint(); });
  Site.loop(mount, step);
  document.fonts && document.fonts.ready.then(run);

  for (const [row, p] of stops) {
    row.tabIndex = 0;
    const go = () => { hover = p; if (Site.calm) step(16); };
    const leave = () => { hover = null; if (Site.calm) step(16); };
    row.addEventListener('pointerenter', go); row.addEventListener('focus', go); row.addEventListener('click', go);
    row.addEventListener('pointerleave', leave); row.addEventListener('blur', leave);
  }
}

/* footer email: on hover or focus the letters break into square patches and come back */
const mail = document.querySelector('#contact .mail');
if (mail && !Site.calm) {
  let busy = false;
  const burst = () => {
    if (busy || !mail.firstChild) return;
    const box = mail.getBoundingClientRect(); if (!box.width) return;
    busy = true;
    const st = getComputedStyle(mail), color = st.color, d = Math.min(2, devicePixelRatio || 1);
    const pad = 28, w = box.width + pad * 2, h = box.height + pad * 2;
    const src = document.createElement('canvas'), out = document.createElement('canvas');
    src.width = out.width = Math.round(w * d); src.height = out.height = Math.round(h * d);
    const s = src.getContext('2d'); s.scale(d, d); s.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; s.fillStyle = color; s.textBaseline = 'middle';
    const range = document.createRange(), node = mail.firstChild;
    for (let i = 0; i < node.length; i++) { range.setStart(node, i); range.setEnd(node, i + 1); const r = range.getBoundingClientRect(); s.fillText(node.data[i], r.left - box.left + pad, r.top - box.top + pad + r.height / 2); }
    const q = Math.max(6, Math.round(parseFloat(st.fontSize) / 6)), tiles = [];
    for (let x = 0; x < w; x += q) for (let y = 0; y < h; y += q) tiles.push([x, y, (Math.random() - .5) * 34, (Math.random() - .5) * 46]);
    out.className = 'about-burst'; out.setAttribute('aria-hidden', 'true');
    Object.assign(out.style, { left: box.left + scrollX - pad + 'px', top: box.top + scrollY - pad + 'px', width: w + 'px', height: h + 'px' });
    document.body.append(out); mail.classList.add('about-broken');
    const o = out.getContext('2d'), t0 = performance.now();
    const tick = t => {
      const k = Math.max(0, Math.min(1, (t - t0) / 650)), a = Math.sin(Math.PI * k);
      o.clearRect(0, 0, out.width, out.height);
      for (const [x, y, dx, dy] of tiles) o.drawImage(src, x * d, y * d, q * d, q * d, (x + dx * a) * d, (y + dy * a) * d, q * (1 - .18 * a) * d, q * (1 - .18 * a) * d);
      if (k < 1) requestAnimationFrame(tick); else { out.remove(); mail.classList.remove('about-broken'); busy = false; }
    };
    tick(t0);
  };
  mail.addEventListener('pointerenter', burst); mail.addEventListener('focus', burst);
}
}
