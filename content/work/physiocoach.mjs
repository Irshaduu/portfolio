// PhysioCoach. The words of its page and of its place on the front page.
// Text may hold [a link](address) and **strong words**. After a change: node tools/build.mjs
//
// Its web address (therapist.pythonanywhere.com) was off on 24 Dec 2026, so there is no link to it.
// When it is on again, add  ['Open it', 'https://therapist.pythonanywhere.com']  as the first link.
import { N } from '../numbers.mjs';

const REPO = 'https://github.com/Irshaduu/physio-coach';
const n = N.physiocoach;

export default {
  order: 4,
  name: 'PhysioCoach',
  colour: '#0fae7b',
  boards: ['#0a5f48', '#ffffff', '#043426'], // its stack of tools on the front page: the front of a board, the words on it, its side
  bench: 'A coach that counts', // on the first screen of the front page. Its part further down is in index.html
  line: 'A rehab coach that counts out loud, so you can put the phone down.',
  about: `PhysioCoach is a hands-free knee rehab coach that counts out loud in English or Malayalam. Django, works offline, ${n.tests} tests. Built by Mohammed Irshad C after his own surgery.`,
  links: [['Read the code', REPO]],

  stack: ['colour', 'pc-hold'],

  plate: [
    ['Status', 'Finished. I used it every day of my recovery'],
    ['My part', 'Sole developer'],
    ['Speaks', 'English and Malayalam'],
    ['Built with', 'Django, SQLite, plain JavaScript'],
    ['Tests', n.tests],
    ['Exercises', n.exercises],
  ],

  parts: [
    {
      title: 'Counting was a job of its own.',
      text: [
        'After my knee surgery, an exercise was a ten-second hold, 20 times over, in pain. Counting all of it was one more thing to carry.',
        'So I built a coach that counts for me. Press Start, put the phone down, and listen.',
      ],
      show: { phones: [['pc-hold', 'The ring fills while you hold. The voice says every second.']] },
    },
  ],

  hands: {
    script: 'physiocoach',
    title: 'Hold for ten seconds.',
    text: ['One hold, as the app does it. Turn your sound on, press Start, and look away. You will still know when to stop.'],
    note: 'The voice here is your own browser’s. This is a demo, not medical advice.',
  },

  after: [
    {
      title: 'Three ways to speak.',
      text: [`First, the browser’s own voice. If there is none, ${n.clips} recorded clips in English and Malayalam. If a clip is missing, the server makes it. And when the browser’s voice hangs, as it sometimes does, a timer notices and moves on.`],
    },
    {
      title: 'It works with no network.',
      text: ['A finished session waits on the phone, and goes to the server when the network is back. The screen stays on while you exercise.'],
    },
    {
      title: 'Ten days, at one look.',
      text: ['Every session gets a score, and the report draws the days. This picture shows made-up days, not mine.'],
      show: { laptop: 'pc-reports', phone: 'pc-reports-phone', alt: 'The report: ten active days, an average score of 66 percent, and a line that climbs from 35 to 98 percent.' },
    },
  ],

  choices: {
    title: 'What I chose, and why.',
    rows: [
      ['Recorded clips as the second voice', 'A paid voice service', 'It speaks with no bill and no network.'],
      ['SQLite, one small file', 'A database server', 'It was built for one patient. More would only be more to look after.'],
      ['Sessions wait on the phone when the network drops', 'Sending them only once', 'A lost network never loses a session.'],
    ],
  },
};
