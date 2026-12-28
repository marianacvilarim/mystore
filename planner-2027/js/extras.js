'use strict';
/* ---------- quiet corner: nothing here is counted ---------- */
P.sections.quiet = {
  render() {
    const thanks = Object.entries(P.days()).flatMap(([d, r]) => (r.gratitude || []).map((t, i) => ({d, t, i}))).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 12);
    return `<div class="head"><div><h1>Quiet <em>corner</em></h1></div></div>
    <section class="still"><img alt="" src="${P.photoURL(P.dailyPhoto(today()).src)}">
      <div class="panel"><h2>Be <em>still</em></h2><div class="row">${[3, 5, 10].map(n => `<button class="btn soft" data-a="still" data-v="${n}">${n} min</button>`).join('')}</div></div></section>
    <div class="grid g2">
      <div class="card"><h2>Thank you <em>for</em></h2><form class="add" data-f="thanks"><input name="text" id="thanks-in" placeholder="One true thing from today" aria-label="Thank you for" required maxlength="200"><button class="btn sm">Keep</button></form>
        <ul class="list">${thanks.map(x => `<li class="item"><span class="txt">${esc(x.t)}<br><span class="small muted">${fmt(x.d, {month:'long', day:'numeric'})}</span></span></li>`).join('')}</ul></div>
      <div class="card"><h2>Reflection</h2><textarea id="reflect" data-c="reflect" rows="7" aria-label="Prayer, reading or reflection" placeholder="A prayer, a line you read, whatever is on your heart">${esc(P.get('manifest').reflection || '')}</textarea></div>
    </div>`;
  }
};
V.vision.tabs.splice(V.vision.tabs.findIndex(t => t[0] === 'letters'), 0, ['quiet', 'Quiet corner']);
F.thanks = (f, v) => { P.editDay(today(), r => (r.gratitude || (r.gratitude = [])).push(v.text.trim())); P.refresh(); };
C.reflect = el => { P.get('manifest').reflection = el.value; P.save('manifest'); };
let stillTimer = 0;
A.still = el => {
  clearTimeout(stillTimer);
  let over = false;
  P.modal(() => `<div class="center"><h2>${over ? 'Come back <em>gently</em>' : 'Be <em>still</em>'}</h2>${over ? '<button class="btn mt" data-a="close">Done</button>' : '<div class="breath" aria-hidden="true"></div>'}</div>`, 'Be still');
  stillTimer = setTimeout(() => { if ($('#modal .breath')) { over = true; P.drawModal(); } }, +el.dataset.v * 60000);
};

/* ---------- tell me your day ---------- */
let draft = [], heard = '';
const KINDS = {event:'Event', task:'Task', note:'Note'};
P.understand = text => text.split(/\n|;|\.(?=\s|$)|,?\s+then\s+/i).map(s => s.trim()).filter(Boolean).map(line => {
  const noted = /^(note|remember|idea)\b:?\s*/i;
  if (noted.test(line)) return {kind:'note', text:line.replace(noted, '') || line, date:today(), time:''};
  const p = P.parseEvent(line);
  const kind = p.repeat || (p.dated && p.date !== today()) ? 'event' : 'task';
  return {kind, text:p.title, date:p.date, time:p.time, repeat:p.repeat, raw:line};
});
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
const tellView = () => draft.length
  ? `<h2>What I <em>understood</em></h2><ul class="list">${draft.map((x, i) => `<li class="item" style="flex-wrap:wrap"><span class="txt" style="flex:1 1 180px"><b>${esc(x.text)}</b><br><span class="small muted">${x.kind === 'note' ? 'Kept in your inbox' : fmt(x.date, {weekday:'short', month:'short', day:'numeric'}) + (x.time ? ' at ' + x.time : '') + (x.repeat ? ', repeats ' + x.repeat : '')}</span></span>
      <select data-c="tellKind" data-i="${i}" aria-label="Save ${esc(x.text)} as" style="width:auto">${Object.entries(KINDS).map(([k, n]) => `<option value="${k}"${k === x.kind ? ' selected' : ''}>${n}</option>`).join('')}</select><button class="icbtn" data-a="tellDrop" data-i="${i}" aria-label="Leave out ${esc(x.text)}">✕</button></li>`).join('')}</ul>
    <div class="row mt"><button class="btn" data-a="tellSave">Save all</button><button class="btn soft" data-a="tellBack">Edit my words</button></div>`
  : `<h2>Tell me your <em>day</em></h2><form data-f="tell"><textarea name="text" id="tell-in" rows="5" aria-label="Your day, in your own words" placeholder="Pilates at 8am. Send the client render. Dentist Tuesday 4pm. Note: new sticker idea" required>${esc(heard)}</textarea>
      <div class="row mt"><button class="btn">Show me</button>${Speech ? '<button type="button" class="btn soft" data-a="dictate">Dictate</button>' : ''}</div></form>`;
A.tell = () => { draft = []; P.modal(tellView, 'Tell me your day'); };
F.tell = (f, v) => { heard = v.text; draft = P.understand(v.text); P.drawModal(); };
C.tellKind = el => { draft[+el.dataset.i].kind = el.value; };
A.tellDrop = el => { draft.splice(+el.dataset.i, 1); P.drawModal(); };
A.tellBack = () => { draft = []; P.drawModal(); };
A.tellSave = () => {
  draft.forEach(x => {
    if (x.kind === 'note') P.get('plan').inbox.unshift({id:uid(), text:x.text, note:true});
    else if (x.kind === 'task') P.addTask(x.date, {text:x.text, time:x.time, area:'me'});
    else P.get('plan').events.push({id:uid(), area:'me', title:x.text, date:x.date, time:x.time, repeat:x.repeat || null});
  });
  P.save('plan'); draft = []; heard = ''; P.close(); P.toast('Saved to your planner.');
};
A.dictate = () => {
  const r = new Speech(), box = $('#tell-in'); r.lang = 'en-US';
  r.onresult = e => { box.value = (box.value ? box.value.replace(/\.?\s*$/, '. ') : '') + e.results[0][0].transcript; };
  r.onerror = () => P.toast('Dictation is not available here. Type instead.');
  try { r.start(); } catch (e) { r.onerror(); }
};
