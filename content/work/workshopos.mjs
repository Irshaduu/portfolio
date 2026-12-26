// WorkshopOS. The words of its page and of its place on the front page.
// Text may hold [a link](address) and **strong words**. After a change: node tools/build.mjs
import { N } from '../numbers.mjs';

const REPO = 'https://github.com/Irshaduu/workshopos';
const n = N.workshopos, one = N.version1;

export default {
  order: 1,
  name: 'WorkshopOS',
  colour: '#d79b1e',
  boards: ['#f5b52e', '#131419', '#a8730a'], // its stack of tools on the front page: the front of a board, the words on it, its side
  bench: 'One system for a premium car workshop', // on the first screen of the front page
  line: 'One system for a premium car workshop, on the phones, tablets and laptops it already has.',
  about: `WorkshopOS, software to run a premium car workshop: live board, job cards, bills, suppliers and stock. Django and PostgreSQL, ${n.tests} tests. Built by Mohammed Irshad C.`,
  links: [['Read the code', REPO], ['See the plan', `${REPO}/blob/main/docs/PLAN.md`]],

  // The stack of screens beside the name, the lowest first
  stack: ['colour', 'wos-stock', 'wos-job', 'wos-board'],

  plate: [
    ['Status', 'In development, not live yet'],
    ['My part', 'Sole developer, with AI coding agents'],
    ['Since', 'October 2026. Version 1: January to October'],
    ['Built with', 'Python 3.14, Django 6.1, PostgreSQL 18, htmx 4'],
    ['Tests', `${n.tests}, and ${n.browser} more in real browsers`],
    ['Code', 'Open to read'],
  ],

  parts: [
    {
      title: 'It started on paper.',
      text: [
        'The workshop ran on paper job cards, WhatsApp groups and spreadsheets. The owners had tried ready-made workshop software, and none of it fit.',
        'So I learned how their floor really works, wrote it down as rules, and I build the software around those rules.',
      ],
    },
    {
      title: 'Every car, at one look.',
      text: ['The live board shows each car in its own colour. Who has it, how many days it has been here, how much is done, and what it waits for.'],
      show: { laptop: 'wos-board', phone: 'wos-board-phone', alt: 'The live board: eight cars as cards, each with its plate, days, mechanic and a ring that shows how many jobs are done. Three cars are on hold.' },
    },
    {
      title: 'Type the plate. The rest is known.',
      text: ['One job card for each visit. A car the workshop knows fills in by itself, also from an old plate, because cars change plates.'],
      show: { laptop: 'wos-job', phone: 'wos-job-phone', alt: 'A job card for a BMW 520d: plate, brand, model, VIN, colour, mileage, mechanic, the customer, and the first concern.' },
    },
    {
      title: 'What a shelf really costs.',
      text: ['What is on the shelf, what runs low, and what each thing cost to buy. When the buying price goes up, the system asks the owner to look at the selling price again.'],
      show: { laptop: 'wos-stock', phone: 'wos-product', alt: 'The stock list, with how many are left of each product, what runs low, and what one costs.' },
    },
    {
      title: 'One tablet, many mechanics.',
      text: ['Mechanics have no passwords. An owner makes a one-time code, and the floor tablet is signed in. Any device can be removed later, from the owner’s phone.'],
      show: { phones: [['wos-logins', 'Logins and devices, for the owner. Each device shows who let it in, and can be removed.'], ['wos-settle', 'Before a bill is settled, the discount is shown, with its name.'], ['wos-bills-phone', 'Paid bills of the month: total, discount and net.']] },
    },
  ],

  hands: {
    script: 'workshopos',
    title: 'The bill and the bargain.',
    text: [
      'A customer often pays less than the bill. The office types what was paid, and the rest becomes a discount with its own name. Nothing is hidden, and nothing is guessed.',
      'Try it. Change the amounts, then settle the bill.',
    ],
  },

  checks: {
    title: 'Nothing goes in on trust.',
    text: `Every change is a pull request, ${n.pulls} so far. It goes in only when all checks pass and I have read it. Each rule below has a test that guards it.`,
    list: [
      ['No page is open by mistake', 'A page that does not say who may open it is refused to everyone. The test finds every page by itself.', 'tests/test_permissions.py'],
      ['One workshop never sees another', 'A test reads every database query in the code, and PostgreSQL refuses a wrong link too.', 'tests/test_queries.py'],
      ['Money is exact', 'Amounts are decimals, never floats. The test checks every money column in the database.', 'tests/test_money.py'],
      ['A double tap saves once', 'Browser tests hold the first tap, as a slow network would, and tap again.', 'tests/e2e/'],
      ['A long list stays fast', 'Each page opens with a few rows and with many, and both must ask the database the same number of times.', 'tests/test_query_counts.py'],
      ['Everyone can use it', 'Contrast, 44 pixel taps and no sideways scroll, on a phone, a tablet and a laptop, for every role.', 'tests/e2e/test_accessibility.py'],
    ],
    where: `${REPO}/tree/main/`,
  },

  floors: {
    title: 'Ten small apps, on floors.',
    text: ['An app may use only the floors below its own. If one reaches up, the build fails. So the parts stay apart, and each one can change without breaking the others.', `[How the code is organised](${REPO}/blob/main/docs/ARCHITECTURE.md)`],
    alt: 'Business: billing, jobs, suppliers, inventory, vehicles, staff. Services: audit. Base: accounts, workshops, core.',
  },

  versus: {
    title: 'Why I started again.',
    text: [
      `Version 1 took nine months: ${one.models} data models, ${one.screens} screens and ${one.tests} tests. The owners tested it on staging. But it was made for one workshop only, some rules lived in many screens, and all its tests took about 50 minutes to run.`,
      'So I froze it before it went live, kept its rules, and started version 2 from a clean base. These are some of the lessons it taught me.',
    ],
    head: ['What happened', 'The rule now'],
    rows: [
      ['I began with no plan and no design', 'Plan, module list and design come before code'],
      ['Tests ran by hand, sometimes only a part of them', 'Every check runs by itself, on every change'],
      ['One rule was copied into many screens', 'One rule lives in one place'],
      ['The code knew only one workshop', 'Ready for many workshops from the first day'],
      ['Changes went in with no review', 'Every change is explained and reviewed first'],
    ],
    links: [['See version 1', 'v1/'], ['All the lessons', `${REPO}/blob/main/docs/PLAN.md#lessons-from-v1`]],
  },

  last: {
    title: 'What comes next.',
    text: ['Parts on the job card, and the cashbook. Then the first workshop goes live on it.', `Every choice that is hard to undo is written down first, with the other options: [${n.decisions} decisions so far](${REPO}/tree/main/docs/adr).`],
  },
};
