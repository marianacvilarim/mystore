'use strict';
/* ---------- close the day ---------- */
const openToday = () => (P.day(today()).tasks || []).filter(t => !t.done);
let move = new Set(), three = new Set();
const closeView = () => {
  const list = openToday();
  return `<h2>Close the <em>day</em></h2>${list.length ? `<p class="small muted">Tick what moves to tomorrow. Star up to three for the top.</p><ul class="list">${list.map(t => `<li class="item"><label class="row nowrap grow" style="min-height:44px"><input type="checkbox" data-c="closeMove" data-id="${t.id}" ${move.has(t.id) ? 'checked' : ''}><span class="txt">${esc(t.text)}</span></label><button class="icbtn" data-a="closeStar" data-id="${t.id}" data-k="cs-${t.id}" aria-pressed="${three.has(t.id)}" aria-label="Top three tomorrow: ${esc(t.text)}">${three.has(t.id) ? '★' : '☆'}</button></li>`).join('')}</ul>` : '<p>Everything is done. Rest well.</p>'}
    <form class="add" data-f="closeDay"><input name="text" id="close-in" placeholder="Something new for tomorrow (optional)" aria-label="New for tomorrow" maxlength="200"><button class="btn sm">Close the day</button></form>`;
};
A.closeDay = () => { const l = openToday(); move = new Set(l.map(t => t.id)); three = new Set(l.filter(t => t.p).map(t => t.id).slice(0, 3)); P.modal(closeView, 'Close the day'); };
C.closeMove = el => { el.checked ? move.add(el.dataset.id) : move.delete(el.dataset.id); };
A.closeStar = el => {
  const id = el.dataset.id;
  if (three.has(id)) three.delete(id); else if (three.size < 3) { three.add(id); move.add(id); } else return P.toast('Three is the magic number.');
  P.drawModal();
};
F.closeDay = (f, v) => {
  const d = today(), next = addDays(d, 1), going = openToday().filter(t => move.has(t.id));
  going.forEach(t => { P.addTask(next, Object.assign({}, t, {p:three.has(t.id)})); });
  if (going.length) P.editDay(d, r => { r.tasks = r.tasks.filter(t => !move.has(t.id)); });
  if (v.text.trim()) P.addTask(next, {text:v.text.trim(), area:'me', p:three.size < 3});
  P.close(); P.shimmer(); P.toast('Day closed. See you tomorrow.', null, 'gold');
};

/* ---------- focus timer ---------- */
let focusTick = 0;
A.focus = el => {
  const task = (P.day(today()).tasks || []).find(t => t.id === el.dataset.id); if (!task) return;
  const end = Date.now() + 25 * 60000;
  clearInterval(focusTick);
  P.modal(() => `<div class="center"><h2>Focus on <em>one thing</em></h2><p>${esc(task.text)}</p><div class="breath" aria-hidden="true"></div><p class="dotnum" id="focus-t" role="timer"></p><button class="btn soft mt" data-a="close">Stop</button></div>`, 'Focus timer');
  const tick = () => {
    const out = $('#modal #focus-t'); if (!out) return clearInterval(focusTick);
    const left = Math.max(0, Math.round((end - Date.now()) / 1000));
    out.textContent = pad(Math.floor(left / 60)) + ':' + pad(left % 60);
    if (!left) { clearInterval(focusTick); P.toast('Twenty five minutes done.', null, 'gold'); }
  };
  tick(); focusTick = setInterval(tick, 1000);
};

/* ---------- wallpaper: the device frame changes shape ---------- */
let frameFrom = null;
const pickFormat = A.wpFormat;
A.wpFormat = el => {
  const old = $('#modal .device'); frameFrom = old && old.getBoundingClientRect();
  pickFormat(el);
  const now2 = $('#modal .device'); if (!now2 || !frameFrom || P.calm()) return;
  const b = now2.getBoundingClientRect();
  now2.animate([{transform:`scale(${frameFrom.width / b.width},${frameFrom.height / b.height})`}, {transform:'none'}], {duration:420, easing:EASE});
  $('#wp').animate([{opacity:0, transform:'scale(.94)'}, {opacity:1, transform:'none'}], {duration:420, delay:120, easing:EASE, fill:'backwards'});
};
