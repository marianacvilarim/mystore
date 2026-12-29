/* core: dates, state, saving, photos, shared UI */
'use strict';
const P = {};
const V = {};   // views
const A = {};   // click actions
const C = {};   // change actions
const F = {};   // form submits

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

/* ---------- dates ---------- */
const now = () => window.__NOW ? new Date(window.__NOW) : new Date();
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => iso(now());
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return iso(d); };
const diffDays = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const dayOfYear = s => diffDays(s.slice(0, 4) + '-01-01', s) + 1;
const monday = s => addDays(s, -((parseD(s).getDay() + 6) % 7));
const fmt = (s, o) => parseD(s).toLocaleDateString('en-US', o || {weekday:'long', month:'long', day:'numeric'});
const short = s => fmt(s, {month:'short', day:'numeric'});
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function countdown() {
  const t = today();
  if (t < '2027-01-01') { const n = diffDays(t, '2027-01-01'); return {n, label: n === 1 ? 'day until 2027' : 'days until 2027'}; }
  if (t <= '2027-12-31') { const n = diffDays(t, '2027-12-31'); return {n, label: n === 1 ? 'day left in 2027' : 'days left in 2027'}; }
  return {n: 0, label: '2027 is complete'};
}

/* ---------- areas & icons ---------- */
const AREAS = [
  ['business','Business','#68384F','star'], ['money','Money','#8E3A78','heart'], ['travel','Travel','#5A46B5','moon'],
  ['wellness','Wellness','#B52B62','drop'], ['home','Home','#A8485C','book'], ['spirituality','Spirituality','#7458BD','moon'],
  ['me','Me','#C8206B','bow'], ['relationships','Relationships','#B84A78','heart']
].map(([id, name, color, icon]) => ({id, name, color, icon}));
const area = id => AREAS.find(a => a.id === id) || AREAS[6];
const areaOptions = sel => AREAS.map(a => `<option value="${a.id}"${a.id === sel ? ' selected' : ''}>${a.name}</option>`).join('');

const PATHS = {
  bow:'M16 14C12 8 4 6 3.5 11S8 21 16 17c8 4 13 1 12.5-6S20 8 16 14Zm-2 4-5 10 4-1 2 3 2-11Zm4 0 5 10-4-1-2 3-2-11Z',
  heart:'M16 28S3 20.5 3 11.5C3 7 6.2 4 10 4c2.600 0 4.800 1.400 6 3.600C17.200 5.400 19.400 4 22 4c3.800 0 7 3 7 7.500C29 20.500 16 28 16 28Z',
  drop:'M16 2.500C16 2.500 6 14 6 20a10 10 0 0 0 20 0C26 14 16 2.500 16 2.500Z',
  moon:'M20 3A13 13 0 1 0 29 22 11 11 0 0 1 20 3Z',
  star:'M16 2.500l4 8.700 9.500 1.100-7 6.500 1.900 9.400L16 23.400l-8.400 4.800 1.900-9.400-7-6.500 9.500-1.100Z',
  lipstick:'M11 16V6l10-4v14Zm-2 1h14v4H9Zm1 5h12v8H10Z',
  flame:'M17 2c1 6 9 9 9 18a10 10 0 0 1-20 0c0-4 2-7 4-9 0 3 1 4.500 3 5C11 10 14 5 17 2Z',
  book:'M4 6c5-2 9-1 11.200 1.500V28C13 26 9 25 4 26.500Zm24 0c-5-2-9-1-11.200 1.500V28c2.200-2 6.200-3 11.200-1.500Z',
  sun:'M16 9a7 7 0 1 1 0 14 7 7 0 0 1 0-14Zm-1.500-7h3v5h-3Zm0 23h3v5h-3ZM2 14.500h5v3H2Zm23 0h5v3h-5ZM5 7l2-2 4 4-2 2Zm16 16 2-2 4 4-2 2Zm4-18 2 2-4 4-2-2ZM9 21l2 2-4 4-2-2Z',
  frames:'M3 4h13v17H3Zm16 0h10v11H19ZM19 18h10v10H19ZM3 24h13v4H3Z',
  calendar:'M7 3h3v3h12V3h3v3h3v23H4V6h3Zm0 10v13h18V13Zm3 3h4v4h-4Zm8 0h4v4h-4Z',
  person:'M16 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14ZM3 29c1-7 6-10 13-10s12 3 13 10Z'
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="-1 -1 34 34" aria-hidden="true"><path d="${PATHS[n]}" fill-rule="evenodd"/></svg>`;

/* ---------- defaults (examples are flagged and editable) ---------- */
/* sections that start switched off; Me → Settings → What I see brings any of them back */
const EXTRAS = ['bingo','quiet','year','quarters','review','style','money','work','medals'];
const ex = o => Object.assign({example: true}, o);
function defaults(name) {
  if (name === 'settings') return {name:'Mari', word:'radiant', wordExample:true, sentence:'', theme:'gloss', look:5, waterGoal:8, readGoal:20, currency:'USD', hidden:[...EXTRAS], moneyGoal:10000, moneyGoalExample:true,
    spirituality:'gratitude, moon', glow:'skin, hair, style, energy, confidence, a beautiful home, organized money',
    morning:[{id:'m1',text:'Water before the phone'},{id:'m2',text:'Morning skincare and SPF'},{id:'m3',text:'Ten quiet minutes'}],
    evening:[{id:'e1',text:'Evening skincare'},{id:'e2',text:'Tidy one small corner'},{id:'e3',text:'Three good things from today'}]};
  if (name === 'goals') return {list:[
    ex({id:'g1',area:'business',title:'Launch a signature Etsy collection',why:'Work that is fully mine, earning while I sleep.',deadline:'2027-04-30',steps:[{id:'s1',text:'Sketch 10 product ideas'},{id:'s2',text:'Pick 5 and render mockups'},{id:'s3',text:'Write the listings'},{id:'s4',text:'Publish and share the launch'}]}),
    ex({id:'g2',area:'home',title:'Make my studio corner beautiful',why:'I create better in a room I love.',deadline:'2027-06-30',steps:[{id:'s5',text:'Collect three reference images'},{id:'s6',text:'Clear the desk and cables'},{id:'s7',text:'Choose one warm lamp'}]}),
    ex({id:'g3',area:'travel',title:'Take one slow trip by the sea',why:'New light, new ideas, real rest.',deadline:'2027-09-30',steps:[{id:'s8',text:'Choose the place'},{id:'s9',text:'Open a travel jar'},{id:'s10',text:'Book the dates'}]})]};
  if (name === 'board') return {items:null};
  if (name === 'plan') return {events:[], inbox:[], quarters:{}, reviews:{}};
  if (name === 'manifest') return {aff:{
    business:['My studio attracts clients who value my craft.'], money:['I handle my money with calm and clarity.'], travel:['I make room to see beautiful places.'],
    wellness:['I have energy because I look after it.'], home:['My home feels like a deep breath.'], spirituality:['I notice how much is already good.'],
    me:['I am allowed to shine at my own pace.'], relationships:['I give and receive love with ease.']}, intention:'', scripts:[], wins:[], moon:{}};
  if (name === 'letters') return {list:[]};
  if (name === 'bingo') return {photo:null, cells:['Launch something new','Watch a sunrise','Read 3 books','Take a solo date','Frame a photo I love',
    'Try a new class','Cook for people I love','A screen-free Sunday','Buy fresh flowers','Finish a 3D personal piece',
    'Declutter my wardrobe','Write to future me','I began','Visit a new city','Fill one savings jar',
    'Raise my prices','Swim in the sea','Get a great haircut','A week of early nights','Say no without guilt',
    'Start a film journal','Celebrate a client win','Plant something','Dance all night','Make my bed for 30 days'].map((t, i) => ({text:t, done:i === 12}))};
  if (name === 'glow') return {care:[
      {id:'c1',name:'Morning skincare',every:1},{id:'c2',name:'Evening skincare',every:1},{id:'c3',name:'Hair mask',every:7},{id:'c4',name:'Nails',every:14},{id:'c5',name:'Brows',every:28}],
    counters:[], outfits:[], wishlist:[], entries:[], bills:[], jars:[ex({id:'j1',name:'Sea trip',target:2000,saved:0})],
    projects:[ex({id:'p1',name:'Brand refresh',client:'Example client',next:'Send first moodboard',value:1200,status:'active'})], revenueGoal:3000, challenge:{start:null,done:{}}, cycle:{on:false,starts:[]}};
  if (name === 'me') return {wheel:{}, medals:{}};
  return {};  // days-YYYY-MM
}

/* ---------- storage ---------- */
const S = {}, T = {};
P.get = name => S[name] || (S[name] = defaults(name));
let DB = null, COL = null, ASSETS = null, DL = null, IDB = null;
P.mode = 'loading';
const localURLs = {};

function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('planner2027', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('photos'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
const idbReq = (store, mode, fn) => new Promise((res, rej) => {
  const tx = IDB.transaction(store, mode), q = fn(tx.objectStore(store));
  tx.oncomplete = () => res(q.result); tx.onerror = () => rej(tx.error);
});

const dirty = new Set(), writing = new Set();
let timer = 0, savedTimer = 0;
P.save = name => {
  if (P.mode === 'loading') return;
  T[name] = Math.max(Date.now(), (T[name] || 0) + 1);
  dirty.add(name);
  if (P.mode === 'cloud') { try { localStorage.setItem('p27:' + name, JSON.stringify({t:T[name], v:S[name]})); } catch (e) {} }
  clearTimeout(timer); timer = setTimeout(P.flush, 500);
};
P.flush = async () => {
  clearTimeout(timer);
  await Promise.all([...dirty].filter(n => !writing.has(n)).map(async name => {
    dirty.delete(name); writing.add(name);
    const t = T[name], body = {t, v: clone(S[name])};
    try {
      if (P.mode === 'cloud') await COL.doc(name).set(body);
      else if (IDB) await idbReq('docs', 'readwrite', s => s.put(body, name));
      else throw new Error('no storage');
      if (T[name] === t) { try { localStorage.removeItem('p27:' + name); } catch (e) {} }
      const el = $('#saved'); el.classList.add('on'); clearTimeout(savedTimer); savedTimer = setTimeout(() => el.classList.remove('on'), 1200);
    } catch (e) {
      dirty.add(name);
      P.toast(e && e.code === 'quota_exceeded' ? 'Storage is full. Export a backup in Me → Settings.' : 'Not saved yet. Trying again shortly.');
      clearTimeout(timer); timer = setTimeout(P.flush, 8000);
    } finally { writing.delete(name); }
  }));
  if (dirty.size && !timer) timer = setTimeout(P.flush, 500);
};
document.addEventListener('visibilitychange', () => { if (document.hidden) P.flush(); });

async function startLocal() {
  P.mode = 'local';
  try {
    IDB = await idb();
    const keys = await idbReq('docs', 'readonly', s => s.getAllKeys());
    for (const k of keys) { const d = await idbReq('docs', 'readonly', s => s.get(k)); S[k] = d.v; T[k] = d.t; }
  } catch (e) { IDB = null; }
  await loadLocalPhotos();
}
async function loadLocalPhotos() {
  try {
    IDB = IDB || await idb();
    for (const k of await idbReq('photos', 'readonly', s => s.getAllKeys()))
      localURLs[k] = URL.createObjectURL(await idbReq('photos', 'readonly', s => s.get(k)));
  } catch (e) {}
}
P.load = async onSlow => {
  let user = null;
  if (window.claude && window.claude.use) {
    const get = n => window.claude.use(n).catch(() => null);
    [DB, user, ASSETS, DL] = await Promise.all([get('db'), get('user'), get('assets'), get('downloads')]);
  }
  const id = DB && user ? await user.id().catch(() => null) : null;
  if (!id) return startLocal();
  await loadLocalPhotos();
  COL = DB.collection('data/users/' + id);
  await new Promise(resolve => {
    let ready = false;
    const slow = setTimeout(onSlow, 10000);
    COL.onSnapshot(snap => {
      let changed = false;
      for (const d of snap.docs) {
        const b = d.data();
        if (b && b.v && b.t > (T[d.id] || 0) && !dirty.has(d.id)) { S[d.id] = clone(b.v); T[d.id] = b.t; changed = true; }
      }
      if (!ready && !(snap.metadata && snap.metadata.fromCache)) {
        ready = true; clearTimeout(slow); P.mode = 'cloud';
        // changes made on this device that never reached the cloud
        try { for (const k of Object.keys(localStorage)) if (k.startsWith('p27:')) {
          const n = k.slice(4), b = JSON.parse(localStorage.getItem(k));
          if (b.t > (T[n] || 0)) { S[n] = b.v; T[n] = b.t; dirty.add(n); } else localStorage.removeItem(k);
        } } catch (e) {}
        if (dirty.size) P.flush();
        resolve();
      } else if (ready && changed) P.refresh(true);
    }, err => { clearTimeout(slow); P.fail = err; if (!ready) startLocal().then(resolve); else P.toast('Lost the connection to your planner. Reload to continue.'); });
  });
};

/* ---------- photos ---------- */
P.photoURL = id => !id ? '' : id.startsWith('local:') ? (localURLs[id] || '') : id.startsWith('art:') ? P.artURL(+id.slice(4)) : '/_blob/' + id;
P.photoBlob = async id => {
  if (id.startsWith('local:')) return idbReq('photos', 'readonly', s => s.get(id));
  const r = await fetch('/_blob/' + id); if (!r.ok) throw new Error('missing photo'); return r.blob();
};
P.resize = async (file, max = 1600) => {
  let bmp;
  try { bmp = await createImageBitmap(file, {imageOrientation:'from-image'}); }
  catch (e) { throw new Error('That file is not a photo I can open. Try JPG or PNG.'); }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#FBF7F6'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .86));
  return {blob, ratio: c.width / c.height};
};
P.storeBlob = async blob => {
  if (ASSETS && P.mode === 'cloud') {
    try { return (await ASSETS.upload(blob)).id; }
    catch (e) { P.toast('Cloud photo storage said no. This photo stays on this device.'); }
  }
  IDB = IDB || await idb();
  const id = 'local:' + uid();
  await idbReq('photos', 'readwrite', s => s.put(blob, id));
  localURLs[id] = URL.createObjectURL(blob);
  return id;
};
P.addPhoto = async file => { const {blob, ratio} = await P.resize(file); return {src: await P.storeBlob(blob), ratio}; };
P.pickFiles = (multiple, cb, accept = 'image/*') => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multiple; i.hidden = true; i.id = 'picker';
  const old = $('#picker'); if (old) old.remove();
  i.onchange = () => { const f = [...i.files]; i.remove(); if (f.length) Promise.resolve(cb(f)).catch(e => P.toast(e.message || 'That did not work.')); };
  document.body.append(i); i.click();
};

/* ---------- abstract art made in code ---------- */
function rng(seed) { let a = seed * 9973 + 7; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
P.rng = rng;
/* six soft scenes, painted in code: sunset sea, moon hills, arched window, peonies, city dusk, silk */
const SKIES = [['#F7B7A3','#E986A8','#8B3A6B'],['#B8A4E8','#7D5BA6','#331F4D'],['#FFE1D2','#F2A9BC','#A9496F'],['#FBE4E8','#E9A9BE','#8F3458'],['#F6C6A8','#B9577F','#3A1738'],['#F8D5DE','#C06C8C','#5E2344']];
const artCache = {};
const PAINT = [
  (x, r) => { orb(x, 150 + r() * 300, 390, 90, '#FFF1D6'); x.fillStyle = 'rgba(110,40,90,.62)'; x.fillRect(0, 450, 600, 300);
    for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,${200 + r() * 40 | 0},200,${.15 + r() * .4})`; const y = 455 + r() * r() * 280, w = 20 + r() * 110; x.fillRect(300 - w / 2 + (r() - .5) * (y - 420), y, w, 3); } },
  (x, r) => { for (let i = 0; i < 90; i++) orb(x, r() * 600, r() * 420, 1 + r() * 1.6, '#FFF', 0); orb(x, 420, 180, 62, '#FFF6E8'); ['rgba(150,110,190,.75)','rgba(104,68,142,.85)','#2C1842'].forEach((c, i) => hill(x, r, 470 + i * 85, c)); },
  (x, r) => { x.save(); arch(x, 120, 110, 360, 520); x.clip(); const g = x.createLinearGradient(0, 110, 0, 630); g.addColorStop(0, '#A9C4EC'); g.addColorStop(.6, '#F7C3C9'); g.addColorStop(1, '#FBE3C8'); x.fillStyle = g; x.fillRect(120, 110, 360, 520); orb(x, 300, 430, 60, '#FFF4DC'); hill(x, r, 540, '#B26486'); x.restore();
    x.strokeStyle = '#FFF4EE'; x.lineWidth = 14; arch(x, 120, 110, 360, 520); x.stroke(); x.lineWidth = 6; x.beginPath(); x.moveTo(300, 110); x.lineTo(300, 630); x.moveTo(120, 370); x.lineTo(480, 370); x.stroke(); x.fillStyle = '#FFF4EE'; x.fillRect(90, 630, 420, 24); },
  (x, r) => { [[190,260,120],[410,400,140],[210,560,105]].forEach(([cx, cy, R], k) => { x.strokeStyle = '#4F6B4A'; x.lineWidth = 7; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + 40, cy + 160, 300, 760); x.stroke();
      for (let ring = 0; ring < 4; ring++) for (let i = 0; i < 9 - ring; i++) { const a = i / (9 - ring) * 6.283 + ring * .5 + r() * .2, d = R * (.62 - ring * .15); x.fillStyle = ['#F6C3D2','#EFA0BA','#E27FA2','#FBE0E7'][(ring + k) % 4]; x.beginPath(); x.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, R * (.5 - ring * .08), R * (.38 - ring * .06), a, 0, 6.3); x.fill(); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.stroke(); }
      orb(x, cx, cy, R * .11, '#F7D488'); }); },
  (x, r) => { orb(x, 430, 250, 56, '#FFE9C9'); for (let k = 0; k < 2; k++) for (let bx = -20; bx < 620;) { const w = 40 + r() * 70, h = 110 + r() * (k ? 180 : 300); x.fillStyle = k ? '#2B0F28' : 'rgba(92,36,76,.75)'; x.fillRect(bx, 750 - h, w, h);
      for (let wy = 765 - h; wy < 730; wy += 22) for (let wx = bx + 8; wx < bx + w - 10; wx += 16) if (r() > .72) { x.fillStyle = 'rgba(255,214,160,.85)'; x.fillRect(wx, wy, 6, 10); } bx += w + 4; } },
  (x, r) => { for (let i = 0; i < 26; i++) { const y = -80 + i * 34, g = x.createLinearGradient(0, y - 60, 0, y + 90); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,${225 + r() * 30 | 0},235,${.1 + r() * .35})`); g.addColorStop(1, 'rgba(90,20,60,.18)'); x.fillStyle = g; x.beginPath(); x.moveTo(-20, y); x.bezierCurveTo(160, y - 110 + r() * 60, 400, y + 150 - r() * 60, 620, y + 30); x.lineTo(620, y + 90); x.bezierCurveTo(400, y + 220, 160, y - 40, -20, y + 70); x.fill(); } }
];
function orb(x, cx, cy, rad, col, glow = 3) {
  if (glow) { const q = x.createRadialGradient(cx, cy, rad * .6, cx, cy, rad * glow); q.addColorStop(0, col + 'AA'.slice(0, col.length === 7 ? 2 : 0)); q.addColorStop(1, col.length === 7 ? col + '00' : 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(cx - rad * glow, cy - rad * glow, rad * glow * 2, rad * glow * 2); }
  x.fillStyle = col; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.fill();
}
function hill(x, r, y, col) { x.fillStyle = col; x.beginPath(); x.moveTo(0, 750); x.lineTo(0, y); x.bezierCurveTo(150, y - 60 - r() * 90, 260, y + 50, 400, y - 30 - r() * 60); x.quadraticCurveTo(520, y - 60, 600, y); x.lineTo(600, 750); x.fill(); }
function arch(x, l, t, w, h) { x.beginPath(); x.moveTo(l, t + h); x.lineTo(l, t + w / 2); x.arc(l + w / 2, t + w / 2, w / 2, Math.PI, 0); x.lineTo(l + w, t + h); x.closePath(); }
P.artURL = seed => {
  if (artCache[seed]) return artCache[seed];
  const c = document.createElement('canvas'); c.width = 600; c.height = 750;
  const x = c.getContext('2d'), r = rng(seed), k = (seed - 1 + 6000) % 6, p = SKIES[(k + (seed > 6 ? 3 : 0)) % 6];
  const g = x.createLinearGradient(0, 0, 0, 750); g.addColorStop(0, p[0]); g.addColorStop(.55, p[1]); g.addColorStop(1, p[2]); x.fillStyle = g; x.fillRect(0, 0, 600, 750);
  PAINT[k](x, r);
  for (let i = 0; i < 7000; i++) { x.fillStyle = r() > .5 ? 'rgba(255,255,255,.07)' : 'rgba(60,10,40,.06)'; x.fillRect(r() * 600, r() * 750, 2, 2); }
  return artCache[seed] = c.toDataURL('image/jpeg', .86);
};

/* ---------- days, goals, tasks, events ---------- */
P.day = d => { const m = P.get('days-' + d.slice(0, 7)); return m[d] || {}; };
P.editDay = (d, fn) => { const k = 'days-' + d.slice(0, 7), m = P.get(k); const rec = m[d] || (m[d] = {}); fn(rec); P.save(k); return rec; };
P.days = () => { const out = {}; Object.keys(S).filter(k => k.startsWith('days-')).forEach(k => Object.assign(out, S[k])); return out; };
P.goal = id => P.get('goals').list.find(g => g.id === id);
P.progress = g => g.steps.length ? g.steps.filter(s => s.done).length / g.steps.length : 0;
P.nextStep = g => g && g.steps.find(s => !s.done);
P.addTask = (d, task) => P.editDay(d, r => (r.tasks || (r.tasks = [])).push(Object.assign({id:uid(), done:false}, task)));
P.stepToDay = (goalId, stepId, d = today()) => {
  const g = P.goal(goalId), s = g && g.steps.find(x => x.id === stepId); if (!s) return;
  if ((P.day(d).tasks || []).some(t => t.stepId === stepId)) return P.toast('Already on your list for that day.');
  P.addTask(d, {text:s.text, goalId, stepId, area:g.area, done:!!s.done});
  const n = (P.day(d).tasks || []).filter(t => t.p).length;
  if (n < 3) P.editDay(d, r => { r.tasks[r.tasks.length - 1].p = true; });
  P.toast(d === today() ? 'Sent to Today.' : 'Added to ' + short(d) + '.');
};
P.setStep = (goalId, stepId, done) => {
  const g = P.goal(goalId), s = g && g.steps.find(x => x.id === stepId); if (!s) return;
  s.done = done; s.doneAt = done ? today() : null; P.save('goals');
  for (const k of Object.keys(S).filter(k => k.startsWith('days-'))) {
    let hit = false;
    Object.values(S[k]).forEach(r => (r.tasks || []).forEach(t => { if (t.stepId === stepId) { t.done = done; hit = true; } }));
    if (hit) P.save(k);
  }
  if (done && g.steps.every(x => x.done)) { P.shimmer(); P.toast('Goal complete: ' + g.title, null, 'gold'); }
};
P.justDone = null;
P.toggleTask = (d, id) => {
  const t = (P.day(d).tasks || []).find(x => x.id === id); if (!t) return;
  const done = !t.done; P.justDone = done ? id : null;
  P.editDay(d, () => { t.done = done; t.doneAt = done ? today() : null; });
  if (t.stepId) P.setStep(t.goalId, t.stepId, done);
};
P.occurs = (e, d) => {
  if ((e.skip || []).includes(d)) return false;
  if (!e.repeat) return e.date === d;
  if (d < e.date) return false;
  if (e.repeat === 'daily') return true;
  if (e.repeat === 'weekly') return diffDays(e.date, d) % 7 === 0;
  return e.date.slice(8) === d.slice(8);
};
P.eventsOn = d => P.get('plan').events.filter(e => P.occurs(e, d)).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
P.money = n => { const c = P.get('settings').currency; try { return new Intl.NumberFormat('en-US', {style:'currency', currency:c, maximumFractionDigits:2, minimumFractionDigits:0}).format(n || 0); } catch (e) { return c + ' ' + (n || 0); } };

/* ---------- UI helpers ---------- */
P.toast = (msg, undo, cls) => {
  const t = document.createElement('div'); t.className = 'toast ' + (cls || ''); t.setAttribute('role', 'status');
  const s = document.createElement('span'); s.textContent = msg; t.append(s);
  const gone = () => P.leave(t, [{opacity:1, transform:'none'}, {opacity:0, transform:'translateY(16px)'}]);
  if (undo) { const b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = () => { undo(); gone(); P.refresh(); }; t.append(b); }
  else t.style.paddingRight = '18px';
  const box = $('#toasts'); box.append(t); while (box.children.length > 2) box.firstChild.remove();
  setTimeout(gone, undo ? 8000 : 3200);
};
/* delete one item from a list, with undo */
P.remove = (doc, list, item, label = 'Deleted.') => {
  const i = list.indexOf(item); if (i < 0) return;
  list.splice(i, 1); P.save(doc);
  P.toast(label, () => { list.splice(i, 0, item); P.save(doc); });
};
P.shimmer = () => { const d = document.createElement('div'); d.className = 'shimmer'; document.body.append(d); setTimeout(() => d.remove(), 1000); };
let modalFn = null, modalReturn = null;
P.modal = (fn, label = 'Details') => { modalReturn = modalReturn || document.activeElement; modalFn = fn; P.drawModal(label); const f = $('#modal .sheet'); if (f) f.focus(); };
P.drawModal = label => {
  const box = $('#modal');
  if (!modalFn) { box.innerHTML = ''; return; }
  const old = $('.sheet', box), top = old ? old.scrollTop : 0, lab = label || (old && old.getAttribute('aria-label')) || 'Details';
  box.innerHTML = `<div class="veil" data-veil><div class="sheet" role="dialog" aria-modal="true" tabindex="-1" aria-label="${esc(lab)}"${old ? ' style="animation:none"' : ''}><div class="row between"><span></span><button class="icbtn" data-a="close" aria-label="Close">✕</button></div>${modalFn()}</div></div>`;
  if (old) { box.firstChild.style.animation = 'none'; $('.sheet', box).scrollTop = top; }
  if (!old && P.anim) { P.anim(box.firstChild, [{opacity:0}, {opacity:1}], {duration:250}); P.anim($('.sheet', box), [{opacity:0, transform:'translateY(26px) scale(.96)'}, {opacity:1, transform:'none'}], {duration:420}); }
  if (modalFn.mount) modalFn.mount(box);
};
const closeSheet = () => {
  const veil = $('#modal .veil'); if (!veil) return;
  veil.removeAttribute('data-veil'); veil.classList.add('leaving'); document.body.append(veil);
  const sheet = $('.sheet', veil); if (sheet && !P.byKey && !P.calm()) sheet.animate([{transform:'none'}, {transform:'translateY(18px) scale(.97)'}], {duration:180, easing:EASE, fill:'forwards'});
  P.leave(veil, [{opacity:1}, {opacity:0}]);
};
P.close = () => { modalFn = null; closeSheet(); $('#modal').innerHTML = ''; if (modalReturn && modalReturn.isConnected) modalReturn.focus(); modalReturn = null; P.refresh(); };
A.close = () => P.close();
P.save_file = async (filename, blob) => {
  try {
    if (DL) await DL.save({filename, data:blob});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.append(a); a.click(); a.remove(); }
    P.toast('Saved ' + filename);
  } catch (e) { P.toast(e && e.code === 'declined' ? 'Download cancelled.' : 'This view cannot save files. Open the planner on claude.ai.'); }
};
P.empty = (ic, title, text) => `<div class="empty">${icon(ic)}<b>${title}</b><span>${text}</span></div>`;
P.check = (on, action, data, label) => `<button class="check" data-a="${action}" ${data} aria-pressed="${!!on}" aria-label="${esc(label)}"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4.5 4.5L19 7.5"/></svg></i></button>`;

/* ---------- router ---------- */
const ORDER = ['today','vision','plan','glow','me'];
P.route = () => { const [v, t] = location.hash.slice(1).split('-'); const view = V[v] ? v : 'home'; const tabs = P.tabs(view); return {view, tab: tabs.some(x => x[0] === t) ? t : (tabs[0] || [''])[0]}; };
P.tabs = view => (V[view].tabs || []).filter(t => !P.get('settings').hidden.includes(t[0]) && (t[0] !== 'cycle' || P.get('glow').cycle.on));
function drawNav(view) {
  const nav = $('.nav');
  if (!nav.firstChild) nav.innerHTML = `<span class="navpill" aria-hidden="true"></span><button class="brand" data-a="go" data-to="home" aria-label="Opening wheel">2027</button>` + ORDER.filter(v => V[v]).map(v => `<button data-a="go" data-to="${v}" data-k="nav-${v}">${icon(V[v].icon)}<span>${V[v].title}</span></button>`).join('');
  $$('button[data-to]', nav).forEach(b => b.dataset.to === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const on = $('button[aria-current]:not(.brand)', nav), pill = $('.navpill', nav);
  pill.style.opacity = on ? 1 : 0;
  if (on) Object.assign(pill.style, {width:on.offsetWidth + 'px', height:on.offsetHeight + 'px', transform:`translate(${on.offsetLeft}px,${on.offsetTop}px)`});
}
P.edges = el => {
  const mark = () => { el.classList.toggle('more-l', el.scrollLeft > 4); el.classList.toggle('more-r', el.scrollLeft + el.clientWidth < el.scrollWidth - 4); };
  el.addEventListener('scroll', mark, {passive:true}); mark();
};
window.addEventListener('resize', () => { $$('.tabs, .board .tools').forEach(P.edges); });
window.addEventListener('resize', () => { if (P.mode !== 'loading') drawNav(P.route().view); });
P.go = hash => { if (location.hash === '#' + hash) P.refresh(); else location.hash = hash; };
A.go = el => P.go(el.dataset.to);
P.refresh = remote => {
  if (P.mode === 'loading') return;
  const act = document.activeElement;
  if (remote && act && /INPUT|TEXTAREA|SELECT/.test(act.tagName)) return;
  const {view, tab} = P.route(), def = V[view];
  const st = P.get('settings');
  document.body.dataset.theme = st.theme; document.body.dataset.accent = st.accent || 'rasp'; document.body.classList.toggle('calm', !!st.reduce);
  const key = act && (act.id || (act.dataset && act.dataset.k));
  const y = window.scrollY, tabsX = ($('.tabs') || {}).scrollLeft;
  drawNav(view);
  const tabs = P.tabs(view);
  const notice = P.mode === 'local' ? `<p class="notice">Your planner is being kept in this browser only, so it stays on this device. Export backups from Me → Settings.</p>` : '';
  $('#view').innerHTML = notice + (tabs.length > 1 ? `<div class="tabs" role="tablist">${tabs.map(t => `<button role="tab" data-a="go" data-to="${view}-${t[0]}" data-k="tab-${t[0]}" aria-selected="${t[0] === tab}">${t[1]}</button>`).join('')}</div>` : '') + def.render(tab);
  if ($('.tabs')) $('.tabs').scrollLeft = tabsX || 0;
  window.scrollTo(0, y);
  if (def.mount) def.mount($('#view'), tab);
  const sel = $('.tabs [aria-selected=true]'), bar = $('.tabs');
  if (sel && (sel.offsetLeft < bar.scrollLeft || sel.offsetLeft + sel.offsetWidth > bar.scrollLeft + bar.clientWidth)) bar.scrollLeft = sel.offsetLeft - 24;
  $$('.tabs, .board .tools').forEach(P.edges);
  if (P.countUp) P.countUp($('#view'));
  if (modalFn) P.drawModal();
  if (key) { const el = document.getElementById(key) || $(`[data-k="${CSS.escape(key)}"]`); if (el) el.focus({preventScroll:true}); }
  if (P.afterRefresh) P.afterRefresh();
};
window.addEventListener('hashchange', () => { modalFn = null; $('#modal').innerHTML = ''; document.body.classList.remove('full'); window.scrollTo(0, 0); P.homeEntering = true; P.refresh(); if (P.route().view !== 'home') P.enter($('#view')); });

document.addEventListener('click', e => {
  if (e.target.matches('[data-veil]')) return P.close();
  const el = e.target.closest('[data-a]'); if (!el || !A[el.dataset.a]) return;
  e.preventDefault(); A[el.dataset.a](el, e);
});
document.addEventListener('change', e => { const el = e.target.closest('[data-c]'); if (el && C[el.dataset.c]) C[el.dataset.c](el, e); });
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target; if (!F[f.dataset.f]) return;
  const data = Object.fromEntries(new FormData(f));
  F[f.dataset.f](f, data);
});
document.addEventListener('keydown', e => {
  if (!modalFn) return;
  if (e.key === 'Escape') return P.close();
  if (e.key !== 'Tab') return;
  const f = $$('#modal button, #modal input:not([type=hidden]), #modal select, #modal textarea, #modal summary').filter(x => !x.disabled), first = f[0], last = f[f.length - 1];
  if (!f.length) return;
  if (e.shiftKey && (document.activeElement === first || !f.includes(document.activeElement))) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
/* a page left open overnight moves on to the new day */
let shownDay = today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && today() !== shownDay) { shownDay = today(); P.refresh(); } });

P.start = async () => {
  await P.load(() => { $('#view').innerHTML = `<div class="card mt">${P.empty('heart', 'Still reaching your planner', 'Your pages are safe. This opens as soon as the connection answers.')}</div>`; });
  const st = P.get('settings');
  st.waterGoal = st.waterGoal || 8; st.readGoal = st.readGoal || 20;
  if (st.look === 3) { st.look = 4; st.theme = 'pearl'; P.save('settings'); }
  if (st.look === 4) { st.look = 5; st.theme = 'gloss'; P.save('settings'); }
  if (st.look !== 5) {
    st.theme = 'gloss'; st.look = 5; st.hidden = [...new Set([...st.hidden, ...EXTRAS])]; P.save('settings');
  }
  P.homeEntering = true; P.refresh();
  if (document.fonts) document.fonts.ready.then(() => drawNav(P.route().view));
};
