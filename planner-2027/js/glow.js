'use strict';
const G = () => P.get('glow');
const gsave = () => { P.save('glow'); P.refresh(); };
const byId = (l, id) => l.find(x => x.id === id);
const del = (key, id, label) => { P.remove('glow', G()[key], byId(G()[key], id), label); P.refresh(); };
A.gdel = el => del(el.dataset.l, el.dataset.id);
const delBtn = (l, id, label) => `<button class="icbtn" data-a="gdel" data-l="${l}" data-id="${id}" aria-label="Delete ${esc(label)}">✕</button>`;

/* a streak never resets: it counts every day you showed up, and rests when you do */
P.streak = test => {
  const hit = Object.entries(P.days()).filter(([, r]) => test(r)).map(x => x[0]).sort(), t = today(), last = hit[hit.length - 1];
  return {count:hit.length, resting:!!last && last < addDays(t, -1), last};
};
P.streakNote = s => !s.count ? 'Starts whenever you do' : s.resting ? 'Resting. Your days are safe, pick it up when ready.' : 'Glowing';

/* ---- self-care ---- */
function careDates(c) {
  return Object.entries(P.days()).filter(([, r]) => r.care && r.care[c.id]).map(x => x[0]).sort();
}
function careView() {
  const t = today(), days = Array.from({length:14}, (_, i) => addDays(t, i - 3));
  const rows = G().care.map(c => {
    const done = careDates(c), last = done[done.length - 1];
    let due = last ? addDays(last, c.every) : t; if (due < t) due = t;
    return {c, done, due};
  });
  return `<div class="head"><div><h1>Self-care <em>calendar</em></h1><p>Dashed circles are planned. Tap a day to mark it done.</p></div></div>
  <div class="card" style="padding:12px"><div class="weekwrap"><table class="careT"><tr><th></th>${days.map(d => `<th>${fmt(d, {weekday:'narrow'})}<br>${d === t ? '<b>' + +d.slice(8) + '</b>' : +d.slice(8)}</th>`).join('')}</tr>
    ${rows.map(({c, done, due}) => `<tr><th>${esc(c.name)}</th>${days.map(d => { const did = done.includes(d), plan = !did && d >= due && diffDays(due, d) % c.every === 0;
      return `<td><button class="${did ? 'did' : plan ? 'due' : ''}" data-a="care" data-id="${c.id}" data-d="${d}" data-k="c-${c.id}-${d}" aria-pressed="${did}" aria-label="${esc(c.name)}, ${short(d)}${plan ? ', planned' : ''}"${d > t ? ' disabled' : ''}><i></i></button></td>`; }).join('')}</tr>`).join('')}</table></div></div>
  <div class="card mt"><h2>How <em>often</em></h2><ul class="list">${G().care.map(c => `<li class="item"><input class="grow" data-c="careName" data-id="${c.id}" id="cn-${c.id}" value="${esc(c.name)}" aria-label="Care name"><span class="small">every</span><input type="number" min="1" max="90" style="width:72px;flex:none" data-c="careEvery" data-id="${c.id}" id="ce-${c.id}" value="${c.every}" aria-label="Every how many days"><span class="small">days</span>${delBtn('care', c.id, c.name)}</li>`).join('')}</ul>
    <form class="add" data-f="care"><input name="text" id="care-new" placeholder="Add a self-care ritual" aria-label="New ritual" required maxlength="60"><button class="btn sm">Add</button></form></div>`;
}
A.care = el => { const d = el.dataset.d; if (d > today()) return; P.editDay(d, r => { const c = r.care || (r.care = {}); c[el.dataset.id] = !c[el.dataset.id]; }); P.refresh(); };
C.careName = el => { byId(G().care, el.dataset.id).name = el.value; gsave(); };
C.careEvery = el => { byId(G().care, el.dataset.id).every = clamp(Math.round(+el.value) || 1, 1, 90); gsave(); };
F.care = (f, v) => { G().care.push({id:uid(), name:v.text.trim(), every:1}); gsave(); };

/* ---- habits, movement, days without ---- */
const METERS = [['move','Movement','minutes','flame'], ['read','Reading','minutes','book'], ['unplug','Screen-free time','minutes','moon']];
const builds = () => G().build || (G().build = [ex({id:'h1', name:'Stretch for five minutes'}), ex({id:'h2', name:'Read ten pages'})]);
const counters = () => { const g = G(); if (!g.countersSet) { g.countersSet = true; if (!g.counters.length) g.counters.push(ex({id:'x1', name:'Phone in bed', since:null})); } return g.counters; };
function habitsView() {
  const d = today(), rec = P.day(d), t = d;
  return `<div class="head"><div><h1>Little <em>habits</em></h1><p>Streaks pause when you rest. They never go back to zero.</p></div></div>
  <div class="grid g3">${METERS.map(([k, name, unit, ic]) => { const s = P.streak(r => r[k] > 0); return `<div class="card center">${icon(ic)}<h3>${name}</h3><p><span class="dotnum" id="n-${k}">${rec[k] || 0}</span> ${unit}</p>
    <div class="row mt" style="justify-content:center"><button class="btn soft sm" data-a="less" data-v="${k}" data-k="less-${k}" aria-label="Take 5 minutes off ${name}">−5</button><button class="btn sm hold" data-hold="${k}" data-k="hold-${k}" aria-label="Add ${name} minutes, hold to count faster">Hold to add</button></div>
    <p class="small muted mt">${s.count} ${s.count === 1 ? 'day' : 'days'}. ${P.streakNote(s)}</p></div>`; }).join('')}</div>
  <div class="grid g2 mt"><div class="card"><h2>Building</h2><ul class="list">${builds().map(h => { const s = P.streak(r => r.habits && r.habits[h.id]), on = rec.habits && rec.habits[h.id];
      return `<li class="item">${P.check(on, 'habit', `data-id="${h.id}" data-k="h-${h.id}"`, h.name)}<span class="txt">${esc(h.name)} ${h.example ? '<span class="tag ex">example</span>' : ''}<br><span class="small muted">${s.count} ${s.count === 1 ? 'day' : 'days'}. ${P.streakNote(s)}</span></span>${delBtn('build', h.id, h.name)}</li>`; }).join('')}</ul>
      <form class="add" data-f="build"><input name="text" id="build-new" placeholder="A habit to build" aria-label="New habit" required maxlength="80"><button class="btn sm">Add</button></form></div>
    <div class="card"><h2>Days <em>without</em></h2><ul class="list">${counters().map(c => `<li class="item">${c.since ? `<span class="dotnum" style="font-size:2rem;min-width:52px">${Math.max(0, diffDays(c.since, t))}</span>` : ''}<span class="txt">${esc(c.name)} ${c.example ? '<span class="tag ex">example</span>' : ''}<br><span class="small muted">${c.since ? 'since ' + short(c.since) + (c.best ? ', best ' + c.best : '') : 'not counting yet'}</span></span><button class="btn soft sm" data-a="restart" data-id="${c.id}">${c.since ? 'Begin again' : 'Start'}</button>${delBtn('counters', c.id, c.name)}</li>`).join('')}</ul>
      <form class="add" data-f="counter"><input name="text" id="counter-new" placeholder="Something to let go of" aria-label="New counter" required maxlength="80"><button class="btn sm">Add</button></form></div></div>`;
}
const meter = (k, n) => { P.editDay(today(), r => { r[k] = clamp((r[k] || 0) + n, 0, 1440); }); P.refresh(); };
A.less = el => meter(el.dataset.v, -5);
A.habit = el => { P.editDay(today(), r => { const h = r.habits || (r.habits = {}); h[el.dataset.id] = !h[el.dataset.id]; }); P.refresh(); };
F.build = (f, v) => { builds().push({id:uid(), name:v.text.trim()}); gsave(); };
F.counter = (f, v) => { counters().push({id:uid(), name:v.text.trim(), since:today()}); gsave(); };
A.restart = el => {
  const c = byId(counters(), el.dataset.id), before = Object.assign({}, c);
  if (c.since) c.best = Math.max(c.best || 0, diffDays(c.since, today()));
  c.since = today(); delete c.example; gsave();
  P.toast('A fresh start counts too.', () => { Object.assign(c, before); P.save('glow'); });
};

/* press and hold: the counter speeds up */
P.hold = (btn, step, show, commit) => {
  let total = 0, t = 0, n = 0, active = false;
  const tick = () => { n++; total += step * (n > 18 ? 10 : n > 8 ? 4 : 1); show(total); t = setTimeout(tick, n > 8 ? 90 : 220); };
  const stop = () => { if (!active) return; active = false; clearTimeout(t); commit(total); };
  btn.addEventListener('pointerdown', e => { e.preventDefault(); btn.setPointerCapture(e.pointerId); active = true; total = 0; n = 0; tick(); });
  btn.addEventListener('pointerup', stop); btn.addEventListener('pointercancel', stop);
  btn.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); commit(step); } });
};

/* ---- style ---- */
function styleView() {
  const g = G(), t = today();
  return `<div class="head"><div><h1>My <em>style</em></h1><p>Outfits you love, and wishes that wait seven days.</p></div></div>
  <div class="grid g2"><div class="card"><div class="row between"><h2>Favorite outfits</h2><button class="btn sm" data-a="outfit">Add outfit</button></div>
    ${g.outfits.length ? `<div class="tiles">${g.outfits.map(o => `<div class="tile"><img alt="${esc(o.name)}" src="${P.photoURL(o.photo)}"><input class="mt" data-c="outfit" data-id="${o.id}" id="of-${o.id}" value="${esc(o.name)}" aria-label="Outfit name" placeholder="Name it">${delBtn('outfits', o.id, 'outfit')}</div>`).join('')}</div>` : P.empty('lipstick', 'Your best looks', 'Snap the outfits that made you feel like you.')}</div>
  <div class="card"><h2>Wishlist</h2><form data-f="wish"><div class="add"><input name="name" id="wish-n" placeholder="Something I want" aria-label="Item" required maxlength="80"><input type="number" name="price" min="0" step="0.01" placeholder="Price" aria-label="Price" style="flex:0 0 96px;width:96px"><button class="btn sm">Add</button></div></form>
    <ul class="list">${g.wishlist.map(w => { const left = 7 - diffDays(w.added, t); return `<li class="item" style="flex-wrap:wrap"><span class="txt" style="flex:1 1 160px">${esc(w.name)}${w.price ? ', ' + P.money(w.price) : ''}<br><span class="small muted">${w.bought ? 'Bought ' + short(w.bought) : left > 0 ? `Wait ${left} more ${left === 1 ? 'day' : 'days'}` : 'Waited seven days. Still love it?'}</span></span>
      ${!w.bought && left <= 0 ? `<button class="btn soft sm" data-a="bought" data-id="${w.id}">Bought it</button>` : ''}${delBtn('wishlist', w.id, w.name)}</li>`; }).join('')}</ul>
    ${g.wishlist.length ? '' : P.empty('bow', 'Nothing waiting', 'Add a wish instead of buying it right away.')}</div></div>`;
}
A.outfit = () => P.pickFiles(true, async files => { for (const f of files) { const p = await P.addPhoto(f); G().outfits.unshift({id:uid(), name:'', photo:p.src}); gsave(); } });
C.outfit = el => { byId(G().outfits, el.dataset.id).name = el.value; P.save('glow'); };
F.wish = (f, v) => { G().wishlist.unshift({id:uid(), name:v.name.trim(), price:+v.price || 0, added:today()}); gsave(); };
A.bought = el => { byId(G().wishlist, el.dataset.id).bought = today(); gsave(); };

/* ---- money ---- */
const jarSVG = (p, id) => { const h = clamp(p, 0, 1) * 84; return `<svg class="jar" viewBox="0 0 96 120" aria-hidden="true"><defs><clipPath id="j${id}"><path d="M22 22h52v8q14 6 14 22v48q0 16-16 16H24Q8 116 8 100V52q0-16 14-22Z"/></clipPath></defs>
  <g clip-path="url(#j${id})"><rect width="96" height="120" fill="#F9D9E3" opacity=".5"/><rect class="f" x="0" y="${116 - h}" width="96" height="${h + 4}" fill="url(#gl)"/></g>
  <path d="M22 22h52v8q14 6 14 22v48q0 16-16 16H24Q8 116 8 100V52q0-16 14-22Z" fill="none" stroke="#A3154A" stroke-width="2.5"/><rect x="18" y="8" width="60" height="14" rx="5" fill="#4A1230"/><path d="M18 56v40" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></svg>`; };
function moneyView() {
  const g = G(), s = P.get('settings'), month = today().slice(0, 7), list = g.entries.filter(e => e.date.startsWith(month));
  const sum = type => list.filter(e => e.type === type).reduce((n, e) => n + e.amount, 0), saved = g.jars.reduce((n, j) => n + j.saved, 0);
  return `<div class="head"><div><h1>Calm <em>money</em></h1><p>${P.money(saved)} saved of ${P.money(s.moneyGoal)} for the year ${s.moneyGoalExample ? '<span class="tag ex">example goal</span>' : ''}</p></div></div>
  <div class="card"><div class="bar"><i style="width:${s.moneyGoal ? clamp(saved / s.moneyGoal * 100, 0, 100) : 0}%"></i></div></div>
  <div class="grid g3 mt">${g.jars.map(j => `<div class="card center">${jarSVG(j.target ? j.saved / j.target : 0, j.id)}<h3>${esc(j.name)}</h3>${j.example ? '<span class="tag ex">example</span>' : ''}<p id="jv-${j.id}">${P.money(j.saved)} of ${P.money(j.target)}</p>
      <div class="row mt" style="justify-content:center"><button class="btn sm hold" data-jar="${j.id}" data-k="jar-${j.id}">Hold to add</button><button class="btn soft sm" data-a="editJar" data-id="${j.id}">Edit</button></div></div>`).join('')}
    <div class="card"><h3>New savings jar</h3><form data-f="jar"><label class="field">Name<input name="name" id="jar-n" required maxlength="40"></label><label class="field">Target<input type="number" name="target" id="jar-t" min="1" required></label><button class="btn sm mt">Make jar</button></form></div></div>
  <div class="grid g2 mt"><div class="card"><h2>This <em>month</em></h2><p><b>${P.money(sum('in'))}</b> in, <b>${P.money(sum('out'))}</b> out, <b>${P.money(sum('in') - sum('out'))}</b> left</p>
      <form data-f="entry"><div class="add"><select name="type" aria-label="Kind"><option value="out">Spending</option><option value="in">Income</option></select><input type="number" name="amount" id="en-a" min="0.01" step="0.01" placeholder="Amount" aria-label="Amount" required></div><div class="add"><input name="label" id="en-l" placeholder="What was it?" aria-label="Description" required maxlength="60"><button class="btn sm">Add</button></div></form>
      <ul class="list">${list.map(e => `<li class="item"><span class="txt">${esc(e.label)} <span class="small muted">${short(e.date)}</span></span><b>${e.type === 'in' ? '+' : '−'}${P.money(e.amount)}</b>${delBtn('entries', e.id, e.label)}</li>`).join('')}</ul></div>
    <div class="card"><h2>Bills</h2><ul class="list">${[...g.bills].sort((a, b) => a.day - b.day).map(b => { const paid = (b.paid || []).includes(month); return `<li class="item${paid ? ' done' : ''}">${P.check(paid, 'paid', `data-id="${b.id}" data-k="b-${b.id}"`, 'Paid ' + b.name)}<span class="txt">${esc(b.name)}, ${P.money(b.amount)}<br><span class="small muted">day ${b.day}</span></span>${delBtn('bills', b.id, b.name)}</li>`; }).join('')}</ul>
      ${g.bills.length ? '' : P.empty('heart', 'No bills listed', 'Add them once and tick them off each month.')}
      <form data-f="bill"><div class="add"><input name="name" id="bl-n" placeholder="Bill" aria-label="Bill name" required maxlength="50"></div><div class="add"><input type="number" name="amount" id="bl-a" min="0" step="0.01" placeholder="Amount" aria-label="Amount" required><input type="number" name="day" id="bl-d" min="1" max="31" placeholder="Due day" aria-label="Due day of month" required><button class="btn sm">Add</button></div></form></div></div>`;
}
F.jar = (f, v) => { G().jars.push({id:uid(), name:v.name.trim(), target:+v.target, saved:0}); gsave(); };
F.entry = (f, v) => { G().entries.unshift({id:uid(), type:v.type, amount:+v.amount, label:v.label.trim(), date:today()}); gsave(); };
F.bill = (f, v) => { G().bills.push({id:uid(), name:v.name.trim(), amount:+v.amount, day:+v.day, paid:[]}); gsave(); };
A.paid = el => { const b = byId(G().bills, el.dataset.id), m = today().slice(0, 7), l = b.paid || (b.paid = []); l.includes(m) ? l.splice(l.indexOf(m), 1) : l.push(m); gsave(); };
A.editJar = el => P.modal(() => { const j = byId(G().jars, el.dataset.id); return j ? `<h2>Edit <em>jar</em></h2><form data-f="editJar"><input type="hidden" name="id" value="${j.id}"><label class="field">Name<input name="name" value="${esc(j.name)}" required></label><label class="field">Target<input type="number" name="target" value="${j.target}" min="1" required></label><label class="field">Saved so far<input type="number" name="saved" value="${j.saved}" min="0" step="0.01" required></label><button class="btn mt">Save</button></form><button class="btn soft sm mt" data-a="delJar" data-id="${j.id}">Delete jar</button>` : ''; }, 'Jar');
F.editJar = (f, v) => { const j = byId(G().jars, v.id); Object.assign(j, {name:v.name.trim(), target:+v.target, saved:+v.saved}); delete j.example; P.save('glow'); P.close(); };
A.delJar = el => { del('jars', el.dataset.id, 'Jar deleted.'); P.close(); };

/* ---- work ---- */
function workView() {
  const g = G(), year = today().slice(0, 4) < '2027' ? '2027' : today().slice(0, 4);
  const earned = g.projects.filter(p => p.status === 'paid' && (p.paidOn || '') >= year).reduce((n, p) => n + p.value, 0);
  return `<div class="head"><div><h1>Studio <em>work</em></h1><p>${P.money(earned)} received of a ${P.money(g.revenueGoal)} revenue goal</p></div><button class="btn sm" data-a="project">New project</button></div>
  <div class="card"><div class="bar"><i style="width:${g.revenueGoal ? clamp(earned / g.revenueGoal * 100, 0, 100) : 0}%"></i></div><label class="field">Revenue goal for the year<input type="number" min="0" data-c="revenue" id="rev" value="${g.revenueGoal}"></label></div>
  <div class="grid g2 mt">${g.projects.map(p => `<div class="card"><h3>${esc(p.name)}</h3><p class="small muted">${esc(p.client || 'No client')}, ${P.money(p.value)} ${p.example ? '<span class="tag ex">example</span>' : ''} ${p.status === 'paid' ? '<span class="tag gold">paid</span>' : ''}</p>
      <p class="mt"><b>Next step:</b> ${esc(p.next || 'Not set')}</p><div class="row mt">${p.next && p.status !== 'paid' ? `<button class="btn soft sm" data-a="projectToday" data-id="${p.id}">→ Today</button>` : ''}<button class="btn soft sm" data-a="project" data-id="${p.id}">Edit</button>${p.status !== 'paid' ? `<button class="btn soft sm" data-a="projectPaid" data-id="${p.id}">Mark paid</button>` : ''}${delBtn('projects', p.id, p.name)}</div></div>`).join('')}</div>
  ${g.projects.length ? '' : `<div class="card">${P.empty('star', 'No projects yet', 'Add a client project or an Etsy release.')}</div>`}`;
}
C.revenue = el => { G().revenueGoal = Math.max(0, +el.value || 0); gsave(); };
A.project = el => P.modal(() => { const p = byId(G().projects, el.dataset.id) || {}; return `<h2>${p.id ? 'Edit' : 'New'} <em>project</em></h2><form data-f="project"><input type="hidden" name="id" value="${p.id || ''}"><label class="field">Project<input name="name" id="pj-n" value="${esc(p.name)}" required maxlength="80"></label><label class="field">Client<input name="client" value="${esc(p.client)}" maxlength="80"></label><label class="field">Next step<input name="next" value="${esc(p.next)}" maxlength="120"></label><label class="field">Value<input type="number" name="value" min="0" step="0.01" value="${p.value || ''}"></label><button class="btn mt">Save project</button></form>`; }, 'Project');
F.project = (f, v) => { let p = byId(G().projects, v.id); if (!p) { p = {id:uid(), status:'active'}; G().projects.unshift(p); } Object.assign(p, {name:v.name.trim(), client:v.client.trim(), next:v.next.trim(), value:+v.value || 0}); delete p.example; P.save('glow'); P.close(); };
A.projectToday = el => { const p = byId(G().projects, el.dataset.id); P.addTask(today(), {text:p.next + ' (' + p.name + ')', area:'business'}); P.toast('Sent to Today.'); };
A.projectPaid = el => { const p = byId(G().projects, el.dataset.id); p.status = 'paid'; p.paidOn = today(); delete p.example; P.shimmer(); gsave(); };

/* ---- 30-day glow up ---- */
const DARES = ['Write the word of your year where you will see it','Clear one drawer','Drink water before coffee','Take a ten minute walk in daylight','Do a slow skincare evening','Delete 20 screenshots','Wear the outfit you are saving','Write three things you like about yourself','Put your phone away an hour before bed','Buy or pick one flower','Stretch for ten minutes','Make your bed with care','Send a kind message','Review your subscriptions','Do your nails','Cook one colorful meal','Tidy your desktop files','Read for twenty minutes','Try a new hairstyle','Change your sheets','Note every expense today','Listen to a full album','Sketch just for fun','Say no to one thing','Take a long shower with music','Update your portfolio with one piece','Plan your dream Sunday','Unfollow what drains you','Write to future you','Celebrate: look how far you came'];
function challengeView() {
  const c = G().challenge, d = c.start ? diffDays(c.start, today()) + 1 : 0, done = Object.keys(c.done).filter(k => c.done[k]).length, n = clamp(d, 1, 30);
  if (!c.start) return `<div class="head"><h1>30-day <em>glow up</em></h1></div><div class="card center">${icon('flame')}<p>One small task a day, for thirty days. Miss one and it simply waits for you.</p><button class="btn mt" data-a="startGlow">Start today</button></div>`;
  return `<div class="head"><div><h1>30-day <em>glow up</em></h1><p>${done} of 30 done</p></div><button class="btn soft sm" data-a="startGlow">Start over</button></div>
  <div class="grid gm"><div class="card"><div class="days30">${DARES.map((t, i) => `<button class="${c.done[i + 1] ? 'on' : ''}${i + 1 === d ? ' now' : ''}" data-a="dare" data-n="${i + 1}" data-k="dare${i}" aria-pressed="${!!c.done[i + 1]}" aria-label="Day ${i + 1}: ${esc(t)}" title="${esc(t)}"${i + 1 > d ? ' disabled' : ''}>${i + 1}</button>`).join('')}</div></div>
  <div class="card center"><p class="dotnum">${n}</p><h3>${DARES[n - 1]}</h3><div class="row mt" style="justify-content:center"><button class="btn sm" data-a="dare" data-n="${n}">${c.done[n] ? 'Done. Undo' : 'I did it'}</button><button class="btn soft sm" data-a="dareToday" data-n="${n}">→ Today</button></div></div></div>`;
}
A.startGlow = () => { const before = clone(G().challenge); G().challenge = {start:today(), done:{}}; gsave(); if (before.start) P.toast('Fresh thirty days.', () => { G().challenge = before; P.save('glow'); }); };
A.dare = el => { const c = G().challenge, n = el.dataset.n; c.done[n] = !c.done[n]; if (Object.values(c.done).filter(Boolean).length === 30) P.shimmer(); gsave(); };
A.dareToday = el => { P.addTask(today(), {text:DARES[el.dataset.n - 1], area:'me'}); P.toast('Sent to Today.'); };

/* ---- cycle (off unless turned on) ---- */
function cycleView() {
  const s = [...G().cycle.starts].sort(), last = s[s.length - 1];
  const gaps = s.slice(1).map((d, i) => diffDays(s[i], d)).filter(n => n > 15 && n < 60).slice(-6);
  const avg = gaps.length ? Math.round(gaps.reduce((a, b) => a + b) / gaps.length) : 28;
  return `<div class="head"><div><h1>My <em>cycle</em></h1><p>For noticing your energy. An estimate, not medical advice.</p></div></div>
  <div class="grid g2"><div class="card center">${last ? `<p class="dotnum">${diffDays(last, today()) + 1}</p><p>day of this cycle</p><p class="mt">Next one around <b>${fmt(addDays(last, avg), {month:'long', day:'numeric'})}</b> (${avg}-day rhythm)</p>` : P.empty('moon', 'Nothing logged', 'Add the first day of your last period.')}</div>
  <div class="card"><form data-f="cycle"><label class="field" style="margin:0">First day of period<input type="date" name="date" id="cy" value="${today()}" max="${today()}" required></label><button class="btn sm mt">Log it</button></form>
    <ul class="list">${s.slice().reverse().slice(0, 8).map(d => `<li class="item"><span class="txt">${fmt(d, {month:'long', day:'numeric', year:'numeric'})}</span><button class="icbtn" data-a="delCycle" data-v="${d}" aria-label="Delete">✕</button></li>`).join('')}</ul></div></div>`;
}
F.cycle = (f, v) => { const l = G().cycle.starts; if (!l.includes(v.date)) l.push(v.date); gsave(); };
A.delCycle = el => { const l = G().cycle.starts; P.remove('glow', l, el.dataset.v); P.refresh(); };

const GV = {care:careView, habits:habitsView, style:styleView, money:moneyView, work:workView, challenge:challengeView, cycle:cycleView};
V.glow = {title:'Glow Up', icon:'lipstick', tabs:[['care','Self-care'],['habits','Habits'],['style','Style'],['money','Money'],['work','Work'],['challenge','30 days'],['cycle','Cycle']],
  render:tab => GV[tab] ? GV[tab]() : `<div class="card">${P.empty('bow', 'Glow Up is tucked away', 'Turn modules back on in Me → Settings.')}</div>`,
  mount(root) {
    $$('[data-hold]', root).forEach(b => { const k = b.dataset.hold, base = P.day(today())[k] || 0; P.hold(b, 1, n => { $('#n-' + k).textContent = base + n; }, n => meter(k, n)); });
    $$('[data-jar]', root).forEach(b => { const j = byId(G().jars, b.dataset.jar); P.hold(b, 5, n => { $('#jv-' + j.id).textContent = P.money(j.saved + n) + ' of ' + P.money(j.target); }, n => {
      const was = j.saved; j.saved = Math.round((j.saved + n) * 100) / 100; delete j.example; if (was < j.target && j.saved >= j.target) P.shimmer(); gsave(); P.toast(P.money(n) + ' added.', () => { j.saved = was; P.save('glow'); }); }); });
  }};
