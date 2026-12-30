// Einrichtung beim ersten Start: Stand, Ziele und Trainingstage (views/onboarding.js, components/tour.js).
//
// settings.onboarding: 'survey' (Umfrage steht an), 'tour' (Umfrage fertig, Rundgang laeuft) oder null (fertig).
// Nur eine neue Datenbank beginnt mit 'survey' (db.js, seed); bestehende Installationen haben das Feld nicht.
// Dazu settings.goals (Ziele, Schluessel aus GOALS, das erste ist das Hauptziel), settings.level und settings.gear
// (Erfahrung und Ausstattung), settings.gearMore (dazu Bank oder Klimmzugstange), settings.focus (Schwerpunkt des Plans),
// settings.why (worauf man hinarbeitet: { id, text, date }, zum Motivieren, ohne Einfluss auf den Plan),
// settings.minutes (gewuenschte Dauer eines Workouts), settings.weekGoal (Workouts pro
// Woche; zaehlt fuer die Streak, solange kein Workout feste Tage hat, lib/streak.js) und settings.trackWeight (Kachel
// Koerpergewicht auf Start).
//
// Startplaene (data/plans.js): Beim ersten Start ersetzt applyStarter() den einfachen Plan aus dem Seed. Wer die
// Einrichtung wiederholt, behaelt seine Workouts; addStarter() legt den neuen Plan nur auf Wunsch dazu.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { uid } from './dom.js';
import { templateKind } from './workout.js';
import { toLang } from './i18n-data.js';
import { fmtNum } from './format.js';
import { buildPlan, splitsFor, cleanAnswers, profile, isStarter, DEFAULT_ANSWERS } from '../data/plans.js';

export const GOALS = [
  { id: 'muskeln', name: $t('Muskeln aufbauen'), icon: 'dumbbell' },
  { id: 'kraft', name: $t('Stärker werden'), icon: 'trendUp' },
  { id: 'abnehmen', name: $t('Abnehmen'), icon: 'scale' },
  { id: 'fit', name: $t('Fit und gesund bleiben'), icon: 'body' },
  { id: 'sport', name: $t('Besser im Sport werden'), icon: 'trophy' },
];

export const LEVELS = [
  { id: 'neu', name: $t('Ich fange gerade an'), sub: $t('Oder ich steige nach einer langen Pause wieder ein'), icon: 'play' },
  { id: 'geuebt', name: $t('Ich trainiere schon länger'), sub: $t('Seit mindestens einem halben Jahr, die Grundübungen kenne ich'), icon: 'flame' },
  { id: 'profi', name: $t('Ich bin sehr erfahren'), sub: $t('Seit mehr als zwei Jahren regelmäßig, ich vertrage viele Sätze'), icon: 'trophy' },
];
export const GEAR = [
  { id: 'studio', name: $t('Fitnessstudio'), sub: $t('Maschinen, Kabelzüge und freie Gewichte'), icon: 'gym' },
  { id: 'kurzhanteln', name: $t('Nur Kurzhanteln'), sub: $t('Zum Beispiel zu Hause, auch ohne Bank'), icon: 'dumbbell' },
  { id: 'park', name: $t('Calisthenics-Park'), sub: $t('Klimmzugstangen, Barren und eine niedrige Stange'), icon: 'sun' },
  { id: 'koerper', name: $t('Nur mein Körper'), sub: $t('Zu Hause, ohne Geräte'), icon: 'body' },
];
/** Was man zu Hause noch haben kann (EXTRA_IDS in data/plans.js) */
export const EXTRAS = {
  bank: { name: $t('Hantelbank'), icon: 'gym' },
  stange: { name: $t('Klimmzugstange'), icon: 'minus' },
};
export const FOCUS = [
  { id: 'alle', name: $t('Ausgewogen') },
  { id: 'ober', name: $t('Oberkörper') },
  { id: 'po', name: $t('Po und Beine') },
];

/** Worauf man hinarbeitet. ask: Beispiel im Textfeld, date: Frage nach dem Datum, wo es eins gibt */
export const WHYS = [
  { id: 'wiedersehen', name: $t('Ein Wiedersehen'), icon: 'heart', ask: $t('Mit wem?'), date: $t('Wann seht ihr euch?') },
  { id: 'treffen', name: $t('Klassentreffen'), icon: 'users', ask: $t('Zum Beispiel Jahrgangsfeier'), date: $t('Wann ist es so weit?') },
  { id: 'hochzeit', name: $t('Hochzeit'), icon: 'rings', ask: $t('Deine eigene oder von wem?'), date: $t('Wann ist die Hochzeit?') },
  { id: 'urlaub', name: $t('Urlaub'), icon: 'plane', ask: $t('Wohin geht es?'), date: $t('Wann geht es los?') },
  { id: 'sommer', name: $t('Der Sommer'), icon: 'sun', ask: $t('Worauf freust du dich?'), date: $t('Bis wann?') },
  { id: 'geburtstag', name: $t('Geburtstag'), icon: 'cake', ask: $t('Zum Beispiel mein 30.'), date: $t('Wann ist er?') },
  { id: 'wettkampf', name: $t('Wettkampf oder Lauf'), icon: 'trophy', ask: $t('Welcher?'), date: $t('Wann findet er statt?') },
  { id: 'test', name: $t('Sporttest'), icon: 'clock', ask: $t('Zum Beispiel Polizei oder Feuerwehr'), date: $t('Wann ist der Test?') },
  { id: 'fotos', name: $t('Fotoshooting'), icon: 'camera', ask: $t('Was für Fotos?'), date: $t('Wann ist es?') },
  { id: 'familie', name: $t('Meine Familie'), icon: 'home', ask: $t('Zum Beispiel mit den Kindern mithalten') },
  { id: 'neustart', name: $t('Ein Neuanfang'), icon: 'repeat', ask: $t('Was soll anders werden?') },
  { id: 'wohl', name: $t('Mich wohlfühlen'), icon: 'star', ask: $t('Woran merkst du es?') },
];
/** Eigener Eintrag: Hier ist der Text Pflicht */
export const OWN_WHY = { id: 'eigenes', name: $t('Etwas anderes'), icon: 'pencil', ask: $t('Worauf arbeitest du hin?'), date: $t('Gibt es ein Datum?') };
export const whyOf = (id) => (id === 'eigenes' ? OWN_WHY : WHYS.find((x) => x.id === id)) || null;

/** Aufteilungen aus data/plans.js (SPLITS): Name und in einem Satz, was sie ausmacht */
const SPLIT_INFO = {
  voll: { name: $t('Ganzkörper'), sub: $t('Jedes Mal alle großen Muskeln. Fällt ein Workout aus, fehlt dir wenig.') },
  ou: { name: $t('Upper/Lower'), sub: $t('Oberkörper und Unterkörper im Wechsel.') },
  ouv: { name: $t('Upper/Lower/Ganzkörper'), sub: $t('Oberkörper, Unterkörper und einmal alles: Jeder große Muskel ist zweimal dran.') },
  ppl: { name: $t('Push/Pull/Beine'), sub: $t('Drücken, Ziehen, Beine: Jeder Muskel ist einmal dran, dafür mit vielen Sätzen.') },
  torso: { name: $t('Torso/Arme und Beine'), sub: $t('Brust, Rücken und Schultern an einem Tag, Arme und Beine am nächsten.') },
  pplou: { name: $t('Push/Pull/Beine + Upper/Lower'), sub: $t('Zwei bekannte Splits in einer Woche: Jeder große Muskel ist zweimal dran.') },
  fuenfer: { name: $t('Klassischer 5er-Split'), sub: $t('Brust, Rücken, Beine, Schultern, Arme: ein Tag je Muskelgruppe.') },
  ppl2: { name: $t('Push/Pull/Beine, zweimal'), sub: $t('Drücken, Ziehen, Beine: jeder Muskel zweimal pro Woche.') },
  ou3: { name: $t('Upper/Lower, dreimal'), sub: $t('Jeder Muskel ist dreimal dran, dafür mit weniger Sätzen je Workout.') },
  oup: { name: $t('Upper/Lower mit Schwerpunkt'), sub: $t('Oberkörper und Unterkörper im Wechsel, dein Schwerpunkt ist dreimal dran.') },
  arnold: { name: $t('Arnold-Split'), sub: $t('Brust und Rücken, Schultern und Arme, Beine: alles zweimal pro Woche.') },
};

export const setupState = () => db.state.settings.onboarding || null;
export const setSetupState = (v) => db.saveSettings({ onboarding: v });
/** Zeigt Start das Koerpergewicht? (an, solange man es nicht ausschaltet) */
export const tracksWeight = () => db.state.settings.trackWeight !== false;

/** Abstand des Pausentons, der zum Hauptziel passt: schwere Saetze und Spruenge brauchen laengere Pausen */
export const suggestInterval = (goals) => ({ kraft: 120, muskeln: 90, sport: 90 })[goals[0]] || 60;

// ---------- Trainingstage ----------
const SUGGEST = { 1: [2], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
export const MAX_DAYS = 6; // ein Tag Pause bleibt
/** Gut verteilte Wochentage fuer n Workouts (0 = Montag) */
export const suggestDays = (n) => [...(SUGGEST[n] || [])];

/** Alle Workouts, Unter- und Oberkoerper abwechselnd (gibt es nur eine Art: in der Reihenfolge der Auswahl) */
export function alternating() {
  const list = db.state.templates;
  const low = list.filter((t) => templateKind(t) === 'lower');
  const rest = list.filter((t) => !low.includes(t));
  const out = [];
  for (let i = 0; i < Math.max(low.length, rest.length); i++) out.push(...[low[i], rest[i]].filter(Boolean));
  return out;
}

/**
 * Workouts auf die Tage verteilen -> [{ day, ts }]. Mehr Tage als Workouts: Es geht wieder von vorn los.
 * Weniger Tage: Mehrere Workouts teilen sich einen Tag und wechseln sich dort ab, so kommt jedes dran.
 */
export function distribute(days, seq = alternating()) {
  const list = [...days].sort((a, b) => a - b);
  const n = list.length;
  if (!seq.length || !n) return [];
  if (n >= seq.length) return list.map((day, i) => ({ day, ts: [seq[i % seq.length]] }));
  if (n === seq.length - 1) return list.map((day, i) => ({ day, ts: i === n - 1 ? seq.slice(i) : [seq[i]] }));
  return list.map((day, i) => ({ day, ts: seq.filter((t, j) => j % n === i) }));
}

// ---------- Startplaene ----------
// answers: { goals, sex, level, gear, extras, focus, minutes, split, days: [wochentage], count: Workouts pro Woche, wenn die Tage noch offen sind }
const forPlan = ({ days = [], count = 0, ...rest }) => ({ ...rest, days: Math.min(days.length || count, MAX_DAYS) || DEFAULT_ANSWERS.days });
/** Aufteilungen zu den Antworten, die empfohlene zuerst -> [{ id, name, sub }] */
export const splitsOf = (answers) => splitsFor(cleanAnswers(forPlan(answers))).map(({ id }) => ({ id, ...SPLIT_INFO[id] }));

/** Was der Planbau daraus macht (Vorgaben ergaenzt, Aufteilung und Schwerpunkt entschieden) */
export const planBasis = (answers) => cleanAnswers(forPlan(answers));

/** Warum der Plan so aussieht -> [{ icon, title, text }]; list: die fertigen Vorlagen */
export function planReasons(answers, list) {
  const a = planBasis(answers), P = profile(a);
  const studio = a.gear === 'studio', fresh = a.level === 'neu';
  const goal = GOALS.find((g) => g.id === a.goals[0]);
  const GOAL_TEXT = {
    muskeln: ['park', 'koerper'].includes(a.gear) ? $t('Viele wirksame Sätze für jeden Muskel. Ohne Gewichte heißt das: so viele Wiederholungen, dass am Ende höchstens noch zwei gehen würden.') : $t('Viele wirksame Sätze für jeden Muskel, meist mit 6 bis 12 Wiederholungen.'),
    kraft: !studio ? $t('Schwere Varianten mit wenigen Wiederholungen, so weit es ohne Langhantel geht.')
      : fresh ? $t('Erst sitzt die Technik mit 6 bis 10 Wiederholungen, danach wird es schwerer.') : $t('Die großen Übungen schwer, mit 4 bis 6 Wiederholungen.'),
    abnehmen: $t('Genug schwere Sätze, damit du Fett verlierst und keine Muskeln. Supersätze sparen Zeit.'),
    rekomp: $t('Die großen Übungen in Ruhe, die kleinen als Supersatz. Am besten klappt beides zugleich am Anfang oder nach einer Pause. Iss dabei genug Eiweiß.'),
    fit: $t('Alle großen Muskeln mit überschaubarem Umfang.'),
    sport: P.jumps ? $t('Erst Schnellkraft mit Sprüngen oder Würfen, danach Kraft.') : $t('Kraft mit mittleren Wiederholungen. Für Sprünge plane mindestens 40 Minuten ein.'),
  };
  const out = [{ icon: goal.icon, title: P.id === 'rekomp' ? $t('Muskeln aufbauen und abnehmen') : goal.name, text: GOAL_TEXT[P.id] + (P.top ? ` ${$t('Die erste Übung ist schwerer, damit auch deine Kraft wächst.')}` : '') }];

  const easy = a.sex === 'w' && a.level !== 'profi';
  const gear = GEAR.find((g) => g.id === a.gear);
  out.push({ icon: gear.icon, title: gear.name, text: a.gear === 'koerper' && !a.extras.includes('stange')
    ? $t('Für den Rücken brauchst du einen stabilen Tisch. Mit einer Klimmzugstange ginge noch mehr.')
    : fresh ? (studio ? $t('Vor allem Maschinen und Kabelzüge, dort lernst du die Bewegungen am schnellsten.') : $t('Einfache Varianten, die du nach und nach schwerer machst.'))
      : easy && a.gear !== 'kurzhanteln' ? $t('Übungen für Geübte. Klimmzüge und Dips beginnen mit Varianten, bei denen du auf saubere Wiederholungen kommst.')
        : $t('Übungen für Geübte, mit mehr Sätzen als am Anfang.') });

  if (a.focus !== 'alle') {
    out.push(a.focus === 'po' ? { icon: 'body', title: $t('Schwerpunkt Po und Beine'), text: $t('Sie bekommen mehr Sätze, der Oberkörper bleibt im Plan.') }
      : { icon: 'biceps', title: $t('Schwerpunkt Oberkörper'), text: $t('Brust, Rücken, Schultern und Arme bekommen mehr Sätze, die Beine bleiben im Plan.') });
  }

  // Ausdauer pro Woche: bei mehr Tagen als Workouts kommen die ersten zweimal dran
  const cardio = list.reduce((sum, t, i) => sum + (i < a.days - list.length ? 2 : 1) * t.items.reduce((x, it) => x + (db.exercise(it.exerciseId).category === 'cardio' ? it.seconds / 60 : 0), 0), 0);
  const slim = a.goals.includes('abnehmen');
  if (cardio) {
    out.push({ icon: 'timer', title: $t`${fmtNum(cardio, 0)} Minuten Ausdauer pro Woche`, text: slim && cardio < 150
      ? $t('Jeweils am Ende. Zum Abnehmen sind 150 Minuten ein gutes Ziel: Geh an freien Tagen zügig spazieren.') : $t('Jeweils am Ende, so zügig, dass du dich noch unterhalten kannst.') });
  } else if (slim) {
    out.push({ icon: 'timer', title: $t('Beweg dich auch an freien Tagen'), text: $t('Für Ausdauer reicht die Zeit im Workout nicht. Zum Abnehmen sind 150 Minuten pro Woche ein gutes Ziel, zum Beispiel zügiges Gehen.') });
  }
  return out;
}

/** Vorlagen zu den Antworten, mit Tagen, in der Sprache der App. tag: siehe buildPlan */
export function starterPlan(answers, tag = '') {
  const days = answers.days || [];
  const list = buildPlan(forPlan(answers), tag)
    .map((t) => toLang('templates', { ...t, items: t.items.filter((it) => db.exercise(it.exerciseId)) }));
  const slots = distribute(days, list);
  return list.map((t) => ({ ...t, days: slots.filter((s) => s.ts.includes(t)).map((s) => s.day) }));
}

/** Erster Start: den Plan aus dem Seed durch den passenden ersetzen. withDays: auch die Wochentage uebernehmen */
export async function applyStarter(answers, withDays) {
  const list = starterPlan(answers).map((t) => (withDays ? t : { ...t, days: [] }));
  await db.swapTemplates(db.state.templates.filter((t) => isStarter(t.id)).map((t) => t.id), list);
  await db.saveSettings({ plan: { ...(db.state.settings.plan || {}), alt: [] } });
}

/** Erster Start ohne Plan: Der aus dem Seed geht, man stellt sich seine Workouts selbst zusammen */
export const dropStarter = () => db.swapTemplates(db.state.templates.filter((t) => isStarter(t.id)).map((t) => t.id), []);

/** Spaeter: den Plan zu den vorhandenen Workouts dazulegen, ohne Wochentage, damit der Wochenplan bleibt, wie er ist */
export async function addStarter(answers) {
  const from = Math.max(-1, ...db.state.templates.map((t) => t.order ?? 0)) + 1;
  await db.swapTemplates([], starterPlan(answers, `-${uid()}`).map((t, i) => ({ ...t, days: [], order: from + i })));
}

/** Verteilung als normalen Wochenplan speichern (der Plan fuer Turnierwochen bleibt) */
export async function savePlanDays(days) {
  const slots = distribute(days);
  db.state.templates.forEach((t) => { t.days = slots.filter((s) => s.ts.includes(t)).map((s) => s.day); });
  await db.putTemplates(db.state.templates);
  await db.saveSettings({ plan: { ...(db.state.settings.plan || {}), alt: slots.filter((s) => s.ts.length > 1).map((s) => s.day) } });
}
