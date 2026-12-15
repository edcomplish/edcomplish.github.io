// Google Analytics 4 for every visitor, signed in or not. Off until GA_MEASUREMENT_ID is set in firebase-config.js.
import { GA_MEASUREMENT_ID as ID } from './firebase-config.js';

const live = ['edcomplish.com', 'www.edcomplish.com'].includes(location.hostname);
if (live && /^G-[A-Z0-9]+$/.test(ID)) {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', ID);
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
  document.head.appendChild(s);
}
