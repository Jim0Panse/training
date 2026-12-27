// Neue Bedienung in Erprobung (nur Testversion): Jede groessere Aenderung hat einen eigenen Schalter auf #/erprobung
// (views/trial.js). Alle sind ab Werk aus. Gefragt wird mit trial('id'), in freigegebenen Versionen immer false.
// Der Stand liegt in settings.trial und faehrt im Backup mit; der Testbereich uebernimmt ihn von einer Kopie in localStorage.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { TEST } from '../channel.js';

const KEY = 'training-trial';

/** id, Gruppe, Name, ein Satz dazu, href: wo man es sieht (Zeichenkette oder Funktion, die auch null liefern darf) */
export const TRIALS = [
  { id: 'next', group: $t('Start##Tab'), name: $t('Immer der nächste Schritt'), text: $t('Verpasstes nachholen, nach dem Training und an freien Tagen das nächste Workout sehen'), href: '#/start' },
  { id: 'missing', group: $t('Start##Tab'), name: $t('Was fehlt noch?'), text: $t('Welche Muskeln diese Woche noch Sätze brauchen und ob dein Plan sie bringt'), href: '#/start' },
  { id: 'calm', group: $t('Start##Tab'), name: $t('Hinweise unten'), text: $t('Backup und Jahresrückblick stehen unter den Kacheln, oben beginnt gleich dein Training'), href: '#/start' },
  { id: 'plan', group: $t('Aufbau'), name: $t('Bereich „Plan“'), text: $t('Woche, Workouts und Übungen an einem Ort, statt „Übungen“ in der Leiste'), href: '#/plan' },
];

function flags() {
  let stored = null;
  if (db.inSandbox) try { stored = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* egal */ }
  return db.state.settings.trial || stored || {};
}
/** Ist die Aenderung eingeschaltet? */
export const trial = (id) => TEST && flags()[id] === true;
export const trialCount = () => TRIALS.filter((t) => trial(t.id)).length;
/** Eine oder mehrere schalten: { id: true | false } */
export async function setTrial(patch) {
  const next = { ...flags(), ...patch };
  if (!db.inSandbox) try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) { /* Privat-Modus */ }
  await db.saveSettings({ trial: next });
}
