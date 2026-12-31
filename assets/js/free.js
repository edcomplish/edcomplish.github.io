// Free materials box. Shows the Unit 1 files only to signed-in teachers with a finished profile.
import { RESOURCES } from './resources.js?v=20261231b';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';

function here() { return location.pathname + '#free-materials'; }

function lockedHTML(msg, primary, secondary) {
  return `<div class="lock"><div class="ico">${LOCK}</div><div style="display:grid;gap:14px">
    <p>${msg}</p><div class="actions">${primary}${secondary || ''}</div></div></div>`;
}

function filesHTML(key) {
  const c = RESOURCES[key];
  if (!c) return '<p class="muted">For this Unit 1 sample, email <a href="mailto:info@edcomplish.com">info@edcomplish.com</a> and we will send it to you.</p>';
  const groups = c.groups.map((g) => `<div class="files"><h4>${esc(g.name)} (${g.items.length})</h4><ul class="flist">${
    g.items.map((f) => `<li><span>${esc(f.title)}<span class="k">${({ slides: 'Google Slides', sheet: 'Google Sheet' })[f.kind] || 'Google Doc'}</span></span>
      <a class="btn btn-outline btn-sm" data-dl="${key}" data-file="${esc(f.title)}" data-kind="${f.kind}" href="${f.url}" target="_blank" rel="noopener" aria-label="Make a copy of ${esc(f.title)}">Make a copy</a></li>`).join('')
  }</ul></div>`).join('');
  return `<div style="display:grid;gap:22px">
    <div class="actions" style="align-items:center;justify-content:space-between">
      <div><h3>${esc(c.course)}: ${esc(c.unit)}</h3><p class="muted" style="font-size:15px">${c.zip ? 'Download every file as a PDF in one ZIP, no Google account needed. Or make an editable Google copy of any file below. Sign in to Google first, and each copy lands in your own Drive.' : 'Make an editable Google copy of each file below. Sign in to Google first, and each copy lands in your own Drive.'}</p></div>
      ${c.zip ? `<a class="btn btn-primary" data-dl="${key}" data-zip data-file="${esc(c.course + ' Unit 1 ZIP')}" data-kind="zip" href="${c.zip}" download>Download all as PDF (${c.zipSize})</a>` : ''}
    </div>
    ${groups}
    <p class="note">If Google says you need access, switch to the account you normally use for Drive and try again. Slide copies include the speaker notes${c.zip ? '; the PDFs do not' : ''}. Want the Unit 1 test and answer keys? Email <a href="mailto:info@edcomplish.com?subject=${encodeURIComponent(c.course + ' Unit 1 keys')}">info@edcomplish.com</a> from your school address.</p>
  </div>`;
}

export async function mountFree(el, keys) {
  const body = el.querySelector('.inner');
  body.innerHTML = '<p class="muted">Checking your account&hellip;</p>';
  let auth;
  try { auth = await import('./auth.js'); } catch (e) {
    body.innerHTML = lockedHTML('Accounts are not loading right now. Email <a href="mailto:info@edcomplish.com">info@edcomplish.com</a> and we will send you the Unit 1 materials.', '');
    return;
  }
  auth.watchUser(({ user, profile }) => {
    const next = encodeURIComponent(here());
    if (!user) {
      body.innerHTML = lockedHTML(
        'Create a free Edcomplish account to download Unit 1. It takes about a minute, and one account works for every course.',
        `<a class="btn btn-primary" href="/account/?mode=signup&next=${next}">Create a free account</a>`,
        `<a class="btn btn-outline" href="/account/?next=${next}">Log in</a>`);
      return;
    }
    if (!auth.profileComplete(profile)) {
      body.innerHTML = lockedHTML('You are signed in. Tell us a little about your school to unlock the downloads.',
        `<a class="btn btn-primary" href="/account/?next=${next}">Finish your profile</a>`);
      return;
    }
    body.innerHTML = keys.map(filesHTML).join('<hr style="border:0;border-top:1px solid var(--line);margin:8px 0">');
    body.querySelectorAll('[data-dl]').forEach((a) => {
      let summarized = false;
      const log = (e) => {
        if (e.type === 'auxclick' && e.button !== 1) return;
        if (!summarized) { summarized = true; auth.logDownload(user.uid, a.dataset.dl); }
        import('./track.js').then(({ track }) => track('zip' in a.dataset ? 'zip_download' : 'file_open',
          { course: a.dataset.dl, file: a.dataset.file, kind: a.dataset.kind, url: a.getAttribute('href') })).catch(() => {});
      };
      a.addEventListener('click', log);
      a.addEventListener('auxclick', log);
    });
  });
}

document.querySelectorAll('[data-free]').forEach((el) => mountFree(el, el.dataset.free.split(',')));
