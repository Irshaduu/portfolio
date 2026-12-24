// "What I use, and where I used it", on the front page. One line for each tool:
//   ['Name', 'a short note or nothing', 'the projects that use it']
// The projects are the file names in content/work/. After a change: node tools/build.mjs

export const TOOLS = [
  ['Python', '', 'workshopos word-hunt physiocoach catering'],
  ['Django', '6.1 in WorkshopOS', 'workshopos word-hunt physiocoach catering'],
  ['PostgreSQL', '', 'workshopos word-hunt'],
  ['JavaScript', 'plain modules, no build step', 'workshopos word-hunt physiocoach irshads-agent'],
  ['htmx', '', 'workshopos'],
  ['WebSockets', 'Django Channels', 'word-hunt'],
  ['Voice calls', 'WebRTC', 'word-hunt'],
  ['Speech and sound', 'Web Speech, Web Audio', 'word-hunt physiocoach'],
  ['AI models', 'five in a chain', 'irshads-agent'],
  ['Roles and permissions', '', 'workshopos catering'],
  ['Money rules', 'decimal, checked, traced', 'workshopos'],
  ['PDF papers', 'WeasyPrint', 'workshopos'],
  ['Installs like an app', 'PWA', 'word-hunt physiocoach catering'],
  ['Works offline', '', 'physiocoach'],
  ['Automated tests', '', 'workshopos word-hunt physiocoach irshads-agent'],
  ['Checks on every change', 'GitHub Actions', 'workshopos word-hunt'],
  ['Written specifications', '', 'workshopos catering'],
];

// The short names at the top of the table
export const SHORT = { workshopos: 'WorkshopOS', 'word-hunt': 'Word Hunt', physiocoach: 'PhysioCoach', 'irshads-agent': 'Agent', catering: 'Catering plan' };
