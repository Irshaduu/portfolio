// One ten-second hold, the way PhysioCoach does it: the clock counts, and the voice follows.
// The words are the app's own, in both languages. The voice is the visitor's browser.

const on = document.getElementById('hands');
const SAY = { en: { hold: 'Hold', done: 'And relax. Great job on that set.', tag: 'en' }, ml: { hold: 'പിടിക്കൂ', done: 'ആശ്വസിക്കൂ. ഈ വ്യായാമം വളരെ നന്നായി ചെയ്തു.', tag: 'ml' } };
const voice = window.speechSynthesis;

on.innerHTML = `<div class="hold">
  <div class="hold__ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88"/><circle class="hold__go" cx="100" cy="100" r="88" pathLength="100" transform="rotate(-90 100 100)"/></svg><p><b>10</b><span>seconds</span></p></div>
  <div class="hold__do">
    <p class="hold__say" role="status">Ready when you are.</p>
    <p class="do"><button class="btn" type="button">Start</button><span class="hold__lang" role="group" aria-label="Language" hidden><button type="button" data-l="en" aria-pressed="true">English</button><button type="button" data-l="ml" aria-pressed="false" lang="ml">മലയാളം</button></span></p>
  </div>
</div>`;
const ring = on.querySelector('.hold__go'), count = on.querySelector('.hold__ring b'), unit = on.querySelector('.hold__ring span'), say = on.querySelector('.hold__say'), go = on.querySelector('.btn'), langs = on.querySelector('.hold__lang');
let lang = 'en', run = 0;

const find = (tag) => { const all = voice?.getVoices().filter((v) => v.lang.toLowerCase().startsWith(tag)) ?? []; return all.find((v) => /natural|google/i.test(v.name)) ?? all[0]; };
// Malayalam is offered only where the browser can speak it
const offer = () => { langs.hidden = !find('ml'); };
if (voice) { offer(); voice.addEventListener?.('voiceschanged', offer); }
// Speaks, and never waits longer than `most`: a browser's voice sometimes hangs, and the clock must not.
const speak = (text, most) => new Promise((done) => {
  if (!voice) return setTimeout(done, Math.min(most, 700));
  const u = new SpeechSynthesisUtterance(text), v = find(SAY[lang].tag); u.lang = v?.lang ?? (lang === 'ml' ? 'ml-IN' : 'en-IN'); if (v) u.voice = v;
  u.onend = done; u.onerror = done; setTimeout(done, most); voice.speak(u);
});
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const stop = (text) => { run += 1; voice?.cancel(); go.textContent = 'Start'; ring.style.setProperty('--v', 0); ring.style.transitionDuration = '.3s'; count.textContent = '10'; unit.textContent = 'seconds'; if (text) say.textContent = text; };

go.addEventListener('click', async () => {
  if (go.textContent === 'Stop') return stop('Stopped. Ready when you are.');
  const me = ++run; voice?.cancel(); go.textContent = 'Stop'; say.textContent = 'Hold'; count.textContent = '0'; unit.textContent = 'hold';
  await speak(SAY[lang].hold, 1200); if (me !== run) return;
  ring.style.transitionDuration = '1s';
  for (let s = 1; s <= 10; s++) { count.textContent = s; ring.style.setProperty('--v', s * 10); speak(String(s), 900); await wait(1000); if (me !== run) return; }
  say.textContent = 'And relax. Great job on that set.'; unit.textContent = 'done'; go.textContent = 'Again'; await speak(SAY[lang].done, 5000);
});
langs.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; lang = b.dataset.l; for (const x of langs.children) x.setAttribute('aria-pressed', String(x === b)); stop('Ready when you are.'); });
addEventListener('pagehide', () => voice?.cancel());
