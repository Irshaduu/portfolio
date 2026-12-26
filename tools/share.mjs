// Photographs the share cards (tools/share.html) into assets/: node tools/share.mjs
// One for the front page and one for each project that has a page. To make only some of them, name them:
// node tools/share.mjs home word-hunt. After it, run tools/build.mjs: a new picture gets a new address, so
// WhatsApp and LinkedIn fetch it instead of showing the old one.
// It starts its own copy of tools/serve.mjs and headless Edge or Chrome (set BROWSER to use another one).

import { spawn } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..'), port = 4178, debug = 9346;
const browser = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((path) => path && existsSync(path));
if (!browser) { console.error('No Edge or Chrome found. Set BROWSER to the path of one.'); process.exit(1); }

const ids = [];
for (const f of readdirSync(join(root, 'content/work')).filter((f) => f.endsWith('.mjs'))) if (!(await import(pathToFileURL(join(root, 'content/work', f)))).default.document) ids.push(f.slice(0, -4));

const only = process.argv.slice(2), cards = ['home', ...ids].filter((id) => !only.length || only.includes(id));
if (!cards.length) { console.error(`There is no card named ${only.join(', ')}. There are: home, ${ids.join(', ')}`); process.exit(1); }

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const server = spawn(process.execPath, [join(root, 'tools/serve.mjs'), String(port)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ready) => server.stdout.once('data', ready));
const chrome = spawn(browser, ['--headless=new', '--hide-scrollbars', '--no-first-run', '--disable-extensions', `--remote-debugging-port=${debug}`, `--user-data-dir=${join(tmpdir(), 'portfolio-share')}`, 'about:blank'], { stdio: 'ignore' });
try {
  let page;
  for (let i = 0; i < 60 && !page; i++) { await sleep(150); try { page = (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find((t) => t.type === 'page'); } catch {} }
  if (!page) throw new Error('The browser never opened a page.');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((open, fail) => { ws.onopen = open; ws.onerror = fail; });
  const calls = new Map(); let last = 0;
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); calls.get(m.id)?.(m.result); calls.delete(m.id); };
  const send = (method, params = {}) => new Promise((done) => { calls.set(++last, done); ws.send(JSON.stringify({ id: last, method, params })); });
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  for (const id of cards.map((name) => (name === 'home' ? '' : name))) {
    await send('Page.navigate', { url: `http://localhost:${port}/tools/share.html${id ? `?p=${id}` : ''}` });
    let ready = false;
    for (let i = 0; i < 80 && !ready; i++) { await sleep(120); ready = (await send('Runtime.evaluate', { expression: `location.search === '${id ? `?p=${id}` : ''}' && 'ready' in document.body.dataset`, returnByValue: true })).result?.value; }
    if (!ready) throw new Error(`The card for ${id || 'the front page'} never got ready.`);
    await sleep(150);
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 }), out = `assets/share-${id || 'home'}.jpg`, bytes = Buffer.from(data, 'base64');
    writeFileSync(join(root, out), bytes);
    console.log(`${out}  ${Math.round(bytes.length / 1024)} KB`);
  }
  ws.close();
} finally {
  chrome.kill();
  server.kill();
}
