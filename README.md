# Mohammed Irshad C, portfolio

Live at https://irshaduu.github.io/portfolio/

The front page takes a real product apart, layer by layer, as you scroll. Each project has a page of its
own, with one part you can use: settle a bill, hunt a word, make an AI model busy, hold for ten seconds.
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
| A project's words | `content/work/<name>.mjs`. It is the project's page and its card on the front page |
| **A new project** | One new file in `content/work/`, like the others, and its pictures in `assets/work/`. Then `node tools/share.mjs` for its link picture, and the build |
| A tool or skill | One line in `content/tools.mjs` |
| **A photo for "On site"** | `node tools/photo.mjs "C:/path/photo.jpg" "What it shows"`. It shrinks the photo, removes the hidden data (the place, the phone), and adds it. The section and its place in the menu appear with the first photo |
| The front page's own words | `index.html`, outside the "built" marks |
| The resume | `resume/index.html`, then `node tools/pdf.mjs resume`. It must stay one page, and the tool checks |

A project's file, from top to bottom: its place in the line, name, colour and one sentence; its links; the
screens in its stack (`'colour'` is a plate in the project's colour); the plate of facts; then the parts of
the page. A part is a title and a few short sentences, and may show a laptop screen with its phone version,
up to three phone screens, bars drawn to scale, or a list. The files that exist show every kind.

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

`js/exploded.js` is the drawing. The section is tall and its content stays on the screen, so scrolling
moves through nine steps: the first words, all layers open, one layer at a time, and back in one piece.

- On a phone the layers are phone screens, and on a laptop they are laptop screens. Everything is placed by
  `measure()`, from the size of the screen and of the words, so nothing covers the words.
- After the open view the six layers are a deck of cards, all of one size, and the one in front is seen whole. The card
  you have read goes in under the others: round the left side on a phone, down on a laptop. After the sixth card
  the first one is on top again.
- Two cards never touch. `reach()` works out for each screen how far a card must go before it changes from the top of the
  deck to the bottom. The times under "One change of cards" belong together: after changing one, look at a whole change
  frame by frame.
- On a touch screen one swipe is one card. The browser does that itself, at the `.stop`s (`css/site.css`). With a wheel or a
  touchpad the deck finishes a change by itself. The script never moves the page, only the drawing.
- One layer is a canvas with one dot for each test. The number comes from the page.
- Light on phones: only `transform` and `opacity` change while you scroll, and pictures are unpacked before
  they are needed.
- With "reduce motion", the steps change without moving. Without JavaScript, the words are a normal page.

The page never waits for the site's font (Archivo, from Google). Until it arrives, a font the visitor already
has stands in at the same width (`Near` in `css/site.css`), so the words don't move when it comes.

## Irshad's Agent

The chat of the time travel pages is on the front page too. Its button wears the face of **Robo**, the
practice player in Word Hunt: the same drawing (in `index.html`) and the same sums for his eyes
(`js/agent-front.js`) as in the game's `letters.js`. If he changes there, change him here.

- The chat is one file for both pages, `js/agent.js`, loaded the first time someone asks for it. Each page
  tells it what is different there: where an answer's links lead (`js/assistant/places.js`), and how
  "take me to 1997" travels. From here the wheels of the Time travel button roll, and the chat goes along.
- On a laptop the button stands at the end of the row that names the layers, and past the drawing it
  keeps only the face. On a phone Robo stands at the right end of the bar. He never covers the page's words.
- While the AI thinks he looks up, from side to side. While it rests he sleeps.
- No sound here: this page has no sound switch.

How it talks, its server and its tests are in [assistant/README.md](assistant/README.md).

## Links that must keep working

| Link | Leads to |
|---|---|
| `?y=1997` on the front page, and `?trace` | the time travel site |
| `#workshopos`, `#word-hunt`, `#physiocoach`, `#catering`, `#irshads-agent`, `#contact` | the same project or part on the new front page |
| `#stack`, `#story`, `#work` | Skills, About, Work (`js/site.js`) |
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
css/site.css            the look of the front page and the project pages
css/agent-front.css     the agent's button and chat on the front page
css/doc.css             the look of the resume and the write-ups: a sheet of A4
js/exploded.js          the drawing on the front page
js/site.js              the stacks, the photos, the skills table, the time travel button
js/agent-front.js       Robo's face on the agent's button, and what the chat has to know about the front page
js/agent.js             the agent's chat, for the front page and the time travel pages
js/assistant/           its ready answers, how it asks the AI, and where its links lead on each page
js/try/                 the part of each project's page you can use
assistant/              Irshad's Agent's server, with its tests and its own README
assets/work/            the projects' screens (made-up data, never a customer's)
assets/photos/          "On site"
tools/build.mjs         builds the pages from content/
tools/facts.mjs         checks that everything tells the same story
tools/photo.mjs         adds a photo
tools/share.mjs         the pictures shown when a link is shared
tools/pdf.mjs           prints the documents
tools/stamp.mjs         fingerprints styles and scripts, so a visitor never gets an old one with a new page
tools/serve.mjs         the local server. It answers this computer only
```

Everything else in `css/`, `js/` and `tools/` belongs to the time travel site and is listed in its README.
