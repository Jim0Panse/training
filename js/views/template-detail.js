// Ein Workout (Vorlage) ansehen (#/workouts/:id): Wochentage, Dauer, Hinweis, die Uebungen mit Saetzen,
// Wiederholungen und dem besten Satz vom letzten Mal (Tipp -> Seite der Uebung), darunter kurz das Aufwaermen.
// Kopfleiste: Stift (-> Vorlagen-Editor #/vorlage/:id) und ⋯ (Wochentage, Duplizieren, Loeschen).
// Unten „Starten“, solange kein Workout laeuft; laeuft eines, dient die Seite nur zum Nachschlagen.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { actionSheet, confirmSheet } from '../components/sheet.js';
import { openDaysSheet } from '../components/plan-parts.js';
import { undoBar } from '../components/undo.js';
import { startWorkout, groupInfo, sessionWarmup, warmGroups, targetText, noteOf } from '../lib/workout.js';
import { lastPerformance, plannedKg, isWeighted, setLabel } from '../lib/stats.js';
import { fmtKg, wu } from '../lib/format.js';
import { planDays } from '../lib/plan.js';
import { on, esc, uid, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { trial, homeOn } from '../lib/trial.js';
import { shortRange } from '../lib/shorten.js';
import { openShort } from '../components/short-sheet.js';
import { goBack, navigate } from '../router.js';
import { templateFacts } from './templates.js';

/** Bester Arbeitssatz vom letzten Mal (schwerster, sonst der erste) */
function lastBest(ex) {
  const lp = lastPerformance(ex.id);
  if (!lp || !lp.work.length) return '';
  const top = lp.work.reduce((a, b) => ((b.kg ?? -1) > (a.kg ?? -1) ? b : a));
  return $t`zuletzt ${setLabel(top, ex)}##Satz`;
}

/** Selbst eingetragenes Gewicht fuer das naechste Mal */
const planText = (it, ex) => { const kg = isWeighted(ex) ? plannedKg(ex.id, it) : null; return kg > 0 ? $t`mit ${fmtKg(kg)} ${wu()}` : ''; };

/** Aufwaermen kompakt unter den Uebungen: je eine Zeile, die Mobility als Aufzaehlung */
function warmHTML(w) {
  const { warm, mobility } = warmGroups(w);
  const line = (r) => { const more = [r.note, r.optional ? $t('optional') : ''].filter(Boolean).join(', '); return esc(r.name) + (more ? ` (${esc(more)})` : ''); };
  return `<h2 class="section-title">${warm.length ? $t('Aufwärmen') : $t('Mobility')}</h2>
    <div class="card tpl-warm">
      ${warm.map((r) => `<p>${line(r)}</p>`).join('')}
      ${mobility.length ? `<p>${warm.length ? `<strong>${$t('Mobility')}</strong><br>` : ''}${mobility.map(line).join(', ')}</p>` : ''}
    </div>`;
}

function viewHTML(t) {
  const groups = groupInfo(t.items);
  const warm = sessionWarmup(t);
  const items = t.items.map((it, i) => ({ it, ex: db.exercise(it.exerciseId), g: groups[i] })).filter((x) => x.ex);
  return `
    <header class="detail-head">
      <h1 class="title-lg">${esc(t.name)}</h1>
      <p class="subtitle">${templateFacts(t)}</p>
    </header>
    ${noteOf(t) ? `<div class="info-note mb-12">${icon('note')}<span>${esc(noteOf(t))}</span></div>` : ''}
    <h2 class="section-title">${$t('Übungen')} <span class="count">${items.length}</span></h2>
    ${items.length ? `<div class="list">${items.map(({ it, ex, g }) => {
      const sub = [targetText(it), planText(it, ex), lastBest(ex)].filter(Boolean).map((x) => `<span class="nowrap">${esc(x)}</span>`).join('\u2003');
      return `<a class="row sd-row" href="#/uebung/${esc(ex.id)}"><span class="grow">
          <span class="row-title">${g ? `<span class="ss-badge">${g.letter}${g.pos}</span>` : ''}${esc(ex.name)}</span>
          <span class="row-sub">${sub}</span>
          ${it.note ? `<span class="row-sub tpl-ex-note">${esc(it.note)}</span>` : ''}
        </span>${icon('chevronRight', 'chev')}</a>`;
    }).join('')}</div>` : '<div class="card empty"><strong>' + $t('Noch keine Übungen') + '</strong>' + $t('Füge über den Stift Übungen hinzu.') + '</div>'}
    ${warm ? warmHTML(warm) : ''}
    ${db.activeSession() ? '' : `<div class="sticky-actions btn-row">${trial('short') && shortRange(t) ? `<button class="btn btn-card" type="button" data-short>${$t`${icon('timer')}Kürzer`}</button>` : ''}<button class="btn" type="button" data-start>${$t`${icon('play')}Starten`}</button></div>`}`;
}

export function render(root, { id }) {
  root.classList.add('has-topbar');
  const tpl = () => db.template(id);

  const draw = () => {
    const t = tpl();
    root.innerHTML = t
      ? `${topbar({ title: '', back: '#/workouts', right: `<a class="icon-btn" href="#/vorlage/${esc(t.id)}" aria-label="${$t('Bearbeiten')}">${icon('pencil')}</a><button class="icon-btn" type="button" data-menu aria-label="${$t('Weitere Optionen')}">${icon('more')}</button>` })}${viewHTML(t)}`
      : `${topbar({ title: $t('Workout'), back: '#/workouts' })}<div class="empty"><strong>${$t('Workout nicht gefunden')}</strong>${$t('Vielleicht wurde es gelöscht.')}</div>`;
  };

  async function menu() {
    const t = tpl();
    if (!t) return;
    const v = await actionSheet({
      title: t.name,
      actions: [
        ...(homeOn() && !db.activeSession() ? [{ label: $t('Zu Hause trainieren'), value: 'home', icon: 'home' }] : []),
        { label: planDays(t).length ? $t('Wochentage ändern') : $t('Wochentage festlegen'), value: 'days', icon: 'calendar' },
        { label: $t('Duplizieren'), value: 'dup', icon: 'layers' },
        { label: $t('Löschen'), value: 'del', icon: 'trash', danger: true },
      ],
    });
    if (v === 'home') navigate(`#/zuhause/${t.id}`);
    if (v === 'days') openDaysSheet(t.id);
    if (v === 'dup') {
      const order = Math.max(-1, ...db.state.templates.map((x) => x.order ?? 0)) + 1;
      await db.putTemplate({ ...JSON.parse(JSON.stringify(t)), id: uid(), name: $t`${t.name} (Kopie)`, builtIn: false, order, days: [], eventDays: [] });
      toast($t('Dupliziert'));
    }
    if (v === 'del') {
      const ok = await confirmSheet({ title: $t`„${t.name}“ löschen?`, message: $t('Deine bisherigen Workouts bleiben im Verlauf erhalten.'), confirm: $t('Löschen'), danger: true });
      if (!ok) return;
      const old = db.template(t.id) || t;
      await db.deleteTemplate(t.id);
      goBack('#/workouts');
      undoBar($t`„${old.name}“ gelöscht`, () => db.putTemplate(old));
    }
  }

  let starting = false;
  draw();
  const offs = [
    on(root, 'click', '[data-menu]', menu),
    on(root, 'click', '[data-short]', () => openShort(tpl(), { replace: true })),
    on(root, 'click', '[data-start]', async () => {
      const t = tpl();
      if (!t || starting) return;
      starting = true;
      // Das Workout ersetzt diese Seite: Zurueck fuehrt aus ihm zur Liste deiner Workouts
      try { await startWorkout(t, { replace: true }); } finally { starting = false; }
    }),
    db.subscribe(draw),
  ];
  return () => offs.forEach((f) => f());
}
