// Irshad's Agent on the front page: Robo's face on its button, and what the chat has to know about this
// page. The chat itself is js/agent.js, the same as on the time travel pages. It is loaded the first
// time someone asks for it.

import { FRONT } from './assistant/places.js';
import { load } from './load.js';

const button = document.querySelector('.agent-launch'), panel = document.getElementById('agent'), form = panel.querySelector('.agent__form');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Robo ----------
// He is the practice player in Word Hunt: the same drawing (index.html) and the same sums as in the
// game (letters.js there). His two eyes sit on a ball of glass. When he looks aside they slide round it,
// lean with its curve and get narrower.

panel.querySelector('.agent-face').append(button.querySelector('.robo').cloneNode(true)); // and in the chat's header
const faces = [...document.querySelectorAll('.robo')];
const EYES = [[-17, 18], [17, 18]]; // where on the ball, in degrees from the middle of his face
const AHEAD = [13, 0]; // his usual look: a little to the right

function look(dx = 0, dy = 0) {
  const far = Math.hypot(dx, dy), degree = Math.PI / 180;
  const [yaw, pitch] = far ? [Math.round(dx / far * 3) * 12, Math.round(-dy / far * 2) * 6] : AHEAD;
  EYES.forEach(([a, b], i) => {
    const x = (a + yaw) * degree, y = (b + pitch) * degree;
    const at = `${(60 + 40 * Math.sin(x) * Math.cos(y)).toFixed(1)}px, ${(62 - 40 * Math.sin(y)).toFixed(1)}px`;
    const lean = (-Math.atan(Math.sin(x) * Math.tan(y)) / degree).toFixed(1);
    for (const face of faces) face.querySelectorAll('.robo__eye')[i].style.cssText = `transform: translate(${at}); --lean: ${lean}deg; --w: ${Math.cos(x).toFixed(2)}; --h: ${Math.cos(y).toFixed(2)}`;
  });
}

// Now and then he blinks, or looks to one side and back. Between two of them nothing runs.
let thinking = 0;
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
  const turn = () => { side = -side; look(side, -1); };
  turn();
  if (!calm.matches) thinking = setInterval(turn, 900);
}
new MutationObserver(() => think(form.classList.contains('is-busy'))).observe(form, { attributeFilter: ['class'] });

// ---------- The chat ----------

const page = {
  page: 'front',
  root: document.documentElement,
  places: FRONT,
  card: 'article',
  title: 'h1, h2',
  get reducedMotion() { return calm.matches; },
  goTo: (year) => document.dispatchEvent(new CustomEvent('timetravel', { detail: year })), // js/site.js
  // The drawing is many screens tall, and js/exploded.js knows where to stop in it: go there as the menu does
  show: (id) => { if (id !== '#workshopos') return false; document.querySelector('.top a[href="#workshopos"]').click(); return true; },
};

// Kept as the promise, so a second tap while it loads waits for the same chat. On a phone the button
// stays in sight while the chat is open, and closes it again.
let agent = null;
async function open(opener) {
  const closes = opener === button && !panel.hidden, first = !agent;
  if (first) think(true);
  agent ??= load(new URL('./agent.js', import.meta.url)).then((module) => module.mount(page));
  try {
    const chat = await agent;
    if (closes) chat.close();
    else chat.open();
  } catch (err) {
    agent = null; // let the next tap try again
    console.error('The agent failed to load', err);
  }
  if (first) think(false);
}

// "Talk to it" on the agent's card leads to the time travel page. With this script it opens the chat here.
document.addEventListener('click', (e) => {
  const opener = e.target.closest('[data-agent-open], a[href$="time-travel/#agent"]');
  if (!opener || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  open(opener);
});
if (location.hash === '#agent') open();

// Back from a trip in time: the chat may have gone on there
addEventListener('pageshow', (e) => { if (e.persisted) agent?.then((chat) => chat.refresh(), () => {}); });

// The button says "Ask me" beside the drawing. Once the drawing has left the lower half of the screen it
// keeps only the face, and leaves the page to the reader.
new IntersectionObserver(([drawing]) => button.classList.toggle('is-face', !drawing.isIntersecting), { rootMargin: '-50% 0px 0px' }).observe(document.getElementById('workshopos'));
