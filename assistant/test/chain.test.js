import assert from 'node:assert/strict';
import { test } from 'node:test';

import { coolDown, firstAnswer, routes } from '../worker/chain.js';
import { ENV, GEMINI, GEMINI_LITE, GEMINI_RESERVE, GROQ, answer, collect, failure, fakeFetch, streamed } from './helpers.js';

const REQUEST = { messages: [{ role: 'user', content: 'Hi' }] };
const clock = (start = 1_000_000) => {
  let t = start;
  const now = () => t;
  now.add = (ms) => (t += ms);
  return now;
};

test('the order: Gemini, then Gemini Reserve, then Gemini Lite, then Groq, then GLM', () => {
  assert.deepEqual(routes(ENV).map((r) => r.name), ['Gemini', 'Gemini Reserve', 'Gemini Lite', 'Groq', 'GLM']);
});

test('Gemini answers first when it can', async () => {
  const { fetch, calls } = fakeFetch({ [GEMINI]: answer('Hel', 'lo') });
  const result = await firstAnswer(routes(ENV), REQUEST, { fetch, cooling: new Map() });
  assert.equal(result.route.name, 'Gemini');
  assert.equal(result.first, 'Hel');
  assert.deepEqual(await collect(result.rest), ['lo']);
  assert.deepEqual(result.tried, [{ name: 'Gemini', why: 'answered' }]);
  assert.equal(calls.length, 1);
});

test('each service gets its key, its model, its own settings, streaming on, and the question', async () => {
  const { fetch, calls } = fakeFetch({ [GEMINI]: failure(500), [GEMINI_RESERVE]: failure(500), [GEMINI_LITE]: failure(500), [GROQ]: answer('ok') });
  await firstAnswer(routes(ENV), REQUEST, { fetch, cooling: new Map() });
  const [gemini, reserve, lite, groq] = calls;
  assert.equal(gemini.init.headers.authorization, 'Bearer test-gemini');
  assert.deepEqual(gemini.body, { ...REQUEST, model: 'gemini-test', stream: true, reasoning_effort: 'low' });
  assert.equal(reserve.init.headers.authorization, 'Bearer test-gemini');
  assert.deepEqual(reserve.body, { ...REQUEST, model: 'gemini-reserve-test', stream: true, reasoning_effort: 'low' });
  assert.equal(lite.init.headers.authorization, 'Bearer test-gemini');
  assert.deepEqual(lite.body, { ...REQUEST, model: 'gemini-lite-test', stream: true, reasoning_effort: 'low' });
  assert.equal(groq.init.headers.authorization, 'Bearer test-groq');
  assert.deepEqual(groq.body, { ...REQUEST, model: 'groq-test', stream: true, reasoning_effort: 'low', include_reasoning: false });
});

test('how much the first Gemini thinks is a setting', () => {
  assert.equal(routes({ ...ENV, GEMINI_THINKING: 'minimal' })[0].extra.reasoning_effort, 'minimal');
  assert.equal(routes(ENV)[0].extra.reasoning_effort, 'low');
});

test('Gemini at its limit: the reserve Flash answers, and Gemini rests as long as it asked', async () => {
  const now = clock();
  const cooling = new Map();
  const { fetch } = fakeFetch({ [GEMINI]: failure(429, { 'retry-after': '30' }), [GEMINI_RESERVE]: answer('From the reserve') });
  const result = await firstAnswer(routes(ENV), REQUEST, { fetch, cooling, now });
  assert.equal(result.route.name, 'Gemini Reserve');
  assert.deepEqual(result.tried, [{ name: 'Gemini', why: 'HTTP 429' }, { name: 'Gemini Reserve', why: 'answered' }]);
  assert.equal(cooling.get('Gemini'), now() + 30_000);
});

test('both Flash models out for the day: Gemini Lite answers', async () => {
  const { fetch } = fakeFetch({ [GEMINI]: failure(429), [GEMINI_RESERVE]: failure(429), [GEMINI_LITE]: answer('From Lite') });
  const result = await firstAnswer(routes(ENV), REQUEST, { fetch, cooling: new Map() });
  assert.equal(result.route.name, 'Gemini Lite');
  assert.deepEqual(result.tried.map((t) => t.why), ['HTTP 429', 'HTTP 429', 'answered']);
});

test('every Gemini model out for the day: Groq answers', async () => {
  const { fetch } = fakeFetch({ [GEMINI]: failure(429), [GEMINI_RESERVE]: failure(429), [GEMINI_LITE]: failure(429), [GROQ]: answer('From Groq') });
  const result = await firstAnswer(routes(ENV), REQUEST, { fetch, cooling: new Map() });
  assert.equal(result.route.name, 'Groq');
  assert.deepEqual(result.tried.map((t) => t.why), ['HTTP 429', 'HTTP 429', 'HTTP 429', 'answered']);
});

test('a resting service is skipped without asking it, then tried again once rested', async () => {
  const now = clock();
  const cooling = new Map([['Gemini', now() + 60_000]]);
  const { fetch, calls } = fakeFetch({ [GEMINI]: () => answer('Gemini again'), [GEMINI_RESERVE]: () => answer('Reserve') });

  const resting = await firstAnswer(routes(ENV), REQUEST, { fetch, cooling, now });
  assert.equal(resting.route.name, 'Gemini Reserve');
  assert.deepEqual(resting.tried[0], { name: 'Gemini', why: 'resting' });
  assert.deepEqual(calls.map((c) => c.model), [GEMINI_RESERVE]);

  now.add(60_001);
  const rested = await firstAnswer(routes(ENV), REQUEST, { fetch, cooling, now });
  assert.equal(rested.route.name, 'Gemini');
});

test('a service without a key or model is skipped, so the chain works with whatever is set up', async () => {
  const { fetch, calls } = fakeFetch({ [GROQ]: answer('Groq only') });
  const result = await firstAnswer(routes({ ...ENV, GEMINI_API_KEY: '' }), REQUEST, { fetch, cooling: new Map() });
  assert.equal(result.route.name, 'Groq');
  assert.deepEqual(result.tried.slice(0, 3), [
    { name: 'Gemini', why: 'not set up' }, { name: 'Gemini Reserve', why: 'not set up' }, { name: 'Gemini Lite', why: 'not set up' },
  ]);
  assert.equal(calls.length, 1);
});

test('a 200 with nothing in it counts as a failure, and the next service answers', async () => {
  const { fetch } = fakeFetch({ [GEMINI]: streamed(['data: [DONE]\n\n']), [GEMINI_RESERVE]: answer('Something') });
  const result = await firstAnswer(routes(ENV), REQUEST, { fetch, cooling: new Map() });
  assert.equal(result.route.name, 'Gemini Reserve');
  assert.deepEqual(result.tried[0], { name: 'Gemini', why: 'empty answer' });
});

// Services that take their time: one never speaks, the other after a while. Both stop when told to.
const stopped = (init, reject) => init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
const silent = (init) => new Promise((_, reject) => stopped(init, reject));
const after = (ms, reply) => (init) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => resolve(reply()), ms);
  init.signal.addEventListener('abort', () => clearTimeout(timer));
  stopped(init, reject);
});

test('one slow model: a quick one is asked at once, not the other slow one, for this visitor and the next', async () => {
  const now = clock();
  const cooling = new Map();
  const { fetch, calls } = fakeFetch({ [GEMINI]: silent, [GEMINI_RESERVE]: silent, [GEMINI_LITE]: () => answer('Quick') });
  const result = await firstAnswer(routes(ENV), REQUEST, { fetch, cooling, now, patienceMs: 15 });
  assert.equal(result.route.name, 'Gemini Lite');
  assert.equal(result.first, 'Quick');
  assert.deepEqual(result.tried, [{ name: 'Gemini', why: 'too slow' }, { name: 'Gemini Lite', why: 'answered' }]);
  assert.ok(calls[0].init.signal.aborted, 'the slow one is stopped');
  assert.equal(cooling.get('Gemini'), now() + 30_000);
  assert.equal(cooling.get('Gemini Reserve'), now() + 30_000);

  await firstAnswer(routes(ENV), REQUEST, { fetch, cooling, now, patienceMs: 15 });
  assert.deepEqual(calls.map((c) => c.model), [GEMINI, GEMINI_LITE, GEMINI_LITE]);

  // A Flash that was slow the last time gets only its usual time, not the whole patience.
  const slow = new Map([['Gemini', { times: 1, seen: 0 }]]), started = performance.now();
  const hurried = routes(ENV).map((r) => (r.starts ? { ...r, starts: 15 } : r));
  const next = await firstAnswer(hurried, REQUEST, { fetch, cooling: new Map(), slow, patienceMs: 4000 });
  assert.equal(next.route.name, 'Gemini Lite');
  assert.ok(performance.now() - started < 2000, 'asked long before the four seconds were over');
  assert.deepEqual(routes(ENV).map((r) => r.starts), [2000, 5000, undefined, undefined, undefined]);
});

test('a slow model that still speaks first gives the answer, and the quick one isn\'t blamed for losing', async () => {
  const cooling = new Map();
  const { fetch, calls } = fakeFetch({ [GEMINI]: after(170, () => answer('Worth the wait')), [GEMINI_LITE]: after(5000, () => answer('Too late')) });
  const result = await firstAnswer(routes(ENV), REQUEST, { fetch, cooling, patienceMs: 120 });
  assert.equal(result.route.name, 'Gemini');
  assert.equal(result.first, 'Worth the wait');
  assert.deepEqual(result.tried, [{ name: 'Gemini', why: 'answered' }, { name: 'Gemini Lite', why: 'not needed' }]);
  assert.ok(calls[1].init.signal.aborted, 'the quick one is stopped');
  assert.equal(cooling.size, 0, 'nobody rests');
});

test('when every quick one is out, the other slow one is asked after all', async () => {
  const { fetch } = fakeFetch({ [GEMINI]: silent, [GEMINI_RESERVE]: answer('Late, but here'), [GEMINI_LITE]: failure(503), [GROQ]: failure(429) });
  const result = await firstAnswer(routes(ENV), REQUEST, { fetch, cooling: new Map(), patienceMs: 15 });
  assert.equal(result.route.name, 'Gemini Reserve');
  assert.deepEqual(result.tried.map((t) => `${t.name}: ${t.why}`), ['Gemini: too slow', 'Gemini Lite: HTTP 503', 'Groq: HTTP 429', 'GLM: not set up', 'Gemini Reserve: answered']);
});

test('a slow hour never shortens a longer rest', async () => {
  const now = clock();
  const cooling = new Map([['Gemini Reserve', now() + 3_600_000]]); // out for the day
  const { fetch } = fakeFetch({ [GEMINI]: silent, [GEMINI_LITE]: answer('Quick') });
  await firstAnswer(routes(ENV), REQUEST, { fetch, cooling, now, patienceMs: 15 });
  assert.equal(cooling.get('Gemini Reserve'), now() + 3_600_000);
});

// Several questions in a row, from one visitor to the next: the same rests, the same count of slow
// answers, and a clock that is moved by hand.
const visitors = (byService, options) => {
  const now = clock(), cooling = new Map(), slow = new Map();
  const { fetch, calls } = fakeFetch(byService);
  return {
    now, calls,
    ask: () => firstAnswer(routes(ENV), REQUEST, { fetch, cooling, slow, now, patienceMs: 15, ...options }),
    rest: (name) => Math.max(0, (cooling.get(name) ?? 0) - now()) / 1000, // seconds left
  };
};

test('slow twice in a row: three minutes of rest, the other Flash gets its turn, and an answer ends the count', async () => {
  let gemini = silent;
  const { now, ask, rest } = visitors({ [GEMINI]: (init) => gemini(init), [GEMINI_RESERVE]: () => answer('My turn'), [GEMINI_LITE]: () => answer('Quick') });
  assert.equal((await ask()).route.name, 'Gemini Lite');
  assert.equal(rest('Gemini'), 30, 'once may be chance');
  now.add(31_000);
  assert.equal((await ask()).route.name, 'Gemini Lite');
  assert.equal(rest('Gemini'), 180, 'slow again');
  assert.equal(rest('Gemini Reserve'), 30, 'it was not asked, and was never slow');
  now.add(31_000);
  assert.equal((await ask()).route.name, 'Gemini Reserve');

  now.add(180_000);
  gemini = () => answer('Back');
  assert.equal((await ask()).route.name, 'Gemini');
  gemini = silent;
  await ask();
  assert.equal(rest('Gemini'), 30, 'its answer ended the count');
});

test('all of Google slow: both Flash models rest for three minutes, then one is tried for the two; Lite never rests for long', async () => {
  let lite = silent;
  const { now, calls, ask, rest } = visitors({ [GEMINI]: silent, [GEMINI_RESERVE]: silent, [GEMINI_LITE]: (init) => lite(init), [GROQ]: () => answer('Backup') });
  for (let i = 0; i < 2; i++) {
    assert.equal((await ask()).route.name, 'Groq');
    assert.equal(rest('Gemini Lite'), 30);
    now.add(31_000);
  }
  lite = () => answer('Quick');
  await ask(); // the Reserve's turn: with Gemini slow twice, once is enough for it
  assert.equal(rest('Gemini Reserve'), 180);
  now.add(31_000);
  assert.deepEqual((await ask()).tried.map((t) => t.why), ['resting', 'resting', 'answered']);
  now.add(180_000);
  await ask();
  assert.deepEqual([rest('Gemini'), rest('Gemini Reserve')], [180, 180]);
  const both = [GEMINI, GEMINI_LITE, GROQ];
  assert.deepEqual(calls.map((c) => c.model), [...both, ...both, GEMINI_RESERVE, GEMINI_LITE, GEMINI_LITE, GEMINI, GEMINI_LITE]);
});

test('two visitors who meet the same slow moment count once', async () => {
  const { ask, rest } = visitors({ [GEMINI]: silent, [GEMINI_LITE]: () => answer('Quick') });
  await Promise.all([ask(), ask()]);
  assert.equal(rest('Gemini'), 30);
});

test('slow is also: silent and then a refusal, first after all but far too late, or too busy to answer', async () => {
  let refuse;
  const { now, ask, rest } = visitors({
    [GEMINI]: () => new Promise((resolve) => { refuse = () => resolve(failure(503)); }),
    [GEMINI_LITE]: async () => { refuse(); await new Promise((r) => setTimeout(r, 5)); return answer('Quick'); },
  }, { patienceMs: 40 });
  assert.equal((await ask()).tried[0].why, 'HTTP 503');
  assert.equal(rest('Gemini'), 30);
  now.add(31_000);
  await ask();
  assert.equal(rest('Gemini'), 180);

  let seconds = 6.6; // the slowest first word on a normal day
  const late = visitors({ [GEMINI]: () => { late.now.add(seconds * 1000); return answer('At last'); } });
  await late.ask();
  assert.equal(late.rest('Gemini'), 0, 'in good time');
  seconds = 7.5;
  for (const long of [30, 180]) {
    assert.equal((await late.ask()).first, 'At last');
    assert.deepEqual([late.rest('Gemini'), late.rest('Gemini Reserve')], [long, 30]);
    late.now.add(long * 1000);
  }
  seconds = 2;
  await late.ask();
  assert.equal(late.rest('Gemini'), 0);
  seconds = 7.5;
  await late.ask();
  assert.equal(late.rest('Gemini'), 30, 'an answer in good time ended the count');

  const busy = visitors({ [GEMINI]: () => failure(503), [GEMINI_RESERVE]: () => answer('Here') });
  for (const long of [30, 180]) {
    assert.equal((await busy.ask()).route.name, 'Gemini Reserve');
    assert.deepEqual([busy.rest('Gemini'), busy.rest('Gemini Reserve')], [long, 0]);
    busy.now.add(31_000);
  }
});

test('when nobody answers at all, the slow ones never rest for long', async () => {
  const { now, ask, rest } = visitors({ [GEMINI]: silent, [GEMINI_RESERVE]: silent, [GEMINI_LITE]: () => failure(503), [GROQ]: () => failure(503) }, { waitMs: 30 });
  for (let i = 0; i < 3; i++) {
    assert.equal((await ask()).route, null);
    assert.deepEqual([rest('Gemini'), rest('Gemini Reserve')], [30, 30]);
    now.add(31_000);
  }
});

test('a network error moves on to the next service', async () => {
  const { fetch } = fakeFetch({ [GEMINI]: () => { throw new TypeError('fetch failed'); }, [GEMINI_RESERVE]: answer('Fine') });
  const result = await firstAnswer(routes(ENV), REQUEST, { fetch, cooling: new Map() });
  assert.equal(result.route.name, 'Gemini Reserve');
  assert.deepEqual(result.tried[0], { name: 'Gemini', why: 'failed' });
});

test('when every service fails there is no answer, and each says why', async () => {
  const { fetch } = fakeFetch({ [GEMINI]: failure(429), [GEMINI_RESERVE]: failure(503), [GEMINI_LITE]: failure(400), [GROQ]: failure(503) });
  const result = await firstAnswer(routes(ENV), REQUEST, { fetch, cooling: new Map() });
  assert.equal(result.route, null);
  assert.deepEqual(result.tried, [
    { name: 'Gemini', why: 'HTTP 429' }, { name: 'Gemini Reserve', why: 'HTTP 503' }, { name: 'Gemini Lite', why: 'HTTP 400' }, { name: 'Groq', why: 'HTTP 503' },
    { name: 'GLM', why: 'not set up' },
  ]);
});

test('a refusal is logged with the service\'s own reason, and the next service answers', async () => {
  const said = [];
  const { fetch } = fakeFetch({ [GEMINI]: failure(400), [GEMINI_RESERVE]: answer('ok') });
  const result = await firstAnswer(routes(ENV), REQUEST, { fetch, cooling: new Map(), log: (entry) => said.push(entry) });
  assert.equal(result.route.name, 'Gemini Reserve');
  assert.deepEqual(said, [{ service: 'Gemini', status: 400, said: 'nope' }]);
});

test('rest times: the service\'s own wait for limits, long for set-up mistakes, short for outages', () => {
  assert.equal(coolDown(429, '120'), 120_000);
  assert.equal(coolDown(429, null), 60_000);
  assert.equal(coolDown(429, '1'), 5_000); // never hammer it
  assert.equal(coolDown(429, '999999'), 3_600_000); // never rest it more than an hour
  assert.equal(coolDown(401), 600_000);
  assert.equal(coolDown(404), 600_000);
  assert.equal(coolDown(503), 30_000);
  // Turned away for where one request came from, or for what is in it: no rest, the next may be fine.
  assert.equal(coolDown(400, null, 'User location is not supported for the API use.'), 0);
  assert.equal(coolDown(400, null, 'Request contains an invalid argument.'), 0);
  assert.equal(coolDown(400), 600_000); // no reason given
  assert.equal(coolDown(400, null, 'API key not valid. Please pass a valid API key.'), 600_000);
});

// GLM on Workers AI: called through the AI binding, not fetch.
const ai = (run) => ({ ...ENV, AI: { run } });
const allOut = { [GEMINI]: failure(429), [GEMINI_RESERVE]: failure(429), [GEMINI_LITE]: failure(429), [GROQ]: failure(429) };

test('GLM answers through the Workers AI binding when the others are out, without thinking first', async () => {
  const asked = [];
  const { fetch } = fakeFetch(allOut);
  const env = ai(async (model, input) => { asked.push({ model, input }); return answer('Hi ', 'there').body; });
  const result = await firstAnswer(routes(env), REQUEST, { fetch, cooling: new Map() });
  assert.equal(result.route.name, 'GLM');
  assert.deepEqual([result.first, ...(await collect(result.rest))], ['Hi ', 'there']);
  assert.deepEqual(asked, [{ model: 'glm-test', input: { ...REQUEST, chat_template_kwargs: { enable_thinking: false }, stream: true } }]);
});

test('GLM out of its day\'s neurons rests until midnight UTC', async () => {
  const now = clock(Date.UTC(2026, 9, 19, 20, 0, 0)); // 8 pm UTC: four hours to go
  const cooling = new Map();
  const { fetch } = fakeFetch(allOut);
  const env = ai(async () => { throw new Error('4006: you have used up your daily free allocation of 10,000 neurons'); });
  const result = await firstAnswer(routes(env), REQUEST, { fetch, cooling, now });
  assert.equal(result.route, null);
  assert.deepEqual(result.tried.at(-1), { name: 'GLM', why: 'HTTP 429' });
  assert.ok(cooling.get('GLM') > now() + 60_000, 'rests longer than a minute');
});

test('GLM too slow to start is given up on, like any service', async () => {
  const { fetch } = fakeFetch(allOut);
  const env = ai(() => new Promise(() => {})); // never answers
  const result = await firstAnswer(routes(env), REQUEST, { fetch, cooling: new Map(), waitMs: 20 });
  assert.equal(result.route, null);
  assert.deepEqual(result.tried.at(-1), { name: 'GLM', why: 'too slow' });
});
