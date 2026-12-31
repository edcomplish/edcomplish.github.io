// Course catalog filters on /courses/.
const chips = document.querySelectorAll('.fchip');
const cards = document.querySelectorAll('#cat-grid .course-card');
const count = document.querySelector('#cat-count');
function apply(f) {
  cards.forEach((c) => { const show = f === 'all' || c.dataset.subject === f; c.classList.toggle('hidden', !show); });
  chips.forEach((ch) => ch.setAttribute('aria-pressed', String(ch.dataset.f === f)));
  const on = [...chips].find((ch) => ch.dataset.f === f);
  count.textContent = f === 'all' ? 'Showing all subjects' : `Showing ${on.textContent.trim()}`;
}
chips.forEach((ch) => ch.addEventListener('click', () => apply(ch.dataset.f)));
apply('all');
