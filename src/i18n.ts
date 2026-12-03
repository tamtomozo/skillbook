export type Lang = 'en' | 'ja';

const LANG_KEY = 'skillbook-hunter-lang';

function detectInitialLang(): Lang {
  try {
    const param = new URLSearchParams(window.location.search).get('lang')?.toLowerCase();
    if (param === 'en' || param === 'ja') return param;
  } catch {
    // ignore
  }
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'ja') return saved;
  } catch {
    // ignore
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language || '' : '';
  return /^ja\b/i.test(nav) ? 'ja' : 'en';
}

let currentLang: Lang = detectInitialLang();
const listeners = new Set<() => void>();

export function getLang(): Lang {
  return currentLang;
}

export function isEn(): boolean {
  return currentLang === 'en';
}

export function tr<T>(ja: T, en: T): T {
  return currentLang === 'en' ? en : ja;
}

export function onLangChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function syncDocumentLang(): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = currentLang;
  document.title = currentLang === 'en' ? 'The Blank Grimoire & the Lost Skillbooks' : '白紙のグリモアと消えたスキルブック';
}

export function setLang(lang: Lang): void {
  if (lang === currentLang) return;
  currentLang = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore
  }
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', lang);
      window.history.replaceState(null, '', url.toString());
    }
  } catch {
    // ignore
  }
  syncDocumentLang();
  for (const fn of listeners) fn();
}
