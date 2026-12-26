// Word Hunt. The words of its page and of its place on the front page.
// Text may hold [a link](address) and **strong words**. After a change: node tools/build.mjs
import { N } from '../numbers.mjs';

const REPO = 'https://github.com/Irshaduu/word-hunt-game';
const n = N.wordhunt;

export default {
  order: 2,
  name: 'Word Hunt',
  colour: '#7b2fc9',
  boards: ['#5b2bb0', '#ffffff', '#331268'], // its stack of tools on the front page: the front of a board, the words on it, its side
  bench: 'A word game for calls', // on the first screen of the front page. Its part further down is in index.html
  line: 'A word game for people who are already on a call.',
  about: `Word Hunt is a live word game for up to ten friends on a call. Django Channels, voice from phone to phone, ${n.tests} tests, $0 a month. Built by Mohammed Irshad C.`,
  links: [['Play it', 'https://word-hunt-game.onrender.com'], ['Read the code', REPO]],

  stack: ['wh-game', 'wh-room', 'wh-home'],

  plate: [
    ['Status', 'Live, and free to play'],
    ['My part', 'Sole developer'],
    ['Players', 'Up to ten in a room, or one with Robo'],
    ['Built with', 'Python, Django Channels, PostgreSQL, WebRTC'],
    ['Tests', n.tests],
    ['Cost to run', '$0 a month'],
  ],

  parts: [
    {
      title: 'How a round goes.',
      text: [
        `One player picks a word in secret, from a messy board of ${n.words}. Everyone sees it for six seconds. Then the hunt begins, and your 100 seconds run down until you find it.`,
        'The last player with time left wins.',
      ],
      show: { phones: [['wh-home', 'Home: make a room, join one, or practice with Robo.'], ['wh-room', 'The room. The code is three letters, so you can say it on the call.'], ['wh-round', 'The hunt, filmed in the game. The time you spend looking is the time you lose.', 'clip']] },
    },
  ],

  hands: {
    script: 'word-hunt',
    title: 'Hunt one word yourself.',
    text: ['This is the heart of the game, for one player. Remember the word, then find it as fast as you can.'],
  },

  after: [
    {
      title: 'Your seat waits for you.',
      text: ['Phones lose the network all the time. The server keeps your seat, your phone tries again by itself, and then it gets the whole game back.'],
    },
    {
      title: 'Talk without my server.',
      text: ['Up to four players can talk inside the game. The sound goes straight from phone to phone. If a network blocks that, a relay passes it on, still locked. Chat is passed on and never saved.'],
    },
    {
      title: 'Kind to cheap phones.',
      text: ['While six friends hunt, the old page kept a slow phone busy for 424 of every 1,000 milliseconds. Now it takes 35. Less work means less heat, and less battery.'],
      bars: { unit: 'ms of work in every second, on a processor slowed six times', rows: [['Before', 424], ['Now', 35]], of: 1000 },
    },
    {
      title: 'Everyone is a letter.',
      text: ['Each player is the first letter of their name. The face, the lace and the ears come from the name alone, drawn by the page’s own code. Nobody has to upload a photo.'],
      letters: ['asha', 'bea', 'kai', 'leo', 'mina', 'noor', 'ravi', 'theo', 'yuki'],
    },
    {
      title: 'It knows almost nothing about you.',
      text: ['No email, no phone number, no trackers, no ads. One button deletes a player completely, and a test checks every table to prove it.'],
    },
  ],

  choices: {
    title: 'What I chose, and why.',
    rows: [
      ['The game lives in the server’s memory', 'Redis, a second server', 'One small server is enough for 100 to 200 players, and it costs nothing.'],
      ['The server owns the clock', 'Each phone counts for itself', 'Nobody can win by changing the time on a phone.'],
      ['Game sounds made in code', 'Audio files', 'Less to download, and it works at once.'],
      ['Voice from phone to phone', 'A voice server', 'It is free and private. The price: it stops at four people.'],
    ],
  },
};
