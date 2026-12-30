// Jahresvorsaetze (lib/vows.js) zum Anzeigen: Zeilen mit Stand und Balken (Kachel auf Start, Jahresrueckblick) und die Kachel.

import { $t } from '../lib/i18n.js';
import { vowsOf, vowState, vowTitle, vowValue, currentYear } from '../lib/vows.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export const vowBar = (st) => `<span class="ex-goal-bar" aria-hidden="true"><i style="width:${Math.round(st.pct * 100)}%"></i></span>`;

/** Je Vorsatz eine Zeile. Vor Jahresbeginn gibt es noch keinen Stand, eigene Vorsaetze haben nur den Haken */
export function vowRows(list, now = new Date()) {
  return `<div class="vow-lines">${list.map((v) => {
    const st = vowState(v), soon = v.year > now.getFullYear();
    return `<div class="vow-line ${st.done ? 'done' : ''}"><span class="vow-top"><span class="grow">${esc(vowTitle(v))}</span>${st.done ? `<span class="vow-val">${icon('check')}<span class="sr-only">${$t('Geschafft')}</span></span>` : soon ? '' : `<span class="vow-val">${esc(vowValue(v, st))}</span>`}</span>
      ${soon || v.kind === 'own' ? '' : vowBar(st)}</div>`;
  }).join('')}</div>`;
}

const SHOW = 3;
/** Kachel auf Start: die offenen zuerst, hoechstens drei; ohne Vorsaetze die Einladung dazu */
export function vowTile() {
  const year = currentYear(), list = vowsOf(year);
  const head = `<a class="stretch-link" href="#/vorsaetze" data-zoom="vorsaetze" aria-label="${$t('Jahresvorsätze öffnen')}"></a><span class="tile-head">${icon('flag')}<span>${$t`Vorsätze ${year}`}</span></span>`;
  if (!list.length) return `<section class="card tile vow-tile">${head}<span class="vow-ask"><span class="grow">${$t`Was nimmst du dir für ${year} vor?`}</span>${icon('chevronRight')}</span></section>`;
  const open = list.filter((v) => !vowState(v).done), show = [...open, ...list.filter((v) => !open.includes(v))].slice(0, SHOW), more = list.length - show.length;
  return `<section class="card tile vow-tile">${head}${vowRows(show)}
    ${more ? `<span class="tile-line vow-more">${more === 1 ? $t('und 1 weiterer') : $t`und ${more} weitere`}</span>` : ''}</section>`;
}
