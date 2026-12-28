'use strict';
/* ---- the opening page: six places ---- */
const SLICES = [
  ['journal','Gratitude','book','vision-manifest', () => { const n = (P.day(today()).gratitude || []).length; return n ? n + ' today' : 'a fresh page'; }],
  ['vision','Vision','frames','vision-board', () => { const n = (P.get('board').items || []).filter(i => i.type === 'photo').length; return n ? n + ' photos' : 'add photos'; }],
  ['today','Today','sun','today', () => { const t = P.day(today()).tasks || [], left = t.filter(x => !x.done).length; return t.length ? (left ? left + ' left' : 'all done') : 'plan it'; }],
  ['habits','Habits','flame','glow-habits', () => { const s = P.get('settings'), all = [...s.morning, ...s.evening], done = P.day(today()).rituals || {}; return all.filter(r => done[r.id]).length + '/' + all.length; }],
  ['goals','Goals','star','vision-goals', () => { const g = P.get('goals').list; return g.length ? Math.round(g.reduce((n, x) => n + P.progress(x), 0) / g.length * 100) + '%' : 'dream one'; }],
  ['todo','To-do','heart','plan-week', () => { const n = Object.entries(P.days()).filter(([d]) => d >= today()).reduce((t, [, r]) => t + (r.tasks || []).filter(x => !x.done).length, 0) + P.get('plan').inbox.length; return n ? n + ' open' : 'clear'; }]
];
V.home = {
  title:'Home', icon:'heart',
  render() {
    const s = P.get('settings'), cd = countdown();
    const focus = s.sentence || (P.get('goals').list[0] || {}).title || 'Choose what matters';
    const photo = (P.get('board').items || []).find(i => i.type !== 'note' && i.src);
    return `<div class="home"><header><h1>${fmt(today(), {month:'long', day:'numeric'})}</h1><p class="lede">${cd.n} ${cd.label}</p></header>
      <figure class="cover"><img src="${photo ? P.photoURL(photo.src) : P.artURL(1)}" alt="${photo ? 'A picture from your vision board' : ''}"><figcaption><b>${esc(s.word)}</b>${s.wordExample ? ' <span class="tag ex">example word</span>' : ''}<span>${esc(focus)}</span></figcaption></figure>
      <ul class="index">${SLICES.map(([id, name, ic, to, status]) => `<li><button data-a="go" data-to="${to}" data-k="slice-${id}">${icon(ic)}<span>${name}</span><small>${esc(status())}</small></button></li>`).join('')}</ul>
      <div class="row homeacts"><button class="btn" data-a="go" data-to="today">Open today</button><button class="btn soft" data-a="cinema">Play my 2027</button></div></div>`;
  },
  mount(root) {
    if (!P.homeEntering) return;
    P.homeEntering = false;
    P.stagger($$('.cover, .index li', root), null, {duration:260}, 35);
  }
};
