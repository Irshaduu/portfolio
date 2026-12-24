// Settle a bill, by the rules of WorkshopOS (docs/rules/settle-bill.md in its repository):
// the rest of the bill is the discount, more than the bill is refused, and a number is given only
// when the bill is final, so a try that fails never uses one up.

const on = document.getElementById('hands');
const BILLS = [43000, 17800, 150000, 9450], WAYS = ['Cash', 'UPI', 'Card', 'Bank transfer'], FIRST = [20000, 20000, 0, 0];
const rs = (n) => n.toLocaleString('en-IN'), rs2 = (n) => n.toLocaleString('en-IN', { minimumFractionDigits: 2 });
// An Indian financial year runs from 1 April to 31 March
const today = new Date(Date.now() + 5.5 * 36e5), fy = today.getUTCFullYear() - (today.getUTCMonth() < 3 ? 1 : 0), two = (y) => String(y).slice(2);
const number = (n) => `INV-${two(fy)}-${two(fy + 1)}-${String(n).padStart(4, '0')}`;

on.innerHTML = `<form class="settle" novalidate>
  <div class="settle__box">
    <p class="settle__head">The office types what was paid</p>
    ${WAYS.map((w, i) => `<label><span>${w}</span><input inputmode="numeric" autocomplete="off" maxlength="9" data-i="${i}" value="${FIRST[i] ? rs(FIRST[i]) : ''}"></label>`).join('')}
    <button class="btn" type="submit">Settle bill</button>
  </div>
  <div class="paper">
    <p class="paper__top"><b>Bill</b><span class="paper__no">Preview, no number yet</span></p>
    <dl>
      <div><dt>Total</dt><dd data-of="total"></dd></div>
      <div class="paper__off"><dt>Discount</dt><dd data-of="off"></dd></div>
      <div class="paper__net"><dt>Net</dt><dd data-of="net"></dd></div>
    </dl>
    <p class="paper__paid"></p>
    <p class="paper__say" role="status"></p>
  </div>
</form>`;

const form = on.querySelector('form'), inputs = [...form.querySelectorAll('input')], button = form.querySelector('button'), paper = form.querySelector('.paper'), of = (n) => form.querySelector(`[data-of="${n}"]`), say = form.querySelector('.paper__say'), no = form.querySelector('.paper__no'), paid = form.querySelector('.paper__paid');
let turn = 0, given = 45, settled = false;
const amount = (input) => parseInt(input.value.replace(/\D/g, '') || '0', 10);
const sum = () => inputs.reduce((s, i) => s + amount(i), 0);

const show = () => {
  const total = BILLS[turn], got = sum(), off = total - got, wrong = off < 0;
  paper.classList.toggle('is-wrong', wrong); paper.classList.toggle('is-even', off === 0);
  of('total').textContent = rs2(total); of('off').textContent = wrong ? 'refused' : rs2(off); of('net').textContent = wrong ? 'refused' : rs2(got);
  paid.textContent = inputs.filter(amount).map((i) => `${WAYS[i.dataset.i]} ${rs2(amount(i))}`).join(', ') || 'Nothing paid yet';
  say.textContent = wrong ? `That is ${rs(-off)} more than the bill. It is refused, and no number is used.` : !got ? 'A bill needs at least one payment.' : off ? `The discount is shown before it is saved.` : 'Paid in full, so there is no discount line.';
};
const next = () => {
  settled = false; turn = (turn + 1) % BILLS.length; paper.classList.remove('is-settled'); no.textContent = 'Preview, no number yet'; button.textContent = 'Settle bill';
  inputs.forEach((i) => { i.disabled = false; i.value = ''; }); show(); inputs[0].focus({ preventScroll: true });
};
form.addEventListener('input', show);
form.addEventListener('focusin', (e) => { if (e.target.matches('input')) e.target.select(); });
form.addEventListener('focusout', (e) => { if (e.target.matches('input')) e.target.value = amount(e.target) ? rs(amount(e.target)) : ''; });
form.addEventListener('submit', (e) => {
  e.preventDefault(); if (settled) return next();
  show();
  if (sum() > BILLS[turn] || !sum()) { paper.classList.remove('is-no'); void paper.offsetWidth; paper.classList.add('is-no'); return; }
  settled = true; given += 1; inputs.forEach((i) => { i.disabled = true; }); paper.classList.add('is-settled');
  no.textContent = number(given); say.textContent = given === 46 ? `Settled. The number came only now, right after ${number(45)}.` : 'Settled. The next number, and none was skipped.'; button.textContent = 'Next bill';
});
show();
