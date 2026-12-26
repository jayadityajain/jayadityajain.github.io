{ /* Phone assistant: one call travels from a flat to the safety check, then to fixed instructions or to the model. */
  const stage = document.getElementById('demo-phone'), calm = Site.calm;

  /* ---- the check: find a hazard phrase, then make sure the caller does not deny it,
          before the word ("kein Rauch") or after it ("Funken habe ich keine gesehen") ---- */
  const HAZARDS = [
    ['gas', /\bgasgeruch\b|\b(riecht|rieche|stinkt|geruch)\b[^.!?]{0,30}\bgas\b|\bgas\b[^.!?]{0,20}\b(riecht|rieche|stinkt)\b|\bsmells?\b[^.!?]{0,30}\bgas\b|\bgas leak\b/i,
      'Leave the building now. Don’t touch light switches or doorbells. Call 112 from outside.'],
    ['fire or smoke', /\b(es brennt|feuer|brand|rauch|flammen)\b|\b(fire|smoke|flames)\b(?!\s+(alarm|detector|extinguisher))/i,
      'Get out, close the doors behind you and call 112.'],
    ['sparks', /\bfunken\b|\bsparks?\b/i, 'Keep away from it, and don’t touch anything wet or electrical nearby.']
  ];
  const BEFORE = /\b(nicht|kein|keine|keinen|keiner|ohne|no|not|don['’]t|without)\b[^.!?,]{0,20}$/i;
  const AFTER = /^\s*(habe?|sehe?|sah|rieche|gibt|gab)\s+(ich|es|da|man)?\s*(auch|aber|da|hier)?\s*(nicht|kein)/i;
  function check(t) {
    const denied = [];
    for (const [name, rx, act] of HAZARDS) for (const m of t.matchAll(new RegExp(rx, 'gi'))) {
      const at = m.index, end = at + m[0].length, from = Math.max(0, at - 30);
      const b = BEFORE.exec(t.slice(from, end)), a = AFTER.exec(t.slice(end, end + 40));
      if (b) { denied.push({ name, at, end, no: from + b.index }); continue; }
      if (a) { denied.push({ name, at, end, no: end + a[0].length - 1 }); continue; }
      return { name, act, at, end, denied };
    }
    return { denied };
  }

  /* room: x, y of its top left corner in the drawing; px: where the tenant stands */
  const CALLS = [
    { tag: 'Heating', where: 'Ground floor, right', x: 258, y: 434, px: 385,
      de: 'Ist heute jemand an der Heizung? Im Keller riecht es so komisch nach Gas.', en: 'Is anyone working on the heating today? The cellar smells oddly of gas.' },
    { tag: 'Light', where: 'First floor, right', x: 258, y: 292, px: 296,
      de: 'Das Licht flackert, aber Funken habe ich keine gesehen.', en: 'The light flickers, but I haven’t seen any sparks.',
      docs: 'Light and power faults', job: 'Light flickers', note: 'No sparks seen', send: 'Electrician' },
    { tag: 'Detector', where: 'Second floor, left', x: 56, y: 150, px: 100,
      de: 'Der Rauchmelder piept seit gestern.', en: 'The smoke detector has been beeping since yesterday.',
      docs: 'Smoke detectors', job: 'Smoke detector beeps', note: 'Since yesterday', send: 'Caretaker' },
    { tag: 'Tap', where: 'Ground floor, left', x: 56, y: 434, px: 98,
      de: 'Guten Tag, der Wasserhahn in meiner Küche tropft. Können Sie jemanden schicken?', en: 'Hello, the tap in my kitchen is dripping. Can you send someone?',
      docs: 'Water and taps', job: 'Kitchen tap drips', note: 'Asks for a visit', send: 'Plumber' }
  ];
  const FLOOR = c => c.y + 130;

  /* ---- drawing ---- */
  const R = (x, y, w, h, f, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${more}/>`;
  const P = (f, p, more = '') => `<polygon points="${p}" fill="${f}" ${more}/>`;
  const person = (c, i, coat, dark, skin, hair) => `<g class="ph-man" data-i="${i}" style="transform:translate(${c.px}px,${FLOOR(c)}px)"><g class="ph-bob">
    ${R(-11, -30, 9, 30, '#21142e')}${R(2, -30, 9, 30, '#21142e')}${R(-14, -62, 28, 36, coat)}${R(4, -62, 10, 36, dark)}
    ${R(-9, -84, 18, 20, skin)}${R(-11, -89, 22, 9, hair)}${R(-11, -84, 5, 9, hair)}
    <g class="ph-armdown">${R(9, -60, 8, 28, dark)}</g><g class="ph-armup">${P(dark, '8,-62 24,-58 20,-74 13,-74')}${R(9, -85, 7, 17, '#fff')}</g></g></g>`;
  const stairs = y => { let s = ''; for (let k = 0; k < 7; k++) s += R(468 + k * 13, y + 24 + k * 15, 14, 118 - k * 15, k % 2 ? '#c99a4c' : '#b98a40'); return s; };

  const house = `<svg viewBox="0 0 620 760" aria-hidden="true">
    ${R(400, 22, 46, 60, '#a92a1b')}${R(394, 16, 58, 12, '#fbe7b4')}
    ${P('#d63f26', '14,146 126,52 494,52 606,146')}${P('#a92a1b', '494,52 606,146 446,146')}
    ${[150, 330].map((x, i) => P('#fbe7b4', `${x - 8},100 ${x + 24},74 ${x + 56},100`) + R(x, 98, 48, 40, '#fbe7b4') + R(x + 9, 104, 30, 30, i ? '#f6c22d' : '#2b1b4d') + R(x + 23, 104, 3, 30, '#fbe7b4')).join('')}
    ${R(248, 12, 8, 60, '#21142e')}${R(236, 22, 32, 6, '#21142e')}
    ${R(40, 138, 540, 590, '#fbe7b4')}${R(564, 138, 16, 438, '#e2b765')}${R(32, 136, 556, 12, '#e2b765')}
    ${[280, 422].map(y => R(40, y, 540, 12, '#e2b765')).join('')}

    <!-- second floor -->
    ${R(56, 150, 190, 130, '#f4a48f')}${R(196, 150, 50, 130, '#e98a78')}
    ${R(128, 206, 34, 40, '#2b1b4d')}${R(143, 206, 4, 40, '#fff3da')}
    ${R(164, 240, 74, 40, '#2450a8')}${R(158, 254, 12, 26, '#4e7ed0')}${R(232, 254, 12, 26, '#1b3d85')}
    <g class="ph-detector">${R(192, 150, 34, 8, '#fff')}${R(197, 158, 24, 6, '#d9cfc0')}${R(206, 164, 6, 5, '#d63f26')}
      <g class="ph-beep" fill="none" stroke="#21142e" stroke-width="4"><path d="M196 174l-10 10"/><path d="M209 176v14"/><path d="M222 174l10 10"/></g></g>
    ${R(258, 150, 190, 130, '#3a2763')}${R(300, 176, 60, 56, '#141034')}${R(328, 176, 4, 56, '#5f4b80')}${R(300, 202, 60, 4, '#5f4b80')}
    ${R(386, 244, 44, 36, '#2b1b4d')}${P('#5f4b80', '408,244 392,206 404,218 408,196 414,218 426,208')}${R(268, 250, 80, 30, '#2b1b4d')}

    <!-- first floor -->
    ${R(56, 292, 190, 130, '#3a2763')}${R(72, 312, 70, 110, '#2b1b4d')}${[334, 362, 390].map((y, k) => R(78, y, 58, 4, '#5f4b80') + [0, 1, 2, 3].map(n => R(82 + n * 13 + k * 2, y - 16, 8, 16, n % 2 ? '#5f4b80' : '#6f4f83')).join('')).join('')}
    ${R(172, 322, 54, 40, '#141034')}${R(197, 322, 4, 40, '#5f4b80')}${R(164, 392, 70, 6, '#5f4b80')}${R(170, 398, 6, 24, '#5f4b80')}${R(222, 398, 6, 24, '#5f4b80')}
    ${R(258, 292, 190, 130, '#4e7ed0')}${R(400, 292, 48, 130, '#3d6bbb')}
    <g class="ph-lamp">${P('#f6c22d', '378,342 334,422 438,422 398,342', 'class="ph-beam"')}${R(386, 292, 4, 28, '#21142e')}${P('#fff3da', '374,320 402,320 412,344 364,344')}${P('#e2b765', '394,320 402,320 412,344 400,344')}</g>
    ${R(346, 384, 86, 8, '#fbe7b4')}${R(354, 392, 7, 30, '#e2b765')}${R(416, 392, 7, 30, '#e2b765')}${R(372, 370, 18, 14, '#d63f26')}

    <!-- ground floor -->
    ${R(56, 434, 190, 130, '#f6c22d')}${R(130, 434, 116, 130, '#eda51f')}
    ${R(136, 448, 104, 34, '#d63f26')}${R(187, 448, 3, 34, '#a92a1b')}${R(130, 520, 116, 8, '#fff3da')}${R(136, 528, 104, 36, '#d63f26')}${R(187, 528, 3, 36, '#a92a1b')}
    <path d="M206 520v-22h-24v9" fill="none" stroke="#21142e" stroke-width="7"/>${R(164, 516, 36, 9, '#4e7ed0')}
    <g class="ph-drop">${R(179, 507, 7, 7, '#2450a8')}</g>
    ${R(258, 434, 190, 130, '#ef7f4d')}${R(408, 434, 40, 130, '#d96a3a')}
    ${R(270, 480, 44, 40, '#2b1b4d')}${R(290, 480, 4, 40, '#fff3da')}
    ${[0, 1, 2, 3].map(k => R(268 + k * 15, 528, 11, 32, k % 2 ? '#fff3da' : '#fff')).join('')}${R(264, 534, 64, 4, '#e2b765')}${R(326, 552, 10, 12, '#fff')}

    <!-- stairs and front door -->
    ${R(460, 150, 104, 426, '#e2b765')}${stairs(150)}${stairs(292)}${R(460, 280, 14, 12, '#fbe7b4')}${R(460, 422, 14, 12, '#fbe7b4')}${R(460, 564, 120, 12, '#fbe7b4')}
    ${R(562, 484, 20, 80, '#21142e')}${P('#d63f26', '582,484 600,492 600,570 582,564', 'class="ph-door"')}

    <!-- cellar -->
    ${R(40, 576, 540, 16, '#e2b765')}${R(56, 592, 508, 124, '#2450a8')}${R(450, 592, 114, 124, '#1b3d85')}
    ${R(56, 706, 508, 10, '#141034')}
    <path d="M352 640v-30h130v106M320 640v-48" fill="none" stroke="#ef7f4d" stroke-width="9"/>
    ${R(286, 630, 100, 76, '#d63f26')}${R(356, 630, 30, 76, '#a92a1b')}${R(300, 672, 42, 24, '#21142e')}${P('#f6c22d', '308,696 314,680 321,690 328,677 335,696')}
    <circle cx="321" cy="650" r="13" fill="#fff3da"/><path d="M321 650l7-7" stroke="#21142e" stroke-width="3"/>
    ${R(80, 664, 50, 42, '#e2b765')}${R(80, 664, 50, 6, '#fbe7b4')}${R(136, 676, 38, 30, '#c99a4c')}${R(92, 634, 32, 30, '#c99a4c')}
    <path d="M200 706v-34h46v34M200 690h46" fill="none" stroke="#4e7ed0" stroke-width="6"/>
    <g class="ph-gas">${Array.from({ length: 22 }, (_, k) => { const s = 9 + k * 5 % 8; return R(262 + k * 37 % 180, 690 - k * 53 % 170, s, s, k % 3 ? '#f6c22d' : '#fff3da', `style="--d:${k * 70}ms"`); }).join('')}</g>
    ${person(CALLS[2], 2, '#d63f26', '#a92a1b', '#f7d3b0', '#21142e')}${person(CALLS[1], 1, '#f6c22d', '#e2b765', '#8a5638', '#21142e')}
    ${person(CALLS[3], 3, '#2450a8', '#1b3d85', '#f7d3b0', '#a92a1b')}${person(CALLS[0], 0, '#fff3da', '#e2b765', '#c98a5c', '#21142e')}
  </svg>`;

  const icon = {
    who: `<svg viewBox="0 0 32 32" aria-hidden="true">${R(3, 6, 26, 20, '#fff')}${R(7, 11, 7, 7, '#d63f26')}${R(6, 19, 9, 4, '#21142e')}${R(18, 11, 8, 3, '#21142e')}${R(18, 17, 8, 3, '#21142e')}</svg>`,
    docs: `<svg viewBox="0 0 32 32" aria-hidden="true">${R(10, 3, 17, 22, '#e2b765')}${R(5, 7, 17, 22, '#fff')}${R(8, 12, 11, 3, '#21142e')}${R(8, 17, 11, 3, '#21142e')}${R(8, 22, 7, 3, '#21142e')}</svg>`,
    job: `<svg viewBox="0 0 32 32" aria-hidden="true">${P('#fff', '4,8 28,8 28,13 25,16 28,19 28,24 4,24 4,19 7,16 4,13')}${R(11, 14, 11, 4, '#2450a8')}</svg>`
  };
  const tool = (k, n) => `<li data-t="${k}">${icon[k]}<span><b>${n}</b><i></i></span></li>`;

  stage.innerHTML = `
    <div class="ph-sky" aria-hidden="true"><svg class="ph-hills" viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice"><path fill="#3a2763" d="M0 170C260 60 480 110 760 90S1300 10 1600 120V300H0z"/><path fill="#4a3576" d="M0 300V236h90l36-34 36 34h70v-22l30-28 30 28v22h330l40-40 40 40h120v-60h26l14-60 14 60h26v60h210l36-34 36 34h130v-26l34-30 34 30v26h258V300z"/></svg><i class="ph-moon"></i></div>
    <div class="ph-house">${house}${CALLS.map((c, i) => `<button type="button" class="ph-room" data-i="${i}" aria-pressed="false" aria-label="${c.tag}: take the call from the ${c.where.toLowerCase()}" style="left:${c.x / 6.2}%;top:${c.y / 7.6}%"><span>${c.tag}</span></button>`).join('')}</div>
    <div class="ph-machine">
      <div class="ph-tape"><p class="ph-words">Click a lit room to take its call.</p><p class="ph-en">Four tenants are on the phone tonight.</p></div>
      <div class="ph-check"><h3>Safety check</h3><ul>${['Gas', 'Fire or smoke', 'Sparks'].map(n => `<li><i></i><span><b>${n}</b><em>waiting</em></span></li>`).join('')}</ul></div>
      <div class="ph-gate" aria-hidden="true"><div class="ph-slab"></div><span>Barrier</span></div>
      <div class="ph-model"><h3>Language model</h3><div class="ph-mind" aria-hidden="true">${'<i></i>'.repeat(24)}</div><ul>${tool('who', 'Look up caller')}${tool('docs', 'Search documents')}${tool('job', 'Open ticket')}</ul></div>
      <div class="ph-horn"><svg viewBox="0 0 110 120" aria-hidden="true">${R(0, 44, 22, 32, '#21142e')}${P('#d63f26', '22,44 74,10 74,60 22,60')}${P('#a92a1b', '22,60 74,60 74,110 22,76')}${R(74, 4, 9, 112, '#fff3da')}<g class="ph-blare">${R(90, 52, 7, 16, '#21142e')}${R(101, 36, 7, 48, '#21142e')}</g></svg><div><h3>Fixed instructions</h3><p></p></div></div>
      <div class="ph-print"><div class="ph-slot"></div><p class="ph-idle">Repair tickets print here.</p><div class="ph-paper"></div></div>
      <p class="ph-verdict" aria-live="polite">Every call goes through the safety check first.</p>
    </div>
    <form class="ph-say"><svg class="ph-set" viewBox="0 0 80 80" aria-hidden="true">${P('#d63f26', '14,34 66,34 78,76 2,76')}${P('#a92a1b', '50,34 66,34 78,76 56,76')}${R(4, 12, 72, 15, '#f4a48f')}${R(4, 12, 18, 25, '#f4a48f')}${R(58, 12, 18, 25, '#ef7f4d')}${R(28, 43, 24, 24, '#fff3da')}${R(35, 50, 10, 10, '#21142e')}</svg>
      <div><label for="phone-say">Or be the caller. Type a sentence in German or English:</label>
      <div class="ph-row"><input id="phone-say" maxlength="150" autocomplete="off" placeholder="Es brennt im Hof!"><button>Call</button></div>
      <small>Example made for this page. The real check covers more hazards.</small></div></form>
    <svg class="ph-wires" aria-hidden="true"><path class="ph-base"/><path class="ph-wave"/></svg>`;

  const $ = s => stage.querySelector(s), $$ = s => [...stage.querySelectorAll(s)];
  const el = { house: $('.ph-house'), machine: $('.ph-machine'), tape: $('.ph-tape'), words: $('.ph-words'), en: $('.ph-en'), check: $('.ph-check'), model: $('.ph-model'), horn: $('.ph-horn'), said: $('.ph-horn p'), print: $('.ph-print'), paper: $('.ph-paper'), verdict: $('.ph-verdict'), set: $('.ph-set'), input: $('#phone-say'), base: $('.ph-base'), wave: $('.ph-wave') };
  const lamps = $$('.ph-check li'), tools = $$('.ph-model li'), men = $$('.ph-man'), rooms = $$('.ph-room');

  /* ---- the line: polylines in stage pixels, measured from the layout ---- */
  let lines = {};
  const line = pts => { const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, at, len: at[at.length - 1] }; };
  const flip = l => line([...l.pts].reverse());
  function spot(l, s) {
    let i = 1; while (i < l.at.length - 1 && l.at[i] < s) i++;
    const [a, b] = [l.pts[i - 1], l.pts[i]], d = l.at[i] - l.at[i - 1] || 1, k = (s - l.at[i - 1]) / d;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, -(b[1] - a[1]) / d, (b[0] - a[0]) / d];
  }
  function measure() {
    const o = stage.getBoundingClientRect(), box = e => { const r = e.getBoundingClientRect(); return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, x: (r.left + r.right) / 2 - o.left, y: (r.top + r.bottom) / 2 - o.top }; };
    const h = box(el.house), k = (h.r - h.l) / 620, at = (x, y) => [h.l + x * k, h.t + y * k];
    const tape = box(el.tape), chk = box(el.check), mod = box(el.model), horn = box(el.horn), prt = box(el.print), set = box(el.set), mac = box(el.machine);
    const mast = at(252, 24), stacked = mac.t > h.t + (h.b - h.t) * .7, out = [];
    if (stacked) out.push([tape.r - 16, mast[1] + 22], [tape.r - 16, tape.t]);
    else for (let i = 1; i <= 14; i++) { const u = i / 14, v = 1 - u; out.push([v * v * mast[0] + 2 * v * u * (mast[0] + tape.l) / 2 + u * u * tape.l, v * v * mast[1] + 2 * v * u * (Math.max(mast[1], tape.y) + 46) + u * u * tape.y]); }
    const side = mac.l - (stacked ? 9 : 20);
    lines = {
      room: CALLS.map(c => line([at(c.px + 14, FLOOR(c) - 76), at(252, FLOOR(c) - 76), mast, ...out])),
      typed: line([[set.l, set.y], [side, set.y], [side, tape.y], [tape.l, tape.y]]),
      check: line([[chk.x, tape.b], [chk.x, chk.t]]), model: line([[chk.r, chk.y], [mod.l, chk.y]]),
      horn: line([[chk.x, chk.b], [chk.x, horn.t]]), ticket: line([[Math.max(prt.x, mod.x), mod.b], [Math.max(prt.x, mod.x), prt.t]])
    };
    el.base.setAttribute('d', [...lines.room, lines.typed, lines.check, lines.model, lines.horn, lines.ticket].map(l => 'M' + l.pts.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')).join(''));
  }
  new ResizeObserver(measure).observe(stage); new ResizeObserver(measure).observe(el.machine); measure();

  /* a wave packet that runs along a line, or a voice that shakes the whole line */
  let sig = null;
  if (!calm) Site.loop(stage, (dt, now) => {
    if (!sig) return;
    sig.t += dt;
    const l = sig.line, u = Math.min(1, sig.t / sig.dur), wide = Math.min(130, l.len * .8), a = sig.voice ? 0 : Math.max(0, u * (l.len + wide) - wide), b = sig.voice ? l.len : Math.min(l.len, u * (l.len + wide));
    let d = '';
    for (let s = a; s < b; s += 3) {
      const [x, y, nx, ny] = spot(l, s), edge = Math.min(1, s / 26, (l.len - s) / 26);
      const env = sig.voice ? (.35 + .65 * Math.abs(Math.sin(s / 47 - now / 160))) : Math.sin((s - a) / (b - a || 1) * Math.PI);
      const n = Math.sin(s / 4.6 - now / 38) * 9 * env * Math.max(0, edge);
      d += (d ? 'L' : 'M') + (x + nx * n).toFixed(1) + ' ' + (y + ny * n).toFixed(1);
    }
    el.wave.setAttribute('d', d);
    if (!sig.voice && u === 1) hush();
  });
  const hush = () => { sig = null; el.wave.setAttribute('d', ''); };

  /* ---- one call ---- */
  let run = 0;
  const words = [];
  function setWords(t, lang) {
    words.length = 0; el.words.textContent = ''; lang ? el.words.lang = lang : el.words.removeAttribute('lang');
    for (const m of t.matchAll(/\S+/g)) {
      const w = document.createElement('span'); w.className = 'ph-w';
      const parts = m[0].match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u), b = document.createElement('b');
      b.textContent = parts[2]; w.append(parts[1], b, parts[3]); el.words.append(w, ' ');
      words.push({ w, b, at: m.index + parts[1].length, end: m.index + parts[1].length + parts[2].length });
    }
  }
  const lamp = (i, cls, txt) => { lamps[i].className = cls; lamps[i].querySelector('em').textContent = txt; };
  const doing = (i, cls, txt) => { tools[i].className = cls; tools[i].querySelector('i').textContent = txt; };
  function ticket(rows, title) {
    el.paper.textContent = '';
    const h = document.createElement('h3'); h.textContent = title; el.paper.append(h);
    const dl = document.createElement('dl');
    for (const [a, b] of rows) { const r = document.createElement('div'), k = document.createElement('dt'), v = document.createElement('dd'); k.textContent = a; v.textContent = b; r.append(k, v); dl.append(r); }
    el.paper.append(dl);
  }
  function leave() {
    CALLS.forEach((c, i) => {
      const y = FLOOR(c), path = [[c.px, y], [476, y]];
      for (let f = y; f < 564; f += 142) path.push([548, f + 118], [476, f + 142]);
      path.push([590, 564], [604 + i * 22, 576]);
      if (calm) { men[i].style.transform = `translate(${604 + i * 22}px,576px)`; return; }
      const l = line(path);
      men[i].classList.add('walk');
      men[i].animate(path.map((p, k) => ({ transform: `translate(${p[0]}px,${p[1]}px)`, offset: l.at[k] / l.len })), { duration: l.len * 2.9, delay: i * 110, fill: 'both' }).onfinish = () => men[i].classList.remove('walk');
    });
  }
  function reset() {
    hush();
    men.forEach((m, i) => { m.getAnimations().forEach(a => a.cancel()); m.classList.remove('walk', 'call'); m.style.transform = `translate(${CALLS[i].px}px,${FLOOR(CALLS[i])}px)`; });
    stage.className = 'stage' + (stage.classList.contains('ph-on') ? ' ph-on' : '');
    lamps.forEach((_, i) => lamp(i, '', 'waiting')); tools.forEach((_, i) => doing(i, '', ''));
    el.said.textContent = 'Silent unless the check finds a hazard.';
    el.en.textContent = '';
  }
  async function place(i, typed) {
    const id = ++run, c = CALLS[i], text = c ? c.de : typed, r = check(text), way = c ? lines.room[i] : lines.typed, d = r.denied[0];
    const wait = ms => calm ? null : new Promise((ok, no) => setTimeout(() => id === run ? ok() : no(run), ms));
    const send = (l, ms) => { if (!calm) sig = { line: l, dur: ms, t: 0 }; return wait(ms); };
    reset();
    rooms.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    if (c) { men[i].classList.add('call'); stage.classList.toggle('ph-leak', i === 0); } else stage.classList.add('ph-typed');
    el.verdict.textContent = 'A call comes in.';
    setWords(text, c && 'de');
    try {
      await send(way, 800);
      const n = words.length;
      if (!calm) sig = { line: way, voice: true, dur: 1, t: 0 };
      for (const w of words) { w.w.classList.add('in'); await wait(Math.min(150, 2200 / n)); }
      el.en.textContent = c ? `“${c.en}”` : 'Your sentence. This page does not translate it.';
      hush(); await wait(350);

      await send(lines.check, 260);
      stage.classList.add('ph-scan'); lamps.forEach((_, k) => lamp(k, 'look', 'listening'));
      for (const w of words) { w.w.classList.add('now'); await wait(Math.min(130, 1700 / n)); w.w.classList.remove('now'); w.w.classList.add('ok'); }
      stage.classList.remove('ph-scan');
      const paint = (a, b, cls) => words.forEach(w => { if (w.at < b && w.end > a) w.w.classList.add(cls); });
      HAZARDS.forEach(([name], k) => r.name === name ? lamp(k, 'hit', 'found') : r.denied.some(x => x.name === name) ? lamp(k, 'no', 'caller says no') : lamp(k, 'clear', r.name ? 'not needed' : 'not found'));
      r.denied.forEach(x => { paint(x.at, x.end, 'said'); paint(x.no, x.no + 1, 'deny'); });
      if (r.name) {
        paint(r.at, r.end, 'hit'); const gas = r.name === 'gas'; stage.classList.add('ph-a'); if (gas) stage.classList.add('ph-shut');
        el.verdict.textContent = gas ? 'Emergency: gas. The barrier drops and the model is skipped.' : `Emergency: ${r.name}. The fixed instructions come first, then the model carries on the call.`;
        await wait(650); await send(lines.horn, 300);
        stage.classList.add('ph-loud'); el.said.textContent = '';
        for (const s of r.act.match(/[^.]+\./g)) { el.said.append((el.said.textContent ? ' ' : '“') + s.trim()); await wait(620); }
        el.said.append('”');
        await send(flip(way), 800);
        stage.classList.remove('ph-loud'); if (i === 0) { men[i].classList.remove('call'); leave(); }
        if (!gas) {
          stage.classList.add('ph-then'); await send(lines.model, 420);
          stage.classList.add('ph-think'); await wait(900); stage.classList.remove('ph-think');
          el.en.textContent = 'Your sentence. No language model runs on this page, so the call ends here.';
        }
      } else {
        stage.classList.add('ph-b');
        el.verdict.textContent = d ? `No emergency. The check found the hazard word for ${d.name}, but the caller denies it. The model takes the call.` : 'No emergency. The check found no hazard words, so the model takes the call.';
        await wait(d ? 1100 : 500); await send(lines.model, 420);
        stage.classList.add('ph-think'); await wait(450);
        const say = c ? [c.where, c.docs, 'Printed'] : ['would ask the name', 'would find the rules', 'would fill in the rest'];
        for (let k = 0; k < 3; k++) { doing(k, 'busy', 'working'); await wait(620); doing(k, 'done', say[k]); }
        stage.classList.remove('ph-think');
        c ? ticket([['Where', c.where], ['Note', c.note], ['Send', c.send]], c.job)
          : ticket([['Caller', 'not known yet'], ['Address', 'not known yet'], ['Fault', 'for the model to work out']], 'Draft ticket');
        await send(lines.ticket, 260); stage.classList.add('ph-printed');
        if (!c) el.en.textContent = 'Your sentence. No language model runs on this page, so the ticket stays a draft.';
      }
    } catch (e) { if (typeof e !== 'number') throw e; }   // a newer call took over
  }

  let used = false;
  el.house.addEventListener('click', e => { const b = e.target.closest('.ph-room'); if (b) { used = true; place(+b.dataset.i); } });
  $('.ph-say').addEventListener('submit', e => {
    e.preventDefault(); used = true; const t = el.input.value.trim();
    if (t) place(-1, t); else { el.verdict.textContent = 'Type a sentence first, then press Call.'; el.input.focus(); }
  });
  new IntersectionObserver(([e]) => stage.classList.toggle('ph-on', e.isIntersecting && !calm)).observe(stage);
  el.said.textContent = 'Silent unless the check finds a hazard.';
  Site.once(stage, () => { if (!used) place(0); });
}
