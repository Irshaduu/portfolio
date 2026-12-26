# Mohammed Irshad C, portfolio

Live at https://irshaduu.github.io/portfolio/

On the front page the products stand on a bench. One of them lifts off and comes apart, layer by layer, as you
scroll. Then each has a part and a colour of its own, and can be tried there: a round of Word Hunt, a job post for
the agent, a hold of ten seconds. Each project also has a page, with one more thing to use: settle a bill, hunt a
word, make an AI model busy.
The site that was here before, one page in eight eras of the web, is behind the **Time travel** button
([time-travel/README.md](time-travel/README.md)).

Plain HTML, CSS and JavaScript. Nothing to install, no framework. The pages are plain files, so any host
can serve them.

```bash
node tools/serve.mjs     # then open http://localhost:4173
```

---

## Change something

Everything that changes often is in `content/`. After a change:

```bash
node tools/build.mjs
```

It writes the pages and says what is missing: a picture, its words for people who can't see it, a link that
leads nowhere.

| To change | Do this |
|---|---|
| A number, like WorkshopOS's tests | `content/numbers.mjs`. Every page that shows it follows |
| A project's words | `content/work/<name>.mjs`. It is the project's page and its few words on the bench of the first screen. Its part on the front page is in `index.html`, under `id="<name>"` |
| **A new project** | One new file in `content/work/`, like the others, and its pictures in `assets/work/`. Then `node tools/pictures.mjs small` for its picture on the bench, `node tools/share.mjs <name>` for its link picture, and the build. It stands on the bench, gets a stack of its own as soon as `content/tools.mjs` names it, and a plain part on the front page, on a light ground of its colour. For a part like the others, write one in `index.html` with `id="<name>"`, and the plain one goes away |
| A tool or skill | `content/tools.mjs`: its name, and for each project that uses it one short sentence, what it did there. The stacks on the front page follow |
| **A photo for "On site"** | `node tools/photo.mjs "C:/path/photo.jpg" "What it shows"`. It shrinks the photo, removes the hidden data (the place, the phone), and adds it. The section and its place in the menu appear with the first photo |
| The front page's own words | `index.html`, outside the "built" marks |
| The postcard under "Write to me." | `index.html`, after `id="contact"`. For each kind of visitor: `data-words` is how the message begins, `data-subject` the subject of the mail, `data-first` the button that comes first |
| The resume | `resume/index.html`, then `node tools/pdf.mjs resume`. It must stay one page, and the tool checks |

A project's file, from top to bottom: its place in the line, name and colour; `boards`, the colours of its stack of tools
(left out, they are made from its colour); its words on the bench, and `card`, its
words on the front page while it has no part of its own there; one sentence; its links; the screens in its stack
(`'colour'` is a plate in the project's colour); the plate of facts; then the parts of the page. A part is a title and a
few short sentences, and may show a laptop screen with its phone version, up to three phone screens, bars drawn to
scale, or a list. The files that exist show every kind.

The writing: short sentences and simple words. The build refuses long dashes, arrows, middle dots and emoji.

## Before it goes live

```bash
node tools/build.mjs     # the pages, and the fingerprints of every style and script
node tools/facts.mjs     # do the resume, the old site, the write-ups and the agent say the same? (runs the agent's tests too)
node tools/pdf.mjs       # after a change to the resume or a write-up
```

`tools/facts.mjs` also fails when a client's name is in a public file. The names are in `.private-words`, one
on each line, a file that stays on your computer. `tools/build.mjs --check` changes nothing and fails when
something is out of date. When what the agent
knows has changed (`assistant/worker/`), its server needs `npm run deploy` in `assistant/`.

## The front page

White, ink and one amber, and each product's own colour from edge to edge.

**The first screen** is a bench with the products on it. WorkshopOS is the deck itself, closed and upright, and Robo stands
for the agent. As you scroll, the others leave, the bench rises until it fills the screen, and the deck lies down and opens.
On a phone only the first three stand there, as a group, so the first view stays calm. The others have their parts further down.

**The drawing** is `js/exploded.js`. The section is tall and its content stays on the screen, so scrolling moves through nine
steps: the first screen, all layers open, one layer at a time, and back in one piece.

- On a phone the layers are phone screens, and on a laptop they are laptop screens. Everything is placed by
  `measure()`, from the size of the screen and of the words, so nothing covers the words.
- After the open view the six layers are a deck of cards, all of one size, and the one in front is seen whole. The card
  you have read goes in under the others: round the left side on a phone, down on a laptop. After the sixth card
  the first one is on top again.
- Two cards never touch. `reach()` works out for each screen how far a card must go before it changes from the top of the
  deck to the bottom. The times under "One change of cards" belong together: after changing one, look at a whole change
  frame by frame.
- On a touch screen one swipe is one card. The browser does that itself, at the `.stop`s (`css/front.css`). The last stop is
  taller than the screen: without that, a gentle swipe after the last card would fall back to it. With a wheel or a
  touchpad the deck finishes a change by itself. The script never moves the page, only the drawing.
- One layer is a canvas with one dot for each test. The number comes from the page.
- Light on phones: only `transform` and `opacity` change while you scroll, and pictures are unpacked before
  they are needed.

**The parts after it** are plates (`.ch`), and each slides over the one before it. `js/front.js` runs them.

- A part that is no taller than the screen stays in place while the next one covers it. For the browser it is then still at
  the top of the screen, so a link must not lead to the part, but to the marker before it (`.spot`), which never moves.
  For the same reason the part on the screen is found by position, not with an `IntersectionObserver`.
- A part says its colours in `css/front.css`: `--field` for its ground and `--on` for its words. The bar at the top takes both
  while the part is under it.
- The round of Word Hunt turns the whole screen into the board (`js/round.js`). Its words, and the coach's voice, are the
  same files the project pages use (`js/try/words.js`, `js/try/coach.js`).
- "What I use" is a stack of boards for each project, one board for each tool (`js/stacks.js`). The project with the most
  tools has the highest stack. Press a tool, and every stack that has it opens there and says what the tool did. The
  sentences lie under their boards all the time, and the lower boards hide them, so opening only moves what lies above.
  Side by side the stacks stand on the edge of the next part, and below 1180 pixels they are swiped, with a small map.
- "Write to me." is a postcard (`js/card.js`). Its buttons are plain links that carry what is written to the visitor's own
  mail, WhatsApp or Gmail, so there is no server and nothing is stored. What a visitor wrote is never replaced by another
  beginning. The postmark shows the time in Kerala (`js/site.js`).
- The dial shows the old site in its eight years. When that site looks different, take its pictures again:
  `node tools/pictures.mjs eras`.
- With "reduce motion", the steps change without moving and no part stays in place. Without JavaScript, the words are a
  normal page, and each year on the dial is a link.

The page never waits for the site's font (Archivo, from Google). Until it arrives, a font the visitor already
has stands in at the same width (`Near` in `css/shared.css`, and `Near-head` in `css/front.css` for the headlines on a
phone), so the words don't move when it comes.

**The type on a phone** is one small set, so that nothing shouts: headlines 38 pixels, intro 20, text 17, small 15, and three
weights. Strong is for a headline, a button, a name and what is chosen, quiet for a link, a choice and a label. It stands at
the top of the phone rules in `css/front.css`, and the two bars, the same on every page, are in `css/shared.css`. Something
new takes one of these sizes and weights, not one of its own.

## Irshad's Agent

The chat of the time travel pages is on the front page too. Its button wears the face of **Robo**, the
practice player in Word Hunt: the same drawing (in `index.html`) and the same sums for his eyes
(`js/agent-front.js`) as in the game's `letters.js`. If he changes there, change him here.

- The chat is one file for both pages, `js/agent.js`, loaded the first time someone asks for it. Each page
  tells it what is different there: where an answer's links lead (`js/assistant/places.js`), and how
  "take me to 1997" travels. From here the wheels of the Time travel button roll, and the chat goes along.
- In its own part the agent has a box for a job post or a question. What you send there goes to the chat, and the buttons
  under it have ready answers. The answer beside the box is a real one, recorded on 19 October 2026.
- On the first screen of a laptop Robo stands on the bench, and jumps to his corner as you scroll. There the button stands at
  the end of the row that names the layers, and past the drawing it keeps only the face. On a phone he stands at the
  right end of the bar.
- In "What I use" he stands on the stack of his own tools and says "Something missing? Ask me." A press opens the chat.
  Where the stacks stand side by side, his button in the corner steps aside meanwhile. He is on the stamp of the postcard, too.
- A link may bring its question along: `href="time-travel/#agent" data-ask="Does he fit my job?"`.
- With a mouse, he looks at the pointer.
- While the AI thinks he looks up, from side to side. While it rests he sleeps.
- No sound here: this page has no sound switch.

How it talks, its server and its tests are in [assistant/README.md](assistant/README.md).

## Links that must keep working

| Link | Leads to |
|---|---|
| `?y=1997` on the front page, and `?trace` | the time travel site |
| `#workshopos`, `#word-hunt`, `#physiocoach`, `#catering`, `#irshads-agent`, `#contact` | the same project or part on the new front page |
| `#stack`, `#story`, `#work` | Skills, About, Work (`js/site.js`) |
| `#bench` on the front page | the first screen, with all projects |
| `#agent`, on the front page or on `time-travel/` | that page, with the agent's chat open |
| `work/workshopos/#map` | version 1's system map |
| `assets/Mohammed_Irshad_C_Resume.pdf` | the resume |

## Documents

`resume/` is the resume, and the only source of it. It's a page anyone can read before
downloading: a sheet of A4 paper on a desk, edge to edge on a phone,
with **Print** and **Download PDF** above it.

Each PDF is its page printed (`tools/pdf.mjs`), so the two always match:

| Page | PDF |
|---|---|
| `resume/` | `assets/Mohammed_Irshad_C_Resume.pdf` |
| `work/workshopos/v1/`, version 1's technical overview and system map | `assets/docs/WorkshopOS_Technical_Overview.pdf` |
| `work/catering/`, the catering plan for a reader | `assets/docs/Catering_Staff_System_Overview.pdf` |

The two documents the catering client received are in `assets/docs/` exactly as delivered. Don't edit them.
On the resume, the phone number is a plain tap-to-call link, and the text is in reading order, so
applicant tracking systems read it well.

## Files

```
index.html              the front page
content/                what changes often: numbers, projects, tools, photos
work/<name>/index.html  a project's page, written by tools/build.mjs (catering's and v1's are written by hand)
resume/index.html       the resume
time-travel/            the site that was here before
css/shared.css          what every page shares: type, buttons, the bars at the top and the bottom
css/front.css           the look of the front page
css/site.css            the look of the project pages
css/agent-front.css     the agent's button and chat on the front page
css/doc.css             the look of the resume and the write-ups: a sheet of A4
js/exploded.js          the first screen and the drawing on the front page
js/front.js             the parts of the front page: links, the coach, the dial
js/stacks.js            what I use: each project on a stack of its tools
js/card.js              write to me: the postcard
js/round.js             one round of Word Hunt on the front page
js/site.js              for every page: the piles of screens, the clips, the photos, the time travel button, the clock
js/agent-front.js       Robo's face, the agent's box, and what the chat has to know about the front page
js/agent.js             the agent's chat, for the front page and the time travel pages
js/assistant/           its ready answers, how it asks the AI, and where its links lead on each page
js/try/                 the part of each project's page you can use, and what the front page shares with it
assistant/              Irshad's Agent's server, with its tests and its own README
assets/work/            the projects' screens (made-up data, never a customer's); small/ is for the bench
assets/eras/            the old site in its eight years, for the dial
assets/photos/          "On site"
tools/build.mjs         builds the pages from content/
tools/facts.mjs         checks that everything tells the same story
tools/photo.mjs         adds a photo
tools/pictures.mjs      the small pictures of the bench, and the dial's
tools/share.mjs         the pictures shown when a link is shared
tools/pdf.mjs           prints the documents
tools/stamp.mjs         fingerprints styles and scripts, so a visitor never gets an old one with a new page
tools/serve.mjs         the local server. It answers this computer only
```

Everything else in `css/`, `js/` and `tools/` belongs to the time travel site and is listed in its README.
