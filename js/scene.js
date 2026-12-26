/* Regensburg, drawn by hand on a canvas: cathedral, salt store, bridge tower, Stone Bridge, Danube.
   Coordinates are in a 1600 x 620 space; Town.view() says how that space sits in a w x h box. */
window.SKIES = {
  day:   { sky:'#f6c22d', far:'#eda51f', sun:'#fff3c4', stone:'#fbe7b4', shade:'#e2b765', roof:'#d63f26', roofDark:'#a92a1b', wall:['#f4a48f','#fff0cd','#e98a5d','#f7d98a'], river:'#2450a8', riverLight:'#4e7ed0', ink:'#21142e', window:'#21142e', text:'#21142e' },
  night: { sky:'#2b1b4d', far:'#3a2763', sun:'#f8e9c8', stone:'#8f7aa8', shade:'#5f4b80', roof:'#8e2f45', roofDark:'#642137', wall:['#6f4f83','#85699a','#5c4177','#7a5a77'], river:'#141034', riverLight:'#3c3577', ink:'#120a20', window:'#ffc93c', text:'#fff3da' }
};

window.Town = {
  /* houses: x, width, eave height, colour */
  houses: [[-560,96,360,0],[-464,80,340,1],[-384,110,366,2],[-274,84,344,3],[-190,100,360,0],[-90,90,338,1],[0,86,356,1],[86,74,334,0],[160,98,350,3],[258,70,326,2],
    [650,84,338,0],[734,70,352,1],[804,96,330,3],[1010,86,348,2],[1096,78,330,1],[1174,100,352,0],[1274,82,336,3],[1356,92,354,2],[1448,80,338,1],[1528,96,356,0],
    [1624,90,340,2],[1714,84,356,3],[1798,100,338,1],[1898,90,352,0],[1988,96,340,3],[2084,90,356,2]],
  view(w, h) { const S = Math.max(w / 2600, h / 655); return { S, x: (w - 1600 * S) * (w < 700 ? .3 : .5), y: h - 620 * S }; },
  /* height of the bridge deck at x */
  deck: x => 420 - 26 * Math.sin(Math.max(0, Math.min(1, (x - 610) / 1500)) * Math.PI),
  arches: Array.from({ length: 12 }, (_, i) => 726 + i * 142),
  /* every house window: x, y, lit at night */
  windows() {
    const out = [];
    for (const [x, a, y] of Town.houses) {
      const n = Math.max(2, Math.round(a / 27));
      for (let r = 0; y + 18 + r * 32 < 430; r++) for (let i = 0; i < n; i++) out.push([x + (i + .5) * a / n - 5, y + 16 + r * 32, (x * 7 + r * 3 + i * 5) % 4 > 1]);
    }
    return out;
  },
  /* hands of the tower clock, at the real time in Regensburg */
  hands(g, c) {
    const [h, m] = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Berlin' }).format(new Date()).split(':').map(Number);
    g.strokeStyle = c.ink; g.lineCap = 'butt';
    for (const [turn, len, wide] of [[(h % 12 + m / 60) / 12, 12, 5], [m / 60, 19, 3]]) {
      const a = turn * 2 * Math.PI; g.lineWidth = wide; g.beginPath(); g.moveTo(644 - Math.sin(a) * 3, 294 + Math.cos(a) * 3); g.lineTo(644 + Math.sin(a) * len, 294 - Math.cos(a) * len); g.stroke();
    }
  }
};

/* layer: leave it out for the whole picture; 'back' is sky and hills, 'front' is the rest
   without the parts that hero.js moves (river glints, house lights, clock hands). */
window.drawRegensburg = function (g, w, h, c, layer) {
  const V = Town.view(w, h), S = V.S, night = c === SKIES.night, top = Town.deck;
  g.save();
  if (layer !== 'front') { g.fillStyle = c.sky; g.fillRect(0, 0, w, h); }
  g.translate(V.x, V.y); g.scale(S, S);
  const R = (x, y, a, b, f) => { g.fillStyle = f; g.fillRect(x, y, a, b); };
  const P = (f, ...p) => { g.fillStyle = f; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const C = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  // pointed gothic opening, bottom left at x, y
  const lancet = (x, y, a, b, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - b + a * .8); g.quadraticCurveTo(x + a * .1, y - b + a * .25, x + a / 2, y - b); g.quadraticCurveTo(x + a * .9, y - b + a * .25, x + a, y - b + a * .8); g.lineTo(x + a, y); g.fill(); };

  if (layer !== 'front') {               // sun or moon, and far hills
    C(1180, 150, 74, c.sun); if (night) C(1150, 132, 66, c.sky);
    g.fillStyle = c.far; g.beginPath(); g.moveTo(-600, 400);
    g.bezierCurveTo(-100, 270, 260, 330, 560, 318); g.bezierCurveTo(900, 300, 1200, 240, 2300, 380);
    g.lineTo(2300, 470); g.lineTo(-600, 470); g.fill();
  }
  if (layer === 'back') return g.restore();

  // town houses
  for (const [x, a, y, k] of Town.houses) {
    R(x, y, a, 452 - y, c.wall[k % 4]); R(x + a * .72, y, a * .28, 452 - y, night ? 'rgba(0,0,0,.2)' : 'rgba(120,40,20,.16)');
    if (k % 2) { R(x + a * .2, y - a * .5, 9, a * .3, c.roofDark); R(x + a * .2 - 2, y - a * .5, 13, 4, c.ink); }
    P(c.roof, [x - 5, y], [x + a / 2, y - a * .52], [x + a + 5, y]);
    P(c.roofDark, [x + a / 2, y - a * .52], [x + a + 5, y], [x + a * .64, y]);
    R(x + a / 2 - 4, y - a * .25, 8, 9, c.ink);
  }
  if (!night || !layer) for (const [x, y, lit] of Town.windows()) if (!night || lit) R(x, y, 10, 16, c.window);

  cathedral();
  saltStore();

  // river
  R(-600, 452, 2900, 200, c.river);
  if (!layer) {
    g.fillStyle = c.riverLight;
    [[60,560,190],[330,592,120],[520,530,90],[700,584,210],[980,566,130],[1180,596,240],[1330,548,110],[1480,574,170],[-240,580,200],[1720,590,180]].forEach(([x, y, a]) => { g.beginPath(); g.roundRect(x, y, a, 7, 4); g.fill(); });
    if (night) { g.globalAlpha = .8; for (let i = 0; i < 6; i++) R(1180 - 44 + i * 5, 520 + i * 16, 88 - i * 10, 5, c.sun); g.globalAlpha = 1; }
  }
  bridge();
  g.restore();

  function cathedral() {                 // St Peter
    R(446, 268, 170, 184, c.stone); P(c.roof, [440, 270], [470, 214], [620, 214], [622, 270]);
    P(c.roofDark, [440, 270], [622, 270], [621, 261], [445, 261]);
    for (let i = 0; i < 5; i++) {        // nave: buttress with pinnacle, window between
      const x = 488 + i * 28;
      R(x, 262, 7, 130, c.shade); P(c.stone, [x - 2, 262], [x + 3.5, 240], [x + 9, 262]);
      if (i < 4) { lancet(x + 11, 336, 13, 52, c.window); R(x + 17, 296, 1.6, 40, c.stone); }
    }
    for (const x of [336, 418]) {
      R(x, 168, 66, 284, c.stone); R(x + 46, 168, 20, 284, c.shade);
      R(x - 4, 176, 7, 276, c.stone); R(x + 63, 176, 7, 276, c.shade);
      // spire: light side, shadow side, pierced tracery, crockets up both edges
      P(c.stone, [x - 2, 168], [x + 33, 8], [x + 68, 168]); P(c.shade, [x + 33, 8], [x + 68, 168], [x + 41, 168]);
      for (let i = 0; i < 5; i++) {
        const y = 152 - i * 25, a = (y - 8) / 160 * 35;
        R(x + 33 - a, y + 7, a * 2, 2.5, c.shade); R(x + 33 + a * .24, y + 7, a * .76, 2.5, c.stone);
        for (const q of a > 14 ? [-.42, .5] : [0]) P(c.window, [x + 33 + a * q, y - 12], [x + 33 + a * q + a * .17 + 1, y - 3], [x + 33 + a * q, y + 4], [x + 33 + a * q - a * .17 - 1, y - 3]);
        R(x + 33 - a - 5, y - 2, 6, 6, c.stone); R(x + 33 + a - 1, y - 2, 6, 6, c.shade);
      }
      for (const [q, f] of [[-4, c.stone], [61, c.shade]]) P(f, [x + q - 1, 178], [x + q + 4.5, 136], [x + q + 10, 178]);
      g.strokeStyle = c.ink; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 33, 10); g.lineTo(x + 33, -12); g.moveTo(x + 26, -3); g.lineTo(x + 40, -3); g.stroke();
      for (const y of [240, 318]) {      // belfry windows, two lights each
        lancet(x + 10, y, 32, 58, c.window); R(x + 25, y - 42, 2.4, 42, c.stone); C(x + 26, y - 43, 5, c.stone); C(x + 26, y - 43, 2.6, c.window);
        R(x - 4, y + 8, 50, 4, c.shade); R(x + 46, y + 8, 24, 4, c.stone);
      }
      lancet(x + 15, 392, 9, 48, c.window); lancet(x + 29, 392, 9, 48, c.window); R(x - 4, 400, 50, 4, c.shade);
    }
    // west front between the towers: gable, rose window, portal
    R(402, 262, 16, 190, c.stone); P(c.stone, [390, 270], [410, 214], [430, 270]); P(c.shade, [410, 214], [430, 270], [421, 270]);
    C(410, 304, 19, c.shade); C(410, 304, 16, c.window);
    g.strokeStyle = c.stone; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(410 - Math.cos(a) * 16, 304 - Math.sin(a) * 16); g.lineTo(410 + Math.cos(a) * 16, 304 + Math.sin(a) * 16); g.stroke(); }
    C(410, 304, 5, c.stone);
    P(c.stone, [388, 404], [410, 348], [432, 404]); P(c.shade, [410, 348], [432, 404], [424, 404]);
    lancet(394, 452, 32, 66, c.shade); lancet(399, 452, 22, 56, c.ink);
  }

  function saltStore() {                 // the big roof beside the bridge tower
    R(500, 404, 114, 48, c.wall[1]); R(584, 404, 30, 48, c.shade);
    P(c.roof, [492, 406], [520, 336], [614, 336], [614, 406]); P(c.roofDark, [492, 406], [614, 406], [614, 399], [495, 399]);
    for (const [y, n, x0] of [[384, 4, 514], [360, 3, 528]]) for (let i = 0; i < n; i++) { const x = x0 + i * 25; R(x, y - 6, 12, 10, c.ink); P(c.roofDark, [x - 3, y - 6], [x + 6, y - 14], [x + 15, y - 6]); }
    for (let i = 0; i < 4; i++) R(510 + i * 25, 416, 9, 14, c.window);
  }

  function bridge() {
    // Stone Bridge: a slightly humped deck with round arches cut out of it
    g.fillStyle = c.stone; g.beginPath(); g.moveTo(610, 440);
    for (let x = 610; x <= 2300; x += 20) g.lineTo(x, top(x)); g.lineTo(2300, 560); g.lineTo(610, 560); g.fill();
    g.fillStyle = c.shade;
    for (let x = 610; x < 2300; x += 20) { g.fillRect(x, top(x) + 14, 21, 5); if (x % 40 === 10) g.fillRect(x, top(x) + 2, 2, 12); }
    Town.arches.forEach((x, i) => {
      const r = 51, y = 514;
      g.fillStyle = c.shade;             // a few courses of cut stone above each pier
      for (const [q, k, a] of [[64, 452, 17], [84, 452, 11], [56, 464, 13], [73, 464, 18], [63, 476, 16], [70, 488, 13], [-10, 443, 20], [16, 446, 13]]) if ((i * 3 + k + a) % 4) g.fillRect(x + q, k - (420 - top(x)) * .5 + 6, a, 5);
      g.beginPath(); g.arc(x + 7, y, r + 2, Math.PI, 0); g.lineTo(x + 60, 562); g.lineTo(x - 46, 562); g.fill();
      g.strokeStyle = c.shade; g.lineWidth = 2; g.beginPath();
      for (let k = 0; k <= 8; k++) { const a = Math.PI + k * Math.PI / 8; g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.lineTo(x + Math.cos(a) * (r + 11), y + Math.sin(a) * (r + 11)); }
      g.stroke();
      g.fillStyle = c.river; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.lineTo(x + r, 562); g.lineTo(x - r, 568); g.fill();
      P(c.stone, [x + 50, 568], [x + 71, 534], [x + 92, 568]); P(c.shade, [x + 71, 534], [x + 92, 568], [x + 71, 568]);
    });
    // bridge tower with its clock
    R(612, 250, 92, 312, c.wall[1]); R(676, 250, 28, 312, c.shade);
    P(c.roof, [602, 252], [634, 168], [682, 168], [714, 252]); P(c.roofDark, [682, 168], [714, 252], [672, 252]);
    P(c.ink, [634, 168], [637, 150], [640, 168]); P(c.ink, [676, 168], [679, 150], [682, 168]);
    R(636, 216, 12, 13, c.window); P(c.roofDark, [632, 216], [642, 205], [652, 216]);
    for (const [x, y] of [[616, 332], [616, 372], [616, 412], [616, 500], [616, 530]]) { R(x, y, 11, 6, c.shade); R(x, y + 12, 7, 6, c.shade); }
    C(644, 294, 28, c.ink); C(644, 294, 24, c.sun);
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, l = i % 3 ? 20.5 : 18; g.strokeStyle = c.ink; g.lineWidth = i % 3 ? 1.4 : 2.6; g.beginPath(); g.moveTo(644 + Math.cos(a) * l, 294 + Math.sin(a) * l); g.lineTo(644 + Math.cos(a) * 23, 294 + Math.sin(a) * 23); g.stroke(); }
    if (!layer) Town.hands(g, c);
    R(612, 328, 64, 4, c.shade);
    g.fillStyle = c.shade; g.beginPath(); g.arc(652, 430, 28, Math.PI, 0); g.lineTo(680, 472); g.lineTo(624, 472); g.fill();
    g.fillStyle = c.ink; g.beginPath(); g.arc(656, 430, 24, Math.PI, 0); g.lineTo(680, 472); g.lineTo(632, 472); g.fill();
    R(630, 350, 12, 22, c.window); R(656, 350, 12, 22, c.window);
    R(-600, 446, 1212, 14, c.shade); R(-600, 446, 1212, 4, c.stone);
  }
};
