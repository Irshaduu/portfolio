// The chain: ask the first AI service; if it's busy, out of quota or broken, ask the next. If it's
// only slow, ask a quick one as well, and whoever speaks first answers.
//
// A service that fails is rested for a while (a "cool-down"), so the next visitors go straight to
// the one that works instead of waiting on the broken one first. The cool-downs, and how often a
// Flash was slow in a row, live in the Relay's memory (index.js), one for all visitors. A fresh Relay
// starts with none, which only costs one extra try.

import { textDeltas } from './sse.js';

// The services, in the order they are asked. All speak the OpenAI chat format.
// A service with no key or model is skipped, so the chain works with whatever is set up.
//
// Gemini first: it understands people, Kerala's Manglish and slang included, and talks most
// naturally. Its full Flash model leads, thinking as little as it can, which measured one to five
// seconds to the first word. When it is busy or out of its free share for the day, the newest Flash
// answers as a reserve: just as good, but about five seconds to the first word and sometimes
// overloaded, which is why it isn't first. Each model has its own free share, so the reserve
// doubles the full-power answers. Only when both are out, or one is slow, does Gemini Flash-Lite
// answer (smaller, two or three seconds, a bigger daily share), and only then the two backups. Judged
// side by side on the same 29 exam messages (19 Oct 2026): Groq is stiffer and misreads slang, but
// invented nothing; GLM follows the job-fit format better and has five times the daily room, but
// invented two facts and was too slow twice. Trust decides: Groq first, GLM when Groq is out of its small share.
// On Gemini's free tier Google may read and learn from the messages, which is why the chat
// asks visitors not to share personal or sensitive data. The trace (?trace on the page) and
// Cloudflare's logs say which one answered.
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';
const SECOND = 1000;
const MINUTE = 60 * SECOND;

// quick: fast enough to step in when another one is slow. starts: how long a Flash usually needs to its
// first word, all it gets when it was slow the last time.
export function routes(env) {
  return [
    // Gemini 3 always thinks a little before it answers: as little as each model allows.
    { name: 'Gemini', url: GEMINI, key: env.GEMINI_API_KEY, model: env.GEMINI_MODEL, extra: { reasoning_effort: env.GEMINI_THINKING || 'low' }, starts: 2 * SECOND },
    { name: 'Gemini Reserve', url: GEMINI, key: env.GEMINI_API_KEY, model: env.GEMINI_RESERVE_MODEL, extra: { reasoning_effort: 'low' }, starts: 5 * SECOND },
    { name: 'Gemini Lite', url: GEMINI, key: env.GEMINI_API_KEY, model: env.GEMINI_LITE_MODEL, extra: { reasoning_effort: 'low' }, quick: true },
    {
      name: 'Groq',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      key: env.GROQ_API_KEY,
      model: env.GROQ_MODEL,
      // gpt-oss thinks before it answers. Keep the thinking short (it counts against the free
      // per-minute token limit) and out of the reply.
      extra: { reasoning_effort: 'low', include_reasoning: false },
      quick: true,
    },
    // GLM on Workers AI: inside Cloudflare, so no key and no relay (Google's location rules don't
    // apply), 10,000 free neurons a day, then it rests until the day turns at 00:00 UTC. It thinks
    // before it answers unless its chat template is told not to.
    { name: 'GLM', key: env.AI ? 'binding' : undefined, model: env.GLM_MODEL, extra: { chat_template_kwargs: { enable_thinking: false } }, call: env.AI && workersAI(env.AI), quick: true },
  ];
}

// Workers AI answers through the Worker's own AI binding, not a web address. It streams the same
// server-sent events, so its stream is wrapped as a response like any other service's, and it stops
// when the chain gives up on it (too slow). Out of its day's neurons it says so in an error, which
// becomes a 429 that rests it until midnight UTC.
const workersAI = (ai) => async ({ model, ...input }, signal) => {
  let stream;
  try {
    stream = await ai.run(model, input);
  } catch (error) {
    const message = String(error?.message ?? error);
    const spent = /neuron|allocation|daily/i.test(message);
    const untilMidnight = Math.ceil((Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate() + 1) - Date.now()) / 1000);
    return new Response(JSON.stringify({ error: { message } }), { status: spent ? 429 : 502, headers: spent ? { 'retry-after': String(untilMidnight) } : {} });
  }
  const reader = stream.getReader();
  const body = new ReadableStream({
    start(controller) {
      signal?.addEventListener('abort', () => {
        reader.cancel().catch(() => {});
        try { controller.error(new DOMException('The service was too slow.', 'AbortError')); } catch {}
      }, { once: true });
    },
    async pull(controller) {
      try {
        const { value, done } = await reader.read();
        if (done) controller.close();
        else controller.enqueue(value);
      } catch (error) {
        try { controller.error(error); } catch {}
      }
    },
    cancel: () => reader.cancel().catch(() => {}),
  });
  return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
};

// How long to rest a service after a failure. `said` is the service's own reason.
export function coolDown(status, retryAfter, said = '') {
  // Turned away for where this one request came from, or for something in it, not for good: the next
  // may be fine. (A wrong key or model names the key or the model.)
  if (status === 400 && said && !/api key|model/i.test(said)) return 0;
  if (status === 429) {
    // Rate limited. Respect the service's own "try again after", within reason.
    const seconds = Number(retryAfter);
    return Number.isFinite(seconds) && seconds > 0 ? Math.min(Math.max(seconds, 5), 3600) * SECOND : MINUTE;
  }
  if (status === 400 || status === 401 || status === 403 || status === 404) return 10 * MINUTE; // wrong key or model: a person must fix it
  if (status >= 500) return 30 * SECOND; // the service is having a bad moment
  return MINUTE;
}

// Asks each service in turn until one starts answering. Returns the service and its answer as a
// stream of text pieces, the first piece already in hand, or { route: null } if none would answer.
// `tried` says what happened at each service, for the logs and the visitor's trace. A service that
// refuses also says why, in its own words, to `log` (the Worker's logs only, never the page).
//
// A service that stays silent for `patienceMs` is not given up on yet: a quick one is asked as well,
// and whoever speaks first answers. The other slow model isn't asked meanwhile, only when every quick
// one has failed. Five seconds, because full Flash has needed up to 5.2 on a normal day
// (tools/agent-video.json) and the reserve up to 6.6, and a quick one still needs about two itself: the
// strongest model answers as before, and in a slow hour at Google a visitor waits about 6 seconds, not
// 17 (24 Dec 2026).
//
// `slow` remembers how many times in a row each Flash was slow, from one visitor to the next.
export async function firstAnswer(list, request, { fetch, cooling, slow = new Map(), now = Date.now, waitMs = 8 * SECOND, patienceMs = 5 * SECOND, log = () => {} }) {
  const tried = [];
  const asked = [];
  // Never shorter than a rest it already has: out for the day stays out for the day.
  const rest = (route, ms) => cooling.set(route.name, Math.max(cooling.get(route.name) ?? 0, now() + ms));

  // Asks one service. `answer` becomes its answer, or null if it has none; `silent` comes first when
  // it takes longer than it should.
  const ask = (route) => {
    const abort = new AbortController();
    const attempt = { route, abort, entry: { name: route.name, why: 'not needed' }, at: now(), late: false, cut: false };
    // Give up on a service that hasn't started its answer in time. Once the first words arrive,
    // the rest may take as long as it needs.
    const limit = setTimeout(() => abort.abort(), waitMs);
    let hurry;
    attempt.silent = new Promise((resolve) => {
      hurry = setTimeout(() => {
        attempt.late = true;
        attempt.entry.why = 'too slow';
        resolve(null);
      }, slow.has(route.name) ? Math.min(patienceMs, route.starts) : patienceMs);
    });
    attempt.answer = (async () => {
      try {
        const body = { ...request, ...route.extra, model: route.model, stream: true };
        const res = route.call
          ? await Promise.race([route.call(body, abort.signal), new Promise((_, stop) => abort.signal.addEventListener('abort', () => stop(abort.signal.reason), { once: true }))])
          : await fetch(route.url, {
            method: 'POST',
            headers: { authorization: `Bearer ${route.key}`, 'content-type': 'application/json' },
            body: JSON.stringify(body),
            signal: abort.signal,
          });
        if (!res.ok || !res.body) {
          const refusal = await res.text().catch(() => '');
          const said = refusal.match(/"message"\s*:\s*"([^"]{1,300})/)?.[1] ?? refusal.slice(0, 300);
          rest(route, coolDown(res.status, res.headers.get('retry-after'), said));
          attempt.entry.why = `HTTP ${res.status}`;
          attempt.busy = res.status >= 500;
          log({ service: route.name, status: res.status, said });
          return null;
        }
        // A 200 can still be empty (a blocked answer, or one spent entirely on thinking).
        // Only a service that says something counts as answering.
        const pieces = textDeltas(res.body);
        const first = await pieces.next();
        if (first.done) {
          rest(route, MINUTE);
          attempt.entry.why = 'empty answer';
          return null;
        }
        attempt.entry.why = 'answered';
        return { attempt, first: first.value, pieces };
      } catch {
        if (attempt.cut) return null; // another one answered: finish() has said what this one was
        if (abort.signal.aborted) attempt.late = true; // given up on: how long it rests is decided at the end
        else rest(route, 30 * SECOND);
        attempt.entry.why = abort.signal.aborted ? 'too slow' : 'failed';
        return null;
      } finally {
        clearTimeout(limit);
        clearTimeout(hurry);
      }
    })();
    asked.push(attempt);
    tried.push(attempt.entry);
    return attempt;
  };

  // One has spoken. The others stop, and the slow ones rest, or the next visitor would wait for them too.
  // Slow is, all three seen on 24 Dec 2026: silent past its patience while another one answered; first
  // after all, but later than any first word on a normal day (6.6 seconds, the reserve); or too busy to
  // answer ("high demand", a 503, which took the reserve up to 3.3 seconds to say).
  //
  // Slow once may be chance: 30 seconds of rest, and the next time a quick one is asked as soon as this
  // one is over its usual time. A Flash that is slow again rests for 3 minutes, because a visitor who reads
  // for a minute between questions would otherwise wait for it at every one. An answer in good time ends
  // that. When Google is overloaded both Flash models can be slow, so once one of them was slow twice, once
  // is enough for the other. The Flash that wasn't asked rests as well, but only for 30 seconds if it was
  // fine the last time: then it has its turn, at full power. A quick one never rests for long: when
  // Flash-Lite is slow too, that would hand more of the answers to the backups, and they are weaker.
  const finish = ({ attempt, first, pieces }) => {
    const crawled = !attempt.route.quick && now() - attempt.at > Math.max(7 * SECOND, patienceMs); // a job post may take its 8
    if (!crawled) slow.delete(attempt.route.name);
    for (const other of asked) {
      if (other === attempt) continue;
      if (other.entry.why === 'answered') other.entry.why = 'not needed'; // both spoke at once
      other.cut = true;
      other.abort.abort();
    }
    const late = asked.filter((other) => (other === attempt ? crawled : other.late || other.busy));
    for (const { route, at } of late) {
      const last = slow.get(route.name) ?? { times: 0, seen: 0 };
      // Asked before it was last seen slow: that's the same slow moment, met by two visitors at once.
      if (!route.quick && at > last.seen) slow.set(route.name, { times: last.times + 1, seen: now() });
    }
    const twice = [...slow.values()].some(({ times }) => times > 1);
    const resting = late.length ? [...late.map(({ route }) => route), ...queue.filter((route) => !route.quick)] : [];
    for (const route of resting) rest(route, twice && slow.has(route.name) ? 3 * MINUTE : 30 * SECOND);
    return { route: attempt.route, first, rest: pieces, tried, abort: attempt.abort };
  };

  const never = new Promise(() => {});
  const queue = [...list];
  while (queue.length) {
    const route = queue.shift();
    if (!route.key || !route.model) {
      tried.push({ name: route.name, why: 'not set up' });
      continue;
    }
    if ((cooling.get(route.name) ?? 0) > now()) {
      tried.push({ name: route.name, why: 'resting' });
      continue;
    }
    const attempt = ask(route);
    const spoken = await Promise.race([...asked.map((a) => a.answer.then((answer) => answer ?? never)), attempt.answer, attempt.silent]);
    if (spoken) return finish(spoken);
    if (attempt.late) queue.sort((x, y) => Number(!!y.quick) - Number(!!x.quick)); // the quick ones first
  }
  // Nobody left to ask. One of the slow ones may still speak.
  const spoken = await Promise.any(asked.map((a) => a.answer.then((answer) => answer ?? Promise.reject(new Error('no answer'))))).catch(() => null);
  if (spoken) return finish(spoken);
  // Nobody at all. The slow ones rest only briefly: there is nobody to answer in their place.
  for (const { route, late } of asked) if (late) rest(route, 30 * SECOND);
  return { route: null, tried };
}
