// Einschaetzung eines Workouts: vier Knoepfe von „Leicht“ bis „Zu viel“. Steht unten im laufenden Workout (dort statt einer
// Notiz, Wunsch des Nutzers) und beim Bearbeiten eines Workouts; Zusammenfassung und Verlauf zeigen die Antwort.
// Gespeichert als session.feel, 1 bis 4 oder null.

import { $t } from '../lib/i18n.js';
import { on } from '../lib/dom.js';

const FEEL = ['', $t('Leicht##Workout'), $t('Passend##Workout'), $t('Fordernd##Workout'), $t('Zu viel##Workout')];
const dots = (n) => `<span class="cy-lv" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'f' : ''}"></i>`).join('')}</span>`;

export const feelHTML = (v) => `<section class="card feel-card mt-16"><h2 class="feel-q" id="feel-q">${$t('Wie war dein Workout?')}</h2>
  <div class="cy-pick cy-energy" role="group" aria-labelledby="feel-q">${[1, 2, 3, 4].map((n) => `<button type="button" data-feel="${n}" class="${v === n ? 'on' : ''}" aria-pressed="${v === n}">${dots(n)}${FEEL[n]}</button>`).join('')}</div></section>`;

/** Die Antwort als Zeile, leer ohne Einschaetzung */
export const feelNoteHTML = (v) => (FEEL[v] ? `<div class="info-note mt-12 feel-note">${dots(v)}<span>${$t`Deine Einschätzung: ${FEEL[v]}`}</span></div>` : '');

/** of(): das Workout, saved(): danach. Ein zweiter Tipp nimmt die Antwort zurueck. -> off() */
export const bindFeel = (root, of, saved = () => {}) => on(root, 'click', '[data-feel]', (e, b) => {
  const s = of(), v = Number(b.dataset.feel);
  if (!s) return;
  s.feel = s.feel === v ? null : v;
  root.querySelectorAll('[data-feel]').forEach((x) => {
    const is = Number(x.dataset.feel) === s.feel;
    x.classList.toggle('on', is);
    x.setAttribute('aria-pressed', String(is));
  });
  saved();
});
