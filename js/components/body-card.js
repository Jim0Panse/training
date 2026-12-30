// Karte mit Muskel-Mensch (vorne + hinten) und Umschalter Woche | Erholung.

import { $t } from '../lib/i18n.js';
import { bodyMapHTML, weekClasses, legendWeek, legendRecovery } from './body-map.js';
import { weekSets, recovery, recoveryClasses } from '../lib/muscle-load.js';
import { isoWeek } from '../lib/format.js';
import { icon } from '../lib/icons.js';

const KEY = 'training-bodymode';
export function getBodyMode() { try { return localStorage.getItem(KEY) === 'recovery' ? 'recovery' : 'week'; } catch (e) { return 'week'; } }
export function setBodyMode(m) { try { localStorage.setItem(KEY, m); } catch (e) { /* egal */ } }

/** big: volle Groesse, balance: dritte Ansicht „Balance“, beides nur auf der Seite „Muskeln“ */
export function bodyModeSeg(mode, { big = false, balance = false } = {}) {
  const modes = [['week', $t('Woche##Umschalter')], ['recovery', $t('Erholung')], ...(balance ? [['balance', $t('Balance')]] : [])];
  return `<div class="seg${big ? '' : ' sm'}" role="tablist" aria-label="${$t('Ansicht')}">
    ${modes.map(([k, l]) => `<button type="button" data-bodymode="${k}" class="${mode === k ? 'on' : ''}" role="tab" aria-selected="${mode === k}">${l}</button>`).join('')}
  </div>`;
}

/** Inhalt der Karte (ohne Kartenrahmen). extra: eigene Zeile unten statt des Pfeils. Bei Erholung bleibt die Unterzeile leer, haelt aber die Hoehe. */
export function bodyCardInner(mode, { title = $t('Muskeln'), hint = true, extra = '' } = {}) {
  const now = new Date();
  const classes = mode === 'week' ? weekClasses(weekSets(now)) : recoveryClasses(recovery(now));
  // Die ganze Karte fuehrt ins Menue Muskeln (stretch-link). Die Figur bleibt ein eigener Link, damit sie
  // beim Zoom in die grossen Figuren fliegt; der Umschalter faengt seine Tipps selbst.
  return `<a class="stretch-link" href="#/muskeln" tabindex="-1" aria-hidden="true"></a>
    <div class="body-card-head">
      <div class="grow">
        <div class="card-title">${title}</div>
        <div class="card-sub">${mode === 'week' ? $t`KW ${isoWeek(now).week}` : '&nbsp;'}</div>
      </div>
      ${bodyModeSeg(mode)}
    </div>
    <a class="body-card-fig" href="#/muskeln" data-press-card aria-label="${$t('Muskeln im Detail')}" data-zoom-hero="muskeln">${bodyMapHTML({ classes, cls: 'tappable' })}</a>
    <div class="mt-12">${mode === 'week' ? legendWeek() : legendRecovery()}</div>
    ${extra || !hint ? extra : `<div class="body-card-more">${icon('chevronRight')}</div>`}`;
}
