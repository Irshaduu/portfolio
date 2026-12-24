// The catering staff system. Its page is the document itself (work/catering/index.html, written by
// hand), so this file holds only its place on the front page. After a change: node tools/build.mjs
import { N } from '../numbers.mjs';

export default {
  order: 5,
  name: 'Catering staff system',
  colour: '#1b6a41',
  card: `The full plan for a staff app: ten roles and ${N.catering.modules} modules, written so that other developers can build it. Delivered.`,
  links: [['Read the plan', 'work/catering/']],
  stack: ['catering-plan', 'catering-report'],
  paper: true, // sheets of paper, not screens
  document: true, // no page is built from this file
};
