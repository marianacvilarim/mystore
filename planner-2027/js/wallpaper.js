'use strict';
const FORMATS = {phone:['Phone',1290,2796], computer:['Computer',2880, 1800], post:['Post',1080,1350]};
const wp = {format:'phone', clock:true, words:true, seed:11};

P.loadImage = async id => {
  try {
    if (id.startsWith('art:') || id.startsWith('data:')) { const i = new Image(); i.src = id.startsWith('art:') ? P.artURL(+id.slice(4)) : id; await i.decode(); return i; }
    try { return await createImageBitmap(await P.photoBlob(id)); }
    catch (e) { const i = new Image(); i.src = P.photoURL(id); await i.decode(); return i; }
  } catch (e) { return null; }
};
P.fonts = () => Promise.race([Promise.all(['400 40px "Cormorant Garamond"','italic 400 40px "Cormorant Garamond"','500 30px Jost','500 30px Caveat','500 80px "Cormorant Garamond"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});

const rr = (x, px, py, w, h, r) => { x.beginPath(); x.roundRect(px, py, w, h, r); };
function cover(x, img, dx, dy, w, h) {
  if (!img) { x.fillStyle = '#E6AEC2'; x.fillRect(dx, dy, w, h); return; }
  const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
  x.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, dx, dy, w, h);
}
P.cover = cover;
P.wrap = (x, text, max) => {
  const lines = []; let line = '';
  for (const word of String(text).split(/\s+/)) { const t = line ? line + ' ' + word : word; if (x.measureText(t).width > max && line) { lines.push(line); line = word; } else line = t; }
  lines.push(line); return lines;
};
function fitText(x, text, cx, cy, maxW, maxH, size, font, lh = 1.05) {
  let lines;
  for (; size > 6; size -= 2) { x.font = font.replace('#', size); lines = P.wrap(x, text, maxW); if (lines.length * size * lh <= maxH && lines.every(l => x.measureText(l).width <= maxW)) break; }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i) => x.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * size * lh));
}

function drawItem(x, it, w, img) {
  const h = w / P.itemRatio(it), L = -w / 2, T0 = -h / 2;
  x.shadowColor = 'rgba(48,8,30,.35)'; x.shadowBlur = w * .06; x.shadowOffsetY = w * .03;
  const off = () => { x.shadowColor = 'transparent'; };
  if (it.type === 'photo' || it.type === 'art') { const b = w * .025; x.fillStyle = '#FFFCFA'; rr(x, L, T0, w, h, w * .04); x.fill(); off(); x.save(); rr(x, L + b, T0 + b, w - 2 * b, h - 2 * b, w * .02); x.clip(); cover(x, img, L + b, T0 + b, w - 2 * b, h - 2 * b); x.restore(); }
  else if (it.type === 'polaroid') { const b = w * .05; x.fillStyle = '#FFFCFA'; x.fillRect(L, T0, w, h); off(); cover(x, img, L + b, T0 + b, w - 2 * b, w - 2 * b); x.fillStyle = '#53263F'; fitText(x, it.text || '', 0, T0 + w - b + (h - w + b) / 2, w - 2 * b, h - w, w * .11, '500 #px Caveat'); }
  else if (it.type === 'note') { x.fillStyle = '#F8D0DF'; x.fillRect(L, T0, w, h); off(); x.fillStyle = 'rgba(255,255,255,.65)'; x.fillRect(-w * .18, T0 - h * .04, w * .36, h * .1); x.fillStyle = '#53263F'; fitText(x, it.text, 0, 0, w * .8, h * .75, w * .16, '500 #px Caveat'); }
  else if (it.type === 'phrase') { x.fillStyle = '#53263F'; rr(x, L, T0, w, h, h / 2); x.fill(); off(); x.fillStyle = '#fff'; fitText(x, it.text, 0, h * .04, w * .84, h * .82, h * .55, 'italic 400 #px "Cormorant Garamond"'); }
  else if (it.type === 'frame') { x.strokeStyle = '#E6AEC2'; x.lineWidth = w * .07; rr(x, L + w * .035, T0 + w * .035, w * .93, h - w * .07, w * .05); x.stroke(); off(); }
  else if (it.type === 'sticker') { x.save(); x.translate(L, T0); x.scale(w / 32, w / 32); const g = x.createLinearGradient(4, 2, 24, 30); g.addColorStop(0, '#F6D3DF'); g.addColorStop(.45, '#D88AA6'); g.addColorStop(1, '#9C3D62'); x.fillStyle = g; x.fill(new Path2D(PATHS[it.icon || 'heart']), 'evenodd'); off(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(11, 9.5, 4.2, 2, -.56, 0, 7); x.fill(); x.restore(); }
  off();
}

P.wallpaper = async (canvas, o) => {
  const [, W, H] = FORMATS[o.format], x = canvas.getContext('2d'), s = P.get('settings'), gloss = s.theme === 'gloss';
  const items = P.boardItems().filter(i => o.words || !['note','phrase','sticker'].includes(i.type));
  const top = o.clock ? (o.format === 'phone' ? .3 : .2) : 0;
  const imgs = {};
  await Promise.all([P.fonts(), ...items.filter(i => i.src).map(async i => { imgs[i.id] = await P.loadImage(i.src); })]);
  canvas.width = W; canvas.height = H;
  const g = x.createLinearGradient(0, 0, W * .6, H); (gloss ? ['#9C3D62','#753552','#53263F'] : ['#F7E4EA','#FBF7F6','#E5DBF8']).forEach((c, i) => g.addColorStop(i / 2, c)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  const pos = P.layout(items, W, H, o.seed, top), unit = Math.sqrt(W * H);
  for (const it of [...items].sort((a, b) => pos[a.id].z - pos[b.id].z)) {
    const p = pos[it.id]; x.save(); x.translate(p.x * W, p.y * H); x.rotate(p.r * Math.PI / 180); drawItem(x, it, p.w * unit, imgs[it.id]); x.restore();
  }
  const cw = Math.min(W * .72, H * .55), ch = cw * .6, cy = H * (top + (1 - top) / 2);
  x.save(); x.translate(W / 2, cy); x.rotate(-.052); x.shadowColor = 'rgba(48,8,30,.45)'; x.shadowBlur = cw * .08; x.shadowOffsetY = cw * .03;
  x.fillStyle = 'rgba(83,38,63,.86)'; rr(x, -cw / 2, -ch / 2, cw, ch, cw * .08); x.fill(); x.shadowColor = 'transparent'; x.strokeStyle = 'rgba(255,255,255,.45)'; x.lineWidth = cw * .004; x.stroke();
  x.fillStyle = '#fff'; fitText(x, '2027 is', 0, -ch * .3, cw * .9, ch * .2, ch * .18, '400 #px "Cormorant Garamond"');
  x.fillStyle = '#F7E4EA'; fitText(x, s.word, 0, -ch * .08, cw * .9, ch * .26, ch * .25, 'italic 400 #px "Cormorant Garamond"');
  const cd = countdown(); x.fillStyle = '#fff'; fitText(x, String(cd.n), 0, ch * .18, cw * .8, ch * .24, ch * .22, '500 #px "Cormorant Garamond"'); fitText(x, cd.label, 0, ch * .37, cw * .85, ch * .12, ch * .08, '500 #px Jost');
  x.restore();
};

async function preview() {
  const c = $('#wp'); if (!c) return;
  await P.wallpaper(c, wp);
}
A.wallpaper = () => {
  const fn = () => `<h2>Make it a <em>wallpaper</em></h2><div class="chips mt">${Object.entries(FORMATS).map(([k, f]) => `<button data-a="wpFormat" data-v="${k}" data-k="wf-${k}" aria-pressed="${wp.format === k}">${f[0]} ${f[1]} × ${f[2]}</button>`).join('')}</div>
    <label class="row mt"><input type="checkbox" data-c="wp" data-key="clock" ${wp.clock ? 'checked' : ''}> Leave room for the clock</label>
    <label class="row mt"><input type="checkbox" data-c="wp" data-key="words" ${wp.words ? 'checked' : ''}> Keep phrases and stickers</label>
    <div class="stage"><div class="device ${wp.format}"><canvas id="wp" aria-label="Wallpaper preview"></canvas></div></div>
    <p class="small muted">${wp.format === 'post' ? 'Save it, then share it from your photos.' : wp.format === 'phone' ? 'Save it, open it in Photos and choose Use as Wallpaper.' : 'Save it, right click the file and choose Set as desktop picture.'}</p>
    <div class="row"><button class="btn" data-a="wpSave">Save PNG</button><button class="btn soft" data-a="wpShuffle">Another arrangement</button></div>`;
  fn.mount = preview; P.modal(fn, 'Wallpaper');
};
A.wpFormat = el => { wp.format = el.dataset.v; P.drawModal(); };
C.wp = el => { wp[el.dataset.key] = el.checked; preview(); };
A.wpShuffle = () => { wp.seed++; preview(); };
A.wpSave = async () => {
  const c = document.createElement('canvas'), o = Object.assign({}, wp);
  await P.wallpaper(c, o);
  c.toBlob(b => P.save_file(`my-2027-${o.format}-${c.width}x${c.height}.png`, b), 'image/png');
};
