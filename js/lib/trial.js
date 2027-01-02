// Neue Bedienung in Erprobung (nur Testversion): Jede Aenderung hat einen eigenen Schalter auf #/erprobung
// (views/trial.js). Alle sind ab Werk aus. Gefragt wird mit trial('id'), in freigegebenen Versionen immer false.
// Der Stand liegt in settings.trial und faehrt im Backup mit; mit den Beispieldaten uebernimmt die App ihn von einer Kopie in localStorage.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { TEST } from '../channel.js';

const KEY = 'training-trial';

const lastDone = () => db.doneSessions().slice(-1)[0];
/** id, Gruppe, Name, ein Satz dazu, href: wo man es sieht (Zeichenkette oder Funktion, die auch null liefern darf), area: nur mit diesem Bereich */
const ALL = [
  { id: 'next', group: $t('Start##Tab'), name: $t('Immer der nächste Schritt'), text: $t('Verpasstes nachholen, nach dem Training und an freien Tagen das nächste Workout sehen'), href: '#/start' },
  { id: 'missing', group: $t('Start##Tab'), name: $t('Was fehlt noch?'), text: $t('Welche Muskeln diese Woche noch Sätze brauchen und ob dein Plan sie bringt'), href: '#/start' },
  { id: 'short', group: $t('Im Workout'), name: $t('Weniger Zeit heute?'), text: $t('Dauer wählen, die App kürzt das Workout und zeigt vorher, was wegfällt'), href: '#/workout-auswahl' },
  { id: 'summary', group: $t('Nach dem Workout'), name: $t('Kürzere Zusammenfassung'), text: $t('Ein großer Rekord, Stand der Woche und was du beim nächsten Mal steigerst'), href: () => (lastDone() ? `#/zusammenfassung/${lastDone().id}` : null) },
  { id: 'take', area: 'balance', group: $t('Muskeln'), name: $t('Vorschläge mit einem Tipp'), text: $t('Das Plus in der Balance trägt den Vorschlag gleich ins Workout ein'), href: '#/muskelbalance' },
  { id: 'few', area: 'balance', group: $t('Muskeln'), name: $t('Kürzere Muskelliste'), text: $t('Die Balance zeigt erst sechs Muskeln, den Rest mit einem Tipp'), href: '#/muskelbalance' },
  { id: 'history', group: $t('Nachschlagen'), name: $t('Verlauf filtern'), text: $t('Nach Workout oder nur die mit einem deiner Bestwerte, dazu Pokale in der Liste'), href: '#/verlauf' },
  { id: 'move', area: 'sport', group: $t('Hauptsport'), name: $t('Bewegung zerlegt'), text: $t('Eine typische Bewegung deiner Sportart in 3D, zu finden bei „Hauptsport“'), href: '#/sport' },
];

/** Werbeplaetze (components/ad.js) mit eigenem Schalter auf #/werbeplaetze: erst was am wenigsten auffaellt */
const ADS = [
  { id: 'adDeals', name: $t('Seite „Vorteile“'), text: $t('Alle Partner an einem Ort in den Einstellungen, nur für die, die danach suchen'), href: '#/vorteile' },
  { id: 'adSummary', name: $t('Nach dem Workout'), text: $t('Ganz unten in der Zusammenfassung, aber nicht bei einem Meilenstein'), href: () => (lastDone() ? `#/zusammenfassung/${lastDone().id}` : null) },
  { id: 'adExercise', name: $t('Passend zur Übung'), text: $t('Unter der Ausführung, nur bei Übungen mit Band, Langhantel oder Landmine'), href: '#/uebung/rudern-band' },
  { id: 'adWorkout', name: $t('Workout eines Partners'), text: $t('Ein fertiges Workout unter deinen eigenen, das du übernehmen kannst'), href: '#/workout-auswahl' },
  { id: 'adStart', name: $t('Auf Start'), text: $t('Unter den Kacheln, nicht während eines Workouts'), href: '#/start' },
  { id: 'adList', name: $t('In der Übungsliste'), text: $t('Ganz oben, sobald du nach Widerstandsband filterst'), href: '#/uebungen' },
];

function flags() {
  let stored = null;
  if (db.inSandbox && !db.state.settings.trial) try { stored = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* egal */ }
  return db.state.settings.trial || stored || {};
}
/** Ist die Aenderung eingeschaltet? */
export const trial = (id) => TEST && flags()[id] === true;

// Ganze Bereiche mit eigenem Schalter im Testbereich (views/lab.js): Muskelbalance und Hauptsport, die der
// Nutzer noch einmal ueberarbeiten will, der neue Trainingsplan, das Training fuer zuhause, Jahresrueckblick und Jahresvorsaetze. Ausgeschaltet fehlen sie ueberall, gespeichert bleibt alles.
const AREAS = { balance: 'areaBalance', sport: 'areaSport', system: 'areaSystem', plan: 'areaPlan', home: 'areaHome', year: 'areaYear', vows: 'areaVows' };
/**
 * „Plan, Sport und Balance“: Wochenplan, Hauptsport und Muskelbalance als ein System, mit eigenen Seiten und eigener Kachel auf
 * Start (views/week.js, views/sport-hub.js, views/balance.js, components/today-card.js). Es braucht Sport und Balance, darum gelten
 * beide dann als eingeschaltet. Ausgeschaltet ist alles wie vorher.
 */
export const systemOn = () => trial(AREAS.system);
export const balanceOn = () => trial(AREAS.balance) || systemOn();
/** Ist er aus, gibt es fuer die App keine Sportart: sport() und sports() in lib/sport.js sind dann leer */
export const sportOn = () => trial(AREAS.sport) || systemOn();
/** „Neuen Trainingsplan erstellen“ im Wochenplan (#/neuer-plan, views/onboarding.js) */
export const newPlanOn = () => trial(AREAS.plan);
/** Training fuer zuhause (#/zuhause, views/home-workout.js) */
export const homeOn = () => trial(AREAS.home);
/** Jahresrueckblick (lib/year-review.js) */
export const yearOn = () => trial(AREAS.year);
/** Jahresvorsaetze (lib/vows.js) */
export const vowsOn = () => trial(AREAS.vows);
export const setArea = (id, on) => setTrial({ [AREAS[id]]: on });

/** Die Versuche, die es gerade gibt */
export const trials = () => ALL.filter((t) => (systemOn() ? !REPLACED.has(t.id) : !t.area || trial(AREAS[t.area])));
// Das neue System bringt eigene Seiten und eine eigene Kachel mit: Diese Schalter haetten dann keine Wirkung
const REPLACED = new Set(['next', 'take', 'few']);
export const adPlaces = () => ADS;
/** Ist der Werbeplatz eingeschaltet? place: 'start', 'summary', 'exercise', 'list', 'workout' oder 'deals' */
export const adOn = (place) => trial(`ad${place[0].toUpperCase()}${place.slice(1)}`);
export const trialCount = () => trials().filter((t) => trial(t.id)).length;
/** Eine oder mehrere schalten: { id: true | false } */
export async function setTrial(patch) {
  const next = { ...flags(), ...patch };
  if (!db.inSandbox) try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) { /* Privat-Modus */ }
  await db.saveSettings({ trial: next });
}
