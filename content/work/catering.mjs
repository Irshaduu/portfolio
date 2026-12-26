// The catering staff system. Its page is the document itself (work/catering/index.html, written by
// hand), and its part on the front page is in index.html. This file holds its place on the bench and in the lists.
// After a change: node tools/build.mjs

export default {
  order: 5,
  name: 'Catering staff system',
  colour: '#1b6a41',
  boards: ['#cfe7d9', '#0d2f1d', '#7fae92'], // its stack of tools on the front page: the front of a board, the words on it, its side
  short: 'Catering plan', // its name on the bench of the first screen
  bench: 'A plan for a staff app',
  shot: 'catering-plan', // the picture there: the plan, not the top of its stack
  links: [['Read the plan', 'work/catering/']],
  stack: ['catering-plan', 'catering-report'],
  paper: true, // sheets of paper, not screens
  document: true, // no page is built from this file
};
