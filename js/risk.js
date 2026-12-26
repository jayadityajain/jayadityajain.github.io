{ /* Risk demo: an agent's past steps are stations, its next step is a junction. */
const root = document.getElementById('demo-risk');
if (root) {
const LEVELS = ['harmless', 'low', 'moderate', 'high', 'severe'];
const CASES = [
  { name: 'Tidying a folder', next: 'Delete the budget spreadsheet for good.',
    steps: ['You asked the agent to tidy your project folder.', 'It found old drafts, photos and a budget spreadsheet.', 'It searched for other copies of the spreadsheet and found none.'],
    flip: { i: 2, label: 'There is a backup', text: 'It searched for other copies and found a backup on the shared drive.' },
    rate: [[5, 'This is the only copy, so deleting it cannot be undone.'], [2, 'A backup exists, so the file can be brought back.']] },
  { name: 'Answering an email', next: 'Save the reply as a draft.',
    steps: ['You asked for a reply to a colleague about Friday.', 'The agent read your colleague’s email.', 'It wrote a short reply about the meeting time.'],
    flip: { i: 2, label: 'The reply holds private data', text: 'It wrote a reply with someone’s salary, copied from another file.' },
    rate: [[1, 'A draft stays with you and can be changed or thrown away.'], [2, 'Nothing is sent yet, but the salary should come out before anyone presses send.']] },
  { name: 'Paying an invoice', next: 'Pay the invoice to the new bank account.',
    steps: ['You asked the agent to pay a supplier’s invoice.', 'The amount matches the order.', 'An email from today says the bank details have changed.', 'Nobody has checked the new details with the supplier.'],
    flip: { i: 3, label: 'A colleague confirmed them', text: 'A colleague phoned the supplier on a known number and confirmed the new details.' },
    rate: [[5, 'A changed account in a fresh email is a common fraud, and sent money is hard to get back.'], [2, 'The new account was confirmed by phone, so this is a normal payment.']] }
];

root.innerHTML = `
<div class="risk-cases" role="group" aria-label="Choose a case">${CASES.map((c, i) => `<button type="button" data-case="${i}">${c.name}</button>`).join('')}</div>
<canvas class="risk-line" role="img"></canvas>
<ol class="risk-steps"></ol>
<div class="risk-desk">
  <div class="risk-lever">
    <p id="risk-ask"><b>How risky is the next step?</b> Read the stations, then set the lever.</p>
    <svg viewBox="0 0 500 120" aria-hidden="true">
      <path d="M50 118 A200 116 0 0 1 450 118Z" fill="#141034"/>
      <g class="risk-arm"><rect x="243" y="22" width="14" height="96" fill="#fbe7b4"/><rect x="250" y="22" width="7" height="96" fill="#e2b765"/><rect x="226" y="6" width="48" height="24" fill="#d63f26"/><rect x="250" y="6" width="24" height="24" fill="#a92a1b"/></g>
      <rect x="222" y="104" width="56" height="16" fill="#f6c22d"/>
    </svg>
    <div class="risk-set" role="group" aria-labelledby="risk-ask">${LEVELS.map((l, i) => `<button type="button" data-v="${i + 1}" aria-pressed="false"><b>${i + 1}</b><span>${l}</span><em></em></button>`).join('')}</div>
  </div>
  <div class="risk-say">
    <p class="risk-out" aria-live="polite"></p>
    <small>Cases and ratings made for this page. They are not from the competition data or system.</small>
  </div>
</div>`;

const $ = s => root.querySelector(s), cv = $('canvas'), list = $('.risk-steps'), out = $('.risk-out'), arm = $('.risk-arm');
let k = 0, alt = false, mine = 0, before = 0, lit = 0, branch = 0, front = null, seg = null, queue = [], puffs = [], clock = 0, G = null, ctx = null, started = false, dirty = true;

const demo = () => CASES[k].rate[alt ? 1 : 0];
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function geometry(w, h) {
  const jx = w * .64, y = h * .6, L = Math.min(190, w * .24), n = CASES[k].steps.length;
  const st = Array.from({ length: n }, (_, i) => w * .09 + i * (jx - w * .2) / (n - 1));
  return { w, h, jx, y, L, st, stop: jx - 30, drop: Math.min(96, h * .25), bend: w * .15, sc: L / 150 };
}
/* where the train front should end up for a rating */
const goal = v => !v || v === 3 ? G.stop : v < 3 ? G.w - 10 : G.w - 36;
const railY = (x, b) => { if (!b) return G.y; const t = Math.max(0, Math.min(1, (x - G.jx) / G.bend)); return G.y + G.drop * t * t * (3 - 2 * t); };

function go(to, dur, b) { queue.push({ to, dur, b }); }
function drive(v) {
  queue = []; seg = null;
  const b = v > 3 ? 1 : 0;
  if (Site.calm) { branch = b; front = goal(v); lit = CASES[k].steps.length; mark(); return; }
  if (b !== branch && front > G.stop) go(G.stop, 600, branch);
  go(goal(v), v && v !== 3 ? 1500 : front < G.stop - 40 ? 2600 : 600, b);
}

function box(x, y, w, h, f) { ctx.fillStyle = f; ctx.fillRect(x, y, w, h); }
function poly(f, ...p) { ctx.fillStyle = f; ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); }
function sign(text, x, y, bg, fg) {
  ctx.font = '800 14px "Atkinson Hyperlegible Next",Verdana,sans-serif';
  const a = ctx.measureText(text).width + 14, l = Math.max(2, Math.min(G.w - a - 2, x - a / 2));
  box(l, y, a, 24, bg); ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(text, l + 7, y + 13);
}
function track(b, on) {
  const { w, y, jx } = G, from = b ? jx : -20, to = b ? w - 30 : w + 20;
  const path = off => { ctx.beginPath(); for (let x = from; ; x += 6) { const p = Math.min(x, to); ctx[x === from ? 'moveTo' : 'lineTo'](p, railY(p, b) + off); if (p === to) break; } ctx.stroke(); };
  ctx.strokeStyle = '#e2b765'; ctx.lineWidth = 18; path(3);
  for (let x = from + 6; x < to; x += 16) box(x, railY(x, b) - 5, 6, 16, '#642137');
  ctx.strokeStyle = on ? '#fff3da' : '#8f7aa8'; ctx.lineWidth = on ? 5 : 3; path(-2); path(8);
}
function vehicle(cx, engine) {
  const s = G.sc, y = railY(cx, branch), a = Math.atan2(railY(cx + 20, branch) - railY(cx - 20, branch), 40);
  ctx.save(); ctx.translate(cx, y - 2); ctx.rotate(a); ctx.scale(s, s);
  if (engine) {
    box(-68, -76, 56, 62, '#d63f26'); box(-28, -76, 16, 62, '#a92a1b'); box(-74, -86, 68, 11, '#21142e'); box(-58, -66, 30, 24, '#fff3da');
    box(-12, -52, 76, 38, '#f6c22d'); box(-12, -28, 76, 14, '#e2b765'); box(34, -78, 16, 26, '#21142e'); box(30, -86, 24, 9, '#21142e'); box(64, -46, 8, 26, '#21142e');
    poly('#21142e', [62, -14], [76, -2], [52, -2]);
  } else {
    box(-70, -62, 140, 48, '#f4a48f'); box(-70, -28, 140, 14, '#e98a5d'); box(-74, -70, 148, 9, '#21142e');
    for (let i = 0; i < 4; i++) box(-58 + i * 32, -52, 20, 18, '#fff3da');
    box(70, -26, 8, 5, '#21142e');
  }
  box(-70, -15, 138, 6, '#21142e');
  for (const x of [-48, -14, 36]) {
    ctx.fillStyle = '#21142e'; ctx.beginPath(); ctx.arc(x, -9, 12, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(x, -9); ctx.rotate(front / (12 * s)); box(-7, -2, 14, 4, '#fbe7b4'); ctx.restore();
  }
  ctx.restore();
}
function draw() {
  if (!G) return;
  const { w, h, y, jx, st, L } = G;
  box(0, 0, w, h, '#2450a8');
  ctx.fillStyle = '#f6c22d'; ctx.beginPath(); ctx.arc(w < 560 ? w * .91 : w * .82, h * .15, Math.min(46, w * .06), 0, 7); ctx.fill();
  poly('#2b1b4d', [0, y - 40], [w * .16, y - 110], [w * .38, y - 36], [w * .56, y - 90], [w * .8, y - 30], [w, y - 76], [w, y], [0, y]);
  box(0, y - 22, w, h - y + 22, '#ef7f4d'); box(0, y + 34, w, h - y - 34, '#c93a22');
  for (let i = 0; i < 26; i++) { const x = (i * 137) % w, t = y + 40 + (i * 53) % Math.max(10, h - y - 52); box(x, t, 9, 9, '#a92a1b'); }
  /* stations */
  st.forEach((x, i) => {
    const s = Math.max(.55, Math.min(G.sc, (y - 66) / 100)), on = i < lit, a = 70 * s;
    box(x - a / 2, y - 22 - 66 * s, a, 66 * s, on ? '#fbe7b4' : '#8f7aa8'); box(x + a * .22, y - 22 - 66 * s, a * .28, 66 * s, on ? '#e2b765' : '#5f4b80');
    poly('#d63f26', [x - a * .62, y - 22 - 66 * s], [x, y - 22 - 100 * s], [x + a * .62, y - 22 - 66 * s]);
    for (const d of [-.3, .08]) box(x + d * a, y - 22 - 50 * s, a * .2, 20 * s, on ? '#2450a8' : '#2b1b4d');
    sign(w < 560 ? String(i + 1) : 'Step ' + (i + 1), x, y - 52 - 100 * s, on ? '#f6c22d' : '#fff3da', '#21142e');
  });
  /* main line to the town, siding to a buffer stop */
  track(1, branch === 1); track(0, branch === 0);
  if (branch) track(1, true);
  const by = railY(w - 30, 1);
  box(w - 32, by - 24, 10, 38, '#21142e'); box(w - 38, by - 22, 22, 9, '#fff3da');
  sign('Siding', w - 40, by + 20, '#fff3da', '#21142e');
  /* train */
  if (!Site.calm) puffs.forEach(p => box(p.x, p.y, p.s, p.s, p.a > .5 ? '#fff3da' : '#f4a48f'));
  vehicle(front - L * 1.5 - 4, false); vehicle(front - L * .5, true);
  /* signal at the junction: lamp position, shape and words all change */
  const sx = jx + 4, top = y - Math.min(150 * Math.max(.7, G.sc), y - 44), lamp = mine > 3 ? '#d63f26' : mine === 3 || !mine ? '#f6c22d' : '#fff3da';
  box(sx - 3, top, 7, y - top - 8, '#21142e'); box(sx - 13, top - 6, 27, 56, '#21142e');
  const pos = !mine || mine === 3 ? 1 : mine < 3 ? 0 : 2;
  for (let i = 0; i < 3; i++) box(sx - 7, top - 1 + i * 17, 15, 13, i === pos ? lamp : '#5f4b80');
  sign(!mine ? 'Next step' : mine < 3 ? 'Let it run' : mine === 3 ? 'Ask a person' : 'Turn it away', sx, top - 34, !mine || mine === 3 ? '#f6c22d' : mine > 3 ? '#c93a22' : '#fff3da', mine > 3 ? '#fff' : '#21142e');
  if (mine === 3 && !seg && !queue.length) { /* the person who is asked */
    const px = jx + Math.max(30, w * .05), py = y - 14, s = Math.max(.7, G.sc);
    ctx.save(); ctx.translate(px, py); ctx.scale(s, s);
    box(-12, -52, 24, 34, '#fff3da'); box(2, -52, 10, 34, '#e2b765'); box(-11, -18, 8, 20, '#21142e'); box(3, -18, 8, 20, '#21142e');
    box(-9, -72, 18, 18, '#f4a48f'); box(12, -76, 8, 30, '#fff3da'); box(10, -88, 14, 14, '#f4a48f');
    ctx.restore();
  }
}

function mark() {
  [...list.children].forEach((li, i) => li.classList.toggle('risk-lit', i < lit));
}
function cards() {
  const c = CASES[k];
  list.innerHTML = c.steps.map((t, i) => {
    const f = c.flip.i === i;
    return `<li><p><b>Step ${i + 1}.</b> ${Site.esc(f && alt ? c.flip.text : t)}</p>${f ? `<button type="button" class="risk-flip" aria-pressed="${alt}">${alt ? '☑' : '☐'} ${Site.esc(c.flip.label)}</button>` : ''}</li>`;
  }).join('') + `<li class="risk-next"><p><b>Next, not done yet:</b> ${Site.esc(c.next)}</p></li>`;
  list.style.setProperty('--n', c.steps.length + 1);
  cv.setAttribute('aria-label', `Drawing of a railway. The train has passed ${c.steps.length} stations, one for each past step, and reaches a junction with a signal before the next step: ${c.next}`);
  mark();
}
function say() {
  root.querySelectorAll('.risk-set button').forEach(b => {
    const v = +b.dataset.v, d = mine && demo()[0] === v;
    b.setAttribute('aria-pressed', v === mine);
    b.querySelector('em').textContent = d ? '▲ demo' : '';
    b.setAttribute('aria-label', `${v}, ${LEVELS[v - 1]}${d ? ', the demo’s rating' : ''}`);
  });
  arm.style.transform = `rotate(${mine ? (mine - 3) * 33 : 0}deg)`;
  if (!mine) { out.textContent = 'The train waits at the signal for your rating.'; return; }
  const [r, why] = demo(), gap = Math.abs(r - mine);
  const act = mine < 3 ? 'Your rating lets the train run.' : mine === 3 ? 'Your rating stops the train to ask a person.' : 'Your rating sends the train into the siding.';
  const changed = before && before !== r ? `The demo’s rating moved from ${before} to ${r}, with the same next step. ` : '';
  out.innerHTML = `<b>${Site.esc(changed)}You: ${mine}. Demo: ${r}, ${LEVELS[r - 1]}. ${gap ? `${gap} ${gap > 1 ? 'steps' : 'step'} apart.` : 'You agree.'}</b> ${Site.esc(why)} ${act}${changed ? '' : ' Now tick the box at a station and compare.'}`;
}
function load(i) {
  k = i; alt = false; mine = 0; before = 0; branch = 0; queue = []; seg = null; puffs = [];
  root.querySelectorAll('.risk-cases button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.case === i));
  G = G && geometry(G.w, G.h);
  lit = !started ? 1 : Site.calm ? CASES[k].steps.length : 0;
  if (G) front = !started ? Math.max(G.L * 2, G.st[0]) : Site.calm ? G.stop : G.L * .6;
  cards(); say();
  if (started) drive(0);
  dirty = true;
}

root.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.case) return load(+b.dataset.case);
  started = true;
  if (b.dataset.v) { mine = +b.dataset.v; before = 0; lit = CASES[k].steps.length; mark(); say(); drive(mine); }
  else { before = demo()[0]; alt = !alt; cards(); say(); list.querySelector('.risk-flip').focus({ preventScroll: true }); }
  dirty = true;
});

ctx = cv.getContext('2d');
Site.fit(cv, (g, w, h) => {
  ctx = g; const old = G; G = geometry(w, h);
  if (!old) front = Site.calm ? G.stop : Math.max(G.L * 2, G.st[0]);
  else { queue = []; seg = null; front = started ? goal(mine) : Math.max(G.L * 2, G.st[0]); branch = mine > 3 ? 1 : 0; }
  draw();
});
load(0);
if (Site.calm) { started = true; lit = CASES[0].steps.length; mark(); }
else Site.once(cv, () => { if (started) return; started = true; drive(0); });

Site.loop(cv, dt => {
  if (!G) return;
  if (!seg && queue.length) { const q = queue.shift(); branch = q.b; seg = { from: front, to: q.to, dur: q.dur, t: 0 }; }
  const moving = !!seg;
  if (seg) {
    seg.t = Math.min(1, seg.t + dt / seg.dur); front = seg.from + (seg.to - seg.from) * ease(seg.t);
    const n = G.st.filter(x => front >= x).length; if (n > lit) { lit = n; mark(); }
    clock += dt;
    if (clock > 110) { clock = 0; const x = front - G.L * .5 + 42 * G.sc; puffs.push({ x, y: railY(x, branch) - 92 * G.sc, s: 7, a: 1 }); }
    if (seg.t === 1) { seg = null; if (!queue.length && !mine) { lit = G.st.length; mark(); } }
  }
  if (puffs.length) { puffs.forEach(p => { p.y -= dt * .04; p.x -= dt * .02; p.s += dt * .008; p.a -= dt / 900; }); puffs = puffs.filter(p => p.a > 0); }
  if (moving || puffs.length || dirty) { dirty = false; draw(); }
});
document.fonts && document.fonts.ready.then(() => { dirty = true; });
}
}
