// Public web config for the Firebase project "edcomplish-site" (owned by info@edcomplish.com).
// These values are not secrets; who can read or write data is controlled by firestore.rules.
export const firebaseConfig = {
  apiKey: 'AIzaSyBZkN3Nbmd6PsS3WduD4rme4JNuIB3SSag',
  authDomain: 'edcomplish-site.firebaseapp.com',
  projectId: 'edcomplish-site',
  storageBucket: 'edcomplish-site.firebasestorage.app',
  messagingSenderId: '651515899602',
  appId: '1:651515899602:web:8c97502fc6857aec3dc70b'
};

// Google Analytics 4 measurement ID (starts with G-) from the Info@edcomplish.com Google Analytics account.
// Leave empty to keep analytics off.
export const GA_MEASUREMENT_ID = 'G-H1WXR4EY6J';

export const SDK = 'https://www.gstatic.com/firebasejs/10.12.2';

// Accounts that can open /admin/ and see sign-ups. Must match isAdmin() in firestore.rules.
export const ADMIN_EMAILS = ['info@edcomplish.com', 'trevernordlund@gmail.com'];
