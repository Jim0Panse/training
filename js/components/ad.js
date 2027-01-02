// Werbeplaetze (in Erprobung, jeder mit eigenem Schalter auf #/werbeplaetze, lib/trial.js). Grundsaetze:
// - Jede Anzeige sagt „Anzeige“ und nennt den Partner (§ 6 DDG, § 5a UWG), sieht ueberall gleich aus und bewegt sich nicht.
// - Alle Nutzer sehen dasselbe. Ausgewaehlt wird hoechstens nach dem Inhalt der Seite, nie nach Trainings- oder
//   Gesundheitsdaten (App Store, Regel 2.5.18). Es wird nichts gezaehlt und nichts gesendet.
// - Nie im laufenden Workout, im Timer, beim Zyklus, im Gesundheitshinweis, vor einem Inhalt oder auf geteilten Bildern.
// Ein Tipp oeffnet nur das Blatt mit Angebot, Code und Erklaerung; erst dessen Knopf fuehrte zur Seite des Partners.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { PARTNERS, PLACES, BY_GEAR, PARTNER_WORKOUT } from '../data/partners.js';
import { adOn } from '../lib/trial.js';
import { templateMinutes, fmtEstimate } from '../lib/estimate.js';
import { targetText } from '../lib/workout.js';
import { openSheet } from './sheet.js';
import { undoBar } from './undo.js';
import { on, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const tagHTML = (p) => `<span class="ad-tag"><b>${$t('Anzeige')}</b>${esc(p.name)}</span>`;

const cardHTML = (id, { cls = '', ic, title, text, data } = {}) => {
  const p = PARTNERS[id];
  return `<button class="card ad ${cls}" type="button" ${data || `data-ad="${id}"`}>${icon(ic || p.icon, 'ad-ic')}
    <span class="grow">${tagHTML(p)}<strong>${esc(title || p.title)}</strong><small>${esc(text || p.text)}</small></span>${icon('chevronRight', 'chev')}</button>`;
};

/** Anzeige auf einem festen Platz ('start', 'summary', 'list'); leer, solange er ausgeschaltet ist */
export const adHTML = (place, cls = '') => (adOn(place) ? cardHTML(PLACES[place], { cls }) : '');
/** Auf der Seite einer Uebung: nur, wenn es zu ihrem Geraet etwas Passendes gibt */
export const gearAdHTML = (ex, cls = '') => (adOn('exercise') && BY_GEAR[ex.equipment] ? cardHTML(BY_GEAR[ex.equipment], { cls }) : '');

// ---------- Workout eines Partners ----------

function partnerTemplate() {
  const w = PARTNER_WORKOUT;
  const items = w.items.filter(([id]) => { const ex = db.exercise(id); return ex && !ex.archived; })
    .map(([exerciseId, sets, repsMin, repsMax]) => ({ exerciseId, sets, repsMin, repsMax, seconds: null, supersetGroup: null, note: '', startKg: null }));
  return {
    id: w.id, name: w.name, builtIn: false, order: Math.max(-1, ...db.state.templates.map((x) => x.order ?? 0)) + 1,
    note: '', cardNote: '', warmup: '', warmupItems: [], mobility: '', mobilityItems: [], days: [], eventDays: [], items,
  };
}
const workoutFacts = (t) => [t.items.length === 1 ? $t('1 Übung') : $t`${t.items.length} Übungen`, fmtEstimate(templateMinutes(t))].filter(Boolean).join('\u2003');

/** In der Auswahl der Workouts, nach den eigenen; weg, sobald es uebernommen ist */
export function workoutAdHTML(cls = '') {
  if (!adOn('workout') || db.template(PARTNER_WORKOUT.id)) return '';
  const t = partnerTemplate();
  return t.items.length ? cardHTML(PARTNER_WORKOUT.partner, { cls, title: t.name, text: workoutFacts(t), data: 'data-ad-workout' }) : '';
}

function openWorkout() {
  const t = partnerTemplate(), id = PARTNER_WORKOUT.partner;
  const s = openSheet({
    title: t.name,
    body: `<div class="ad-sheet">${tagHTML(PARTNERS[id])}<p class="ad-facts">${esc(workoutFacts(t))}</p>
      <div class="list mt-12">${t.items.map((it) => `<div class="row"><span class="grow row-title">${esc(db.exercise(it.exerciseId).name)}</span><span class="row-value">${esc(targetText(it))}</span></div>`).join('')}</div>
      <button class="btn mt-16" type="button" data-take>${icon('plus')}${$t('Zu meinen Workouts')}</button>
      <button class="btn btn-secondary mt-8" type="button" data-more>${$t('Angebot des Partners')}</button></div>`,
  });
  s.body.addEventListener('click', async (e) => {
    if (e.target.closest('[data-more]')) { s.close(); openAd(id); }
    const b = e.target.closest('[data-take]');
    if (!b || b.disabled) return;
    b.disabled = true;
    await db.putTemplate(t);
    s.close();
    undoBar($t`„${t.name}“ ist jetzt bei deinen Workouts`, () => db.deleteTemplate(t.id), { done: $t('Wieder entfernt') });
  });
}

// ---------- Blatt einer Anzeige ----------

export function openAd(id, { fits = false } = {}) {
  const p = PARTNERS[id];
  const s = openSheet({
    title: p.title,
    body: `<div class="ad-sheet">${tagHTML(p)}
      <p class="ad-more">${esc(p.more)}</p>
      <div class="card ad-code"><span class="grow"><small>${esc(p.offer)}</small><strong>${esc(p.code)}</strong></span><button class="link-btn" type="button" data-copy>${$t('Kopieren')}</button></div>
      <button class="btn mt-16" type="button" data-go>${$t`Zu ${esc(p.name)}`}</button>
      <p class="field-hint mt-16"><strong>${$t('Warum sehe ich das?')}</strong> ${fits ? $t('Die Anzeige passt zur Übung, nicht zu dir. Alle sehen hier dieselbe.') : $t('Alle sehen hier dieselbe Anzeige.')} ${$t('Deine Daten bleiben auf dem Gerät. Der Partner erfährt von der App nichts über dich.')}</p>
      <button class="btn btn-text mt-8" type="button" data-report>${icon('flag')}${$t('Anzeige melden')}</button></div>`,
  });
  s.body.addEventListener('click', async (e) => {
    if (e.target.closest('[data-copy]')) {
      try { await navigator.clipboard.writeText(p.code); toast($t('Code kopiert')); } catch (err) { toast($t`Dein Code: ${p.code}`); }
    }
    if (e.target.closest('[data-go]')) toast($t('Nur ein Beispiel: Hier öffnet sich später die Webseite'), 2600);
    if (e.target.closest('[data-report]')) toast($t('Nur ein Beispiel: Hier schreibst du später eine E-Mail'), 2600);
  });
}

/** Tippen auf alle Anzeigen einer Seite -> Funktion zum Abmelden */
export function bindAds(root, { fits = false } = {}) {
  const offs = [
    on(root, 'click', '[data-ad]', (e, b) => openAd(b.dataset.ad, { fits })),
    on(root, 'click', '[data-ad-workout]', openWorkout),
  ];
  return () => offs.forEach((f) => f());
}
