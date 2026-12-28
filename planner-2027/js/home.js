'use strict';
/* ---- the opening wheel ---- */
const SLICES = [
  ['journal','Journal','book','vision-manifest', () => { const n = (P.day(today()).gratitude || []).length; return n ? n + ' today' : 'a fresh page'; }],
  ['vision','Vision','frames','vision-board', () => { const n = (P.get('board').items || []).filter(i => i.type === 'photo').length; return n ? n + ' photos' : 'add photos'; }],
  ['today','Today','sun','today', () => { const t = P.day(today()).tasks || [], left = t.filter(x => !x.done).length; return t.length ? (left ? left + ' left' : 'all done') : 'plan it'; }],
  ['habits','Habits','flame','glow-habits', () => { const s = P.get('settings'), all = [...s.morning, ...s.evening], done = P.day(today()).rituals || {}; return all.filter(r => done[r.id]).length + '/' + all.length; }],
  ['goals','Goals','star','vision-goals', () => { const g = P.get('goals').list; return g.length ? Math.round(g.reduce((n, x) => n + P.progress(x), 0) / g.length * 100) + '%' : 'dream one'; }],
  ['todo','To-do','heart','plan-month', () => { const n = Object.entries(P.days()).filter(([d]) => d >= today()).reduce((t, [, r]) => t + (r.tasks || []).filter(x => !x.done).length, 0) + P.get('plan').inbox.length; return n ? n + ' open' : 'clear'; }]
];
const FILLS = [['#FFE3EE','#F9C4D9','#4A1230'], ['#F8A8C6','#E5729F','#2F0A1F'], ['#C9285F','#8E0F40','#fff'], ['#FBEFE6','#F4D5DD','#4A1230'], ['#CDBDF5','#A68FE6','#2A1250'], ['#7A1B48','#4A1230','#fff']];

function dial() {
  const pt = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return `${(300 + r * Math.cos(a)).toFixed(1)} ${(300 + r * Math.sin(a)).toFixed(1)}`; };
  return `<svg viewBox="0 0 600 600" role="group" aria-label="Your year, six places to open">
  <defs>${FILLS.map(([a, b], i) => `<linearGradient id="sl${i}" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('')}<linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  ${SLICES.map(([id, name, ic, to, status], i) => {
    const a0 = i * 60 - 30 + 1.3, a1 = (i + 1) * 60 - 30 - 1.3, mid = i * 60, st = status();
    const path = `M${pt(292, a0)}A292 292 0 0 1 ${pt(292, a1)}L${pt(116, a1 - 1.6)}A116 116 0 0 0 ${pt(116, a0 + 1.6)}Z`;
    const [tx, ty] = pt(206, mid).split(' ').map(Number), ink = FILLS[i][2];
    return `<g class="slice" role="button" tabindex="0" data-a="slice" data-i="${i}" data-k="slice-${id}" aria-label="${name}: ${st}"><g class="face">
      <path class="edge" d="${path}" fill="url(#sl${i})" stroke="rgba(255,255,255,.85)" stroke-width="1.5"/>
      <path d="M${pt(284, a0 + 3)}A284 284 0 0 1 ${pt(284, a1 - 3)}L${pt(246, a1 - 8)}A246 246 0 0 0 ${pt(246, a0 + 8)}Z" fill="url(#shine)" opacity="${i === 2 || i === 5 ? .3 : .55}" style="pointer-events:none"/>
      <g transform="translate(${tx - 23} ${ty - 56}) scale(1.45)" style="pointer-events:none"><path d="${PATHS[ic]}" fill="url(#gl)" stroke="#fff" stroke-width=".35" fill-rule="evenodd"/><ellipse cx="11" cy="9.5" rx="4" ry="2" transform="rotate(-32 11 9.5)" fill="#fff" opacity=".6"/></g>
      <text x="${tx}" y="${ty + 21}" style="font:italic 400 35px var(--serif);fill:${ink}">${name}</text>
      <text x="${tx}" y="${ty + 47}" style="font:700 19px var(--sans);fill:${ink}">${esc(st)}</text></g></g>`;
  }).join('')}</svg>`;
}

V.home = {
  title:'Home', icon:'heart',
  render() {
    const s = P.get('settings'), h = now().getHours(), cd = countdown();
    const focus = s.sentence || (P.get('goals').list[0] || {}).title || 'Choose what matters';
    return `<div class="home"><h1>${h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}, ${esc(s.name)}.<br>Your <em>2027</em></h1>
      <div class="dial">${dial()}<div class="hub"><em>${esc(s.word)}</em><span>${focus.length > 54 ? esc(focus.slice(0, 52)) + '…' : esc(focus)}</span></div></div>
      <button class="btn" data-a="go" data-to="today">Open today</button><p class="mt">${cd.n} ${cd.label}${s.wordExample ? ' <span class="tag ex">example word</span>' : ''}</p></div>`;
  },
  mount(root) {
    if (!P.homeEntering) return;
    P.homeEntering = false;
    const full = P.firstToday('wheel');
    P.stagger($$('.slice', root), [{opacity:0, transform:'rotate(-24deg) scale(.82)'}, {opacity:1, transform:'none'}], {duration:full ? 620 : 300, easing:SPRING}, full ? 80 : 30);
    P.anim($('.hub', root), [{opacity:0, transform:'translate(-50%,-50%) scale(.7)'}, {opacity:1, transform:'translate(-50%,-50%) scale(1)'}], {duration:500, delay:full ? 420 : 100, easing:SPRING});
  }
};
/* the chosen slice lifts and becomes the next screen */
A.slice = el => {
  const to = SLICES[+el.dataset.i][3];
  if (P.calm()) return P.go(to);
  const a = el.animate([{transform:'scale(1)', opacity:1}, {transform:'scale(1.55)', opacity:0}], {duration:360, easing:EASE, fill:'forwards'});
  $$('.slice, .hub').filter(x => x !== el).forEach(x => x.animate([{opacity:1}, {opacity:0}], {duration:260, fill:'forwards'}));
  a.onfinish = () => P.go(to);
};
