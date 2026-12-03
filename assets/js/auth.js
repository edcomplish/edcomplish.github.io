// Shared Firebase setup: sign-in state and the signed-in teacher's profile.
import { firebaseConfig, SDK, ADMIN_EMAILS } from './firebase-config.js';

const { initializeApp } = await import(`${SDK}/firebase-app.js`);
const A = await import(`${SDK}/firebase-auth.js`);
const F = await import(`${SDK}/firebase-firestore.js`);

export const app = initializeApp(firebaseConfig);
export const auth = A.getAuth(app);
export const db = F.getFirestore(app);
export { A, F };

export function isAdmin(user) {
  return !!user && user.emailVerified && ADMIN_EMAILS.includes((user.email || '').toLowerCase());
}

export async function getProfile(uid) {
  const snap = await F.getDoc(F.doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
}

// A profile counts as complete when the required fields are filled in.
export function profileComplete(p) {
  return !!(p && p.name && p.email && p.role && p.orgType && p.state && p.agreedTermsAt);
}

// Calls cb({ user, profile }) whenever sign-in state changes. profile is null when missing.
export function watchUser(cb) {
  return A.onAuthStateChanged(auth, async (user) => {
    let profile = null;
    if (user) {
      try { profile = await getProfile(user.uid); } catch (e) { console.warn('profile read failed', e); }
    }
    cb({ user, profile });
  });
}

export async function logDownload(uid, course) {
  try {
    await F.updateDoc(F.doc(db, 'users', uid), {
      downloads: F.arrayUnion(course),
      lastDownloadAt: F.serverTimestamp()
    });
  } catch (e) { console.warn('download log failed', e); }
}

export function signOut() { return A.signOut(auth); }
