/**
 * Apollo website visitor tracking (shows which companies visit, for sales).
 * Loads only on the public pages, never on sign-in pages or inside accounts.
 * Visitors can say no. In the UK and Europe nothing loads until they say yes.
 */
const APP_ID = '6acc4cd091ac1c001c16c261';
const KEY = 'cv-visitor-tracking';
const PUBLIC = /^\/(?:(?:about|contact|privacy|terms|guide|blog)(?:\/|$)|$)/;
const ASK_FIRST = /^(?:Europe\/|Atlantic\/(?:Azores|Canary|Faroe|Faeroe|Madeira|Reykjavik)|Asia\/(?:Famagusta|Nicosia)|Arctic\/|GB|Eire|Iceland|Portugal|Poland)/;

let loaded = false;

export const isPublicPage = (path) => PUBLIC.test(path);

/** 'yes', 'no', or null when they haven't chosen. A browser-level opt-out counts as no. */
export function getChoice() {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'yes' || saved === 'no') return saved;
  } catch {
    /* storage blocked: treat as not chosen */
  }
  return navigator.globalPrivacyControl ? 'no' : null;
}

export function mustAskFirst() {
  try {
    return ASK_FIRST.test(Intl.DateTimeFormat().resolvedOptions().timeZone || '');
  } catch {
    return true;
  }
}

function load() {
  if (loaded) return;
  loaded = true;
  const s = document.createElement('script');
  s.src = `https://assets.apollo.io/micro/website-tracker/tracker.iife.js?nocache=${Math.random().toString(36).substring(7)}`;
  s.async = true;
  s.onload = () => window.trackingFunctions?.onLoad({ appId: APP_ID });
  document.head.appendChild(s);
}

function forget() {
  try {
    for (const k of Object.keys(localStorage)) if (/apollo/i.test(k) || k.startsWith(APP_ID)) localStorage.removeItem(k);
  } catch {
    /* nothing stored */
  }
}

export function saveChoice(choice) {
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    /* storage blocked: the choice lasts for this page only */
  }
  if (choice === 'yes') load();
  else {
    forget();
    // The only way to stop a script that is already running is a fresh page.
    if (loaded) window.location.reload();
  }
}

/** Call on every page change. */
export function syncTracking(path) {
  if (!isPublicPage(path)) {
    // Moving from the public site to sign-in or the app: start clean, without the tracker.
    if (loaded) window.location.reload();
    return;
  }
  const choice = getChoice();
  if (choice === 'yes' || (choice === null && !mustAskFirst())) load();
}
