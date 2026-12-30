// Jahresvorsaetze (#/vorsaetze, #/vorsaetze/:year; in Erprobung, lib/trial.js): je Vorsatz eine Karte mit Stand und Balken.
// Ein Tipp aendert ihn, eigene hakt man rechts ab. Oben blaettert man zwischen den Jahren, das naechste gibt es ab Dezember.
// Ohne Vorsaetze stehen die Arten gleich auf der Seite (components/vow-sheet.js).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { sloth } from '../components/sloth.js';
import { vowBar } from '../components/vow-parts.js';
import { kindRows, openKinds, startVow, openVow } from '../components/vow-sheet.js';
import { KINDS, vowsOf, vow, vowState, vowTitle, vowValue, vowSub, saveVow, vowYears, currentYear } from '../lib/vows.js';
import { on, esc, clamp } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

let kept = null; // gewaehltes Jahr, damit man beim Zurueckkommen dort weitermacht

export function render(root, params, { isBack } = {}) {
  root.classList.add('has-topbar');
  let year = isBack && kept ? kept : Number(params.year) || currentYear();

  const cardHTML = (v, soon) => {
    const st = vowState(v), title = esc(vowTitle(v)), sub = esc(vowSub(v, st));
    const right = v.kind === 'own' ? (soon ? '' : `<button class="vow-check" type="button" data-done="${esc(v.id)}" aria-pressed="${st.done}" aria-label="${$t`„${title}“ geschafft`}"><span class="pick-dot ${st.done ? 'on' : ''}">${st.done ? icon('check') : ''}</span></button>`)
      : soon ? '' : `<span class="vow-val">${st.done ? icon('check') : ''}${esc(vowValue(v, st))}</span>`;
    return `<section class="card vow-card ${st.done ? 'done' : ''}">
      <button class="stretch-link" type="button" data-edit="${esc(v.id)}" aria-label="${$t`„${title}“ bearbeiten`}"></button>
      <div class="vow-row"><span class="icon-disc sm">${icon(KINDS[v.kind].icon)}</span><span class="grow"><strong>${title}</strong>${sub ? `<small>${sub}</small>` : ''}</span>${right}</div>
      ${soon || v.kind === 'own' ? '' : vowBar(st)}</section>`;
  };

  const draw = () => {
    const now = new Date(), nowY = now.getFullYear(), [min, max] = vowYears(now);
    year = kept = clamp(year, min, max);
    const list = vowsOf(year), soon = year > nowY, past = year < nowY;
    const label = soon ? $t('Ab 1. Januar') : past ? (nowY - year === 1 ? $t('Letztes Jahr') : $t`vor ${nowY - year} Jahren`) : $t('Dieses Jahr');
    root.innerHTML = `${topbar({ title: $t('Jahresvorsätze'), back: '#/start' })}
      <div class="week-nav year-nav"><button class="icon-btn plain" type="button" data-year="-1" ${year > min ? '' : 'disabled'} aria-label="${$t('Jahr davor')}">${icon('chevronLeft')}</button>
        <div class="label"><strong>${year}</strong><span>${label}</span></div>
        <button class="icon-btn plain" type="button" data-year="1" ${year < max ? '' : 'disabled'} aria-label="${$t('Jahr danach')}">${icon('chevronRight')}</button></div>
      ${list.length ? `<div class="stack-sm mt-12">${list.map((v) => cardHTML(v, soon)).join('')}</div>
        ${past ? '' : `<button class="btn btn-secondary mt-16" type="button" data-add>${icon('plus')}${$t('Vorsatz hinzufügen')}</button>`}`
      : past ? `<div class="empty"><strong>${$t`Für ${year} hast du dir nichts vorgenommen`}</strong></div>`
        : `<div class="vow-hello">${sloth('sit', { quotes: 'motivate' })}<h2 class="title-lg">${$t`Was nimmst du dir für ${year} vor?`}</h2></div>${kindRows(year)}`}`;
  };
  draw();
  const offs = [
    on(root, 'click', '[data-year]', (e, b) => { year += Number(b.dataset.year); draw(); }),
    on(root, 'click', '[data-add]', () => openKinds(year)),
    on(root, 'click', '[data-kind]', (e, b) => startVow(year, b.dataset.kind)),
    on(root, 'click', '[data-edit]', (e, b) => { const v = vow(b.dataset.edit); if (v) openVow(v); }),
    on(root, 'click', '[data-done]', (e, b) => { const v = vow(b.dataset.done); if (v) saveVow({ ...v, doneAt: v.doneAt ? null : new Date().toISOString() }); }),
    db.subscribe(draw),
  ];
  return () => offs.forEach((f) => f());
}
