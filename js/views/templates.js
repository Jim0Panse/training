// Deine Workouts (#/workouts): alle Vorlagen zum Anschauen, nach Art gruppiert wie in der Workout-Auswahl.
// Anders als dort startet ein Tipp nichts, sondern oeffnet die Vorlage (template-detail.js). Erreichbar
// aus dem Wochenplan (Zeile unter der Woche) und aus dem laufenden Workout (Knopf neben dem Namen), so
// lassen sich die anderen Workouts auch mitten im Training nachschlagen. „+“ legt ein neues an.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { sloth } from '../components/sloth.js';
import { templateGroups, KIND_LABEL, lastSessionOfTemplate } from '../lib/workout.js';
import { templateMinutes, fmtEstimate } from '../lib/estimate.js';
import { planDays } from '../lib/plan.js';
import { WEEKDAYS, WEEKDAYS_SHORT } from '../lib/sport.js';
import { fmtRelDay } from '../lib/format.js';
import { esc } from '../lib/dom.js';
import { swipeRows, delButton } from '../lib/swipe.js';
import { undoBar } from '../components/undo.js';
import { icon } from '../lib/icons.js';
import { areaHead } from '../lib/plan-area.js';

/** Wochentage, Dauer und letzter Termin einer Vorlage, jede Angabe bricht nur als Ganzes um */
export function templateFacts(t) {
  const pd = planDays(t);
  const last = lastSessionOfTemplate(t.id);
  return [
    pd.length === 1 ? WEEKDAYS[pd[0]] : pd.map((d) => WEEKDAYS_SHORT[d]).join(', '),
    t.items.length ? fmtEstimate(templateMinutes(t)) : '',
    last ? $t`zuletzt ${fmtRelDay(new Date(last.startedAt))}##Tag` : $t('noch nie trainiert'),
  ].filter(Boolean).map((x) => `<span class="nowrap">${esc(x)}</span>`).join('\u2003');
}

/** Vorlage loeschen, mit „Rückgängig“ */
export async function dropTemplate(t) {
  const old = db.template(t.id);
  if (!old) return;
  await db.deleteTemplate(old.id);
  undoBar($t`„${old.name}“ gelöscht`, () => db.putTemplate(old));
}

/** Karte einer Vorlage, die sich nach links wegwischen laesst (hier und in der Workout-Auswahl) */
export const swipeCard = (t, html) => `<div class="sw-row sw-card" data-tpl="${esc(t.id)}">${delButton()}${html}</div>`;
export const swipeCards = (root) => swipeRows(root, {
  row: '.sw-card', main: '.card', gap: 8, inset: 0,
  onDelete: (row) => { const t = db.template(row.dataset.tpl); return t ? () => dropTemplate(t) : null; },
  // Die letzte Karte einer Gruppe nimmt die Ueberschrift mit
  fold: (row) => { const g = row.closest('.tpl-group'); return g && g.querySelectorAll('.sw-card').length === 1 ? g : row; },
});

function card(t) {
  const names = t.items.map((it) => db.exercise(it.exerciseId)).filter(Boolean).map((ex) => ex.name);
  return swipeCard(t, `<a class="card card-tap tpl-lib" href="#/workouts/${esc(t.id)}" data-zoom="lib-${esc(t.id)}">
    <span class="tpl-lib-head"><span class="card-title">${esc(t.name)}</span>${icon('chevronRight', 'chev')}</span>
    <span class="card-sub">${templateFacts(t)}</span>
    ${names.length ? `<span class="tpl-lib-ex">${names.map((n) => `<span>${esc(n)}</span>`).join('')}</span>` : '<span class="tpl-lib-ex muted">' + $t('Noch keine Übungen') + '</span>'}
  </a>`);
}

export function render(root, params, { area } = {}) {
  if (!area) root.classList.add('has-topbar');
  const add = `<a class="icon-btn" href="#/vorlage/neu" aria-label="${$t('Neues Workout')}">${icon('plus')}</a>`;
  const draw = () => {
    const groups = templateGroups();
    const named = groups.some((g) => g.kind);
    root.innerHTML = `
      ${area ? areaHead(add) : topbar({ title: $t('Deine Workouts'), back: '#/wochenplan', right: add })}
      ${db.state.templates.length
        ? groups.map((g) => `<section class="tpl-group">
            ${named ? `<h2 class="kind-head ${g.kind ? `kind-${g.kind}` : ''}">${g.kind ? KIND_LABEL[g.kind] : $t('Weitere')}</h2>` : ''}
            <div class="stack">${g.list.map(card).join('')}</div>
          </section>`).join('')
        : `<div class="card empty">${sloth('sleep', { cls: 'sloth-empty' })}<strong>${$t('Noch keine Workouts')}</strong>${$t('Lege mit + dein erstes Workout an.')}</div>`}`;
  };
  draw();
  const swiper = swipeCards(root);
  const off = db.subscribe(() => { swiper.forget(); draw(); });
  return () => { off(); swiper.destroy(); };
}
