// Where an answer can point, on each of the two pages Irshad's Agent lives on.
//
// The AI and the ready answers name a part of the site one way everywhere: "#stack", "../resume/". The
// front page has the same parts under other names and addresses, so each page has its own list: what to
// call the part in "See …", and where it is, seen from that page. The tests check every address.
//
// The order matters: js/agent.js looks for what is on the screen from the top of the list, so a
// project's card comes before the section it stands in.

export const TIME_TRAVEL = {
  '#workshopos': ['WorkshopOS', '#workshopos'],
  '#word-hunt': ['Word Hunt', '#word-hunt'],
  '#physiocoach': ['PhysioCoach', '#physiocoach'],
  '#catering': ['the catering system', '#catering'],
  '#irshads-agent': ['how I was built', '#irshads-agent'],
  '#top': ['the top', '#top'],
  '#work': ['Work', '#work'],
  '#stack': ['the Stack', '#stack'],
  '#story': ['the Story', '#story'],
  '#contact': ['Contact', '#contact'],
  '../resume/': ['the resume', '../resume/'],
  '../work/workshopos/v1/#map': ['the system map', '../work/workshopos/v1/#map'],
};

export const FRONT = {
  '#workshopos': ['WorkshopOS', '#workshopos'],
  '#word-hunt': ['Word Hunt', '#word-hunt'],
  '#physiocoach': ['PhysioCoach', '#physiocoach'],
  '#catering': ['the catering system', '#catering'],
  '#irshads-agent': ['how I was built', 'work/irshads-agent/'], // its card here doesn't say how; its page does
  '#work': ['his projects', '#bench'],
  '#stack': ['his skills', '#skills'],
  '#story': ['his story', '#about'],
  '#contact': ['Contact', '#contact'],
  '#top': ['the top', '#start'], // last: it holds all the others
  '../resume/': ['the resume', 'resume/'],
  '../work/workshopos/v1/#map': ['the system map', 'work/workshopos/v1/#map'],
};
