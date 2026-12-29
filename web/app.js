import { AVOID, CUPBOARD, FOODS, any, containsFor, eats, idFor, label, menuFor, questionsFor } from './dishes.js';

const main = document.getElementById('main'), note = document.getElementById('note');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('ribbon-' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('ribbon-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const who = store.get('who') || Math.random().toString(36).slice(2, 12);
store.set('who', who);
const fromLink = new URLSearchParams(location.search).get('code');
if (fromLink) store.set('code', fromLink);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
// In the iPhone app, this talks to the phone itself: vibration, timer alerts, and keeping the screen on.
const phone = window.webkit?.messageHandlers?.ribbon;
const native = (msg) => { try { phone?.postMessage(msg); } catch { /* not in the app */ } };
// Keeps trying for a minute, because an iPhone first asks if ribbon may use the Wi-Fi.
const config = (async () => {
  for (let k = 0; k < 20; k++) {
    try { const r = await fetch('api/config'); if (r.ok) return await r.json(); } catch { /* try again */ }
    await new Promise((ok) => setTimeout(ok, 3000));
  }
  return {};
})();

// What we know right now. items: [{name, id}] is the list people can correct.
let photos = [], items = [], unsure = [], scanning = null, cleanup = null;

function tell(event, data = {}) {
  fetch('api/event', { method: 'POST', keepalive: !phone, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event, who, ...data }) }).catch(() => {});
}
// Small element helper. Text is always set as text, so food names can't inject markup.
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') Object.assign(e.style, v);
    else if (k === 'html') e.innerHTML = v; // only ever our own icons
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter((x) => x != null && x !== false));
  return e;
}
const btn = (text, on, cls = 'go') => el('button', { type: 'button', class: 'btn ' + cls, onclick: on }, text);
const icon = (d, s = 20) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
function show(cls, right, ...kids) {
  cleanup?.(); cleanup = null;
  note.textContent = right;
  const s = el('section', { class: 's ' + cls }, ...kids);
  main.replaceChildren(s);
  main.focus({ preventScroll: true });
  return s;
}
const nameOf = (id) => label(id);
const cupboard = () => store.get('cupboard', []);
const avoid = () => store.get('avoid', []);
// Foods they have and eat.
const ids = () => [...new Set([...items.map((x) => x.id).filter(Boolean), ...cupboard()])].filter((id) => eats(id, avoid()));
const tonight = () => menuFor(ids(), avoid());
const title = (n) => n.charAt(0).toUpperCase() + n.slice(1);
function addFood(name) {
  const id = idFor(name), text = id ? nameOf(id) : title(name.trim());
  if (text && !items.some((x) => x.name.toLowerCase() === text.toLowerCase())) items.push({ name: text, id });
}
function remember() { store.set('fridge', { at: Date.now(), items }); }

/* ---------- 1. Start ---------- */
function picker(text, cls, camera) {
  const input = el('input', { type: 'file', accept: 'image/*', capture: camera ? 'environment' : null, multiple: !camera, 'aria-label': text, onchange: () => takeIn(input) });
  return el('label', { class: 'btn ' + cls }, text, input);
}
function home() {
  scanning?.abort(); photos.forEach((p) => URL.revokeObjectURL(p.url));
  photos = []; items = []; unsure = [];
  const last = store.get('fridge');
  const age = last && (Date.now() - last.at) / 864e5;
  const privacy = el('p', { class: 'small' }, "Your photos go to Google's AI to find the food, and Google may use them to improve its products. ribbon doesn't keep them. Leave out anything private.");
  config.then((c) => {
    if (c.demo) privacy.textContent = 'Example mode: every photo gets the same example answer. Nothing is sent to Google.';
    else if (c.paid) privacy.textContent = "Your photos go to Google's AI to find the food. ribbon doesn't keep them.";
  });
  show('home', '',
    el('div', { class: 'hero bleed' }, el('img', { class: 'silk', src: 'img/silk.webp', alt: '' }), el('img', { class: 'dish', src: 'img/skillet.webp', alt: 'Two fried eggs in tomato sauce in a pan' })),
    el('h1', {}, "Show me what you've got"),
    el('p', {}, "I'll find dinner in your fridge. Take one photo per shelf, with the drawers open."),
    el('div', { style: { height: '12px', flex: 'none' } }),
    picker('Take a photo', 'go', true), picker('Choose photos', 'alt', false),
    last?.items?.length && age < 7
      ? btn(`Use my fridge from ${age < 1 ? 'earlier' : new Date(last.at).toLocaleDateString('en', { weekday: 'long' })}`, () => { items = last.items; check(); }, 'quiet')
      : btn('Pick foods by hand', () => { tell('by_hand'); check(); }, 'quiet'),
    privacy);
}

/* ---------- 2. Photos ---------- */
async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
    const c = el('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
    const t = el('canvas'); t.width = t.height = 32;
    const tx = t.getContext('2d', { willReadFrequently: true }); tx.drawImage(c, 0, 0, 32, 32);
    const px = tx.getImageData(0, 0, 32, 32).data; let light = 0;
    for (let i = 0; i < px.length; i += 4) light += px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11;
    // Drawing to a canvas also drops hidden data such as where the photo was taken.
    const blob = await new Promise((ok, no) => c.toBlob((b) => b ? ok(b) : no(new Error('empty')), 'image/jpeg', .85));
    return { blob, url: URL.createObjectURL(blob), w: c.width, h: c.height, dark: light / 1024 < 48 };
  } finally { URL.revokeObjectURL(url); }
}
async function takeIn(input) {
  const files = [...input.files].slice(0, 8 - photos.length); input.value = '';
  if (!files.length) return;
  note.textContent = 'Opening…';
  let bad = 0;
  for (const f of files) { try { photos.push(await shrink(f)); } catch { bad++; } }
  if (photos.length) review(photos.length - 1, bad);
  else { home(); note.textContent = "That photo wouldn't open"; }
}
function review(at, bad = 0) {
  const p = photos[at];
  show('review', `${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}`,
    el('div', { class: 'shot' }, el('img', { src: p.url, alt: `Photo ${at + 1} of your fridge` }),
      p.dark && el('div', { class: 'warn', role: 'status' }, "It's a bit dark in there. Turn on the kitchen light and take it again if you can."),
      bad > 0 && el('div', { class: 'warn', role: 'status' }, `${bad} of your photos wouldn't open. The rest are here.`)),
    el('div', { class: 'thumbs' }, photos.map((q, i) => el('div', { class: 'thumb' },
      el('button', { type: 'button', 'aria-label': `Show photo ${i + 1}`, 'aria-pressed': String(i === at), onclick: () => review(i) }, el('img', { src: q.url, alt: '' })),
      el('button', { type: 'button', class: 'x', 'aria-label': `Remove photo ${i + 1}`, onclick: () => { URL.revokeObjectURL(q.url); photos.splice(i, 1); photos.length ? review(Math.min(at, photos.length - 1)) : home(); } }, el('span', {}, '×'))))),
    btn('Find my dinner', scan),
    photos.length < 8 && picker('Add another shelf', 'alt', true));
}

/* ---------- 3. The chef looks ---------- */
const b64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
async function readPhoto(p, on, signal) {
  const r = await fetch('api/scan', { method: 'POST', signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: await b64(p.blob), code: store.get('code', '') }) });
  if (!r.ok) throw Object.assign(new Error('scan'), { status: r.status });
  const reader = r.body.getReader(), dec = new TextDecoder(); let buf = '', end = false;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n'); buf = lines.pop();
    for (const l of lines) if (l) { const e = JSON.parse(l); if (e.type === 'done') end = true; else if (e.type === 'failed') throw Object.assign(new Error('failed'), { status: e.why }); else on(e); }
  }
  if (!end) throw new Error('cut off');
}
function spot(p, food, w, h, cls) {
  const [y1, x1, y2, x2] = food.box, L = x1 / 1000 * w, T = y1 / 1000 * h;
  return el('div', { class: 'spot ' + cls, style: { left: L + 'px', top: T + 'px', width: (x2 - x1) / 1000 * w + 'px', height: (y2 - y1) / 1000 * h + 'px', backgroundImage: `url(${p.url})`, backgroundSize: `${w}px ${h}px`, backgroundPosition: `${-L}px ${-T}px` } });
}
const mid = (b, w, h) => [(b[1] + b[3]) / 2000 * w, (b[0] + b[2]) / 2000 * h];
function curve(P) {
  let s = `M${P[0]}`;
  for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; s += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]].map((v) => v.toFixed(1))}`; }
  return s;
}
function scan() {
  scanning?.abort();
  const ctl = scanning = new AbortController(), started = Date.now();
  items = []; unsure = [];
  const queue = []; let left = photos.length, failed = 0, reason = 0, found = 0, over = false, lastNews = Date.now();
  const stage = el('div', { class: 'stage bleed' }), say = el('div', { class: 'say' }), hint = el('p', { 'aria-live': 'polite' }, 'The chef is having a look');
  show('scan', 'Looking…', stage, hint, say, btn('Pick foods by hand instead', () => { ctl.abort(); tell('by_hand'); check(); }, 'quiet'));
  // Each photo gets its own layer, with a ribbon that grows from food to food.
  const layers = photos.map((p, i) => {
    const k = Math.max(stage.clientWidth / p.w, stage.clientHeight / p.h), w = p.w * k, h = p.h * k;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const strokes = [['#7A0E1C', 18, 0, 0], ['#D5321A', 14, 0, 0], ['#FF6A2E', 5.5, -1.5, -3], ['#FFC09A', 1.4, -2, -4.5]].map(([c, sw, x, y]) => {
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      t.setAttribute('stroke', c); t.setAttribute('stroke-width', sw); t.setAttribute('transform', `translate(${x} ${y})`); svg.append(t); return t;
    });
    const box = el('div', { class: 'photo fresh', style: { width: w + 'px', height: h + 'px', opacity: i ? 0 : 1 } }, el('img', { src: p.url, alt: '' })); box.append(svg);
    stage.append(box);
    return { p, w, h, box, strokes, pts: [[-24, h * .16]], len: 0 };
  });
  stage.append(el('div', { class: 'fade' }));
  const look = (L, x, y) => {
    const X = Math.min(0, Math.max(stage.clientWidth - L.w, stage.clientWidth / 2 - x)), Y = Math.min(0, Math.max(stage.clientHeight - L.h, stage.clientHeight * .45 - y));
    layers.forEach((o) => { o.box.style.opacity = o === L ? 1 : 0; });
    L.box.style.transform = `translate(${X}px,${Y}px)`;
  };
  look(layers[0], layers[0].w / 2, layers[0].h / 2);
  requestAnimationFrame(() => layers[0].box.classList.remove('fresh'));
  const finish = () => {
    if (over) return; over = true; clearTimeout(clock); clearInterval(wait);
    if (ctl.signal.aborted) return;
    tell('scan_done', { seconds: Math.round((Date.now() - started) / 1000), foods: found });
    if (!found) return trouble(reason);
    remember();
    const qs = questionsFor(unsure, ids(), avoid());
    qs.length ? ask(qs, 0, failed) : check(failed);
  };
  let clock;
  const play = () => {
    const q = queue.shift();
    if (!q) { if (!left) return void (clock = setTimeout(finish, found ? 900 : 0)); return void (clock = setTimeout(play, 120)); }
    const { L, food } = q; found++;
    const text = food.sure ? (idFor(food.name) ? nameOf(idFor(food.name)) : title(food.name)) : "Hmm, what's this?";
    note.textContent = `${found} found`; hint.textContent = 'The chef is having a look';
    say.replaceChildren(el('div', {}, text));
    L.box.classList.remove('fresh');
    if (food.box) {
      const [x, y] = mid(food.box, L.w, L.h);
      L.pts.push([x, y]); const d = curve(L.pts);
      for (const s of L.strokes) {
        s.setAttribute('d', d); const len = s.getTotalLength();
        s.style.transition = 'none'; s.style.strokeDasharray = `${len} ${len + 40}`; s.style.strokeDashoffset = Math.max(0, len - L.len); s.getBoundingClientRect();
        s.style.transition = ''; s.style.strokeDashoffset = 0; L.next = len;
      }
      L.len = L.next;
      L.box.querySelector('.now')?.classList.remove('now');
      L.box.append(spot(L.p, food, L.w, L.h, 'now' + (food.sure ? '' : ' ask')));
      look(L, x, y);
    }
    clock = setTimeout(play, calm.matches ? 60 : queue.length > 12 ? 170 : queue.length > 4 ? 270 : 420);
  };
  const wait = setInterval(() => { if (left && !queue.length && Date.now() - lastNews > 12000) hint.textContent = 'Still looking. This can take a minute when Google is busy.'; }, 1000);
  cleanup = () => { ctl.abort(); clearTimeout(clock); clearInterval(wait); };
  // Two photos at a time: quick, without tripping Google's limits.
  let next = 0;
  const work = async () => {
    while (next < photos.length) {
      const L = layers[next++];
      try {
        await readPhoto(L.p, (e) => {
          lastNews = Date.now();
          if (e.type === 'retry') { hint.textContent = 'That chef is busy. Asking another one.'; return; }
          if (e.type !== 'food') return;
          const food = { ...e, photo: L.p };
          if (e.sure) addFood(e.name); else unsure.push(food);
          queue.push({ L, food });
        }, ctl.signal);
      } catch (err) { if (ctl.signal.aborted) return; failed++; reason = err.status || reason; }
      left--;
    }
  };
  work(); if (photos.length > 1) work();
  play();
}
function trouble(status) {
  const [h, t] = status === 403 ? ['This link has expired', 'Ask the person who sent it for a new one. You can still pick foods by hand.']
    : status === 429 ? ['The kitchen is full', 'ribbon has read as many photos as it can for now. Try again later, or pick foods by hand.']
    : status === 'key' ? ['The key isn\'t working', 'Google didn\'t accept the Gemini key. Stop ribbon in Terminal, start it again and paste the key once more.']
    : status === 599 ? ["I can't reach the kitchen", window.RibbonAndroid ? 'Check your internet connection. If this is a new phone, tap Type the address and paste your private ribbon link.'
      : 'Check your internet connection. Your private ribbon link goes in Settings > Apps > ribbon.']
    : ["I couldn't see your fridge", 'Google may be busy, or your connection dropped. Your photos are still here.'];
  show('oops', '', el('div', { class: 'fill' }), el('h2', {}, h), el('p', {}, t), el('div', { style: { height: '14px' } }),
    status !== 403 && btn('Try again', scan), status === 599 && window.RibbonAndroid && btn('Type the address', () => native({ address: true }), 'alt'),
    btn('Pick foods by hand', () => { tell('by_hand'); check(); }, 'alt'), btn('Start over', home, 'quiet'));
}

/* ---------- 4. Quick questions ---------- */
function ask(qs, n, failed) {
  const f = qs[n], p = f.photo, next = () => n + 1 < qs.length ? ask(qs, n + 1, failed) : check(failed);
  const crop = el('div', { class: 'crop' });
  let picked = false;
  const choose = (name, b) => {
    if (picked) return; picked = true; b?.classList.add('on'); tell('answered', { value: name ? 'picked' : 'skipped' });
    if (name) { addFood(name); unsure = unsure.filter((u) => u !== f); }
    setTimeout(next, name && !calm.matches ? 380 : 0);
  };
  show('asking', `Question ${n + 1} of ${qs.length}`, crop, el('h2', { class: 'm' }, "What's this?"),
    el('div', { class: 'opts' }, [...new Set(f.guesses.map((g) => g.replace(/\bcoriander\b/i, 'cilantro').toLowerCase()))].map((g) => { const b = btn(title(g), () => choose(g, b), 'alt'); return b; })),
    btn("None of these, or I'm not sure", () => choose(null), 'quiet'));
  const [y1, x1, y2, x2] = f.box, bw = (x2 - x1) / 1000 * p.w, bh = (y2 - y1) / 1000 * p.h, W = crop.clientWidth, H = crop.clientHeight;
  const k = Math.max(Math.min(W * .72 / bw, H * .72 / bh, 2.4 * W / p.w), W / p.w), w = p.w * k, h = p.h * k, [x, y] = mid(f.box, w, h);
  const layer = el('div', { class: 'photo', style: { width: w + 'px', height: h + 'px', transform: `translate(${Math.min(0, Math.max(W - w, W / 2 - x))}px,${H / 2 - y}px)` } }, el('img', { src: p.url, alt: '' }), spot(p, f, w, h, 'ask'));
  crop.append(layer, el('div', { class: 'fade', style: { height: '60px' } }));
}

/* ---------- 5. The list people can correct ---------- */
function check(failed = 0) {
  const chips = el('div', { class: 'chips' }), more = el('div', { class: 'chips' }), head = el('h2', { class: 'm' }), sub = el('p');
  const field = el('input', { type: 'text', placeholder: 'Add a food', 'aria-label': 'Add a food', autocomplete: 'off', autocapitalize: 'none', maxlength: 40, enterkeyhint: 'done' });
  const draw = () => {
    const useful = items.filter((x) => x.id), rest = items.filter((x) => !x.id);
    head.textContent = items.length ? 'Did I get this right?' : "What's in your fridge?";
    sub.textContent = items.length ? 'Tap anything that\'s wrong to remove it.' : 'Tap what you have.';
    chips.replaceChildren(...[...useful, ...rest].map((x) => el('button', { type: 'button', class: 'chip' + (x.id ? ' on' : ''), 'aria-label': `Remove ${x.name}`, onclick: () => { items = items.filter((y) => y !== x); draw(); } }, x.name, el('span', { html: icon('M5 5 L15 15 M15 5 L5 15', 14), style: { display: 'flex' } }))));
    const have = new Set(ids()), lack = FOODS.filter(([id]) => !have.has(id) && !CUPBOARD.includes(id) && eats(id, avoid()));
    more.replaceChildren(...lack.map(([, n]) => el('button', { type: 'button', class: 'chip', 'aria-label': `Add ${n}`, onclick: () => { addFood(n); draw(); } }, el('span', { html: icon('M10 4 V16 M4 10 H16', 14), style: { display: 'flex' } }), n)));
    moreHead.hidden = !lack.length || !items.length;
  };
  const moreHead = el('h3', {}, 'Do you also have any of these?');
  const form = el('form', { class: 'add', onsubmit: (e) => { e.preventDefault(); field.value.split(',').forEach((v) => v.trim() && addFood(v)); field.value = ''; draw(); } }, field, el('button', { type: 'submit' }, 'Add'));
  show('check', '', el('div', { class: 'fill scroll bleed', style: { padding: '8px 24px 16px' } }, head, sub,
    failed > 0 && el('p', { class: 'small', style: { color: 'var(--peach)' } }, `${failed} of your photos didn't go through, so something may be missing.`),
    chips, moreHead, more, form,
    store.get('asked') && el('p', {}, el('button', { type: 'button', class: 'link', onclick: () => { remember(); shelves(); } }, 'Change what\'s in my cupboard')),
    store.get('asked') && el('p', {}, el('button', { type: 'button', class: 'link', onclick: () => { remember(); diet(); } }, 'Change what I don\'t eat')),
    el('p', { class: 'small' }, "I can't tell if food is fresh or safe for an allergy. Check labels and dates yourself.")),
    el('div', { class: 'foot' }, btn("See tonight's menu", () => { remember(); store.get('asked') ? menu() : shelves(); })));
  draw();
}

/* ---------- 5b. The cupboard and what they don't eat: asked once, then remembered ---------- */
function toggles(options, on) {
  return options.map(([id, name]) => { const b = el('button', { type: 'button', class: 'chip' + (on.has(id) ? ' on' : ''), 'aria-pressed': String(on.has(id)), onclick: () => { on.has(id) ? on.delete(id) : on.add(id); b.classList.toggle('on', on.has(id)); b.setAttribute('aria-pressed', String(on.has(id))); } }, name); return b; });
}
function shelves() {
  const first = !store.get('asked');
  const on = new Set(store.get('cupboard', items.map((x) => x.id).filter((id) => CUPBOARD.includes(id))));
  show('check', '', el('div', { class: 'fill scroll bleed low', style: { padding: '8px 24px 16px' } }, el('h2', {}, "What's in your cupboard?"), el('p', {}, "Not everything lives in the fridge. Tap what you have. I'll remember it."), el('div', { class: 'chips big' }, toggles(CUPBOARD.map((id) => [id, nameOf(id)]), on))),
    el('div', { class: 'foot' }, btn(first ? 'Next' : "See tonight's menu", () => { store.set('cupboard', [...on]); first ? diet() : menu(); })));
}
function diet() {
  const on = new Set(avoid());
  show('check', '', el('div', { class: 'fill scroll bleed low', style: { padding: '8px 24px 16px' } }, el('h2', {}, "Anything you don't eat?"), el('p', {}, "Tap it and I'll leave those dishes out. If you eat everything, just carry on."), el('div', { class: 'chips big' }, toggles(AVOID, on)),
    el('p', { class: 'small', style: { marginTop: '18px' } }, 'Allergic? Still check every label. I only know the usual ingredients.')),
    el('div', { class: 'foot' }, btn("See tonight's menu", () => { store.set('avoid', [...on]); store.set('asked', true); menu(); })));
}

/* ---------- 6. The menu ---------- */
function menu(at = 0) {
  const dishes = tonight(), ready = dishes.filter((d) => !d.missing.length).length;
  tell('menu', { value: ready });
  let i = Math.max(0, Math.min(at, dishes.length - 1)), x0 = null;
  const top = el('div', { class: 'top' }), glow = el('div', { class: 'glow' }), chips = el('div', { class: 'chips' }), info = el('p', { class: 'small', style: { margin: '10px 24px 0' } });
  const pics = dishes.map((d) => el('img', { class: 'd', src: d.img, alt: '', draggable: 'false' }));
  const act = btn('', () => {
    const d = dishes[i];
    if (d.missing.length === 1 && any(d.missing[0]).length === 1) got(d.missing[0]);
    else if (d.missing.length) check();
    else { tell('order', { dish: d.id }); cook(d); }
  });
  const got = (id) => { const dish = dishes[i].id; addFood(nameOf(id)); remember(); menu(tonight().findIndex((y) => y.id === dish)); };
  const go = (n) => { i = (i + n + dishes.length) % dishes.length; draw(); };
  const reel = el('div', { class: 'reel', onpointerdown: (e) => { x0 = e.clientX; }, onpointerup: (e) => { if (x0 != null && Math.abs(e.clientX - x0) > 36) go(e.clientX < x0 ? 1 : -1); x0 = null; }, onpointercancel: () => { x0 = null; } }, glow, el('img', { class: 'silk', src: 'img/silk.webp', alt: '' }), pics);
  const arrows = dishes.length > 1;
  const draw = () => {
    const d = dishes[i], n = dishes.length;
    const have = new Set(ids()), has = (id) => have.has(id);
    note.textContent = `${i + 1} of ${n}`;
    top.replaceChildren(el('h2', { class: 'm' }, d.name), el('p', {}, d.line));
    glow.style.background = `radial-gradient(closest-side,rgba(${d.glow},.5),transparent)`;
    pics.forEach((im, k) => {
      let o = k - i; if (o > n / 2) o -= n; if (o < -n / 2) o += n;
      im.style.transform = o ? `translateX(${o * 64}%) rotate(${o * 10}deg) scale(.52)` : 'none'; im.style.opacity = !o ? 1 : Math.abs(o) > 1 ? 0 : .5; im.style.filter = o ? 'blur(3px)' : 'none';
    });
    const inUse = d.needs.flatMap((n) => { const h = any(n).filter(has); return h.length ? h.slice(0, 2) : []; });
    chips.replaceChildren(
      ...d.missing.flatMap((n) => any(n).slice(0, 3).map((id) => el('button', { type: 'button', class: 'chip miss', 'aria-label': `I have ${nameOf(id).toLowerCase()}`, onclick: () => got(id) }, `+ ${nameOf(id)}`))),
      ...[...inUse, ...d.nice.filter(has)].slice(0, 5).map((id) => el('span', { class: 'chip' }, nameOf(id))));
    info.textContent = d.missing.length ? `You'd still need ${d.missing.map((n) => any(n).length > 2 ? 'one of the first ones here' : any(n).map((id) => nameOf(id).toLowerCase()).join(' or ')).join(' and ')}. Tap what you do have.`
      : `${containsFor(d, has) ? `Contains ${containsFor(d, has)}.` : 'No common allergens that I know of.'} You'll also need ${d.also(has)}.`;
    act.textContent = d.missing.length ? (d.missing.length === 1 && any(d.missing[0]).length === 1 ? 'I do have it' : 'Check my list') : `Order, ${d.min} min`;
  };
  if (!ready) top.classList.add('near');
  show('menu', '', !ready && el('p', { class: 'small close', role: 'status' }, 'Nothing is quite ready, but these are close.'), top, reel, chips, info, el('div', { class: 'dock' },
    arrows && el('button', { type: 'button', class: 'r', 'aria-label': 'Previous dish', html: icon('M12 4 L6 10 L12 16'), onclick: () => go(-1) }), act,
    arrows && el('button', { type: 'button', class: 'r', 'aria-label': 'Next dish', html: icon('M8 4 L14 10 L8 16'), onclick: () => go(1) })),
    el('div', { style: { padding: '0 24px' } }, btn('Change my list', () => check(), 'quiet')));
  draw();
}

/* ---------- 7. Cooking: pull the ribbon when a step is done ---------- */
let sound = null;
function ring() {
  native({ buzz: true });
  navigator.vibrate?.([300, 150, 300, 150, 500]);
  if (!sound) return;
  for (let k = 0; k < 6; k++) { const o = sound.createOscillator(), g = sound.createGain(), t = sound.currentTime + k * .35; o.frequency.value = k % 2 ? 880 : 660; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.4, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .3); o.connect(g).connect(sound.destination); o.start(t); o.stop(t + .32); }
}
function cook(dish) {
  const have = new Set(ids()), steps = dish.steps((id) => have.has(id)), total = steps.length, started = Date.now();
  let step = 0, clock = 0, end = 0, lamp = null, closed = false;
  native({ awake: true });
  navigator.wakeLock?.request('screen').then((l) => { closed ? l.release() : lamp = l; }).catch(() => {});
  const pic = el('div', { class: 'pic' }), glow = el('div', { class: 'glow', style: { background: `radial-gradient(closest-side,rgba(${dish.glow},.42),transparent)` } }), txt = el('div', { class: 'txt', 'aria-live': 'polite' });
  const rib = el('img', { src: 'img/pull.webp', alt: '', draggable: 'false' }), pull = el('div', { class: 'pull nudge' }, rib), handle = el('button', { type: 'button' });
  const back = el('button', { type: 'button', onclick: () => { if (step) go(step - 1); else menu(tonight().findIndex((d) => d.id === dish.id)); } });
  const row = el('div', { class: 'row' }, back, el('span', { 'aria-hidden': 'true', html: `Pull when it's done${'<svg width="26" height="12" viewBox="0 0 26 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6 H24 M19 1 L24 6 L19 11"/></svg>'}` }));
  show('cook', '', pic, txt, row, pull);
  cleanup = () => { closed = true; native({ awake: false, timer: 0 }); clearInterval(clock); lamp?.release(); removeEventListener('resize', place); };
  const reach = (k) => k >= total ? Math.max(pull.clientWidth + 48, 438) : 110 + k * (pull.clientWidth - 150) / (total - 1);
  const place = (dx = 0) => {
    const x = reach(step) + (typeof dx === 'number' ? dx : 0); // wider than the picture on big phones: stretch it
    const w = Math.max(450, (pull.clientWidth + 60)); rib.style.width = w + 'px'; rib.style.transform = `translateX(${x - w * .982}px)`;
  };
  const go = (n) => { clearInterval(clock); if (end) native({ timer: 0 }); end = 0; step = n; pull.classList.remove('nudge'); if (n >= total) return served(); draw(); };
  const draw = () => {
    const s = steps[step];
    note.textContent = `Step ${step + 1} of ${total}`; back.textContent = step ? 'Back' : 'Menu';
    handle.setAttribute('aria-label', `Step ${step + 1} done: ${s.t}`);
    pic.replaceChildren(glow, el('img', { src: s.i, alt: '' }));
    const t = s.timer && el('button', { type: 'button', class: 'timer' }, `Start ${s.timer} min timer`);
    t && t.addEventListener('click', () => {
      clearInterval(clock); t.classList.remove('up');
      if (end) { end = 0; native({ timer: 0 }); t.textContent = `Start ${s.timer} min timer`; return; }
      try { sound ??= new (window.AudioContext || window.webkitAudioContext)(); sound.resume(); } catch { sound = null; }
      end = Date.now() + s.timer * 60000; native({ timer: s.timer * 60, text: `${s.t}: time's up` });
      const tick = () => { const l = Math.ceil((end - Date.now()) / 1000); if (l > 0) t.textContent = `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')} left`; else { clearInterval(clock); t.textContent = "Time's up"; t.classList.add('up'); ring(); } };
      tick(); clock = setInterval(tick, 500);
    });
    txt.replaceChildren(el('h2', {}, s.t), el('p', {}, s.h), t || '');
    txt.style.animation = 'none'; txt.getBoundingClientRect(); txt.style.animation = '';
    marks(); place();
    if (steps[step + 1]) new Image().src = steps[step + 1].i;
  };
  const marks = () => { pull.querySelectorAll('i').forEach((m) => m.remove()); steps.forEach((_, k) => k > step && pull.prepend(el('i', { class: k === step + 1 ? 'n' : '', style: { left: reach(k) + 'px' } }))); };
  let p0 = null, dx = 0, quiet = 0;
  const next = () => { native({ tap: true }); tell('step', { dish: dish.id, value: step + 1 }); go(step + 1); };
  handle.addEventListener('pointerdown', (e) => { p0 = e.clientX; dx = 0; handle.setPointerCapture(e.pointerId); rib.style.transition = 'none'; pull.classList.remove('nudge'); });
  handle.addEventListener('pointermove', (e) => { if (p0 == null) return; dx = Math.max(-10, e.clientX - p0); place(dx); });
  const drop = (e) => { if (p0 == null) return; p0 = null; rib.style.transition = ''; if (Math.abs(dx) > 6) quiet = Date.now() + 350; if (dx > 45 && e.type === 'pointerup') next(); else place(); };
  handle.addEventListener('pointerup', drop); handle.addEventListener('pointercancel', drop);
  handle.addEventListener('click', () => { if (Date.now() > quiet) next(); });
  pull.append(handle);
  addEventListener('resize', place);
  const served = () => {
    tell('served', { dish: dish.id, seconds: Math.round((Date.now() - started) / 1000) });
    note.textContent = 'Done'; lamp?.release(); native({ awake: false }); handle.remove(); pull.querySelectorAll('i').forEach((m) => m.remove()); place();
    pic.replaceChildren(glow, el('img', { src: dish.img, alt: dish.name }));
    const rate = el('div', { class: 'rate' }, [['Loved it', 'loved'], ['It was OK', 'ok'], ["Didn't work", 'no']].map(([t, v]) => btn(t, () => { tell('rating', { dish: dish.id, value: v }); rate.replaceChildren(el('p', { style: { margin: 0 }, role: 'status' }, 'Thanks, that helps the kitchen.')); }, 'alt')));
    txt.replaceChildren(el('h2', {}, 'Dinner is served'), el('p', {}, 'Eat it while it\'s hot. How was it?'), rate);
    row.replaceChildren(el('button', { type: 'button', onclick: () => menu() }, 'Order something else'), el('button', { type: 'button', onclick: home }, 'New photos'));
    row.style.paddingRight = '12px';
  };
  draw();
}

document.getElementById('logo').addEventListener('click', home);
tell('open');
home();
