// "What I use, and where I used it", on the front page: every project stands on a stack of boards, one for each tool.
// Press a board, and every stack that has the same tool opens there and says what the tool did in that project.
// The words come from content/tools.mjs. Without JavaScript all of them are simply there to read (index.html, noscript).

const $ = (id) => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)];
const sky = $('sky'), stand = sky.closest('.stand'), say = $('tools-say'), map = $('map'), towers = [...sky.children];
const boards = all('[data-tool]', sky), of = (tool) => boards.filter((b) => b.dataset.tool === tool), level = (li) => +li.style.getPropertyValue('--k');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, swiped = matchMedia('(max-width: 1180px)'); // the same width as in css/front.css
const FIRST = boards[0].dataset.tool; // the first tool of the largest stack is open when you arrive
let open = null, near = 0; // the open tool, and the stack in front where they are swiped

// ---------- Open a tool ----------
// The boards above it, and what stands on them, go up as far as its words need. (Lower boards lie in front, so the words
// come out from behind them.) The room is measured once for each width, so a press costs a slow phone nothing.
const room = new Map(), measure = () => boards.forEach((li) => room.set(li, Math.ceil(li.querySelector('p').getBoundingClientRect().height)));
const show = (tool, from = 0) => { // `from` is the pressed stack. The others follow it, one after the other
  open = tool; const mine = tool ? of(tool) : [], last = near + Math.floor(sky.clientWidth / towers[0].offsetWidth); // the last one in sight, where they are swiped
  towers.forEach((t, i) => {
    const li = mine.find((b) => t.contains(b)), up = li ? `translateY(${-room.get(li)}px)` : '', wait = `${Math.abs(i - from) * 34}ms`;
    t.classList.toggle('is-still', swiped.matches && (i < near - 1 || i > last)); // out of sight nothing has to glide
    for (const e of t.querySelectorAll('.roof, .says, .boards li')) { const goes = !e.dataset.tool || (li && level(e) >= level(li)); e.style.transitionDelay = wait; e.style.transform = goes ? up : ''; }
    for (const b of all('[data-tool]', t)) if (b.classList.toggle('is-on', b === li) !== (b.firstChild.getAttribute('aria-expanded') === 'true')) b.firstChild.setAttribute('aria-expanded', String(b === li));
  });
  for (const i of all('i', map)) i.classList.toggle('is-on', i.dataset.of === tool);
};
const name = (t) => t.querySelector('.plate-name b').textContent;
sky.addEventListener('click', (e) => {
  const b = e.target.closest('.boards button'); if (!b) return; const li = b.parentElement, tool = li.dataset.tool; show(tool === open ? null : tool, towers.indexOf(li.closest('.tower')));
  say.textContent = open ? `${b.querySelector('b').textContent}, in ${of(tool).map((x) => name(x.closest('.tower'))).join(', ')}` : '';
});
// With a mouse, the same tool moves in all stacks before you press it
sky.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const li = e.target.closest('[data-tool]'); for (const b of boards) b.classList.toggle('is-near', !!li && b.dataset.tool === li.dataset.tool); });
sky.addEventListener('pointerleave', () => boards.forEach((b) => b.classList.remove('is-near')));

// ---------- The keyboard ----------
// Each stack is one stop for Tab. The arrows go up and down in it, and to the next stack: to the same tool, if it has it.
const buttons = (t) => all('.boards button', t), stop = (t, b) => { for (const x of buttons(t)) x.tabIndex = x === b ? 0 : -1; };
for (const t of towers) { const list = t.querySelector('.boards'); list.setAttribute('role', 'toolbar'); list.setAttribute('aria-orientation', 'vertical'); for (const li of list.children) li.setAttribute('role', 'none'); stop(t, buttons(t)[0]); }
sky.addEventListener('focusin', (e) => { const b = e.target.closest('.boards button'); if (b) stop(b.closest('.tower'), b); });
sky.addEventListener('keydown', (e) => {
  const b = e.target.closest('.boards button'); if (!b) return;
  const t = b.closest('.tower'), list = buttons(t), i = list.indexOf(b), right = swiped.matches ? 1 : -1; // side by side the largest stack stands at the right end
  const beside = (way) => { const to = towers[towers.indexOf(t) + way]; return to && (to.querySelector(`[data-tool="${b.parentElement.dataset.tool}"] button`) ?? buttons(to)[Math.min(i, buttons(to).length - 1)]); };
  const next = { ArrowDown: () => list[(i + 1) % list.length], ArrowUp: () => list.at(i - 1), Home: () => list[0], End: () => list.at(-1), ArrowRight: () => beside(right), ArrowLeft: () => beside(-right) }[e.key];
  if (!next) return; e.preventDefault(); next()?.focus();
});

// ---------- The small map of all stacks, where they are swiped ----------
map.innerHTML = towers.map((t) => `<button type="button" tabindex="-1" style="--face:${t.style.getPropertyValue('--face')}">${all('[data-tool]', t).map((li) => `<i data-of="${li.dataset.tool}"></i>`).join('')}</button>`).join('');
const marks = [...map.children], far = (t) => t.offsetLeft - towers[0].offsetLeft; let tick = 0;
const here = () => { tick = 0; const x = sky.scrollLeft, at = towers.reduce((best, t, i) => (Math.abs(far(t) - x) < Math.abs(far(towers[best]) - x) ? i : best), 0); if (at === near && marks[at].hasAttribute('aria-current')) return; near = at;
  marks.forEach((m, i) => { if (i === at) m.setAttribute('aria-current', 'true'); else m.removeAttribute('aria-current'); }); };
sky.addEventListener('scroll', () => { tick ||= requestAnimationFrame(here); }, { passive: true });
map.addEventListener('click', (e) => { const i = marks.indexOf(e.target.closest('button')); if (i >= 0) sky.scrollTo({ left: far(towers[i]), behavior: calm ? 'instant' : 'smooth' }); });

// ---------- You arrive: every stack is built from the ground up, then the first tool opens ----------
const again = () => { measure(); if (open) show(open); here(); };
again(); addEventListener('resize', again); document.fonts?.addEventListener('loadingdone', again); // the site's font comes later, and changes where the lines break
if (calm) show(FIRST);
else {
  stand.classList.add('is-waiting');
  const arrives = new IntersectionObserver((news) => { // when its top has come up to the middle of the screen, however small that is
    if (!news.some((e) => e.isIntersecting)) return; arrives.disconnect(); // all of the news: "not in sight" and "in sight" can come together, when a link leads straight here
    stand.classList.replace('is-waiting', 'is-rising'); setTimeout(() => { if (!open) show(FIRST, swiped.matches ? 0 : towers.length - 1); }, 1150);
  }, { rootMargin: '0px 0px -50%' });
  arrives.observe(stand);
}
