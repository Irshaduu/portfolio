// What every page of the site shares: the stacks, the clips, the photos, the time travel button, the clock.
// Every page reads without this file.

const $ = (id) => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// The front page used to have other names for its parts. Links to them still arrive.
const MOVED = { '#stack': '#skills', '#story': '#about', '#work': '#workshopos', '#top': '#start' };
const moved = MOVED[location.hash];
if (moved === '#workshopos') history.replaceState(null, '', moved); // exploded.js goes to the drawing. The browser must not go there too, or the two pull against each other
else if (moved) { // at once, without a glide, until the page has loaded
  const html = document.documentElement; html.style.scrollBehavior = 'auto'; location.replace(moved);
  addEventListener('load', () => setTimeout(() => { html.style.scrollBehavior = ''; }, 200), { once: true });
}

// ---------- A stack of screens opens when it reaches the middle of the screen ----------
const seen = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('is-open', e.isIntersecting)), { rootMargin: '-22% 0px -26%' });
for (const m of all('.mini, .pile')) seen.observe(m);

// ---------- A short silent clip plays only while it is on the screen ----------
// With reduced motion or Save-Data the picture under it stays: it is the clip's first frame.
const clips = all('.sheet video, .slab video');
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

// ---------- Time travel: the wheels roll back, then the old site opens ----------
const odo = document.querySelector('.odo'), wheels = all('.odo__wheels b');
const year = (y) => [...String(y)].forEach((d, i) => wheels[i].style.setProperty('--n', d));
let going = false;
const leave = (y, href) => { if (going) return; going = true; year(y); document.body.classList.add('is-leaving'); setTimeout(() => { location.href = href; }, 1150); };
odo.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') year(1997); });
odo.addEventListener('pointerleave', () => { if (!going) year(2026); });
// The button, and the front page's dial: a link that travels carries its year
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-year]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || calm) return; e.preventDefault(); leave(a.dataset.year, a.href); });
// "Take me to 2001", said to the agent (js/agent-front.js), leaves the same way. The chat goes along.
document.addEventListener('timetravel', ({ detail: y }) => { const href = `${odo.pathname}?y=${y}#agent`; if (calm) location.href = href; else leave(y, href); });
addEventListener('pageshow', () => { going = false; year(2026); document.body.classList.remove('is-leaving'); });

// ---------- What time it is in Kerala ----------
const tell = () => {
  const now = new Date(), zone = { timeZone: 'Asia/Kolkata' }, time = now.toLocaleTimeString('en-IN', { ...zone, hour: 'numeric', minute: '2-digit' });
  $('clock').textContent = `It is ${time} there now.`;
  if ($('pm-time')) { $('pm-time').textContent = time; $('pm-day').textContent = now.toLocaleDateString('en-GB', { ...zone, day: 'numeric', month: 'short', year: 'numeric' }); } // the postmark on the front page
};
if ($('clock')) { tell(); setInterval(tell, 20000); }
