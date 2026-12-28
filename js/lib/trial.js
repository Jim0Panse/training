// Neue Bedienung in Erprobung (nur Testversion): Jede Aenderung hat einen eigenen Schalter auf #/erprobung
// (views/trial.js). Alle sind ab Werk aus. Gefragt wird mit trial('id'), in freigegebenen Versionen immer false.
// Der Stand liegt in settings.trial und faehrt im Backup mit; der Testbereich uebernimmt ihn von einer Kopie in localStorage.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { TEST } from '../channel.js';
import { icon } from './icons.js';

const KEY = 'training-trial';

const lastDone = () => db.doneSessions().slice(-1)[0];
const lastExercise = () => { const s = lastDone(), it = s && s.items.find((x) => db.exercise(x.exerciseId)); return it && it.exerciseId; };
const firstTemplate = () => (db.state.templates[0] ? `#/vorlage/${db.state.templates[0].id}` : '#/vorlage/neu');
/** id, Gruppe, Name, ein Satz dazu, href: wo man es sieht (Zeichenkette oder Funktion, die auch null liefern darf) */
export const TRIALS = [
  { id: 'today', group: $t('Start##Tab'), name: $t('Karte „Heute dran“'), text: $t('Das offene Workout steht ganz oben und startet mit einem Tipp'), href: '#/start' },
  { id: 'next', group: $t('Start##Tab'), name: $t('Immer der nächste Schritt'), text: $t('Verpasstes nachholen, nach dem Training und an freien Tagen das nächste Workout sehen'), href: '#/start' },
  { id: 'missing', group: $t('Start##Tab'), name: $t('Was fehlt noch?'), text: $t('Welche Muskeln diese Woche noch Sätze brauchen und ob dein Plan sie bringt'), href: '#/start' },
  { id: 'calm', group: $t('Start##Tab'), name: $t('Hinweise unten'), text: $t('Backup und Jahresrückblick stehen unter den Kacheln, oben beginnt gleich dein Training'), href: '#/start' },
  { id: 'toplan', group: $t('Workouts planen'), name: $t('Wochenplan beim Starten'), text: $t('Kalender statt zweitem Timer in der Workout-Auswahl'), href: '#/workout-auswahl' },
  { id: 'fold', group: $t('Workouts planen'), name: $t('Übungen als kurze Zeilen'), text: $t('Beim Bearbeiten eines Workouts klappt ein Tipp eine Übung auf'), href: firstTemplate },
  { id: 'late', group: $t('Workouts planen'), name: $t('Am Tag nachtragen'), text: $t('Vergangenen Tag im Wochenplan antippen, Datum und Workout stehen schon da'), href: '#/wochenplan' },
  { id: 'pause', group: $t('Im Workout'), name: $t('Pausieren mit einem Tipp'), text: $t('Ein Tipp oben auf die Uhr pausiert das Workout'), href: '#/start' },
  { id: 'open', group: $t('Im Workout'), name: $t('Offene Übungen beim Beenden'), text: $t('Die Nachfrage nennt die Übungen, die noch fehlen'), href: '#/start' },
  { id: 'short', group: $t('Im Workout'), name: $t('Weniger Zeit heute?'), text: $t('Dauer wählen, die App kürzt das Workout und zeigt vorher, was wegfällt'), href: () => (trial('today') || trial('next') ? '#/start' : '#/workout-auswahl') },
  { id: 'busy', group: $t('Im Workout'), name: $t('Gerät besetzt'), text: $t('Übung über ihr Menü nach hinten schieben, statt sie zu tauschen'), href: '#/start' },
  { id: 'flash', group: $t('Im Workout'), name: $t('Pausenende leuchtet'), text: $t('Der Bildschirm leuchtet kurz auf, gut ohne Ton'), href: '#/start' },
  { id: 'summary', group: $t('Nach dem Workout'), name: $t('Kürzere Zusammenfassung'), text: $t('Ein großer Rekord, Stand der Woche und was du beim nächsten Mal steigerst'), href: () => (lastDone() ? `#/zusammenfassung/${lastDone().id}` : null) },
  { id: 'onerec', group: $t('Nach dem Workout'), name: $t('Ein Rekord je Übung'), text: $t('In einem alten Workout steht nur der wichtigste statt bis zu vier'), href: () => (lastDone() ? `#/verlauf/${lastDone().id}` : null) },
  { id: 'quick', group: $t('Übungen'), name: $t('Schnellfilter'), text: $t('„Schon gemacht“ und Muskelgruppen unter der Suche, Muskeln und Gerät in jeder Zeile'), href: '#/uebungen' },
  { id: 'stretch', group: $t('Übungen'), name: $t('Auswahl ohne Dehnübungen'), text: $t('Beim Hinzufügen erst da, wenn du sie suchst oder „Stretching“ antippst'), href: firstTemplate },
  { id: 'muscles', group: $t('Übungen'), name: $t('Haupt- oder Nebenmuskel umschalten'), text: $t('Statt ein-, zwei- oder dreimal zu tippen'), href: '#/neue-uebung' },
  { id: 'exercise', group: $t('Übungen'), name: $t('Übung in zwei Ansichten'), text: $t('Ausführung und deine Werte getrennt, statt einer langen Seite'), href: () => (lastExercise() ? `#/uebung/${lastExercise()}` : '#/uebungen') },
  { id: 'take', group: $t('Muskeln'), name: $t('Vorschläge mit einem Tipp'), text: $t('Das Plus in der Balance trägt den Vorschlag gleich ins Workout ein'), href: '#/muskelbalance' },
  { id: 'few', group: $t('Muskeln'), name: $t('Kürzere Muskelliste'), text: $t('Die Balance zeigt erst sechs Muskeln, den Rest mit einem Tipp'), href: '#/muskelbalance' },
  { id: 'explain', group: $t('Muskeln'), name: $t('Effektive Sätze gleich erklärt'), text: $t('Die Erklärung steht über der Liste statt ganz unten'), href: '#/muskeln' },
  { id: 'history', group: $t('Nachschlagen'), name: $t('Verlauf filtern'), text: $t('Nach Workout oder nur die mit einem deiner Bestwerte, dazu Pokale in der Liste'), href: '#/verlauf' },
  { id: 'stats', group: $t('Nachschlagen'), name: $t('Statistik in Worten'), text: $t('Das Wichtigste als Sätze, die Zahlen in einer Karte, nie eine leere Woche'), href: '#/statistik' },
  { id: 'arrows', group: $t('Aufbau'), name: $t('Listen ohne Pfeile'), text: $t('In langen, gleichen Listen fällt der Pfeil in jeder Zeile weg'), href: '#/verlauf' },
  { id: 'settings', group: $t('Aufbau'), name: $t('Einstellungen in fünf Gruppen'), text: $t('Statt neun Überschriften mit je einer Zeile'), href: '#/einstellungen' },
  { id: 'sport', group: $t('Aufbau'), name: $t('Hauptsport neu sortiert'), text: $t('Zeiten und Einträge zuerst, Muskeln und Belastung zugeklappt'), href: '#/sport' },
  { id: 'plan', group: $t('Aufbau'), name: $t('Bereich „Plan“'), text: $t('Woche, Workouts und Übungen an einem Ort, statt „Übungen“ in der Leiste'), href: '#/plan' },
];

function flags() {
  let stored = null;
  if (db.inSandbox) try { stored = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* egal */ }
  return db.state.settings.trial || stored || {};
}
/** Ist die Aenderung eingeschaltet? */
export const trial = (id) => TEST && flags()[id] === true;
/** Pfeil am Ende einer Zeile in langen, gleichen Listen; mit „Listen ohne Pfeile“ faellt er weg */
export const rowArrow = () => (trial('arrows') ? '' : icon('chevronRight', 'chev'));
export const trialCount = () => TRIALS.filter((t) => trial(t.id)).length;
/** Eine oder mehrere schalten: { id: true | false } */
export async function setTrial(patch) {
  const next = { ...flags(), ...patch };
  if (!db.inSandbox) try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) { /* Privat-Modus */ }
  await db.saveSettings({ trial: next });
}
