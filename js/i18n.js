// KINCSJEL — lightweight internationalisation (#96). Hungarian is the source
// language; English is provided for common UI. Strings are looked up by key;
// elements with [data-i18n] are swapped by applyI18n(). Language is persisted
// in localStorage and defaults to Hungarian.

const DICT = {
  hu: {
    'nav.hunts': 'Pályák', 'nav.map': 'Térkép', 'nav.leaderboard': 'Ranglista',
    'nav.profile': 'Profilom', 'nav.back': 'Vissza', 'nav.main': 'Fő navigáció',
    'nav.community': 'Közösség', 'nav.home': 'Főoldal',
    'common.play': 'Játék', 'common.start': 'Játék indítása', 'common.continue': 'Folytatom',
    'common.loading': 'Betöltés…', 'common.search': 'Keresés…', 'common.share': 'Megosztás',
    'common.sort': 'Rendezés', 'common.filter': 'Szűrés', 'common.all': 'Összes',
    'common.difficulty': 'Nehézség', 'common.duration': 'Időtartam', 'common.theme': 'Tematika',
    'sort.newest': 'Legújabb', 'sort.easiest': 'Legkönnyebb', 'sort.rating': 'Legjobbra értékelt',
    'sort.nearest': 'Legközelebbi',
    'profile.level': 'Szint', 'profile.badges': 'Jelvények', 'profile.streak': 'Sorozat',
    'lang.label': 'Nyelv',
  },
  en: {
    'nav.hunts': 'Hunts', 'nav.map': 'Map', 'nav.leaderboard': 'Leaderboard',
    'nav.profile': 'Profile', 'nav.back': 'Back', 'nav.main': 'Main navigation',
    'nav.community': 'Community', 'nav.home': 'Home',
    'common.play': 'Play', 'common.start': 'Start hunt', 'common.continue': 'Continue',
    'common.loading': 'Loading…', 'common.search': 'Search…', 'common.share': 'Share',
    'common.sort': 'Sort', 'common.filter': 'Filter', 'common.all': 'All',
    'common.difficulty': 'Difficulty', 'common.duration': 'Duration', 'common.theme': 'Theme',
    'sort.newest': 'Newest', 'sort.easiest': 'Easiest', 'sort.rating': 'Top rated',
    'sort.nearest': 'Nearest',
    'profile.level': 'Level', 'profile.badges': 'Badges', 'profile.streak': 'Streak',
    'lang.label': 'Language',
  },
};

const KEY = 'kincsjel:lang';
export function getLang() {
  try { return localStorage.getItem(KEY) === 'en' ? 'en' : 'hu'; } catch { return 'hu'; }
}
export function setLang(lang) {
  try { localStorage.setItem(KEY, lang === 'en' ? 'en' : 'hu'); } catch { /* blocked */ }
  document.documentElement.lang = getLang();
}
export function t(key) {
  const lang = getLang();
  return (DICT[lang] && DICT[lang][key]) || (DICT.hu[key]) || key;
}
// Swaps textContent of [data-i18n] and attributes via [data-i18n-attr="attr:key"].
export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.getAttribute('data-i18n-attr').split(',').forEach((pair) => {
      const [attr, key] = pair.split(':');
      if (attr && key) el.setAttribute(attr.trim(), t(key.trim()));
    });
  });
  document.documentElement.lang = getLang();
}
