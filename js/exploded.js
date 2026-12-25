// The front page takes a real product apart as you scroll. The page reads without this file.
//
// Steps: 0 the first words, 1 all layers open, 2 to 7 one layer each, 8 back in one piece.
// Layers never cut through each other: one that has been read lifts away, and at the end the last
// layer lies down first and the others drop onto it.

const $ = (id) => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, rad = Math.PI / 180;

const xv = $('workshopos'), pin = $('pin'), iso = $('iso'), stage = $('stage'), plates = [...iso.children], calls = [...$('calls').children], texts = [...$('xv-text').children], rail = $('rail');
const N = plates.length, LAST = N + 2;
rail.innerHTML = calls.map((c, i) => `<li><button type="button" data-i="${i}">${c.textContent}</button></li>`).join('');
const bars = all('button', rail), veils = plates.map((p) => p.appendChild(Object.assign(document.createElement('i'), { className: 'veil' })));

// One dot for each test. The number is the one written on the page.
const TESTS = parseInt($('tests').textContent.replace(/\D/g, ''), 10);
const dots = (portrait) => {
  const c = $('dots'), cols = portrait ? 56 : 104, rows = Math.ceil(TESTS / cols);
  c.width = portrait ? 900 : 1700; c.height = portrait ? Math.round(900 * 844 / 390) : 1062;
  const g = c.getContext('2d'), w = c.width / (cols + 3), h = c.height / (rows + 3), r = Math.min(w, h) * .3;
  g.fillStyle = '#7bebbb';
  for (let i = 0; i < TESTS; i++) { g.beginPath(); g.arc((i % cols + 2) * w, (Math.floor(i / cols) + 2) * h, r, 0, 7); g.fill(); }
};

// Where everything goes at this screen size
let G, portraitWas;
const measure = () => {
  const W = pin.clientWidth, H = pin.clientHeight, css = getComputedStyle(document.documentElement), under = W <= 820 && !(H <= 500 && W > H);
  const top = parseFloat(css.getPropertyValue('--top')), edge = parseFloat(getComputedStyle(document.querySelector('.top')).paddingLeft);
  let first, box; const phone = W <= 820 && W < H;
  if (under) {
    const tabs = document.querySelector('.tabs').offsetHeight;
    pin.style.setProperty('--step', 'auto');
    const step = Math.max(...texts.slice(1).map((t) => t.offsetHeight)); pin.style.setProperty('--step', `${step}px`);
    first = { x: 0, y: top, w: W, h: Math.max(120, H - top - tabs - texts[0].offsetHeight) };
    box = { x: 0, y: top, w: W, h: Math.max(140, H - top - tabs - step) };
  } else {
    const left = Math.max(W * .4, edge + $('xv-text').offsetWidth + 24);
    first = box = { x: left, y: top, w: W - left - edge * .5, h: H - top - (rail.offsetHeight || 12) - 8 };
  }
  const ratio = phone ? 390 / 844 : 1.6, ax = 56, az = phone ? -31 : -38, room = under ? 0 : 176;
  const pw = phone ? Math.min(W * .78, 470, box.h * 1.25) : Math.min(box.w * .97, box.h * .88 * ratio), ph = pw / ratio;
  const c = Math.cos(az * rad), s = Math.abs(Math.sin(az * rad)), sx = Math.sin(ax * rad), cx = Math.cos(ax * rad);
  const wide = pw * c + ph * s, tall = (pw * s + ph * c) * cx, persp = phone ? 1500 : 2400;
  const small = Math.min((box.w - room) * (under ? .87 : 1) / wide, box.h * .62 / tall), gap = clamp((box.h * .92 - tall * small) / ((N - 1) * sx), 16, 150);
  const em = pw / (phone ? 21 : 52), thin = em * .98, shut = Math.min(first.w * (under ? .88 : .92) / wide, first.h * (under ? .78 : .86) / (tall + N * thin * sx), small * 1.35), near = (ph / 2 * c + pw / 2 * s) * small * sx + N / 2 * gap * cx + 50;
  G = { W, H, under, phone, first, box, pw, ph, ax, az, small, shut, gap, persp, near, room, thin };
  stage.style.perspective = `${persp}px`;
  iso.style.setProperty('--pw', `${pw}px`); iso.style.setProperty('--ph', `${ph}px`); iso.style.fontSize = `${em}px`;
  if (phone !== portraitWas) { dots(phone); portraitWas = phone; }
};

// How far a layer rises off the stack while it turns to face the reader, so its lower edge never goes through the next one
const rise = (k) => .5 * Math.sin(Math.PI * Math.pow(k, .8));
// A step rests for a while, then changes quickly, so there is time to read
const rest = (u) => { const f = Math.floor(u); return f + ease(clamp((u - f - .3) / .4)); };
let want = 0, now = 0, raf = 0, step = -1, tx = 0, ty = 0, px = 0, py = 0;
const draw = () => {
  now = calm ? want : now + (want - now) * .2; if (Math.abs(want - now) < .0006) now = want;
  px += (tx - px) * .08; py += (ty - py) * .08; if (Math.abs(tx - px) + Math.abs(ty - py) < .004) { px = tx; py = ty; }
  const pos = calm ? Math.round(now) : rest(now), at = Math.round(pos), open = ease(clamp(pos)) * (1 - ease(clamp(pos - (LAST - 1))));
  const home = clamp(pos - (LAST - 1)), fall = ease(clamp((home - .46) / .54)), last = N - 1;
  const focus = plates.map((_, i) => { const d = pos - (i + 2); return d <= 0 ? ease(clamp((d + .66) / .66)) : i === last ? 1 - ease(clamp(d / .46)) : 1; });
  const gone = plates.map((_, i) => i === last ? 0 : ease(clamp((pos - (i + 2)) / .5)));
  const F = clamp(Math.max(...focus.map((k, i) => k * (1 - gone[i])), pos > 2 && pos < LAST - .5 ? .82 : 0)) * (1 - ease(home)), away = ease(clamp(pos));
  const ox = mix(G.first.x + G.first.w / 2, G.box.x + (G.box.w - G.room * open) / 2, away), oy = mix(G.first.y + G.first.h / 2, G.box.y + G.box.h / 2, away);
  const ax = G.ax + py * 3 * (1 - F), az = G.az + px * 4 * (1 - F), scale = mix(G.shut, G.small, open), back = 150 * F;
  stage.style.perspectiveOrigin = `${ox}px ${oy}px`; stage.style.setProperty('--cx', `${ox}px`); stage.style.setProperty('--cy', `${oy}px`);
  iso.style.transform = `translateZ(${-back}px) rotateX(${ax}deg) rotateZ(${az}deg)`;
  plates.forEach((p, i) => {
    const drops = home > 0 && i !== last, k = drops ? 0 : focus[i], g = drops ? 0 : gone[i];
    const lift = ((N - 1) / 2 - i) * mix(G.thin * scale, G.gap, open) + (drops ? (1 - fall) * G.H * .5 : 0);
    const whole = 'whole' in p.dataset, fit = G.phone && whole ? Math.min(1, G.box.h * .97 / G.ph) : 1, z = G.near * k, comp = 1 - (z - back) / G.persp;
    const fx = G.under ? 0 : G.room * open / 2, fy = G.phone && !whole ? G.box.y + 8 + G.ph / 2 - oy : 0, size = mix(scale, fit * comp, k);
    p.style.transform = `translateZ(${lift * (1 - k) + rise(k) * G.ph * scale}px) rotateZ(${-az * k}deg) rotateX(${-ax * k}deg) translate3d(${fx * comp * k}px, ${(fy - g * G.H * .5) * comp * k}px, ${z}px)${G.under ? '' : ` rotateY(${-7 * k}deg) rotateX(${2.5 * k}deg)`} scale(${size})`;
    p.style.opacity = drops ? clamp(fall * 2.4).toFixed(3) : (1 - g).toFixed(3); p.style.visibility = p.style.opacity === '0.000' ? 'hidden' : '';
    veils[i].style.opacity = (.62 * F * (1 - k)).toFixed(3);
    // the edge gets thinner in three steps, not at every frame: each step draws the layer again
    const t = k < .34 ? '1em' : k < .75 ? '.68em' : '.38em'; if (p.dataset.t !== t) { p.dataset.t = t; p.style.setProperty('--t', t); }
    if (!G.under) {
      // where this layer's right corner lands on the screen, so its name can point at it
      const x = G.pw / 2 * scale, y = G.ph / 2 * scale, a = az * rad, b = ax * rad, y1 = x * Math.sin(a) + y * Math.cos(a), x1 = x * Math.cos(a) - y * Math.sin(a), f = G.persp / (G.persp - (y1 * Math.sin(b) + lift * Math.cos(b)));
      calls[i].style.transform = `translate(${x1 * f}px, ${(y1 * Math.cos(b) - lift * Math.sin(b)) * f}px)`; calls[i].style.opacity = clamp(open * 2 - 1) * (1 - clamp(F * 2.4));
    }
  });
  bars.forEach((b, i) => { b.style.setProperty('--done', clamp(now - (i + 1) - .5).toFixed(3)); if (at === i + 2) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  if (at !== step) { step = at; rail.classList.toggle('is-hid', at === 0); texts.forEach((t, i) => { t.classList.toggle('is-on', i === at); t.classList.toggle('is-gone', i < at); }); }
  raf = now === want && px === tx && py === ty ? 0 : requestAnimationFrame(draw);
};
const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
const unit = () => (xv.offsetHeight - pin.offsetHeight) / LAST;
const read = () => { const w = clamp((scrollY - xv.offsetTop) / unit(), 0, LAST); if (w !== want) { want = w; wake(); } };
const goTo = (s, behavior = calm ? 'instant' : 'smooth') => scrollTo({ top: xv.offsetTop + s * unit(), behavior });
addEventListener('scroll', read, { passive: true });
let lastW = 0, lastH = 0;
const refit = () => { if (innerWidth === lastW && Math.abs(pin.clientHeight - lastH) < 2) return; lastW = innerWidth; lastH = pin.clientHeight; measure(); read(); wake(); };
addEventListener('resize', refit);
// The site's font arrives after the page: then everything is measured once more
document.fonts?.addEventListener('loadingdone', () => { lastW = 0; refit(); });
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calm) pin.addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; wake(); });
rail.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) goTo(+b.dataset.i + 2); });
// On the whole page, because the agent's answers hold such links too
document.addEventListener('click', (e) => { if (e.target.closest('a[href="#workshopos"]')) { e.preventDefault(); goTo(1); } });
// The words of every step are there for a screen reader. A link that gets the keyboard brings its step along.
texts.forEach((t, i) => t.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible') && step !== i) goTo(i, 'instant'); }));
measure(); read(); draw();
// A link to #workshopos (or the old #work) opens on the drawing, after the browser's own jump to the top of it
const arrive = () => { if (/^#work(shopos)?$/.test(location.hash)) setTimeout(() => goTo(1, 'instant'), 60); };
addEventListener('load', arrive); addEventListener('hashchange', arrive);
// Every screen is unpacked before it is needed, so no layer stutters the first time it comes forward
for (const i of all('.plate img')) i.decode?.().catch(() => {});
