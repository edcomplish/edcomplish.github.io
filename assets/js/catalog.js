// Course catalog filters on /courses/.
const chips = document.querySelectorAll('.fchip');
const cards = document.querySelectorAll('#cat-grid .course-card');
const count = document.querySelector('#cat-count');
function apply(f) {
  let n = 0;
  cards.forEach((c) => { const show = f === 'all' || c.dataset.subject === f; c.classList.toggle('hidden', !show); if (show) n++; });
  chips.forEach((ch) => ch.setAttribute('aria-pressed', String(ch.dataset.f === f)));
  count.textContent = `${n} ${n === 1 ? 'course' : 'courses'}`;
}
chips.forEach((ch) => ch.addEventListener('click', () => apply(ch.dataset.f)));
apply('all');
