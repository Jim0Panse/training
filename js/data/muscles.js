// Muskelgruppen (Konstanten, werden nicht in der Datenbank gespeichert).
// views: auf welcher Ansicht der Koerperfigur der Muskel zu sehen ist.
// recoveryH: Basis-Erholungszeit in Stunden.
// region: upper | core | lower – der Rumpf zaehlt weder zum Ober- noch zum Unterkoerper.
// tier: Stufe der Wochen-Richtwerte (TARGETS).

import { $t } from '../lib/i18n.js';

// Richtwerte in effektiven Saetzen pro Woche (Hauptmuskel 1, Nebenmuskel 0,5), Details in lib/balance.js:
// Fuenf Stufen: wenig (unter min), solide (bis from), Ziel (from–to), viel (ueber to), ueberlastet (ab over)
// std   – unter 4 kaum Muskelaufbau (Iversen et al. 2021), ab 10 guter Bereich (Schoenfeld et al. 2017),
//         darueber bringt jeder Satz immer weniger (Pelland et al. 2024)
// small – Bereiche, die bei vielen Uebungen stark mitarbeiten oder Teil eines groesseren Muskels sind
export const TARGETS = {
  std: { min: 4, from: 10, to: 15, over: 20 },
  small: { min: 2, from: 4, to: 8, over: 12 },
};

export const MUSCLES = [
  { id: 'brust',           name: $t('Brust'),                   views: ['front'],         recoveryH: 72, region: 'upper', tier: 'std' },
  { id: 'schulter_vorne',  name: $t('Vordere Schulter'),        views: ['front'],         recoveryH: 48, region: 'upper', tier: 'small' },
  { id: 'schulter_seite',  name: $t('Seitliche Schulter'),      views: ['front', 'back'], recoveryH: 48, region: 'upper', tier: 'std' },
  { id: 'schulter_hinten', name: $t('Hintere Schulter'),        views: ['back'],          recoveryH: 48, region: 'upper', tier: 'std' },
  { id: 'bizeps',          name: $t('Bizeps'),                  views: ['front'],         recoveryH: 48, region: 'upper', tier: 'std' },
  { id: 'trizeps',         name: $t('Trizeps'),                 views: ['back'],          recoveryH: 48, region: 'upper', tier: 'std' },
  { id: 'unterarme',       name: $t('Unterarme'),               views: ['front', 'back'], recoveryH: 36, region: 'upper', tier: 'small' },
  { id: 'bauch_oben',      name: $t('Obere Bauchmuskeln'),      views: ['front'],         recoveryH: 36, region: 'core',  tier: 'small' },
  { id: 'bauch_unten',     name: $t('Untere Bauchmuskeln'),     views: ['front'],         recoveryH: 36, region: 'core',  tier: 'small' },
  { id: 'seitl_bauch',     name: $t('Seitliche Bauchmuskeln'),  views: ['front'],         recoveryH: 36, region: 'core',  tier: 'small' },
  { id: 'trapez',          name: $t('Trapez / oberer Rücken'),  views: ['back'],          recoveryH: 48, region: 'upper', tier: 'std' },
  { id: 'latissimus',      name: $t('Latissimus'),              views: ['back'],          recoveryH: 72, region: 'upper', tier: 'std' },
  { id: 'unterer_ruecken', name: $t('Unterer Rücken'),          views: ['back'],          recoveryH: 72, region: 'core',  tier: 'small' },
  { id: 'gesaess',         name: $t('Gesäß'),                   views: ['back'],          recoveryH: 72, region: 'lower', tier: 'std' },
  { id: 'quadrizeps',      name: $t('Quadrizeps'),              views: ['front'],         recoveryH: 72, region: 'lower', tier: 'std' },
  { id: 'beinbeuger',      name: $t('Beinbeuger'),              views: ['back'],          recoveryH: 72, region: 'lower', tier: 'std' },
  { id: 'adduktoren',      name: $t('Adduktoren'),              views: ['front'],         recoveryH: 48, region: 'lower', tier: 'small' },
  { id: 'waden',           name: $t('Waden'),                   views: ['front', 'back'], recoveryH: 36, region: 'lower', tier: 'std' },
];

export const MUSCLE = Object.fromEntries(MUSCLES.map((m) => [m.id, m]));
export const muscleName = (id) => MUSCLE[id]?.name ?? id;
/** Wochen-Richtwert eines Muskels: { min, from, to, over } in effektiven Saetzen */
export const muscleTarget = (id) => TARGETS[MUSCLE[id]?.tier] || TARGETS.std;

// Gruppen fuer Filter-Chips
export const MUSCLE_GROUPS = [
  { id: 'brust',    name: $t('Brust'),     muscles: ['brust'] },
  { id: 'schulter', name: $t('Schultern'), muscles: ['schulter_vorne', 'schulter_seite', 'schulter_hinten'] },
  { id: 'ruecken',  name: $t('Rücken'),    muscles: ['trapez', 'latissimus', 'unterer_ruecken'] },
  { id: 'arme',     name: $t('Arme'),      muscles: ['bizeps', 'trizeps', 'unterarme'] },
  { id: 'bauch',    name: $t('Bauch'),     muscles: ['bauch_oben', 'bauch_unten', 'seitl_bauch'] },
  { id: 'beine',    name: $t('Beine'),     muscles: ['quadrizeps', 'beinbeuger', 'adduktoren', 'waden'] },
  { id: 'gesaess',  name: $t('Gesäß'),     muscles: ['gesaess'] },
];

// Kurznamen fuer kleine Chips
export const MUSCLE_SHORT = {
  brust: $t('Brust'), schulter_vorne: $t('Schulter'), schulter_seite: $t('Schulter'), schulter_hinten: $t('Hint. Schulter'),
  bizeps: $t('Bizeps'), trizeps: $t('Trizeps'), unterarme: $t('Unterarme'), bauch_oben: $t('Ob. Bauch'), bauch_unten: $t('Unt. Bauch'), seitl_bauch: $t('Seitl. Bauch'),
  trapez: $t('Trapez'), latissimus: $t('Latissimus'), unterer_ruecken: $t('Unt. Rücken'), gesaess: $t('Gesäß'),
  quadrizeps: $t('Quadrizeps'), beinbeuger: $t('Beinbeuger'), adduktoren: $t('Adduktoren'), waden: $t('Waden'),
};

// ---------- Umstellung aelterer Daten ----------
// Bis Version 1.1 gab es nur „Bauch“, seit 1.2 obere und untere Bauchmuskeln getrennt.
const ABS = ['bauch_oben', 'bauch_unten'];
// Vorgespeicherte Uebungen mit klarem Schwerpunkt: [Hauptmuskel, dazu als Nebenmuskel]
const ABS_SPLIT = {
  abdominal: ['bauch_oben', 'bauch_unten'],
  crunches: ['bauch_oben', 'bauch_unten'],
  'beinheben-haengend': ['bauch_unten', 'bauch_oben'],
};

/** Ersetzt veraltete Muskel-Ids einer Uebung -> neue Uebung, oder null wenn nichts zu tun ist. */
export function upgradeExerciseMuscles(ex) {
  const old = (a) => Array.isArray(a) && a.includes('bauch');
  if (!ex || (!old(ex.primary) && !old(ex.secondary))) return null;
  const split = ex.builtIn ? ABS_SPLIT[ex.id] : null;
  const uniq = (a) => [...new Set(a)];
  const primary = uniq((ex.primary || []).flatMap((m) => (m === 'bauch' ? (split ? [split[0]] : ABS) : [m])));
  const secondary = (ex.secondary || []).flatMap((m) => (m === 'bauch' ? ABS : [m]));
  if (split && (ex.primary || []).includes('bauch')) secondary.push(split[1]);
  return { ...ex, primary, secondary: uniq(secondary).filter((m) => !primary.includes(m)) };
}
