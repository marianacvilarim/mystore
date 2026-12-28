'use strict';
/* ---------- manifestation cinema: the year plays like a short film ---------- */
let film = null;
const filmLines = () => {
  const s = P.get('settings'), aff = Object.values(P.get('manifest').aff).flat(), goals = P.get('goals').list.slice(0, 3);
  const lines = [...goals.map(g => ({text:g.title, note:g.why || 'I am building this'})), ...aff.slice(0, 5).map(t => ({text:t, note:'I say it out loud'}))];
  return lines.length ? lines : [{text:'I am here, and that is a start.', note:s.word}];
};
const filmPhotos = () => {
  const own = (P.get('board').items || []).filter(i => i.type !== 'note' && i.src).map(i => i.src);
  const list = own.slice(0, 12);
  for (let n = 1; list.length < 9; n++) if (!list.includes('art:' + n)) list.push('art:' + n);
  return list.map(id => P.photoURL(id)).filter(Boolean);
};
const run = (el, frames, o) => el.animate(P.calm() ? [{opacity:0}, {opacity:1}] : frames, Object.assign({easing:EASE, fill:'both'}, o));

/* opening: scattered pictures fly in and settle around the title */
function gather(stage, photos) {
  const spots = [[2,4,-7],[26,-2,4],[52,3,-3],[77,0,6],[-4,36,5],[81,33,-5],[1,69,-4],[25,74,6],[53,71,-6],[78,68,4],[14,21,-2],[66,19,3]];
  stage.innerHTML = photos.slice(0, spots.length).map((u, i) => `<img class="flyer" alt="" src="${u}" style="left:${spots[i][0]}%;top:${spots[i][1]}%;--r:${spots[i][2]}deg">`).join('') +
    `<div class="film-title"><h2>${esc(P.get('settings').name)}, this is your <em>2027</em></h2><p>Make room for what matters.</p></div>`;
  $$('.flyer', stage).forEach((el, i) => {
    const r = spots[i % spots.length][2], a = i * 2.4;
    run(el, [{opacity:0, transform:`translate(${Math.cos(a) * 45}vw,${Math.sin(a) * 45}vh) scale(2.1) rotate(${r * 5}deg)`, filter:'blur(14px)'}, {opacity:1, transform:`rotate(${r}deg)`, filter:'blur(0px)'}], {duration:1500, delay:i * 90});
  });
  run($('.film-title', stage), [{opacity:0, transform:'translate(-50%,-50%) scale(.9)', filter:'blur(8px)'}, {opacity:1, transform:'translate(-50%,-50%) scale(1)', filter:'blur(0px)'}], {duration:900, delay:900});
  return 4600;
}
/* each line gets its own picture, drifting slowly */
function scene(stage, url, line, i) {
  const el = document.createElement('div'); el.className = 'film-scene';
  el.innerHTML = `<img class="film-back" alt="" src="${url}"><img class="film-pic" alt="" src="${url}"><div class="film-words"><h2>${esc(line.text)}</h2><p>${esc(line.note)}</p></div>`;
  stage.append(el);
  run(el, [{opacity:0}, {opacity:1}], {duration:900, easing:'ease'});
  const pan = i % 2 ? -2.5 : 2.5;
  run($('.film-pic', el), [{transform:`scale(1.02) translateX(${-pan}%)`}, {transform:`scale(1.12) translateX(${pan}%)`}], {duration:5600, easing:'linear'});
  $$('.film-words > *', el).forEach((w, n) => run(w, [{opacity:0, transform:'translateY(22px)', filter:'blur(6px)'}, {opacity:1, transform:'none', filter:'blur(0px)'}], {duration:800, delay:500 + n * 260}));
  setTimeout(() => { const all = $$('.film-scene', stage); all.slice(0, -2).forEach(x => x.remove()); }, 1000);
  return 4800;
}
function ending(stage) {
  stage.innerHTML = `<div class="film-end"><h2>${esc(P.get('settings').word)}</h2><p>That is your word. Go and live it.</p><div class="row"><button class="btn" data-a="filmAgain">Play again</button><button class="btn soft" data-a="filmEnd">Back to my planner</button></div></div>`;
  run($('.film-end', stage), [{opacity:0, transform:'scale(.92)', filter:'blur(10px)'}, {opacity:1, transform:'none', filter:'blur(0px)'}], {duration:1200});
  $('.film-end .btn', stage).focus();
}
function step() {
  if (!film) return;
  clearTimeout(film.timer);
  const stage = $('#cinema .stagefilm');
  if (film.at >= film.lines.length) { $('#cinema .film-controls').hidden = true; return ending(stage); }
  let ms;
  if (film.at < 0) ms = gather(stage, film.photos);
  else {
    if (film.at === 0) setTimeout(() => $$('.flyer, .film-title', stage).forEach(x => x.remove()), 950);
    ms = scene(stage, film.photos[film.at % film.photos.length], film.lines[film.at], film.at);
  }
  $('#cinema .film-bar i').style.width = (Math.max(0, film.at + 1) / film.lines.length * 100) + '%';
  film.at++; film.left = ms; film.since = Date.now();
  if (!film.paused) film.timer = setTimeout(step, ms);
}
function pause(on) {
  if (!film) return;
  film.paused = on;
  $('#cinema').getAnimations({subtree:true}).forEach(a => on ? a.pause() : a.play());
  clearTimeout(film.timer);
  if (on) film.left = Math.max(400, film.left - (Date.now() - film.since));
  else { film.since = Date.now(); film.timer = setTimeout(step, film.left); }
  const b = $('#cinema [data-a=filmPause]'); b.textContent = on ? 'Play' : 'Pause'; b.setAttribute('aria-pressed', on);
}
const endFilm = () => {
  if (!film) return;
  clearTimeout(film.timer); const back = film.back; film = null;
  const box = $('#cinema'); box.getAnimations({subtree:true}).forEach(a => a.pause()); P.leave(box, [{opacity:1}, {opacity:0}], {duration:240}); document.body.classList.remove('playing');
  if (back && back.isConnected) back.focus();
};
A.cinema = () => {
  endFilm(); $$('body > [inert]').forEach(x => x.remove());
  const box = document.createElement('div'); box.id = 'cinema'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Play my 2027');
  box.innerHTML = `<div class="stagefilm" data-a="filmNext" aria-live="polite"></div><div class="film-bar" aria-hidden="true"><i></i></div>
    <div class="film-controls"><button class="btn soft sm" data-a="filmPause" aria-pressed="false">Pause</button><button class="btn soft sm" data-a="filmNext">Next</button><button class="btn soft sm" data-a="filmEnd">Close</button></div>`;
  document.body.append(box); document.body.classList.add('playing');
  film = {at:-1, lines:filmLines(), photos:filmPhotos(), paused:false, back:document.activeElement};
  $('[data-a=filmEnd]', box).focus();
  step();
};
A.filmAgain = () => { const back = film.back; A.cinema(); film.back = back; };
A.filmEnd = endFilm;
A.filmPause = () => pause(!film.paused);
A.filmNext = () => { if (!film || $('#cinema .film-end')) return; if (film.paused) pause(false); step(); };
document.addEventListener('keydown', e => {
  if (!film) return;
  if (e.key === 'Escape') { e.stopPropagation(); return endFilm(); }
  if (e.key === 'ArrowRight') return A.filmNext();
  if (e.key === 'Tab') {
    const f = $$('#cinema button').filter(b => b.offsetParent), i = f.indexOf(document.activeElement);
    e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
  }
}, true);
window.addEventListener('hashchange', endFilm);
