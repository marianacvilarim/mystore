'use strict';
/* ---- motion engine: WAAPI, interruptible, calm mode aware ---- */
const EASE = 'cubic-bezier(.23,1,.32,1)', SPRING = 'cubic-bezier(.34,1.22,.64,1)';
P.calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!P.get('settings').reduce;
P.anim = (el, frames, o = {}) => {
  if (!el || !el.animate) return null;
  if (P.calm()) return el.animate([{opacity:0}, {opacity:getComputedStyle(el).opacity}], {duration:150, fill:'backwards'});
  return el.animate(frames, Object.assign({duration:400, easing:EASE, fill:'backwards'}, o));
};
/* an element on its way out: untouchable, unnamed, gone when the motion ends */
P.leave = (el, frames, o = {}) => {
  if (!el || !el.isConnected) return;
  if (P.byKey || P.calm() || !el.animate) return el.remove();
  el.inert = true; el.style.pointerEvents = 'none';
  [el, ...el.querySelectorAll('[id],[data-k]')].forEach(x => { x.removeAttribute('id'); x.removeAttribute('data-k'); });
  const a = el.animate(frames, Object.assign({duration:180, easing:EASE, fill:'forwards'}, o));
  a.onfinish = a.oncancel = () => el.remove();
};
/* lists enter one after another, 40ms apart, never more than 600ms in all */
P.stagger = (els, frames, o = {}, step = 40) => {
  const gap = Math.min(step, 600 / Math.max(1, els.length));
  els.forEach((el, i) => P.anim(el, frames || [{opacity:0, transform:'translateY(16px)'}, {opacity:1, transform:'none'}], Object.assign({}, o, {delay:(o.delay || 0) + i * gap})));
};
/* keyboard navigation does not animate */
document.addEventListener('keydown', () => { P.byKey = true; }, true);
document.addEventListener('pointerdown', () => { P.byKey = false; }, true);
/* any tap jumps every running animation to its end state */
P.finishAll = () => (document.getAnimations ? document.getAnimations() : []).forEach(a => { try { const t = a.effect && a.effect.target; if (t && !(t.closest && t.closest('#cinema')) && a.effect.getComputedTiming().endTime !== Infinity) a.finish(); } catch (e) {} });
document.addEventListener('pointerdown', P.finishAll, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') P.finishAll(); }, true);
/* signature moments play in full once a day, then shorter */
P.firstToday = name => { try { const k = 'p27seen:' + name, t = today(); if (localStorage.getItem(k) === t) return false; localStorage.setItem(k, t); } catch (e) {} return true; };

/* numbers, rings and bars count up the first time, then move only the difference */
const memory = {};
P.countUp = root => {
  $$('[data-count]', root).forEach(el => {
    const k = el.dataset.count, to = +el.dataset.to, from = memory[k] === undefined ? 0 : memory[k];
    memory[k] = to;
    const put = v => { el.textContent = Math.round(v) + (el.dataset.suffix || ''); if (el.classList.contains('ring')) el.style.setProperty('--p', v); };
    if (from === to || P.calm()) return put(to);
    const t0 = performance.now(), dur = from ? 450 : 900;
    const tick = t => { const x = Math.min(1, (t - t0) / dur); put(from + (to - from) * (1 - (1 - x) ** 3)); if (x < 1 && el.isConnected) requestAnimationFrame(tick); else put(to); };
    put(from); requestAnimationFrame(tick);
  });
  $$('[data-bar]', root).forEach(el => {
    const k = el.dataset.bar, to = clamp(+el.dataset.to, 0, 100), from = memory[k] === undefined ? 0 : memory[k];
    memory[k] = to; el.style.width = '100%'; el.style.transform = `scaleX(${to / 100})`;
    if (from !== to) P.anim(el, [{transform:`scaleX(${from / 100})`}, {transform:`scaleX(${to / 100})`}], {duration:from ? 450 : 900});
  });
};

/* a small pill flies from the step to the Today icon */
P.fly = (fromEl, text) => {
  const target = $('.nav [data-to=today]');
  if (!fromEl || !target || P.calm()) return;
  const a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
  const pill = document.createElement('div'); pill.className = 'flypill'; pill.textContent = text; document.body.append(pill);
  const x0 = a.left, y0 = a.top, x1 = b.left + b.width / 2 - 40, y1 = b.top + 8;
  const run = pill.animate([{transform:`translate(${x0}px,${y0}px)`, opacity:1}, {transform:`translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 80}px) scale(.9)`, opacity:1, offset:.45}, {transform:`translate(${x1}px,${y1}px) scale(.3)`, opacity:.2}], {duration:620, easing:EASE});
  const done = () => { pill.remove(); const t = $('.nav [data-to=today] .ic'); if (t) P.anim(t, [{transform:'scale(1)'}, {transform:'scale(1.45)', offset:.4}, {transform:'scale(1)'}], {duration:380, easing:SPRING}); };
  run.onfinish = done; run.oncancel = () => pill.remove();
};

/* a few paper pieces */
P.confetti = (x, y, n = 12) => {
  if (P.calm()) return;
  const cols = ['#E6AEC2','#9C3D62','#F7E4EA','#C9BEE9','#D6C19C'];
  for (let i = 0; i < n; i++) {
    const b = document.createElement('i'); b.className = 'bit'; b.style.background = cols[i % cols.length]; document.body.append(b);
    const a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 70;
    const run = b.animate([{transform:`translate(${x}px,${y}px) rotate(0)`, opacity:1}, {transform:`translate(${x + Math.cos(a) * r}px,${y + Math.sin(a) * r - 20}px) rotate(${Math.random() * 300}deg)`, opacity:1, offset:.55}, {transform:`translate(${x + Math.cos(a) * r * 1.2}px,${y + Math.sin(a) * r + 60}px) rotate(${Math.random() * 500}deg)`, opacity:0}], {duration:900 + Math.random() * 300, easing:EASE});
    run.onfinish = run.oncancel = () => b.remove();
  }
};

/* what happens when a screen is entered (not on every re-render) */
P.enter = root => {
  if (P.byKey) return;
  P.anim(root, [{opacity:0, filter:'blur(3px)'}, {opacity:1, filter:'blur(0px)'}], {duration:300, fill:'none'});
  P.stagger($$('.head, .tools, .tabs, .hero, .card, .folder, .dcell, .tile, .envelope, .sq', root).slice(0, 40), null, {duration:280});
};
