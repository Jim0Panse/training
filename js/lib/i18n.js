// Sprache der App: Deutsch oder Englisch.
//
// Deutsch steht im Code, Englisch in js/i18n/en.js. Der deutsche Text ist dort der Schluessel:
//   $t('Übung suchen')            fester Text
//   $t`Noch ${n} Sätze`           Text mit Werten, im Woerterbuch 'Noch {0} Sätze': '{0} sets to go'
//   $t('Satz##Spalte')            derselbe deutsche Text mit anderer Uebersetzung; alles ab ## sieht niemand
// Fehlt eine Uebersetzung, erscheint der deutsche Text und auf localhost eine Warnung in der Konsole.
// Uebungen, Vorlagen und Sportarten liegen in der Datenbank immer auf Deutsch, siehe lib/i18n-data.js.
//
// Die Wahl ('system', 'de' oder 'en') liegt in localStorage und in settings.lang (fuer das Backup). Sie gilt ab dem
// Laden der Seite: Viele Texte stehen in Konstanten, darum laedt setLang() die App neu.

import { EN } from '../i18n/en.js';

export const LANG_KEY = 'training-lang';
export const langPref = () => { try { return localStorage.getItem(LANG_KEY) || 'system'; } catch (e) { return 'system'; } };
const wanted = () => (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'de']);

/** Sprache zu einer Wahl; 'system' nimmt die erste Sprache des Geraets, die die App kann, sonst Englisch */
export function resolveLang(pref) {
  if (pref === 'de' || pref === 'en') return pref;
  const hit = wanted().map((l) => String(l).slice(0, 2).toLowerCase()).find((l) => l === 'de' || l === 'en');
  return hit || 'en';
}
/** 'de' oder 'en' */
export const lang = resolveLang(langPref());
export const isEn = lang === 'en';
/** Region fuer Datum und Uhrzeit: bei Englisch die des Geraets (USA: „Nov 21“, „7:00 PM“), sonst britisch */
export const locale = isEn ? wanted().find((l) => /^en-/i.test(l)) || 'en-GB' : 'de-DE';

const missing = new Set();
const dev = ['localhost', '127.0.0.1'].includes(location.hostname);
if (dev) window.__missing = missing;

/** Kleiner Anfangsbuchstabe mitten im Satz ({0:l} im Woerterbuch, {0:u} macht ihn gross); Abkuerzungen wie „BMX“ bleiben */
const lower = (s) => (/^[A-Z][A-Z]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const upper = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function $t(s, ...values) {
  const tagged = typeof s !== 'string';
  const key = (tagged ? s.reduce((a, x, i) => `${a}{${i - 1}}${x}`) : s).replace(/\s*\n\s*/g, ' ');
  let out = isEn ? EN[key] : undefined;
  if (out === undefined) {
    if (isEn && dev && !missing.has(key)) { missing.add(key); console.warn('Ohne Uebersetzung:', key); }
    const cut = key.indexOf('##');
    out = cut < 0 ? key : key.slice(0, cut);
  }
  return tagged ? out.replace(/\{(\d+)(:[lu])?\}/g, (_, i, c) => (c ? (c === ':l' ? lower : upper)(String(values[i])) : values[i])) : out;
}

/** „A, B und C“ */
export const listText = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ${isEn ? 'and' : 'und'} ${a[a.length - 1]}`);

/** Wahl merken; true, wenn die App dafuer neu laden muss */
export function setLangPref(pref) {
  try { if (pref === 'system') localStorage.removeItem(LANG_KEY); else localStorage.setItem(LANG_KEY, pref); } catch (e) { /* privat-Modus */ }
  return resolveLang(pref) !== lang;
}
