// How PhysioCoach speaks: the app's own words, in both languages, in the voice of the visitor's browser.
// For its own page (physiocoach.js), and for the hold on the front page (js/front.js).

export const SAY = { en: { hold: 'Hold', done: 'And relax. Great job on that set.', tag: 'en' }, ml: { hold: 'പിടിക്കൂ', done: 'ആശ്വസിക്കൂ. ഈ വ്യായാമം വളരെ നന്നായി ചെയ്തു.', tag: 'ml' } };
const voice = window.speechSynthesis;
const find = (tag) => { const all = voice?.getVoices().filter((v) => v.lang.toLowerCase().startsWith(tag)) ?? []; return all.find((v) => /natural|google/i.test(v.name)) ?? all[0]; };

// Malayalam is offered only where the browser can speak it. Its voices may arrive late.
export const malayalam = (tell) => { if (!voice) return; const look = () => tell(!!find('ml')); look(); voice.addEventListener?.('voiceschanged', look); };

// Speaks, and never waits longer than `most`: a browser's voice sometimes hangs, and the clock must not.
export const speak = (text, lang, most) => new Promise((done) => {
  if (!voice) return setTimeout(done, Math.min(most, 700));
  const u = new SpeechSynthesisUtterance(text), v = find(SAY[lang].tag); u.lang = v?.lang ?? (lang === 'ml' ? 'ml-IN' : 'en-IN'); if (v) u.voice = v;
  u.onend = done; u.onerror = done; setTimeout(done, most); voice.speak(u);
});
export const hush = () => voice?.cancel();
export const wait = (ms) => new Promise((done) => setTimeout(done, ms));
addEventListener('pagehide', hush);
