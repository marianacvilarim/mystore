'use strict';
/* ---- signature moments (section 3B) ---- */
const PICS = ['photo', 'art', 'polaroid'];
const place = (x, y, r = 0, s = 1) => `translate(-50%,-50%) translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`;

/* 1. board opening: photos left to right, card lands, words, polaroid, stickers pop last */
function openBoard(board) {
  if (P.calm()) return;
  const k = P.firstToday('board') ? 1 : .5, run = (el, o, delay, extra) => {
    const t = el.style.transform || getComputedStyle(el).transform;
    P.anim(el, [{opacity:0, transform:`${t} scale(${o})`}, {opacity:1, transform:t}], Object.assign({duration:520 * k, delay:delay * k}, extra));
  };
  const els = $$('.bi', board), kind = el => BOARD_TYPE(el.dataset.id);
  els.filter(e => ['photo', 'art'].includes(kind(e))).sort((a, b) => parseFloat(a.style.left) - parseFloat(b.style.left)).forEach((e, i) => run(e, .94, i * Math.min(50, 600 / els.length)));
  els.filter(e => ['phrase', 'note', 'frame'].includes(kind(e))).forEach((e, i) => run(e, .94, 850 + i * 60));
  els.filter(e => kind(e) === 'polaroid').forEach((e, i) => run(e, .94, 1020 + i * 60));
  els.filter(e => kind(e) === 'sticker').forEach((e, i) => run(e, .3, 1150 + i * 60, {easing:SPRING, duration:320 * k}));
  const card = $('.ccard', board);
  P.anim(card, [{opacity:0, transform:'translate(-50%,-64%) rotate(-10deg) scale(1.08)'}, {opacity:1, transform:'translate(-50%,-50%) rotate(-3deg) scale(1)'}], {duration:600 * k, delay:700 * k, easing:SPRING});
}
const BOARD_TYPE = id => (P.boardItems().find(i => i.id === id) || {}).type;

/* 2. rearrange: shrink, orbit the card, fly into place one by one. Returns a promise. */
P.orbit = (board, from, to) => {
  const W = board.clientWidth, H = board.clientHeight, U = Math.sqrt(W * H), T = 2700, runs = [], ghosts = [];
  const els = $$('.bi', board), pics = els.filter(e => PICS.includes(BOARD_TYPE(e.dataset.id)));
  pics.sort((a, b) => to[a.dataset.id].x - to[b.dataset.id].x);
  const rx = Math.min(W * .39, 430), ry = Math.min(H * .34, 260), small = Math.min(104, W * .2);
  els.forEach(el => {
    const id = el.dataset.id, a = from[id], b = to[id]; if (!a || !b) return;
    const dx = (a.x - b.x) * W, dy = (a.y - b.y) * H, s0 = a.w / b.w, i = pics.indexOf(el);
    if (i < 0) { /* words and stickers step out, then come back */
      runs.push(el.animate([{opacity:1, transform:place(dx, dy, a.r, s0), offset:0}, {opacity:0, transform:place(dx, dy, a.r, s0 * .85), offset:.18}, {opacity:0, transform:place(0, 0, b.r, .85), offset:.87}, {opacity:1, transform:place(0, 0, b.r), offset:1}], {duration:T, easing:'linear'}));
      return;
    }
    const s = small / (b.w * U), a0 = i / pics.length * Math.PI * 2, cx = W / 2 - b.x * W, cy = H / 2 - b.y * H;
    const at = p => { const ang = a0 + p * Math.PI * 1.35, depth = (Math.sin(ang) + 1) / 2;
      return {transform:place(cx + Math.cos(ang) * rx, cy + Math.sin(ang) * ry, Math.cos(ang) * 9, s * (.7 + depth * .65)), zIndex:Math.round(300 + depth * 220)}; };
    const leave = 1.4 + i / Math.max(1, pics.length - 1) * .45;
    const frames = [{transform:place(dx, dy, a.r, s0), zIndex:a.z, offset:0}];
    for (let n = 0; n <= 8; n++) { const sec = .5 + (leave - .5) * n / 8; frames.push(Object.assign(at((sec - .5) / .9), {offset:sec / 2.7})); }
    frames.push({transform:place(0, 0, b.r, 1.04), zIndex:560 + i, offset:(leave + .42) / 2.7}, {transform:place(0, 0, b.r), zIndex:b.z, offset:Math.min(1, (leave + .55) / 2.7)});
    if (frames[frames.length - 1].offset < 1) frames.push({transform:place(0, 0, b.r), zIndex:b.z, offset:1});
    runs.push(el.animate(frames, {duration:T, easing:'linear'}));
    const ghost = el.cloneNode(true); ghost.removeAttribute('data-id'); ghost.removeAttribute('data-k'); ghost.setAttribute('aria-hidden', 'true'); ghost.tabIndex = -1;
    ghost.classList.add('ghosted'); board.append(ghost); ghosts.push(ghost);
    runs.push(ghost.animate(frames.map(f => Object.assign({}, f, {zIndex:290})), {duration:T, delay:90, fill:'backwards', easing:'linear'}));
  });
  return Promise.all(runs.map(r => r.finished.catch(() => {}))).then(() => ghosts.forEach(g => g.remove()));
};
/* quick 600ms return for undo */
P.glide = (board, from) => {
  if (P.calm()) return;
  const W = board.clientWidth, H = board.clientHeight;
  $$('.bi', board).forEach(el => {
    const a = from[el.dataset.id], it = P.boardItems().find(i => i.id === el.dataset.id); if (!a || !it) return;
    el.animate([{transform:place((a.x - it.x) * W, (a.y - it.y) * H, a.r, a.w / it.w)}, {transform:place(0, 0, it.r || 0)}], {duration:600, easing:EASE});
  });
};

/* 3. the photo itself travels between the board and its detail window */
function travel(src, a, b, done) {
  const img = document.createElement('img'); img.src = src; img.alt = ''; img.className = 'traveler'; document.body.append(img);
  const css = r => ({left:r.left + 'px', top:r.top + 'px', width:r.width + 'px', height:r.height + 'px'});
  Object.assign(img.style, css(b));
  const run = img.animate([{transform:`translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`}, {transform:'none'}], {duration:420, easing:EASE});
  run.onfinish = run.oncancel = () => { img.remove(); if (done) done(); };
}
P.grow = id => {
  const from = $(`.board [data-id="${id}"] img`), to = $('#modal .sheet img');
  if (!from || !to || P.calm()) return;
  $('#modal .sheet').getAnimations().forEach(a => a.finish());
  to.dataset.piece = id;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  to.style.opacity = 0;
  travel(to.src, a, b, () => { to.style.opacity = ''; });
};
const close0 = P.close;
P.close = () => {
  const img = $('#modal .sheet img[data-piece]'), home = img && $(`.board [data-id="${img.dataset.piece}"] img`);
  const a = home && !P.calm() && img.getBoundingClientRect(), src = img && img.src;
  const veil = $('#modal .veil'), ghost = veil && !P.calm() && veil.cloneNode(true);
  close0();
  if (ghost) {
    $$('*', ghost).forEach(n => { n.removeAttribute('id'); n.removeAttribute('data-k'); n.className && n.classList && n.classList.remove('breath'); });
    ghost.style.pointerEvents = 'none'; ghost.setAttribute('aria-hidden', 'true'); document.body.append(ghost);
    ghost.animate([{opacity:1}, {opacity:0}], {duration:160, easing:EASE}).onfinish = () => ghost.remove();
  }
  if (!a) return;
  const to = $(`.board [data-id="${img.dataset.piece}"] img`); if (!to) return;
  const b = to.getBoundingClientRect(); to.style.opacity = 0;
  travel(src, a, b, () => { to.style.opacity = ''; });
};

/* flying pill for every "→ Today" */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a=toDay], [data-a=place], [data-a=projectToday]'); if (!b) return;
  const row = b.closest('li'), label = row && $('.txt', row);
  P.fly(b, (label ? label.textContent.trim() : 'Added to today').slice(0, 40));
}, true);
