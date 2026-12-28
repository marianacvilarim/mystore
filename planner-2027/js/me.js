'use strict';
const ME = () => P.get('me');
let wMonth = null, rMonth = null;
const thisMonth = () => today().slice(0, 7);
const shiftMonth = (m, n) => { const d = parseD(m + '-01'); d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7); };
const monthName = m => MONTHS[+m.slice(5) - 1] + ' ' + m.slice(0, 4);
const monthDays = m => Object.entries(P.days()).filter(([d]) => d.startsWith(m)).map(x => x[1]);

/* ---- medals ---- */
const count = f => P.streak(f).count;
const MEDALS = [
  ['step','First step','Finish one goal step','star', () => P.get('goals').list.some(g => g.steps.some(s => s.done))],
  ['goal','Dream, done','Complete a whole goal','heart', () => P.get('goals').list.some(g => g.steps.length && g.steps.every(s => s.done))],
  ['water','Well watered','8 glasses on 7 days','drop', () => count(r => r.water >= 8) >= 7],
  ['ritual','Ritualist','Rituals on 7 days','bow', () => count(r => r.rituals && Object.values(r.rituals).some(Boolean)) >= 7],
  ['thanks','Grateful heart','Gratitude on 7 days','heart', () => count(r => r.gratitude && r.gratitude.length) >= 7],
  ['369','Three six nine','A full 369 day','moon', () => count(r => r.m369 && (r.m369.m || []).length >= 3 && (r.m369.a || []).length >= 6 && (r.m369.n || []).length >= 9) >= 1],
  ['line','Bingo!','Complete a line','star', () => P.bingoLines(P.get('bingo').cells) >= 1],
  ['card','Full card','All 25 squares','flame', () => P.get('bingo').cells.every(c => c.done)],
  ['letter','Time traveler','Seal a letter','book', () => P.get('letters').list.length >= 1],
  ['wins','Jar of light','10 wins in the jar','star', () => P.get('manifest').wins.length >= 10],
  ['jar','Jar filled','Fill a savings jar','heart', () => P.get('glow').jars.some(j => j.target && j.saved >= j.target)],
  ['glow','Glowed up','All 30 challenge days','flame', () => Object.values(P.get('glow').challenge.done).filter(Boolean).length >= 30]];
P.afterRefresh = () => {
  if (P.mode !== 'cloud' && P.mode !== 'local') return;
  const got = ME().medals, fresh = MEDALS.filter(m => !got[m[0]] && m[4]());
  if (!fresh.length) return;
  fresh.forEach(m => { got[m[0]] = today(); });
  P.save('me'); P.shimmer(); P.toast('New medal: ' + fresh.map(m => m[1]).join(', '), null, 'gold');
};

/* ---- life wheel ---- */
function activity(month) {
  const n = {};
  monthDays(month).forEach(r => (r.tasks || []).forEach(t => { if (t.done) n[t.area] = (n[t.area] || 0) + 1; }));
  P.get('goals').list.forEach(g => g.steps.forEach(s => { if (s.done && (s.doneAt || '').startsWith(month) && !monthDays(month).some(r => (r.tasks || []).some(t => t.stepId === s.id && t.done))) n[g.area] = (n[g.area] || 0) + 1; }));
  return n;
}
function wheelSVG(score, prev, act) {
  const pt = (i, v) => { const a = (i * 45 - 90) * Math.PI / 180; return [250 + v * Math.cos(a), 230 + v * Math.sin(a)]; };
  const petal = (i, v) => { const r = v * 16, [x1, y1] = pt(i - .42, r), [x2, y2] = pt(i + .42, r); return `M250 230L${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}Z`; };
  return `<svg class="wheel" viewBox="0 0 500 470" role="img" aria-label="Life wheel: ${AREAS.map(a => a.name + ' ' + (score[a.id] || 0)).join(', ')}">
    ${[2,4,6,8,10].map(v => `<circle cx="250" cy="230" r="${v * 16}" fill="none" stroke="#53263F" stroke-opacity=".12"/>`).join('')}
    ${AREAS.map((a, i) => (score[a.id] ? `<path d="${petal(i, score[a.id])}" fill="${a.color}" opacity=".85"/>` : '') + (prev[a.id] ? `<path d="${petal(i, prev[a.id])}" fill="none" stroke="#53263F" stroke-width="2" stroke-dasharray="5 4"/>` : '')).join('')}
    ${AREAS.map((a, i) => { const [x, y] = pt(i, 190); return `<text x="${x}" y="${y}" text-anchor="middle" style="font:700 15px var(--sans);fill:#53263F">${a.name}</text><text x="${x}" y="${y + 18}" text-anchor="middle" style="font:900 15px var(--dot);fill:#9C3D62">${act[a.id] ? '+' + act[a.id] + ' done' : ''}</text>`; }).join('')}</svg>`;
}
function wheelView() {
  const m = wMonth || thisMonth(), w = ME().wheel, score = w[m] || {}, prev = w[shiftMonth(m, -1)] || {};
  return `<div class="head"><div><h1>Life <em>wheel</em></h1><p>${monthName(m)} check-in. The dashed line is the month before.</p></div><div class="row"><button class="btn soft sm" data-a="wShift" data-n="-1" data-k="wp">Previous</button><button class="btn soft sm" data-a="wShift" data-n="1" data-k="wn">Next</button></div></div>
  <div class="grid gm"><div class="card">${wheelSVG(score, prev, activity(m))}<p class="small muted center">“+ done” counts what you checked off in each area this month.</p></div>
  <div class="card">${AREAS.map(a => `<label class="field"><span class="row between"><span>${a.name}</span><span class="small muted">${score[a.id] ? score[a.id] + ' of 10' + (prev[a.id] ? ', was ' + prev[a.id] : '') : 'not rated'}</span></span><input type="range" min="0" max="10" value="${score[a.id] || 0}" id="wh-${a.id}" data-c="wheel" data-a2="${a.id}" data-m="${m}" aria-label="${a.name}, how it feels"></label>`).join('')}</div></div>`;
}
A.wShift = el => { wMonth = shiftMonth(wMonth || thisMonth(), +el.dataset.n); P.refresh(); };
C.wheel = el => { const w = ME().wheel; (w[el.dataset.m] || (w[el.dataset.m] = {}))[el.dataset.a2] = +el.value; P.save('me'); P.refresh(); };

/* ---- streaks, medals, timeline ---- */
function medalsView() {
  const got = ME().medals;
  const streaks = [['Water','drop', r => r.water >= 8], ['Rituals','bow', r => r.rituals && Object.values(r.rituals).some(Boolean)], ['Gratitude','heart', r => r.gratitude && r.gratitude.length], ['Movement','flame', r => r.move > 0]];
  const line = [...MEDALS.filter(m => got[m[0]]).map(m => [got[m[0]], 'Medal: ' + m[1]]), ...P.get('goals').list.flatMap(g => g.steps.filter(s => s.done && s.doneAt).map(s => [s.doneAt, s.text + ' (' + g.title + ')'])), ...P.get('bingo').cells.filter(c => c.done && c.doneAt).map(c => [c.doneAt, 'Bingo square: ' + c.text])].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 40);
  return `<div class="head"><h1>Look what <em>you did</em></h1></div>
  <div class="grid g2" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${streaks.map(([n, ic, f]) => { const s = P.streak(f); return `<div class="card center">${icon(ic)}<p class="dotnum">${s.count}</p><b>${n}, ${s.count === 1 ? 'day' : 'days'}</b><p class="small muted">${P.streakNote(s)}</p></div>`; }).join('')}</div>
  <div class="card mt"><h2>Medals</h2><div class="tiles">${MEDALS.map(([id, n, how, ic]) => `<div class="medal${got[id] ? ' got' : ''}"><div class="disc">${icon(ic)}</div><b>${n}</b><p class="small muted">${got[id] ? 'Earned ' + short(got[id]) : how}</p></div>`).join('')}</div></div>
  <div class="card mt"><h2>Timeline</h2>${line.length ? `<ul class="list">${line.map(([d, t]) => `<li class="item"><span class="tag gold">${short(d)}</span><span class="txt">${esc(t)}</span></li>`).join('')}</ul>` : P.empty('star', 'Your story starts here', 'Finish one small step and it will appear.')}</div>`;
}

/* ---- monthly recap card ---- */
function recapData(m) {
  const days = monthDays(m), n = f => days.reduce((t, r) => t + f(r), 0), sleeps = days.filter(r => r.sleep), moods = days.filter(r => r.mood);
  return [['to-dos done', n(r => (r.tasks || []).filter(t => t.done).length)], ['goal steps', P.get('goals').list.reduce((t, g) => t + g.steps.filter(s => s.done && (s.doneAt || '').startsWith(m)).length, 0)],
    ['glasses of water', n(r => r.water || 0)], ['hours of sleep, average', sleeps.length ? Math.round(sleeps.reduce((t, r) => t + r.sleep, 0) / sleeps.length * 10) / 10 : 0],
    ['gratitudes', n(r => (r.gratitude || []).length)], ['wins', P.get('manifest').wins.filter(w => w.date.startsWith(m)).length],
    ['minutes moving', n(r => r.move || 0)], [moods.length ? 'mood, mostly' : 'mood', moods.length ? MOODS[Math.round(moods.reduce((t, r) => t + r.mood, 0) / moods.length) - 1] : 'not logged']];
}
async function drawRecap(c, m) {
  await P.fonts(); c.width = 1080; c.height = 1350;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 600, 1350); g.addColorStop(0, '#9C3D62'); g.addColorStop(1, '#53263F'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
  const q = x.createRadialGradient(900, 80, 0, 900, 80, 700); q.addColorStop(0, 'rgba(230,174,194,.65)'); q.addColorStop(1, 'rgba(230,174,194,0)'); x.fillStyle = q; x.fillRect(0, 0, 1080, 1350);
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '400 120px "Cormorant Garamond"'; x.fillText(MONTHS[+m.slice(5) - 1], 540, 180);
  x.fillStyle = '#F7E4EA'; x.font = 'italic 400 60px "Cormorant Garamond"'; x.fillText(P.get('settings').name + ', ' + m.slice(0, 4), 540, 260);
  recapData(m).forEach(([label, v], i) => { const px = 90 + (i % 2) * 460, py = 330 + Math.floor(i / 2) * 220;
    x.fillStyle = 'rgba(251,245,240,.96)'; x.beginPath(); x.roundRect(px, py, 440, 195, 36); x.fill();
    x.fillStyle = '#53263F'; x.font = '500 92px "Cormorant Garamond"'; x.fillText(String(v), px + 220, py + 110, 400); x.fillStyle = '#7A4A63'; x.font = '500 30px Jost'; x.fillText(label, px + 220, py + 162); });
  const medals = Object.values(ME().medals).filter(d => d.startsWith(m)).length;
  x.fillStyle = '#D6C19C'; x.font = 'italic 400 52px "Cormorant Garamond"'; x.fillText(medals ? medals + (medals === 1 ? ' medal' : ' medals') + ' earned this month' : 'Every small day counts', 540, 1280);
}
function recapView() {
  const m = rMonth || thisMonth();
  return `<div class="head"><div><h1>Monthly <em>recap</em></h1><p>${monthName(m)}</p></div><div class="row"><button class="btn soft sm" data-a="rShift" data-n="-1" data-k="rp">Previous</button><button class="btn soft sm" data-a="rShift" data-n="1" data-k="rn">Next</button><button class="btn sm" data-a="recapSave">Save image</button></div></div>
  <canvas id="recap" class="preview" style="max-height:70vh" role="img" aria-label="${monthName(m)}: ${recapData(m).map(([l, v]) => v + ' ' + l).join(', ')}"></canvas>`;
}
A.rShift = el => { rMonth = shiftMonth(rMonth || thisMonth(), +el.dataset.n); P.refresh(); };
A.recapSave = async () => { const m = rMonth || thisMonth(), c = document.createElement('canvas'); await drawRecap(c, m); c.toBlob(b => P.save_file(`my-recap-${m}.png`, b), 'image/png'); };

/* ---- backup ---- */
const DOCS = ['settings','goals','board','bingo','manifest','letters','plan','glow','me'];
const walk = (o, fn) => { if (o && typeof o === 'object') for (const k of Object.keys(o)) { if ((k === 'src' || k === 'photo') && typeof o[k] === 'string' && !o[k].startsWith('art:')) fn(o, k); else walk(o[k], fn); } };
const toDataURL = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
const fromDataURL = u => { const [head, body] = u.split(','), bin = atob(body), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], {type:head.slice(5, head.indexOf(';'))}); };
P.backup = async () => {
  P.boardItems();
  const docs = {}; [...DOCS, ...Object.keys(S).filter(k => k.startsWith('days-'))].forEach(k => { docs[k] = clone(P.get(k)); });
  const ids = new Set(); walk(docs, (o, k) => ids.add(o[k]));
  const photos = {}; let missing = 0;
  for (const id of ids) { try { photos[id] = await toDataURL(await P.photoBlob(id)); } catch (e) { missing++; } }
  return {data:{app:'planner-2027', version:1, exported:new Date().toISOString(), docs, photos}, missing};
};
P.restore = async data => {
  if (!data || data.app !== 'planner-2027' || !data.docs) throw new Error('That file is not a planner backup.');
  const map = {};
  for (const [id, url] of Object.entries(data.photos || {})) map[id] = await P.storeBlob(fromDataURL(url));
  const docs = clone(data.docs); walk(docs, (o, k) => { if (map[o[k]]) o[k] = map[o[k]]; });
  Object.keys(S).filter(k => k.startsWith('days-') && !docs[k]).forEach(k => { docs[k] = {}; });
  for (const [k, v] of Object.entries(docs)) if (DOCS.includes(k) || /^days-\d{4}-\d{2}$/.test(k)) { S[k] = v; P.save(k); }
  await P.flush();
};
A.export = async () => {
  P.toast('Packing your planner…');
  const {data, missing} = await P.backup();
  await P.save_file(`my-2027-backup-${today()}.json`, new Blob([JSON.stringify(data)], {type:'application/json'}));
  if (missing) P.toast(missing + ' photos could not be read and are not in this backup.');
};
let pending = null;
A.restore = () => P.pickFiles(false, async f => {
  let data; try { data = JSON.parse(await f[0].text()); } catch (e) { return P.toast('That file is not a planner backup.'); }
  pending = data;
  P.modal(() => `<h2>Restore this <em>backup</em>?</h2><p>It was saved on ${esc(String(data.exported || '').slice(0, 10) || 'an unknown date')}. Restoring replaces everything in your planner now.</p><div class="row mt"><button class="btn" data-a="doRestore">Replace with backup</button><button class="btn soft" data-a="close">Keep what I have</button></div>`, 'Restore backup');
}, '.json,application/json');
A.doRestore = async () => { P.close(); P.toast('Restoring…'); try { await P.restore(pending); P.refresh(); P.toast('Your planner is back.'); } catch (e) { P.toast(e.message || 'Restore did not finish.'); } };

/* ---- settings ---- */
const MODULES = [['bingo','Bingo'],['manifest','Manifestation'],['moon','Moon rituals'],['letters','Letters'],['care','Self-care'],['habits','Habits'],['style','Style'],['money','Money'],['work','Work'],['challenge','30-day glow up'],['quiet','Quiet corner'],['year','Year view'],['quarters','Quarters'],['review','Reviews'],['medals','Medals']];
function settingsView() {
  const s = P.get('settings');
  const text = (k, label, max = 80) => `<label class="field">${label}<input data-c="set" data-key="${k}" id="set-${k}" value="${esc(s[k])}" maxlength="${max}"></label>`;
  const examples = JSON.stringify(['goals','glow'].map(n => P.get(n))).includes('"example":true');
  return `<div class="head"><h1>Make it <em>yours</em></h1></div>
  <div class="grid g2"><div class="card"><h2>About me</h2>${text('name','Name',40)}${text('word','My word for 2027',24)}${s.wordExample ? '<p class="small"><span class="tag ex">example word</span> Type yours to replace it.</p>' : ''}
      <label class="field">Who I am on December 31, 2027<textarea data-c="set" data-key="sentence" id="set-sentence" placeholder="I am a woman who…" maxlength="300">${esc(s.sentence)}</textarea></label>
      ${text('glow','What glow up means to me',200)}${text('spirituality','Spirituality',80)}
      <label class="field">Money goal for the year<input type="number" min="0" data-c="set" data-key="moneyGoal" id="set-mg" value="${s.moneyGoal}"></label>
      <label class="field">Currency<select data-c="set" data-key="currency" id="set-cur">${['USD','EUR','BRL','GBP','CAD','AUD','CHF','JPY','MXN','INR'].map(c => `<option${c === s.currency ? ' selected' : ''}>${c}</option>`).join('')}</select></label></div>
    <div class="stack"><div class="card"><h2>Theme</h2><div class="chips">${[['pearl','Pearl'],['gloss','Gloss']].map(([k, n]) => `<button data-a="theme" data-v="${k}" data-k="th-${k}" aria-pressed="${s.theme === k}">${n}</button>`).join('')}</div>
      <p class="small mt">Accent</p><div class="chips">${[['rasp','Raspberry','#9C3D62'],['wine','Wine','#753552'],['lilac','Lilac','#5B41B0']].map(([k, n, c]) => `<button data-a="accent" data-v="${k}" data-k="ac-${k}" aria-pressed="${(s.accent || 'rasp') === k}"><span class="swatch" style="background:${c};border:1px solid #fff;margin-right:6px"></span>${n}</button>`).join('')}</div>
      <label class="row mt" style="min-height:44px"><input type="checkbox" data-c="reduce" id="set-reduce" ${s.reduce ? 'checked' : ''}> Reduce animations</label></div>
      <div class="card"><h2>What I see</h2>${MODULES.map(([k, n]) => `<label class="row" style="min-height:44px"><input type="checkbox" data-c="module" data-key="${k}" id="mod-${k}" ${s.hidden.includes(k) ? '' : 'checked'}> ${n}</label>`).join('')}
        <label class="row" style="min-height:44px"><input type="checkbox" data-c="cycleOn" id="mod-cycle" ${P.get('glow').cycle.on ? 'checked' : ''}> Menstrual cycle tracking (optional)</label></div>
      <div class="card"><h2>Backup</h2><p>One file with everything, photos included. Save one now and then.</p><div class="row mt"><button class="btn sm" data-a="export">Export backup</button><button class="btn soft sm" data-a="restore">Restore from file</button></div>
        <p class="small muted mt">${P.mode === 'cloud' ? 'Your planner saves to your Claude account and opens on your laptop and phone. Keep this page private: photos are visible to anyone you share it with.' : 'Right now your planner lives in this browser only.'}</p></div>
      ${examples ? `<div class="card"><h2>Examples</h2><p>Items marked “example” are there to show you around.</p><button class="btn soft sm mt" data-a="clearExamples">Clear all examples</button></div>` : ''}</div></div>`;
}
C.set = el => {
  const s = P.get('settings'), k = el.dataset.key;
  s[k] = k === 'moneyGoal' ? Math.max(0, +el.value || 0) : el.value.trim();
  if (k === 'word') s.wordExample = false; if (k === 'moneyGoal') s.moneyGoalExample = false;
  if (k === 'name' && !s.name) s.name = 'Mari';
  P.save('settings'); P.refresh();
};
A.accent = el => { P.get('settings').accent = el.dataset.v; P.save('settings'); P.refresh(); };
C.reduce = el => { P.get('settings').reduce = el.checked; P.save('settings'); P.refresh(); };
A.theme = el => { P.get('settings').theme = el.dataset.v; P.save('settings'); P.refresh(); };
C.module = el => { const h = P.get('settings').hidden, k = el.dataset.key; el.checked ? h.splice(h.indexOf(k), 1) : h.push(k); P.save('settings'); P.refresh(); };
C.cycleOn = el => { P.get('glow').cycle.on = el.checked; P.save('glow'); P.refresh(); };
A.clearExamples = () => {
  const goals = P.get('goals'), glow = P.get('glow'), board = P.boardItems(), before = {goals:clone(goals), glow:clone(glow)};
  goals.list = goals.list.filter(g => !g.example);
  for (const k of ['jars','projects','counters','build']) if (glow[k]) glow[k] = glow[k].filter(x => !x.example);
  if (!glow.build) glow.build = []; glow.countersSet = true;
  P.save('goals'); P.save('glow'); P.refresh();
  P.toast('Examples cleared.', () => { S.goals = before.goals; S.glow = before.glow; P.save('goals'); P.save('glow'); });
};

const MV = {wheel:wheelView, medals:medalsView, recap:recapView, settings:settingsView};
V.me = {title:'Me', icon:'person', tabs:[['wheel','Life wheel'],['medals','Medals'],['recap','Recap'],['settings','Settings']],
  render:tab => MV[tab](), mount(root, tab) { if (tab === 'recap') drawRecap($('#recap'), rMonth || thisMonth()); }};
