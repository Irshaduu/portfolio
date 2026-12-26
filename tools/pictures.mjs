// Makes the front page's own small pictures: node tools/pictures.mjs
//
//   node tools/pictures.mjs small   the things on the bench of the first screen, into assets/work/small/
//   node tools/pictures.mjs eras    the old site in its eight years, for the dial, into assets/eras/
//
// Run it when a project's first screen has changed, for a new project, or when the old site looks different. The bench
// shows the top screen of a project's stack, or the one its file names as `shot`. After it, run tools/build.mjs.
// It starts its own copy of tools/serve.mjs and headless Edge or Chrome (set BROWSER to use another one).

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname, '..'), port = 4179, debug = 9347, what = process.argv[2];
if (what && !['small', 'eras'].includes(what)) { console.error('Say "small", "eras", or nothing for both.'); process.exit(1); }
const browser = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((path) => path && existsSync(path));
if (!browser) { console.error('No Edge or Chrome found. Set BROWSER to the path of one.'); process.exit(1); }

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const server = spawn(process.execPath, [join(root, 'tools/serve.mjs'), String(port)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ready) => server.stdout.once('data', ready));
const chrome = spawn(browser, ['--headless=new', '--hide-scrollbars', '--mute-audio', '--no-first-run', '--disable-extensions', `--remote-debugging-port=${debug}`, `--user-data-dir=${join(tmpdir(), 'portfolio-pictures')}`, 'about:blank'], { stdio: 'ignore' });
try {
  let page;
  for (let i = 0; i < 60 && !page; i++) { await sleep(150); try { page = (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find((t) => t.type === 'page'); } catch {} }
  if (!page) throw new Error('The browser never opened a page.');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((open, fail) => { ws.onopen = open; ws.onerror = fail; });
  const calls = new Map(); let last = 0;
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); calls.get(m.id)?.(m.result); calls.delete(m.id); };
  const send = (method, params = {}) => new Promise((done) => { calls.set(++last, done); ws.send(JSON.stringify({ id: last, method, params })); });
  const js = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
  const open = async (path, ready) => { await send('Page.navigate', { url: `http://localhost:${port}/${path}` }); for (let i = 0; i < 100; i++) { await sleep(120); if (await js(ready)) return; } throw new Error(`${path} never got ready.`); };
  const keep = (file, base64) => { const bytes = Buffer.from(base64, 'base64'); mkdirSync(join(root, file, '..'), { recursive: true }); writeFileSync(join(root, file), bytes); console.log(`${file}  ${Math.round(bytes.length / 1024)} KB`); };

  if (what !== 'eras') {
    await open('tools/share.html', `document.readyState === 'complete'`); // any page of this server will do
    for (const f of readdirSync(join(root, 'content/work')).filter((f) => f.endsWith('.mjs'))) {
      const id = f.slice(0, -4), p = (await import(pathToFileURL(join(root, 'content/work', f)))).default;
      if (p.order === 1) continue; // the first one is the deck itself
      const data = await js(`(async () => {
        const img = new Image(); img.src = '/assets/work/${p.shot ?? p.stack.at(-1)}.webp'; await img.decode();
        const w = 440, h = Math.round(img.naturalHeight * w / img.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(await createImageBitmap(img, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }), 0, 0);
        return c.toDataURL('image/webp', .84).split(',')[1];
      })()`);
      if (!data) throw new Error(`content/work/${f}: its picture could not be read`);
      keep(`assets/work/small/${id}.webp`, data);
    }
  }
  if (what !== 'small') {
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    for (const year of [1992, 1997, 2001, 2007, 2013, 2023, 2026, 2030]) {
      await open(`time-travel/?y=${year}`, `document.readyState === 'complete' && document.documentElement.dataset.era === '${year}' && document.fonts.status === 'loaded'`);
      // only the page of that year, without the old site's own controls, and without the intro of 2001 (js/eras/2001.js)
      await js(`sessionStorage.setItem('tt-intro-2001', '1'); document.head.append(Object.assign(document.createElement('style'), { textContent: '.timemachine, .agent-launch, .agent, [class*=sound-switch], .tm__go, .home-link { display: none !important; }' }))`);
      await sleep(year === 2030 ? 4200 : 1200); // 2030 draws its name in light
      keep(`assets/eras/${year}.webp`, (await send('Page.captureScreenshot', { format: 'webp', quality: 76 })).data);
    }
  }
  ws.close();
} catch (problem) {
  console.error(problem.message);
  process.exitCode = 1;
} finally {
  chrome.kill();
  server.kill();
}
