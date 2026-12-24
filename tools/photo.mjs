// Adds a photo to "On site": node tools/photo.mjs "C:/path/to/photo.jpg" "Go-live day, the whole floor"
//
// It makes a small copy (1,600 pixels at most, WebP) in assets/photos/, writes its line at the top of
// content/photos.mjs, and builds the site. The copy holds only the picture: the hidden data a phone
// saves inside a photo (the place, the time, the phone) does not come along. Your own photo is not
// changed. It uses headless Edge or Chrome (set BROWSER to use another one), so nothing to install.
//
// Ask before you share a photo with people or a client's name in it.

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const [file, words] = process.argv.slice(2);
const stop = (why) => { console.error(why); process.exit(1); };
const TYPES = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
if (!file || !words) stop('Give the photo and its words:\n  node tools/photo.mjs "C:/path/to/photo.jpg" "Go-live day, the whole floor"');
if (!existsSync(file)) stop(`There is no file at ${file}`);
const type = TYPES[extname(file).toLowerCase()];
if (!type) stop(`${basename(file)} is not a JPG, PNG or WebP picture. On an iPhone, choose "Most Compatible" in Settings, Camera, Formats, or send yourself a JPG.`);

const browser = [
  process.env.BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((path) => path && existsSync(path));
if (!browser) stop('No Edge or Chrome found. Set BROWSER to the path of one.');

const slug = words.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 6).join('-') || 'photo';
let name = `${slug}.webp`;
for (let i = 2; existsSync(join(root, 'assets/photos', name)); i++) name = `${slug}-${i}.webp`;

const debug = 9345;
const chrome = spawn(browser, ['--headless=new', '--no-first-run', '--disable-extensions', `--remote-debugging-port=${debug}`, `--user-data-dir=${join(tmpdir(), 'portfolio-photo')}`, 'about:blank'], { stdio: 'ignore' });
try {
  let page;
  for (let i = 0; i < 60 && !page; i++) {
    await new Promise((done) => setTimeout(done, 150));
    try { page = (await (await fetch(`http://127.0.0.1:${debug}/json/list`)).json()).find((t) => t.type === 'page'); } catch {}
  }
  if (!page) throw new Error('The browser never opened a page.');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((open, fail) => { ws.onopen = open; ws.onerror = fail; });
  const answer = new Promise((done) => { ws.onmessage = ({ data }) => done(JSON.parse(data)); });
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { awaitPromise: true, returnByValue: true, expression: `(async () => {
    const img = new Image(); img.src = 'data:${type};base64,${readFileSync(file).toString('base64')}'; await img.decode();
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
    return { size: [c.width, c.height], data: c.toDataURL('image/webp', .82).split(',')[1] };
  })()` } }));
  const { result, error } = await answer;
  ws.close();
  if (error || result.exceptionDetails) throw new Error('The browser could not read this picture.');
  const { size, data } = result.result.value, picture = Buffer.from(data, 'base64');
  mkdirSync(join(root, 'assets/photos'), { recursive: true });
  writeFileSync(join(root, 'assets/photos', name), picture);

  const list = join(root, 'content/photos.mjs'), before = readFileSync(list, 'utf8');
  if (!before.includes('export const PHOTOS = [\n')) throw new Error('content/photos.mjs has no "export const PHOTOS = [" line.');
  writeFileSync(list, before.replace('export const PHOTOS = [\n', `export const PHOTOS = [\n  [${JSON.stringify(name)}, ${JSON.stringify(words)}],\n`));
  console.log(`assets/photos/${name}  ${size.join(' x ')}, ${Math.round(picture.length / 1024)} KB, no hidden data`);
} catch (problem) {
  console.error(problem.message);
  process.exitCode = 1;
} finally {
  chrome.kill();
}
if (!process.exitCode) process.exitCode = spawnSync(process.execPath, [join(root, 'tools/build.mjs')], { stdio: 'inherit' }).status;
