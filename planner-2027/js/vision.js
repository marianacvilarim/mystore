'use strict';
P.sections = {};
V.vision = {title:'Manifest', icon:'frames', tabs:[],
  render(tab) { const s = P.sections[tab]; return s.render(); },
  mount(root, tab) { const s = P.sections[tab]; if (s.mount) s.mount(root); }};

const IMG_TYPES = ['photo','art','polaroid'];
P.itemRatio = it => it.type === 'note' ? 1.05 : it.type === 'frame' ? .8 : it.type === 'sticker' ? 1 : it.type === 'phrase' ? 3.2 : it.type === 'polaroid' ? .84 : (it.ratio || .8);

/* collage layout: pictures fill a jittered grid, words and stickers settle around the card */
P.layout = (items, W, H, seed, top = 0) => {
  const r = P.rng(seed), unit = Math.sqrt(W * H), out = {};
  const shuffle = a => a.map(v => [r(), v]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  const pics = shuffle(items.filter(i => IMG_TYPES.includes(i.type))), rest = shuffle(items.filter(i => !IMG_TYPES.includes(i.type)));
  const h = H * (1 - top), n = pics.length || 1;
  const cols = clamp(Math.round(Math.sqrt(n * W / h)), n > 1 ? 2 : 1, 8), rows = Math.ceil(n / cols);
  const place = (it, cx, cy, wpx, rot, z) => {
    const hp = wpx / P.itemRatio(it);
    cy = clamp(cy, top * H + hp / 2 + (top ? unit * .02 : 0), H - (top ? hp / 2 : hp * .25));
    out[it.id] = {x:cx / W, y:cy / H, w:wpx / unit, r:rot, z};
  };
  const inRow = i => Math.floor(i / cols) === rows - 1 ? n - cols * (rows - 1) : cols;
  pics.forEach((it, i) => {
    const cw = W / inRow(i), ch = h / rows;
    const wpx = Math.min(Math.max(cw, ch * P.itemRatio(it)) * 1.06, W * .78, Math.max(W / cols, ch * P.itemRatio(it)) * 1.25);
    place(it, (i % cols + .5) * cw + (r() - .5) * cw * .14, top * H + (Math.floor(i / cols) + .5) * ch + (r() - .5) * ch * .12, wpx, Math.round((r() - .5) * 11), i + 1);
  });
  const spots = shuffle([[.22,.13],[.77,.17],[.2,.83],[.8,.85],[.55,.07],[.45,.93],[.1,.34],[.9,.66],[.88,.4],[.14,.66],[.68,.74],[.3,.27]]);
  rest.forEach((it, i) => {
    const s = spots[i % spots.length], k = {phrase:.36, note:.23, sticker:.12, frame:.3}[it.type] || .25;
    place(it, s[0] * W + (r() - .5) * W * .04, top * H + s[1] * h + (r() - .5) * h * .03, unit * k * (W < H ? 1 : .8), Math.round((r() - .5) * 16), 100 + i);
  });
  return out;
};

function seedItems() {
  const items = [1,2,3,4,5,6,7,8,9].map(n => ({id:'a' + n, type:'art', src:'art:' + n}));
  items.push({id:'w1', type:'phrase', text:'soft and unstoppable'}, {id:'w2', type:'phrase', text:'made by my own hands'},
    {id:'w3', type:'note', text:'my photos go here'}, {id:'w4', type:'sticker', icon:'bow'}, {id:'w5', type:'sticker', icon:'star'});
  const pos = P.layout(items, 900, 700, 4);
  items.forEach(i => Object.assign(i, pos[i.id]));
  items[0].goalId = 'g1'; items[0].why = ''; items[4].goalId = 'g3';
  return items;
}
P.boardItems = () => { const b = P.get('board'); if (!b.items) b.items = seedItems(); return b.items; };

let sel = null, arrange = false, history = [], shuffled = false;
const remember = () => { history.push(JSON.stringify(P.boardItems())); if (history.length > 40) history.shift(); };
const item = id => P.boardItems().find(i => i.id === id);
const maxZ = () => Math.max(0, ...P.boardItems().map(i => i.z || 0));
const changed = () => { P.save('board'); P.refresh(); };

function body(it) {
  if (it.type === 'note' || it.type === 'phrase') return esc(it.text);
  if (it.type === 'sticker') return icon(it.icon || 'heart');
  if (it.type === 'frame') return '';
  const img = `<img alt="" draggable="false" src="${P.photoURL(it.src)}"${it.type === 'polaroid' ? '' : ` style="aspect-ratio:${it.ratio || .8}"`}>`;
  return it.type === 'polaroid' ? img + `<b>${esc(it.text || '')}</b>` : img;
}
const label = it => ({photo:'Photo', art:'Art piece', polaroid:'Polaroid: ' + (it.text || ''), note:'Post-it: ' + it.text, phrase:'Phrase: ' + it.text, sticker:'Sticker', frame:'Frame'})[it.type];

function paint(board) {
  const u = Math.sqrt(board.clientWidth * board.clientHeight);
  for (const el of $$('.bi', board)) {
    const it = item(el.dataset.id); if (!it) continue;
    const w = it.w * u;
    Object.assign(el.style, {left:it.x * 100 + '%', top:it.y * 100 + '%', width:w + 'px', zIndex:it.z, fontSize:clamp(w / (it.type === 'phrase' ? 13 : 11), 7, 30) + 'px', transform:`translate(-50%,-50%) rotate(${it.r || 0}deg)`});
  }
}

P.sections.board = {
  render() {
    const s = P.get('settings'), cd = countdown(), items = P.boardItems(), it = sel && item(sel);
    return `<div class="head"><h1>My vision <em>board</em></h1></div>
    <div class="board">${items.map(i => `<div class="bi ${i.type}${i.id === sel ? ' sel' : ''}" data-id="${i.id}" data-k="bi-${i.id}" tabindex="0" role="button" aria-label="${esc(label(i))}">${body(i)}${i.id === sel ? '<span class="handle" aria-hidden="true">⤡</span>' : ''}</div>`).join('')}
      <div class="ccard"><h2>2027 is <em>${esc(s.word)}</em></h2>${s.wordExample ? '<span class="tag ex">example word</span>' : ''}<div class="dotnum">${cd.n}</div><div>${cd.label}</div></div>
      ${shuffled && !it ? '<div class="redo" role="status">Rearranged <button data-a="undoBoard" data-k="redo">Undo</button></div>' : ''}
      ${it ? `<div class="selbar">${[['smaller','Smaller'],['bigger','Bigger'],['turnL','Turn left'],['turnR','Turn right'],['front','Forward'],['back','Back'],['details','Details'],['delPiece','Delete']].map(([a, t]) => `<button data-a="${a}" data-k="sel-${a}">${t}</button>`).join('')}<button data-a="deselect">Done</button></div>` : ''}
      ${it ? '' : `<div class="tools glass"><button class="btn sm" data-a="addPhotos">Add photos</button><button class="btn soft sm" data-a="addThing">Add a piece</button>
      <button class="btn soft sm" data-a="rearrange">Rearrange for me</button><button class="btn soft sm" data-a="undoBoard"${history.length ? '' : ' hidden'}>Undo</button>
      <button class="btn soft sm" data-a="arrange" data-k="arrange" aria-pressed="${arrange}">Arrange</button><button class="btn soft sm" data-a="full">Full screen</button>${P.wallpaper ? '<button class="btn soft sm" data-a="wallpaper">Wallpaper</button>' : ''}</div>`}</div>
    <button class="btn sm exit" data-a="full">Close</button>
    <p class="small mt" style="color:var(--on-bg)">Tap a picture to see why it is there. Drag to move it. Turn on Arrange to resize, turn and layer.</p>`;
  },
  mount(root) {
    const board = $('.board', root); paint(board);
    if (P.homeEntering) { P.homeEntering = false; shuffled = false; openBoard(board); }
    board.addEventListener('pointerdown', e => {
      const el = e.target.closest('.bi'); if (!el) return reshowExit();
      const it = item(el.dataset.id), rect = board.getBoundingClientRect(), u = Math.sqrt(rect.width * rect.height);
      const resizing = !!e.target.closest('.handle'), start = {px:e.clientX, py:e.clientY, x:it.x, y:it.y, w:it.w, r:it.r || 0};
      const cx = rect.left + it.x * rect.width, cy = rect.top + it.y * rect.height;
      const d0 = Math.hypot(e.clientX - cx, e.clientY - cy), a0 = Math.atan2(e.clientY - cy, e.clientX - cx);
      let moved = false;
      el.setPointerCapture(e.pointerId);
      const move = ev => {
        const dx = ev.clientX - start.px, dy = ev.clientY - start.py;
        if (!moved && Math.hypot(dx, dy) < 6) return;
        if (!moved) { moved = true; remember(); board.classList.remove('anim'); if (!resizing) it.z = maxZ() + 1; }
        if (resizing) {
          it.w = clamp(start.w * Math.hypot(ev.clientX - cx, ev.clientY - cy) / (d0 || 1), 40 / u, 1.2);
          it.r = Math.round(start.r + (Math.atan2(ev.clientY - cy, ev.clientX - cx) - a0) * 180 / Math.PI);
        } else { it.x = clamp(start.x + dx / rect.width, 0, 1); it.y = clamp(start.y + dy / rect.height, 0, 1); }
        paint(board);
      };
      const up = () => {
        el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
        if (moved) return changed();
        if (resizing) return;
        if (document.body.classList.contains('full')) return reshowExit();
        if (!arrange && IMG_TYPES.includes(it.type)) return openPiece(it.id);
        sel = it.id; P.refresh();
      };
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
    board.addEventListener('keydown', e => {
      const el = e.target.closest('.bi'); if (!el) return;
      const it = item(el.dataset.id);
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (IMG_TYPES.includes(it.type) && !arrange) return openPiece(it.id); sel = it.id; return P.refresh(); }
      const m = {ArrowLeft:['x',-.02], ArrowRight:['x',.02], ArrowUp:['y',-.02], ArrowDown:['y',.02], '+':['w',.02], '=':['w',.02], '-':['w',-.02], '[':['r',-5], ']':['r',5]}[e.key];
      if (m) { e.preventDefault(); remember(); it[m[0]] = m[0] === 'r' ? (it.r || 0) + m[1] : clamp(it[m[0]] + m[1], .02, 1); changed(); }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removePiece(it); }
    });
  }
};
V.vision.tabs.push(['board','Board']);
window.addEventListener('resize', () => { const b = $('.board'); if (b) paint(b); });

function reshowExit() { const x = $('.exit'); if (x && document.body.classList.contains('full')) { x.style.animation = 'none'; void x.offsetWidth; x.style.animation = ''; } }
function removePiece(it) { remember(); sel = null; P.remove('board', P.boardItems(), it, 'Removed from the board.'); P.refresh(); }
const tweak = fn => () => { const it = item(sel); if (!it) return; remember(); fn(it); changed(); };
A.smaller = tweak(i => { i.w = Math.max(.05, i.w / 1.12); });
A.bigger = tweak(i => { i.w = Math.min(1.2, i.w * 1.12); });
A.turnL = tweak(i => { i.r = (i.r || 0) - 6; });
A.turnR = tweak(i => { i.r = (i.r || 0) + 6; });
A.front = tweak(i => { i.z = maxZ() + 1; });
A.back = tweak(i => { const min = Math.min(...P.boardItems().map(x => x.z || 0)); P.boardItems().forEach(x => { x.z = (x.z || 0) + (min <= 1 ? 1 : 0); }); i.z = Math.max(0, min - 1); });
A.delPiece = () => { const it = item(sel); if (it) removePiece(it); };
A.details = () => { if (sel) openPiece(sel); };
A.deselect = () => { sel = null; P.refresh(); };
A.arrange = () => { arrange = !arrange; if (!arrange) sel = null; P.refresh(); };
A.undoBoard = () => { P.finishAll(); const s = history.pop(); if (s) { const from = snapshot(); P.get('board').items = JSON.parse(s); sel = null; shuffled = false; changed(); P.glide($('.board'), from); } };
A.full = () => {
  const on = !document.body.classList.contains('full'); sel = null; P.refresh(); document.body.classList.toggle('full', on);
  try { if (on) document.documentElement.requestFullscreen().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {}
  const b = $('.board'); if (b) { paint(b); setTimeout(() => paint(b), 300); }
};
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('full')) A.full(); });

const snapshot = () => Object.fromEntries(P.boardItems().map(i => [i.id, {x:i.x, y:i.y, w:i.w, r:i.r || 0, z:i.z || 0}]));
A.rearrange = () => {
  P.finishAll(); sel = null;
  let board = $('.board'); const from = snapshot(), items = P.boardItems(); remember();
  const pos = P.layout(items, board.clientWidth, board.clientHeight, Math.floor(Math.random() * 1e5));
  items.forEach(i => Object.assign(i, pos[i.id])); P.save('board'); shuffled = true;
  P.refresh(); board = $('.board');
  if (!P.calm()) P.orbit(board, from, snapshot());
};

const freeSpot = () => ({x:.2 + Math.random() * .6, y:Math.random() < .5 ? .15 + Math.random() * .18 : .68 + Math.random() * .18, r:Math.round(Math.random() * 12 - 6), z:maxZ() + 1});
A.addPhotos = () => P.pickFiles(true, async files => {
  P.toast(files.length > 1 ? `Adding ${files.length} photos…` : 'Adding your photo…'); remember();
  for (const f of files) {
    const {src, ratio} = await P.addPhoto(f);
    const art = P.boardItems().find(i => i.type === 'art');
    if (art) Object.assign(art, {type:'photo', src, ratio});
    else P.boardItems().push(Object.assign({id:uid(), type:'photo', src, ratio, w:.3}, freeSpot()));
    P.save('board'); P.refresh();
  }
  P.toast('Your photos are on the board.');
});
A.addThing = () => P.modal(() => `<h2>Add a <em>piece</em></h2>
  <form data-f="piece"><label class="field">Kind<select name="type"><option value="polaroid">Polaroid with caption</option><option value="note">Post-it</option><option value="phrase">Phrase on a label</option><option value="frame">Frame</option></select></label>
  <label class="field">Words (for polaroids, post-its and phrases)<input name="text" maxlength="80" placeholder="slow mornings"></label><button class="btn mt">Add to board</button></form>
  <h3 class="mt">Stickers</h3><div class="row mt">${['bow','heart','drop','moon','star','lipstick','flame','book'].map(n => `<button class="icbtn" data-a="sticker" data-v="${n}" aria-label="Add ${n} sticker">${icon(n)}</button>`).join('')}</div>`, 'Add a piece');
function addPiece(p) { remember(); P.boardItems().push(Object.assign({id:uid()}, freeSpot(), p)); P.save('board'); P.close(); }
A.sticker = el => addPiece({type:'sticker', icon:el.dataset.v, w:.11});
F.piece = (f, v) => addPiece({type:v.type, text:v.text.trim() || 'my next chapter', src:v.type === 'polaroid' ? 'art:' + (1 + Math.floor(Math.random() * 12)) : undefined, w:{polaroid:.26, note:.22, phrase:.38, frame:.3}[v.type]});

function openPiece(id) {
  P.modal(() => {
    const it = item(id); if (!it) return '<p>This piece was removed.</p>';
    if (!IMG_TYPES.includes(it.type)) return `<h2>Edit <em>piece</em></h2>${it.text != null ? `<label class="field">Words<input data-c="piece" data-id="${id}" data-f2="text" value="${esc(it.text)}" maxlength="80"></label>` : '<p>Use the toolbar to resize, turn and layer it.</p>'}<button class="btn soft mt" data-a="removeThis" data-id="${id}">Delete from board</button>`;
    const g = it.goalId && P.goal(it.goalId), next = g && P.nextStep(g);
    return `<img alt="" src="${P.photoURL(it.src)}" style="width:100%;max-height:240px;object-fit:cover;border-radius:18px">
    ${it.type === 'polaroid' ? `<label class="field">Caption<input data-c="piece" data-id="${id}" data-f2="text" value="${esc(it.text)}" maxlength="80"></label>` : ''}
    <label class="field">Why I want this<textarea id="why" data-c="piece" data-id="${id}" data-f2="why" placeholder="Because…">${esc(it.why)}</textarea></label>
    <label class="field">How it will feel<textarea id="feel" data-c="piece" data-id="${id}" data-f2="feel" placeholder="Like…">${esc(it.feel)}</textarea></label>
    <label class="field">Linked goal<select data-c="piece" data-id="${id}" data-f2="goalId"><option value="">No goal yet</option>${P.get('goals').list.map(x => `<option value="${x.id}"${x.id === it.goalId ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select></label>
    ${g ? `<p class="mt"><b>Next step:</b> ${next ? esc(next.text) : g.steps.length ? 'every step is done' : 'no steps yet'}</p>${next ? `<button class="btn sm mt" data-a="toDay" data-g="${g.id}" data-s="${next.id}">→ Today</button>` : ''}` : ''}
    <div class="row mt"><button class="btn soft sm" data-a="replacePhoto" data-id="${id}">Change photo</button><button class="btn soft sm" data-a="removeThis" data-id="${id}">Delete from board</button></div>`;
  }, 'About this picture');
  P.grow(id);
}
C.piece = el => { const it = item(el.dataset.id); it[el.dataset.f2] = el.value; P.save('board'); if (el.tagName === 'SELECT') P.refresh(); };
A.removeThis = el => { const it = item(el.dataset.id); P.close(); removePiece(it); };
A.replacePhoto = el => P.pickFiles(false, async f => { const p = await P.addPhoto(f[0]); const it = item(el.dataset.id); remember(); Object.assign(it, p, {type:it.type === 'art' ? 'photo' : it.type}); changed(); });
A.toDay = el => { P.stepToDay(el.dataset.g, el.dataset.s); P.refresh(); };
