'use strict';
/* ---------- moon phases (Meeus, Astronomical Algorithms ch. 49) ---------- */
P.moons = year => {
  const out = [], rad = Math.PI / 180;
  const k0 = Math.floor((year - 2000) * 12.3685) - 1;
  for (let n = 0; n < 16; n++) for (const full of [false, true]) {
    const k = k0 + n + (full ? .5 : 0), T1 = k / 1236.85;
    let jd = 2451550.09766 + 29.530588861 * k + .00015437 * T1 ** 2 - .00000015 * T1 ** 3;
    const E = 1 - .002516 * T1 - .0000074 * T1 ** 2;
    const M = (2.5534 + 29.1053567 * k - .0000014 * T1 ** 2) * rad, Mp = (201.5643 + 385.81693528 * k + .0107582 * T1 ** 2) * rad,
      Fm = (160.7108 + 390.67050284 * k - .0016118 * T1 ** 2) * rad, O = (124.7746 - 1.56375588 * k + .0020672 * T1 ** 2) * rad;
    const c = full ? [-.40614,.17302,.01614,.01043,.00734,-.00515,.00209] : [-.4072,.17241,.01608,.01039,.00739,-.00514,.00208];
    jd += c[0] * Math.sin(Mp) + c[1] * E * Math.sin(M) + c[2] * Math.sin(2 * Mp) + c[3] * Math.sin(2 * Fm) + c[4] * E * Math.sin(Mp - M) + c[5] * E * Math.sin(Mp + M) + c[6] * E * E * Math.sin(2 * M)
      - .00111 * Math.sin(Mp - 2 * Fm) - .00057 * Math.sin(Mp + 2 * Fm) + .00056 * E * Math.sin(2 * Mp + M) - .00042 * Math.sin(3 * Mp) + .00042 * E * Math.sin(M + 2 * Fm) + .00038 * E * Math.sin(M - 2 * Fm) - .00024 * E * Math.sin(2 * Mp - M) - .00017 * Math.sin(O);
    const at = new Date((jd - 2440587.5) * 864e5 - 72000);
    if (at.getFullYear() === year) out.push({full, at, date:iso(at)});
  }
  return out.sort((a, b) => a.at - b.at);
};

/* ---------- manifestation ---------- */
let affArea = 'me', ask = null;
const M = () => P.get('manifest');
const SLOTS = [['m','Morning',3],['a','Afternoon',6],['n','Night',9]];
const smallStep = from => `<form data-f="small" class="notice mt"><label class="field" style="margin:0">What is the smallest step I'm taking today?<input name="text" id="small-${from}" required maxlength="160"></label><button class="btn sm mt">Put it on Today</button></form>`;
F.small = (f, v) => { P.addTask(today(), {text:v.text.trim(), area:'spirituality'}); ask = null; P.toast('Your step is on Today.'); if (f.closest('#modal')) P.close(); else P.refresh(); };

let moreOpen = false;
P.sections.manifest = {
  render() {
    const m = M(), d = today(), rec = P.day(d), w = rec.m369 || {}, moons = P.moons(2027), next = moons.filter(x => x.date >= d), showMoon = !P.get('settings').hidden.includes('moon');
    const upcoming = next.length ? next.slice(0, 2) : [];
    const past = moons.filter(x => m.moon[x.date] && !upcoming.some(u => u.date === x.date));
    const moonBlock = x => `<div class="mt"><h3>${x.full ? 'Full moon, <em>let go</em>' : 'New moon, <em>begin</em>'}</h3><p class="small muted">${fmt(x.date, {weekday:'long', month:'long', day:'numeric', year:'numeric'})} at ${x.at.toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'})}, your time</p>
      <textarea id="moon-${x.date}" data-c="moon" data-d="${x.date}" data-full="${x.full ? 1 : ''}" aria-label="${x.full ? 'What I am letting go' : 'My intention'}" placeholder="${x.full ? 'I am ready to put down…' : 'This cycle, I am calling in…'}">${esc(m.moon[x.date])}</textarea></div>`;
    return `<div class="head"><h1>Make it <em>real</em></h1><button class="btn sm" data-a="visualize">Guided visualization</button></div>
    <div class="grid g2"><div class="stack">
      <div class="card"><h2>Affirmations</h2><div class="chips">${AREAS.map(a => `<button data-a="affArea" data-v="${a.id}" data-k="af-${a.id}" aria-pressed="${affArea === a.id}">${a.name}</button>`).join('')}</div>
        <ul class="list">${(m.aff[affArea] || []).map((t, i) => `<li class="item"><input data-c="aff" data-i="${i}" id="aff-${i}" value="${esc(t)}" aria-label="Affirmation"><button class="icbtn" data-a="delAff" data-i="${i}" aria-label="Delete affirmation">✕</button></li>`).join('')}</ul>
        <form class="add" data-f="aff"><input name="text" id="aff-new" placeholder="I am…" aria-label="New affirmation, present tense" required maxlength="160"><button class="btn sm">Add</button></form></div>
      <div class="card"><h2>369 <em>method</em></h2><label class="field" style="margin:0">My intention, in the present tense<input id="intention" data-c="intention" value="${esc(m.intention)}" placeholder="I am the designer people seek out" maxlength="160"></label>
        ${SLOTS.map(([k, name, n]) => { const have = (w[k] || []).length; return `<div class="mt"><div class="row between"><b>${name}</b><span class="small">${have} of ${n}</span></div><div class="bar"><i style="width:${have / n * 100}%"></i></div>
          ${have < n ? `<form class="add" data-f="w369"><input type="hidden" name="k" value="${k}"><input name="text" id="w-${k}" autocomplete="off" aria-label="Write your intention, ${name}" placeholder="Write it again" required maxlength="160"><button class="btn sm">Write</button></form>` : ''}</div>`; }).join('')}
        ${m.intention ? smallStep('369') : ''}</div>
      <details class="more" data-more${moreOpen ? ' open' : ''}><summary>More rituals</summary><div class="stack">
      <div class="card"><h2>It already <em>happened</em></h2><p class="muted">Describe one day in your ideal life as if you lived it.</p>
        <form data-f="script"><textarea name="text" id="script" data-draft="script" aria-label="My script" placeholder="I wake up to soft light. In my studio…" required></textarea><button class="btn sm mt">Keep this day</button></form>
        ${ask === 'script' ? smallStep('script') : ''}
        <ul class="list">${m.scripts.map(s => `<li class="item"><details class="txt"><summary style="min-height:44px;padding-top:10px">Written ${short(s.date)}</summary><p style="white-space:pre-wrap">${esc(s.text)}</p></details><button class="icbtn" data-a="delScript" data-id="${s.id}" aria-label="Delete">✕</button></li>`).join('')}</ul></div>
      ${showMoon ? `<div class="card"><h2>With the <em>moon</em></h2>${upcoming.map(moonBlock).join('')}${ask === 'moon' ? smallStep('moon') : ''}
        ${past.length ? `<details class="mt"><summary style="min-height:44px">Earlier pages</summary><ul class="list">${past.map(x => `<li class="item"><span class="txt"><b>${x.full ? 'Full' : 'New'} moon ${short(x.date)}:</b> ${esc(m.moon[x.date])}</span></li>`).join('')}</ul></details>` : ''}
        <details class="mt"><summary style="min-height:44px">All 2027 moons</summary><p class="small">${moons.map(x => (x.full ? 'Full ' : 'New ') + short(x.date)).join(', ')}</p></details></div>` : ''}
      </div></details>
    </div><div class="stack">
      <div class="card"><h2>Gratitude <em>today</em></h2><ul class="list">${(rec.gratitude || []).map((g, i) => `<li class="item">${icon('heart')}<span class="txt">${esc(g)}</span><button class="icbtn" data-a="delGrat" data-i="${i}" aria-label="Delete">✕</button></li>`).join('')}</ul>
        <form class="add" data-f="grat"><input name="text" id="grat" placeholder="Today I am grateful for…" aria-label="Gratitude" required maxlength="200"><button class="btn sm">Add</button></form></div>
      <div class="card"><h2>Jar of <em>wins</em></h2>${m.wins.length ? `<button class="btn soft sm" data-a="pullWin">Pull one out to reread</button>` : P.empty('star', 'The jar is waiting', 'Drop in your first win, however small.')}
        <form class="add" data-f="win"><input name="text" id="win" placeholder="Something that went well" aria-label="New win" required maxlength="200"><button class="btn sm">Drop it in</button></form>
        <ul class="list">${m.wins.slice(0, 6).map(x => `<li class="item"><span class="txt">${esc(x.text)} <span class="small muted">${short(x.date)}</span></span><button class="icbtn" data-a="delWin" data-id="${x.id}" aria-label="Delete">✕</button></li>`).join('')}</ul></div>
    </div></div>`;
  },
  mount(root) {
    const more = $('[data-more]', root); if (more) more.ontoggle = () => { moreOpen = more.open; };
    $$('[data-draft]', root).forEach(el => { const k = 'p27d:' + el.dataset.draft; try { el.value = localStorage.getItem(k) || ''; el.oninput = () => localStorage.setItem(k, el.value); } catch (e) {} });
  }
};
V.vision.tabs.push(['manifest','Manifestation']);
const manifestPage = P.sections.manifest.render;
P.sections.manifest.render = (...a) => `<section class="premiere"><div><h2>Play my <em>2027</em></h2><p>Your pictures, goals and words as a short film.</p></div><button class="btn" data-a="cinema">Play</button></section>` + manifestPage.apply(P.sections.manifest, a);

const after = () => { P.save('manifest'); P.refresh(); };
A.affArea = el => { affArea = el.dataset.v; P.refresh(); };
C.aff = el => { M().aff[affArea][+el.dataset.i] = el.value; P.save('manifest'); };
F.aff = (f, v) => { (M().aff[affArea] || (M().aff[affArea] = [])).push(v.text.trim()); after(); };
A.delAff = el => { const l = M().aff[affArea]; P.remove('manifest', l, l[+el.dataset.i], 'Affirmation deleted.'); P.refresh(); };
C.intention = el => { M().intention = el.value.trim(); after(); };
F.w369 = (f, v) => { if (!v.text.trim()) return; P.editDay(today(), r => { const w = r.m369 || (r.m369 = {}); (w[v.k] || (w[v.k] = [])).push(v.text.trim()); }); P.refresh(); const i = $('#w-' + v.k); if (i) i.focus(); };
F.script = (f, v) => { M().scripts.unshift({id:uid(), date:today(), text:v.text.trim()}); try { localStorage.removeItem('p27d:script'); } catch (e) {} ask = 'script'; after(); };
A.delScript = el => { const l = M().scripts; P.remove('manifest', l, l.find(x => x.id === el.dataset.id)); P.refresh(); };
F.grat = (f, v) => { P.editDay(today(), r => (r.gratitude || (r.gratitude = [])).push(v.text.trim())); P.refresh(); };
A.delGrat = el => { const l = P.day(today()).gratitude; P.remove('days-' + today().slice(0, 7), l, l[+el.dataset.i]); P.refresh(); };
F.win = (f, v) => { M().wins.unshift({id:uid(), date:today(), text:v.text.trim()}); after(); };
A.delWin = el => { const l = M().wins; P.remove('manifest', l, l.find(x => x.id === el.dataset.id)); P.refresh(); };
A.pullWin = () => { const w = M().wins, x = w[Math.floor(Math.random() * w.length)]; P.modal(() => `<div class="empty">${icon('star')}<b>${esc(x.text)}</b><span>${fmt(x.date)}. You did that.</span></div>`, 'A win'); };
C.moon = el => { M().moon[el.dataset.d] = el.value; P.save('manifest'); if (el.value.trim() && !el.dataset.full) { ask = 'moon'; P.refresh(); } };

let vizTimer = 0;
const PROMPTS = ['Breathe in for four, rest, and breathe out slowly.','See the room you wake up in. What is the light like?','Look at your hands. What are they making?','Who is near you? Hear them say something kind.','Notice how your body feels when it is true.','Choose one detail to carry back with you.'];
A.visualize = () => P.modal(() => `<h2>See it <em>first</em></h2><p>How long do you have?</p><div class="row mt">${[3,5,10].map(n => `<button class="btn" data-a="viz" data-v="${n}">${n} minutes</button>`).join('')}</div>`, 'Guided visualization');
A.viz = el => {
  const total = +el.dataset.v * 60; let left = total;
  clearInterval(vizTimer);
  P.modal(() => left > 0 ? `<div class="center"><h2>Breathe with the <em>circle</em></h2><div class="breath" aria-hidden="true"></div><p id="vizp">${PROMPTS[0]}</p><p class="dotnum mt" id="vizt"></p></div>` : `<h2>Welcome <em>back</em></h2>${smallStep('viz')}`, 'Guided visualization');
  const tick = () => {
    if (!$('.breath')) { clearInterval(vizTimer); return; }
    $('#vizt').textContent = Math.floor(left / 60) + ':' + pad(left % 60);
    const p = PROMPTS[Math.min(PROMPTS.length - 1, Math.floor((total - left) / total * PROMPTS.length))]; if ($('#vizp').textContent !== p) $('#vizp').textContent = p;
    if (left-- <= 0) { clearInterval(vizTimer); left = 0; P.drawModal(); }
  };
  tick(); vizTimer = setInterval(tick, 1000);
};

/* ---------- letters ---------- */
P.sections.letters = {
  render() {
    const l = P.get('letters').list, d = today();
    return `<div class="head"><div><h1>Letters to <em>future me</em></h1><p>Each one stays sealed until the day you choose.</p></div></div>
    <div class="grid gm"><div class="card"><form data-f="letter"><label class="field" style="margin:0">Title<input name="title" id="lt" data-draft="lt" required maxlength="80" placeholder="For December me"></label>
      <label class="field">Letter<textarea name="body" id="lb" data-draft="lb" required style="min-height:180px" placeholder="Dear you…"></textarea></label>
      <label class="field">Open on<input type="date" name="openDate" id="lo" required min="${addDays(d, 1)}" value="${d < '2027-12-31' ? '2027-12-31' : addDays(d, 30)}"></label><button class="btn mt">Seal the letter</button></form></div>
    <div class="stack">${l.map(x => { const ready = d >= x.openDate; return `<div class="envelope${ready ? '' : ' sealed'}"><i class="wax" aria-hidden="true">${icon('heart')}</i><h3>${esc(x.title)}</h3><p class="small">${ready ? 'Ready to open' : 'Sealed until ' + fmt(x.openDate, {month:'long', day:'numeric', year:'numeric'}) + ', ' + diffDays(d, x.openDate) + ' days to go'}</p>
      <div class="row mt">${ready ? `<button class="btn sm" data-a="openLetter" data-id="${x.id}">Open it</button>` : ''}<button class="btn soft sm" data-a="delLetter" data-id="${x.id}">Delete</button></div></div>`; }).join('') || `<div class="card">${P.empty('bow', 'No letters yet', 'Tell her what you hope for.')}</div>`}</div></div>`;
  },
  mount: P.sections.manifest.mount
};
V.vision.tabs.push(['letters','Letters']);
F.letter = (f, v) => { P.get('letters').list.push({id:uid(), title:v.title.trim(), body:v.body, openDate:v.openDate, created:today()}); P.save('letters'); try { localStorage.removeItem('p27d:lt'); localStorage.removeItem('p27d:lb'); } catch (e) {} P.toast('Sealed with care.'); P.refresh(); };
A.openLetter = el => { const x = P.get('letters').list.find(l => l.id === el.dataset.id); if (today() < x.openDate) return; const env = el.closest('.envelope'); if (env && !P.calm()) { env.classList.add('crack'); setTimeout(() => env.classList.remove('crack'), 900); } P.modal(() => `<h2>${esc(x.title)}</h2><p class="small muted">Written ${fmt(x.created)}</p><p class="mt" style="white-space:pre-wrap">${esc(x.body)}</p>`, 'Letter'); };
A.delLetter = el => { const l = P.get('letters').list; P.remove('letters', l, l.find(x => x.id === el.dataset.id), 'Letter deleted.'); P.refresh(); };
