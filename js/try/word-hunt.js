// The heart of Word Hunt, for one player: remember a word, then find it while your time runs down.
// In the real game the board has 71 words, the word shows for six seconds, and friends hunt with you.

const on = document.getElementById('hands');
const WORDS = 'minutes soft could part down markets ray close tourism request point user mind step regular page server firm people deals wine studies rates skin third dining choice boards allowed simple web sunday public dollars digital players village title own moment tuesday been river monkey window garden rocket silver banana pocket summer yellow engine'.split(' ');
const COLOURS = ['#ff6fb1', '#ffb14f', '#5fdfe6', '#86b1ff', '#c49bff', '#6fe6ac', '#ff8080', '#ffdc6b'];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const between = (a, b) => a + Math.random() * (b - a);

on.classList.add('hands__on--dark');
on.innerHTML = `<div class="hunt">
  <p class="hunt__bar"><span class="hunt__say">Ready?</span><b class="hunt__time" aria-hidden="true">100.0</b></p>
  <div class="hunt__board"></div>
  <div class="hunt__card"><p></p><button class="btn" type="button">Start</button></div>
  <p class="sr" role="status"></p>
</div>`;
const board = on.querySelector('.hunt__board'), card = on.querySelector('.hunt__card'), words = card.querySelector('p'), start = card.querySelector('button'), time = on.querySelector('.hunt__time'), say = on.querySelector('.hunt__say'), live = on.querySelector('.sr');
let target = '', began = 0, raf = 0, best = Infinity, timer = 0;

const deal = () => {
  const many = board.clientWidth <= 560 ? 36 : 48, list = mix(WORDS).slice(0, many);
  const across = many === 36 ? 4 : 8, place = board.clientWidth / across, letter = (across === 4 ? 15 : 17) * .64; // px: a word's place, and a letter's width
  board.innerHTML = list.map((w, i) => {
    const wide = between(.82, 1.18), size = Math.min(between(.86, 1.34), place / (w.length * wide * letter)); // a long word stays inside its place
    const col = i % across, x = between(col ? -9 : 0, col < across - 1 ? 9 : 0);
    return `<button type="button" tabindex="-1" style="--k:${COLOURS[Math.floor(Math.random() * COLOURS.length)]};--r:${between(-17, 17).toFixed(1)}deg;--s:${size.toFixed(2)};--x:${x.toFixed(0)}%;--y:${between(-16, 16).toFixed(0)}%;--w:${Math.round(between(480, 760))};--z:${Math.round(wide * 100)}%"><span>${w}</span></button>`;
  }).join('');
  target = list[Math.floor(Math.random() * list.length)];
};
const run = () => { const left = Math.max(0, 100 - (performance.now() - began) / 1000); time.textContent = left.toFixed(1); if (left) raf = requestAnimationFrame(run); else end(false); };
const end = (won) => {
  cancelAnimationFrame(raf); raf = 0; const took = (performance.now() - began) / 1000; board.classList.remove('is-on'); on.querySelector('.hunt').classList.add('is-done');
  const found = [...board.children].find((b) => b.textContent === target); found?.classList.add('is-it');
  card.classList.toggle('is-up', !!found && found.offsetTop + found.offsetHeight / 2 > board.clientHeight / 2);
  best = won ? Math.min(best, took) : best;
  const text = won ? `Found in ${took.toFixed(1)} seconds. You have ${(100 - took).toFixed(1)} left for the next round.` : 'Your time is up. The word was here.';
  timer = setTimeout(() => { words.textContent = text; start.textContent = won ? 'Again' : 'Try again'; card.hidden = false; live.textContent = text; }, calm ? 0 : 750);
  say.textContent = won ? (took <= best ? 'Your best so far' : `Your best: ${best.toFixed(1)} s`) : 'Out of time';
};
start.addEventListener('click', () => {
  clearTimeout(timer); on.querySelector('.hunt').classList.remove('is-done'); deal(); time.textContent = '100.0'; say.textContent = 'Remember it';
  card.classList.remove('is-up'); card.classList.add('is-word'); words.textContent = target; live.textContent = `Remember: ${target}`; start.hidden = true;
  timer = setTimeout(() => { card.hidden = true; card.classList.remove('is-word'); start.hidden = false; say.textContent = `Find ${target}`; board.classList.add('is-on'); for (const b of board.children) b.tabIndex = 0; began = performance.now(); run(); }, 2200);
});
board.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || !raf) return;
  if (b.textContent === target) return end(true);
  b.classList.remove('is-no'); void b.offsetWidth; b.classList.add('is-no');
});
words.textContent = 'One word. A messy board. 100 seconds.'; deal();
