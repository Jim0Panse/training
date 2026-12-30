// Mitgelieferte Daten (Uebungen, Vorlagen, Aufwaermen, Hauptsport) auf Englisch.
//
// In der Datenbank und im Backup stehen sie immer auf Deutsch, so wie der Seed sie anlegt. Dadurch gelten die
// Migrationen weiter, ein Backup passt zu beiden Sprachen, und die Sprache laesst sich jederzeit wechseln.
// db.js uebersetzt an seiner Grenze: toLang() nach dem Laden in den Arbeitsspeicher, toStore() vor jedem
// Schreiben und im Export. Uebersetzt wird nur, was unveraendert vom Seed stammt: Was der Nutzer selbst benannt
// oder geschrieben hat, bleibt, wie es ist. Beide Richtungen liefern neue Objekte, nie dasselbe veraendert.

import { isEn, $t } from './i18n.js';
import { EXERCISES } from '../data/exercises.js';
import { isStarter, splitPlace } from '../data/plans.js';
import { EX_NAMES, EX_EFFECTS, SEED_TEXTS } from '../i18n/en-exercises.js';

const SEED = new Map(EXERCISES.map((e) => [e.id, e]));
// $t steht hier aussen herum, damit die Namen wie in data/sports.js im Woerterbuch liegen
// Eishockey ist seit 1.66 keine Vorlage mehr, kann aber noch als Sport gespeichert sein
const SPORTS = ['Tischtennis', 'Fußball', 'Laufen', 'Radfahren', 'Schwimmen', 'Klettern', 'Kampfsport', 'Rudern', 'Skifahren', 'Eishockey', 'Turnen'];

const texts = { en: new Map(Object.entries(SEED_TEXTS)), de: new Map(Object.entries(SEED_TEXTS).map(([d, e]) => [e, d])) };
const sports = { en: new Map(SPORTS.map((d) => [d, $t(d)])), de: new Map(SPORTS.map((d) => [$t(d), d])) };

/** Name einer mitgelieferten Uebung in die Sprache `to`, wenn er noch unveraendert ist */
const exName = (id, name, to) => {
  const de = (SEED.get(id) || {}).name, en = EX_NAMES[id];
  return de && en && name === (to === 'en' ? de : en) ? (to === 'en' ? en : de) : name;
};

/** Fester Text in die Sprache `to`; Notizen zeilenweise, weil dort mehrere Hinweise untereinander stehen koennen */
const text = (s, to) => (typeof s === 'string' && s ? s.split('\n').map((l) => texts[to].get(l) ?? l).join('\n') : s);

/** Name eines Startplans, auch mit Zusatz: „Oberkörper A (Studio)“ */
const planName = (s, to) => (typeof s === 'string' ? splitPlace(s).filter(Boolean).map((x) => text(x, to)).join(' ') : s);

/** Listen zum Aufwaermen (lib/routines.js): eigene Namen und Notizen */
const warm = (items, to) => items.map((it) => ({ ...it, ...(it.name ? { name: text(it.name, to) } : {}), ...(it.note ? { note: text(it.note, to) } : {}) }));

const MAP = {
  exercises(ex, to) {
    const out = { ...ex, note: text(ex.note, to) };
    const seed = ex.builtIn && SEED.get(ex.id);
    if (!seed) return out;
    const swap = (key, en) => {
      if (!en || !seed[key]) return;
      const [from, target] = to === 'en' ? [seed[key], en] : [en, seed[key]];
      if (ex[key] === from) out[key] = target;
    };
    swap('name', EX_NAMES[ex.id]);
    swap('effect', EX_EFFECTS[ex.id]);
    return out;
  },
  templates: (t, to) => ({
    ...t, ...(isStarter(t.id) ? { name: planName(t.name, to) } : {}), note: text(t.note, to), warmup: text(t.warmup, to),
    ...(t.warmupItems ? { warmupItems: warm(t.warmupItems, to) } : {}), ...(t.mobilityItems ? { mobilityItems: warm(t.mobilityItems, to) } : {}),
    items: (t.items || []).map((it) => ({ ...it, note: text(it.note, to) })),
  }),
  sessions(s, to) {
    const w = s.warmup;
    return {
      // Nur Namen von uns: „Freies Workout“ und die Startplaene. Ein eigenes Workout „Beine“ bleibt „Beine“
      ...s, ...(!s.templateId || isStarter(s.templateId) ? { name: planName(s.name, to) } : {}),
      ...('templateNote' in s ? { templateNote: text(s.templateNote, to) } : {}),
      warmup: w && w.rows ? { ...w, title: text(w.title, to), note: text(w.note, to), rows: w.rows.map((r) => ({ ...r, name: r.exerciseId ? exName(r.exerciseId, r.name, to) : text(r.name, to), ...(r.note ? { note: text(r.note, to) } : {}) })) } : w,
      items: (s.items || []).map((it) => ('note' in it ? { ...it, note: text(it.note, to) } : it)),
    };
  },
  settings(st, to) {
    const own = (sp) => (sp && !sp.customId && sports[to].has(sp.name) ? { ...sp, name: sports[to].get(sp.name) } : sp);
    return {
      ...st, ...(st.sport ? { sport: own(st.sport) } : {}), ...(Array.isArray(st.sportMore) ? { sportMore: st.sportMore.map(own) } : {}),
      ...(Array.isArray(st.routines) ? { routines: st.routines.map((r) => ({ ...r, name: text(r.name, to), note: text(r.note, to), items: warm(r.items || [], to) })) } : {}),
    };
  },
};

/** Datensatz eines Speichers ('exercises', 'templates', 'sessions', 'settings') in der Sprache der App */
export const toLang = (store, x) => (isEn && MAP[store] ? MAP[store](x, 'en') : x);
/** Derselbe Datensatz, wie er in die Datenbank gehoert */
export const toStore = (store, x) => (isEn && MAP[store] ? MAP[store](x, 'de') : x);
/** Deutscher Name einer mitgelieferten Uebung (fuer die Suche) */
export const seedName = (id) => (SEED.get(id) || {}).name || '';
