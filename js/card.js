// "Write to me.", on the front page: a postcard to write on. The buttons on it are plain links that carry what is written
// to the visitor's own mail, WhatsApp or Gmail. Nothing leaves this page by itself, and nothing is stored.
// All words are in index.html. Without JavaScript the links carry the first beginning. (The time on the postmark: site.js.)

const $ = (id) => document.getElementById(id), post = $('post'), last = post.closest('.last'), note = $('note'), copy = $('copy');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, starts = [...post.querySelectorAll('[name="who"]')], tips = [...$('tip').children];
const who = () => starts.find((s) => s.checked), where = (id) => $(id).getAttribute('href').split('?')[0], address = where('by-mail').slice('mailto:'.length);
const TO = { mail: where('by-mail'), whatsapp: where('by-whatsapp'), gmail: where('by-gmail') };

// ---------- The links carry what is written ----------
const links = () => {
  const text = note.value.trim(), q = encodeURIComponent, subject = q(who().dataset.subject), body = q(text.replace(/\r?\n/g, '\r\n')); // a mail wants both signs at the end of a line
  $('by-mail').href = `${TO.mail}?subject=${subject}&body=${body}`;
  $('by-whatsapp').href = `${TO.whatsapp}?text=${q(text)}`;
  $('by-gmail').href = `${TO.gmail}?view=cm&fs=1&to=${address}&su=${subject}&body=${body}`;
};
const tip = (of) => tips.forEach((t) => { t.hidden = t.dataset.of !== of; });

// ---------- Who is writing, and how such a message begins ----------
let pen = 0; // it is writing
const fill = (text) => { cancelAnimationFrame(pen); pen = 0; note.value = text; links(); };
const write = (text) => { // letter by letter. A press on the card ends it at once
  if (calm) return fill(text);
  cancelAnimationFrame(pen); const from = performance.now();
  const step = (now) => { const n = Math.floor((now - from) / 15); note.value = text.slice(0, n); if (n < text.length) pen = requestAnimationFrame(step); else fill(text); };
  pen = requestAnimationFrame(step);
};
const untouched = () => !!pen || !note.value.trim() || starts.some((s) => s.dataset.words.trim() === note.value.trim());
post.addEventListener('change', (e) => {
  if (e.target.name !== 'who') return;
  const own = !untouched(), { first, words } = who().dataset; post.dataset.first = first; tip(who().value);
  if (own) links(); else write(words); // the visitor's own words are never thrown away
});
note.addEventListener('focus', () => { if (pen) fill(who().dataset.words); requestAnimationFrame(() => { if (untouched()) note.setSelectionRange(note.value.length, note.value.length); }); }); // go on after the beginning
note.addEventListener('input', links);
post.addEventListener('submit', (e) => e.preventDefault());

// ---------- Send, and copy ----------
for (const id of ['by-mail', 'by-whatsapp', 'by-gmail']) $(id).addEventListener('click', (e) => {
  if (pen) fill(who().dataset.words);
  tips.find((t) => t.dataset.of === 'sent').textContent = e.currentTarget.dataset.says; tip('sent');
  post.classList.add('is-sent'); setTimeout(() => post.classList.remove('is-sent'), 1400);
});
const say = (text, ms) => { const was = 'Copy'; copy.textContent = text; copy.classList.toggle('is-done', text === 'Copied'); setTimeout(() => { copy.textContent = was; copy.classList.remove('is-done'); }, ms); };
copy.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(address); say('Copied', 2000); } catch { // not allowed here: mark the address, so the visitor can copy it
    const range = document.createRange(); range.selectNodeContents(post.querySelector('.post__mail a')); getSelection().removeAllRanges(); getSelection().addRange(range); say('Selected', 2400);
  }
});

// ---------- You arrive: the card is laid down, gets its postmark, and the first words are written ----------
links();
if (!calm) {
  last.classList.add('is-waiting');
  const arrives = new IntersectionObserver((news) => { // all of it: "not in sight" and "in sight" can come together, when a link leads straight here
    if (!news.some((e) => e.isIntersecting)) return; arrives.disconnect(); last.classList.replace('is-waiting', 'is-here');
    if (document.activeElement === note || !untouched()) return;
    note.value = ''; setTimeout(() => { if (!note.value && document.activeElement !== note) write(who().dataset.words); else links(); }, 950);
  }, { rootMargin: '0px 0px -50%' });
  arrives.observe(last);
}
