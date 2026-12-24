// Checks that everything tells the same story: node tools/facts.mjs
//
// The counts live in content/numbers.mjs, and tools/build.mjs writes them into the pages. But some
// files state them in their own sentences: the old site, the resume, the write-ups, what the agent
// knows and its ready answers. Every fact below is found there by its wording. If a file says another
// number, or no longer words a fact the way it's looked for, this says where and exits with an error.
// It also checks that no private word (a client's name) is in a public file, that the built pages are up to date, the agent's own numbers, one phone number, and
// that no Google Drive link has come back. Run it before going live, and before printing the PDFs.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { COUNT } from '../content/numbers.mjs';

const root = resolve(import.meta.dirname, '..');
const FILES = {
  front: 'index.html',
  old: 'time-travel/index.html',
  resume: 'resume/index.html',
  v1: 'work/workshopos/v1/index.html',
  catering: 'work/catering/index.html',
  agent: 'assistant/worker/facts.js',
  rules: 'assistant/worker/prompt.js',
  answers: 'js/assistant/answers.js',
};
// Without the marks the build puts around a number, so a sentence reads as a sentence
const text = Object.fromEntries(Object.entries(FILES).map(([name, file]) => [name, readFileSync(join(root, file), 'utf8').replace(/<span(?: id="[\w-]+")? data-n="[^"]+">([^<]*)<\/span>/g, '$1')]));

// "3,185" -> 3185, "six" -> 6
const WORDS = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const number = (value) => WORDS[value.toLowerCase()] ?? Number(value.replace(/,/g, ''));
const { workshopos, version1, wordhunt, physiocoach, agent, catering } = COUNT;

// Each fact: what it must be, and where it is worded
const FACTS = [
  ['WorkshopOS tests', workshopos.tests, {
    front: [/([\d,]+) tests<\/h2>/], resume: [/system \(([\d,]+) automated tests\)/, /<strong>([\d,]+) automated tests<\/strong>/],
    agent: [/- ([\d,]+) automated tests, plus \d+ in real browsers/], rules: [/car workshop, and ([\d,]+) tests check it/], answers: [/with ([\d,]+) tests so far/, /alone has ([\d,]+) now/],
  }],
  ['WorkshopOS browser tests', workshopos.browser, { resume: [/plus (\d+) in real browsers/], agent: [/plus (\d+) in real browsers/] }],
  ['WorkshopOS JavaScript tests', workshopos.js, { agent: [/real browsers and (\d+) JavaScript tests/] }],
  ['WorkshopOS pull requests', workshopos.pulls, { front: [/(\d+) merged pull requests/], resume: [/(\d+) merged pull requests/], agent: [/(\d+) merged\s+pull requests/] }],
  ['WorkshopOS decisions', workshopos.decisions, { front: [/(\d+) written decisions/], resume: [/(\d+) written decisions/], agent: [/(\d+) written decisions/] }],
  ['WorkshopOS commits', workshopos.commits, { agent: [/JavaScript tests\. (\d+) commits/] }],
  ['WorkshopOS apps', workshopos.apps, { front: [/<h2>(\w+) small apps/], resume: [/(\w+) layered apps/], agent: [/(\w+) small apps on floors/] }],

  ['Version 1 tests', version1.tests, {
    old: [/Django tests<\/dt><dd>([\d,]+)/], resume: [/with ([\d,]+) automated Django tests/], v1: [/automated Django tests[^<]*<\/dt><dd>([\d,]+)/, /([\d,]+) Django tests<\/strong>/, /passed all ([\d,]+) tests/],
    agent: [/([\d,]+) Django tests and \d+ JavaScript/], answers: [/with ([\d,]+) Django tests/, /version had ([\d,]+) Django tests/],
  }],
  ['Version 1 JavaScript tests', version1.js, { resume: [/and (\d+) JavaScript\s+tests/], v1: [/plus (\d+) in JavaScript/, /(\d+) JavaScript tests/], agent: [/Django tests and (\d+) JavaScript/], answers: [/Django tests and (\d+) JavaScript tests/] }],
  ['Version 1 models', version1.models, { old: [/<dt>Models<\/dt><dd>(\d+)/], resume: [/(\d+) models/], v1: [/<dt>data models<\/dt><dd>(\d+)/], agent: [/(\d+) models,\s+\d+ routes/], answers: [/had (\d+) models/] }],
  ['Version 1 routes', version1.routes, { old: [/<dt>Routes<\/dt><dd>(\d+)/], resume: [/(\d+) routes/], v1: [/<dt>URL routes<\/dt><dd>(\d+)/], agent: [/models,\s+(\d+) routes/], answers: [/models, (\d+) routes/] }],
  ['Version 1 screens', version1.screens, { old: [/<dt>Screens<\/dt><dd>(\d+)/, /fact__n">(\d+)<\/span> <span class="fact__l">screens/], resume: [/(\d+) screens/], v1: [/<dt>screens<\/dt><dd>(\d+)/], agent: [/routes, (\d+) screens/, /(\d+) screens in one system/], answers: [/routes and (\d+) screens/] }],
  ['Version 1 commits', version1.commits, { old: [/<dt>Commits<\/dt><dd>(\d+)/], v1: [/<dt>commits[^<]*<\/dt><dd>(\d+)/], agent: [/screens, (\d+) commits/] }],
  ['Version 1 lines of test per line of code', 1.34, { old: [/Test to code<\/dt><dd>([\d.]+)/], resume: [/([\d.]+) lines of test/], v1: [/([\d.]+) lines of test/], agent: [/([\d.]+) lines of test/], answers: [/([\d.]+) lines of test/] }],
  ['Version 1 rule modules', 21, { old: [/(\d+) rule modules/], resume: [/(\d+) view-free rule modules/], v1: [/<dt>rule modules<\/dt><dd>(\d+)/], agent: [/(\d+) rule modules/] }],
  ['Version 1 all-or-nothing transactions', 72, { old: [/one of (\d+) all-or-nothing/], resume: [/(\d+) all-or-nothing transaction blocks/], v1: [/all-or-nothing transaction blocks<\/dt><dd>(\d+)/], agent: [/one of (\d+) all-or-nothing/] }],

  ['Word Hunt tests', wordhunt.tests, { front: [/id="word-hunt"[\s\S]*?(\d+) tests/], old: [/id="word-hunt"[\s\S]*?<dt>Tests<\/dt><dd>(\d+)/], resume: [/Word Hunt:[\s\S]*?(\d+) tests\./], agent: [/## #word-hunt[\s\S]*?(\d+) tests\./], answers: [/id: 'word-hunt'[\s\S]*?It has (\d+) tests/] }],
  ['Word Hunt work on a slow phone (ms)', 35, { resume: [/424 to (\d+) ms/], agent: [/works (\d+) ms in every second/] }],
  ['PhysioCoach tests', physiocoach.tests, { old: [/id="physiocoach"[\s\S]*?<dt>Tests<\/dt><dd>(\d+)/], resume: [/PhysioCoach:[\s\S]*?(\d+) tests\./], agent: [/## #physiocoach[\s\S]*?(\d+) tests\./], answers: [/id: 'physiocoach'[\s\S]*?It has (\d+) tests/] }],
  ['PhysioCoach voice clips', physiocoach.clips, { old: [/<dt>Voice clips<\/dt><dd>(\d+)/, /then (\d+) pre-generated/], resume: [/then (\d+) pre-generated/], agent: [/then (\d+) pre-generated/] }],
  ['Catering roles', catering.roles, { front: [/id="catering"[\s\S]*?app: (\w+) roles/], old: [/<dt>Roles<\/dt><dd>(\d+)/, /(\d+)-role/], resume: [/(\d+)-role/], catering: [/<dt>roles[^<]*<\/dt><dd>(\d+)/, /A (\d+)-role/], agent: [/a (\d+)-role/], answers: [/a (\d+)-role catering/] }],
  ['Catering modules', catering.modules, { front: [/roles and (\d+) modules/], old: [/<dt>Modules<\/dt><dd>(\d+)/, /(\d+) modules, ranked/], resume: [/(\d+) modules<\/strong>/], catering: [/<dt>modules[^<]*<\/dt><dd>(\d+)/, /into (\d+) modules/], agent: [/(\d+) modules ranked/], answers: [/(\d+) modules, ranked/] }],
  ['Catering Django apps', catering.apps, { old: [/<dt>Django apps<\/dt><dd>(\d+)/, /across (\w+) Django apps/], resume: [/across (\w+) Django apps/], catering: [/<dt>Django apps[^<]*<\/dt><dd>(\d+)/, /(\w+) Django apps:<\/strong>/], agent: [/across (\w+) Django apps/], answers: [/across (\w+) Django apps/] }],
  ["Irshad's Agent tests", agent.tests, { old: [/id="irshads-agent"[\s\S]*?<dt>Tests<\/dt><dd>(\d+)/, /(\d+) tests, plus a live exam/], resume: [/job-post check; (\d+) tests/], agent: [/(\d+) automated tests,\s+plus a live exam/] }],
  ["Irshad's Agent exam messages", agent.exam, { old: [/live exam of (\d+) tricky/], agent: [/live exam of (\d+) tricky/] }],
  ["Irshad's Agent AI models", agent.models, { old: [/<dt>AI models<\/dt><dd>(\d+)/, /(\w+) AI models in a chain/], resume: [/(\w+) AI models in a failover chain/], agent: [/(\w+) AI models in a chain/] }],
  ['Full-stack course grade', 98, { front: [/A\+,&nbsp;(\d+)%/], old: [/Grade A\+ \((\d+)%\)/], resume: [/Grade A\+ \((\d+)%\)/], agent: [/Grade A\+ \((\d+)%\)/], answers: [/Grade A\+ \((\d+)%\)/] }],
  ['All tests together', COUNT.all.tests, { old: [/([\d,]+)\+<\/span> <span class="fact__l">automated tests/], resume: [/([\d,]+)\+<\/span> automated tests|([\d,]+)\+ automated tests/], agent: [/([\d,]+)\+ automated tests/], answers: [/([\d,]+)\+ automated tests/] }],
];

const problems = [];
let looked = 0;
for (const [fact, must, where] of FACTS) {
  for (const [name, patterns] of Object.entries(where)) {
    for (const pattern of patterns) {
      const match = text[name].match(pattern), found = match?.slice(1).find(Boolean);
      looked++;
      if (!found) problems.push(`${fact}: not found in ${FILES[name]} (looked for ${pattern})`);
      else if (number(found) !== must) problems.push(`${fact}: ${FILES[name]} says ${found}, but it is ${must.toLocaleString('en-US')}`);
    }
  }
}

// WorkshopOS is not live yet: nothing may say that it runs the workshop, or that it was approved to
for (const [name, words] of Object.entries(text)) {
  const claim = words.match(/WorkshopOS runs (?:a|the|Formula)[^.]*|approved (?:it )?for go-live/);
  if (claim) problems.push(`${FILES[name]} says "${claim[0].slice(0, 60)}", but WorkshopOS is not live`);
}

// The agent's code is in this repository, so its numbers are counted, not taken on trust: its tests
// (run here), its exam's messages and job posts, and the AI models in its chain.
const testFiles = readdirSync(join(root, 'assistant/test')).filter((name) => name.endsWith('.test.js')).map((name) => join(root, 'assistant/test', name));
const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...testFiles], { encoding: 'utf8' });
const ran = Number(run.stdout.match(/^# tests (\d+)/m)?.[1]);
if (run.status !== 0) problems.push("Irshad's Agent tests: some fail (cd assistant && npm test)");
else if (ran !== agent.tests) problems.push(`Irshad's Agent tests: content/numbers.mjs says ${agent.tests}, but ${ran} ran`);
const exam = readFileSync(join(root, 'assistant/exam.mjs'), 'utf8');
const listed = (from) => { const start = exam.indexOf(from); return (exam.slice(start, exam.indexOf('\n];', start)).match(/^ {2}\['/gm) ?? []).length; };
const examined = listed('const QUESTIONS = [') + listed('const POSTS = [');
if (examined !== agent.exam) problems.push(`Irshad's Agent exam: content/numbers.mjs says ${agent.exam} messages, but assistant/exam.mjs has ${examined}`);
const { routes } = await import('../assistant/worker/chain.js');
if (routes({}).length !== agent.models) problems.push(`Irshad's Agent AI models: content/numbers.mjs says ${agent.models}, but its chain has ${routes({}).length}`);

// One phone number: the one the resume dials and shows is the one every WhatsApp link uses
const phone = text.resume.match(/href="tel:\+(\d+)">\+([\d ]+)</);
const whatsapps = [text.front, text.old, readFileSync(join(root, 'js/eras/2026.js'), 'utf8')].flatMap((words) => [...words.matchAll(/wa\.me\/(\d+)/g)].map((m) => m[1]));
if (!phone) problems.push(`Phone: no tap-to-call link in ${FILES.resume}`);
else if (whatsapps.length < 3 || phone[2].replace(/ /g, '') !== phone[1] || whatsapps.some((n) => n !== phone[1])) problems.push(`Phone differs: the resume dials +${phone[1]} and shows +${phone[2]}; WhatsApp links use ${[...new Set(whatsapps)].join(', ')}`);

for (const [name, words] of Object.entries(text)) if (/drive\.google\.com|docs\.google\.com/.test(words)) problems.push(`${FILES[name]} links to Google Drive`);

// Words that must never be public, like a client's name: one on each line of .private-words. That file
// stays on this computer (.gitignore names it), and this never prints the word, only where it is.
const secret = join(root, '.private-words');
if (existsSync(secret)) {
  const words = readFileSync(secret, 'utf8').toLowerCase().split(/\r?\n/).map((w) => w.trim()).filter(Boolean);
  const files = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).stdout.split('\n');
  for (const file of new Set(files.filter((f) => /\.(html|m?js|css|md|json|svg|toml)$/.test(f) && existsSync(join(root, f))))) {
    readFileSync(join(root, file), 'utf8').toLowerCase().split('\n').forEach((line, i) => { if (words.some((w) => line.includes(w))) problems.push(`${file}, line ${i + 1}: a private word from .private-words`); });
  }
} else console.log('No .private-words file here, so clients\' names were not looked for.');

const built = spawnSync(process.execPath, [join(root, 'tools/build.mjs'), '--check'], { encoding: 'utf8' });
if (built.status !== 0) problems.push(built.stderr.trim());

if (problems.length) {
  console.error(`${problems.length} problem${problems.length > 1 ? 's' : ''}:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`All ${FACTS.length} facts agree, in ${looked} places across ${Object.keys(FILES).length} files; ${ran} agent tests pass; the built pages are up to date; one phone number; no Google Drive links.`);
