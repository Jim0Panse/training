// Suche und Filter fuer Uebungslisten (Uebungen-Tab und Uebungsauswahl).

import * as db from '../db.js';
import { MUSCLE_GROUPS, muscleName } from '../data/muscles.js';
import { CATEGORIES, EQUIPMENT } from '../data/exercises.js';
import { OTHER_NAMES, SAME_WORDS } from '../data/exercise-names.js';
import { lang } from './i18n.js';
import { seedName } from './i18n-data.js';

/** Fuer die Suche: klein, ohne Umlaut-Striche („Schräg“ findet man auch mit „schrag“) */
export const normalize = (s) => String(s || '').toLowerCase().replace(/ß/g, 'ss')
  .normalize('NFD').replace(/[̀-ͯ]/g, '');

const collator = new Intl.Collator(lang, { sensitivity: 'base', numeric: true });
export const byName = (a, b) => collator.compare(a.name, b.name);

/** Ohne Leerzeichen, Bindestriche und Apostrophe: „Pushup“, „Push-up“ und „Push up“ sind dasselbe */
const squash = (s) => s.replace(/[\s\-‐–'’]/g, '');

const SAME = SAME_WORDS.map((words) => words.map(normalize));

/** Alles, worueber die Suche eine Uebung findet: Name auf Deutsch und Englisch, Hauptmuskeln, Equipment */
function searchText(ex) {
  const names = normalize(`${ex.name}, ${ex.builtIn ? seedName(ex.id) : ''}, ${ex.aka || ''}, ${OTHER_NAMES[ex.id] || ''}`);
  // Eigene Uebungen kennt OTHER_NAMES nicht, dort helfen die Wortpaare
  const same = ex.builtIn ? [] : SAME.filter((words) => words.some((w) => names.includes(w))).flat();
  const text = `${names}, ${same.join(', ')}, ${normalize(`${ex.primary.map(muscleName).join(' ')} ${EQUIPMENT[ex.equipment] || ''}`)}`;
  return { text, tight: squash(text) };
}

/** Findet ein Suchwort auch in der Einzahl („Squats“ → „Squat“, „Crunches“ → „Crunch“) und zusammengeschrieben */
function wordMatcher(word) {
  const forms = [word];
  if (/s$/.test(word) && (word.length > 3 || word === 'ups')) forms.push(word.slice(0, -1));
  if (/(ch|sh|ss|x)es$/.test(word)) forms.push(word.slice(0, -2));
  // Kurze Woerter nicht ueber Wortgrenzen hinweg suchen, das traefe zufaellige Buchstabenfolgen
  const tight = forms.map(squash).filter((f) => f.length >= 5);
  return ({ text, tight: t }) => forms.some((f) => text.includes(f)) || tight.some((f) => t.includes(f));
}

/** Gefilterte, alphabetisch sortierte Uebungen */
export function filterExercises({ q = '', group = null, cat = null, archived = false } = {}) {
  const words = normalize(q).trim().split(/\s+/).filter(squash).map(wordMatcher);
  const g = group ? MUSCLE_GROUPS.find((x) => x.id === group) : null;
  return db.state.exercises.filter((ex) => {
    if (ex.archived && !archived) return false;
    if (cat && ex.category !== cat) return false;
    if (g && !ex.primary.some((m) => g.muscles.includes(m))) return false;
    if (words.length) {
      const hay = searchText(ex);
      if (!words.every((matches) => matches(hay))) return false;
    }
    return true;
  }).sort(byName);
}

/** Unterzeile: „Stretching  Quadrizeps, Gesäß  Langhantel“ – Teile durch ein Geviert-Leerzeichen (U+2003) getrennt.
 *  Die Art steht nur bei Stretching und Cardio da; Kraft und Plyometrie brauchen keine Kennzeichnung. */
export function exerciseMeta(ex) {
  const parts = [];
  if (ex.category !== 'kraft' && ex.category !== 'plyometrie') parts.push(CATEGORIES[ex.category]);
  if (ex.primary.length) parts.push(ex.primary.map(muscleName).join(', '));
  if (EQUIPMENT[ex.equipment]) parts.push(EQUIPMENT[ex.equipment]);
  return parts.join('\u2003');
}

export function firstLetter(name) {
  const c = normalize(name).charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : '#';
}
