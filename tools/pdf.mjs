// Prints the document pages to their PDFs: node tools/pdf.mjs (one only: node tools/pdf.mjs resume)
// Each page is the only source of its PDF, so the two can never drift apart. It starts its own
// copy of tools/serve.mjs, prints with headless Edge or Chrome (set BROWSER to use another
// one), and stops the server again. It fails if a PDF was not written, or the resume is not one page.

import { execFile, spawn } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const port = 4179;

const DOCS = [
  { page: 'resume/', pdf: 'assets/Mohammed_Irshad_C_Resume.pdf', pages: 1 },
  { page: 'work/workshopos/v1/', pdf: 'assets/docs/WorkshopOS_Technical_Overview.pdf' },
  { page: 'work/catering/', pdf: 'assets/docs/Catering_Staff_System_Overview.pdf' },
];
// Name pages to print only those ("resume", "work/catering"); name none to print them all.
const only = process.argv.slice(2);
const chosen = DOCS.filter(({ page }) => !only.length || only.some((name) => page.startsWith(name)));

const browser = [
  process.env.BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((path) => path && existsSync(path));
if (!browser) {
  console.error('No Edge or Chrome found. Set BROWSER to the path of one.');
  process.exit(1);
}

const server = spawn(process.execPath, [join(root, 'tools/serve.mjs'), String(port)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ready) => server.stdout.once('data', ready));

const print = (url, out) =>
  new Promise((done, fail) => {
    execFile(browser, [
      '--headless=new',
      '--no-pdf-header-footer',
      '--print-to-pdf-no-header',
      '--virtual-time-budget=10000',
      `--user-data-dir=${join(tmpdir(), 'portfolio-pdf')}`, // never the profile of a browser that's open
      `--print-to-pdf=${out}`,
      url,
    ], (error) => (error ? fail(error) : done()));
  });

try {
  for (const { page, pdf, pages } of chosen) {
    const started = Date.now(), out = join(root, pdf);
    await print(`http://localhost:${port}/${page}`, out);
    if (statSync(out).mtimeMs < started - 1000) throw new Error(`${pdf} was not written. Run this in a normal terminal.`);
    const count = (readFileSync(out, 'latin1').match(/\/Type\s*\/Page\b/g) ?? []).length;
    console.log(`${pdf}  <-  ${page}  (${count} page${count === 1 ? '' : 's'})`);
    if (pages && count !== pages) { console.error(`  It must be ${pages} page, not ${count}. Shorten ${page}index.html.`); process.exitCode = 1; }
  }
} finally {
  server.kill();
}
