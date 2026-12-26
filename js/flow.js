/* Site-wide layer: patch dissolves between bands, headings that unmask, the river bar. */
{
  const $ = (s, r = document) => r.querySelector(s), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const root = document.documentElement, hero = $('#hero'), foot = $('#contact');
  const shown = e => e && getComputedStyle(e).display !== 'none';
  const bands = [...document.querySelectorAll('main>section'), foot];
  // stable pseudo-random number per patch, so the pattern never flickers
  const rnd = (a, b, c) => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(c + 1, 2147483647 / 7 | 0); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  let vh = innerHeight, most = 0;

  /* 1. Dissolves. The canvas sits in the top padding of a band and holds what is left of the band above. */
  const ROWS = 4, SOFT = .16;
  const rgb = e => getComputedStyle(e).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number);
  const tint = (above, band) => {                                      // two bands of nearly the same colour get a strip in a third one
    const a = rgb(above), b = rgb(band);
    if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 60) return `rgb(${a})`;
    return b[0] + b[1] + b[2] < 300 ? '#2450a8' : '#ef7f4d';
  };
  const edges = bands.map((band, n) => {
    const above = n ? bands[n - 1] : $('.bench', hero);
    if (!shown(band) || !shown(above) || !shown(n ? above : hero)) return null;
    const cv = document.createElement('canvas'); cv.className = 'fl-edge'; cv.setAttribute('aria-hidden', 'true');
    band.append(cv);
    const e = { band, near: true, p: -1, g: null, w: 0, h: 0 };
    e.draw = () => {
      const { g, w, h, p } = e; if (!g || p < 0) return;
      const s = h / ROWS, cols = Math.ceil(w / s);
      g.clearRect(0, 0, w, h);
      g.fillStyle = tint(above, band);
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < cols; c++) {
        const leaves = (ROWS - 1 - r + rnd(c, r, n) * 2.2) / (ROWS + 1.2) * (1 - SOFT);   // the row at the edge goes last
        const k = 1 - clamp((p - leaves) / SOFT); if (k <= 0) continue;
        if (k === 1) g.fillRect(c * s, r * s, s + .6, s + .6);
        else g.fillRect(c * s + s * (1 - k) / 2, r * s + s * (1 - k) / 2, s * k, s * k);
      }
    };
    e.move = () => {
      const y = band.getBoundingClientRect().top, end = Math.max(vh * .22, y + scrollY - most);   // the last band may never reach the top
      const p = Site.calm ? .5 : Math.round(clamp((vh * .96 - y) / Math.max(1, vh * .96 - end)) * 400) / 400;
      if (p !== e.p) { e.p = p; e.draw(); }
    };
    Site.fit(cv, (g, w, h) => { e.g = g; e.w = w; e.h = h; e.draw(); });
    new IntersectionObserver(([i]) => { e.near = i.isIntersecting; if (e.near) e.move(); }, { rootMargin: '120px' }).observe(cv);
    return e;
  }).filter(Boolean);
  const recolour = () => edges.forEach(e => e.draw());
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recolour);
  for (const e of [hero, foot]) new MutationObserver(recolour).observe(e, { attributeFilter: ['data-sky'] });

  // another stylesheet may set a smaller padding: keep the strip clear of the text
  const clear = () => edges.forEach(({ band, h }) => {
    if (band === foot || !h) return;
    band.style.paddingTop = '';
    if (parseFloat(getComputedStyle(band).paddingTop) < h + 20) band.style.paddingTop = h + 28 + 'px';
  });

  /* 2. Headings arrive as solid bars, one per word, that break into patches and leave the letters.
        The bars have the colour of the text, and exist only from just before arrival to the end of the move. */
  function mask(h) {
    const box = h.getBoundingClientRect(), css = getComputedStyle(h), size = parseFloat(css.fontSize), pad = 4, words = [];
    const walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let t; t = walk.nextNode();) for (const m of t.data.matchAll(/\S+/g)) {
      range.setStart(t, m.index); range.setEnd(t, m.index + m[0].length);
      for (const b of range.getClientRects()) words.push([b.left - box.left + pad, (b.top + b.bottom) / 2 - box.top - size * .38 + pad, b.width]);
    }
    const cv = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1), W = box.width + pad * 2, H = box.height + pad * 2 + size * .2;
    cv.className = 'fl-mask'; cv.setAttribute('aria-hidden', 'true');
    cv.width = W * d; cv.height = H * d; cv.style.cssText = `left:${-pad}px;top:${-pad}px;width:${W}px;height:${H}px`;
    const g = cv.getContext('2d'); g.scale(d, d); g.fillStyle = css.color;
    const paint = t => {
      let busy = false; g.clearRect(0, 0, W, H);
      words.forEach(([x, y, w], i) => {
        const rows = 4, s = size * .84 / rows, cols = Math.max(1, Math.round(w / s)), sx = w / cols;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const k = 1 - clamp((t - i * 90 - c / cols * 160 - rnd(c, r, i) * 260) / 240); if (k <= 0) continue;
          busy = true; const q = k * k * (3 - 2 * k);
          g.fillRect(x + sx * (c + .5 - q / 2), y + s * (r + .5 - q / 2), sx * q + (k === 1 ? .5 : 0), s * q + (k === 1 ? .5 : 0));
        }
      });
      return busy;
    };
    paint(0); h.append(cv);
    let t0 = 0, raf = 0;
    const end = () => { cancelAnimationFrame(raf); cv.remove(); };
    const step = () => { if (paint(performance.now() - t0)) raf = requestAnimationFrame(step); else end(); };
    setTimeout(end, 2200);                                             // plain text again after this, even if no frame ever ran
    document.addEventListener('visibilitychange', end, { once: true });
    return () => { if (!t0) { t0 = performance.now(); step(); } };
  }
  if (!Site.calm) for (const h of document.querySelectorAll('main>section h2,#contact h2')) {
    if (h.closest('.stage') || !shown(h)) continue;
    let first = true, go = null;
    const io = new IntersectionObserver(([e]) => {
      const was = first; first = false;
      if (!e.isIntersecting) return;
      if (was || document.hidden) return io.disconnect();              // on screen from the start, or nobody is looking: leave the text alone
      if (!go) { go = mask(h); setTimeout(go, 450); }                  // starts by itself if the visitor stops with it at the edge
      if (e.intersectionRatio > .5) { io.disconnect(); go(); }
    }, { threshold: [0, .3, .6, 1], rootMargin: '0px 0px -40px 0px' });
    io.observe(h);
  }

  /* 3. The river bar: a boat shows how far down the page you are, with a stop for each project. */
  const stops = [['phone', 'Phone assistant'], ['rag', 'Medical answers'], ['larder', 'Larder'], ['imaging', 'Medical images'], ['risk', 'Risk ratings'], ['scores', 'Student scores'], ['about', 'About me'], ['contact', 'Say hello']]
    .map(([id, name]) => ({ el: document.getElementById(id), id, name })).filter(s => shown(s.el));
  const bar = document.createElement('nav'); bar.className = 'fl-river fl-off'; bar.setAttribute('aria-label', 'Projects');
  bar.innerHTML = `<div class="fl-water"></div><div class="fl-wake"></div><ol>${stops.map(s => `<li><a href="#${s.id}">${s.name}</a></li>`).join('')}</ol>
    <svg class="fl-boat" viewBox="0 0 38 22" aria-hidden="true"><path fill="#fff3da" d="M18 0v13H6z"/><path fill="#e2b765" d="M20 3v10h9z"/><path fill="#d63f26" d="M1 14h36l-6 8H7z"/><path fill="#a92a1b" d="M20 14h17l-6 8H20z"/></svg>`;
  if (stops.length === 8) { document.body.append(bar); root.classList.add('fl-on'); }
  const links = [...bar.querySelectorAll('a')], boat = $('.fl-boat', bar), wake = $('.fl-wake', bar);
  let xs = [], wide = 0, current = -1;
  const measure = () => { wide = bar.clientWidth; xs = links.map(a => a.parentNode.offsetLeft + a.closest('ol').offsetLeft); };
  function sail() {
    if (!bar.isConnected || !wide) return;
    bar.classList.toggle('fl-off', hero.getBoundingClientRect().bottom > vh * .55);
    const y = scrollY, at = stops.map(s => Math.min(most, s.el.getBoundingClientRect().top + y - vh * .4));
    let i = -1; while (i + 1 < at.length && y >= at[i + 1] - 1) i++;
    const from = i < 0 ? hero.offsetHeight * .5 : at[i], x0 = i < 0 ? -40 : xs[i];
    const x = i === at.length - 1 ? xs[i] : x0 + (xs[i + 1] - x0) * clamp((y - from) / Math.max(1, at[i + 1] - from));
    boat.style.transform = `translateX(${x.toFixed(1)}px)`; wake.style.transform = `scaleX(${clamp((x + 8) / wide).toFixed(4)})`;
    if (i !== current) { links[current]?.removeAttribute('aria-current'); links[i]?.setAttribute('aria-current', 'true'); current = i; }
  }

  let raf = 0;
  const frame = () => { raf = 0; most = root.scrollHeight - vh; for (const e of edges) if (e.near) e.move(); sail(); };
  const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const resize = () => { vh = innerHeight; measure(); clear(); ask(); };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', resize); addEventListener('load', resize);
  new ResizeObserver(ask).observe(document.body);
  resize();
}
