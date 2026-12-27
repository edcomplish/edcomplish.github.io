// Runs on every page: menus, then swaps "Log in" for "My account" when signed in.
import './analytics.js';

const header = document.querySelector('.site-header');
const menuBtn = document.querySelector('.menu-btn');
if (menuBtn) {
  menuBtn.addEventListener('click', () => {
    const open = header.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('menu-open', open);
  });
}
// Close the phone menu when one of its links is tapped, so the page can scroll again.
document.querySelectorAll('.site-header .mainnav a, .site-header .hdr-right a').forEach((a) => {
  a.addEventListener('click', () => {
    if (!header.classList.contains('open')) return;
    header.classList.remove('open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('menu-open');
  });
});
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
