/* Evidence demo: a real BM25 search over 12 short sheets, a simple sufficiency measure, and a claim check. */
{
  const root = document.getElementById('demo-rag');
  /* title, two sentences, and for each sentence a word swap that makes it false (used by "Plant a false claim") */
  const SHEETS = [
    ['Insulin', ['Insulin is a hormone made in the pancreas.', 'Insulin lowers blood glucose by helping muscle and fat cells take it in.'], [['pancreas', 'lungs'], ['lowers', 'raises']]],
    ['Glucagon', ['Glucagon is a hormone made in the pancreas.', 'Glucagon raises blood glucose by telling the liver to release its stores.'], [['pancreas', 'lungs'], ['raises', 'lowers']]],
    ['Scurvy', ['Scurvy is caused by a lack of vitamin C.', 'The body needs vitamin C to build strong collagen, so in scurvy the gums bleed and wounds heal slowly.'], [['lack', 'surplus'], ['slowly', 'quickly']]],
    ['Vitamin D', ['Vitamin D helps the gut absorb calcium.', 'A severe lack of vitamin D leaves children’s bones soft, which is called rickets.'], [['calcium', 'oxygen'], ['soft', 'hard']]],
    ['Haemo\u00adglobin', ['Haemoglobin is the protein in red blood cells that carries oxygen.', 'Each haemoglobin molecule holds four iron atoms, where the oxygen binds.'], [['oxygen', 'glucose'], ['iron', 'calcium']]],
    ['Low iron', ['The body needs iron to make haemoglobin.', 'When iron runs low, the blood carries less oxygen and a person feels tired.'], [['iron', 'calcium'], ['less', 'more']]],
    ['Vaccines', ['A vaccine shows the immune system a harmless piece or version of a germ.', 'The vaccine gives protection by priming memory cells, which respond faster to the real germ.'], [['harmless', 'dangerous'], ['faster', 'slower']]],
    ['Memory cells', ['Memory cells stay in the body after an infection or a vaccine.', 'Memory cells recognise the same germ and respond faster the second time.'], [['after', 'before'], ['faster', 'slower']]],
    ['Anti\u00adbodies', ['Antibodies are proteins made by B cells.', 'Antibodies bind to a germ and mark it for other immune cells.'], [['proteins', 'sugars'], ['bind', 'feed']]],
    ['Anti\u00adbiotics', ['Antibiotics kill bacteria or stop them growing.', 'Antibiotics do not work against viruses, because viruses lack the cell parts that antibiotics attack.'], [['kill', 'feed'], ['do not work', 'work well']]],
    ['Heart', ['The heart pumps blood through two loops.', 'The right side of the heart sends blood to the lungs, and the left side sends it to the rest of the body.'], [['two', 'five'], ['lungs', 'brain']]],
    ['Kidneys', ['The kidneys filter the blood and remove waste as urine.', 'The kidneys also help balance water, salt and blood pressure.'], [['urine', 'sweat'], ['water', 'oxygen']]]
  ].map(([title, sents, swaps], id) => ({ id, title, name: title.replace(/\u00ad/g, ''), sents, swaps }));
  const ASK = ['How do insulin and glucagon control blood glucose?', 'How long does protection from a vaccine last?', 'Why does a lack of vitamin C cause bleeding gums?', 'Why does low iron make a person tired?', 'Why do antibiotics not work against viruses?'];

  /* ---- search ---- */
  const STOP = new Set('a an and are as at be been by can could did do does for from had has have how i if in into is it its me my not of on or our s so t than that the their them then there these they this to us was we were what when where which who whom whose why will with would you your about against because get happen happens tell'.split(' '));
  const words = s => s.toLowerCase().replace(/[’']s\b/g, '').replace(/\b(a?)h?emoglobin/g, 'haemoglobin').match(/[\p{L}\d]+/gu) || [];
  const stem = w => {
    if (w.length < 4) return w;
    w = w.replace(/ness$/, '').replace(/ies$/, 'y').replace(/(s|x|z|ch|sh)es$/, '$1').replace(/([^siu])s$/, '$1');
    if (w.length > 7) w = w.replace(/ation$/, '').replace(/([ct])ion$/, '$1');
    if (/[aeiouy].*ing$/.test(w) && w.length > 5) w = w.slice(0, -3);
    else if (/[aeiouy].*[^e]ed$/.test(w) && w.length > 4) w = w.slice(0, -2);
    return w.length > 4 ? w.replace(/e$/, '') : w;
  };
  const terms = s => words(s).filter(w => !STOP.has(w)).map(stem);
  const docs = SHEETS.map(d => terms(d.sents.join(' '))), N = docs.length, avg = docs.reduce((a, d) => a + d.length, 0) / N;
  const idf = t => { const n = docs.filter(d => d.includes(t)).length; return Math.log(1 + (N - n + .5) / (n + .5)); };
  const bm25 = (q, d) => q.reduce((sum, t) => { const f = d.filter(x => x === t).length; return sum + idf(t) * f * 2.2 / (f + 1.2 * (.25 + .75 * d.length / avg)); }, 0);

  function search(question) {
    const keys = [];                                        // [{stem, word}] in question order
    for (const w of words(question)) if (!STOP.has(w) && !keys.some(k => k.stem === stem(w)) && keys.length < 7) keys.push({ stem: stem(w), word: w === 'c' || w === 'd' ? w.toUpperCase() : w });
    const q = keys.map(k => k.stem);
    const hits = docs.map((d, id) => ({ id, score: bm25(q, d) })).filter(h => h.score > 0).sort((a, b) => b.score - a.score);
    const top = hits.slice(0, 3), seen = new Set(top.flatMap(h => docs[h.id]));
    keys.forEach(k => { k.found = seen.has(k.stem); });
    const share = keys.length ? keys.filter(k => k.found).length / keys.length : 0;
    /* answer: take the sentence that adds the most uncovered key words, repeat */
    const pool = top.flatMap((h, r) => SHEETS[h.id].sents.map((text, s) => ({ id: h.id, r, s, text, has: q.filter(t => terms(text).includes(t)) })));
    const left = new Set(keys.filter(k => k.found).map(k => k.stem)), claims = [];
    while (left.size && claims.length < 3) {
      const gain = c => c.has.reduce((a, t) => a + (left.has(t) ? idf(t) : 0), 0) + c.has.length * .01 - c.r * .001;
      const best = pool.filter(c => c.has.some(t => left.has(t))).sort((a, b) => gain(b) - gain(a))[0];
      best.has.forEach(t => left.delete(t)); claims.push(best);
    }
    claims.sort((a, b) => a.r - b.r || a.s - b.s);
    return { question, keys, q, hits, top, share, claims };
  }
  /* claim check: every word of the claim has to be on the sheet it cites */
  const unsupported = (text, id) => { const have = new Set(words(SHEETS[id].sents.join(' '))); return words(text).filter(w => !have.has(w)); };

  /* ---- markup ---- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const quote = a => a.map(w => `“${w}”`).join(a.length === 2 ? ' or ' : ', ');
  root.innerHTML = `
  <div class="rag-ask">
    <p class="rag-q"></p>
    <div class="tools rag-picks">${ASK.map(q => `<button type="button" aria-pressed="false">${q}</button>`).join('')}</div>
    <form class="rag-form"><label for="rag-in">Or ask your own</label><input id="rag-in" maxlength="90" autocomplete="off" placeholder="What do kidneys do?"><button>Search</button></form>
  </div>
  <div class="rag-scene">
    <div class="rag-ray" aria-hidden="true"></div><div class="rag-floor" aria-hidden="true"></div>
    <div class="rag-case"><h3>The collection: 12 sheets</h3><ul>${SHEETS.map(d => `<li><div class="rag-mini"><b>${d.title}</b><i aria-hidden="true"></i><span></span></div></li>`).join('')}</ul></div>
    <div class="rag-table"><h3>Best matches</h3><p class="rag-count">Sheets that share words with the question come out.</p><ol>${['best', 'second', 'third'].map(n => `<li><span class="rag-slot">Place for the ${n} match</span></li>`).join('')}</ol></div>
    <div class="rag-right">
      <svg class="rag-scale" viewBox="0 0 360 262" aria-hidden="true">
        <g class="rag-beam"><rect x="62" y="166" width="236" height="12" fill="#fbe7b4"/><rect x="62" y="173" width="236" height="5" fill="#e2b765"/></g>
        <path d="M146 172h68l24 90H122z" fill="#d63f26"/><path d="M190 172h24l24 90h-34z" fill="#a92a1b"/><rect x="172" y="162" width="16" height="20" fill="#21142e"/>
        <text class="rag-pct" x="180" y="226" text-anchor="middle">0%</text><text class="rag-small" x="180" y="247" text-anchor="middle">found</text>
        <g class="rag-panL"><rect x="-5" y="-22" width="10" height="24" fill="#e2b765"/><rect x="-66" y="-30" width="132" height="9" fill="#fff3da"/><rect x="0" y="-30" width="66" height="9" fill="#e2b765"/><g class="rag-bricks"></g></g>
        <g class="rag-panR"><rect x="-5" y="-22" width="10" height="24" fill="#e2b765"/><rect x="-66" y="-30" width="132" height="9" fill="#fff3da"/><rect x="0" y="-30" width="66" height="9" fill="#e2b765"/><g class="rag-weight"></g></g>
      </svg>
      <div class="rag-desk">
        <label class="rag-bar" for="rag-need"><span>Evidence required: <b>70%</b> of the question’s key words</span><input id="rag-need" type="range" min="10" max="100" step="5" value="70"></label>
        <div class="rag-page"><p class="rag-result" role="status">The scale decides whether there is an answer.</p><div class="rag-body"></div></div>
      </div>
    </div>
    <svg class="rag-lines" aria-hidden="true"></svg><div class="rag-fly" aria-hidden="true"></div>
    <small class="rag-note">Example made for this page: keyword search over 12 short passages, no language model. General knowledge, no medical advice.</small>
  </div>`;
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const scene = $('.rag-scene'), cells = $$('.rag-case li'), slots = $$('.rag-table li'), picks = $$('.rag-picks button'), need = $('#rag-need'), body = $('.rag-body'), result = $('.rag-result'), lines = $('.rag-lines');
  const NS = 'http://www.w3.org/2000/svg', OUT = 'cubic-bezier(.2,.8,.2,1)';
  let run = 0, now = null, weighed = false, verdict = '', planted = false, links = [], pageId = 0, angle = 0, tiltId = 0;
  const wait = ms => Site.calm ? null : new Promise(r => setTimeout(r, ms));
  const move = (e, frames, o) => Site.calm || !e.animate ? null : e.animate(frames, { duration: 450, easing: OUT, fill: 'backwards', ...o });

  /* ---- the scale ---- */
  function setAngle(a) {
    angle = a; const r = a * Math.PI / 180, dx = 110 * Math.cos(r), dy = 110 * Math.sin(r);
    $('.rag-beam').setAttribute('transform', `rotate(${a} 180 172)`);
    $('.rag-panL').setAttribute('transform', `translate(${180 - dx} ${168 - dy})`);
    $('.rag-panR').setAttribute('transform', `translate(${180 + dx} ${168 + dy})`);
  }
  function tilt(to) {
    cancelAnimationFrame(tiltId); if (Site.calm) return setAngle(to);
    const from = angle, t0 = performance.now();
    const step = t => { const p = Math.min(1, Math.max(0, (t - t0) / 800)); setAngle(to + (from - to) * Math.exp(-5 * p) * Math.cos(9 * p) * (1 - p)); if (p < 1) tiltId = requestAnimationFrame(step); };
    tiltId = requestAnimationFrame(step);
  }
  const bar = () => need.value / 100;
  function weight() {
    const h = 48 + bar() * 46; root.querySelector('.rag-bar b').textContent = need.value + '%';
    $('.rag-weight').innerHTML = `<path d="M-40 ${-30 - h}h80l10 ${h}h-100z" fill="#f6c22d"/><path d="M22 ${-30 - h}h18l10 ${h}h-24z" fill="#d99a16"/><rect x="-14" y="${-42 - h}" width="28" height="12" fill="#21142e"/><text x="-6" y="${-32 - h / 2}" text-anchor="middle" class="rag-kg">${need.value}%</text><text x="-6" y="${-14 - h / 2}" text-anchor="middle" class="rag-kgs">needed</text>`;
  }
  function bricks() {
    const g = $('.rag-bricks'); g.innerHTML = ''; let x = -62, y = -54;
    [...now.keys].sort((a, b) => b.found - a.found).forEach((k, i) => {
      const w = Math.min(124, Math.max(26, k.word.length * 9 + 13)); if (x + w > 64) { x = -62; y -= 26; }
      const b = document.createElementNS(NS, 'g'); b.setAttribute('class', k.found ? 'rag-brick' : 'rag-brick rag-gone');
      b.innerHTML = `<rect x="${x}" y="${y}" width="${w}" height="24"/><text x="${x + w / 2}" y="${y + 17.5}" text-anchor="middle">${Site.esc(k.word)}</text>`;
      g.append(b); x += w + 2; move(b, [{ transform: 'translateY(-90px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: i * 110, duration: 380, easing: 'cubic-bezier(.5,0,.9,.6)' });
    });
  }

  /* ---- question and sheets ---- */
  function showQuestion() {
    const p = $('.rag-q'); p.textContent = '';
    now.question.split(/([\p{L}\d]+)/u).forEach(part => {
      const k = now.keys.find(k => /[\p{L}\d]/u.test(part) && !STOP.has(part.toLowerCase()) && k.stem === stem((words(part)[0] || '')));
      p.append(k ? Object.assign(el('span', 'rag-key', part), { key: k }) : part);
    });
  }
  function markKeys() { $$('.rag-key').forEach(s => { s.classList.add(s.key.found ? 'rag-yes' : 'rag-no'); if (!s.key.found) s.title = 'Not on the best sheets'; }); }
  function sheet(h, r) {
    const d = SHEETS[h.id], s = el('article', 'rag-sheet'), head = el('div', 'rag-head'), p = el('p');
    head.append(el('b', '', d.name), el('span', '', `score ${h.score.toFixed(1)}`));
    d.sents.forEach((text, i) => {
      const sp = el('span', 'rag-sent'); sp.dataset.k = h.id + '-' + i;
      text.split(/([\p{L}\d]+)/u).forEach(w => { const t = words(w)[0]; sp.append(t && !STOP.has(t) && now.q.includes(stem(t)) ? el('mark', '', w) : w); });
      p.append(sp, ' ');
    });
    const m = el('i', 'rag-meter'); m.style.width = Math.max(4, h.score / now.top[0].score * 100) + '%';
    s.append(head, p, m); s.dataset.id = h.id; s.dataset.r = r; return s;
  }
  const box = e => { const a = e.getBoundingClientRect(), b = scene.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; };
  const toCell = (from, id) => { const c = box(cells[id]); return `translate(${c.x - from.x + c.w * .1}px,${c.y - from.y + 8}px) scale(${c.w * .8 / from.w})`; };
  function clear() {
    links = []; drawLines(); body.textContent = ''; verdict = ''; weighed = false; $('.rag-fly').textContent = '';
    $$('.rag-table .rag-sheet').forEach(s => {
      const id = +s.dataset.id, b = box(s);
      if (Site.calm || !s.animate) return s.remove();
      s.getAnimations().forEach(a => a.cancel());
      Object.assign(s.style, { position: 'absolute', left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' }); $('.rag-fly').append(s);
      s.animate([{ transform: 'none', opacity: 1 }, { transform: toCell(b, id), opacity: .3 }], { duration: 320, easing: 'ease-in', fill: 'forwards' }).onfinish = () => s.remove();
    });
    cells.forEach(c => { c.className = ''; c.querySelector('span').textContent = ''; });
    $('.rag-bricks').innerHTML = ''; $('.rag-pct').textContent = '0%';
  }

  /* ---- verdict and answer ---- */
  function judge() {
    if (!weighed) return;
    const pct = Math.round(now.share * 100), ok = now.keys.length > 0 && now.share > 0 && now.share + 1e-9 >= bar(), diff = (now.share - bar()) * 26;
    $('.rag-pct').textContent = pct + '%';
    tilt(ok ? -Math.max(5, Math.min(11, diff)) : Math.max(5, Math.min(11, -diff)));   // the heavier side goes down
    result.textContent = !now.keys.length ? 'There is no key word to search for. Try a question about the body.'
      : ok ? `Enough evidence: ${pct}% found, ${need.value}% needed.` : `Not enough evidence: ${pct}% found, ${need.value}% needed.`;
    const v = ok ? 'yes' : 'no'; if (v !== verdict) { verdict = v; planted = false; writePage(run); }
  }
  async function writePage(id) {
    const v = verdict, pid = ++pageId, mine = () => id === run && pid === pageId; body.textContent = ''; links = []; drawLines();
    $('.rag-page').dataset.v = v; $$('.rag-sent').forEach(s => s.classList.remove('rag-used'));
    const miss = now.keys.filter(k => !k.found).map(k => k.word);
    if (v === 'no') {
      const st = el('p', 'rag-stamp', 'No answer');
      body.append(st, el('p', '', !now.keys.length ? 'Nothing was looked up.' : !now.top.length ? 'No sheet shares a key word with this question, so the system says it doesn’t know.' : miss.length ? `These sheets are related to the question, but they never mention ${quote(miss)}. The system says it doesn’t know.` : 'The bar is higher than the evidence.'));
      move(st, [{ transform: 'scale(1.7) rotate(-9deg)', opacity: 0 }, { transform: 'rotate(-3deg)', opacity: 1 }], { duration: 260, easing: 'ease-in' });
      return;
    }
    const ol = el('ol', 'rag-claims'); body.append(ol);
    const rows = now.claims.map(c => { const li = el('li'), t = el('p', 'rag-claim', c.text), k = el('p', 'rag-check', 'Checking against the sheet'); li.append(t, k); if (!Site.calm) li.style.opacity = 0; ol.append(li); return { c, li, t, k }; });
    const btn = el('button', 'rag-plant', 'Plant a false claim'); btn.type = 'button'; btn.setAttribute('aria-pressed', 'false');
    if (miss.length) body.append(el('p', 'rag-miss', `It cleared the bar, but the sheets never mention ${quote(miss)}.`));
    body.append(btn);
    btn.onclick = () => { planted = !planted; btn.setAttribute('aria-pressed', planted); btn.textContent = planted ? 'Take the false claim out' : 'Plant a false claim'; const r = rows[0]; r.li.style.opacity = 1; check(r, true); };
    const check = (r, again) => {
      const c = r.c, name = SHEETS[c.id].name, text = planted && r === rows[0] ? c.text.replace(...SHEETS[c.id].swaps[c.s]) : c.text, bad = unsupported(text, c.id);
      r.t.textContent = text; r.li.dataset.ok = bad.length ? 'no' : 'yes';
      r.k.textContent = bad.length ? `Rejected: ${quote([...new Set(bad)])} is not on the sheet “${name}”.` : `Checked: every word is on the sheet “${name}”.`;
      const l = links.find(l => l.r === r); if (l) l.bad = !!bad.length; drawLines();
      if (again) move(r.li, [{ transform: 'translateX(-8px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 240 });
    };
    for (const r of rows) {
      await wait(120); if (!mine()) return;
      const src = $(`.rag-table [data-k="${r.c.id}-${r.c.s}"]`); if (src) src.classList.add('rag-used');
      links.push({ r, src, bad: false }); drawLines(links.length - 1);
      await wait(380); if (!mine()) return;
      r.li.style.opacity = 1; move(r.li, [{ transform: 'translateX(-22px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300 });
      await wait(260); if (!mine()) return;
      check(r);
    }
  }
  /* square-cornered lines from the sentence on the sheet to the claim that uses it */
  function drawLines(fresh = -1) {
    const narrow = getComputedStyle(scene).gridTemplateColumns.split(' ').length < 2;
    lines.innerHTML = '';
    links.forEach((l, i) => {
      if (!l.src || !l.src.isConnected || !l.r.li.isConnected) return;
      const s = box(l.src.closest('.rag-sheet')), a = l.src.getClientRects()[0], y0 = a.top - scene.getBoundingClientRect().top + a.height / 2, t = box(l.r.li), y1 = t.y + 13;
      const x0 = narrow ? s.x : s.x + s.w, x1 = t.x, lane = narrow ? 10 + i * 9 : s.x + s.w + (box($('.rag-desk')).x - s.x - s.w) * (.5 + (1 - i) * .2);
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', `M${x0} ${y0}H${lane}V${y1}H${x1 - 3}`); p.setAttribute('class', l.bad ? 'rag-line rag-bad' : 'rag-line');
      const q = document.createElementNS(NS, 'path'); q.setAttribute('d', l.bad ? `M${lane - 9} ${(y0 + y1) / 2 - 9}l18 18m0 -18l-18 18` : `M${x0 - 5} ${y0 - 5}h10v10h-10zM${x1 - 8} ${y1 - 5}h10v10h-10z`); q.setAttribute('class', l.bad ? 'rag-cross' : 'rag-end');
      lines.append(p, q);
      if (i === fresh) { const n = p.getTotalLength(); move(p, [{ strokeDasharray: `${n} ${n}`, strokeDashoffset: n }, { strokeDasharray: `${n} ${n}`, strokeDashoffset: 0 }], { duration: 420, easing: 'ease-in-out' }); }
    });
  }

  /* ---- one full pass ---- */
  async function go(question) {
    const id = ++run, live = () => id === run; now = search(question); clear(); showQuestion();
    picks.forEach(b => b.setAttribute('aria-pressed', b.textContent === question));
    result.textContent = 'Searching the sheets.'; $('.rag-page').dataset.v = ''; tilt(7);
    slots.forEach((s, i) => { s.firstChild.textContent = now.top[i] ? '' : 'No more matches'; });
    $('.rag-count').textContent = now.hits.length ? `${now.hits.length} of 12 sheets share${now.hits.length === 1 ? 's' : ''} a key word with the question.${now.hits.length > 3 ? ' The best three come out.' : ''}` : 'No sheet shares a key word with the question.';
    await wait(260); if (!live()) return;
    for (const h of now.hits) { cells[h.id].classList.add('rag-hit'); cells[h.id].querySelector('span').textContent = h.score.toFixed(1); await wait(55); if (!live()) return; }
    await wait(260); if (!live()) return;
    const flights = [];
    for (const [r, h] of now.top.entries()) {
      const s = sheet(h, r); slots[r].append(s); cells[h.id].classList.add('rag-out');
      const a = move(s, [{ transform: toCell(box(s), h.id) }, { transform: 'none' }], { duration: 620 });
      if (a) flights.push(a.finished.catch(() => {}));
      await wait(170); if (!live()) return;
    }
    await Promise.all(flights); if (!live()) return;         // lines are measured from sheets that have landed
    $$('.rag-table .rag-sheet').forEach(s => s.classList.add('rag-lit')); markKeys();
    await wait(260); if (!live()) return;
    bricks(); await wait(now.keys.length * 110 + 260); if (!live()) return;
    weighed = true; judge();
  }

  picks.forEach(b => b.addEventListener('click', () => go(b.textContent)));
  $('.rag-form').addEventListener('submit', e => { e.preventDefault(); const v = $('#rag-in').value.trim(); if (v) go(v); else $('#rag-in').focus(); });
  need.addEventListener('input', () => { weight(); judge(); });
  new ResizeObserver(() => drawLines()).observe(scene);
  now = search(ASK[0]); showQuestion(); picks[0].setAttribute('aria-pressed', 'true'); weight(); setAngle(7);
  Site.calm ? go(ASK[0]) : Site.once(scene, () => { if (!run) go(ASK[0]); });
}
