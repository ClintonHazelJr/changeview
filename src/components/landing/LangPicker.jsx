import { useNavigate } from 'react-router-dom';

// Small language picker for the public home pages (English, /es, /pt).
// A choice made here is remembered, and stops the first-visit switch.
export const LANG_KEY = 'site_lang';
const OPTIONS = [
  { code: 'en', path: '/', short: 'EN', name: 'English' },
  { code: 'es', path: '/es', short: 'ES', name: 'Español' },
  { code: 'pt', path: '/pt', short: 'PT', name: 'Português' },
];

export function saveLang(code) {
  try { localStorage.setItem(LANG_KEY, code); } catch { /* private mode */ }
}

export function savedLang() {
  try { return localStorage.getItem(LANG_KEY); } catch { return null; }
}

// The first browser language we have a page for, or null for English or none.
export function browserLangPage() {
  if (typeof navigator === 'undefined') return null;
  if (/bot|crawl|spider|slurp|lighthouse|preview/i.test(navigator.userAgent || '')) return null;
  const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
  for (const l of list) {
    const code = String(l).slice(0, 2).toLowerCase();
    const hit = OPTIONS.find((o) => o.code === code);
    if (hit) return hit.code === 'en' ? null : hit.path;
  }
  return null;
}

export default function LangPicker({ current = 'en' }) {
  const navigate = useNavigate();
  const onChange = (e) => {
    const opt = OPTIONS.find((o) => o.code === e.target.value);
    if (!opt) return;
    saveLang(opt.code);
    navigate(opt.path);
    window.scrollTo(0, 0);
  };
  return (
    <label className="lpick" title="Language">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </svg>
      <select aria-label="Language" value={current} onChange={onChange}>
        {OPTIONS.map((o) => (
          <option key={o.code} value={o.code} lang={o.code} title={o.name}>{o.short}</option>
        ))}
      </select>
    </label>
  );
}
