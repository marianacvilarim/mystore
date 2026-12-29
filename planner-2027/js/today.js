'use strict';
const MOODS = ['Low','Meh','Okay','Good','Glowing'], ENERGY = ['Empty','Slow','Steady','Bright','Buzzing'];

P.affirmation = d => { const all = Object.values(P.get('manifest').aff).flat(); return all.length ? all[dayOfYear(d) % all.length] : 'I am here, and that is a start.'; };
P.dailyPhoto = d => {
  const items = (P.get('board').items || []).filter(i => i.src);
  if (!items.length) return {src:'art:' + (dayOfYear(d) % 12 + 1)};
  return items[dayOfYear(d) % items.length];
};

function taskRow(t, d) {
  const g = t.goalId && P.goal(t.goalId), pic = t.p && g && (P.get('board').items || []).find(i => i.goalId === g.id && i.src);
  return `<li class="item${t.done ? ' done' : ''}${P.justDone === t.id ? ' just' : ''}">${P.check(t.done, 'task', `data-id="${t.id}" data-d="${d}" data-k="t-${t.id}"`, 'Done: ' + t.text)}
    ${pic ? `<img class="mini" alt="" src="${P.photoURL(pic.src)}">` : ''}<span class="txt">${t.time ? `<b>${esc(t.time)}</b> ` : ''}<span class="strike">${esc(t.text)}</span>${g ? ` <span class="tag">${esc(g.title)}</span>` : ''}</span>
    ${t.p && !t.done ? `<button class="icbtn" data-a="focus" data-id="${t.id}" data-k="fo-${t.id}" aria-label="Focus for 25 minutes: ${esc(t.text)}"><svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 13V9M9 2h6"/></svg></button>` : ''}
    <button class="icbtn" data-a="star" data-id="${t.id}" data-d="${d}" aria-pressed="${!!t.p}" aria-label="${t.p ? 'Remove from top 3' : 'Make it a top 3 priority'}" style="color:${t.p ? '#9C3D62' : '#C9AEBB'}">${t.p ? '★' : '☆'}</button>
    <button class="icbtn" data-a="delTask" data-id="${t.id}" data-d="${d}" aria-label="Delete task">✕</button></li>`;
}

const weekDays = d => Array.from({length:7}, (_, i) => addDays(monday(d), i));
function weekCard(d, s) {
  const all = [...s.morning, ...s.evening];
  const rows = [['Water', r => (r.water || 0) / s.waterGoal, r => (r.water || 0) + ' glasses'], ['Sleep', r => (r.sleep || 0) / 8, r => (r.sleep || 0) + ' hours'],
    ['Reading', r => (r.pages || 0) / s.readGoal, r => (r.pages || 0) + ' pages'], ['Rituals', r => all.filter(x => (r.rituals || {})[x.id]).length / (all.length || 1), r => all.filter(x => (r.rituals || {})[x.id]).length + ' of ' + all.length]];
  return `<div class="card"><h2>This <em>week</em></h2><table class="wk"><thead><tr><td></td>${weekDays(d).map(x => `<th scope="col"${x === d ? ' aria-current="date"' : ''}>${fmt(x, {weekday:'narrow'})}</th>`).join('')}</tr></thead><tbody>${rows.map(([name, v, say]) => `<tr><th scope="row">${name}</th>${weekDays(d).map(x => { const r = P.day(x), f = clamp(v(r), 0, 1); return `<td><i class="${f >= 1 ? 'full' : ''}" style="--f:${f}" role="img" aria-label="${fmt(x, {weekday:'long'})}: ${say(r)}"></i></td>`; }).join('')}</tr>`).join('')}</tbody></table><p class="small muted">Each dot fills as you log. Goals are yours to set.</p></div>`;
}
function reachCard(d) {
  const on = (P.day(d).tasks || []).map(t => t.stepId);
  const next = P.get('goals').list.map(g => [g, P.nextStep(g)]).filter(([, s]) => s && !on.includes(s.id)).slice(0, 3);
  if (!next.length) return '';
  return `<div class="card reach"><h2>Become <em>her</em></h2><p class="small muted">The next step of each goal. Pick one for today.</p><ul class="list">${next.map(([g, s]) => `<li class="item"><span class="txt">${esc(s.text)}<br><span class="small muted">${esc(g.title)}</span></span><button class="btn soft sm" data-a="toDay" data-g="${g.id}" data-s="${s.id}" data-k="rc-${s.id}">Do today</button></li>`).join('')}</ul></div>`;
}
function weekStrip(d) {
  return `<div class="strip" role="group" aria-label="This week">${weekDays(d).map(x => { const n = P.eventsOn(x).length + (P.day(x).tasks || []).filter(t => !t.done).length; return `<button data-a="go" data-to="plan-week" data-k="wd-${x}"${x === d ? ' aria-current="date"' : ''} aria-label="${fmt(x)}, ${n} open"><span>${fmt(x, {weekday:'short'})}</span><b>${parseD(x).getDate()}</b><i>${n ? n : ''}</i></button>`; }).join('')}</div>`;
}
function waterCard(rec, s) {
  const n = rec.water || 0;
  return `<div class="card center water-card"><h2>Water</h2><button class="glassbtn" data-a="water" data-n="1" data-k="water" aria-label="Add a glass of water, ${n} logged">${glass(n, s.waterGoal)}</button>
    <p><span class="dotnum">${n}</span> of ${s.waterGoal} glasses, ${(n * .25).toFixed(2).replace(/0$/, '')} L</p>
    <div class="row center-row"><button class="btn soft sm" data-a="water" data-n="1">+ glass</button><button class="btn soft sm" data-a="water" data-n="2">+ bottle 0.5 L</button><button class="btn soft sm" data-a="water" data-n="-1">Undo</button></div>
    <label class="goal">Daily goal <input type="number" min="1" max="20" inputmode="numeric" data-c="waterGoal" data-k="wgoal" value="${s.waterGoal}"></label></div>`;
}
function sleepCard(rec) {
  return `<div class="card"><h2>Sleep</h2>${arc(rec.sleep || 0)}<div class="times"><label>Bedtime<input type="time" data-c="sleepTime" data-v="bed" data-k="bed" value="${rec.bed || ''}"></label><label>Woke up<input type="time" data-c="sleepTime" data-v="wake" data-k="wake" value="${rec.wake || ''}"></label></div></div>`;
}
function readCard(rec, s) {
  const n = rec.pages || 0;
  return `<div class="card center"><h2>Reading</h2><div class="stepper"><button class="btn soft" data-a="pages" data-n="-1" data-k="pgm" aria-label="One page less">−</button><p><span class="dotnum">${n}</span> pages today</p><button class="btn soft" data-a="pages" data-n="5" data-k="pgp" aria-label="Five pages more">+5</button></div>
    <div class="bar"><i data-bar="pages" data-to="${Math.round(clamp(n / s.readGoal, 0, 1) * 100)}"></i></div><label class="goal">Daily goal <input type="number" min="1" max="500" inputmode="numeric" data-c="readGoal" data-k="rgoal" value="${s.readGoal}"></label></div>`;
}

function glass(n, goal) {
  const h = Math.min(1, n / goal) * 112;
  return `<svg viewBox="0 0 110 150" aria-hidden="true"><defs><clipPath id="cup"><path d="M14 12h82l-9 122a10 10 0 0 1-10 9H33a10 10 0 0 1-10-9Z"/></clipPath></defs>
  <g clip-path="url(#cup)"><rect x="0" y="0" width="110" height="150" fill="#F7E4EA" opacity=".55"/><g class="water" style="transform:translateY(${143 - h - (n ? 8 : -6)}px)"><path class="wave back" d="M-110 8q27-9 55 0t55 0 55 0 55 0 55 0 55 0v160H-110Z" fill="#E6AEC2" opacity=".6"/><path class="wave" d="M-110 10q27 9 55 0t55 0 55 0 55 0 55 0 55 0v160H-110Z" fill="url(#gl)" opacity=".85"/>${n ? [[30,58,3],[62,84,2.2],[78,44,2.6]].map(([x,y,r],i) => `<circle class="bubble" cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".8" style="animation-delay:${i * -.9}s"/>`).join('') : ''}</g></g>
  <path d="M14 12h82l-9 122a10 10 0 0 1-10 9H33a10 10 0 0 1-10-9Z" fill="none" stroke="#9C3D62" stroke-width="2.5"/><path d="M25 26l6 96" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></svg>`;
}

const sleepWord = h => !h ? 'drag to log sleep' : h >= 7 ? 'great' : h >= 6 ? 'good' : h >= 5 ? 'fair' : 'a short night';
function arc(hours) {
  const f = clamp(hours / 12, 0, 1), a = Math.PI * (1 - f), x = 120 + 100 * Math.cos(a), y = 120 - 100 * Math.sin(a);
  return `<svg class="arc" viewBox="0 0 240 140" role="slider" tabindex="0" data-k="sleep" aria-label="Hours of sleep" aria-valuemin="0" aria-valuemax="12" aria-valuenow="${hours}">
  <path d="M20 120A100 100 0 0 1 220 120" fill="none" stroke="#F7E4EA" stroke-width="16" stroke-linecap="round"/>
  ${[['#C9BEE9',5,6],['#E6AEC2',6,7],['#9C3D62',7,9]].map(([c,a,b]) => { const q = v => { const g = Math.PI * (1 - v / 12); return `${(120 + 84 * Math.cos(g)).toFixed(1)} ${(120 - 84 * Math.sin(g)).toFixed(1)}`; }; return `<path d="M${q(a)}A84 84 0 0 1 ${q(b)}" fill="none" stroke="${c}" stroke-width="4"/>`; }).join('')}
  ${Array.from({length:25}, (_, i) => { const g = Math.PI * (1 - i / 24); return `<line class="tick${i / 2 <= hours && hours ? ' lit' : ''}" x1="${(120 + 112 * Math.cos(g)).toFixed(1)}" y1="${(120 - 112 * Math.sin(g)).toFixed(1)}" x2="${(120 + 117 * Math.cos(g)).toFixed(1)}" y2="${(120 - 117 * Math.sin(g)).toFixed(1)}"/>`; }).join('')}
  <path class="fill" d="M20 120A100 100 0 0 1 ${x} ${y}" fill="none" stroke="url(#gl)" stroke-width="16" stroke-linecap="round" ${hours ? '' : 'opacity="0"'}/>
  <circle class="knob" cx="${x}" cy="${y}" r="15" fill="#fff" stroke="#9C3D62" stroke-width="4"/>
  <text x="120" y="112" text-anchor="middle" style="font:500 42px var(--dot);fill:#53263F">${hours}h</text><text x="120" y="134" text-anchor="middle" style="font:600 12px var(--sans);fill:#7A4A63">${sleepWord(hours)}</text></svg>`;
}

function ritual(title, key, list, rec, d) {
  const done = rec.rituals || {};
  return `<div class="ritual"><div class="row between"><h2>${title}</h2><button class="btn soft sm" data-a="editRitual" data-key="${key}">Edit</button></div>
  <ul class="list">${list.map(r => `<li class="item${done[r.id] ? ' done' : ''}">${P.check(done[r.id], 'ritual', `data-id="${r.id}" data-k="r-${r.id}"`, r.text)}<span class="txt">${esc(r.text)}</span></li>`).join('')}</ul>
  ${list.length ? '' : P.empty('bow', 'A blank ritual', 'Tap Edit to write the first gentle step.')}</div>`;
}

const wideDay = matchMedia('(min-width:900px)');
wideDay.addEventListener('change', () => { if (P.route().view === 'today') P.refresh(); });
let lastWater = '', tab = 0, lastTab = 0, arrived = 0;
const seen = [];
V.today = {
  title:'Today', icon:'sun',
  render() {
    const d = today(), s = P.get('settings'), rec = P.day(d), tasks = rec.tasks || [], h = now().getHours();
    const top = tasks.filter(t => t.p).slice(0, 3), rest = tasks.filter(t => !top.includes(t)), ev = P.eventsOn(d);
    const photo = P.dailyPhoto(d), pg = photo.goalId && P.goal(photo.goalId), inbox = P.get('plan').inbox, cd = countdown();
        const left = tasks.filter(x => !x.done).length;
    const panes = [
      () => `<div class="card"><h2>What matters <em>today</em></h2><ul class="list">${top.map(t => taskRow(t, d)).join('')}</ul>
        ${top.length < 3 ? `<form class="add" data-f="prio"><input name="text" id="prio-in" placeholder="Priority ${top.length + 1}" aria-label="New priority" required maxlength="200"><select name="goalId" aria-label="Goal it belongs to"><option value="">No goal</option>${P.get('goals').list.map(g => `<option value="${g.id}">${esc(g.title)}</option>`).join('')}</select><button class="btn sm">Add</button></form>` : ''}</div>
      ${reachCard(d)}
      ${h >= 17 ? `<section class="closing"><div><h2>Close the <em>day?</em></h2><p class="small">${left ? left + ' left to place, then pick tomorrow\'s three.' : 'Pick something lovely for tomorrow.'}</p></div><button class="btn soft" data-a="closeDay">Close the day</button></section>` : ''}
      <figure class="vphoto"><img alt="Today's picture from your vision board" src="${P.photoURL(photo.src)}">${pg ? `<button class="btn soft sm" data-a="openGoal" data-id="${pg.id}">${esc(pg.title)}</button>` : ''}</figure>`,
      () => `${weekStrip(d)}<div class="card"><h2>Schedule and <em>to-do</em></h2>
        ${ev.length ? `<ul class="list">${ev.map(e => `<li class="item"><span class="swatch" style="background:${area(e.area).color};margin:0 16px"></span><span class="txt"><b>${e.time || 'All day'}</b> ${esc(e.title)}</span></li>`).join('')}</ul>` : ''}
        <ul class="list">${rest.map(t => taskRow(t, d)).join('')}</ul>
        ${!rest.length && !ev.length ? P.empty('star', 'An open day', 'Add one thing you want to move forward.') : ''}
        <form class="add" data-f="todo"><input name="text" id="todo-in" placeholder="Add a to-do" aria-label="New to-do" required maxlength="200"><input type="time" name="time" aria-label="Time, optional" style="flex:0 0 112px;width:112px"><button class="btn sm">Add</button></form></div>
      <div class="card"><h2>Get it out of <em>my head</em></h2>
        <form class="add" data-f="dump"><input name="text" id="dump-in" placeholder="Jot it down, sort it later" aria-label="Quick thought" required maxlength="300"><button class="btn sm">Keep</button></form>
        <ul class="list">${inbox.map(n => `<li class="item" style="flex-wrap:wrap"><span class="txt" style="flex:1 1 180px">${esc(n.text)}${n.note ? ' <span class="tag">note</span>' : ''}</span>
          <button class="btn soft sm" data-a="toTask" data-id="${n.id}">Task</button><button class="btn soft sm" data-a="toGoal" data-id="${n.id}">Goal</button>${n.note ? '' : `<button class="btn soft sm" data-a="toNote" data-id="${n.id}">Note</button>`}<button class="icbtn" data-a="delNote" data-id="${n.id}" aria-label="Delete">✕</button></li>`).join('')}</ul></div>`,
      () => `${waterCard(rec, s)}${sleepCard(rec)}
      <div class="card"><h2>How are <em>you?</em></h2><div class="chips" role="group" aria-label="Mood">${MOODS.map((m, i) => `<button data-a="mood" data-v="${i + 1}" data-k="mood${i}" aria-pressed="${rec.mood === i + 1}">${m}</button>`).join('')}</div></div>
      <div class="card">${ritual('Morning <em>ritual</em>', 'morning', s.morning, rec, d)}${ritual('Evening <em>ritual</em>', 'evening', s.evening, rec, d)}</div>
      ${readCard(rec, s)}${weekCard(d, s)}`
    ];
    return `<div class="tday${wideDay.matches ? ' panel-day' : ''}"><header><h1>${fmt(d, {weekday:'long', month:'long', day:'numeric'})}</h1><p>${cd.n} ${cd.label}</p>
      <p class="aff">${esc(P.affirmation(d))}</p></header>
      ${wideDay.matches ? `<div class="pane bento">${panes.map(f => f()).join('')}</div></div>` : `<div class="seg" role="group" aria-label="Parts of today"><b style="transform:translateX(${tab * 100}%)"></b>${['Focus','Day','Care'].map((n, i) => `<button data-a="todayTab" data-v="${i}" data-k="seg${i}" aria-pressed="${tab === i}">${n}</button>`).join('')}</div>
      <div class="pane">${panes[tab]()}</div></div>`}`;
  },
  mount(root) {
    if (lastTab !== tab && !P.byKey && !P.calm()) {
      P.anim($('.seg b', root), [{transform:`translateX(${lastTab * 100}%)`}, {transform:`translateX(${tab * 100}%)`}], {duration:250});
      P.anim($('.pane', root), [{opacity:0, transform:'translateY(8px)'}, {opacity:1, transform:'none'}], {duration:240});
    }
    lastTab = tab;
    const water = $('.water', root), level = water && water.style.transform;
    if (water && lastWater && lastWater !== level) P.anim(water, [{transform:lastWater}, {transform:level}], {duration:600});
    lastWater = level;
    $$('.water-card .dotnum, .stepper .dotnum', root).forEach((n, i) => {
      if (seen[i] !== undefined && seen[i] !== n.textContent && !P.byKey) P.anim(n, [{transform:'translateY(6px)', opacity:.3}, {transform:'none', opacity:1}], {duration:200});
      seen[i] = n.textContent;
    });
    if (lastTab === tab && arrived !== tab) P.stagger($$('.strip button', root), [{opacity:0, transform:'translateY(10px)'}, {opacity:1, transform:'none'}], {duration:240}, 35);
    arrived = tab;
    const svg = $('.arc', root); if (!svg) return;
    const d = today();
    const draw = h => { const a = Math.PI * (1 - h / 12), x = 120 + 100 * Math.cos(a), y = 120 - 100 * Math.sin(a);
      $('.knob', svg).setAttribute('cx', x); $('.knob', svg).setAttribute('cy', y);
      const f = $('.fill', svg); f.setAttribute('d', `M20 120A100 100 0 0 1 ${x} ${y}`); f.setAttribute('opacity', h ? 1 : 0);
      const [num, word] = $$('text', svg); num.textContent = h + 'h'; word.textContent = sleepWord(h); $$('.tick', svg).forEach((l, i) => l.classList.toggle('lit', !!h && i / 2 <= h)); svg.setAttribute('aria-valuenow', h); };
    const commit = h => P.editDay(d, r => { r.sleep = h; });
    let val = P.day(d).sleep || 0, drag = false;
    const read = e => { const b = svg.getBoundingClientRect(), k = 240 / b.width, x = (e.clientX - b.left) * k - 120, y = 120 - (e.clientY - b.top) * k;
      let a = Math.atan2(Math.max(0, y), x); val = Math.round((1 - a / Math.PI) * 24) / 2; draw(val); };
    svg.addEventListener('pointerdown', e => { drag = true; svg.setPointerCapture(e.pointerId); read(e); });
    svg.addEventListener('pointermove', e => { if (drag) read(e); });
    svg.addEventListener('pointerup', () => { if (drag) { drag = false; commit(val); } });
    svg.addEventListener('keydown', e => { const s = {ArrowRight:.5, ArrowUp:.5, ArrowLeft:-.5, ArrowDown:-.5}[e.key]; if (!s) return; e.preventDefault(); val = clamp(val + s, 0, 12); draw(val); commit(val); });
  }
};

const re = () => P.refresh();
const findTask = el => (P.day(el.dataset.d).tasks || []).find(t => t.id === el.dataset.id);
A.task = el => { P.toggleTask(el.dataset.d, el.dataset.id); re(); P.justDone = null; };
A.star = el => { const t = findTask(el), d = el.dataset.d; if (!t.p && P.day(d).tasks.filter(x => x.p).length >= 3) return P.toast('Three is the magic number. Unstar one first.'); P.editDay(d, () => { t.p = !t.p; }); re(); };
A.delTask = el => { const d = el.dataset.d; P.remove('days-' + d.slice(0, 7), P.day(d).tasks, findTask(el), 'Task deleted.'); re(); };
F.prio = (f, v) => { const g = P.goal(v.goalId); P.addTask(today(), {text:v.text.trim(), p:true, goalId:v.goalId || null, area:g ? g.area : 'me'}); re(); };
F.todo = (f, v) => { P.addTask(today(), {text:v.text.trim(), time:v.time, area:'me'}); re(); };
F.dump = (f, v) => { P.get('plan').inbox.unshift({id:uid(), text:v.text.trim()}); P.save('plan'); re(); };
const note = el => P.get('plan').inbox.find(n => n.id === el.dataset.id);
const dropNote = n => { const l = P.get('plan').inbox; l.splice(l.indexOf(n), 1); P.save('plan'); };
A.toTask = el => { const n = note(el); P.addTask(today(), {text:n.text, area:'me'}); dropNote(n); P.toast('Now a to-do for today.'); re(); };
A.toGoal = el => { const n = note(el); P.get('goals').list.push({id:uid(), area:'me', title:n.text, why:'', deadline:'2027-12-31', steps:[]}); P.save('goals'); dropNote(n); P.toast('Now a goal in the Me folder.'); re(); };
A.toNote = el => { note(el).note = true; P.save('plan'); re(); };
A.delNote = el => { P.remove('plan', P.get('plan').inbox, note(el), 'Thought deleted.'); re(); };
A.water = el => {
  const gl = el.closest('.card').getBoundingClientRect(), goal = P.get('settings').waterGoal, was = P.day(today()).water || 0, n = clamp(was + +el.dataset.n, 0, 30);
  P.editDay(today(), r => { r.water = n; });
  if (was < goal && n >= goal) { P.confetti(gl.left + gl.width / 2, gl.top + 80, 18); P.shimmer(); }
  re();
};
A.pages = el => { P.editDay(today(), r => { r.pages = clamp((r.pages || 0) + +el.dataset.n, 0, 2000); }); re(); };
C.waterGoal = el => { P.get('settings').waterGoal = clamp(Math.round(+el.value) || 8, 1, 20); P.save('settings'); re(); };
C.readGoal = el => { P.get('settings').readGoal = clamp(Math.round(+el.value) || 20, 1, 500); P.save('settings'); re(); };
C.sleepTime = el => {
  P.editDay(today(), r => {
    r[el.dataset.v] = el.value;
    if (!r.bed || !r.wake) return;
    const m = t => +t.slice(0, 2) * 60 + +t.slice(3), mins = (m(r.wake) - m(r.bed) + 1440) % 1440;
    r.sleep = clamp(Math.round(mins / 30) / 2, 0, 12);
  });
  re();
};
A.mood = el => { P.editDay(today(), r => { r.mood = +el.dataset.v; }); re(); };
A.energy = el => { P.editDay(today(), r => { r.energy = +el.dataset.v; }); re(); };
A.ritual = el => { P.editDay(today(), r => { const x = r.rituals || (r.rituals = {}); x[el.dataset.id] = !x[el.dataset.id]; }); re(); };
A.editRitual = el => {
  const key = el.dataset.key;
  P.modal(() => `<h2>${key === 'morning' ? 'Morning' : 'Evening'} <em>ritual</em></h2><ul class="list">${P.get('settings')[key].map(r => `<li class="item"><input value="${esc(r.text)}" data-c="ritualText" data-key="${key}" data-id="${r.id}" aria-label="Step"><button class="icbtn" data-a="delRitual" data-key="${key}" data-id="${r.id}" aria-label="Delete step">✕</button></li>`).join('')}</ul>
    <form class="add" data-f="ritualAdd"><input type="hidden" name="key" value="${key}"><input name="text" id="rit-in" placeholder="Add a step" aria-label="New step" required><button class="btn sm">Add</button></form>`);
};
C.ritualText = el => { const r = P.get('settings')[el.dataset.key].find(x => x.id === el.dataset.id); r.text = el.value; P.save('settings'); };
A.delRitual = el => { const l = P.get('settings')[el.dataset.key]; P.remove('settings', l, l.find(x => x.id === el.dataset.id), 'Step removed.'); P.drawModal(); };
F.ritualAdd = (f, v) => { P.get('settings')[v.key].push({id:uid(), text:v.text.trim()}); P.save('settings'); re(); };
A.todayTab = el => { tab = +el.dataset.v; re(); };
A.openGoal = el => { if (P.goalModal) P.goalModal(el.dataset.id); };
