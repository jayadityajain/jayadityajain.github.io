/* Work list: a poster that flips to the hovered project, and rows that fill with patches. */
addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('work');
  const list = root && root.querySelector('.index');
  if (!list) return;
  const rows = [...list.querySelectorAll('a')];
  const narrow = matchMedia('(max-width:980px)');
  const INK = '#21142e', Y = '#f6c22d', RED = '#d63f26', BLUE = '#2450a8', LB = '#4e7ed0', DUSK = '#2b1b4d', NIGHT = '#141034', PINK = '#f4a48f', OR = '#ef7f4d', STONE = '#fbe7b4', SHADE = '#e2b765', CREAM = '#fff3da';
  const BAND = ['#c93a22', PINK, BLUE, DUSK, Y, OR];

  /* ---- six illustrations in a 600 x 700 space ---- */
  const tools = g => {
    const R = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
    const P = (f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
    const C = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
    const L = (s, w, fn) => { g.strokeStyle = s; g.lineWidth = w; g.beginPath(); fn(); g.stroke(); };
    return { R, P, C, L };
  };
  const ART = [
    (g, { R, P, C, L }) => { // phone with a cord
      P('#a92a1b', [110, 560], [520, 560], [700, 700], [260, 700]);
      P(CREAM, [150, 330], [450, 330], [510, 570], [90, 570]); P(SHADE, [450, 330], [510, 570], [420, 570], [395, 330]);
      R(90, 570, 420, 34, SHADE); R(190, 280, 40, 55, SHADE); R(370, 280, 40, 55, SHADE);
      C(285, 455, 94, INK); C(285, 455, 74, STONE);
      for (let i = 0; i < 9; i++) { const a = -.2 + i * .62; C(285 + Math.cos(a) * 49, 455 + Math.sin(a) * 49, 13, INK); }
      C(285, 455, 20, RED);
      // handset
      L(CREAM, 62, () => { g.moveTo(125, 255); g.bezierCurveTo(160, 105, 440, 105, 475, 255); });
      P(CREAM, [70, 225], [180, 225], [196, 300], [58, 300]); P(CREAM, [420, 225], [530, 225], [542, 300], [404, 300]);
      R(58, 282, 138, 18, SHADE); R(404, 282, 138, 18, SHADE);
      // coiled cord
      L(INK, 9, () => { for (let i = 0; i <= 220; i++) { const t = i / 220, a = t * 15 * Math.PI * 2; const x = 80 - Math.sin(t * Math.PI) * 45 + t * 40 + Math.cos(a) * 17, y = 300 + t * 270 + Math.sin(a) * 9; i ? g.lineTo(x, y) : g.moveTo(x, y); } });
      // ringing patches
      for (const [x, y, s] of [[500, 130, 34], [545, 90, 22], [70, 130, 34], [34, 90, 22]]) R(x, y, s, s, Y);
    },
    (g, { R, P, C, L }) => { // papers under a magnifier
      P('#e58a74', [130, 590], [500, 590], [690, 700], [300, 700]);
      const sheet = (x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a); R(-165, -215, 330, 430, f); R(120, -215, 45, 430, 'rgba(33,20,46,.08)'); g.restore(); };
      sheet(330, 350, .14, STONE); sheet(300, 340, -.09, SHADE); sheet(285, 330, .02, '#fff');
      R(150, 150, 200, 26, INK);
      for (let i = 0; i < 11; i++) R(150, 205 + i * 29, [250, 270, 225, 260][i % 4], 10, '#8d7f9c');
      // lens
      L(INK, 46, () => { g.moveTo(455, 505); g.lineTo(555, 625); });
      g.save(); g.beginPath(); g.arc(370, 405, 128, 0, 7); g.clip();
      R(230, 260, 280, 290, CREAM); R(262, 322, 220, 24, INK); R(262, 372, 190, 40, Y); R(262, 380, 215, 22, INK); R(262, 430, 200, 24, INK); R(262, 480, 150, 24, INK);
      g.restore();
      L(INK, 26, () => g.arc(370, 405, 128, 0, 7));
      C(455, 290, 46, BLUE); L('#fff', 13, () => { g.moveTo(434, 292); g.lineTo(450, 308); g.lineTo(478, 275); });
    },
    (g, { R, P, C, L }) => { // open fridge
      R(0, 610, 600, 90, NIGHT);
      R(80, 80, 300, 540, CREAM); R(104, 104, 252, 492, '#cfe0ff'); R(330, 104, 26, 492, '#a9c2f2');
      for (const y of [230, 350, 470]) R(104, y, 252, 10, BLUE);
      P(CREAM, [380, 80], [540, 130], [540, 660], [380, 620]); P(SHADE, [540, 130], [562, 138], [562, 650], [540, 660]);
      for (const y of [250, 400, 530]) { P(SHADE, [398, y], [522, y + 26], [522, y + 44], [398, y + 18]); }
      R(418, 180, 34, 76, RED); R(426, 160, 18, 22, INK); R(466, 200, 40, 68, Y);
      // top shelf: milk and jar
      R(128, 142, 60, 88, '#fff'); P(RED, [128, 142], [158, 112], [188, 142]); R(128, 170, 60, 26, RED);
      R(215, 165, 70, 65, OR); R(210, 150, 80, 18, INK);
      for (let i = 0; i < 4; i++) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(135 + i * 42, 327, 17, 23, 0, 0, 7); g.fill(); }
      R(120, 340, 185, 12, SHADE);
      C(160, 440, 30, RED); C(218, 446, 24, RED); R(153, 404, 14, 10, INK);
      P(Y, [260, 470], [345, 470], [345, 415]); C(308, 455, 7, SHADE);
      P(OR, [125, 525], [300, 548], [125, 565]); P('#2f7d4f', [125, 525], [106, 510], [112, 545], [104, 575], [125, 565]);
      for (const [x, y] of [[180, 585], [235, 580], [290, 586]]) C(x, y, 24, '#2f7d4f');
    },
    (g, { R, C }) => { // eye made of patches
      const s = 30;
      for (let i = 0; i < 20; i++) for (let j = 0; j < 12; j++) {
        const x = i * s, y = 170 + j * s, cx = x + 15 - 300, cy = y + 15 - 350, lid = 180 * (1 - (cx / 300) ** 2), d = Math.hypot(cx, cy), h = (i * 7 + j * 13) % 11;
        let f;
        if (Math.abs(cy) > lid) { if (Math.abs(cy) > lid + 34) continue; f = h % 3 ? PINK : OR; }
        else if (d < 48) f = NIGHT;
        else if (d < 120) f = h % 4 ? (h % 2 ? BLUE : LB) : Y;
        else f = h % 5 ? CREAM : STONE;
        if (h === 0 && d > 60) f = '#8f7aa8';
        R(x + 1.5, y + 1.5, s - 3, s - 3, f);
      }
      R(318, 302, 30, 30, '#fff');
      for (const [x, y, f] of [[90, 90, PINK], [480, 570, Y], [420, 110, LB], [150, 580, LB], [510, 110, '#8f7aa8']]) R(x, y, 28, 28, f);
    },
    (g, { R, P, C, L }) => { // dial with five steps
      const col = [CREAM, STONE, OR, RED, '#8e2f45'];
      R(0, 560, 600, 140, INK);
      col.forEach((f, i) => { R(60 + i * 96, 540 - i * 17, 96, 20 + i * 17, f); });
      col.forEach((f, i) => { g.fillStyle = f; g.beginPath(); g.moveTo(300, 330); g.arc(300, 330, 250, Math.PI + i * Math.PI / 5, Math.PI + (i + 1) * Math.PI / 5); g.fill(); });
      for (let i = 0; i <= 5; i++) { const a = Math.PI + i * Math.PI / 5; L(INK, 7, () => { g.moveTo(300, 330); g.lineTo(300 + Math.cos(a) * 252, 330 + Math.sin(a) * 252); }); }
      C(300, 330, 140, Y);
      L(INK, 14, () => g.arc(300, 330, 250, Math.PI, 0));
      const a = Math.PI * 1.7, x = Math.cos(a), y = Math.sin(a);
      P(INK, [300 - y * 24, 330 + x * 24], [300 + x * 210, 330 + y * 210], [300 + y * 24, 330 - x * 24]);
      C(300, 330, 48, INK); C(300, 330, 18, CREAM);
    },
    (g, { R, C }) => { // two hills of dots
      R(0, 580, 600, 120, '#d9632f');
      const hill = (mid, f, off) => { for (let i = -9; i <= 9; i++) { const n = Math.round(15 * Math.exp(-i * i / 19)); for (let k = 0; k < n; k++) C(mid + i * 23 + off, 562 - k * 24 - off, 10.5, f); } };
      hill(235, BLUE, 0); hill(372, INK, 6);
      R(30, 578, 540, 10, INK);
      R(231, 130, 8, 448, CREAM); R(374, 130, 8, 448, CREAM);
      R(239, 130, 40, 26, BLUE); R(382, 130, 40, 26, INK);
    }
  ];
  const paint = (g, i, w, h) => {
    g.fillStyle = BAND[i]; g.fillRect(0, 0, w, h);
    const s = Math.min(w / 600, h / 700);
    g.save(); g.translate((w - 600 * s) / 2, (h - 700 * s) / 2); g.scale(s, s);
    ART[i](g, tools(g)); g.restore();
  };

  /* ---- poster ---- */
  const poster = document.createElement('div'); poster.className = 'index-poster'; poster.setAttribute('aria-hidden', 'true');
  const cv = document.createElement('canvas'); poster.append(cv); root.append(poster);
  const from = document.createElement('canvas'), to = document.createElement('canvas'), g = cv.getContext('2d');
  let cur = 0, t = -1, W = 0, H = 0, D = 1;
  const DUR = 340, SPREAD = 380;
  const still = () => { g.setTransform(D, 0, 0, D, 0, 0); paint(g, cur, W, H); };
  const prep = () => { to.width = cv.width; to.height = cv.height; const o = to.getContext('2d'); o.setTransform(D, 0, 0, D, 0, 0); paint(o, cur, W, H); };
  const resize = () => {
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return;
    D = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * D); cv.height = Math.round(H * D); t = -1; still();
  };
  new ResizeObserver(resize).observe(cv);
  const show = i => {
    if (i === cur) return; cur = i;
    if (Site.calm || !W) { t = -1; if (W) still(); return; }
    from.width = cv.width; from.height = cv.height; from.getContext('2d').drawImage(cv, 0, 0);
    prep(); t = 0;
  };
  const flip = dt => {
    t += dt;
    const n = 10, s = W / n, m = Math.ceil(H / s);
    g.setTransform(D, 0, 0, D, 0, 0); g.fillStyle = INK; g.fillRect(0, 0, W, H);
    for (let x = 0; x < n; x++) for (let y = 0; y < m; y++) {
      let p = Math.max(0, Math.min(1, (t - (x + y) / (n + m - 2) * SPREAD) / DUR));
      p = p * p * (3 - 2 * p);
      const k = Math.abs(Math.cos(Math.PI * p)), sw = s + .6, sh = Math.min(s + .6, H - y * s);
      if (sh <= 0) continue;
      g.drawImage(p < .5 ? from : to, x * s * D, y * s * D, Math.min(sw, W - x * s) * D, sh * D, x * s + s * (1 - k) / 2, y * s, Math.min(sw, W - x * s) * k, sh);
    }
    if (t >= DUR + SPREAD) { t = -1; still(); }
  };

  /* ---- rows: patch fill and small pictures ---- */
  const thumbs = rows.map((a, i) => {
    a.classList.add('index-row', 'index-c' + i);
    const fill = document.createElement('span'); fill.className = 'index-fill'; fill.setAttribute('aria-hidden', 'true');
    const th = document.createElement('canvas'); th.className = 'index-thumb'; th.setAttribute('aria-hidden', 'true');
    a.prepend(fill); a.append(th);
    Site.fit(th, (c, w, h) => paint(c, i, w, h));
    const S = 30;
    new ResizeObserver(() => {
      const w = a.clientWidth, h = a.clientHeight, cols = Math.ceil(w / S), lines = Math.ceil(h / S);
      if (fill.dataset.size === cols + 'x' + lines) return; fill.dataset.size = cols + 'x' + lines;
      let out = '';
      for (let y = 0; y < lines; y++) for (let x = 0; x < cols; x++)
        out += `<i style="left:${x * S}px;top:${y * S}px;transition-delay:${Math.round(x / cols * 230 + (x * 7 + y * 5) % 4 * 14)}ms"></i>`;
      fill.innerHTML = out;
    }).observe(a);
    return th;
  });
  const mark = i => rows.forEach((a, k) => a.classList.toggle('index-on', k === i));

  /* ---- cycle until the first interaction ---- */
  let auto = !Site.calm, idle = 0, at = 0;
  const pick = i => { auto = false; at = i; mark(i); show(i); };
  rows.forEach((a, i) => {
    a.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') pick(i); });
    a.addEventListener('focus', () => pick(i));
    a.addEventListener('blur', () => { if (narrow.matches) a.classList.remove('index-on'); });
    a.addEventListener('pointerleave', () => { if (narrow.matches) a.classList.remove('index-on'); });
  });
  root.addEventListener('pointerdown', () => { auto = false; });
  narrow.addEventListener('change', () => { if (narrow.matches) mark(-1); else mark(cur); });
  if (!narrow.matches) mark(0);
  Site.loop(root, dt => {
    if (narrow.matches) return;
    if (t >= 0) flip(dt);
    if (auto && (idle += dt) > 2800) { idle = 0; at = (at + 1) % rows.length; mark(at); show(at); }
  });
});
