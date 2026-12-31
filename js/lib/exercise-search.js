// Suche und Filter fuer Uebungslisten (Uebungen-Tab und Uebungsauswahl).

import * as db from '../db.js';
import { MUSCLE_GROUPS, muscleName } from '../data/muscles.js';
import { CATEGORIES, EQUIPMENT, RENAMED, NEW_IDS } from '../data/exercises.js';
import { OTHER_NAMES, SAME_WORDS } from '../data/exercise-names.js';
import { $t, lang } from './i18n.js';
import { seedName } from './i18n-data.js';
import { TEST } from '../channel.js';

/** Fuer die Suche: klein, ohne Umlaut-Striche („Schräg“ findet man auch mit „schrag“) */
export const normalize = (s) => String(s || '').toLowerCase().replace(/ß/g, 'ss')
  .normalize('NFD').replace(/[̀-ͯ]/g, '');

const collator = new Intl.Collator(lang, { sensitivity: 'base', numeric: true });
/** Alphabetisch; Namen, die mit einer Ziffer beginnen („90/90-Dehnung“), stehen am Ende */
export const byName = (a, b) => (firstLetter(a.name) === '#') - (firstLetter(b.name) === '#') || collator.compare(a.name, b.name);

/** Ohne Leerzeichen, Bindestriche und Apostrophe: „Pushup“, „Push-up“ und „Push up“ sind dasselbe */
const squash = (s) => s.replace(/[\s\-‐–'’]/g, '');

const SAME = SAME_WORDS.map((words) => words.map(normalize));
/** Bis Version 1.71 hiessen einige Uebungen anders, auch darueber findet man sie */
const OLD_NAMES = new Map(Object.values(RENAMED).flat());

/** Alles, worueber die Suche eine Uebung findet: Name auf Deutsch und Englisch, Hauptmuskeln, Equipment */
function searchText(ex) {
  const names = normalize(`${ex.name}, ${ex.builtIn ? `${seedName(ex.id)}, ${OLD_NAMES.get(ex.id) || ''}` : ''}, ${ex.aka || ''}, ${OTHER_NAMES[ex.id] || ''}`);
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

/**
 * Mit einem Tippfehler: ein Buchstabe zu viel, zu wenig, vertauscht oder falsch („Bankdrüken“). Sucht das Wort an
 * jeder Stelle, damit es auch in „Schrägbankdrücken“ steckt; kurze Woerter nur am Wortanfang, sonst passt zu viel.
 */
function typoMatcher(word) {
  const w = squash(word), n = w.length;
  if (n < 4) return wordMatcher(word);
  const short = n < 6;
  return ({ text }) => {
    const hay = text.replace(/[\-‐–'’]/g, '');
    // Abstand des Suchworts zu dem Stueck, das an Stelle j endet (Sellers); zwei Reihen zurueck fuer Vertauschungen
    let prev = null, row = Array.from({ length: n + 1 }, (_, i) => i);
    for (let j = 1; j <= hay.length; j++) {
      const c = hay[j - 1], free = !short || /[^a-z0-9]/.test(hay[j - 1]);
      const next = [free ? 0 : 9];
      for (let i = 1; i <= n; i++) {
        let v = Math.min(row[i - 1] + (w[i - 1] === c ? 0 : 1), row[i] + 1, next[i - 1] + 1);
        if (prev && i > 1 && w[i - 1] === hay[j - 2] && w[i - 2] === c) v = Math.min(v, prev[i - 2] + 1);
        next.push(v);
      }
      if (next[n] <= 1) return true;
      prev = row; row = next;
    }
    return false;
  };
}

/** IDs aller Uebungen, die schon in einem Workout vorkamen */
export const trainedIds = () => new Set(db.state.sessions.flatMap((s) => s.items.map((it) => it.exerciseId)));

/**
 * Gefilterte, alphabetisch sortierte Uebungen. groups, cats und equip sind Listen: Innerhalb einer Liste reicht ein
 * Treffer, zwischen den Listen muss alles passen. done: schon gemacht. Findet die Suche nichts, verzeiht sie einen Tippfehler je Wort.
 */
export function filterExercises({ q = '', groups = [], cats = [], equip = [], fav = false, done = false, archived = false, typos = true } = {}) {
  const words = normalize(q).trim().split(/\s+/).filter(squash);
  const muscles = new Set(MUSCLE_GROUPS.filter((g) => groups.includes(g.id)).flatMap((g) => g.muscles));
  const trained = done ? trainedIds() : null;
  const pool = db.state.exercises.filter((ex) => (!ex.archived || archived)
    && (!fav || ex.fav)
    && (!done || trained.has(ex.id))
    && (!cats.length || cats.includes(ex.category))
    && (!equip.length || equip.includes(ex.equipment))
    && (!muscles.size || ex.primary.some((m) => muscles.has(m)))).sort(byName);
  return words.length ? matching(pool, words, searchText, typos) : pool;
}

function matching(list, words, hayOf, typos) {
  const hays = list.map((x) => [x, hayOf(x)]);
  const find = (matcher) => { const tests = words.map(matcher); return hays.filter(([, hay]) => tests.every((ok) => ok(hay))).map(([x]) => x); };
  const hits = find(wordMatcher);
  return hits.length || !typos ? hits : find(typoMatcher);
}
/** Dieselbe Suche in einer beliebigen Liste; textOf(x): worin gesucht wird. Ohne Suchwort kein Treffer. typos: Tippfehler verzeihen */
export function findIn(list, q, textOf, typos = true) {
  const words = normalize(q).trim().split(/\s+/).filter(squash);
  return words.length ? matching(list, words, (x) => { const text = normalize(textOf(x)); return { text, tight: squash(text) }; }, typos) : [];
}

/** Gibt es schon eine Uebung mit diesem Namen, deutsch oder englisch? except: ID der Uebung, die gerade bearbeitet wird */
export function findSameName(name, except = null) {
  const key = (s) => squash(normalize(s)).replace(/[().]/g, '');
  const want = key(name);
  if (want.length < 3) return null;
  const others = db.state.exercises.filter((ex) => ex.id !== except);
  return others.find((ex) => key(ex.name) === want)
    || others.find((ex) => `${ex.builtIn ? `${seedName(ex.id)}, ${OLD_NAMES.get(ex.id) || ''}` : ''}, ${ex.aka || ''}, ${OTHER_NAMES[ex.id] || ''}`.split(',').some((n) => key(n) === want)) || null;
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
/** Neu eingebaute Uebungen, zum Ausprobieren markiert. Nur in der Testversion */
export const isNew = (ex) => TEST && !!ex.builtIn && NEW_IDS.has(ex.id);
export const newMark = (ex) => (isNew(ex) ? `<span class="chip-sm chip-accent">${$t('Neu##Übung')}</span>` : '');
