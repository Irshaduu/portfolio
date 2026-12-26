// The parts of the front page: which one is on the screen, the links to them, and what you can use in each.
// (The first screen and WorkshopOS are in exploded.js, the tools in stacks.js, the postcard in card.js, the agent in
// agent-front.js.) The page reads without this file.

import { play, spill } from './round.js';
import { SAY, hush, malayalam, speak, wait } from './try/coach.js';
import './stacks.js'; // before the parts are measured
import './card.js';

const $ = (id) => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)], one = (q, el = document) => el.querySelector(q);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- Which part is on the screen ----------
// Every part is a plate that slides over the one before it, so they lie on top of each other. The one you see at a
// height is the last one that has reached it. Before each part stands a marker (.spot), which never moves.
const top = one('.top'), parts = all('.xv, .ch, .two > .cat'), marks = all('.top__nav a, .tabs a').filter((a) => a.getAttribute('href').startsWith('#')), button = one('.agent-launch');
const alone = (s) => !s.matches('.two > .cat') || s.getBoundingClientRect().left < 1; // the catering plan is a part of its own only where it has the whole width
const at = (y) => parts.findLast((s) => alone(s) && s.getBoundingClientRect().top <= y) ?? parts[0];
const nameOf = (s) => s.id || s.previousElementSibling.id;
export const partNow = () => nameOf(at(innerHeight / 2));

// The bar at the top takes the colours of the part under it (--field and --on in css/front.css, and --field-b and --on-b
// for the right half of two that stand side by side). The part in the middle of the screen is the one you are in.
let under = null, middle = null, wide = 0, tick = 0, begins = 0;
const look = () => {
  tick = 0; if (middle === parts[0] && under === parts[0] && innerWidth === wide && scrollY + innerHeight / 2 < begins) return; // still in the drawing: nothing to measure
  const mid = at(innerHeight / 2), now = at(top.offsetHeight / 2);
  if (mid !== middle || innerWidth !== wide) {
    middle = mid; const own = `#${nameOf(mid)}`, here = marks.some((a) => a.hash === own) ? own : parts.indexOf(mid) < parts.indexOf($('skills').nextElementSibling) ? '#workshopos' : '';
    for (const a of marks) { if (a.hash === here) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    button.classList.toggle('is-face', mid !== parts[0]); // past the first part the agent's button keeps only the face
    button.classList.toggle('is-away', mid.matches(innerWidth > 1180 ? '.ag, .stand, .last' : '.ag, .last')); // and where the big Robo is on the screen, it steps aside
  }
  if (now === under && innerWidth === wide) return; under = now; wide = innerWidth;
  const css = getComputedStyle(now); for (const k of ['--field', '--on', '--field-b', '--on-b']) top.style.setProperty(k, css.getPropertyValue(k));
  top.classList.toggle('is-full', now !== parts[0]);
};
addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(look); }, { passive: true });

// A part that is no taller than the screen stays where it is, and the next one slides over it
const plates = all('.stack > .ch');
const hold = () => {
  plates.forEach((s, i) => { s.classList.remove('is-held'); s.classList.toggle('is-held', !calm && innerWidth > 820 && i < plates.length - 1 && s.offsetHeight <= innerHeight + 2); });
  begins = one('.stack').offsetTop;
};
addEventListener('resize', () => { hold(); look(); });
document.fonts?.addEventListener('loadingdone', () => { hold(); look(); });
hold(); look();

// ---------- Links to a part ----------
// A part that lies covered is still at the top of the screen, for the browser. So a link leads to the marker before it.
export const goTo = (el, behavior = calm ? 'instant' : 'smooth') => {
  const s = el.closest('.ch'), first = el.closest('.xv') || el.id === 'start'; // the bench, and the top of the page
  scrollTo({ top: first ? 0 : (s?.classList.contains('is-held') ? s.previousElementSibling : el).getBoundingClientRect().top + scrollY, behavior });
};
document.addEventListener('click', (e) => { // #workshopos has its own way (exploded.js)
  const a = e.target.closest('a[href^="#"]'), el = a && a.hash !== '#workshopos' && $(a.hash.slice(1)); if (!el || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault(); if (location.hash !== a.hash) history.pushState(null, '', a.hash);
  goTo(el); el.tabIndex = -1; el.focus({ preventScroll: true }); // the keyboard goes along
});
// A link from elsewhere, like /#skills: the browser goes there by itself, but it may aim before the site's font has come,
// and the font moves the parts. So the page goes there once more, unless the visitor has moved already. (A page that is
// loaded again stays where it was. #workshopos has its own way.)
const goal = location.hash.length > 1 && $(location.hash.slice(1));
if (goal && goal.closest('.stack') && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
  let moved = false; for (const e of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(e, () => { moved = true; }, { once: true, passive: true });
  const go = () => { if (!moved && performance.now() < 8000) goTo(goal, 'instant'); };
  const arrive = () => { setTimeout(go, 30); setTimeout(go, 160); }; // twice, because the browser's own glide may still add a few pixels to the first
  addEventListener('load', arrive); document.fonts?.addEventListener('loadingdone', arrive);
}
// The keyboard may move to something in a part that another one has covered. Then that part comes back on top.
one('.stack').addEventListener('focusin', ({ target }) => {
  const s = target.closest('.ch'); if (!s?.classList.contains('is-held') || !target.matches(':focus-visible')) return;
  const r = target.getBoundingClientRect(), seen = document.elementFromPoint(clamp(r.left + r.width / 2, 1, innerWidth - 2), clamp(r.top + r.height / 2, 1, innerHeight - 2));
  if (seen && !s.contains(seen)) goTo(s, 'instant');
});

// ---------- Word Hunt: one round (round.js) ----------
spill($('spill'));
$('play').addEventListener('click', (e) => play(e.currentTarget));

// ---------- PhysioCoach: one hold of ten seconds, counted out loud ----------
const ring = $('coach'), count = $('coach-n'), note = $('coach-say'), langs = $('coach-lang'), DEG = Math.PI / 180;
const on = (d) => [100 + 88 * Math.sin(d * DEG), 100 - 88 * Math.cos(d * DEG)].map((v) => v.toFixed(2)).join(' ');
one('g', ring).innerHTML = Array.from({ length: 10 }, (_, i) => `<path d="M${on(i * 36 + 2)}A88 88 0 0 1 ${on(i * 36 + 34)}"/>`).join('');
const seconds = all('path', ring); let lang = 'en', turn = 0;
const empty = () => seconds.forEach((s) => s.classList.remove('is-on'));
const stop = (text) => { turn += 1; hush(); delete ring.dataset.on; empty(); count.textContent = 'Hold'; note.textContent = text; };
ring.addEventListener('click', async () => {
  if ('on' in ring.dataset) return stop('Stopped. Press to start');
  const me = ++turn; hush(); ring.dataset.on = ''; empty(); count.textContent = '0'; note.textContent = 'hold';
  await speak(SAY[lang].hold, lang, 1200); if (me !== turn) return;
  for (let s = 1; s <= 10; s++) { count.textContent = s; seconds[s - 1].classList.add('is-on'); speak(String(s), lang, 900); await wait(1000); if (me !== turn) return; }
  count.textContent = 'Relax'; note.textContent = 'Press to do it again'; delete ring.dataset.on; speak(SAY[lang].done, lang, 5000);
});
malayalam((can) => { langs.hidden = !can; });
langs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; lang = b.dataset.l; for (const x of langs.children) x.setAttribute('aria-pressed', String(x === b)); stop('Press, and look away'); });

// ---------- The dial through the years of the web ----------
const range = $('year'), years = all('#dial-years a'), wheels = all('#wheels b'), strip = $('strip'), go = $('dial-go');
const dial = (i) => {
  const y = years[i].textContent; [...y].forEach((d, k) => wheels[k].style.setProperty('--n', d)); strip.style.setProperty('--n', i);
  go.textContent = `Go to ${y}`; go.href = years[i].href; go.dataset.year = y; range.setAttribute('aria-valuetext', y); years.forEach((a, k) => a.classList.toggle('is-on', k === i));
};
range.addEventListener('input', () => dial(+range.value)); dial(+range.value);
// Without this file each year is a link of its own. With it, a year turns the dial first.
$('dial-years').addEventListener('click', (e) => { const i = years.indexOf(e.target); if (i < 0 || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); range.value = i; dial(i); });
