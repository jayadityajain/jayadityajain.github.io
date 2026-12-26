/* Shared helpers for every demo. */
window.Site = {
  calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  esc: s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`),
  /* run fn(dt, now) every frame, only while el is on screen; returns a stop function */
  loop(el, fn) {
    let id = 0, last = 0, on = false;
    const tick = t => { id = on ? requestAnimationFrame(tick) : 0; fn(Math.min(50, t - (last || t)), t); last = t; };
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !id) { last = 0; id = requestAnimationFrame(tick); } }, { rootMargin: '80px' });
    io.observe(el);
    return () => { on = false; io.disconnect(); };
  },
  /* call fn once, the first time el is well on screen */
  once(el, fn) { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { threshold: .25 }); io.observe(el); },
  /* size a canvas to its box at device resolution; draw(ctx, w, h) runs now and on every resize */
  fit(cv, draw) {
    const run = () => { const d = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; cv.width = Math.round(w * d); cv.height = Math.round(h * d); const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); draw(g, w, h); };
    new ResizeObserver(run).observe(cv); return run;
  }
};
{ /* the footer shows the city at the other time of day */
  const cv = document.getElementById('town2'), hero = document.getElementById('hero'), foot = document.getElementById('contact');
  const run = Site.fit(cv, (g, w, h) => { const sky = hero.dataset.sky === 'day' ? 'night' : 'day'; foot.dataset.sky = sky; drawRegensburg(g, w, h, SKIES[sky]); });
  new MutationObserver(run).observe(hero, { attributeFilter: ['data-sky'] });
}
