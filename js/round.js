// One round of Word Hunt on the front page, for one player: the whole screen turns into the board. In the real
// game friends hunt with you, and the word shows for six seconds. The words are those of js/try/words.js.

import { COLOURS, WORDS, between, mix } from './try/words.js';

const MANY = 71; // as in the real game
const ALL = [...WORDS, ...'software extended variable multiple specific document training probably computer february mountain teacher kitchen market orange bridge station winter pencil camera island music paper'.split(' ')];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), some = (list, random = Math.random) => list[Math.floor(random() * list.length)];

// ---------- The words that spill out of the phone: always the same ones, in the same places ----------
export const spill = (box) => {
  let seed = 11; const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const wide = innerWidth > 820, cols = wide ? 6 : 4, rows = wide ? 10 : 8, words = mix(ALL, random);
  box.innerHTML = Array.from({ length: cols * rows }, (_, i) => {
    const x = (i % cols + between(.2, .8, random)) / cols * 100, y = (Math.floor(i / cols) + between(.2, .8, random)) / rows * 100, near = 1 - Math.min(1, Math.hypot((x - (wide ? 58 : 50)) / 62, (y - 50) / 70));
    return `<span style="--x:${x.toFixed(1)}%;--y:${y.toFixed(1)}%;--k:${some(COLOURS, random)};--s:${between(17, 34, random).toFixed(0)}px;--w:${Math.round(between(480, 760, random))};--z:${Math.round(between(84, 120, random))}%;--r:${between(-20, 20, random).toFixed(0)}deg;--o:${(.12 + near * .7).toFixed(2)}">${words[i % words.length]}</span>`;
  }).join('');
};

// ---------- The round ----------
const round = document.getElementById('round'), one = (q) => round.querySelector(q), board = one('.round__board'), card = one('.round__card'), says = card.firstElementChild, again = card.querySelector('button'), time = one('.round__time'), say = one('.round__say'), live = one('[role=status]');
let target = '', began = 0, raf = 0, timer = 0, best = Infinity;

const deal = () => { // as many columns as this screen likes: a word's place is about twice as wide as it is tall
  const W = board.clientWidth, H = board.clientHeight, off = (n) => Math.abs(W / n / (H / Math.ceil(MANY / n)) - 2.1), cols = [4, 5, 6, 7, 8, 9, 10].sort((a, b) => off(a) - off(b))[0];
  const place = W / cols, base = clamp(H / Math.ceil(MANY / cols) * .36, 15, 34), list = mix(ALL).slice(0, MANY);
  board.style.setProperty('--cols', cols);
  board.innerHTML = list.map((w, i) => {
    const wide = between(.82, 1.18), size = Math.min(base * between(.8, 1.3), place * .94 / (w.length * wide * .62)), col = i % cols; // a long word stays inside its place
    return `<button type="button" tabindex="-1" style="--k:${some(COLOURS)};--r:${between(-17, 17).toFixed(1)}deg;--s:${size.toFixed(1)}px;--x:${between(col ? -12 : 0, col < cols - 1 ? 12 : 0).toFixed(0)}%;--y:${between(-24, 24).toFixed(0)}%;--w:${Math.round(between(480, 760))};--z:${Math.round(wide * 100)}%"><span>${w}</span></button>`;
  }).join('');
  target = some(list);
};
const run = () => { const left = Math.max(0, 100 - (performance.now() - began) / 1000); time.textContent = left.toFixed(1); if (left) raf = requestAnimationFrame(run); else over(false); };
const over = (won) => {
  cancelAnimationFrame(raf); raf = 0; const took = (performance.now() - began) / 1000; board.classList.remove('is-on'); round.classList.add('is-done');
  const it = [...board.children].find((b) => b.textContent === target), x = (it.offsetLeft + it.offsetWidth / 2) / innerWidth; it.classList.add('is-it');
  it.style.setProperty('--from', x < .28 ? '0%' : x > .72 ? '100%' : '50%');
  card.className = `round__card ${it.offsetTop + it.offsetHeight / 2 < innerHeight / 2 + 30 ? 'is-low' : 'is-high'}`; // on the half of the screen where the word is not
  const text = won ? `Found in ${took.toFixed(1)} seconds.${took >= best ? ` Your best is ${best.toFixed(1)}.` : ''}` : 'Your time is up. The word was here.'; if (won) best = Math.min(best, took);
  timer = setTimeout(() => { says.textContent = text; card.hidden = false; live.textContent = text; again.focus({ preventScroll: true }); }, calm ? 0 : 700);
  say.textContent = won ? 'You found it' : 'Out of time';
};
const stop = () => { clearTimeout(timer); cancelAnimationFrame(raf); raf = 0; };
const start = () => {
  stop(); round.classList.remove('is-done'); board.classList.remove('is-on'); deal(); time.textContent = '100.0'; say.textContent = 'Remember this word';
  card.className = 'round__card is-word'; card.hidden = false; says.textContent = target; live.textContent = `Remember this word: ${target}`;
  timer = setTimeout(() => { card.hidden = true; say.textContent = `Find ${target}`; board.classList.add('is-on'); for (const b of board.children) b.tabIndex = 0; began = performance.now(); run(); }, 2600);
};
// The colour floods the screen from the button that was pressed
export const play = (from) => {
  const r = from.getBoundingClientRect(); round.style.setProperty('--ox', `${r.left + r.width / 2}px`); round.style.setProperty('--oy', `${r.top + r.height / 2}px`);
  round.showModal(); document.documentElement.style.overflow = 'hidden'; start();
};
again.addEventListener('click', start);
one('.round__close').addEventListener('click', () => round.close());
round.addEventListener('close', () => { stop(); document.documentElement.style.overflow = ''; });
board.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || !raf) return;
  if (b.textContent === target) return over(true);
  b.classList.remove('is-no'); void b.offsetWidth; b.classList.add('is-no');
});
