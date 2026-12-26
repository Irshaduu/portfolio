// Irshad's Agent. The words of its page and of its place on the front page.
// Text may hold [a link](address) and **strong words**. After a change: node tools/build.mjs
import { N } from '../numbers.mjs';

const REPO = 'https://github.com/Irshaduu/portfolio/tree/main/assistant';
const n = N.agent;

export default {
  order: 3,
  name: 'Irshad’s Agent',
  colour: '#2860ea',
  boards: ['#2459dc', '#ffffff', '#14388c'], // its stack of tools on the front page: the front of a board, the words on it, its side
  bench: 'Knows my work. Ask it', // on the first screen of the front page. His part further down is in index.html
  line: 'An AI assistant that knows my work, and says what it does not know.',
  about: `Irshad’s Agent is an AI assistant that checks a job post against real work, with proof. Five AI models in a chain, ${n.tests} tests, $0 a month. Built by Mohammed Irshad C.`,
  links: [['Talk to it', 'time-travel/#agent'], ['Read the code', REPO]],

  stack: ['colour', 'agent-job'],

  plate: [
    ['Status', 'Live'],
    ['My part', 'Sole developer'],
    ['Since', 'October 2026'],
    ['Built with', 'JavaScript, a Cloudflare Worker, five AI models'],
    ['Tests', `${n.tests}, and an exam of ${n.exam} hard messages`],
    ['Cost to run', '$0 a month'],
  ],

  parts: [
    {
      title: 'Paste a job post.',
      text: [
        'It reads the post and checks it against my real work. First, what I have shown, each with a link to the proof. Then what I have not shown. Then one question worth asking me.',
        'The gaps are there on purpose. If it hid them, you could not believe the rest.',
      ],
      show: { phones: [['agent-job', 'A real answer from the live agent, recorded on 19 October 2026.'], ['agent-gaps', 'The same answer, further down: what I have not shown, and what to ask me.']] },
    },
  ],

  hands: {
    script: 'irshads-agent',
    title: 'When one model is busy.',
    text: ['Free AI models get busy, slow, or used up for the day. So five of them stand in a line, the strongest first. Press a model to make it busy, then ask.'],
    note: 'This is a drawing of how it works. It does not call the real models.',
  },

  after: [
    {
      title: 'It knows only what is public.',
      text: ['One file holds every fact it may use. A check compares that file with this site, so the two never tell different stories. When it does not know, it says so, and tells you to ask me.'],
    },
    {
      title: 'Tested with bad manners.',
      text: [`${n.tests} tests run without any AI. Then an exam sends ${n.exam} messages to the live one: Kerala slang, tricks, rude words and real job posts.`],
    },
    {
      title: 'The keys never reach the page.',
      text: ['A small server holds them. It limits each visitor, hands the question to a model, and passes the answer on, word by word.'],
    },
    {
      title: 'Some answers are never left to an AI.',
      text: ['If someone writes that they want to end their life, the page itself shows a helpline at once. No model is asked.'],
    },
  ],

  choices: {
    title: 'What I chose, and why.',
    rows: [
      ['A Cloudflare Worker', 'A free server that sleeps', 'The first visitor of the day waits no longer than the last one.'],
      ['Ready answers for the buttons', 'Asking the AI every time', 'They are instant, free, and always correct.'],
      ['The AI reads what you type', 'Matching words', 'Matching words misread people too often.'],
      ['Several models in a line', 'One paid model', 'It stays free, and one bad day does not stop it.'],
    ],
  },
};
