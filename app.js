const FLAVOURS = [
  { id: 'lemon', name: 'Lemon zest', img: 'yellow', price: 2.5, bg: '#f7d65c', deep: '#e9b62a', ink: '#3a2a00',
    desc: 'Sicilian lemon curd glaze with candied pearls. Sharp first, sweet after.', fruit: ['lemons', 'half-lemon', 'peel', 'lemon-flower', 'blossom'] },
  { id: 'blueberry', name: 'Blueberry sky', img: 'blue', price: 2.5, bg: '#86d3f2', deep: '#3fb2e3', ink: '#06324a',
    desc: 'Blueberry and vanilla glaze with rainbow strands, a Saturday favourite.', fruit: ['blueberries', 'blueberries2', 'leaf', 'blueberries'] },
  { id: 'strawberry', name: 'Strawberry pink', img: 'pink', price: 2.5, bg: '#f7a3bf', deep: '#ec6f98', ink: '#4a0c22',
    desc: 'Roasted strawberry glaze over a vanilla-bean brioche ring.', fruit: ['strawberries', 'strawberry', 'strawberry-leaf', 'strawberry'] },
  { id: 'matcha', name: 'Matcha pistachio', img: 'green', price: 2.5, bg: '#9ccc72', deep: '#5e9d3a', ink: '#14300a',
    desc: 'Ceremonial matcha glaze, crushed pistachio and sugar pearls.', fruit: ['leaves', 'leaf', 'avocado-half', 'leaves'] },
];
const byId = Object.fromEntries(FLAVOURS.map(f => [f.id, f]));
// index 0 = Monday; null = closed
const HOURS = [null, [7, 16], [7, 16], [7, 16], [7, 16], [8, 16], [9, 14]];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const fmtH = h => `${Math.floor(h)}:${h % 1 ? '30' : '00'}`;
const dayIdx = d => (d.getDay() + 6) % 7;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const gbp = n => '£' + n.toFixed(2);
const $ = s => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function load(k, f) { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } }

let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }

/* ---------- 3D carousel ---------- */
const ring = $('#ring'), thumbs = $('#thumbs');
const N = FLAVOURS.length;
let active = 0, pos = 0, vel = 0, spin = 0;
const items = FLAVOURS.map((f, i) => {
  const el = document.createElement('div');
  el.className = 'd3';
  el.innerHTML = `<img src="img/${f.img}.webp" alt="${f.name} donut" width="587" height="584" draggable="false">`;
  el.addEventListener('click', () => go(i));
  ring.appendChild(el);
  const b = document.createElement('button');
  b.role = 'tab'; b.className = 'thumb'; b.setAttribute('aria-label', f.name);
  b.innerHTML = `<img src="img/${f.img}.webp" alt="" width="56" height="56">`;
  b.addEventListener('click', () => go(i));
  thumbs.appendChild(b);
  return el;
});

function go(i) {
  // shortest way round the wheel
  const target = ((i % N) + N) % N;
  let d = target - (((Math.round(pos) % N) + N) % N);
  if (d > N / 2) d -= N; if (d < -N / 2) d += N;
  goal = Math.round(pos) + d;
  active = target;
  paint();
  restartAuto();
}
let goal = 0;

function paint() {
  const f = FLAVOURS[active];
  const r = document.documentElement.style;
  r.setProperty('--bg', f.bg); r.setProperty('--deep', f.deep); r.setProperty('--ink', f.ink);
  document.querySelector('meta[name=theme-color]').content = f.bg;
  $('#flavName').textContent = f.name;
  $('#flavDesc').textContent = f.desc;
  $('#heroPrice').textContent = gbp(f.price);
  [...thumbs.children].forEach((b, i) => { b.setAttribute('aria-selected', i === active); b.tabIndex = i === active ? 0 : -1; });
  const fr = $('#fruit');
  fr.classList.remove('in');
  setTimeout(() => {
    fr.innerHTML = f.fruit.map((n, k) => `<img class="fr f${k}" src="img/${n}.webp" alt="">`).join('');
    requestAnimationFrame(() => fr.classList.add('in'));
  }, reduce ? 0 : 220);
}

function frame(t) {
  // critically-damped spring toward goal
  const k = 0.09, damp = 0.72;
  vel = (vel + (goal - pos) * k) * damp;
  pos += vel;
  if (Math.abs(goal - pos) < 0.0005 && Math.abs(vel) < 0.0005) pos = goal;
  spin = reduce ? 0 : t * 0.006;
  const wide = innerWidth > 860;
  const R = wide ? Math.min(innerHeight * 0.52, 430) : Math.min(innerWidth * 0.4, 190);
  items.forEach((el, i) => {
    const th = (i - pos) * (2 * Math.PI / N);
    const y = Math.sin(th) * R, z = (Math.cos(th) - 1) * R * 0.9;
    const x = wide ? (Math.cos(th) - 1) * R * 0.55 : 0;
    const front = (Math.cos(th) + 1) / 2;
    el.style.transform = `translate3d(${x}px,${y}px,${z}px) rotateX(${Math.sin(th) * -28}deg) rotateZ(${spin + i * 40}deg)`;
    el.style.opacity = (0.35 + front * 0.65).toFixed(3);
    el.style.zIndex = Math.round(front * 100);
    el.style.filter = `blur(${((1 - front) * 2.5).toFixed(2)}px)`;
  });
  requestAnimationFrame(frame);
}

let auto;
function restartAuto() { clearInterval(auto); if (!reduce) auto = setInterval(() => go(active + 1), 6000); }
$('#prev').onclick = () => go(active - 1);
$('#next').onclick = () => go(active + 1);
thumbs.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { go(active + 1); thumbs.children[active].focus(); }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { go(active - 1); thumbs.children[active].focus(); }
});
const hero = $('.hero');
hero.addEventListener('mouseenter', () => clearInterval(auto));
hero.addEventListener('mouseleave', restartAuto);
let sy = null;
const stage = $('#stage');
stage.addEventListener('pointerdown', e => { sy = [e.clientX, e.clientY]; });
addEventListener('pointerup', e => {
  if (!sy) return;
  const dx = e.clientX - sy[0], dy = e.clientY - sy[1]; sy = null;
  const d = Math.abs(dy) > Math.abs(dx) ? dy : dx;
  if (Math.abs(d) > 40) go(active + (d < 0 ? 1 : -1));
});
stage.addEventListener('wheel', e => {
  if (Math.abs(e.deltaY) < 30 || stage.dataset.lock) return;
  e.preventDefault(); stage.dataset.lock = 1; setTimeout(() => delete stage.dataset.lock, 600);
  go(active + (e.deltaY > 0 ? 1 : -1));
}, { passive: false });

/* ---------- flavour grid ---------- */
$('#grid').innerHTML = FLAVOURS.map(f => `
  <article class="card" style="--c:${f.bg};--cd:${f.deep}">
    <div class="pic"><img src="img/${f.img}.webp" alt="${f.name} donut" width="587" height="584" loading="lazy"></div>
    <h3>${f.name}</h3><p>${f.desc}</p>
    <div class="buy"><span>${gbp(f.price)}</span><button class="btn sm" data-add="${f.id}">Add to box</button></div>
  </article>`).join('');

/* ---------- scroll-driven spin ---------- */
const spinSec = $('#spin'), spinImg = $('#spinImg'), steps = [...document.querySelectorAll('.steps li')];
function onScroll() {
  const r = spinSec.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
  const k = Math.min(steps.length - 1, Math.floor(p * steps.length));
  steps.forEach((s, i) => s.classList.toggle('on', i === k));
  const f = FLAVOURS[k % N];
  if (!spinImg.src.endsWith(f.img + '.webp')) spinImg.src = `img/${f.img}.webp`;
  spinSec.style.setProperty('--sc', f.bg);
  if (!reduce) spinImg.style.transform = `rotateX(${Math.sin(p * Math.PI * 2) * 35}deg) rotateY(${p * 360 * 2}deg) rotateZ(${p * 180}deg)`;
  $('.nav').classList.toggle('solid', scrollY > 40);
}
addEventListener('scroll', onScroll, { passive: true });

/* ---------- box of six ---------- */
let box = load('hoop-box', {});
const count = () => Object.values(box).reduce((s, n) => s + n, 0);
const price = () => { const n = count(); return n === 6 ? 12 : n * 2.5; };
function add(id, n) {
  if (n > 0 && count() >= 6) return toast('Your box is full. Six is the most it holds.');
  const q = Math.max(0, (box[id] || 0) + n);
  if (q) box[id] = q; else delete box[id];
  localStorage.setItem('hoop-box', JSON.stringify(box));
  if (n > 0) toast(`${byId[id].name} added · ${count()}/6`);
  renderBox();
}
function renderBox() {
  $('#bagCount').textContent = count();
  $('#picker').innerHTML = FLAVOURS.map(f => `
    <div class="pk"><img src="img/${f.img}.webp" alt="" width="64" height="64"><span>${f.name}</span>
      <div class="qty"><button aria-label="Remove one ${f.name}" data-sub="${f.id}">−</button><b>${box[f.id] || 0}</b><button aria-label="Add one ${f.name}" data-add="${f.id}">+</button></div></div>`).join('');
  const slots = Object.entries(box).flatMap(([id, n]) => Array(n).fill(id));
  $('#crate').innerHTML = Array.from({ length: 6 }, (_, i) => slots[i]
    ? `<div class="slot full"><img src="img/${byId[slots[i]].img}.webp" alt="${byId[slots[i]].name}"></div>`
    : '<div class="slot"></div>').join('');
  const n = count();
  $('#boxSum').innerHTML = n ? `${n} of 6 · <b>${gbp(price())}</b>${n < 6 ? ` · add ${6 - n} more for £12` : ' · box price'}` : 'Your box is empty. Add a flavour to start.';
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-add]'), s = e.target.closest('[data-sub]');
  if (a) add(a.dataset.add, 1);
  if (s) add(s.dataset.sub, -1);
});
$('#heroAdd').onclick = () => add(FLAVOURS[active].id, 1);
$('#bagBtn').onclick = () => $('#box').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });

/* ---------- order ---------- */
const form = $('#order');
const minDate = () => iso(new Date());
form.date.min = minDate();
function slots() {
  const v = form.date.value; if (!v) return [];
  const d = new Date(v + 'T12:00'), h = HOURS[dayIdx(d)]; if (!h) return [];
  let start = h[0] + 0.5;
  if (v === minDate()) { const now = new Date(); start = Math.max(start, Math.ceil((now.getHours() + now.getMinutes() / 60 + 1) * 2) / 2); }
  const out = []; for (let t = start; t <= h[1] - 0.5; t += 0.5) out.push(fmtH(t)); return out;
}
form.date.addEventListener('change', () => {
  const s = slots();
  form.time.innerHTML = s.length ? s.map(t => `<option>${t}</option>`).join('') : '<option value="">No slots</option>';
});
form.addEventListener('submit', e => {
  e.preventDefault();
  const err = m => ($('#err').textContent = m);
  if (!count()) return err('Add at least one donut to your box.');
  if (!form.elements.name.value.trim()) return err('Please add your name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.value)) return err('That email address looks incomplete.');
  if (!form.date.value || form.date.value < minDate()) return err('Pick a collection day from today onwards.');
  if (!slots().length) return err('No collection slots that day. We are closed on Mondays.');
  err('');
  const ref = 'HP-' + Math.random().toString(36).slice(2, 7).toUpperCase();
  const when = new Date(form.date.value + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) + ' at ' + form.time.value;
  const orders = load('hoop-orders', []);
  orders.push({ ref, name: form.elements.name.value, email: form.email.value, when, box, total: price(), at: Date.now() });
  localStorage.setItem('hoop-orders', JSON.stringify(orders));
  $('#done').hidden = false;
  $('#done').innerHTML = `<h3>Box reserved</h3><p>Reference <b>${ref}</b>. Collect on ${when} and pay ${gbp(price())} at the counter.</p><button class="btn sm" id="again">Start another box</button>`;
  form.hidden = true;
  box = {}; localStorage.removeItem('hoop-box'); renderBox();
  $('#again').onclick = () => { $('#done').hidden = true; form.hidden = false; form.reset(); };
});

/* ---------- opening hours ---------- */
$('#hours').insertAdjacentHTML('beforeend', DAYS.map((d, i) =>
  `<tr${i === dayIdx(new Date()) ? ' class="today"' : ''}><th scope="row">${d}</th><td>${HOURS[i] ? fmtH(HOURS[i][0]) + ' – ' + fmtH(HOURS[i][1]) : 'Closed'}</td></tr>`).join(''));
(function openNow() {
  const now = new Date(), i = dayIdx(now), h = HOURS[i], t = now.getHours() + now.getMinutes() / 60;
  let label;
  if (h && t >= h[0] && t < h[1]) label = `Open now · until ${fmtH(h[1])}`;
  else for (let k = 0; k < 8 && !label; k++) {
    const j = (i + k) % 7, hh = HOURS[j]; if (!hh) continue;
    if (k === 0 && t < hh[0]) label = `Closed · opens today at ${fmtH(hh[0])}`;
    else if (k > 0) label = `Closed · opens ${k === 1 ? 'tomorrow' : DAYS[j]} at ${fmtH(hh[0])}`;
  }
  const el = $('#openNow'); el.textContent = label; el.classList.toggle('is-open', label.startsWith('Open'));
})();

paint(); renderBox(); onScroll(); restartAuto(); requestAnimationFrame(frame);
