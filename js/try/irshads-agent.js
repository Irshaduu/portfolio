// How the agent stays awake: five models in a line. A busy one is passed over, and when all five
// rest, the page answers from its own ready replies. A drawing: no real model is called.

const on = document.getElementById('hands');
const LINE = [['Full power', 3], ['Full power, a reserve', 3], ['Lighter', 2], ['Backup', 1], ['Second backup', 1]];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((done) => setTimeout(done, calm ? 0 : ms));
const bars = (n) => `<i class="bars3 bars3--${n}" aria-hidden="true"><s></s><s></s><s></s></i>`;
const ORDER = ['first', 'second', 'third', 'fourth', 'fifth'];

on.innerHTML = `<div class="line">
  <p class="line__q"><span>What has he built?</span><button class="btn" type="button">Ask</button></p>
  <ol>${LINE.map(([name, power]) => `<li><button type="button" aria-pressed="false"><b>${name}</b>${bars(power)}<span>Awake</span></button></li>`).join('')}</ol>
  <p class="line__a" role="status">Press a model to make it busy. Then ask.</p>
</div>`;
const models = [...on.querySelectorAll('li button')], ask = on.querySelector('.btn'), answer = on.querySelector('.line__a');
const busy = (m) => m.getAttribute('aria-pressed') === 'true';
const calmDown = () => models.forEach((m) => m.classList.remove('is-asked', 'is-it'));

on.querySelector('ol').addEventListener('click', (e) => {
  const m = e.target.closest('button'); if (!m || ask.disabled) return;
  m.setAttribute('aria-pressed', String(!busy(m))); m.lastElementChild.textContent = busy(m) ? 'Busy' : 'Awake'; calmDown();
  const n = models.filter(busy).length; answer.textContent = n === 5 ? 'All five are busy now. Ask anyway.' : n ? `${n} busy. Now ask.` : 'Press a model to make it busy. Then ask.';
});
ask.addEventListener('click', async () => {
  ask.disabled = true; calmDown(); answer.textContent = 'Asking the first one.';
  let i = 0;
  for (; i < models.length; i++) {
    models[i].classList.add('is-asked'); await wait(520);
    if (!busy(models[i])) break;
    models[i].classList.remove('is-asked'); if (i + 1 < models.length) answer.textContent = `Busy. Asking the ${ORDER[i + 1]} one.`;
  }
  if (i < models.length) {
    models[i].classList.add('is-it');
    answer.innerHTML = `<b>“WorkshopOS, Word Hunt, PhysioCoach, a catering plan, and me.”</b>${bars(LINE[i][1])} The ${ORDER[i]} one answered. The visitor only sees the answer, and how strong the model was.`;
  } else answer.innerHTML = '<b>“WorkshopOS, Word Hunt, PhysioCoach, a catering plan, and me.”</b> All five rest, so the page gave its own ready answer. Nobody sees an error.';
  ask.disabled = false;
});
