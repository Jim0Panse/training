// Seite „Streak“ (Test-Design „Glut“, aus der Kachel auf Start): die Streak gross in der Flamme, die laengste
// Streak bisher, diese Woche als Punkte, die letzten 12 Wochen und die Pausen (Urlaub, krank). Eine Pause
// eintragen geht ueber das Blatt aus components/pause-sheet.js; geloescht wird hier mit Rueckgaengig.
// Wie gezaehlt wird, steht in lib/streak.js.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { flameHTML, streakHint, weekDotsHTML } from '../components/dot-gauge.js';
import { openDayPlan } from '../components/plan-parts.js';
import { openPauseSheet } from '../components/pause-sheet.js';
import { undoBar } from '../components/undo.js';
import { streak, streakHistory, weekGoal, pauses, deletePause, PAUSE_WHY } from '../lib/streak.js';
import { dateKey, fromKey, isoWeek, fmtDateShort } from '../lib/format.js';
import { on, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const weeks = (n) => `${n} ${n === 1 ? $t('Woche##Anzahl') : $t('Wochen##Anzahl')}`;
const range = (p) => (p.from === p.to ? fmtDateShort(fromKey(p.from)) : `${fmtDateShort(fromKey(p.from))} – ${fmtDateShort(fromKey(p.to))}`);

/** Die letzten 12 Wochen: Punkt gefuellt = geschafft, Ring = verpasst, grau = pausiert, diese Woche umrandet */
function historyHTML(h) {
  const cells = h.weeks.map((w) => {
    const state = w.neutral ? 'pause' : w.ok ? 'ok' : w.current ? 'open' : 'miss';
    const text = { pause: $t('pausiert'), ok: $t('geschafft##Woche'), open: $t`läuft, ${w.done} von ${w.target}`, miss: $t`verpasst, ${w.done} von ${w.target}` }[state];
    return `<li class="sh-w ${state} ${w.current ? 'current' : ''}">
        <i class="sh-dot" aria-hidden="true">${state === 'ok' ? icon('check') : ''}</i>
        <span class="sh-kw" aria-hidden="true">${isoWeek(w.start).week}</span>
        <span class="sr-only">${$t`KW ${isoWeek(w.start).week}: ${text}`}</span>
      </li>`;
  }).join('');
  return `<ul class="sh-weeks">${cells}</ul>
    <div class="sw-legend"><span><i class="sh-key ok"></i>${$t('geschafft##Woche')}</span><span><i class="sh-key miss"></i>${$t('verpasst')}</span><span><i class="sh-key pause"></i>${$t('pausiert')}</span></div>`;
}

function pausesHTML() {
  const today = dateKey(new Date());
  const list = pauses();
  const open = list.filter((p) => p.to >= today);
  const past = list.filter((p) => p.to < today).slice(-5).reverse();
  const row = (p) => `<div class="row">
      <span class="pbox ${p.why === 'krank' ? 'warn' : 'sport'}" aria-hidden="true">${icon(p.why === 'krank' ? 'warn' : 'sun')}</span>
      <span class="grow"><span class="row-title">${esc(PAUSE_WHY[p.why] || $t('Pause##Streak'))}${p.from <= today && today <= p.to ? '\u2003<span class="chip-sm chip-accent">' + $t('läuft') + '</span>' : ''}</span><span class="row-sub">${esc(range(p))}</span></span>
      <button class="icon-btn plain sm" type="button" data-del="${esc(p.id)}" aria-label="${$t`Pause ${esc(range(p))} löschen`}">${icon('trash')}</button>
    </div>`;
  return `<div class="list">${open.map(row).join('')}
      <button class="row add-row" type="button" data-add>${icon('plus')}<span class="grow">${$t('Pause eintragen')}</span></button></div>
    ${past.length ? `<p class="sk-label">${$t('Vergangene Pausen')}</p><div class="list">${past.map(row).join('')}</div>` : ''}`;
}

export function render(root) {
  root.classList.add('has-topbar');
  const draw = () => {
    const st = streak();
    const h = streakHistory();
    root.innerHTML = `
      ${topbar({ title: $t('Streak'), back: '#/start' })}
      <section class="card sh-hero ${st.pause ? 'is-paused' : ''}">
        ${flameHTML(st.count, { paused: !!st.pause, size: 'lg' })}
        <div class="sh-title">${st.count === 1 ? $t('Woche in Folge') : $t('Wochen in Folge')}</div>
        <div class="sh-best">${$t('Längste Streak:')} <strong>${weeks(Math.max(h.best, st.count))}</strong></div>
      </section>

      <h2 class="section-title">${$t('Diese Woche')}</h2>
      <section class="card sh-card">
        <p class="sh-hint">${streakHint(st)}</p>
        ${st.on ? weekDotsHTML() : `<a class="sw-link" href="#/wochenplan" data-zoom="wochenplan">${$t`Wochenplan öffnen${icon('chevronRight')}`}</a>`}
      </section>

      ${st.on ? `<h2 class="section-title">${$t('Letzte 12 Wochen')}</h2>
      <section class="card sh-card">${historyHTML(h)}</section>` : ''}

      <h2 class="section-title">${$t('Pausen')}</h2>
      ${pausesHTML()}
      <p class="field-hint mt-8">${$t('Im Urlaub, krank oder auf Dienstreise? Trag eine Pause ein. Workouts aus dem Plan, die in die Pause fallen, zählen nicht. Ist eine ganze Woche pausiert, wächst die Streak nicht, reißt aber auch nicht ab.')}</p>
      <p class="field-hint mt-8">${weekGoal() ? $t`So zählt die Streak: Eine Woche ist geschafft, wenn du ${weekGoal()}-mal trainiert hast, wie du es dir vorgenommen hast. Gibst du deinen Workouts im Wochenplan feste Tage, gilt der Plan.`
        : $t('So zählt die Streak: Eine Woche ist geschafft, wenn du jedes Workout gemacht hast, das dein Wochenplan für sie vorsieht. An welchem Tag, ist egal. Die laufende Woche kann die Streak nur verlängern.')}</p>`;
  };
  draw();
  const offs = [
    db.subscribe(draw),
    on(root, 'click', '[data-plan-day]', (e, b) => openDayPlan(Number(b.dataset.planDay))),
    on(root, 'click', '[data-add]', () => openPauseSheet()),
    on(root, 'click', '[data-del]', async (e, b) => {
      const p = pauses().find((x) => x.id === b.dataset.del);
      const restore = await deletePause(b.dataset.del);
      undoBar($t`Pause ${p ? range(p) : ''} gelöscht`, restore);
    }),
  ];
  return () => offs.forEach((f) => f());
}

