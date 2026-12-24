// Every number the site shows, in one place. Counted, never guessed.
// To change one: change it here, then run  node tools/build.mjs
// The build writes it into every page that shows it, and tools/facts.mjs checks the rest
// (the resume's sentences and what the agent knows).

const n = (value) => value.toLocaleString('en-US');

// Where each count comes from:
// - WorkshopOS: its repository on 24 Dec 2026 (commit 8e2f252). tests: pytest's own count.
//   pulls: GitHub's count of merged pull requests. decisions: the records in docs/adr/.
// - Version 1: its spec sheet, measured on 9 Oct 2026, the day it was frozen.
// - Word Hunt and PhysioCoach: Django's own count. The agent: node --test, and assistant/exam.mjs.
const count = {
  workshopos: { tests: 6698, browser: 88, js: 100, commits: 295, pulls: 104, decisions: 46, apps: 10 },
  version1: { tests: 3185, js: 71, models: 49, routes: 324, screens: 140, commits: 294 },
  wordhunt: { tests: 289, players: 10, words: 71, voice: 4 },
  physiocoach: { tests: 80, clips: 215, exercises: 9 },
  agent: { tests: 148, exam: 64, models: 5 },
  catering: { roles: 10, modules: 24, apps: 6 },
};

// All tests of the products as they are today, rounded down to a hundred that is really passed: exactly
// 7,400 would still be "7,300+", so the plus always means "more than".
const every = count.workshopos.tests + count.workshopos.browser + count.workshopos.js + count.wordhunt.tests + count.physiocoach.tests + count.agent.tests;
count.all = { tests: Math.floor((every - 1) / 100) * 100 };

// N.workshopos.tests is '6,698', ready to show. N.all.plus is '7,400+'.
export const N = Object.fromEntries(Object.entries(count).map(([project, facts]) => [project, Object.fromEntries(Object.entries(facts).map(([name, value]) => [name, n(value)]))]));
N.all.plus = `${N.all.tests}+`;
export const COUNT = count;
