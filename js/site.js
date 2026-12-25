// What every page of the site shares: the stacks, the photos, the parts list, the time travel button.
// Every page reads without this file.

const $ = (id) => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// The front page used to have other names for its parts. Links to them still arrive.
const MOVED = { '#stack': '#skills', '#story': '#about', '#work': '#workshopos', '#top': '#start' };
if (MOVED[location.hash]) location.replace(MOVED[location.hash]);

// ---------- A stack of screens opens when it reaches the middle of the screen ----------
const seen = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-open', e.isIntersecting)), { rootMargin: '-22% 0px -26%' });
for (const m of all('.mini, .pile')) seen.observe(m);

// ---------- A short silent clip plays only while it is on the screen ----------
// With reduced motion or Save-Data the picture under it stays: it is the clip's first frame.
const clips = all('.sheet video');
if (clips.length && !calm && !navigator.connection?.saveData) {
  const watch = new IntersectionObserver((es) => es.forEach(({ target, isIntersecting }) => { if (isIntersecting) target.play().catch(() => {}); else target.pause(); }), { threshold: .5 });
  for (const v of clips) { v.addEventListener('playing', () => v.classList.add('is-on'), { once: true }); watch.observe(v); }
}

// ---------- On site: swipe, press or use the arrow keys ----------
const film = $('film');
if (film) {
  const prints = [...film.children], [prev, next] = all('.site__go button');
  let tick = 0;
  const turn = () => {
    tick = 0; const mid = film.scrollLeft + film.clientWidth / 2;
    prints.forEach((f) => { const d = clamp((f.offsetLeft + f.offsetWidth / 2 - mid) / f.offsetWidth, -1, 1); f.style.setProperty('--d', calm ? 0 : d.toFixed(3)); f.style.setProperty('--far', calm ? 0 : Math.abs(d).toFixed(3)); });
    prev.disabled = film.scrollLeft < 8; next.disabled = film.scrollLeft > film.scrollWidth - film.clientWidth - 8;
  };
  film.addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(turn); }, { passive: true });
  const slide = (by) => film.scrollBy({ left: by * prints[0].offsetWidth, behavior: calm ? 'instant' : 'smooth' });
  prev.addEventListener('click', () => slide(-1)); next.addEventListener('click', () => slide(1));
  film.addEventListener('keydown', (e) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); slide(by); } });
  if (innerWidth > 820 && prints.length > 2) film.scrollLeft = prints[0].offsetWidth;
  turn(); addEventListener('resize', turn);
}

// ---------- What I use, and where: press a project, and only its tools stay bright ----------
const table = $('tools-table'), say = $('tools-say');
if (table) {
  const hint = say.textContent, rows = all('tbody tr', table);
  table.addEventListener('click', (e) => {
    const b = e.target.closest('thead button'); if (!b) return;
    const id = table.dataset.only === b.dataset.of ? undefined : b.dataset.of;
    if (id) table.dataset.only = id; else delete table.dataset.only;
    for (const x of all('thead button', table)) x.setAttribute('aria-pressed', x.dataset.of === id);
    for (const r of rows) r.classList.toggle('is-off', !!id && !r.dataset.used.split(' ').includes(id));
    for (const d of all('td', table)) d.classList.toggle('is-one', d.dataset.of === id);
    say.textContent = id ? `${b.textContent} uses ${rows.filter((r) => !r.classList.contains('is-off')).length} of these ${rows.length}. Press it again to see all.` : hint;
  });
}

// ---------- Time travel: the wheels roll back, then the old site opens ----------
const odo = document.querySelector('.odo'), wheels = all('.odo__wheels b');
const year = (y) => [...String(y)].forEach((d, i) => wheels[i].style.setProperty('--n', d));
let going = false;
const leave = (y, href) => { if (going) return; going = true; year(y); document.body.classList.add('is-leaving'); setTimeout(() => { location.href = href; }, 1150); };
odo.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') year(1997); });
odo.addEventListener('pointerleave', () => { if (!going) year(2026); });
odo.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || calm) return; e.preventDefault(); leave(1997, odo.href); });
// "Take me to 2001", said to the agent (js/agent-front.js), leaves the same way. The chat goes along.
document.addEventListener('timetravel', ({ detail: y }) => { const href = `${odo.pathname}?y=${y}#agent`; if (calm) location.href = href; else leave(y, href); });
addEventListener('pageshow', () => { going = false; year(2026); document.body.classList.remove('is-leaving'); });

// ---------- Where you are, and what time it is in Kerala ----------
const marks = all('.top__nav a, .tabs a').filter((a) => a.getAttribute('href').startsWith('#'));
if (marks.length > 2) { // the front page: the section in the middle of the screen is the one you are in
  const here = new IntersectionObserver((es) => es.filter((e) => e.isIntersecting).forEach(({ target }) => {
    for (const a of marks) { if (a.hash === `#${target.id}`) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
  }), { rootMargin: '-50% 0px -50%' });
  for (const id of new Set(marks.map((a) => a.hash.slice(1)))) if ($(id)) here.observe($(id));
}

const tell = () => { $('clock').textContent = `It is ${new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })} there now.`; };
if ($('clock')) { tell(); setInterval(tell, 20000); }
