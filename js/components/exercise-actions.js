// Was man auf der Seite einer Uebung tun kann:
//
// editExerciseNote(ex, { onSaved })   Notiz bearbeiten (auch im laufenden Workout) -> Blatt
// addToTemplate(ex)                   „Zu Vorlage hinzufügen“
// openSimilar(ex)                     „Ähnliche Übungen“: gleicher Hauptmuskel, anderes Geraet (lib/substitutes.js)
// openRestSheet(ex)                   eigene Pausenzeit (ex.restSec, null = wie in den Einstellungen)
// openGoalSheet(ex)                   Zielgewicht festlegen (lib/ex-goal.js), auf Wunsch mit einer Zeitkapsel dazu

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet, actionSheet } from './sheet.js';
import { undoBar } from './undo.js';
import { timeSliderHTML, bindTimeSlider, REST } from './time-slider.js';
import { openSealSheet } from './capsule.js';
import { lastText } from './exercise-sheet.js';
import { substitutes } from '../lib/substitutes.js';
import { exerciseMeta } from '../lib/exercise-search.js';
import { newTemplateItem } from '../lib/workout.js';
import { bestFor, suggestKg, goalText } from '../lib/capsules.js';
import { saveGoal, dropGoal } from '../lib/ex-goal.js';
import { fmtNum, fmtW, wInput, parseW, wu } from '../lib/format.js';
import { muscleName } from '../data/muscles.js';
import { esc, on, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';

/** Die Notiz gehoert zur Uebung und gilt in allen Workouts. Gespeichert wird beim Schliessen, egal wie. */
export function editExerciseNote(ex, { onSaved = () => {}, onUndo = () => {} } = {}) {
  let ta = null;
  const sh = openSheet({
    title: $t('Notiz zur Übung'),
    body: `<p class="small muted mb-12">${esc(ex.name)}</p>
      <textarea class="input" rows="4" maxlength="300" placeholder="${$t('z. B. Sitz Stufe 4, Griff eng')}">${esc(ex.note || '')}</textarea>
      <button class="btn mt-12" data-ok>${$t`${icon('check')}Fertig`}</button>`,
    onClose: async () => {
      const note = ta.value.trim();
      const cur = db.exercise(ex.id);
      if (!cur || note === (cur.note || '').trim()) return;
      await db.putExercise({ ...cur, note });
      onSaved();
      if (!note && ex.note) {
        onUndo(undoBar($t('Notiz entfernt'), async () => {
          await db.putExercise({ ...db.exercise(ex.id), note: ex.note });
          onSaved();
        }));
      }
    },
  });
  ta = sh.body.querySelector('textarea');
  setTimeout(() => ta.focus(), 320);
  sh.body.querySelector('[data-ok]').addEventListener('click', () => sh.close());
  return sh;
}

export async function addToTemplate(ex) {
  const list = db.state.templates;
  if (!list.length) { toast($t('Du hast noch keine Vorlage')); return; }
  const id = await actionSheet({
    title: $t('Zu welcher Vorlage?'),
    actions: list.map((t) => ({ label: t.items.some((it) => it.exerciseId === ex.id) ? $t`${t.name} (schon drin)` : t.name, value: t.id, icon: 'dumbbell' })),
  });
  const t = id && db.template(id);
  if (!t) return;
  const item = newTemplateItem(ex.id);
  await db.putTemplate({ ...t, items: [...t.items, item] });
  undoBar($t`Zu „${t.name}“ hinzugefügt`, async () => {
    const cur = db.template(id);
    if (!cur) return false;
    let i = cur.items.length - 1; // die zuletzt angehaengte, falls sie mehrmals vorkommt
    while (i >= 0 && cur.items[i].exerciseId !== ex.id) i--;
    if (i < 0) return false;
    await db.putTemplate({ ...cur, items: cur.items.filter((_, k) => k !== i) });
    return true;
  }, { done: $t`Aus „${t.name}“ entfernt` });
}

const FIRST = 8;
export function openSimilar(ex) {
  const all = substitutes(ex).filter((x) => x.ex.equipment !== ex.equipment);
  let more = false;
  const rows = () => `${all.length ? `<div class="list">${all.slice(0, more ? 40 : FIRST).map(({ ex: e }) => `<button class="row" type="button" data-pick="${esc(e.id)}">
      <span class="grow"><span class="row-title ellipsis">${esc(e.name)}</span><span class="row-sub ellipsis">${esc(exerciseMeta(e))}</span>${lastText(e) ? `<span class="swap-last">${esc(lastText(e))}</span>` : ''}</span>${icon('chevronRight', 'chev')}</button>`).join('')}
      ${!more && all.length > FIRST ? `<button class="row pick-create" type="button" data-more>${icon('chevronDown')}<span class="grow">${$t('Weitere Vorschläge')}</span></button>` : ''}</div>`
    : `<div class="empty">${$t('Keine passende Übung gefunden.')}</div>`}`;
  const s = openSheet({
    title: $t('Ähnliche Übungen'),
    full: all.length > 4,
    body: `<p class="small muted mb-12">${$t`Trainiert auch ${esc(ex.primary.map(muscleName).join(', '))}, aber mit einem anderen Gerät.`}</p><div data-rows>${rows()}</div>`,
  });
  on(s.body, 'click', '[data-more]', () => { more = true; s.body.querySelector('[data-rows]').innerHTML = rows(); });
  on(s.body, 'click', '[data-pick]', (e, b) => { s.close(); navigate(`#/uebung/${b.dataset.pick}`); });
}

/** „90 s“ oder „ohne Ton“: die eigene Pausenzeit, sonst die aus den Einstellungen */
export const restText = (ex) => { const v = ex.restSec ?? (Number(db.state.settings.stopwatchIntervalSec) || 0); return v ? `${v} s` : $t('ohne Ton'); };

/** Pausenzeit nur fuer diese Uebung. Gilt ab der naechsten Pause, in allen Workouts */
export function openRestSheet(ex) {
  const std = Number(db.state.settings.stopwatchIntervalSec) || 0;
  let v = ex.restSec ?? std;
  const s = openSheet({
    title: $t('Pausenzeit'),
    body: `<p class="small muted mb-12">${esc(ex.name)}</p>
      ${timeSliderHTML(v, REST)}
      <p class="field-hint mt-12">${std ? $t`Für alle anderen Übungen gelten ${std} Sekunden aus den Einstellungen.` : $t('Für alle anderen Übungen ist das Signal in den Einstellungen aus.')}</p>
      <div class="stack-sm mt-16"><button class="btn" type="button" data-save>${icon('check')}${$t('Speichern')}</button>
        ${ex.restSec != null ? `<button class="btn btn-text" type="button" data-drop>${icon('undo')}${$t('Wie in den Einstellungen')}</button>` : ''}</div>`,
  });
  bindTimeSlider(s.body, (x) => { v = x; }, REST);
  const save = async (restSec, text) => {
    await db.putExercise({ ...db.exercise(ex.id), restSec });
    s.close();
    toast(text);
  };
  on(s.body, 'click', '[data-save]', () => save(v, $t('Pausenzeit gespeichert')));
  on(s.body, 'click', '[data-drop]', () => save(null, $t('Es gilt wieder die Pausenzeit aus den Einstellungen')));
  return s;
}

export function openGoalSheet(ex) {
  const old = ex.goal;
  const start = old || { kg: suggestKg(ex.id), reps: 1 };
  const s = openSheet({
    title: $t('Zielgewicht'),
    body: `<div class="unit-form">
      <p class="small muted mb-12">${esc(ex.name)}</p>
      <div class="cap-goal">
        <label class="field"><span class="field-label">${ex.tracking === 'zusatzgewicht_wdh' && ex.category !== 'plyometrie' ? $t('Zusatzgewicht') : $t('Gewicht')}</span>
          <span class="input-unit"><input class="input" name="kg" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="${start.kg != null ? esc(wInput(start.kg)) : ''}" placeholder="${esc(fmtNum(wu() === 'kg' ? 100 : 225))}"><span>${wu()}</span></span></label>
        <label class="field"><span class="field-label">${$t('Wiederholungen')}</span>
          <input class="input" name="reps" inputmode="numeric" enterkeyhint="done" autocomplete="off" value="${start.reps}"></label>
      </div>
      <p class="field-hint mt-8" data-hint aria-live="polite"></p>
      <p class="field-error" data-error role="alert"></p>
      <div class="list mt-12"><div class="row"><label class="grow" for="goal-msg"><span class="row-title">${$t('Nachricht dazu schreiben')}</span><span class="row-sub">${$t('Eine Zeitkapsel, die aufgeht, wenn du das Ziel schaffst.')}</span></label>
        <label class="switch"><input type="checkbox" id="goal-msg"><span></span></label></div></div>
      <div class="stack-sm mt-16"><button class="btn" type="button" data-save>${icon('check')}${$t('Speichern')}</button>
        ${old ? `<button class="btn btn-text danger" type="button" data-drop>${icon('trash')}${$t('Ziel entfernen')}</button>` : ''}</div></div>`,
  });
  const $ = (q) => s.body.querySelector(q);
  const read = () => ({ kg: parseW($('[name="kg"]').value), reps: parseInt($('[name="reps"]').value, 10) || null });
  const hint = () => {
    const { kg, reps } = read();
    const best = reps ? bestFor(ex.id, reps) : null;
    $('[data-hint]').textContent = best == null || kg == null ? '' : best >= kg ? $t`${goalText({ kg: best, reps }, ex)} hast du schon geschafft. Nimm mehr Gewicht.` : $t`Dein Bestwert: ${goalText({ kg: best, reps }, ex)}, es fehlen ${fmtW(kg - best, 1)} ${wu()}`;
  };
  s.body.addEventListener('input', () => { $('[data-error]').textContent = ''; hint(); });
  s.body.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
  on(s.body, 'click', '[data-save]', async () => {
    const { kg, reps } = read();
    const best = reps ? bestFor(ex.id, reps) : null;
    const same = old && kg != null && Math.abs(old.kg - kg) < 0.05 && old.reps === reps;
    const msg = kg == null || !(kg > 0) || kg > 1000 ? $t('Trag ein Gewicht ein.')
      : !reps || reps > 100 ? $t('Trag 1 bis 100 Wiederholungen ein.')
        : !same && best != null && best >= kg ? $t('Das hast du schon geschafft. Nimm mehr Gewicht.') : '';
    if (msg) { $('[data-error]').textContent = msg; return; }
    const letter = $('#goal-msg').checked;
    if (!same) await saveGoal(ex, { kg, reps });
    s.close();
    if (letter) openSealSheet(db.exercise(ex.id), { kg, reps }); else if (!same) toast($t('Ziel gespeichert'));
  });
  on(s.body, 'click', '[data-drop]', async () => {
    const back = await dropGoal(ex);
    s.close();
    undoBar($t('Ziel entfernt'), back);
  });
  hint();
  return s;
}
