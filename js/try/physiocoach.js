// One ten-second hold, the way PhysioCoach does it: the clock counts, and the voice follows.
// The words are the app's own, in both languages. The voice is the visitor's browser.

import { SAY, hush, malayalam, speak, wait } from './coach.js';

const on = document.getElementById('hands');

on.innerHTML = `<div class="hold">
  <div class="hold__ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88"/><circle class="hold__go" cx="100" cy="100" r="88" pathLength="100" transform="rotate(-90 100 100)"/></svg><p><b>10</b><span>seconds</span></p></div>
  <div class="hold__do">
    <p class="hold__say" role="status">Ready when you are.</p>
    <p class="do"><button class="btn" type="button">Start</button><span class="hold__lang" role="group" aria-label="Language" hidden><button type="button" data-l="en" aria-pressed="true">English</button><button type="button" data-l="ml" aria-pressed="false" lang="ml">മലയാളം</button></span></p>
  </div>
</div>`;
const ring = on.querySelector('.hold__go'), count = on.querySelector('.hold__ring b'), unit = on.querySelector('.hold__ring span'), say = on.querySelector('.hold__say'), go = on.querySelector('.btn'), langs = on.querySelector('.hold__lang');
let lang = 'en', run = 0;

malayalam((can) => { langs.hidden = !can; });
const stop = (text) => { run += 1; hush(); go.textContent = 'Start'; ring.style.setProperty('--v', 0); ring.style.transitionDuration = '.3s'; count.textContent = '10'; unit.textContent = 'seconds'; if (text) say.textContent = text; };

go.addEventListener('click', async () => {
  if (go.textContent === 'Stop') return stop('Stopped. Ready when you are.');
  const me = ++run; hush(); go.textContent = 'Stop'; say.textContent = 'Hold'; count.textContent = '0'; unit.textContent = 'hold';
  await speak(SAY[lang].hold, lang, 1200); if (me !== run) return;
  ring.style.transitionDuration = '1s';
  for (let s = 1; s <= 10; s++) { count.textContent = s; ring.style.setProperty('--v', s * 10); speak(String(s), lang, 900); await wait(1000); if (me !== run) return; }
  say.textContent = 'And relax. Great job on that set.'; unit.textContent = 'done'; go.textContent = 'Again'; await speak(SAY[lang].done, lang, 5000);
});
langs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; lang = b.dataset.l; for (const x of langs.children) x.setAttribute('aria-pressed', String(x === b)); stop('Ready when you are.'); });
