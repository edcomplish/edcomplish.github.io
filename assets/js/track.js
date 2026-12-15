// Activity log: one Firestore record in "events" for each thing a signed-in account does on the site.
// Visitors who are not signed in are never logged. Must match validEvent() in firestore.rules.
import { auth, db, F } from './auth.js';

const clip = (v, n) => String(v ?? '').slice(0, n);

export async function track(type, data = {}) {
  const user = auth.currentUser;
  if (!user) return;
  const ev = { uid: user.uid, type, path: clip(location.pathname, 200), at: F.serverTimestamp() };
  if (user.email) ev.email = clip(user.email, 200);
  if (data.title) ev.title = clip(data.title, 200);
  if (data.course) ev.course = clip(data.course, 10);
  if (data.file) ev.file = clip(data.file, 200);
  if (data.kind) ev.kind = clip(data.kind, 20);
  if (data.url) ev.url = clip(data.url, 300);
  try { await F.addDoc(F.collection(db, 'events'), ev); } catch (e) { console.warn('activity log failed', e); }
}
