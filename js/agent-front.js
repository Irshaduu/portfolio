// Irshad's Agent on the front page: Robo's face in all its places, the box in the agent's own part, and what
// the chat has to know about this page. The chat itself is js/agent.js, the same as on the time travel pages.
// It is loaded the first time someone asks for it.

import { FRONT } from './assistant/places.js';
import { goTo, partNow } from './front.js';
import { load } from './load.js';

const button = document.querySelector('.agent-launch'), panel = document.getElementById('agent'), form = panel.querySelector('.agent__form');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Robo ----------
// He is the practice player in Word Hunt: the same drawing (index.html) and the same sums as in the
// game (letters.js there). His two eyes sit on a ball of glass. When he looks aside they slide round it,
// lean with its curve and get narrower.

// Also in the chat's header, on the bench, on the card in the agent's part, on the stack of his tools, and on the stamp. His colours are kept once, in the button.
const robo = button.querySelector('.robo').cloneNode(true);
robo.querySelector('defs').remove();
for (const place of [panel.querySelector('.agent-face'), document.querySelector('.thing__ball'), document.querySelector('.ag__robo'), document.querySelector('.stood--robo'), document.querySelector('.stamp__robo')]) place?.append(robo.cloneNode(true));
const faces = [...document.querySelectorAll('.robo')];
const EYES = [[-17, 18], [17, 18]]; // where on the ball, in degrees from the middle of his face
const AHEAD = [13, 0]; // his usual look: a little to the right

// One face turned by so many degrees: to the side, and up
function turn(face, yaw, pitch) {
  const degree = Math.PI / 180;
  EYES.forEach(([a, b], i) => {
    const x = (a + yaw) * degree, y = (b + pitch) * degree;
    const at = `${(60 + 40 * Math.sin(x) * Math.cos(y)).toFixed(1)}px, ${(62 - 40 * Math.sin(y)).toFixed(1)}px`;
    const lean = (-Math.atan(Math.sin(x) * Math.tan(y)) / degree).toFixed(1);
    face.querySelectorAll('.robo__eye')[i].style.cssText = `transform: translate(${at}); --lean: ${lean}deg; --w: ${Math.cos(x).toFixed(2)}; --h: ${Math.cos(y).toFixed(2)}`;
  });
}
// All of them look the same way
function look(dx = 0, dy = 0) {
  const far = Math.hypot(dx, dy), way = far ? [Math.round(dx / far * 3) * 12, Math.round(-dy / far * 2) * 6] : AHEAD;
  for (const face of faces) turn(face, ...way);
}

// With a mouse each of them looks at the pointer. A face that nobody sees stays as it is.
let aim = 0, thinking = 0;
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  addEventListener('pointermove', ({ clientX, clientY }) => {
    if (aim || thinking) return;
    aim = requestAnimationFrame(() => {
      aim = 0;
      for (const face of faces) {
        const r = face.getBoundingClientRect();
        if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
        const dx = clientX - r.left - r.width / 2, dy = clientY - r.top - r.height / 2, far = Math.hypot(dx, dy) || 1, near = Math.min(1, far / 160);
        turn(face, dx / far * 34 * near, -dy / far * 20 * near);
      }
    });
  }, { passive: true });
}

// Now and then he blinks, or looks to one side and back. Between two of them nothing runs.
const rand = (from, to) => from + Math.random() * (to - from);
const shut = (on) => faces.forEach((face) => face.classList.toggle('is-blink', on));
const blink = () => { shut(true); setTimeout(shut, 130, false); };
const glance = () => { look(Math.random() < .5 ? -1 : 1, rand(-.6, .4)); setTimeout(() => { if (!thinking) look(); }, 1300); };
const live = () => {
  setTimeout(live, rand(2200, 4800));
  if (!thinking && !document.hidden && !calm.matches) (Math.random() < .3 ? glance : blink)();
};
setTimeout(live, 2000);

// While the chat loads, or the AI thinks, he looks up, from one side to the other.
function think(on) {
  clearInterval(thinking);
  thinking = 0;
  if (!on) return look();
  let side = 1;
  const swing = () => { side = -side; look(side, -1); };
  swing();
  thinking = calm.matches ? 0 : setInterval(swing, 900);
}
new MutationObserver(() => think(form.classList.contains('is-busy'))).observe(form, { attributeFilter: ['class'] });

// ---------- The chat ----------

const page = {
  page: 'front',
  root: document.documentElement,
  places: FRONT,
  get reducedMotion() { return calm.matches; },
  goTo: (year) => document.dispatchEvent(new CustomEvent('timetravel', { detail: year })), // js/site.js
  // An answer about a part of the page: go there as the menu does, and light up its title for a moment
  show: (id) => {
    if (id === '#workshopos') { document.querySelector('.top a[href="#workshopos"]').click(); return true; }
    const el = document.getElementById(FRONT[id][1].slice(1));
    goTo(el);
    const title = el.matches('.spot') ? el.nextElementSibling.querySelector('h2') : el.matches('.cat') ? el.querySelector('h2') : null;
    if (title) setTimeout(light, calm.matches ? 0 : 750, title);
    return true;
  },
  // For the AI: which part the visitor sees. Its name for it is the address of the time travel page, like #stack.
  onScreen: () => { const id = `#${partNow()}`; return FRONT[id] ? id : Object.keys(FRONT).find((key) => FRONT[key][1] === id); },
};
function light(title) {
  const r = title.getBoundingClientRect(), ring = document.createElement('div');
  ring.className = 'agent-spot';
  ring.style.cssText = `left: ${r.left + scrollX - 12}px; top: ${r.top + scrollY - 10}px; width: ${r.width + 24}px; height: ${r.height + 20}px`;
  document.body.append(ring);
  setTimeout(() => ring.remove(), 2800);
}

// Kept as the promise, so a second tap while it loads waits for the same chat. On a phone the button
// stays in sight while the chat is open, and closes it again.
let agent = null;
async function open(opener, ask) {
  const closes = opener === button && !panel.hidden, first = !agent;
  if (first) think(true);
  agent ??= load(new URL('./agent.js', import.meta.url)).then((module) => module.mount(page));
  try {
    const chat = await agent;
    if (ask) ask(chat);
    else if (closes) chat.close();
    else chat.open();
  } catch (err) {
    agent = null; // let the next tap try again
    console.error('The agent failed to load', err);
  }
  if (first) think(false);
}

// The box in the agent's part: a job post or a question goes to the chat, and Enter sends it, as in the chat. The
// buttons under it have ready answers, like the chat's own.
const box = document.getElementById('ask'), text = box.elements.q;
box.addEventListener('submit', (e) => {
  e.preventDefault();
  const question = text.value.trim();
  if (!question) return text.focus();
  open(box, (chat) => chat.ask(question));
  text.value = '';
});
text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); box.requestSubmit(); } });
document.getElementById('ask-try').addEventListener('click', (e) => {
  const chip = e.target.closest('button');
  if (chip) open(chip, (chat) => chat.ask(chip.textContent, { tapped: true }));
});

document.addEventListener('click', (e) => {
  const opener = e.target.closest('[data-agent-open], a[href$="time-travel/#agent"]');
  if (!opener || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const { ask } = opener.dataset; // a link may bring its question along, like the one on the postcard
  open(opener, ask && ((chat) => chat.ask(ask, { tapped: true })));
});
if (location.hash === '#agent') open();

// Back from a trip in time: the chat may have gone on there
addEventListener('pageshow', (e) => { if (e.persisted) agent?.then((chat) => chat.refresh(), () => {}); });
