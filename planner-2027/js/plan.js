'use strict';
const WD = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const MRE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';

P.parseEvent = (input, base = today()) => {
  let s = ' ' + input.trim() + ' ', date = null, time = '', repeat = null, wd = null;
  const take = (re, fn) => { const m = s.match(re); if (!m) return false; if (fn(m) === false) return false; s = s.replace(m[0], ' '); return true; };
  take(/\s(every ?day|daily)(?=\s)/i, () => { repeat = 'daily'; });
  take(/\s(weekly|every week)(?=\s)/i, () => { repeat = 'weekly'; });
  take(/\s(monthly|every month)(?=\s)/i, () => { repeat = 'monthly'; });
  take(/\s(?:at )?(noon|midday)(?=\s)/i, () => { time = '12:00'; });
  const setTime = (h, m, ap) => { h = +h; m = +(m || 0); if (ap) { if (h < 1 || h > 12) return false; h = h % 12 + (/p/i.test(ap) ? 12 : 0); } if (h > 23 || m > 59) return false; time = pad(h) + ':' + pad(m); };
  take(/\s(?:at )?(\d{1,2})(?::(\d{2}))?\s?(am|pm)(?=\s)/i, m => setTime(m[1], m[2], m[3]))
    || take(/\s(?:at )?(\d{1,2}):(\d{2})(?=\s)/, m => setTime(m[1], m[2]))
    || take(/\sat (\d{1,2})(?=\s)/i, m => setTime(+m[1] < 8 ? +m[1] + 12 : m[1], 0));
  const md = (mon, day) => {
    const mi = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(mon.slice(0, 3).toLowerCase());
    let y = +base.slice(0, 4), d = `${y}-${pad(mi + 1)}-${pad(+day)}`;
    if (d < base) d = `${y + 1}${d.slice(4)}`;
    if (+day < 1 || iso(parseD(d)) !== d) return false; date = d;
  };
  take(new RegExp('\\s(?:on )?' + MRE + '\\.? (\\d{1,2})(?:st|nd|rd|th)?(?=[\\s,])', 'i'), m => md(m[1], m[2]))
    || take(new RegExp('\\s(?:on )?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?' + MRE + '(?=[\\s,])', 'i'), m => md(m[2], m[1]))
    || take(/\s(?:on )?(\d{1,2})\/(\d{1,2})(?=\s)/, m => +m[1] >= 1 && +m[1] <= 12 ? md(MONTHS[m[1] - 1], m[2]) : false)
    || take(/\s(?:on )?the (\d{1,2})(?:st|nd|rd|th)(?=\s)/i, m => { let d = base.slice(0, 8) + pad(+m[1]); if (d < base) { const x = parseD(base.slice(0, 8) + '01'); x.setMonth(x.getMonth() + 1); d = iso(x).slice(0, 8) + pad(+m[1]); } if (iso(parseD(d)) !== d) return false; date = d; });
  if (!date) take(/\s(today|tonight)(?=\s)/i, () => { date = base; }) || take(/\stomorrow(?=\s)/i, () => { date = addDays(base, 1); });
  take(/\s(?:(every|next|on) )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|mon|tues?|wed|thur?s?|fri)s?(?=[\s,])/i, m => {
    wd = WD.findIndex(w => w.startsWith(m[2].toLowerCase().slice(0, 3)));
    if (/every/i.test(m[1] || '')) repeat = 'weekly';
    if (!date) { let n = (wd - parseD(base).getDay() + 7) % 7; if (!n && /next/i.test(m[1] || '')) n = 7; date = addDays(base, n); }
  });
  let title = s.replace(/\s+/g, ' ').trim().replace(/\s(on|at|every)$/i, '').replace(/^(on|at)\s/i, '').trim();
  title = title ? title[0].toUpperCase() + title.slice(1) : 'Untitled plan';
  return {title, date:date || base, time, repeat, dated:!!(date || repeat)};
};

let cursor = null, selected = null, reviewKind = 'week', reviewKey = null;
const cur = () => cursor || (cursor = today() < '2027-01-01' ? '2027-01-01' : today());
const events = () => P.get('plan').events;
const REPEATS = {'':'Does not repeat', daily:'Every day', weekly:'Every week', monthly:'Every month'};

P.addEvent = (text, fallbackDate) => {
  const p = P.parseEvent(text);
  if (!p.dated && fallbackDate) p.date = fallbackDate;
  delete p.dated;
  const guess = Object.entries({wellness:/pilates|yoga|gym|run|dentist|doctor|walk|therapy|swim/i, business:/client|meeting|etsy|studio|deadline|render|invoice/i, money:/rent|bill|pay|tax|bank/i, travel:/flight|trip|hotel|train/i, relationships:/mom|dad|friend|date|dinner|lunch|birthday/i, home:/clean|laundry|plants|grocer/i}).find(x => x[1].test(p.title));
  const e = Object.assign({id:uid(), area:guess ? guess[0] : 'me'}, p); events().push(e); P.save('plan');
  P.toast(`Added ${e.title}, ${short(e.date)}${e.time ? ' at ' + e.time : ''}${e.repeat ? ', ' + REPEATS[e.repeat].toLowerCase() : ''}.`);
  return e;
};

const chip = (e, d) => `<button class="ev" style="background:${area(e.area).color}" data-ev="${e.id}" data-d="${d}" data-k="ev-${e.id}-${d}">${e.time ? e.time + ' ' : ''}${esc(e.title)}</button>`;
const quick = date => `<form class="add" data-f="event"${date ? ` data-date="${date}"` : ''}><input name="text" id="ev-${date ? 'day' : 'quick'}" placeholder="${date ? 'Add to this day' : 'dentist Tuesday 4pm, pilates every Monday 8am'}" aria-label="New event, written naturally" required maxlength="160"><button class="btn sm">Add</button></form>`;
F.event = (f, v) => { const e = P.addEvent(v.text, f.dataset.date); if (!f.dataset.date) { cursor = e.date; selected = e.date; } P.refresh(); };

function dayPanel(d) {
  const ev = P.eventsOn(d), tasks = P.day(d).tasks || [], due = P.get('goals').list.filter(g => g.deadline === d);
  const next = P.get('goals').list.map(g => [g, P.nextStep(g)]).filter(([g, s]) => s && !tasks.some(t => t.stepId === s.id)).slice(0, 4);
  return `<h2>${fmt(d, {weekday:'long'})}, <em>${short(d)}</em></h2>
    ${due.map(g => `<p class="notice">Deadline: ${esc(g.title)}</p>`).join('')}
    <ul class="list">${ev.map(e => `<li class="item"><span class="swatch" style="background:${area(e.area).color}"></span><span class="txt"><b>${e.time || 'All day'}</b> ${esc(e.title)}</span><button class="btn soft sm" data-a="editEvent" data-id="${e.id}" data-d="${d}">Edit</button></li>`).join('')}</ul>
    <ul class="list">${tasks.map(t => taskRow(t, d)).join('')}</ul>
    ${!ev.length && !tasks.length ? P.empty('moon', 'Wide open', 'Give this day one lovely thing.') : ''}
    ${quick(d)}
    ${next.length ? `<h3 class="mt">Next steps to place here</h3><ul class="list">${next.map(([g, s]) => `<li class="item"><span class="txt">${esc(s.text)} <span class="tag" title="${esc(g.title)}">${esc(g.title)}</span></span><button class="btn soft sm" data-a="place" data-g="${g.id}" data-s="${s.id}" data-d="${d}" aria-label="Add to this day: ${esc(s.text)}">Add</button></li>`).join('')}</ul>` : ''}`;
}
A.place = el => { P.stepToDay(el.dataset.g, el.dataset.s, el.dataset.d); P.refresh(); };
const wide = () => matchMedia('(min-width:1000px)').matches;
A.pickDay = el => { selected = el.dataset.date; if (wide()) return P.refresh(); P.modal(() => dayPanel(selected), 'Day'); };

function eventModal(id, d) {
  P.modal(() => { const e = events().find(x => x.id === id); if (!e) return '<p>This plan was deleted.</p>';
    return `<h2>Edit <em>plan</em></h2><form data-f="editEvent"><input type="hidden" name="id" value="${id}">
    <label class="field">Title<input name="title" id="et" value="${esc(e.title)}" required></label>
    <label class="field">${e.repeat ? 'Starts' : 'Date'}<input type="date" name="date" value="${e.date}" required></label>
    <label class="field">Time<input type="time" name="time" value="${e.time || ''}"></label>
    <label class="field">Life area<select name="area">${areaOptions(e.area)}</select></label>
    <label class="field">Repeat<select name="repeat">${Object.entries(REPEATS).map(([k, t]) => `<option value="${k}"${(e.repeat || '') === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
    <button class="btn mt">Save</button></form>
    <div class="row mt">${e.repeat ? `<button class="btn soft sm" data-a="skipEvent" data-id="${id}" data-d="${d}">Remove only ${short(d)}</button>` : ''}<button class="btn soft sm" data-a="delEvent" data-id="${id}">Delete${e.repeat ? ' all' : ''}</button></div>`; }, 'Plan');
}
A.editEvent = el => eventModal(el.dataset.id, el.dataset.d);
F.editEvent = (f, v) => { Object.assign(events().find(x => x.id === v.id), {title:v.title.trim(), date:v.date, time:v.time, area:v.area, repeat:v.repeat || null}); P.save('plan'); P.close(); };
A.delEvent = el => { P.remove('plan', events(), events().find(x => x.id === el.dataset.id), 'Plan deleted.'); P.close(); };
A.skipEvent = el => { const e = events().find(x => x.id === el.dataset.id), d = el.dataset.d; (e.skip || (e.skip = [])).push(d); P.save('plan'); P.close(); P.toast('Removed from that day.', () => { e.skip.splice(e.skip.indexOf(d), 1); P.save('plan'); }); };

/* move an event (one occurrence, if it repeats) */
P.moveEvent = (id, from, to, time) => {
  const e = events().find(x => x.id === id); if (!e) return;
  if (e.repeat) { (e.skip || (e.skip = [])).push(from); events().push({id:uid(), title:e.title, area:e.area, date:to, time:time === undefined ? e.time : time, repeat:null}); }
  else { e.date = to; if (time !== undefined) e.time = time; }
  P.save('plan');
};
function draggable(root) {
  $$('[data-ev]', root).forEach(el => {
    let kb = false;
    el.addEventListener('pointerdown', ev => {
      ev.preventDefault();
      const sx = ev.clientX, sy = ev.clientY; let ghost = null, target = null;
      const move = m => {
        if (!ghost && Math.hypot(m.clientX - sx, m.clientY - sy) < 7) return;
        if (!ghost) { ghost = el.cloneNode(true); ghost.classList.add('ghost'); document.body.append(ghost); }
        ghost.style.left = m.clientX - 60 + 'px'; ghost.style.top = m.clientY - 18 + 'px';
        const t = (document.elementFromPoint(m.clientX, m.clientY) || document.body).closest('[data-date]');
        if (target !== t) { if (target) target.classList.remove('drop'); target = t; if (t) t.classList.add('drop'); }
      };
      const up = m => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        if (!ghost) { if (m.type === 'pointerup') eventModal(el.dataset.ev, el.dataset.d); return; }
        ghost.remove();
        if (target && m.type === 'pointerup') { const h = target.dataset.hour; P.moveEvent(el.dataset.ev, el.dataset.d, target.dataset.date, h === undefined ? undefined : h === '' ? '' : pad(+h) + ':' + (events().find(x => x.id === el.dataset.ev).time || ':00').slice(3).padStart(2, '0')); }
        P.refresh();
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    el.addEventListener('keydown', k => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); eventModal(el.dataset.ev, el.dataset.d); } });
  });
}

const stepper = (title, unit) => `<div class="head"><h1>${title}</h1><div class="row"><button class="btn soft sm" data-a="shift" data-u="${unit}" data-n="-1" data-k="prev">Previous</button><button class="btn soft sm" data-a="shift" data-u="${unit}" data-n="1" data-k="next">Next</button></div></div>`;
A.shift = el => {
  const n = +el.dataset.n;
  if (el.dataset.u === 'week') cursor = addDays(cur(), 7 * n);
  else { const d = parseD(cur().slice(0, 8) + '01'); d.setMonth(d.getMonth() + n); cursor = iso(d); }
  selected = null; P.refresh();
};

function monthView() {
  const first = cur().slice(0, 8) + '01', start = monday(first), month = first.slice(0, 7);
  const sel = selected && selected.startsWith(month) ? selected : (today().startsWith(month) ? today() : first);
  const last = iso(new Date(+first.slice(0, 4), +first.slice(5, 7), 0, 12));
  const weeks = Math.ceil((diffDays(start, last) + 1) / 7);
  const cells = Array.from({length:weeks * 7}, (_, i) => addDays(start, i)).map(d => { const ev = P.eventsOn(d);
    return `<div class="dcell${d.startsWith(month) ? '' : ' out'}${d === sel ? ' sel' : ''}" data-date="${d}"><button class="dnum${d === today() ? ' today' : ''}" data-a="pickDay" data-date="${d}" data-k="d-${d}" aria-label="${fmt(d)}, ${ev.length} plans">${+d.slice(8)}</button>${ev.slice(0, 3).map(e => chip(e, d)).join('')}${ev.length > 3 ? `<span class="small muted">+${ev.length - 3}</span>` : ''}</div>`; }).join('');
  const grid = `<div class="card" style="padding:8px"><div class="cal">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => `<span class="dow">${d}</span>`).join('')}${cells}</div>${quick()}</div>`;
  return stepper(`${MONTHS[+first.slice(5, 7) - 1]} <em>${first.slice(0, 4)}</em>`, 'month') + (wide() ? `<div class="grid gm">${grid}<div class="card">${dayPanel(sel)}</div></div>` : grid);
}

function weekView() {
  const start = monday(cur()), days = Array.from({length:7}, (_, i) => addDays(start, i)), ev = days.map(P.eventsOn);
  const hours = Array.from({length:17}, (_, i) => i + 6);
  const inHour = (e, h) => e.time && clamp(+e.time.slice(0, 2), 6, 22) === h;
  return stepper(`Week of <em>${short(start)}</em>`, 'week') + `<div class="card" style="padding:8px">${quick()}<div class="weekwrap mt"><div class="week"><div class="hr"></div>${days.map(d => `<div><button class="dnum${d === today() ? ' today' : ''}" data-a="openDay" data-date="${d}">${fmt(d, {weekday:'short', day:'numeric'})}</button></div>`).join('')}
    <div class="hr">All day</div>${days.map((d, i) => `<div data-date="${d}" data-hour="">${ev[i].filter(e => !e.time).map(e => chip(e, d)).join('')}</div>`).join('')}
    ${hours.map(h => `<div class="hr">${h}:00</div>` + days.map((d, i) => `<div data-date="${d}" data-hour="${h}">${ev[i].filter(e => inHour(e, h)).map(e => chip(e, d)).join('')}</div>`).join('')).join('')}</div></div>
    <p class="small muted mt">Drag a plan to another day or hour. Tap it to edit.</p></div>`;
}
A.openDay = el => { selected = el.dataset.date; P.modal(() => dayPanel(selected), 'Day'); };

function yearView() {
  const q = P.get('plan').quarters, cd = countdown(), goals = P.get('goals').list;
  const pt = (r, a) => [250 + r * Math.cos(a), 250 + r * Math.sin(a)];
  const fills = ['#E6AEC2','#C8447A','#9C3D62','#68384F'];
  const wedges = MONTHS.map((m, i) => {
    const a0 = (i * 30 - 90 + .8) * Math.PI / 180, a1 = ((i + 1) * 30 - 90 - .8) * Math.PI / 180, mid = (a0 + a1) / 2;
    const [x1, y1] = pt(240, a0), [x2, y2] = pt(240, a1), [x3, y3] = pt(112, a1), [x4, y4] = pt(112, a0), [tx, ty] = pt(178, mid);
    const due = goals.filter(g => g.deadline && g.deadline.startsWith(`2027-${pad(i + 1)}`)).length;
    return `<g role="button" tabindex="0" data-a="openMonth" data-m="${i + 1}" data-k="m${i}" aria-label="${m} 2027, ${due} goal deadlines"><path d="M${x1} ${y1}A240 240 0 0 1 ${x2} ${y2}L${x3} ${y3}A112 112 0 0 0 ${x4} ${y4}Z" fill="${fills[Math.floor(i / 3)]}"/>
      <text x="${tx}" y="${ty}" text-anchor="middle" style="font:700 19px var(--sans);fill:${i < 3 ? '#2F0A1F' : '#fff'};pointer-events:none">${m.slice(0, 3)}</text>
      ${due ? `<circle cx="${tx}" cy="${ty + 17}" r="6" fill="#C9BEE9" stroke="#fff" stroke-width="2"/>` : ''}</g>`;
  }).join('');
  return `<div class="head"><h1>My <em>2027</em></h1><p>January 1 is a ${fmt('2027-01-01', {weekday:'long'})}. Tap a month to open it.</p></div>
    <div class="card"><svg class="wheel" viewBox="0 0 500 500" role="group" aria-label="Year wheel">${wedges}<circle cx="250" cy="250" r="100" fill="#FBF7F6"/>
      <text x="250" y="255" text-anchor="middle" style="font:500 72px var(--dot);fill:#53263F">${cd.n}</text><text x="250" y="284" text-anchor="middle" style="font:600 13px var(--sans);fill:#7A4A63">${cd.label}</text>
      <text x="250" y="196" text-anchor="middle" style="font:italic 30px var(--serif);fill:#9C3D62">${esc(P.get('settings').word)}</text></svg></div>
    <div class="grid g2 mt">${[1,2,3,4].map(n => `<div class="card"><h3>Quarter ${n}${q['Q' + n] && q['Q' + n].theme ? ': <em>' + esc(q['Q' + n].theme) + '</em>' : ''}</h3>
      <ul class="list">${goals.filter(g => g.deadline && g.deadline.startsWith('2027') && Math.ceil(+g.deadline.slice(5, 7) / 3) === n).map(g => `<li class="item"><span class="txt">${esc(g.title)}</span><span class="tag">${short(g.deadline)}</span></li>`).join('') || '<li class="item muted">No deadlines here yet.</li>'}</ul></div>`).join('')}</div>`;
}
A.openMonth = el => { cursor = `2027-${pad(+el.dataset.m)}-01`; selected = null; P.go('plan-month'); };
document.addEventListener('keydown', e => { const t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t.matches && t.matches('g[role=button]')) { e.preventDefault(); A[t.dataset.a](t); } });

function quartersView() {
  const q = P.get('plan').quarters;
  return `<div class="head"><div><h1>Four <em>chapters</em></h1><p>One theme and no more than three focus points each.</p></div></div>
    <div class="grid g2">${['January to March','April to June','July to September','October to December'].map((range, i) => { const k = 'Q' + (i + 1), v = q[k] || {focus:[]};
      return `<div class="card"><h2>Quarter ${i + 1}</h2><p class="small muted">${range}</p><label class="field">Theme<input data-c="quarter" data-q="${k}" data-i="theme" id="${k}t" value="${esc(v.theme)}" placeholder="${['Foundations','Bloom','Adventure','Harvest'][i]}" maxlength="40"></label>
      ${[0,1,2].map(j => `<label class="field">Focus ${j + 1}<input data-c="quarter" data-q="${k}" data-i="${j}" id="${k}f${j}" value="${esc((v.focus || [])[j])}" maxlength="80"></label>`).join('')}</div>`; }).join('')}</div>`;
}
C.quarter = el => { const q = P.get('plan').quarters, v = q[el.dataset.q] || (q[el.dataset.q] = {theme:'', focus:['','','']}); if (el.dataset.i === 'theme') v.theme = el.value.trim(); else v.focus[+el.dataset.i] = el.value.trim(); P.save('plan'); };

const QUESTIONS = [['shined','What shined?'], ['heavy','What felt heavy?'], ['change','What changes?']];
function reviewView() {
  const base = reviewKey || today(), key = reviewKind === 'week' ? monday(base) : base.slice(0, 7);
  const from = reviewKind === 'week' ? key : key + '-01', to = reviewKind === 'week' ? addDays(key, 6) : iso(new Date(+key.slice(0, 4), +key.slice(5, 7), 0, 12));
  const all = P.get('plan').reviews, v = all[reviewKind + ':' + key] || {};
  const days = Object.entries(P.days()).filter(([d]) => d >= from && d <= to).map(x => x[1]);
  const done = days.reduce((n, r) => n + (r.tasks || []).filter(t => t.done).length, 0), steps = days.reduce((n, r) => n + (r.tasks || []).filter(t => t.done && t.stepId).length, 0);
  const past = Object.keys(all).filter(k => k.startsWith(reviewKind + ':') && k !== reviewKind + ':' + key).sort().reverse();
  const name = reviewKind === 'week' ? `${short(from)} to ${short(to)}` : `${MONTHS[+key.slice(5) - 1]} ${key.slice(0, 4)}`;
  return `<div class="head"><div><h1>Look <em>back</em></h1><p>${name}</p></div><div class="row"><button class="btn soft sm" data-a="revKind" data-k="rk">${reviewKind === 'week' ? 'Switch to monthly' : 'Switch to weekly'}</button><button class="btn soft sm" data-a="revShift" data-n="-1" data-k="rp">Earlier</button><button class="btn soft sm" data-a="revShift" data-n="1" data-k="rn">Later</button></div></div>
    <div class="grid gm"><div class="card">${QUESTIONS.map(([k, t]) => `<label class="field">${t}<textarea id="rv-${k}" data-c="review" data-key="${reviewKind}:${key}" data-q="${k}">${esc(v[k])}</textarea></label>`).join('')}</div>
    <div class="stack"><div class="card center"><h2>You did <em>this</em></h2><p><span class="dotnum">${done}</span><br>to-dos completed</p><p class="mt"><span class="dotnum">${steps}</span><br>goal steps among them</p></div>
      ${past.length ? `<div class="card"><h3>Earlier reviews</h3><ul class="list">${past.map(k => { const id = k.split(':')[1]; return `<li class="item"><span class="txt">${reviewKind === 'week' ? 'Week of ' + short(id) : MONTHS[+id.slice(5) - 1] + ' ' + id.slice(0, 4)}</span><button class="btn soft sm" data-a="revOpen" data-v="${id}">Read</button></li>`; }).join('')}</ul></div>` : ''}</div></div>`;
}
C.review = el => { const r = P.get('plan').reviews; (r[el.dataset.key] || (r[el.dataset.key] = {}))[el.dataset.q] = el.value; P.save('plan'); };
A.revKind = () => { reviewKind = reviewKind === 'week' ? 'month' : 'week'; P.refresh(); };
A.revShift = el => { const b = reviewKey || today(), n = +el.dataset.n; if (reviewKind === 'week') reviewKey = addDays(b, 7 * n); else { const d = parseD(b.slice(0, 8) + '01'); d.setMonth(d.getMonth() + n); reviewKey = iso(d); } P.refresh(); };
A.revOpen = el => { reviewKey = el.dataset.v.length === 7 ? el.dataset.v + '-01' : el.dataset.v; P.refresh(); window.scrollTo(0, 0); };

const VIEWS = {month:monthView, week:weekView, year:yearView, quarters:quartersView, review:reviewView};
V.plan = {title:'Plan', icon:'calendar', tabs:[['month','Month'],['week','Week'],['year','Year'],['quarters','Quarters'],['review','Review']],
  render:tab => VIEWS[tab](), mount:root => draggable(root)};
