// The first screen, and then a real product taken apart as you scroll. The page reads without this file.
//
// Steps: 0 the first screen, 1 all layers open, 2 to 7 one layer each, 8 back in one piece.
// The first screen is a bench with the products on it. WorkshopOS is the deck itself, closed and upright. On the way
// to step 1 the others leave, the bench rises until it fills the screen, and the deck lies down and opens.
// From step 2 the six layers are a deck of cards. The card you have read is taken off and goes in under the
// others, like a card in the hand. No card ever fades or goes away, so the deck never runs out: after the
// sixth card the first one is on top again. After the last step the drawing stays for one more screen, while the
// next part of the page slides over it.

const $ = (id) => document.getElementById(id), all = (q, el = document) => [...el.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
// The same questions as in css/front.css and in the pictures: a narrow page, a phone held upright, a phone on its side
const narrow = matchMedia('(max-width: 820px)'), upright = matchMedia('(max-width: 820px) and (orientation: portrait)'), onSide = matchMedia('(max-height: 500px) and (orientation: landscape)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;

const xv = $('workshopos'), pin = $('pin'), deck = $('deck'), cards = [...deck.children], calls = [...$('calls').children], hero = $('hero'), texts = [hero, ...$('xv-text').children], rail = $('rail');
const bench = $('bench'), things = [...bench.children], ground = $('ground'), ball = bench.querySelector('.thing__ball'), launch = document.querySelector('.agent-launch');
const N = cards.length, LAST = N + 2;
rail.innerHTML = calls.map((c, i) => `<li><button type="button" data-i="${i}"><i></i>${c.textContent}</button></li>`).join('');
const bars = all('button', rail), fills = all('i', rail), shades = all('.plate__shade', deck), sides = all('.plate__side', deck);
// A place to stop at for each step: on a touch screen the browser itself brings the page to rest there (css/front.css)
const stops = Array.from({ length: LAST + 1 }, () => xv.appendChild(Object.assign(document.createElement('i'), { className: 'stop' })));

// One dot for each test. The number is the one written on the page.
const TESTS = parseInt($('tests').textContent.replace(/\D/g, ''), 10);
const dots = (portrait) => {
  const c = $('dots'), cols = portrait ? 56 : 104, rows = Math.ceil(TESTS / cols);
  c.width = portrait ? 900 : 1700; c.height = portrait ? Math.round(900 * 844 / 390) : 1062;
  const g = c.getContext('2d'), w = c.width / (cols + 3), h = c.height / (rows + 3), r = Math.min(w, h) * .3;
  g.fillStyle = '#7bebbb';
  for (let i = 0; i < TESTS; i++) { g.beginPath(); g.arc((i % cols + 2) * w, (Math.floor(i / cols) + 2) * h, r, 0, 7); g.fill(); }
};

// ---------- Turning in space ----------
// A turn is four numbers (a quaternion), because two turns can be mixed smoothly and three angles can't.
const sin = (d) => Math.sin(d * Math.PI / 180), cos = (d) => Math.cos(d * Math.PI / 180);
const X = (d) => [sin(d / 2), 0, 0, cos(d / 2)], Y = (d) => [0, sin(d / 2), 0, cos(d / 2)], Z = (d) => [0, 0, sin(d / 2), cos(d / 2)], FACING = [0, 0, 0, 1];
const then = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const between = (a, b, t) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], k = 1; if (d < 0) { d = -d; k = -1; }
  let p = 1 - t, q = t * k; if (d < .99995) { const o = Math.acos(d), s = Math.sin(o); p = Math.sin((1 - t) * o) / s; q = Math.sin(t * o) / s * k; }
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q, a[3] * p + b[3] * q];
};
const turned = ([x, y, z, w], a, b, c) => { const p = 2 * (y * c - z * b), q = 2 * (z * a - x * c), r = 2 * (x * b - y * a); return [a + w * p + y * r - z * q, b + w * q + z * p - x * r, c + w * r + x * q - y * p]; };
const middle = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// Two ways to go from 0 to 1. Neither has a corner anywhere in its speed: the eye feels one as a small jerk.
const soft = (x) => x * x * (6 - 8 * x + 3 * x * x); // answers at once, and lands softly
const glide = (t, from, to) => { const x = clamp((t - from) / (to - from)); return x * x * x * (x * (6 * x - 15) + 10); }; // soft at both ends

// ---------- One change of cards ----------
// A hand takes the card at its outer edge and pulls it off, and the deck makes room. Once the card is clear of the
// deck it goes back, and in under all the others. The next card lies there from the start, and comes to the front.
// On a phone the card goes round the left side, so it never covers the words. On a laptop it goes down.
// These numbers come from a search, not from a feeling: the least jerk, with no two cards ever touching on any screen.
const CLEAR = .66; // here the card touches nothing, so here it changes from the top of the pile to the bottom
const out = (t) => t < CLEAR ? soft(t / CLEAR) : soft((1 - t) / (1 - CLEAR)), under = (t) => glide(t, .2, .97);
const lift = (t) => soft(clamp(t / .5)) * (1 - glide(t, .58, .86)), tilt = (t) => glide(t, .13, .78) * (1 - glide(t, .78, .97)), next = (t) => glide(t, .05, .85);
// At the end the deck lies down and closes, and rises a little on the way, clear of the words
const close = (t) => glide(t, .16, 1), hop = (t) => glide(t, .2, .62) * (1 - glide(t, .62, 1));

// ---------- Where everything goes at this screen size ----------
let G, portraitWas;
// Where a corner of a card lands on the screen, from the middle of the drawing
const corner = (c, x, y) => { const v = turned(c.turn, x * G.w / 2 * c.size, y * G.h / 2 * c.size, 0), f = G.eye / (G.eye - c.at[2] - v[2]); return [(c.at[0] + v[0]) * f, (c.at[1] + v[1]) * f]; };
const measure = () => {
  const W = pin.clientWidth, H = pin.clientHeight, css = getComputedStyle(document.documentElement), below = narrow.matches && !onSide.matches, phone = upright.matches;
  const top = parseFloat(css.getPropertyValue('--top')), edge = parseFloat(getComputedStyle(document.querySelector('.top')).paddingLeft);
  let open, box;
  if (below) { // the words stand under the drawing
    const tabs = document.querySelector('.tabs').offsetHeight;
    pin.style.setProperty('--step', 'auto'); pin.style.setProperty('--words', 'auto');
    const tall = texts.map((t) => t.offsetHeight), words = Math.max(...tall.slice(2, LAST)), step = Math.max(tall[1], tall[LAST]);
    pin.style.setProperty('--step', `${step}px`); pin.style.setProperty('--words', `${words}px`);
    open = { x: 0, y: top, w: W, h: Math.max(140, H - top - tabs - step) };
    box = { x: 0, y: top + 6, w: W, h: Math.max(140, H - top - 6 - tabs - words - 16) };
  } else {
    const left = Math.max(W * .4, edge + $('xv-text').offsetWidth + 24);
    open = box = { x: left, y: top, w: W - left - edge * .5, h: H - top - (rail.offsetHeight || 12) - 8 };
  }
  const ratio = phone ? 390 / 844 : 1.6, eye = phone ? 1500 : 2400, names = narrow.matches ? 0 : 176;
  // The card you read is whole, and all six have the same size. Under it and to its left show the edges of the other five.
  const low = phone ? .0175 : .026, left = phone ? .031 : .0135;
  const h = phone ? Math.min(box.h / (1 + 5 * low), W * .62 / ratio) : Math.min(box.h * .74 / (1 + 5 * low), box.w * .95 / (1 + 5 * left) / ratio), w = h * ratio, em = w / (phone ? 21 : 52);
  // The layers lying open, and closed
  const ax = 56, az = phone ? -31 : -38, c = cos(az), n = -sin(az), wide = w * c + h * n, tall = (w * n + h * c) * cos(ax);
  const small = Math.min((open.w - names) * (below ? .87 : 1) / wide, open.h * .62 / tall), gap = clamp((open.h * .92 - tall * small) / ((N - 1) * sin(ax)), 16, 150);
  const thin = em * .98, shut = Math.min(open.w * (below ? .88 : .92) / wide, open.h * (below ? .78 : .86) / (tall + N * thin * sin(ax)), small * 1.35), stand = benchAt(W, H, edge, below);
  // Five waiting places, leaning a little, and far enough behind the card in front that nothing touches it
  const lx = phone ? 14 : 15, ly = phone ? 11 : 8, lean = then(X(lx), Y(ly)), back = h / 2 * sin(lx) + w / 2 * sin(ly) + h * .03, places = [{ at: [0, 0, 0], turn: FACING }];
  for (let k = 1; k < N; k++) {
    const z = -back - (k - 1) * h * (phone ? .052 : .06), v = turned(lean, -w / 2, h / 2, 0), f = eye / (eye - z - v[2]);
    places.push({ at: [(-w / 2 - k * left * w) / f - v[0], (h / 2 + k * low * h) / f - v[1], z], turn: lean });
  }
  const read = { x: box.x + (box.w + 5 * left * w) / 2, y: box.y + (box.h - 5 * low * h) / 2 }; if (!below) read.x = Math.min(read.x, box.x + box.w - w / 2);
  G = { phone, open, w, h, W, H, stand: { ...stand, size: stand.high / h }, ax, az, small, shut, gap, thin, eye, names, lean, places, read, side: .88 * em, lift: phone ? w * .44 : h * .4, far: [0, 0] };
  G.room = phone ? Math.min(w * .28, W - 8 - read.x - w / 2) : Math.min(h * .16, read.y - h / 2 - top);
  reach();
  deck.style.setProperty('--w', `${w}px`); deck.style.setProperty('--h', `${h}px`); deck.style.fontSize = `${em}px`; deck.style.visibility = 'visible';
  if (phone !== portraitWas) { dots(phone); portraitWas = phone; }
};

// ---------- The first screen: the products on a bench ----------
// How tall each one is beside the first comes from the page (data-tall), and its shape from its picture. On a wide screen
// they stand in a row, and the last one is Robo himself. On a phone they stand as a group: the first in front, the others
// behind it to both sides. There is room for five, and the last one is always among them.
const END = things.length - 1, shapeOf = (t) => { const p = t.querySelector('img'); return p ? p.getAttribute('width') / p.getAttribute('height') : 1; };
const ROW = things.map((t, i) => [+t.dataset.tall, i === 0 ? 1.6 : i === END ? 1 : shapeOf(t)]);
const GROUP = things.map((t, i) => { const at = i === END ? [.8, -.3, .175] : [[1, 0, 0], [.82, -.388, .02], [.82, .388, .02], [.62, .33, .345]][i]; return at && [at[0], i ? shapeOf(t) : 390 / 844, at[1], at[2]]; }); // the last two numbers: how far to the side, and how far back
let away = [], roll = null; // where each one goes when the bench is cleared, and Robo's way to his button
const benchAt = (W, H, edge, below) => {
  const end = hero.offsetTop + hero.offsetHeight, names = things.map((t) => t.querySelector('.thing__name')), box = (el, x, y, w, h) => { el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; };
  let high, base, x0; away = []; roll = null;
  if (below) {
    const floor = H - document.querySelector('.tabs').offsetHeight, room = floor - end;
    // on a short phone the group stands a little lower than the bar: better cut off at the feet than small
    high = Math.min(Math.max(room * .92, Math.min(room * 1.25, W * .62)), W * .84); base = Math.max(end + room * .05 + high, floor - Math.max(14, (room - high) * .4)); x0 = W / 2;
    things.forEach((t, i) => { if (!GROUP[i]) { t.style.cssText = 'display:none'; return away.push([0, 0, 0]); } const [tall, ratio, dx, back] = GROUP[i], h = high * tall, w = h * ratio; box(t, x0 + dx * high - w / 2, base - h - back * high, w, h); away.push([Math.sign(dx) * W * .8, H * .1, 0]); });
  } else if (onSide.matches) {
    high = Math.min(H - 84, (W * .47 - edge) / 1.6); base = H - 22; x0 = W - edge - high * .8; things.forEach((t, i) => { const h = high * ROW[i][0], w = h * 1.6; box(t, x0 - w / 2, base - h, w, h); away.push([W, 0, 0]); });
  } else {
    const said = Math.max(...names.map((n) => n.offsetHeight)), tallScreen = H > W, least = tallScreen ? -W * .034 : clamp(W * .02, 16, 44), air = clamp(H * .045, 20, 60), sum = ROW.reduce((a, [t, r]) => a + t * r, 0);
    const floor = H - said - clamp(H * .045, 26, 54), room = floor - end - air;
    high = Math.min(room, (W - 2 * edge - END * least) / sum); const space = (W - 2 * edge - sum * high) / END; let x = edge;
    base = end + air + high + Math.max(0, room - high) * (tallScreen ? .4 : .72); x0 = edge + high * 1.6 / 2;
    things.forEach((t, i) => { const h = high * ROW[i][0], w = h * ROW[i][1]; box(t, x, base - h, w, h); away.push([W - x + 60 + high * .4, 0, (END - 1 - i) * .05]); x += w + space; }); // .4: far enough that the shadow is gone too
    // his button is measured with its words, also when it shows only his face further down the page
    const short = launch.classList.contains('is-face'), label = launch.querySelector('.agent-launch__label'); label.style.transition = 'none'; launch.classList.remove('is-face');
    const from = things[END].getBoundingClientRect(), to = launch.querySelector('.agent-face').getBoundingClientRect(), pinned = pin.getBoundingClientRect(); launch.classList.toggle('is-face', short); void label.offsetWidth; label.style.transition = '';
    roll = { x: to.left + to.width / 2 - (from.left - pinned.left + from.width / 2), y: to.top + to.height / 2 - (from.top - pinned.top + from.height / 2), size: to.width / from.width };
  }
  const edgeOf = base - high * (below ? .92 : .27); // where the bench begins: on a phone you look at it more from above
  bench.classList.add('is-set');
  return { x: x0, y: base - high / 2, high, ground: edgeOf };
};
// Leaving the bench, from 0 (all of them stand there) to 1 (only the deck is left)
let hover = 0, raised = 0; // the first one rises a little under the pointer
const clear = (p) => {
  const t = clamp(p); if (t === clear.last && t === 1) return; clear.last = t;
  put(ground, 'transform', `translateY(${(G.stand.ground * (1 - glide(t, .02, .86))).toFixed(1)}px)`);
  put(hero, 'opacity', (1 - clamp(t * 3.4)).toFixed(3)); put(hero, 'transform', `translateY(${(-90 * t).toFixed(1)}px)`); put(hero, 'pointer-events', t > .3 ? 'none' : 'auto'); // it stays there for a screen reader
  put(bench, 'visibility', t > .98 ? 'hidden' : 'visible'); bench.style.setProperty('--said', (1 - clamp(t * 5)).toFixed(3));
  things.forEach((el, i) => {
    if (!i) return; const [x, y, late] = away[i];
    if (i === END && roll) { // Robo jumps to his place in the corner, and becomes the button there
      const e = glide(t, .04, .8); put(ball, 'transform', `translate(${(roll.x * e).toFixed(1)}px,${(roll.y * e - Math.sin(Math.PI * e) * G.H * .16).toFixed(1)}px) scale(${mix(1, roll.size, e).toFixed(4)})`);
      return;
    }
    const go = clamp((t - .03 - late) / .5) ** 1.9; // slowly at first, and out of the way before the deck comes past
    put(el, 'transform', `translate(${(x * go).toFixed(1)}px,${(y * go).toFixed(1)}px)`);
  });
  document.documentElement.classList.toggle('at-bench', !!roll && t < .8);
};

// How far the card must go to be clear of the deck, with a little air between them. Tried out here, for this screen:
// once for every change, and once for the last one, where the deck is already lying down.
const outline = (c) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => corner(c, x, y));
const apart = (a, b, air) => [a, b].some((q) => q.some(([x, y], i) => { // two shapes are apart when a straight line fits between them
  const [u, v] = q[(i + 1) % 4], l = Math.hypot(v - y, x - u), on = (s) => s.map((c) => (c[0] * (v - y) + c[1] * (x - u)) / l), p = on(a), r = on(b);
  return Math.min(...p) - Math.max(...r) > air || Math.min(...r) - Math.max(...p) > air;
}));
const reach = () => {
  const size = G.phone ? G.w : G.h;
  for (const last of [0, 1]) {
    const mine = last ? N - 1 : 0; let near = 0, far = size * 2;
    for (let k = 0; k < 10; k++) { // half-way between too near and far enough, ten times
      const half = G.far[last] = (near + far) / 2, all = pose((last ? LAST - 1 : 2) + CLEAR).map(outline);
      if (all.every((c, i) => i === mine || apart(all[mine], c, size * (last ? .14 : .04)))) far = half; else near = half;
    }
    G.far[last] = far;
  }
};
// A place in the deck, or somewhere between two: 0 is the card in front, facing you, 1 to 5 wait behind it
const place = (q) => { const p = clamp(q, 0, N - 1), i = Math.min(Math.floor(p), N - 2), a = G.places[i], b = G.places[i + 1], t = p - i; return { at: middle(a.at, b.at, t), turn: i ? G.lean : between(FACING, G.lean, t) }; };

// ---------- The whole drawing at one moment ----------
let tx = 0, ty = 0, px = 0, py = 0;
const pose = (p) => {
  // `left` is how far the deck has left the bench, where it stands upright and shows only its first card
  const t8 = clamp(p - LAST + 1), end = close(t8), left = glide(clamp(p), .04, 1), open = left * (1 - end), g = ease(clamp(p - 1)) * (1 - end);
  const lying = then(X(G.ax + py * 3), Z(G.az + px * 4)), flat = left < 1 ? between(FACING, lying, left) : lying, up = turned(flat, 0, 0, 1);
  const scale = mix(left < 1 ? G.stand.size : G.shut, G.small, open), step = mix(G.thin * scale, G.gap, open);
  const spot = (q) => { const l = ((N - 1) / 2 * left - q) * step, r = place(q); return { at: middle([up[0] * l, up[1] * l, up[2] * l], r.at, g), turn: between(flat, r.turn, g), size: mix(scale, 1, g) }; };
  const r = clamp(p - 2, 0, N), n = Math.min(Math.floor(r), N - 1), t = r - n, aside = out(t) * G.room;
  const now = cards.map((_, i) => {
    const slot = (i - n + N) % N;
    if (slot === 0 && t > 0) { // the card you have read
      const a = spot(0), b = spot(N - 1), d = under(t), k = tilt(t) * (1 - end), q = between(a.turn, b.turn, d), v = G.phone ? turned(q, -1, 0, 0) : turned(q, 0, 1, 0), f = G.far[+(n === N - 1)] * out(t), at = middle(a.at, b.at, d);
      return { at: [at[0] + v[0] * f, at[1] + v[1] * f, at[2] + v[2] * f + G.lift * lift(t)], turn: then(q, G.phone ? then(Y(38 * k), Z(-4 * k)) : then(X(42 * k), Z(-1.5 * k))), size: mix(a.size, b.size, d), shade: d * .17 * g, order: t < CLEAR ? N + 1 : 0 };
    }
    const e = slot && slot - next(t), c = spot(e); if (G.phone) c.at[0] += aside; else c.at[1] -= aside;
    return { ...c, shade: g * (e < 1 ? .07 * e : .07 + (e - 1) * .025), order: N - slot };
  });
  now.x = mix(mix(G.stand.x, G.open.x + (G.open.w - G.names * open * (1 - g)) / 2, left), G.read.x, g);
  now.y = mix(mix(G.stand.y, G.open.y + G.open.h / 2, left), G.read.y, g) - G.h * .07 * hop(t8) - G.H * .05 * Math.sin(Math.PI * left) - 12 * raised * (1 - left);
  now.open = open; now.g = g; now.thick = mix(mix(.4, 1, left), .3, g); // seen from the front, the side of a card is thinner
  return now;
};

// Only what has changed is written, and only transform and opacity, so the browser never has to draw a card again
const put = (el, k, v) => { const o = el.last ??= {}; if (o[k] !== v) { o[k] = v; el.style.setProperty(k, v); } };
const show = (p) => {
  clear(p);
  const now = pose(p), head = `translate(${now.x.toFixed(2)}px,${now.y.toFixed(2)}px) perspective(${G.eye}px) matrix3d(`, f = (v) => v.toFixed(5), k = now.thick * G.side;
  const side = `scale(${f((G.w + k) / (G.w + G.side))},${f((G.h + k) / (G.h + G.side))})`, names = clamp(now.open * 2 - 1) * (1 - clamp(now.g * 4));
  now.forEach((c, i) => {
    const [x, y, z, w] = c.turn, s = c.size;
    put(cards[i], 'transform', `${head}${f((1 - 2 * (y * y + z * z)) * s)},${f(2 * (x * y + w * z) * s)},${f(2 * (x * z - w * y) * s)},0,${f(2 * (x * y - w * z) * s)},${f((1 - 2 * (x * x + z * z)) * s)},${f(2 * (y * z + w * x) * s)},0,${f(2 * (x * z + w * y))},${f(2 * (y * z - w * x))},${f(1 - 2 * (x * x + y * y))},0,${c.at[0].toFixed(2)},${c.at[1].toFixed(2)},${c.at[2].toFixed(2)},1)`);
    put(cards[i], 'z-index', `${c.order}`); if (i) put(cards[i], 'visibility', p < .02 ? 'hidden' : 'visible'); put(shades[i], 'opacity', c.shade.toFixed(2)); put(sides[i], 'transform', side);
    if (!G.names) return;
    put(calls[i], 'opacity', names.toFixed(3)); // on a laptop each open layer has its name beside its right corner
    if (names) { const [a, b] = corner(c, 1, 1); put(calls[i], 'transform', `translate(${(now.x + a).toFixed(1)}px,${(now.y + b).toFixed(1)}px)`); }
  });
};

// ---------- Scrolling ----------
// On a touch screen the deck follows the finger from the first pixel, and one swipe is one card (css/front.css). With a wheel
// or a touchpad it rests on each card for a while, and finishes a change by itself when the scrolling stops half-way.
// The page itself is never moved from here, so nothing fights with the reader's hand.
const REST = .12, ENOUGH = .1; // the part of a step that is rest, on both sides; and how much of a change is enough to finish it
const shape = touch ? (u) => u : (u) => { const f = Math.floor(u); return f + ease(clamp((u - f - REST) / (1 - 2 * REST))); };
const FREE = touch ? 18 : 13, HELD = 38; // how closely the deck follows: loosely by itself, closely under a finger
let want = 0, now = 0, aim = [0, 0], turnBy = [0, 0], raf = 0, was = 0, step = -1, at = 0, way = 1, idle = 0, top = 0, unit = 1, down = false;
const words = () => {
  const s = Math.round(now); pin.dataset.step = s; fills.forEach((e, i) => put(e, 'transform', `scaleX(${clamp(at - i - 1.5).toFixed(2)})`));
  if (s === step) return; step = s; rail.classList.toggle('is-hid', s === 0);
  bars.forEach((b, i) => { if (s === i + 2) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  texts.forEach((t, i) => { t.classList.toggle('is-on', i === s); t.classList.toggle('is-gone', i < s); });
};
const follow = (s, goal, k, dt) => { const d = s[0] - goal, v = (s[1] + k * d) * dt, e = Math.exp(-k * dt); s[1] = (s[1] - k * v) * e; s[0] = goal + (d + v) * e; };
const rest = (p) => { now = want = p; aim = [p, 0]; turnBy = [p, 0]; };
const draw = (ts) => {
  const dt = clamp(was ? (ts - was) / 1000 : 1 / 60, .001, .05); was = ts;
  // Two springs without a bounce, one after the other. It starts softly, is quickest in the middle, never goes too far,
  // and moves the same on a 60 Hz and a 120 Hz screen.
  const k = down ? HELD : FREE; follow(aim, want, k, dt); follow(turnBy, aim[0], k, dt); now = turnBy[0];
  if (Math.abs(want - now) + Math.abs(want - aim[0]) < .0006 && Math.abs(aim[1]) + Math.abs(turnBy[1]) < .008) rest(want);
  const m = 1 - Math.exp(-5 * dt); px += (tx - px) * m; py += (ty - py) * m; if (Math.abs(tx - px) + Math.abs(ty - py) < .004) { px = tx; py = ty; }
  raised += (hover - raised) * (1 - Math.exp(-12 * dt)); if (Math.abs(hover - raised) < .004) raised = hover;
  show(now); words();
  if (now === want && px === tx && py === ty && raised === hover) { raf = 0; was = 0; } else raf = requestAnimationFrame(draw);
};
const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };
const finish = () => { want = way > 0 ? Math.ceil(want - ENOUGH) : Math.floor(want + ENOUGH); wake(); };
const soon = () => { clearTimeout(idle); if (!down) idle = setTimeout(finish, 120); };
const where = () => clamp((scrollY - top) / unit, 0, LAST);
const read = () => {
  const u = where(); if (u === at) return;
  // An instant jump over several steps (a link, the way back to the page) is shown at once, not played through
  if (calm || Math.abs(u - at) > 1.5) { way = u > at ? 1 : -1; at = u; rest(Math.round(u)); show(now); words(); return; }
  way = u > at ? 1 : -1; at = u; want = way > 0 ? Math.max(want, shape(u)) : Math.min(want, shape(u)); wake(); soon();
};
const goTo = (s, behavior = calm ? 'instant' : 'smooth') => scrollTo({ top: top + s * unit, behavior });
addEventListener('scroll', read, { passive: true });
addEventListener('touchstart', () => { down = true; clearTimeout(idle); }, { passive: true });
for (const e of ['touchend', 'touchcancel']) addEventListener(e, (x) => { down = x.touches.length > 0; soon(); }, { passive: true });
let lastW = 0, lastH = 0;
const refit = () => {
  if (innerWidth === lastW && Math.abs(pin.clientHeight - lastH) < 2) return; lastW = innerWidth; lastH = pin.clientHeight;
  measure(); top = xv.offsetTop; unit = (xv.offsetHeight - 2 * pin.offsetHeight) / LAST; // the last screen of it belongs to the part that slides over
  const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0; stops.forEach((e, i) => { e.style.top = `${i * unit + pad}px`; });
  // The last stop is taller than the screen. Then the browser lets the page rest anywhere on it, so a gentle swipe
  // after the last card leads on to the next part and is never pulled back.
  stops[LAST].style.height = `${2 * pin.offsetHeight}px`;
  at = where(); rest(Math.round(at)); show(now); words();
};
addEventListener('resize', refit);
// The site's font arrives after the page: then everything is measured once more
document.fonts?.addEventListener('loadingdone', () => { lastW = 0; refit(); });
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calm) pin.addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; wake(); });
if (matchMedia('(hover: hover)').matches && !calm) for (const e of ['pointerenter', 'pointerleave']) things[0].addEventListener(e, () => { hover = +(e === 'pointerenter'); wake(); });
rail.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) goTo(+b.dataset.i + 2); });
// On the whole page, because the agent's answers hold such links too
document.addEventListener('click', (e) => { if (e.target.closest('a[href="#workshopos"]')) { e.preventDefault(); goTo(1); } });
// The words of every step are there for a screen reader. A link that gets the keyboard brings its step along, and the
// drawing comes back from under the next part of the page.
const covered = () => scrollY > top + LAST * unit + 2;
texts.forEach((t, i) => t.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible') && (step !== i || covered())) goTo(i, 'instant'); }));
rail.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible') && covered()) goTo(LAST, 'instant'); });
refit();
// A link to #workshopos (or the old #work) opens on the drawing, after the browser's own jump to the top of it
const arrive = () => { if (/^#work(shopos)?$/.test(location.hash)) setTimeout(() => goTo(1, 'instant'), 60); };
addEventListener('load', arrive); addEventListener('hashchange', arrive);
// Every screen is unpacked before it is needed, so no card stutters the first time it moves
for (const i of all('.plate img')) i.decode?.().catch(() => {});
