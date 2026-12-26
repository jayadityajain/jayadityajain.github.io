{
const sec = document.getElementById('about'), mount = document.getElementById('demo-about');
if (sec && mount) {
  const cv = document.createElement('canvas'); mount.append(cv);
  const back = document.createElement('canvas');
  const INK = '#21142e', Y = '#f6c22d', CREAM = '#fff3da', STONE = '#fbe7b4', SHADE = '#e2b765', RED = '#d63f26', REDD = '#a92a1b', BLUE = '#2450a8', LBLUE = '#4e7ed0', PINK = '#f4a48f', ORANGE = '#ef7f4d', DUSK = '#2b1b4d', NIGHT = '#141034';

  /* rows: chronological, with where the plane is for each */
  const table = sec.querySelector('table'), body = table.tBodies[0];
  const [msc, intern, btech, also] = [...body.rows];
  body.append(btech, intern, msc, also);
  table.setAttribute('role', 'table'); body.setAttribute('role', 'rowgroup');
  [...body.rows].forEach(r => { r.setAttribute('role', 'row'); r.cells[0].setAttribute('role', 'rowheader'); r.cells[1].setAttribute('role', 'cell'); });
  const stops = [[btech, 0, 0], [intern, .42, .36], [msc, 1, .92]]; // row, plane position, lights up at

  let W = 0, H = 0, dpr = 1, ctx, A, C, B, ps = 1, cur = Site.calm ? 1 : 0, hover = null, drawn = -1;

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
    P('#c93a22', [-700, -90], [-700, -150], [60, -185], [250, -140], [420, -190], [600, -90]);
    const house = (x, w, h, f) => { R(x, -100 - h, w, h, f); R(x + w * .72, -100 - h, w * .28, h, 'rgba(90,30,20,.2)'); R(x - 3, -106 - h, w + 6, 7, REDD); for (let i = 8; i < w - 14; i += 22) for (let j = 14; j < h - 14; j += 28) { R(x + i, -100 - h + j, 9, 14, INK); } };
    [[-260,80,80,PINK],[-180,90,60,STONE],[-90,86,96,CREAM],[-4,70,62,PINK],[66,66,90,STONE],[420,70,74,PINK],[490,70,52,CREAM]].forEach(a => house(...a));
    const dome = (x, y, r) => { g.fillStyle = CREAM; g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r * 1.35, y - r * 1.05, x - r * .15, y - r * 1.2, x, y - r * 1.75); g.bezierCurveTo(x + r * .15, y - r * 1.2, x + r * 1.35, y - r * 1.05, x + r, y); g.fill();
      g.fillStyle = SHADE; g.beginPath(); g.moveTo(x, y - r * 1.75); g.bezierCurveTo(x + r * .15, y - r * 1.2, x + r * 1.35, y - r * 1.05, x + r, y); g.lineTo(x + r * .35, y); g.bezierCurveTo(x + r * .7, y - r * .9, x + r * .1, y - r, x, y - r * 1.75); g.fill();
      L(INK, 3, [x, y - r * 1.72], [x, y - r * 1.72 - 16]); O(x, y - r * 1.72 - 18, 4, INK); };
    R(160, -200, 240, 100, PINK); R(340, -200, 60, 100, '#c96a5c');
    dome(280, -200, 58); dome(200, -200, 34); dome(360, -200, 34);
    for (let i = 0; i < 5; i++) { const x = 176 + i * 45; g.fillStyle = INK; g.beginPath(); g.moveTo(x, -100); g.lineTo(x, -148); g.quadraticCurveTo(x + 2, -168, x + 14, -176); g.quadraticCurveTo(x + 26, -168, x + 28, -148); g.lineTo(x + 28, -100); g.fill(); }
    for (const x of [134, 400]) { R(x, -330, 30, 230, PINK); R(x + 20, -330, 10, 230, '#c96a5c'); for (const y of [-310, -250, -190]) R(x - 6, y, 42, 8, CREAM); dome(x + 15, -330, 18); }
    const palm = (x, y, h) => { L(INK, 9, [x, y], [x + 8, y - h * .55], [x + 4, y - h]); for (const [dx, dy] of [[-54,16],[-44,-20],[-8,-40],[34,-28],[54,8]]) { g.fillStyle = INK; g.beginPath(); g.moveTo(x + 4, y - h); g.quadraticCurveTo(x + 4 + dx * .5, y - h + dy - 22, x + 4 + dx, y - h + dy + 12); g.quadraticCurveTo(x + 4 + dx * .45, y - h + dy - 4, x + 4, y - h); g.fill(); } };
    R(-700, -100, 1270, 9, SHADE);
    g.fillStyle = BLUE; g.beginPath(); g.moveTo(-700, -91); g.lineTo(570, -91); g.lineTo(640, 4); g.lineTo(-700, 4); g.fill();
    [[20,-72,120],[190,-52,190],[90,-28,80],[380,-20,130],[300,-76,70]].forEach(([x, y, a]) => R(x, y, a, 6, LBLUE));
    for (const [x, a] of [[176, 20], [266, 30], [356, 20]]) R(x, -88, a, 5, PINK);
    P(INK, [430, -52], [520, -52], [503, -36], [448, -36]); P(CREAM, [470, -110], [470, -57], [508, -57]); L(INK, 3, [470, -112], [470, -52]);
    palm(52, -92, 150); palm(96, -92, 110); palm(470, -96, 128);
  }

  /* Regensburg: 600 wide, ground at y = 0, shapes after js/scene.js */
  function regensburg(g) {
    const { R, P, O, L } = kit(g);
    O(548, -290, 34, CREAM);
    P('#1b3f8a', [0, -90], [160, -185], [330, -150], [480, -200], [1300, -130], [1300, -90]);
    const house = (x, w, h, f) => { const y = -100 - h; R(x, y, w, h, f); R(x + w * .72, y, w * .28, h, 'rgba(90,30,20,.18)'); P(RED, [x - 5, y], [x + w / 2, y - w * .52], [x + w + 5, y]); P(REDD, [x + w / 2, y - w * .52], [x + w + 5, y], [x + w * .64, y]); for (let i = 8; i < w - 14; i += 24) for (let j = 14; j < h - 14; j += 30) R(x + i, y + j, 10, 15, INK); };
    [[40,70,64,PINK],[370,76,72,'#f7d98a'],[446,84,60,CREAM],[530,72,88,'#e98a5d'],[602,86,66,PINK],[688,80,80,CREAM],[768,90,58,'#f7d98a']].forEach(a => house(...a));
    R(190, -250, 180, 150, STONE); P(RED, [184, -248], [214, -302], [368, -302], [374, -248]);
    for (const x of [130, 212]) { R(x, -338, 66, 238, STONE); R(x + 44, -338, 22, 238, SHADE); P(STONE, [x - 4, -338], [x + 33, -470], [x + 70, -338]); P(SHADE, [x + 33, -470], [x + 70, -338], [x + 42, -338]); L(INK, 3, [x + 33, -468], [x + 33, -488]); L(INK, 3, [x + 26, -480], [x + 40, -480]); for (const y of [-314, -250]) { g.fillStyle = INK; g.beginPath(); g.moveTo(x + 14, y + 42); g.lineTo(x + 14, y + 14); g.quadraticCurveTo(x + 23, y - 6, x + 32, y + 14); g.lineTo(x + 32, y + 42); g.fill(); } }
    O(322, -218, 14, INK); O(322, -218, 5, STONE); for (let i = 0; i < 3; i++) R(286 + i * 30, -190, 12, 70, INK);
    R(-10, -91, 1400, 95, NIGHT);
    [[60,-60,150],[250,-28,110],[400,-12,160],[520,-70,90],[700,-36,130]].forEach(([x, y, a]) => R(x, y, a, 6, '#3c5fb8'));
    g.fillStyle = STONE; g.fillRect(40, -104, 1300, 62); R(40, -92, 1300, 6, SHADE);
    for (let i = 0; i < 12; i++) { const x = 108 + i * 108; g.fillStyle = SHADE; g.beginPath(); g.arc(x + 6, -42, 40, Math.PI, 0); g.fill(); g.fillStyle = NIGHT; g.beginPath(); g.arc(x, -42, 36, Math.PI, 0); g.fill(); P(STONE, [x + 42, -18], [x + 54, -42], [x + 66, -18]); P(SHADE, [x + 54, -42], [x + 66, -18], [x + 54, -18]); }
    R(36, -250, 68, 208, CREAM); R(82, -250, 22, 208, SHADE); P(RED, [28, -248], [52, -312], [88, -312], [112, -248]); P(REDD, [88, -312], [112, -248], [80, -248]); O(63, -218, 17, INK); O(63, -218, 14, CREAM); L(INK, 3, [63, -229], [63, -218], [71, -214]);
    g.fillStyle = INK; g.beginPath(); g.arc(70, -130, 18, Math.PI, 0); g.lineTo(88, -92); g.lineTo(52, -92); g.fill();
  }

  /* the internship: a car with a camera watching the driver's eye */
  function car(g, x, y, s) {
    const { R, P, O, L } = kit(g);
    g.save(); g.translate(x, y); g.scale(s, s);
    R(-130, 34, 260, 12, INK); for (let i = -118; i < 120; i += 46) R(i, 39, 22, 3, Y);
    P(CREAM, [-92, 22], [-84, -8], [-52, -14], [-28, -46], [44, -46], [72, -12], [96, -6], [98, 22]);
    P(SHADE, [-92, 22], [-90, 10], [98, 10], [98, 22]);
    P(DUSK, [-22, -38], [38, -38], [60, -13], [-40, -13]);
    for (const w of [-54, 60]) { O(w, 24, 19, INK); O(w, 24, 7, CREAM); }
    R(30, -38, 14, 10, RED); P('rgba(246,194,45,.55)', [30, -34], [-6, -34], [-6, -18]);
    O(-10, -28, 9, PINK); R(-18, -20, 18, 8, PINK);
    g.strokeStyle = INK; g.lineWidth = 5; g.fillStyle = CREAM; g.beginPath(); g.moveTo(-48, -104); g.quadraticCurveTo(0, -150, 48, -104); g.quadraticCurveTo(0, -66, -48, -104); g.closePath(); g.fill(); g.stroke();
    O(0, -105, 17, BLUE); O(0, -105, 8, INK); R(2, -114, 6, 6, '#fff');
    for (const [dx, dy] of [[-60,-130],[60,-130],[-60,-80],[60,-80]]) L(INK, 4, [dx, dy + (dy < -100 ? 14 : -14)], [dx, dy], [dx - Math.sign(dx) * 14, dy]);
    g.restore();
  }

  function label(g, text, x, y) {
    g.font = '800 17px "Atkinson Hyperlegible Next", Verdana, sans-serif';
    const w = g.measureText(text).width + 24; x = Math.max(8, Math.min(W - w - 8, x - w / 2));
    g.fillStyle = INK; g.fillRect(x, y, w, 34); g.fillStyle = CREAM; g.textBaseline = 'middle'; g.fillText(text, x + 12, y + 18);
  }

  function paintBack() {
    back.width = cv.width; back.height = cv.height;
    const g = back.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { R, P, O } = kit(g);
    const narrow = W < 760;
    const s = narrow ? Math.min(.9, W / 600) : Math.max(.55, Math.min(1.2, W / 1500));
    ps = narrow ? .8 : Math.min(1.15, Math.max(.8, W / 1300));
    const bg = narrow ? H * .375 : H - 44, rg = H - 44, rx = W - 600 * s;
    /* sky: warm over Bhopal, blue over Regensburg, joined by square patches */
    R(0, 0, W, H, ORANGE);
    const q = narrow ? 24 : 36, cols = Math.ceil(W / q), rows = Math.ceil(H / q);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const t = narrow ? (j * q / H - .28) / .34 : (i * q / W - .32) / .36;
      const n = ((i * 73 + j * 151 + i * j * 17) % 100) / 100;
      if (t > n) R(i * q, j * q, q + .5, q + .5, BLUE);
      else if (t + .3 > n && n > .55) R(i * q, j * q, q + .5, q + .5, PINK);
    }
    if (!narrow) {
      /* stylised land between the cities */
      const base = H - 44, m = (x, w, h, a, b) => { P(a, [x - w / 2, base], [x, base - h], [x + w / 2, base]); P(b, [x, base - h], [x + w / 2, base], [x + w * .1, base]); P(CREAM, [x - w * .09, base - h * .82], [x, base - h], [x + w * .09, base - h * .82], [x, base - h * .74]); };
      m(W * .46, 270 * s, 190 * s, '#6f4f83', '#5c4177'); m(W * .57, 330 * s, 240 * s, '#5c4177', DUSK); m(W * .64, 230 * s, 140 * s, '#6f4f83', '#5c4177');
    } else {
      P('#5c4177', [0, H * .68], [W * .3, H * .5], [W * .6, H * .68]); P(DUSK, [W * .3, H * .5], [W * .6, H * .68], [W * .36, H * .68]);
    }
    g.save(); g.translate(0, bg); g.scale(s, s); bhopal(g); g.restore();
    if (narrow) { R(0, bg, W, H * .68 - bg, DUSK); for (let x = 8; x < W; x += 46) R(x, bg + 24 + (x % 3) * 14, 18, 18, '#5c4177'); }
    g.save(); g.translate(rx, rg); g.scale(s, s); regensburg(g); g.restore();
    R(0, H - 44, W, 44, INK);
    for (let x = 10; x < W; x += 30) R(x, H - 30 + (x % 4) * 3, 7, 7, '#5c4177');

    if (narrow) {
      A = [W * .5, bg - 330 * s - 20]; B = [rx + 420 * s, rg - 340 * s]; C = [W * 1.08, H * .3];
      A = [W * .46, Math.max(36, A[1])];
      car(g, W * .29, H * .51, .55); label(g, 'AI internship', W * .29, H * .51 + 34);
    } else {
      A = [360 * s, bg - 360 * s]; B = [rx + 420 * s, rg - 390 * s];
      C = [W * .5, (2 * 62 * 2 - A[1] - B[1]) / 2];
      const cx = pt(.42)[0], cs = Math.max(.7, s);
      car(g, cx, H - 44 - 46 * cs, cs); label(g, 'AI internship', cx, H - 40);
    }
    label(g, 'Bhopal', 270 * s, narrow ? bg + 4 : H - 40);
    label(g, 'Regensburg', rx + 320 * s, H - 40);
    drawn = -1;
  }

  function plane(g, x, y, a, k) {
    const { R, P } = kit(g);
    g.save(); g.translate(x, y); g.rotate(a); if (Math.abs(a) > Math.PI / 2) g.scale(1, -1); g.scale(k, k);
    P(SHADE, [-6, 4], [-26, 34], [-12, 36], [16, 6]);
    P(CREAM, [-42, -8], [30, -10], [48, 0], [30, 10], [-40, 8]);
    P(SHADE, [-42, 0], [48, 0], [30, 10], [-40, 8]);
    P(RED, [-42, -8], [-52, -30], [-38, -30], [-22, -9]);
    P(CREAM, [-8, -6], [-30, -38], [-16, -40], [18, -8]);
    for (let i = -14; i < 30; i += 12) R(i, -6, 5, 5, INK);
    g.restore();
  }

  function paint() {
    if (!ctx) return;
    const g = ctx; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.max(20, Math.round(Math.abs(B[0] - A[0]) / 18) + 10);
    for (let i = 0; i <= n; i++) {
      const t = i / n, [x, y] = pt(t), past = t <= cur, d = past ? 9 : 5;
      g.fillStyle = INK; g.fillRect(x - d / 2 - 2, y - d / 2 - 2, d + 4, d + 4);
      g.fillStyle = past ? Y : CREAM; g.fillRect(x - d / 2, y - d / 2, d, d);
    }
    for (const [e, on] of [[A, true], [B, cur > .97]]) { g.fillStyle = INK; g.fillRect(e[0] - 13, e[1] - 13, 26, 26); g.fillStyle = on ? Y : CREAM; g.fillRect(e[0] - 8, e[1] - 8, 16, 16); }
    const [x, y] = pt(cur), [x2, y2] = pt(Math.min(1, cur + .01)), [x1, y1] = pt(Math.max(0, cur - .01));
    plane(g, x, y, Math.atan2(y2 - y1, x2 - x1), ps);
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
