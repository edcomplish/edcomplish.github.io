// Runs on every page: menus, then swaps "Log in" for "My account" when signed in.
import './analytics.js';

const header = document.querySelector('.site-header');
const menuBtn = document.querySelector('.menu-btn');

// Phone menu lock. iPhones keep scrolling the page under overflow:hidden, so while the
// menu is open the page is pinned in place (position:fixed at its scroll spot) and the
// header becomes its own fixed, scrollable panel. Closing puts the page back where it was.
let lockedY = 0;
let spacer = null;
function lockPage() {
  if (document.documentElement.classList.contains('menu-open')) return;
  const top = Math.max(0, Math.round(header.getBoundingClientRect().top));
  lockedY = window.scrollY;
  spacer = document.createElement('div');
  spacer.style.height = header.offsetHeight + 'px';
  header.parentNode.insertBefore(spacer, header);
  header.style.top = top + 'px';
  header.style.maxHeight = 'calc(100dvh - ' + top + 'px)';
  const b = document.body.style;
  b.position = 'fixed'; b.top = -lockedY + 'px'; b.left = '0'; b.right = '0'; b.width = '100%';
  document.documentElement.classList.add('menu-open');
}
function unlockPage() {
  if (!document.documentElement.classList.contains('menu-open')) return;
  document.documentElement.classList.remove('menu-open');
  const b = document.body.style;
  b.position = ''; b.top = ''; b.left = ''; b.right = ''; b.width = '';
  header.style.top = ''; header.style.maxHeight = '';
  if (spacer) { spacer.remove(); spacer = null; }
  window.scrollTo({ top: lockedY, left: 0, behavior: 'instant' });
}
function closeMenu() {
  header.classList.remove('open');
  if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
  unlockPage();
}
if (menuBtn) {
  menuBtn.addEventListener('click', () => {
    const open = !header.classList.contains('open');
    if (open) { lockPage(); header.classList.add('open'); header.scrollTop = 0; }
    else closeMenu();
    menuBtn.setAttribute('aria-expanded', String(open));
  });
}
// Close the phone menu when one of its links is tapped, so the page can scroll again.
document.querySelectorAll('.site-header .mainnav a, .site-header .hdr-right a').forEach((a) => {
  a.addEventListener('click', () => {
    if (!header.classList.contains('open')) return;
    closeMenu();
  });
});
// If the screen grows past the phone layout with the menu open, let the page go.
window.matchMedia('(min-width:1021px)').addEventListener('change', (e) => { if (e.matches && header.classList.contains('open')) closeMenu(); });
document.querySelectorAll('.dd').forEach((dd) => {
  const btn = dd.querySelector('button');
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = !dd.classList.contains('open');
    document.querySelectorAll('.dd.open').forEach((o) => { o.classList.remove('open'); o.querySelector('button').setAttribute('aria-expanded', 'false'); });
    dd.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  });
});
document.addEventListener('click', () => document.querySelectorAll('.dd.open').forEach((o) => { o.classList.remove('open'); o.querySelector('button').setAttribute('aria-expanded', 'false'); }));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelectorAll('.dd.open').forEach((o) => o.classList.remove('open')); });

// Account links: anything marked data-acct shows "Log in" or "My account".
try {
  const { watchUser } = await import('./auth.js');
  let viewLogged = false;
  watchUser(({ user, profile }) => {
    if (user && !viewLogged) {
      viewLogged = true;
      import('./track.js').then(({ track }) => track('page_view', { title: document.title })).catch(() => {});
    }
    document.querySelectorAll('[data-acct]').forEach((a) => {
      const label = a.querySelector('.lbl') || a;
      if (user) { label.textContent = 'My account'; a.href = '/account/'; }
      else { label.textContent = 'Log in'; a.href = '/account/'; }
    });
    document.dispatchEvent(new CustomEvent('edc:user', { detail: { user, profile } }));
  });
} catch (e) {
  console.warn('Accounts are unavailable right now', e);
  document.dispatchEvent(new CustomEvent('edc:user', { detail: { user: null, profile: null, error: true } }));
}
