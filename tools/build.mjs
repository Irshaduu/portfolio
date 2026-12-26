// Builds the site's pages from content/: node tools/build.mjs
//
//   content/numbers.mjs      every count the site shows
//   content/work/<name>.mjs  one file for each project: its page, and its place on the front page's bench
//   content/tools.mjs        "What I use, and where I used it"
//   content/photos.mjs       "On site"
//
// It writes work/<name>/index.html whole, and in index.html only the parts between
// <!-- built: … --> and <!-- /built -->. Everything else in index.html is written by hand. In every
// page, <span data-n="wordhunt.tests">289</span> gets its number from content/numbers.mjs.
//
// A new project is one new file in content/work/ and its pictures in assets/work/. On the front page it stands
// on the bench, and gets a plain part of its own as long as index.html has none with its name (id="<name>").
// This tool says what is missing: a picture, its words for people who can't see it, a dead link inside the site.
// `--check` changes nothing and exits 1 when a page is out of date or something is missing.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { N } from '../content/numbers.mjs';
import { TOOLS } from '../content/tools.mjs';
import { PHOTOS } from '../content/photos.mjs';

const root = resolve(import.meta.dirname, '..');
const check = process.argv.includes('--check');
const SITE = 'https://irshaduu.github.io/portfolio/';
const problems = [];

const projects = (await Promise.all(readdirSync(join(root, 'content/work')).filter((f) => f.endsWith('.mjs')).map(async (f) =>
  ({ id: f.slice(0, -4), ...(await import(pathToFileURL(join(root, 'content/work', f)))).default })))).sort((a, b) => a.order - b.order);

// ---- small helpers --------------------------------------------------------------------------

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// The site's own words stay simple: no long dashes, arrows, dots between words, or emoji.
const plain = (s, where) => {
  if (/[—–→←·…]|\p{Extended_Pictographic}/u.test(s)) problems.push(`${where}: "${s.slice(0, 50)}" has a long dash, an arrow, a middle dot, three dots or an emoji`);
  return esc(s);
};
// An address inside a page: other sites stay, ours get the way up to the front page.
const to = (url, up, where) => {
  if (/^(https:|mailto:|#)/.test(url)) return esc(url);
  const file = url.split('#')[0].replace(/\/$/, '/index.html');
  if (file && !existsSync(join(root, file)) && !projects.some((p) => !p.document && file === `work/${p.id}/index.html`)) problems.push(`${where}: no page at ${url}`);
  return esc(up + url);
};
// Words with [links](address) and **strong** parts
const words = (s, up, where, base = '') => plain(s, where)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\[(.+?)\]\((.+?)\)/g, (_, t, u) => `<a href="${to(/^(https:|mailto:|#)/.test(u) ? u : base + u, up, where)}">${t}</a>`);
const lines = (list, up, where, base) => [].concat(list ?? []).map((t) => `<p>${words(t, up, where, base)}</p>`).join('');

// A WebP picture's width and height, so the page never jumps while it loads
const size = (file) => {
  const b = readFileSync(join(root, file)), kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
};
// `first`: it is on the first screen. `atOnce`: the page waits the few milliseconds until it is unpacked, so it never shows empty.
const img = (name, up, { alt = '', where, first = false, atOnce = false, folder = 'assets/work' } = {}) => {
  const file = `${folder}/${name}.webp`;
  if (!existsSync(join(root, file))) { problems.push(`${where}: no picture ${file}`); return ''; }
  const [w, h] = size(file);
  return `<img src="${up}${file}" width="${w}" height="${h}" alt="${plain(alt, where)}"${first ? '' : ' loading="lazy"'} decoding="${atOnce ? 'sync' : 'async'}">`;
};

// ---- parts every page shares ----------------------------------------------------------------

const SECTIONS = [['Work', '#workshopos'], ...(PHOTOS.length ? [['On site', '#on-site']] : []), ['Skills', '#skills'], ['About', '#about'], ['Contact', '#contact']];
// `up` is '' on the front page, '../../' on a project's page. Every page has its own Contact.
const home = (hash, up) => (up && hash !== '#contact' ? `${up}${hash}` : hash);
const nav = (up) => [...SECTIONS.slice(0, -1).map(([n, h]) => [n, home(h, up)]), ['Resume', `${up}resume/`], ['Contact', '#contact']]
  .map(([n, h]) => `<a href="${h}"${up && n === 'Work' ? ' aria-current="true"' : ''}>${n}</a>`).join('');

const wheels = (year) => [...String(year)].map((d) => `<i><b style="--n:${d}">${[...'0123456789'].map((x) => `<s>${x}</s>`).join('')}</b></i>`).join('');
const YEARS = [1992, 1997, 2001, 2007, 2013, 2023, 2026, 2030]; // the years the old site can look like (js/eras.js)

const top = (up) => `
<header class="top">
  <a class="top__name" href="${up || '#start'}">Mohammed Irshad C</a>
  <nav class="top__nav" aria-label="Sections">${nav(up)}</nav>
  <a class="odo" href="${up}time-travel/?y=1997" data-year="1997" aria-label="Time travel: see this site as the web of 1997"><span class="wheels odo__wheels" aria-hidden="true">${wheels(2026)}</span><span class="odo__label">Time travel</span></a>
</header>`;

const contact = (up) => `
<section class="contact" id="contact" aria-labelledby="c-h">
  <h2 id="c-h">Write to me.</h2>
  <a class="contact__mail" href="mailto:irshaduu01@gmail.com">irshaduu01@gmail.com</a>
  <ul>
    <li><a class="link" href="https://wa.me/919567937397?text=Hi%20Irshad%2C%20I%20saw%20your%20portfolio.">WhatsApp</a></li>
    <li><a class="link" href="https://linkedin.com/in/mohammed-irshad-c">LinkedIn</a></li>
    <li><a class="link" href="https://github.com/Irshaduu">GitHub</a></li>
    <li><a class="link" href="${up}resume/">Resume</a></li>
  </ul>
  <p>English or Malayalam. Malappuram, Kerala, India. <span id="clock"></span></p>
</section>`;

// The bar at the bottom of a phone
const tabs = (up) => `
<nav class="tabs" aria-label="Sections, on a phone" style="--n:${SECTIONS.length}">${SECTIONS.map(([n, h]) => `<a href="${home(h, up)}"${up && n === 'Work' ? ' aria-current="true"' : ''}>${n}</a>`).join('')}</nav>`;

const foot = (up) => `
<footer class="foot">
  <p>This site also travels in time. See it as the web of <span>${YEARS.map((y) => `<a href="${up}time-travel/?y=${y}">${y}</a>`).join(' ')}</span></p>
</footer>${tabs(up)}`;

// The picture shown when a link is shared (tools/share.mjs). Its address changes when the picture does,
// because WhatsApp and LinkedIn keep an old one by its address.
const card = (id) => {
  const file = `assets/share-${id}.jpg`;
  if (!existsSync(join(root, file))) { problems.push(`no share card ${file}. Run: node tools/share.mjs`); return file; }
  return `${file}?v=${createHash('sha256').update(readFileSync(join(root, file))).digest('hex').slice(0, 8)}`;
};

const head = ({ title, about, url, up, id = 'home', sheets, ground, extra = '' }) => `
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${plain(about, title)}">
<link rel="canonical" href="${SITE}${url}">
<meta name="theme-color" content="${ground}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(about)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${SITE}${card(id)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${ICON}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${FONT}
${sheets.map((s) => `<link rel="stylesheet" href="${up}css/${s}.css">`).join('\n')}${extra}`;

// The font comes in its own time: the page never waits for Google's server. Until it is here, a font of
// the same width stands in (Near, in css/shared.css).
const FONT = ((url) => `<link rel="stylesheet" href="${url}" media="print" onload="this.media='all'">\n<noscript><link rel="stylesheet" href="${url}"></noscript>`)('https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..125,300..800&amp;display=swap');

const ICON = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M2 21.5 16 29.5 30 21.5" fill="none" stroke="#7d818a" stroke-width="3"/><path d="M2 15.5 16 23.5 30 15.5" fill="none" stroke="#7d818a" stroke-width="3"/><path d="M16 2.5 30.5 10.5 16 18.5 1.500 10.5Z" fill="#d79b1e"/></svg>')}`;

// The small stack of screens: the project's own colour under its screens, or sheets of paper
const stack = (p, up, kind = 'mini') => `<div class="${kind}${p.paper ? ` ${kind}--paper` : ''}" style="--c:${p.colour};--of:${p.stack.length}" aria-hidden="true">${p.stack.map((name) => (name === 'colour' ? '<i></i>' : img(name, up, { where: p.name, first: kind === 'pile' }))).join('')}</div>`;

const LINK = (up, where, base) => ([t, u], i) => `<a class="${i ? 'link' : 'btn'}" href="${to(/^(https:|#)/.test(u) ? u : base ? base + u : u, up, where)}">${esc(t)}</a>`;

// ---- the front page's parts -----------------------------------------------------------------

// The first screen: every project stands on the bench. The first one is the deck itself (js/exploded.js). The agent
// comes last, because from there he jumps to his corner. On a phone only the first three stand there (js/exploded.js).
const AGENT = 'irshads-agent', small = 'assets/work/small';
const bench = `
${[...projects.filter((p) => p.id !== AGENT), ...projects.filter((p) => p.id === AGENT)].map((p, i) => {
  const where = `content/work/${p.id}.mjs`, him = p.id === AGENT;
  if (!p.bench) problems.push(`${where} needs \`bench\`: a few words for its place on the first screen`);
  if (i && !him && !existsSync(join(root, small, `${p.id}.webp`))) { problems.push(`no small picture ${small}/${p.id}.webp. Run: node tools/pictures.mjs`); return ''; }
  return `<a class="thing${i ? '' : ' thing--deck'}${p.paper ? ' thing--paper' : ''}${him ? ' thing--robo' : ''}" href="#${p.id}" data-tall="${i === 0 ? 1 : him ? .5 : p.paper ? .74 : .94}">${him ? '<span class="thing__ball" aria-hidden="true"></span>' : `<span class="thing__plate">${i ? img(p.id, '', { where, folder: small, first: true, atOnce: true }) : ''}</span>`}<span class="thing__name"><b>${plain(p.short ?? p.name, where)}</b> <span>${plain(p.bench ?? '', where)}</span></span></a>`;
}).join('\n')}`;

// A plain part for a project that has none in index.html yet: its words, and its screens on a light ground of its colour
const byHand = readFileSync(join(root, 'index.html'), 'utf8').replace(/<!-- built: \w+ -->[\s\S]*?<!-- \/built -->/g, '');
const light = (hex) => `#${[1, 3, 5].map((i) => Math.round(255 - (255 - parseInt(hex.slice(i, i + 2), 16)) * .17).toString(16).padStart(2, '0')).join('')}`;
const more = projects.filter((p) => !byHand.includes(`id="${p.id}"`)).map((p) => {
  const where = `content/work/${p.id}.mjs`; if (!p.card) problems.push(`${where} needs \`card\`: its words on the front page`);
  const shots = p.stack.filter((s) => s !== 'colour').slice(-2);
  return `
<i class="spot" id="${p.id}"></i>
<section class="ch plain" style="--c:${p.colour};--field:${light(p.colour)}" aria-labelledby="${p.id}-h">
  <div><h2 id="${p.id}-h">${plain(p.name, where)}</h2><p class="intro">${plain(p.card ?? '', where)}</p>
  <p class="do">${[...(p.document ? [] : [['See how it works', `work/${p.id}/`]]), ...p.links.filter(([t]) => p.document || !/code/i.test(t)).slice(0, 1)].map(([t, u], i) => `<a class="${i ? 'link' : 'btn'}" href="${to(u, '', p.name)}">${esc(t)}</a>`).join('')}</p></div>
  <div class="plain__screens">${shots.map((s) => `<div class="slab">${img(s, '', { where })}</div>`).join('')}</div>
</section>`;
}).join('');

const photos = PHOTOS.length ? `
<i class="spot" id="on-site"></i>
<section class="ch site" aria-labelledby="s-h">
  <div class="site__head">
    <div><h2 id="s-h">On site</h2><p>Client visits, training and go-live days.</p></div>
    <div class="site__go"><button type="button" data-go="-1" aria-label="Previous photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" data-go="1" aria-label="Next photo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
  </div>
  <div class="film" id="film" tabindex="0" role="group" aria-label="Photos">
${PHOTOS.map(([file, say]) => { const src = `assets/photos/${file}`; if (!existsSync(join(root, src))) { problems.push(`On site: no picture ${src}`); return ''; } if (!say) problems.push(`On site: ${file} has no words`); const [w, h] = size(src); return `    <figure><div class="print"><img src="${src}" width="${w}" height="${h}" alt="" loading="lazy" decoding="async"></div><figcaption>${plain(say, 'On site')}</figcaption></figure>`; }).join('\n')}
  </div>
</section>` : '';

// "What I use, and where I used it": every project stands on a stack of boards, one for each tool (js/stacks.js). The
// one with the most tools comes first. The boards lie in the order of content/tools.mjs, the first one at the top.
const AT = 'content/tools.mjs';
for (const [name, used] of TOOLS) for (const [id, [, did]] of Object.entries(used)) {
  if (!projects.some((p) => p.id === id)) problems.push(`${AT}: ${name} names a project that does not exist: ${id}`);
  if (!did) problems.push(`${AT}: ${name} does not say what it did in ${id}`);
}
// The front of a board, its words and its side. Without `boards` in the project's file they come from its colour.
const bright = (hex) => [.2126, .7152, .0722].reduce((sum, part, i) => sum + part * (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255) ** 2.2, 0) > .3;
const boards = (p) => p.boards ?? [p.colour, bright(p.colour) ? '#131419' : '#ffffff', `color-mix(in srgb, ${p.colour} 60%, #000)`];
// What stands on top: Robo for the agent (js/agent-front.js draws him), the screen of the deck, or the small picture from the bench
const onTop = (p, where) => {
  if (p.id === AGENT) return '<span class="stood stood--robo" aria-hidden="true"></span>';
  if (p !== projects[0]) return `<span class="stood${p.paper ? ' stood--paper' : ''}">${img(p.id, '', { where, folder: small })}</span>`;
  const phone = `${p.stack.at(-1)}-phone`, both = existsSync(join(root, `assets/work/${phone}.webp`));
  return `<span class="stood${both ? ' stood--wide' : ''}">${img(p.stack.at(-1), '', { where })}${both ? img(phone, '', { where }) : ''}</span>`;
};
const stacks = projects.map((p) => ({ p, on: TOOLS.filter(([, used]) => used[p.id]) })).filter(({ on }) => on.length).sort((a, b) => b.on.length - a.on.length);
const tools = `
<ul class="sky" id="sky">
${stacks.map(({ p, on }, i) => {
  const where = `content/work/${p.id}.mjs`, name = plain(p.short ?? p.name, where), [face, letters, side] = boards(p);
  return `<li class="tower" data-id="${p.id}" style="--i:${i};--n:${on.length};--face:${face};--letters:${letters};--side:${side}">
  <a class="roof" href="${to(`work/${p.id}/`, '', where)}">${onTop(p, where)}<span class="plate-name"><b>${name}</b><i>${on.length} tool${on.length > 1 ? 's' : ''}</i></span></a>${p.id === AGENT ? `
  <a class="says" href="time-travel/#agent"><span>Something missing?</span> <u>Ask me.</u></a>` : ''}
  <ol class="boards" aria-label="${name} stands on">
${on.map(([tool, { [p.id]: [tag, did] }], k) => `    <li data-tool="${tool.toLowerCase().replace(/[^a-z0-9]+/g, '-')}" style="--k:${on.length - k}"><button type="button" aria-expanded="false"><b>${plain(tool, AT)}</b>${tag ? `<i>${plain(tag, AT)}</i>` : ''}</button><p>${plain(did, AT)}</p></li>`).join('\n')}
  </ol>
</li>`;
}).join('\n')}
</ul>`;

// The dial: large wheels, a strip of pictures that rolls like them, and the years. Each year is also a link.
const FIRST = 1; // it opens on 1997
const dial = {
  wheels: `\n<div class="wheels dial__wheels" id="wheels" aria-hidden="true">${wheels(YEARS[FIRST])}</div>`,
  years: `
<div class="dial__screen"><div class="slab"><div class="dial__strip"><div id="strip" style="--n:${FIRST}">${YEARS.map((y) => img(String(y), '', { where: 'The dial', folder: 'assets/eras' })).join('')}</div></div></div></div>
<div class="dial__range"><label class="sr" for="year">Year</label><input type="range" id="year" min="0" max="${YEARS.length - 1}" step="1" value="${FIRST}"><p class="dial__years" id="dial-years">${YEARS.map((y) => `<a href="time-travel/?y=${y}">${y}</a>`).join('')}</p></div>`,
};

// ---- a project's own page -------------------------------------------------------------------

const page = (p, i) => {
  const up = '../../', where = `content/work/${p.id}.mjs`, base = `work/${p.id}/`, W = (s) => words(s, up, where, base), L = (s) => lines(s, up, where, base);
  const after = projects[(i + 1) % projects.length];
  const show = (s) => {
    if (s.phones) return `<div class="phones" style="--of:${s.phones.length}">${s.phones.map(([name, say, clip]) => {
      const film = `assets/work/${name}.mp4`; if (clip && !existsSync(join(root, film))) problems.push(`${where}: no clip ${film}`);
      return `<figure><div class="sheet sheet--phone">${img(name, up, { where, alt: say })}${clip ? `<video src="${up}${film}" muted loop playsinline preload="none" disablepictureinpicture disableremoteplayback aria-hidden="true" tabindex="-1"></video>` : ''}</div><figcaption>${plain(say, where)}</figcaption></figure>`;
    }).join('')}</div>`;
    if (!s.alt) problems.push(`${where}: a picture has no words for people who can't see it`);
    const [pw, ph] = existsSync(join(root, `assets/work/${s.phone}.webp`)) ? size(`assets/work/${s.phone}.webp`) : [0, 0]; if (s.phone && !pw) problems.push(`${where}: no picture assets/work/${s.phone}.webp`);
    return `<figure><picture class="sheet${s.phone ? ' sheet--both' : ''}">${s.phone ? `<source media="(max-width: 820px)" srcset="${up}assets/work/${s.phone}.webp" width="${pw}" height="${ph}">` : ''}${img(s.laptop, up, { where, alt: s.alt })}</picture></figure>`;
  };
  const part = (s) => `
<section class="part${s.show ? '' : ' part--words'}">
  <div class="part__words"><h2>${plain(s.title, where)}</h2>${L(s.text)}</div>
  ${s.show ? `<div class="part__show">${show(s.show)}</div>` : ''}${s.bars ? `<div class="part__show"><dl class="bars" style="--of:${s.bars.of}">${s.bars.rows.map(([n, v]) => `<div><dt>${plain(n, where)}</dt><dd><i style="--v:${v}"></i><b>${v}</b></dd></div>`).join('')}</dl><p class="small">${plain(s.bars.unit, where)}</p></div>` : ''}${s.letters ? `<div class="part__show"><div class="letters" aria-hidden="true">${s.letters.map((l) => img(`letters/${l}`, up, { where })).join('')}</div></div>` : ''}
</section>`;
  const hands = p.hands && `
<section class="hands" id="try" aria-labelledby="try-h">
  <div class="hands__words"><h2 id="try-h">${plain(p.hands.title, where)}</h2>${L(p.hands.text)}${p.hands.note ? `<p class="small">${W(p.hands.note)}</p>` : ''}</div>
  <div class="hands__on" id="hands"><noscript><p>This part needs JavaScript.</p></noscript></div>
</section>`;
  const checks = p.checks && `
<section class="checks">
  <div class="checks__head"><h2>${plain(p.checks.title, where)}</h2>${L(p.checks.text)}</div>
  <ul>${p.checks.list.map(([t, how, file]) => `<li><h3>${plain(t, where)}</h3><p>${W(how)}</p><a class="link" href="${p.checks.where}${file}">${esc(file)}</a></li>`).join('')}</ul>
</section>`;
  const floors = p.floors && `
<section class="part">
  <div class="part__words"><h2>${plain(p.floors.title, where)}</h2>${L(p.floors.text)}</div>
  <div class="part__show"><div class="floors" role="img" aria-label="${plain(p.floors.alt, where)}">${p.floors.alt.split('. ').map((row, r) => { const [floor, apps] = row.replace(/\.$/, '').split(': '); return `<b>${esc(floor)}</b><div class="floors__row floors__row--${r}">${apps.split(', ').map((a) => `<span>${esc(a)}</span>`).join('')}</div>`; }).join('')}</div></div>
</section>`;
  const versus = p.versus && `
<section class="versus">
  <div class="versus__words"><h2>${plain(p.versus.title, where)}</h2>${L(p.versus.text)}<p class="do">${p.versus.links.map(([t, u]) => `<a class="link" href="${to(/^https:/.test(u) ? u : base + u, up, where)}">${esc(t)}</a>`).join('')}</p></div>
  <table class="pairs"><thead><tr>${p.versus.head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${p.versus.rows.map(([a, b]) => `<tr><td>${W(a)}</td><td data-h="${esc(p.versus.head[1])}">${W(b)}</td></tr>`).join('')}</tbody></table>
</section>`;
  const choices = p.choices && `
<section class="choices">
  <h2>${plain(p.choices.title, where)}</h2>
  <table class="pairs pairs--3"><thead><tr><th scope="col">I chose</th><th scope="col">Instead of</th><th scope="col">Because</th></tr></thead><tbody>${p.choices.rows.map(([a, b, c]) => `<tr><td>${W(a)}</td><td data-h="Instead of">${W(b)}</td><td data-h="Because">${W(c)}</td></tr>`).join('')}</tbody></table>
</section>`;

  return `<!doctype html>
<html lang="en">
<head>
<!-- Built by tools/build.mjs from content/work/${p.id}.mjs. Change that file, not this one. -->${head({ title: `${p.name}, by Mohammed Irshad C`, about: p.about, url: base, up, id: p.id, sheets: ['shared', 'site'], ground: '#e6e8ea', extra: p.id === 'workshopos' ? `
<script>if (location.hash === '#map') location.replace('v1/#map'); // where the system map used to be</script>` : '' })}
</head>
<body class="project" style="--c:${p.colour}">
<a class="skip" href="#start">Skip to the page</a>${top(up)}
<main id="start">
<section class="lead">
  <div class="lead__words">
    <a class="link lead__back" href="${up}#bench">All projects</a>
    <h1>${plain(p.name, where)}</h1>
    <p class="lead__line">${W(p.line)}</p>
    <p class="do">${p.links.map(LINK(up, where)).join('')}</p>
  </div>
  ${stack(p, up, 'pile')}
</section>
<dl class="plate-of">${p.plate.map(([k, v]) => `<div><dt>${plain(k, where)}</dt><dd>${W(v)}</dd></div>`).join('')}</dl>
${[...(p.parts ?? []).map(part), hands, checks, floors, versus, ...(p.after ?? []).map(part), choices, p.last && part(p.last)].filter(Boolean).join('\n')}
<a class="next" href="${after.document ? up + after.links[0][1] : `../${after.id}/`}"><span class="next__words"><span>Next project</span><b>${plain(after.name, where)}</b></span>${stack(after, up)}</a>
${contact(up)}
</main>${foot(up)}${p.hands ? `
<script type="importmap"></script>` : ''}
<script type="module" src="${up}js/site.js"></script>${p.hands ? `
<script type="module" src="${up}js/try/${p.hands.script}.js"></script>` : ''}
</body>
</html>
`;
};

// ---- write ----------------------------------------------------------------------------------

const numbers = (html, file) => {
  let filled = 0;
  const out = html.replace(/(<span(?: (?:id|class)="[\w-]+")* data-n="([\w.]+)">)[^<]*(<\/span>)/g, (_, a, key, z) => {
    const [group, name] = key.split('.'), value = N[group]?.[name];
    if (value === undefined) problems.push(`${file}: no number ${key} in content/numbers.mjs`);
    filled++;
    return a + (value ?? '?') + z;
  });
  const asked = html.split('data-n="').length - 1;
  if (filled !== asked) problems.push(`${file}: ${asked - filled} number(s) in data-n could not be filled in`);
  return out;
};
// A page without what tools/stamp.mjs adds: the fingerprints, and the list of the scripts' addresses
const unstamped = (s) => s.replace(/(\.(?:css|js))\?v=[0-9a-f]+(?=")/g, '$1').replace(/(<script type="importmap">)[\s\S]*?(<\/script>)/, '$1$2');
const wrote = [], stale = [];
const write = (file, html) => {
  const path = join(root, file), before = existsSync(path) ? readFileSync(path, 'utf8') : '';
  if (unstamped(before) === unstamped(html)) return;
  stale.push(file);
  if (check) return;
  mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, html); wrote.push(file);
};

projects.forEach((p, i) => { if (!p.document) write(`work/${p.id}/index.html`, page(p, i)); });

const BUILT = { head: head({ title: 'Mohammed Irshad C, Python and Django developer in Kerala', about: `I ran a business. Now I build the software businesses run on. WorkshopOS, Word Hunt and more, with ${N.all.tests}+ automated tests. Open to full-time roles and freelance projects.`, url: '', up: '', sheets: ['shared', 'front', 'agent-front'], ground: '#ffffff' }), top: top(''), bench, more, photos, tools, ...dial, foot: tabs('') };
let front = readFileSync(join(root, 'index.html'), 'utf8');
for (const [name, html] of Object.entries(BUILT)) {
  const spot = new RegExp(`(<!-- built: ${name} -->)[\\s\\S]*?(<!-- /built -->)`);
  if (!spot.test(front)) { problems.push(`index.html has no place for "${name}"`); continue; }
  front = front.replace(spot, (_, a, z) => `${a}${html}\n${z}`);
}
write('index.html', numbers(front, 'index.html'));
for (const file of ['time-travel/index.html', 'resume/index.html']) write(file, numbers(readFileSync(join(root, file), 'utf8'), file));

// Every address inside the built pages leads somewhere
for (const file of ['index.html', 'time-travel/index.html', 'resume/index.html', ...projects.map((p) => `work/${p.id}/index.html`)]) {
  if (!existsSync(join(root, file))) continue;
  const html = readFileSync(join(root, file), 'utf8'), ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  for (const [, url] of html.matchAll(/(?:href|src|srcset)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:|data:|\?)/.test(url)) continue;
    const [path, hash] = url.replace(/\?[^#]*/, '').split('#');
    if (!path) { if (hash && !ids.has(hash) && !/^agent$/.test(hash)) problems.push(`${file}: nothing has the id #${hash}`); continue; }
    const target = posix.join(dirname(file), path);
    if (!existsSync(join(root, target, path.endsWith('/') || !/\.\w+$/.test(path) ? 'index.html' : ''))) problems.push(`${file}: no file at ${url}`);
  }
}

const stamps = spawnSync(process.execPath, [join(root, 'tools/stamp.mjs'), ...(check ? ['--check'] : [])], { encoding: 'utf8' });
if (stamps.status !== 0) problems.push((stamps.stdout + stamps.stderr).trim());

if (!PHOTOS.length) console.log('No photos yet, so "On site" is hidden.');
if (stacks.length > 6) console.log(`${stacks.length} projects have tools. More than six stacks are narrow on a laptop: look at the page.`);
if (check && stale.length) problems.push(`out of date: ${stale.join(', ')}. Run: node tools/build.mjs`);
if (wrote.length) console.log(`Wrote ${wrote.join(', ')}`);
if (problems.length) { console.error(`${problems.length} to fix:\n${[...new Set(problems)].map((x) => `  - ${x}`).join('\n')}`); process.exit(1); }
console.log(check ? 'Every page is up to date.' : 'Built, and nothing is missing.');
