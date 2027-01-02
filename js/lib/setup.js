// Einrichtung beim ersten Start: Stand, Ziele und Trainingstage (views/onboarding.js, components/tour.js).
//
// settings.onboarding: 'survey' (Umfrage steht an), 'tour' (Umfrage fertig, Rundgang laeuft) oder null (fertig).
// Nur eine neue Datenbank beginnt mit 'survey' (db.js, seed); bestehende Installationen haben das Feld nicht.
// Dazu settings.goals (Ziele, Schluessel aus GOALS, das erste ist das Hauptziel), settings.level und settings.gear
// (Erfahrung und Ausstattung; gear ist seit 1.88 eine Liste, vorher ein einzelner Text), settings.gearMore (was man dazu oder im Homegym hat, EXTRAS), settings.focus (Schwerpunkt des Plans),
// settings.why (worauf man hinarbeitet: { id, text, date }, zum Motivieren, ohne Einfluss auf den Plan),
// settings.minutes (gewuenschte Dauer eines Workouts), settings.weekGoal (Workouts pro
// Woche; zaehlt fuer die Streak, solange kein Workout feste Tage hat, lib/streak.js) und settings.trackWeight (Kachel
// Koerpergewicht auf Start).
//
// Startplaene (data/plans.js): Beim ersten Start ersetzt applyStarter() den einfachen Plan aus dem Seed. Spaeter kann man sich
// einen neuen erstellen lassen (#/neuer-plan, noch im Testbereich); adoptPlan() uebernimmt ihn.
//
// Der Planbau kennt nur die Zahl der Tage. Welche es sind, zaehlt hier: Liegen sie dicht beieinander, empfiehlt recommended()
// einen Split, bei dem sich jeder Muskel trotzdem erholt, und arrange() legt die Workouts passend auf die Tage. Geht es
// nicht auf, sagt restProblem(), welche Muskeln muede waeren und welche Tage besser passen.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { templateKind } from './workout.js';
import { planRecovery, nameList, planDays, daySlots, hasEventPlan } from './plan.js';
import { weekGoal, weekState } from './streak.js';
import { WEEKDAYS } from './sport.js';
import { toLang } from './i18n-data.js';
import { fmtNum, dateKey, startOfWeek, addDays } from './format.js';
import { buildPlan, gearKind, EXTRA_IDS, splitsFor, cleanAnswers, profile, isStarter, splitPlace, DEFAULT_ANSWERS } from '../data/plans.js';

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
  { id: 'homegym', name: $t('Homegym'), sub: $t('Dein eigener Raum mit Geräten'), icon: 'home' },
  { id: 'kurzhanteln', name: $t('Kurzhanteln'), sub: $t('Zum Beispiel zu Hause, auch ohne Bank'), icon: 'dumbbell' },
  { id: 'park', name: $t('Calisthenics-Park'), sub: $t('Klimmzugstangen, Barren und eine niedrige Stange'), icon: 'sun' },
  { id: 'koerper', name: $t('Ohne Geräte'), sub: $t('Zu Hause, nur mit deinem Körper'), icon: 'body' },
];
/** Was man zu Hause noch haben kann (EXTRA_IDS in data/plans.js) */
export const EXTRAS = {
  bank: { name: $t('Hantelbank'), icon: 'gym' },
  stange: { name: $t('Klimmzugstange'), icon: 'minus' },
  kh: { name: $t('Kurzhanteln') },
  lh: { name: $t('Langhantel') },
  sz: { name: $t('SZ-Stange') },
  kb: { name: $t('Kettlebell') },
  rack: { name: $t('Rack') },
  barren: { name: $t('Dip-Barren') },
  kabel: { name: $t('Kabelzug mit Latzug') },
  beine: { name: $t('Beinstrecker und Beinbeuger') },
  band: { name: $t('Widerstandsband'), icon: 'band' },
  roller: { name: $t('Bauchroller') },
  laufband: { name: $t('Laufband') },
  rad: { name: $t('Fahrradergometer') },
  crosstrainer: { name: $t('Crosstrainer') },
  rudergeraet: { name: $t('Rudergerät') },
};
/** Die Geraete des Homegyms fuer die Frage danach, in Gruppen */
export const HOME_KIT = [
  { name: $t('Gewichte'), ids: ['kh', 'lh', 'sz', 'kb'] },
  { name: $t('Kraftgeräte'), ids: ['bank', 'rack', 'stange', 'barren', 'kabel', 'beine', 'band', 'roller'] },
  { name: $t('Ausdauergeräte'), ids: ['laufband', 'rad', 'crosstrainer', 'rudergeraet'] },
];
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
// answers: { goals, sex, level, gear: [ids], extras, focus, minutes, split, days: [wochentage], count: Workouts pro Woche, wenn die Tage noch offen sind }
const forPlan = ({ days = [], count = 0, ...rest }) => ({ ...rest, days: Math.min(days.length || count, MAX_DAYS) || DEFAULT_ANSWERS.days });
/** Moegliche Aufteilungen, die zur Zahl der Tage beste zuerst -> [id] */
const splitIds = (answers) => splitsFor(cleanAnswers(forPlan(answers))).map((s) => s.id);

/** Liegen zwei Trainingstage nebeneinander (Sonntag und Montag auch)? inRow: drei, und alle am Stueck */
const isNear = (days) => days.some((d) => days.includes((d + 1) % 7));
const inRow = (days) => days.length === 3 && days.some((d) => days.includes((d + 1) % 7) && days.includes((d + 2) % 7));

/** Alle Reihenfolgen einer Liste, die urspruengliche zuerst; A bleibt immer vor B */
function orders(list) {
  if (list.length < 2) return [list];
  const kind = (t) => splitPlace(t.name)[0].replace(/ [A-D]$/, '');
  return list.flatMap((t, i) => (list.slice(0, i).some((x) => kind(x) === kind(t)) ? [] : orders([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [t, ...rest])));
}
const putOn = (days, list, from = 0) => {
  const slots = distribute(days, list);
  const day = (i) => slots[(i + from) % slots.length].day; // from: der Durchlauf beginnt an einem spaeteren Tag
  return list.map((t) => ({ ...t, days: slots.flatMap((s, i) => (s.ts.includes(t) ? [day(i)] : [])).sort((a, b) => a - b) }));
};
/**
 * Workouts auf die Tage legen: in der gewohnten Reihenfolge, ausser eine andere laesst den Muskeln mehr Zeit zum Erholen.
 * Kommen Workouts zweimal dran, bleibt die Reihenfolge, denn der Umfang rechnet damit; dann beginnt sie nur an einem anderen Tag.
 */
function arrange(days, list) {
  const usual = putOn(days, list);
  if (!planRecovery(usual).conflicts.length) return usual;
  const twice = days.length > list.length;
  let best = null;
  for (const plan of twice ? days.map((d, i) => putOn(days, list, i)) : orders(list).map((o) => putOn(days, o))) {
    const r = planRecovery(plan);
    const score = r.conflicts.length * 10 + r.strain + r.rest * 0.1; // wie bestMove in lib/plan.js
    if (!best || score < best.score - 1e-9) best = { plan, score };
  }
  return twice ? best.plan : best.plan.map((t, order) => ({ ...t, order }));
}

const picks = new Map(); // Antworten -> empfohlene Aufteilung; die Umfrage fragt bei jedem Zeichnen mehrmals
/**
 * Empfohlene Aufteilung: die erste, bei der an diesen Tagen jeder Muskel erholt wieder drankommt. Ganzkoerper an zwei Tagen
 * hintereinander nur, wenn es nichts anderes gibt; bei drei Tagen am Stueck zuerst Push/Pull/Beine, da ueberschneidet sich nichts.
 */
function recommended(answers) {
  const ids = splitIds(answers), days = answers.days || [];
  if (!days.length || ids.length < 2) return ids[0];
  const key = JSON.stringify([ids, { ...answers, split: '' }]);
  if (picks.has(key)) return picks.get(key);
  if (days.length <= 3 && isNear(days)) {
    const last = (id) => (id === 'voll' ? 2 : id === 'ppl' && inRow(days) ? 0 : 1);
    ids.sort((x, y) => last(x) - last(y));
  }
  let best = null;
  for (const id of ids) {
    const { conflicts, strain } = planRecovery(starterPlan({ ...answers, split: id }));
    if (!best || strain < best.strain - 1e-9) best = { id, strain };
    if (!conflicts.length) { best = { id }; break; }
  }
  if (picks.size > 40) picks.clear();
  picks.set(key, best.id);
  return best.id;
}

/** Aufteilungen zu den Antworten, die empfohlene zuerst -> [{ id, name, sub }] */
export function splitsOf(answers) {
  const first = recommended(answers);
  return [first, ...splitIds(answers).filter((id) => id !== first)].map((id) => ({ id, ...SPLIT_INFO[id] }));
}

/** Was der Planbau daraus macht (Vorgaben ergaenzt, Aufteilung und Schwerpunkt entschieden) */
export const planBasis = (answers) => cleanAnswers({ ...forPlan(answers), split: splitIds(answers).includes(answers.split) ? answers.split : recommended(answers) });

/**
 * Bleibt an den gewaehlten Tagen zu wenig Zeit zum Erholen? -> null oder ein Satz mit den Muskeln und dem, was hilft: die
 * empfohlene Aufteilung oder ein anderer Tag
 */
export function restProblem(answers) {
  const days = answers.days || [], split = planBasis(answers).split;
  if (!days.length) return null;
  const list = workoutsFor({ ...answers, split });
  const tired = (d) => planRecovery(arrange(d, list)).conflicts;
  const now = tired(days);
  if (!now.length) return null;
  const count = new Map();
  now.forEach((c) => c.muscles.forEach((m) => count.set(m.name, (count.get(m.name) || 0) + m.fatigue)));
  const names = nameList([...count].sort((x, y) => y[1] - x[1]).map(([n]) => n), 3);
  const other = recommended(answers) !== split && !planRecovery(starterPlan({ ...answers, split: '' })).conflicts.length;
  if (other) return $t`An deinen Tagen bleibt mit diesem Split zu wenig Zeit zum Erholen (${names}). Besser passt die Empfehlung.`;
  // Einen Tag verlegen reicht fast immer; am liebsten dorthin, wo daneben frei ist
  const near = (d) => d.filter((x) => d.includes((x + 1) % 7)).length;
  const moves = days.flatMap((from) => WEEKDAYS.map((_, to) => to).filter((to) => !days.includes(to))
    .map((to) => ({ from, to, d: [...days.filter((x) => x !== from), to].sort((x, y) => x - y) })));
  const mv = moves.sort((x, y) => near(x.d) - near(y.d)).find(({ d }) => !tired(d).length);
  return mv ? $t`An deinen Tagen bleibt zu wenig Zeit zum Erholen (${names}). Besser wäre ${WEEKDAYS[mv.to]} statt ${WEEKDAYS[mv.from]}.`
    : $t`An deinen Tagen bleibt wenig Zeit zum Erholen (${names}). Fühlst du dich müde, lass einen Tag aus.`;
}

/** Hat bei so wenigen Workouts nicht alles einen Platz, womit man trainiert? -> null oder ein Satz dazu */
export function placeProblem(answers) {
  const { left } = planBasis(answers);
  return left.length ? $t`Für alles, womit du trainierst, sind es zu wenige Workouts pro Woche. Nicht im Plan: ${nameList(GEAR.filter((g) => left.includes(g.id)).map((g) => g.name))}.` : null;
}

/** Warum der Plan so aussieht -> [{ icon, title, text }]; list: die fertigen Vorlagen */
export function planReasons(answers, list) {
  const a = planBasis(answers), P = profile(a);
  const studio = a.gear.includes('studio'), bare = a.gear.every((g) => ['park', 'koerper'].includes(gearKind(g, a.extras))), fresh = a.level === 'neu';
  const goal = GOALS.find((g) => g.id === a.goals[0]);
  const GOAL_TEXT = {
    muskeln: bare ? $t('Viele wirksame Sätze für jeden Muskel. Ohne Gewichte heißt das: so viele Wiederholungen, dass am Ende höchstens noch zwei gehen würden.') : $t('Viele wirksame Sätze für jeden Muskel, meist mit 6 bis 12 Wiederholungen.'),
    kraft: !studio && !(a.gear.includes('homegym') && a.extras.includes('lh')) ? $t('Schwere Varianten mit wenigen Wiederholungen, so weit es ohne Langhantel geht.')
      : fresh ? $t('Erst sitzt die Technik mit 6 bis 10 Wiederholungen, danach wird es schwerer.') : $t('Die großen Übungen schwer, mit 4 bis 6 Wiederholungen.'),
    abnehmen: $t('Genug schwere Sätze, damit du Fett verlierst und keine Muskeln. Supersätze sparen Zeit.'),
    rekomp: $t('Die großen Übungen in Ruhe, die kleinen als Supersatz. Am besten klappt beides zugleich am Anfang oder nach einer Pause. Iss dabei genug Eiweiß.'),
    fit: $t('Alle großen Muskeln mit überschaubarem Umfang.'),
    sport: P.jumps ? $t('Erst Schnellkraft mit Sprüngen oder Würfen, danach Kraft.') : $t('Kraft mit mittleren Wiederholungen. Für Sprünge plane mindestens 40 Minuten ein.'),
  };
  const out = [{ icon: goal.icon, title: P.id === 'rekomp' ? $t('Muskeln aufbauen und abnehmen') : goal.name, text: GOAL_TEXT[P.id] + (P.top ? ` ${$t('Die erste Übung ist schwerer, damit auch deine Kraft wächst.')}` : '') }];

  const easy = a.sex === 'w' && a.level !== 'profi';
  const gear = GEAR.filter((g) => a.gear.includes(g.id)), one = a.gear.length === 1 && a.gear[0];
  out.push({ icon: gear[0].icon, title: nameList(gear.map((g) => g.name)), text: !one
    ? $t('Jedes Workout ist für eins davon gebaut, für welches, steht im Namen. Zusammen bekommt jeder Muskel in der Woche, was er braucht.')
    : one === 'homegym' ? $t`Nur Übungen, für die deine Geräte reichen: ${nameList(EXTRA_IDS.homegym.filter((x) => a.extras.includes(x)).map((x) => EXTRAS[x].name))}.`
    : one === 'koerper' && !a.extras.includes('stange')
    ? a.extras.includes('band') ? $t('Mit dem Band trainierst du Rücken, Schultern und Arme, fürs Rudern hilft auch ein stabiler Tisch. Mit einer Klimmzugstange ginge noch mehr.')
      : $t('Für den Rücken brauchst du einen stabilen Tisch. Mit einer Klimmzugstange ginge noch mehr.')
    : fresh ? (studio ? $t('Vor allem Maschinen und Kabelzüge, dort lernst du die Bewegungen am schnellsten.') : $t('Einfache Varianten, die du nach und nach schwerer machst.'))
      : easy && one !== 'kurzhanteln' ? $t('Übungen für Geübte. Klimmzüge und Dips beginnen mit Varianten, bei denen du auf saubere Wiederholungen kommst.')
        : $t('Übungen für Geübte, mit mehr Sätzen als am Anfang.') });

  if (a.focus !== 'alle') {
    out.push(a.focus === 'po' ? { icon: 'body', title: $t('Schwerpunkt Po und Beine'), text: $t('Sie bekommen mehr Sätze, der Oberkörper bleibt im Plan.') }
      : { icon: 'biceps', title: $t('Schwerpunkt Oberkörper'), text: $t('Brust, Rücken, Schultern und Arme bekommen mehr Sätze, die Beine bleiben im Plan.') });
  }

  // Tage: Warum es dieser Split ist oder worauf man ohne feste Tage achten sollte
  const days = answers.days || [];
  if (days.length && a.split === recommended(answers) && a.split !== splitIds(answers)[0] && !planRecovery(list).conflicts.length) {
    out.push({ icon: 'calendar', title: $t('Passt zu deinen Tagen'), text: $t('Du trainierst an Tagen direkt hintereinander. So kommt trotzdem jeder Muskel erholt wieder dran.') });
  } else if (!days.length && a.split === 'voll' && a.days > 1 && a.days < 4) {
    out.push({ icon: 'calendar', title: $t('Lass dazwischen einen Tag frei'), text: $t('Jedes Workout trainiert den ganzen Körper. Nach einem Tag Pause sind die Muskeln wieder bereit.') });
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

/** Vorlagen zu den Antworten, in der Sprache der App. tag: siehe buildPlan */
const workoutsFor = (answers, tag = '') => buildPlan(planBasis(answers), tag)
  .map((t) => toLang('templates', { ...t, items: t.items.filter((it) => db.exercise(it.exerciseId)) }));
/** ... mit den Wochentagen aus den Antworten */
export const starterPlan = (answers, tag = '') => arrange(answers.days || [], workoutsFor(answers, tag));

/** Erster Start: den Plan aus dem Seed durch den passenden ersetzen. withDays: auch die Wochentage uebernehmen */
export async function applyStarter(answers, withDays) {
  const list = starterPlan(answers).map((t) => (withDays ? t : { ...t, days: [] }));
  await db.swapTemplates(db.state.templates.filter((t) => isStarter(t.id)).map((t) => t.id), list);
  await db.saveSettings({ plan: { ...(db.state.settings.plan || {}), alt: [] } });
}

/** Erster Start ohne Plan: Der aus dem Seed geht, man stellt sich seine Workouts selbst zusammen */
export const dropStarter = () => db.swapTemplates(db.state.templates.filter((t) => isStarter(t.id)).map((t) => t.id), []);

/**
 * Neuen Plan uebernehmen (#/neuer-plan). list: die angepassten Workouts, keep: die bisherigen behalten (ohne feste Tage) oder
 * loeschen, settings: Antworten der Umfrage. -> Funktion, die alles zuruecknimmt
 *
 * Die Streak rechnet mit dem heutigen Plan. Damit sie nicht abreisst, merkt sich settings.plan den alten: past gilt fuer die
 * Wochen vor dem Wechsel (lib/streak.js). Ist diese Woche schon geschafft, gehoert sie noch dazu. Der neue Plan gilt ab
 * since (lib/plan.js), damit nichts als verpasst dasteht: ab heute, oder ab morgen, wenn man heute schon trainiert hat.
 */
export async function adoptPlan(list, { keep, settings = {} }, now = new Date()) {
  const old = JSON.parse(JSON.stringify(db.state.templates)), st = db.state.settings;
  const was = Object.fromEntries(['plan', 'planWeek', ...Object.keys(settings)].map((k) => [k, st[k]]));
  const cfg = st.plan || {}, monday = startOfWeek(now);
  const slotsOf = (mode) => WEEKDAYS.flatMap((_, day) => daySlots(day, mode)).map((s) => [s.day, s.ts.map((t) => t.id)]);
  const before = dateKey(weekState(monday).ok ? addDays(monday, 7) : monday);
  const past = Array.isArray(cfg.past) ? cfg.past : [];
  const trained = db.doneSessions().some((s) => dateKey(new Date(s.startedAt)) === dateKey(now));
  const snap = { before, goal: weekGoal(), slots: slotsOf('normal'), event: hasEventPlan() ? slotsOf('event') : null };

  const fresh = list.map((t, order) => ({ ...t, order }));
  // Heisst ein bisheriges wie ein neues, bekommt es einen Zusatz
  const taken = new Set(list.map((t) => t.name));
  const rest = keep ? old.map((t, i) => ({ ...t, name: taken.has(t.name) ? $t`${t.name} (bisher)` : t.name, days: [], order: fresh.length + i })) : [];
  const alt = WEEKDAYS.map((_, day) => day).filter((day) => fresh.filter((t) => planDays(t).includes(day)).length > 1);
  await db.swapTemplates(old.map((t) => t.id), [...fresh, ...rest]);
  await db.saveSettings({
    ...settings, planWeek: {},
    plan: { ...cfg, alt, ...(keep ? {} : { event: false, eventAlt: [] }), since: dateKey(trained ? addDays(now, 1) : now), past: past.some((p) => p.before === before) ? past : [...past, snap] },
  });
  return async () => {
    await db.swapTemplates(db.state.templates.map((t) => t.id), old);
    await db.saveSettings(was);
  };
}

/** Verteilung als normalen Wochenplan speichern (der Plan fuer Turnierwochen bleibt) */
export async function savePlanDays(days) {
  const slots = distribute(days);
  db.state.templates.forEach((t) => { t.days = slots.filter((s) => s.ts.includes(t)).map((s) => s.day); });
  await db.putTemplates(db.state.templates);
  await db.saveSettings({ plan: { ...(db.state.settings.plan || {}), alt: slots.filter((s) => s.ts.length > 1).map((s) => s.day) } });
}
