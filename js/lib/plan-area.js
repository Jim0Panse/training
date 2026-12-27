// Bereich „Plan“ (in Erprobung, lib/trial.js): Woche, Workouts und Uebungen unter einem Tab. Hier stehen nur der gewaehlte
// Teil und der gemeinsame Kopf; die Seite selbst ist views/plan-area.js.

import { $t } from './i18n.js';

export const PARTS = [['woche', $t('Woche##Plan')], ['workouts', $t('Workouts')], ['uebungen', $t('Übungen')]];
let part = 'woche'; // bleibt beim Wechsel zwischen den Tabs erhalten
export const planPart = () => part;
export const setPlanPart = (id) => { part = id; };

export const partSeg = () => `<div class="seg plan-seg" role="tablist" aria-label="${$t('Ansicht')}">
    ${PARTS.map(([id, name]) => `<button type="button" data-plan-part="${id}" class="${id === part ? 'on' : ''}" role="tab" aria-selected="${id === part}">${name}</button>`).join('')}</div>`;
/** Kopf fuer Woche und Workouts; die Uebungen haben ihren eigenen, in dem die Suche andockt */
export const areaHead = (actions = '') => `<header class="page-head plan-head"><h1 class="title-xl grow">${$t('Plan##Bereich')}</h1>${actions ? `<div class="head-actions">${actions}</div>` : ''}</header>${partSeg()}`;
