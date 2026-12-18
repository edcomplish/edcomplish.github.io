// /admin/: sign-up list for Edcomplish admins, with a CSV download.
import { db, F, watchUser, isAdmin } from './auth.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const day = (t) => (t && t.toDate ? t.toDate().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '');
const COLS = [
  ['Joined', (r) => day(r.createdAt)], ['Name', (r) => r.name], ['Email', (r) => r.email], ['Phone', (r) => r.phone],
  ['Role', (r) => (r.role === 'Other' && r.roleOther ? `Other: ${r.roleOther}` : r.role)], ['School type', (r) => r.orgType],
  ['School or district', (r) => r.orgName], ['State', (r) => r.state], ['Interested in', (r) => (r.courses || []).join('; ')],
  ['Subjects', (r) => (r.subjects || []).join('; ')], ['Wish list', (r) => r.wish],
  ['Downloaded', (r) => (r.downloads || []).map((k) => ({ vl: 'Venture Lab', pp: 'Prompt to Paycheck', mm: 'Money Moves', hb: 'Home Base', oo: 'Out on Your Own' }[k] || k)).join('; ')], ['Last download', (r) => day(r.lastDownloadAt)], ['Marketing emails', (r) => (r.updates === false ? 'Opted out' : 'Yes')], ['Agreed to terms', (r) => day(r.agreedTermsAt)]
];
let rows = [];

function csv() {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [COLS.map((c) => q(c[0])).join(',')].concat(rows.map((r) => COLS.map((c) => q(c[1](r))).join(',')));
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `edcomplish-signups-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

watchUser(async ({ user }) => {
  if (!user) { $('#a-msg').innerHTML = 'Log in with an Edcomplish admin account to see sign-ups. <a href="/account/?next=/admin/">Log in</a>'; return; }
  if (!isAdmin(user)) { $('#a-msg').textContent = 'This account does not have admin access.'; return; }
  $('#a-msg').textContent = 'Loading sign-ups...';
  try {
    const snap = await F.getDocs(F.query(F.collection(db, 'users'), F.orderBy('createdAt', 'desc')));
    rows = snap.docs.map((d) => d.data());
    const dl = rows.filter((r) => (r.downloads || []).length).length;
    $('#a-msg').textContent = `${rows.length} accounts, ${dl} with at least one download.`;
    $('#a-table').innerHTML = `<table><thead><tr>${COLS.map((c) => `<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${
      rows.map((r) => `<tr>${COLS.map((c) => `<td>${esc(c[1](r))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    $('#a-csv').classList.remove('hidden');
  } catch (e) { console.error(e); $('#a-msg').textContent = 'Could not load sign-ups. Make sure you signed in with Google as an admin account.'; }
  loadEvents();
});
$('#a-csv').addEventListener('click', csv);

// Account activity: the newest records from the "events" log (see track.js).
const ACTIONS = { page_view: 'Visited page', file_open: 'Opened file', zip_download: 'Downloaded ZIP', sign_up: 'Created account',
  log_in: 'Logged in', log_out: 'Logged out', profile_saved: 'Saved profile' };
const COURSES = { vl: 'Venture Lab', pp: 'Prompt to Paycheck', mm: 'Money Moves', hb: 'Home Base', oo: 'Out on Your Own' };
const when = (t) => (t && t.toDate ? t.toDate().toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');
const ECOLS = [
  ['When', (r) => when(r.at)], ['Email', (r) => r.email], ['Action', (r) => ACTIONS[r.type] || r.type],
  ['Course', (r) => COURSES[r.course] || r.course], ['File or page', (r) => r.file || r.title || ''], ['Page', (r) => r.path],
  ['Link', (r) => r.url], ['Account ID', (r) => r.uid]
];
const EVENT_LIMIT = 2000;
let events = [];

function shownEvents() {
  const q = $('#e-filter').value.trim().toLowerCase();
  return q ? events.filter((r) => (r.email || '').toLowerCase().includes(q)) : events;
}
function renderEvents() {
  const list = shownEvents();
  $('#e-msg').textContent = `${list.length} records${events.length >= EVENT_LIMIT ? ` (the newest ${EVENT_LIMIT} are loaded)` : ''}.`;
  $('#e-table').innerHTML = list.length ? `<table><thead><tr>${ECOLS.map((c) => `<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${
    list.map((r) => `<tr>${ECOLS.map((c) => `<td>${esc(c[1](r))}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
}
async function loadEvents() {
  $('#e-msg').textContent = 'Loading activity...';
  try {
    const snap = await F.getDocs(F.query(F.collection(db, 'events'), F.orderBy('at', 'desc'), F.limit(EVENT_LIMIT)));
    events = snap.docs.map((d) => d.data());
    $('#e-filter-w').classList.remove('hidden');
    $('#e-csv').classList.remove('hidden');
    renderEvents();
  } catch (e) {
    console.error(e);
    $('#e-msg').textContent = 'Could not load activity. If this is new, the updated rules may not be published in Firebase yet.';
  }
}
$('#e-filter').addEventListener('input', renderEvents);
$('#e-csv').addEventListener('click', () => {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [ECOLS.map((c) => q(c[0])).join(',')].concat(shownEvents().map((r) => ECOLS.map((c) => q(c[1](r))).join(',')));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv' }));
  a.download = `edcomplish-activity-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
});
