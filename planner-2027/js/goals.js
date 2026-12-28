'use strict';
/* ---------- goals ---------- */
let openArea = null, byMonth = false;
const goals = () => P.get('goals').list;

function goalCard(g) {
  const pct = Math.round(P.progress(g) * 100);
  return `<article class="card"><div class="row nowrap">${g.photo ? `<img class="thumb" alt="" src="${P.photoURL(g.photo)}">` : ''}<div class="grow"><h3>${esc(g.title)}</h3>
    <p class="small muted">${area(g.area).name}${g.deadline ? ', by ' + fmt(g.deadline, {month:'short', day:'numeric', year:'numeric'}) : ''} ${g.example ? '<span class="tag ex">example</span>' : ''}</p></div>
    <div class="ring" style="--p:${pct}" role="img" aria-label="${pct}% complete">${pct}%</div></div>
    ${g.why ? `<p class="mt">${esc(g.why)}</p>` : ''}
    <ul class="list mt">${g.steps.map(s => `<li class="item${s.done ? ' done' : ''}">${P.check(s.done, 'step', `data-g="${g.id}" data-s="${s.id}" data-k="s-${s.id}"`, 'Done: ' + s.text)}<span class="txt">${esc(s.text)}</span>
      ${s.done ? '' : `<button class="btn soft sm" data-a="toDay" data-g="${g.id}" data-s="${s.id}" aria-label="Send to Today: ${esc(s.text)}">→ Today</button>`}<button class="icbtn" data-a="delStep" data-g="${g.id}" data-s="${s.id}" aria-label="Delete step">✕</button></li>`).join('')}</ul>
    <form class="add" data-f="step"><input type="hidden" name="g" value="${g.id}"><input name="text" id="st-${g.id}" placeholder="Add a step" aria-label="New step" required maxlength="200"><button class="btn sm">Add</button></form>
    <div class="row mt"><button class="btn soft sm" data-a="editGoal" data-id="${g.id}">Edit goal</button><button class="btn soft sm" data-a="delGoal" data-id="${g.id}">Delete</button></div></article>`;
}

P.sections.goals = {
  render() {
    const list = goals();
    let main;
    if (byMonth) {
      const groups = {};
      [...list].sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999')).forEach(g => { const k = g.deadline ? fmt(g.deadline, {month:'long', year:'numeric'}) : 'No deadline yet'; (groups[k] || (groups[k] = [])).push(g); });
      main = Object.entries(groups).map(([k, gs]) => `<h2 class="mt" style="color:var(--on-bg)">${k}</h2><div class="grid g2 mt">${gs.map(goalCard).join('')}</div>`).join('') || `<div class="card">${P.empty('star', 'Your first dream goes here', 'Add a goal and give it one small step.')}</div>`;
    } else {
      const here = list.filter(g => g.area === openArea);
      main = `<div class="folders">${AREAS.map(a => { const n = list.filter(g => g.area === a.id); const pct = n.length ? Math.round(n.reduce((t, g) => t + P.progress(g), 0) / n.length * 100) : 0;
        return `<button class="folder" style="--c:${a.color}" data-a="folder" data-v="${a.id}" data-k="f-${a.id}" aria-expanded="${openArea === a.id}"><span class="back"></span>${n.length ? '<span class="paper"></span>' : ''}${n.length > 1 ? '<span class="paper"></span>' : ''}<span class="front"><b>${a.name}</b><span class="small">${n.length ? n.length + (n.length > 1 ? ' goals, ' : ' goal, ') + pct + '%' : 'empty'}</span></span></button>`; }).join('')}</div>
      ${openArea ? `<div class="opened" id="opened"><div class="row between mt" style="color:var(--on-bg)"><h2>${area(openArea).name} <em>folder</em></h2><button class="btn soft sm" data-a="newGoal" data-v="${openArea}">New goal here</button></div>
        <div class="grid g2 mt">${here.map(goalCard).join('')}</div>${here.length ? '' : `<div class="card mt">${P.empty(area(openArea).icon, 'Nothing filed yet', 'What would you love to put in this folder?')}</div>`}</div>` : ''}`;
    }
    return `<div class="head"><h1>My <em>goals</em></h1><div class="row"><button class="btn soft sm" data-a="goalView" data-k="gv">${byMonth ? 'View by life area' : 'View by month'}</button><button class="btn sm" data-a="newGoal">New goal</button></div></div>${main}`;
  }
};
V.vision.tabs.push(['goals','Goals']);

A.folder = el => { openArea = openArea === el.dataset.v ? null : el.dataset.v; P.refresh(); const o = $('#opened'); if (o) o.scrollIntoView({behavior:'smooth', block:'nearest'}); };
A.goalView = () => { byMonth = !byMonth; P.refresh(); };
A.step = el => { const s = P.goal(el.dataset.g).steps.find(x => x.id === el.dataset.s); P.setStep(el.dataset.g, s.id, !s.done); P.refresh(); };
A.delStep = el => { const g = P.goal(el.dataset.g); P.remove('goals', g.steps, g.steps.find(x => x.id === el.dataset.s), 'Step deleted.'); P.refresh(); };
F.step = (f, v) => { const g = P.goal(v.g); g.steps.push({id:uid(), text:v.text.trim(), done:false}); delete g.example; P.save('goals'); P.refresh(); };
A.delGoal = el => { P.remove('goals', goals(), P.goal(el.dataset.id), 'Goal deleted.'); P.close(); };

function goalForm(id, areaId) {
  P.modal(() => { const g = id ? P.goal(id) : {area:areaId || 'me', deadline:'2027-12-31'};
    return `<h2>${id ? 'Edit' : 'New'} <em>goal</em></h2><form data-f="goal"><input type="hidden" name="id" value="${id || ''}">
    <label class="field">What I want<input name="title" id="goal-title" required maxlength="120" value="${esc(g.title)}"></label>
    <label class="field">Life area<select name="area">${areaOptions(g.area)}</select></label>
    <label class="field">Why it matters<textarea name="why">${esc(g.why)}</textarea></label>
    <label class="field">Deadline<input type="date" name="deadline" value="${esc(g.deadline)}"></label>
    <button class="btn mt">Save goal</button></form>
    ${id ? `<div class="row mt">${g.photo ? `<img class="thumb" alt="" src="${P.photoURL(g.photo)}">` : ''}<button class="btn soft sm" data-a="goalPhoto" data-id="${id}">${g.photo ? 'Change photo' : 'Add a photo'}</button></div>` : '<p class="small muted mt">You can add a photo after saving.</p>'}`; }, 'Goal');
}
A.newGoal = el => goalForm(null, el.dataset.v || openArea);
A.editGoal = el => goalForm(el.dataset.id);
F.goal = (f, v) => {
  let g = v.id && P.goal(v.id);
  if (!g) { g = {id:uid(), steps:[]}; goals().push(g); }
  Object.assign(g, {title:v.title.trim(), area:v.area, why:v.why.trim(), deadline:v.deadline}); delete g.example;
  openArea = g.area; P.save('goals'); P.close();
};
A.goalPhoto = el => P.pickFiles(false, async f => { const p = await P.addPhoto(f[0]); P.goal(el.dataset.id).photo = p.src; P.save('goals'); P.drawModal(); P.refresh(); });
P.goalModal = id => P.modal(() => { const g = P.goal(id); return g ? goalCard(g) : '<p>This goal was deleted.</p>'; }, 'Goal');

/* ---------- bingo ---------- */
const LINES = [];
for (let i = 0; i < 5; i++) { LINES.push([0,1,2,3,4].map(j => i * 5 + j)); LINES.push([0,1,2,3,4].map(j => j * 5 + i)); }
LINES.push([0,6,12,18,24], [4,8,12,16,20]);
P.bingoLines = cells => LINES.filter(l => l.every(i => cells[i].done)).length;

let editing = false, flipped = -1, square = null, squareKey = '';
async function squarePhoto() {
  const id = P.get('bingo').photo || 'art:2';
  if (squareKey === id) return;
  squareKey = id;
  const img = await P.loadImage(id), c = document.createElement('canvas'); c.width = c.height = 1000;
  P.cover(c.getContext('2d'), img, 0, 0, 1000, 1000);
  square = c.toDataURL('image/jpeg', .85); P.refresh();
}
const piece = i => square ? `background-image:url(${square});background-position:${(i % 5) * 25}% ${Math.floor(i / 5) * 25}%` : 'background:#A3154A';

function bingoSide(b) {
  const got = b.cells.filter((c, i) => c.done && i !== 12).length;
  const near = LINES.map(l => l.filter(i => !b.cells[i].done)).filter(m => m.length === 1).map(m => m[0]);
  return `<aside class="bingoside"><div class="gloss"><span class="dotnum" data-count="bingo" data-to="${got}">${got}</span><p>of 24 squares, the center is already yours</p></div>
    <div class="card"><p class="dotnum" data-count="lines" data-to="${P.bingoLines(b.cells)}">${P.bingoLines(b.cells)}</p><p>completed lines</p>
    <ul class="list">${[...new Set(near)].slice(0, 3).map(i => `<li class="item"><span class="txt"><b>One away:</b> ${esc(b.cells[i].text)} finishes a line</span></li>`).join('')}</ul></div></aside>`;
}
P.sections.bingo = {
  render() {
    const b = P.get('bingo'), done = b.cells.filter(c => c.done).length, lines = P.bingoLines(b.cells);
    return `<div class="head"><div><h1>2027 <em>bingo</em></h1><p>${done} of 25 squares, ${lines} completed ${lines === 1 ? 'line' : 'lines'}. Each square you earn reveals a piece of your photo.</p></div>
      <div class="row"><button class="btn soft sm" data-a="bingoPhoto">Choose photo</button><button class="btn soft sm" data-a="bingoEdit" data-k="be" aria-pressed="${editing}">${editing ? 'Done editing' : 'Edit squares'}</button><button class="btn sm" data-a="bingoSave">Save image</button></div></div>
      ${editing ? `<div class="card"><ul class="list">${b.cells.map((c, i) => `<li class="item"><input data-c="cell" data-i="${i}" id="cell-${i}" value="${esc(c.text)}" maxlength="50" aria-label="Square ${i + 1}"></li>`).join('')}</ul></div>`
      : `<div class="bingowrap"><div class="bingo">${b.cells.map((c, i) => `<button class="sq${c.done ? ' on' : ''}${i === flipped ? ' flip' : ''}" style="${c.done ? piece(i) : ''}" data-a="cell" data-i="${i}" data-k="sq${i}" aria-pressed="${c.done}"><span>${esc(c.text)}</span></button>`).join('')}</div>${bingoSide(b)}</div>`}`;
  },
  mount() { squarePhoto(); flipped = -1; }
};
V.vision.tabs.push(['bingo','Bingo']);
A.cell = el => {
  const b = P.get('bingo'), i = +el.dataset.i, c = b.cells[i];
  if (i === 12) return P.toast('The center is already yours. You began.');
  const before = P.bingoLines(b.cells);
  c.done = !c.done; c.doneAt = c.done ? today() : null; P.save('bingo');
  if (c.done) flipped = i;
  else P.toast('Square reopened.', () => { c.done = true; P.save('bingo'); });
  P.refresh();
  if (c.done) { const q = $(`[data-k=sq${i}]`); if (q) { const r = q.getBoundingClientRect(); P.confetti(r.left + r.width / 2, r.top + r.height / 2, 10); } }
  if (P.bingoLines(b.cells) > before) { P.shimmer(); P.toast(b.cells.every(x => x.done) ? 'Full card. What a year.' : 'Bingo! A full line.', null, 'gold'); }
};
A.bingoEdit = () => { editing = !editing; P.refresh(); };
C.cell = el => { P.get('bingo').cells[+el.dataset.i].text = el.value; P.save('bingo'); };
A.bingoPhoto = () => P.pickFiles(false, async f => { const p = await P.addPhoto(f[0]); P.get('bingo').photo = p.src; P.save('bingo'); P.refresh(); });
A.bingoSave = async () => {
  await P.fonts(); await squarePhoto();
  const b = P.get('bingo'), c = document.createElement('canvas'); c.width = 1600; c.height = 1840;
  const x = c.getContext('2d'); x.fillStyle = '#FBF5F0'; x.fillRect(0, 0, 1600, 1840);
  x.fillStyle = '#4A1230'; x.textAlign = 'center'; x.font = '400 130px "Instrument Serif"'; x.fillText('My 2027 bingo', 800, 170);
  const img = new Image(); img.src = square || P.artURL(2); await img.decode();
  b.cells.forEach((cell, i) => {
    const px = 50 + (i % 5) * 302, py = 260 + Math.floor(i / 5) * 302;
    x.save(); x.beginPath(); x.roundRect(px, py, 292, 292, 26); x.clip();
    if (cell.done) { x.drawImage(img, (i % 5) * 200, Math.floor(i / 5) * 200, 200, 200, px, py, 292, 292); x.fillStyle = 'rgba(47,10,31,.45)'; x.fillRect(px, py, 292, 292); }
    else { x.fillStyle = '#F9D9E3'; x.fillRect(px, py, 292, 292); }
    x.restore();
    x.fillStyle = cell.done ? '#fff' : '#4A1230'; x.font = '600 32px Figtree'; x.textBaseline = 'middle';
    const lines = P.wrap(x, cell.text, 250); lines.forEach((l, j) => x.fillText(l, px + 146, py + 146 + (j - (lines.length - 1) / 2) * 40, 270));
  });
  c.toBlob(bl => P.save_file('my-2027-bingo.png', bl), 'image/png');
};
