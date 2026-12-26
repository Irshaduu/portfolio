// "What I use, and where I used it", on the front page. There every project stands on a stack of boards, one for each tool.
//   ['Name', { project: ['a word or a number at its right, or nothing', 'what this tool did there'] }]
// The projects are the file names in content/work/. In every stack the first tools lie at the top, right under the
// project, and the last ones at the bottom. A sentence is short: about 60 letters fill three lines.
// Every sentence is a fact from the project's own page, its README or its code. After a change: node tools/build.mjs
import { N } from './numbers.mjs';

export const TOOLS = [
  ['Django', {
    workshopos: ['6.1', 'Ten small apps, each on its own floor.'],
    'word-hunt': ['', 'The players, their friends and the rooms.'],
    physiocoach: ['', 'One small server, with all its data in one file.'],
    catering: ['', 'Six apps, and no more, so the parts stay apart.'] }],
  ['Python', {
    workshopos: ['3.14', 'Every rule of the workshop is written in it.'],
    'word-hunt': ['', 'The server owns the clock, so no phone can cheat with the time.'],
    physiocoach: ['', 'It keeps every session, and works out the score of each day.'],
    catering: ['', 'The plan is written for it.'] }],
  ['PostgreSQL', {
    workshopos: ['18', 'The money rules stand in the database too.'],
    'word-hunt': ['', 'Players, friends and past games. A running game stays in memory.'] }],
  ['JavaScript', {
    workshopos: ['no build step', `Small plain files, with ${N.workshopos.js} tests of their own.`],
    'word-hunt': ['', 'It draws every letter, and makes every sound.'],
    physiocoach: ['', 'It counts the hold, and keeps the screen on.'],
    'irshads-agent': ['', 'The chat, and the small server behind it.'] }],
  ['htmx', {
    workshopos: ['4', 'A tap changes one part of the page, not the whole page.'] }],
  ['WebSockets', {
    'word-hunt': ['Channels', `Every move reaches all ${N.wordhunt.players} players at once.`] }],
  ['Voice calls', {
    'word-hunt': ['WebRTC', 'Four friends talk inside the game, straight from phone to phone.'] }],
  ['Speech and sound', {
    'word-hunt': ['Web Audio', 'Every sound is made in code. There is no sound file.'],
    physiocoach: ['Web Speech', 'It counts out loud, in English or Malayalam.'] }],
  ['AI models', {
    'irshads-agent': ['five', 'They stand in a line. When one is busy, the next one answers.'] }],
  ['Roles and permissions', {
    workshopos: ['', 'A page that does not say who may open it is refused to everyone.'],
    catering: ['', 'Ten roles, from the office to the field.'] }],
  ['Money rules', {
    workshopos: ['', 'Amounts are exact. A bargain becomes a discount with a name.'] }],
  ['PDF papers', {
    workshopos: ['WeasyPrint', 'The bill as an A4 paper, the same on every phone.'] }],
  ['Installs like an app', {
    'word-hunt': ['PWA', 'From the browser to the home screen, with no app store.'],
    physiocoach: ['PWA', 'On the home screen, ready for the day’s exercises.'],
    catering: ['PWA', 'Planned that way, so the staff need no app store.'] }],
  ['Works offline', {
    physiocoach: ['', 'A finished session waits on the phone until the network is back.'] }],
  ['Written specifications', {
    workshopos: ['', `${N.workshopos.decisions} decisions, written down before the code.`],
    catering: ['', `${N.catering.modules} modules, so that other developers can build it.`] }],
  ['Checks on every change', {
    workshopos: ['CI', `${N.workshopos.pulls} changes so far. Each one waited for every check.`],
    'word-hunt': ['CI', 'Every push runs all the tests.'] }],
  ['Automated tests', {
    workshopos: [N.workshopos.tests, `And ${N.workshopos.browser} more in real browsers.`],
    'word-hunt': [N.wordhunt.tests, 'One proves that a deleted player is really gone.'],
    physiocoach: [N.physiocoach.tests, 'One checks that nobody sees another person’s days.'],
    'irshads-agent': [N.agent.tests, `And an exam of ${N.agent.exam} hard messages.`] }],
];
