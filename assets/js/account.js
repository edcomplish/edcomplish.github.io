// /account/: log in, create an account, fill in the school profile, see your downloads.
import { auth, db, A, F, watchUser, profileComplete, isAdmin, signOut } from './auth.js';
import { track } from './track.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const next = params.get('next') && params.get('next').startsWith('/') ? params.get('next') : null;
const TERMS_VERSION = '2026-12-03';
const views = ['#v-loading', '#v-auth', '#v-profile', '#v-home'];
let current = { user: null, profile: null };
let editing = false;

function show(id) { views.forEach((v) => $(v).classList.toggle('hidden', v !== id)); window.scrollTo(0, 0); }
function msg(el, text, kind = 'err') { el.textContent = text; el.className = `msg show ${kind}`; }
function clear(el) { el.className = 'msg'; el.textContent = ''; }
function busy(btn, on) { btn.disabled = on; }

const ERR = {
  'auth/invalid-credential': 'That email and password do not match an account.',
  'auth/wrong-password': 'That email and password do not match an account.',
  'auth/user-not-found': 'There is no account with that email yet. Create one instead.',
  'auth/email-already-in-use': 'An account already uses that email. Log in instead.',
  'auth/weak-password': 'Use a password with at least 8 characters.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
  'auth/popup-closed-by-user': 'The Google window closed before sign-in finished.',
  'auth/network-request-failed': 'Network problem. Check your connection and try again.'
};
const nice = (e) => ERR[e.code] || 'Something went wrong. Please try again.';

// Tabs
function setTab(which) {
  document.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === which)));
  $('#f-login').classList.toggle('hidden', which !== 'login');
  $('#f-signup').classList.toggle('hidden', which !== 'signup');
  $('#f-reset').classList.add('hidden');
}
document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
setTab(params.get('mode') === 'signup' ? 'signup' : 'login');

// Google
async function google(btn, out) {
  clear(out); busy(btn, true);
  try {
    const p = new A.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    const cred = await A.signInWithPopup(auth, p);
    const info = A.getAdditionalUserInfo(cred);
    track(info && info.isNewUser ? 'sign_up' : 'log_in', { kind: 'google' });
  } catch (e) {
    if (e.code === 'auth/popup-blocked') { await A.signInWithRedirect(auth, new A.GoogleAuthProvider()); return; }
    msg(out, nice(e));
  } finally { busy(btn, false); }
}
document.querySelectorAll('[data-google]').forEach((b) => b.addEventListener('click', () => google(b, $(b.dataset.google))));

// Log in
$('#f-login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const out = $('#m-login'); const btn = e.submitter; clear(out); busy(btn, true);
  try { await A.signInWithEmailAndPassword(auth, $('#li-email').value.trim(), $('#li-pass').value); track('log_in', { kind: 'email' }); }
  catch (err) { msg(out, nice(err)); }
  finally { busy(btn, false); }
});

// Create account
$('#f-signup').addEventListener('submit', async (e) => {
  e.preventDefault();
  const out = $('#m-signup'); const btn = e.submitter; clear(out);
  const name = $('#su-name').value.trim();
  if ($('#su-pass').value.length < 8) { msg(out, ERR['auth/weak-password']); return; }
  busy(btn, true);
  try {
    const cred = await A.createUserWithEmailAndPassword(auth, $('#su-email').value.trim(), $('#su-pass').value);
    if (name) await A.updateProfile(cred.user, { displayName: name });
    track('sign_up', { kind: 'email' });
    A.sendEmailVerification(cred.user).catch(() => {});
  } catch (err) { msg(out, nice(err)); }
  finally { busy(btn, false); }
});

// Forgot password
$('#to-reset').addEventListener('click', () => { $('#f-login').classList.add('hidden'); $('#f-reset').classList.remove('hidden'); $('#rs-email').value = $('#li-email').value; });
$('#back-login').addEventListener('click', () => setTab('login'));
$('#f-reset').addEventListener('submit', async (e) => {
  e.preventDefault();
  const out = $('#m-reset'); clear(out);
  try { await A.sendPasswordResetEmail(auth, $('#rs-email').value.trim()); msg(out, 'If that email has an account, a reset link is on its way. Check your inbox.', 'ok'); }
  catch (err) { msg(out, nice(err)); }
});

// Profile form
const roleSel = $('#p-role'); const orgSel = $('#p-orgtype');
function syncProfileFields() {
  $('#w-roleother').classList.toggle('hidden', roleSel.value !== 'Other');
  const home = orgSel.value === 'Homeschool';
  $('#l-orgname').innerHTML = home ? 'Homeschool or co-op name <span class="muted">(optional)</span>' : 'School or district name <span class="req">*</span>';
  $('#p-orgname').required = !home;
}
roleSel.addEventListener('change', syncProfileFields);
orgSel.addEventListener('change', syncProfileFields);

function fillProfile(user, p) {
  $('#p-name').value = (p && p.name) || user.displayName || '';
  const em = $('#p-email');
  em.value = user.email || (p && p.email) || '';
  em.readOnly = !!user.email;
  em.style.background = user.email ? 'var(--soft)' : '';
  $('#h-email').textContent = user.email ? 'This is the email you sign in with.' : '';
  $('#p-phone').value = (p && p.phone) || '';
  roleSel.value = (p && p.role) || '';
  $('#p-roleother').value = (p && p.roleOther) || '';
  orgSel.value = (p && p.orgType) || '';
  $('#p-orgname').value = (p && p.orgName) || '';
  $('#p-state').value = (p && p.state) || '';
  const subjects = (p && p.subjects) || [];
  document.querySelectorAll('input[name=subject]').forEach((c) => { c.checked = subjects.includes(c.value); });
  $('#p-wish').value = (p && p.wish) || '';
  $('#p-updates').checked = p ? p.updates !== false : true;
  const agreed = !!(p && p.agreedTermsAt);
  $('#w-terms').classList.toggle('hidden', agreed);
  $('#p-terms').checked = agreed;
  $('#profile-title').textContent = p ? 'Edit your profile' : 'Tell us about your school';
  $('#p-cancel').classList.toggle('hidden', !profileComplete(p));
  syncProfileFields();
}

$('#f-profile').addEventListener('submit', async (e) => {
  e.preventDefault();
  const out = $('#m-profile'); const btn = e.submitter; clear(out);
  const { user, profile } = current;
  if (!user) return;
  if (!$('#p-terms').checked) { msg(out, 'Please agree to the Terms of Use and Privacy Policy to continue.'); $('#p-terms').focus(); return; }
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((user.email || $('#p-email').value).trim());
  if (!emailOk) { msg(out, 'Enter a valid email address.'); $('#p-email').focus(); return; }
  const data = {
    name: $('#p-name').value.trim(),
    email: (user.email || $('#p-email').value).trim(),
    phone: $('#p-phone').value.trim(),
    role: roleSel.value,
    roleOther: roleSel.value === 'Other' ? $('#p-roleother').value.trim() : '',
    orgType: orgSel.value,
    orgName: $('#p-orgname').value.trim(),
    state: $('#p-state').value,
    subjects: [...document.querySelectorAll('input[name=subject]:checked')].map((c) => c.value),
    wish: $('#p-wish').value.trim(),
    updates: $('#p-updates').checked,
    updatedAt: F.serverTimestamp()
  };
  if (!profile) data.createdAt = F.serverTimestamp();
  if (!profile || !profile.agreedTermsAt) { data.agreedTermsAt = F.serverTimestamp(); data.termsVersion = TERMS_VERSION; data.consentSource = 'edcomplish.com account sign-up'; }
  if (!profile || profile.updates !== data.updates) data.emailPrefAt = F.serverTimestamp();
  busy(btn, true);
  try {
    await F.setDoc(F.doc(db, 'users', user.uid), data, { merge: true });
    await track('profile_saved');
    current.profile = { ...(profile || {}), ...data };
    editing = false;
    if (next) { location.href = next; return; }
    renderHome();
  } catch (err) { console.error(err); msg(out, 'Your profile did not save. Check the required fields and try again.'); }
  finally { busy(btn, false); }
});
$('#p-cancel').addEventListener('click', () => { editing = false; renderHome(); });

// Signed-in home
function renderHome() {
  const { user, profile: p } = current;
  $('#h-name').textContent = (p.name || '').split(' ')[0] || 'there';
  const rows = [
    ['Name', p.name], ['Email', p.email], ['Phone', p.phone || 'Not given'],
    ['Role', p.role === 'Other' && p.roleOther ? p.roleOther : p.role],
    ['School type', p.orgType], [p.orgType === 'Homeschool' ? 'Homeschool or co-op' : 'School or district', p.orgName || 'Not given'],
    ['State', p.state], ['Subjects', (p.subjects || []).join(', ') || 'None picked'],
    ['Marketing emails', p.updates === false ? 'Off' : 'On']
  ];
  $('#h-profile').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${String(v || '').replace(/</g, '&lt;')}</dd>`).join('');
  $('#h-admin').classList.toggle('hidden', !isAdmin(user));
  $('#h-verify').classList.toggle('hidden', user.emailVerified || user.providerData.some((d) => d.providerId === 'google.com'));
  show('#v-home');
}
$('#h-edit').addEventListener('click', () => { editing = true; fillProfile(current.user, current.profile); show('#v-profile'); });
$('#h-signout').addEventListener('click', async () => { await track('log_out'); await signOut(); });
$('#p-signout').addEventListener('click', async () => { await track('log_out'); await signOut(); });

A.getRedirectResult(auth).then((cred) => {
  if (!cred) return;
  const info = A.getAdditionalUserInfo(cred);
  track(info && info.isNewUser ? 'sign_up' : 'log_in', { kind: 'google' });
}).catch((e) => msg($('#m-login'), nice(e)));

watchUser(({ user, profile }) => {
  current = { user, profile };
  if (!user) { show('#v-auth'); return; }
  if (!profileComplete(profile)) { fillProfile(user, profile); show('#v-profile'); return; }
  if (editing) return;
  if (next) { location.href = next; return; }
  renderHome();
});
