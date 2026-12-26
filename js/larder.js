/* Larder: week board minus kitchen = shopping list. The list is recalculated after every change. */
{
  const root = document.getElementById('demo-larder');
  const G = '#2f7a4c', GD = '#1d5637', INK = '#21142e';
  const svg = (w, h, s) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${s}</svg>`;
  const FOOD = {
    lentils: { n: 'red lentils', step: 100, max: 600, pic: svg(44, 58, `<path d="M4 12h36v46H4z" fill="#fff"/><path d="M4 24h36v34H4z" fill="#ef7f4d"/><path d="M30 12h10v46H30z" fill="#a92a1b" opacity=".28"/><path d="M8 4h28v8H8z" fill="#2450a8"/><path d="M10 30h6v6h-6zM20 28h6v6h-6zM14 41h6v6h-6zM24 40h6v6h-6zM9 50h6v6H9zM20 50h6v6h-6z" fill="#d63f26"/>`) },
    spinach: { n: 'spinach', step: 100, max: 600, pic: svg(46, 58, `<path d="M23 44 3 30 5 12l14 6zM23 44 43 30 41 12l-14 6z" fill="${GD}"/><path d="M23 48 11 24 23 0l12 24z" fill="${G}"/><path d="M23 48V0l12 24z" fill="${GD}"/><path d="M17 42h12l3 16H14z" fill="#7fb069"/><path d="M15 43h16v6H15z" fill="#d63f26"/>`) },
    eggs: { n: 'eggs', step: 1, max: 8, pic: svg(32, 42, `<path d="M16 1c8 0 15 14 15 24a15 16 0 0 1-30 0C1 15 8 1 16 1z" fill="#fff0cd"/><path d="M16 1c8 0 15 14 15 24a15 16 0 0 1-15 16c8-6 9-28 0-40z" fill="#e2b765"/>`) },
    pasta: { n: 'pasta', step: 100, max: 600, pic: svg(40, 62, `<path d="M6 0h28l-4 30 6 32H4l6-32z" fill="#f6c22d"/><path d="M24 0h10l-4 30 6 32H25l-3-32z" fill="#d99a16"/><path d="M12 0l3 30-4 32M19 0v62" stroke="#b87c0c" stroke-width="2" fill="none"/><path d="M8 25h24v10H8z" fill="#2450a8"/>`) },
    tomatoes: { n: 'tomatoes', step: 100, max: 600, pic: svg(44, 44, `<circle cx="22" cy="25" r="19" fill="#d63f26"/><path d="M22 6a19 19 0 0 1 0 38c11-8 11-30 0-38z" fill="#a92a1b"/><path d="M22 14 9 10l9-3 2-7h4l2 7 9 3z" fill="${G}"/>`) }
  };
  const DISH = {
    dal: { n: 'Spinach dal', need: { lentils: 200, spinach: 300 }, pic: svg(120, 78, `<path d="M4 34h112v9H4z" fill="${INK}"/><path d="M16 26h88v40l-10 12H26L16 66z" fill="#d63f26"/><path d="M78 26h26v40l-10 12H78z" fill="#a92a1b"/><path d="M16 26 28 12h64l12 14z" fill="#ef7f4d"/><path d="M36 14h9v8h-9zM58 17h9v8h-9zM78 13h8v8h-8z" fill="${G}"/>`) },
    omelette: { n: 'Omelette', need: { eggs: 4 }, pic: svg(120, 78, `<path d="M84 40 118 22v12L90 54z" fill="#d63f26"/><path d="M2 38h92L82 70H14z" fill="${INK}"/><path d="M10 40a38 30 0 0 1 76 0z" fill="#f6c22d"/><path d="M48 11a38 30 0 0 1 38 29H62C62 26 58 16 48 11z" fill="#ef9f2d"/><path d="M28 24h7v7h-7zM46 20h7v7h-7zM40 31h6v5h-6z" fill="${G}"/>`) },
    pasta: { n: 'Tomato pasta', need: { pasta: 200, tomatoes: 400 }, pic: svg(120, 78, `<path d="M14 36C20 12 44 6 60 8s42 6 46 28z" fill="#f6c22d"/><path d="M22 34c8-20 26-16 32-2M44 34c4-22 28-22 34 0M68 34c4-18 22-16 28 0" stroke="#b87c0c" stroke-width="3" fill="none"/><path d="M40 14 58 2l22 10-6 12-26 2z" fill="#d63f26"/><path d="M6 34h108L94 72H26z" fill="#2450a8"/><path d="M78 34h36L94 72H72z" fill="#173a80"/><path d="M36 72h48v6H36z" fill="${INK}"/>`) }
  };
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const amt = (k, v) => FOOD[k].step === 1 ? `${v}` : `${v} g`;
  const full = (k, v) => k === 'eggs' ? `${v} ${v === 1 ? 'egg' : 'eggs'}` : `${v} g ${FOOD[k].n}`;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

  /* the app's rule, in ordinary code */
  const start = () => ({ home: { lentils: 0, spinach: 200, eggs: 0, pasta: 100, tomatoes: 0 }, plan: Array(7).fill(null), milk: false });
  const needs = s => { const o = {}; for (const d of s.plan) if (d) for (const k in DISH[d].need) o[k] = (o[k] || 0) + DISH[d].need[k]; return o; };
  const missing = s => { const n = needs(s), o = {}; for (const k in n) if (n[k] > s.home[k]) o[k] = n[k] - s.home[k]; return o; };

  const slot = k => `<div class="larder-slot" data-food="${k}"><div class="larder-units"></div><div class="larder-edge">
    <button type="button" data-by="-1" aria-label="Take out ${full(k, FOOD[k].step)}"><i></i></button>
    <p><b>${cap(FOOD[k].n)}</b><span></span></p>
    <button type="button" data-by="1" aria-label="Put in ${full(k, FOOD[k].step)}"><i class="larder-plus"></i></button></div></div>`;

  root.innerHTML = `
  <div class="larder-scene">
    <div class="larder-week">
      <h3>What the week needs</h3>
      <div class="larder-board">${DAYS.map((d, i) => `<button type="button" class="larder-day" data-day="${i}"><b>${d.slice(0, 3)}</b><span class="larder-plate"></span><span class="larder-name"></span></button>`).join('')}
        <p>Pick a dish, then tap a day. Tap a full day to clear it.</p></div>
      <div class="larder-dishes">${Object.keys(DISH).map(k => `<button type="button" data-dish="${k}">${DISH[k].pic}<b>${DISH[k].n}</b><span>${and(Object.keys(DISH[k].need).map(f => full(f, DISH[k].need[f])))}</span></button>`).join('')}</div>
    </div>
    <div class="larder-op" role="img" aria-label="minus"><i></i></div>
    <div class="larder-kitchen">
      <h3>What is in the kitchen</h3>
      <div class="larder-furniture">
        <div class="larder-fridge">${slot('spinach')}${slot('tomatoes')}${slot('eggs')}<div class="larder-drawer"></div></div>
        <div class="larder-door"><i></i><i></i><i></i></div>
        <div class="larder-pantry">${slot('lentils')}${slot('pasta')}</div>
      </div>
    </div>
    <div class="larder-op larder-eq" role="img" aria-label="equals"><i></i><i></i></div>
    <div class="larder-buy">
      <h3>What to buy</h3>
      <div class="larder-feed"><div class="larder-paper"><h4>Shopping list</h4><ul></ul></div></div>
      <div class="larder-till"><div class="larder-keys">${'<i></i>'.repeat(12)}</div></div>
    </div>
  </div>
  <div class="larder-counter"><p class="larder-status"></p><div class="tools"><button type="button" data-do="undo">Undo last change</button><button type="button" data-do="reset">Start again</button></div></div>
  <div class="larder-chat">
    <div class="larder-ask"><h3>Catching a false claim</h3><p class="larder-say">“Please add milk to my list.”</p><button type="button" data-do="milk">Send this message</button></div>
    <p class="larder-intro">Language models sometimes say they did something when nothing happened. Send the message to see how the app notices.</p>
    <ol class="larder-steps">
      <li><b>The model answers</b><span>“I’ve added milk to your list.”</span></li>
      <li><b>The app checks</b><span>No action ran, and milk is not on the list. The answer goes back to the model.</span></li>
      <li><b>The model tries again</b><span>This time it runs the action, and milk is really on the list.</span></li>
    </ol>
    <small>Example made for this page, using the same rule as the app.</small>
  </div>
  <div class="larder-fly" aria-hidden="true"></div>`;

  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const layer = $('.larder-fly'), ul = $('.larder-paper ul'), paper = $('.larder-paper'), status = $('.larder-status'), chat = $('.larder-chat');
  const EASE = 'cubic-bezier(.3,.7,.2,1)';
  let S = start(), past = [], hand = 'dal', order = [], pending = null, timer = 0, chatTimers = [], autoTimers = [], ready = false;

  const anim = (el, frames, o) => Site.calm || !ready ? null : el.animate(frames, { easing: EASE, ...o });
  /* move a drawn thing from one element to another, in an arc */
  function fly(html, from, to, delay, cls = '') {
    if (Site.calm) return;
    const b = root.getBoundingClientRect(), p = from.getBoundingClientRect(), q = to.getBoundingClientRect(), e = document.createElement('div');
    e.className = 'larder-thing ' + cls; e.innerHTML = html; layer.append(e);
    const w = e.offsetWidth / 2, h = e.offsetHeight / 2;
    const x0 = p.left + p.width / 2 - b.left - w, y0 = p.top + p.height / 2 - b.top - h, x1 = q.left + q.width / 2 - b.left - w, y1 = q.top + q.height / 2 - b.top - h;
    const t = (x, y, s, r) => `translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`;
    e.animate([{ transform: t(x0, y0, 1, 0), opacity: 1 }, { transform: t((x0 + x1) / 2, Math.min(y0, y1) - 46, 1.12, x1 < x0 ? -14 : 8), opacity: 1, offset: .5 }, { transform: t(x1, y1, .6, 0), opacity: 1 }],
      { duration: 620, delay, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both' }).onfinish = () => e.remove();
  }

  function drawShelf() {
    const n = needs(S);
    for (const el of $$('.larder-slot')) {
      const k = el.dataset.food, f = FOOD[k], box = el.firstElementChild, want = S.home[k] / f.step, have = box.querySelectorAll('.larder-unit').length;
      box.querySelector('.larder-none')?.remove();
      for (let i = have; i < want; i++) {
        const u = document.createElement('span'); u.className = 'larder-unit'; u.innerHTML = f.pic; box.append(u);
        anim(u, [{ transform: 'translateY(-70px) rotate(-9deg)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .6 }, { transform: 'translateY(-7px) rotate(3deg)', offset: .78 }, { transform: 'none' }], { duration: 480, delay: (i - have) * 60, fill: 'backwards' });
      }
      for (let i = have; i > want; i--) {
        const u = box.lastElementChild, r = u.getBoundingClientRect(), b = root.getBoundingClientRect(); u.remove();
        if (Site.calm) continue;
        const e = document.createElement('div'); e.className = 'larder-thing'; e.innerHTML = f.pic; layer.append(e);
        const at = `translate(${r.left - b.left}px,${r.bottom - b.top - e.offsetHeight}px)`;
        e.animate([{ transform: at, opacity: 1 }, { transform: at + ' translate(18px,-64px) rotate(16deg)', opacity: 0 }], { duration: 340, easing: 'ease-in', fill: 'both' }).onfinish = () => e.remove();
      }
      if (!want) { const g = document.createElement('span'); g.className = 'larder-none'; g.innerHTML = f.pic; box.append(g); }
      const used = Math.min(S.home[k], n[k] || 0);
      box.querySelectorAll('.larder-unit').forEach((u, i) => u.classList.toggle('larder-used', i < used / f.step));
      el.querySelector('p span').textContent = used ? `${amt(k, S.home[k])}, ${used === S.home[k] ? 'all' : amt(k, used)} in use` : `${amt(k, S.home[k])} at home`;
      el.querySelector('[data-by="-1"]').setAttribute('aria-disabled', !want);
      el.querySelector('[data-by="1"]').setAttribute('aria-disabled', S.home[k] >= f.max);
    }
  }
  function drawWeek() {
    $$('.larder-day').forEach((b, i) => {
      const d = S.plan[i], plate = b.querySelector('.larder-plate');
      if ((b.dataset.has || '') !== (d || '')) {
        plate.innerHTML = d ? DISH[d].pic : '';
        if (d) anim(plate, [{ transform: 'translateY(26px) scale(.7)' }, { transform: 'translateY(-5px) scale(1.06)', offset: .7 }, { transform: 'none' }], { duration: 380 });
        b.dataset.has = d || '';
      }
      b.querySelector('.larder-name').textContent = d ? DISH[d].n : 'Free';
      b.setAttribute('aria-label', d ? `${DAYS[i]}: ${DISH[d].n}. Clear this day` : `${DAYS[i]}: free. Add ${DISH[hand].n}`);
    });
    $$('[data-dish]').forEach(b => b.setAttribute('aria-pressed', b.dataset.dish === hand));
  }
  function drawList() {
    const m = missing(S), n = needs(S), now = Object.keys(m).concat(S.milk ? 'milk' : []), old = {}, h0 = paper.offsetHeight;
    for (const li of ul.children) old[li.dataset.k] = li.dataset.v;
    order = order.filter(k => now.includes(k)); now.forEach(k => order.includes(k) || order.push(k));
    ul.innerHTML = order.map(k => k === 'milk' ? '<li data-k="milk" data-v="1"><b>Milk</b><span>Asked for in the chat</span></li>'
      : `<li data-k="${k}" data-v="${m[k]}"><b>${cap(FOOD[k].n)}</b><b>${amt(k, m[k])}</b><span>${amt(k, n[k])} needed, ${S.home[k] ? amt(k, S.home[k]) : 'none'} at home</span></li>`).join('')
      || `<li data-k="" class="larder-nil"><b>Nothing to buy</b><span>${Object.keys(n).length ? 'Everything is in the kitchen.' : 'No dinners planned yet.'}</span></li>`;
    const grow = paper.offsetHeight - h0;
    if (grow > 0) anim(paper, [{ transform: `translateY(${grow}px)` }, { transform: 'none' }], { duration: Math.min(700, 180 + grow * 4), easing: `steps(${Math.max(4, Math.round(grow / 9))})` });
    for (const li of ul.children) if (li.dataset.k && old[li.dataset.k] !== li.dataset.v) anim(li, [{ backgroundColor: '#f6c22d' }, { backgroundColor: '#f6c22d', offset: .6 }, { backgroundColor: '#fff' }], { duration: 1300 });
  }
  const flush = () => { clearTimeout(timer); if (pending) { pending = null; drawList(); } };
  function commit(next, wait, msg) {
    flush(); past.push(S); S = next; drawWeek(); drawShelf(); status.textContent = msg;
    $('[data-do=undo]').setAttribute('aria-disabled', false);
    pending = true; Site.calm || !wait ? flush() : timer = setTimeout(flush, wait);
  }

  function setDay(i, d) {
    const plan = S.plan.slice(), was = plan[i]; plan[i] = d;
    const next = { ...S, plan }, a = missing(S), b = missing(next);
    if (!d) return commit(next, 0, `${DAYS[i]} is free again. The list now holds only what the other dinners need.`);
    const home = [], buy = [];
    for (const k in DISH[d].need) { const add = (b[k] || 0) - (a[k] || 0), got = DISH[d].need[k] - add; if (got > 0) home.push([k, got]); if (add > 0) buy.push([k, add]); }
    commit(next, 760, `${DISH[d].n} on ${DAYS[i]}. ${home.length ? `At home: ${and(home.map(x => full(...x)))}. ` : 'Nothing for it is at home. '}${buy.length ? `To buy: ${and(buy.map(x => full(...x)))}.` : 'Nothing to buy.'}`);
    const cell = $$('.larder-plate')[i]; let t = 0;
    for (const [k, v] of home) for (let j = 0; j < Math.min(6, v / FOOD[k].step); j++) fly(FOOD[k].pic, $(`[data-food=${k}] .larder-units`), cell, 90 * t++);
    buy.forEach(([k, v], j) => fly(Site.esc(full(k, v)), cell, $('.larder-till'), 90 + j * 130, 'larder-slip'));
  }
  function setHome(k, by) {
    const f = FOOD[k], v = S.home[k] + by * f.step; if (v < 0 || v > f.max) return;
    const next = { ...S, home: { ...S.home, [k]: v } }, n = needs(next)[k] || 0, m = Math.max(0, n - v);
    commit(next, 260, `${cap(f.n)} at home: ${amt(k, v)}. The week needs ${n ? amt(k, n) : 'none'}, so ${m ? `${amt(k, m)} ${m === 1 ? 'is' : 'are'} on the list` : 'there is nothing to buy'}.`);
  }

  /* the false claim: the claim is compared with the actions that really ran */
  function chatTo(n) {
    chat.dataset.step = n; $$('.larder-steps li').forEach((li, i) => li.classList.toggle('larder-on', i < n));
    paper.classList.toggle('larder-checked', n === 2);
    $('[data-do=milk]').textContent = n === 3 ? 'Play it again' : 'Send this message';
  }
  const stopChat = () => { chatTimers.forEach(clearTimeout); chatTimers = []; };
  function sendMilk() {
    stopChat(); flush();
    if (S.milk) { S = { ...S, milk: false }; drawList(); }
    const real = () => { chatTo(3); commit({ ...S, milk: true }, 700, 'The app caught the false claim. The action ran on the second try, and milk is on the list.'); fly('Milk', $$('.larder-steps li')[2], $('.larder-till'), 60, 'larder-slip'); };
    if (Site.calm) return real();
    chatTo(1); chatTimers = [setTimeout(() => chatTo(2), 1500), setTimeout(real, 3600)];
  }
  function undo() {
    if (!past.length) return;
    flush(); stopChat(); S = past.pop(); chatTo(S.milk ? 3 : 0); drawWeek(); drawShelf(); drawList();
    status.textContent = 'The last change is undone, and the list is recalculated.';
    $('[data-do=undo]').setAttribute('aria-disabled', !past.length);
  }
  function reset() {
    flush(); stopChat(); S = start(); past = []; chatTo(0); drawWeek(); drawShelf(); drawList();
    status.textContent = 'At home: 200 g spinach and 100 g pasta. No dinners planned yet.'; $('[data-do=undo]').setAttribute('aria-disabled', true);
  }

  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    autoTimers.forEach(clearTimeout); autoTimers = []; status.setAttribute('aria-live', 'polite');
    if (b.getAttribute('aria-disabled') === 'true') return;
    const d = b.dataset;
    if (d.dish) { hand = d.dish; drawWeek(); }
    else if (d.day) setDay(+d.day, S.plan[d.day] ? null : hand);
    else if (d.by) setHome(b.closest('.larder-slot').dataset.food, +d.by);
    else ({ undo, reset, milk: sendMilk })[d.do]();
  });

  reset(); ready = true;
  if (Site.calm) { setDay(0, 'dal'); setDay(1, 'omelette'); hand = 'pasta'; drawWeek(); }
  else Site.once($('.larder-dishes'), () => { if (past.length || status.hasAttribute('aria-live')) return; autoTimers = [setTimeout(() => setDay(0, 'dal'), 500), setTimeout(() => { hand = 'omelette'; setDay(1, 'omelette'); }, 2700), setTimeout(() => { hand = 'pasta'; drawWeek(); }, 4200)]; });
}
