// Jahresvorsatz festlegen oder aendern (lib/vows.js).
//
// kindRows(year)          Zeilen mit den Arten, die sich noch waehlen lassen (data-kind)
// openKinds(year)         dieselbe Auswahl als Blatt
// startVow(year, kind)    neuer Vorsatz dieser Art; beim Gewicht einer Uebung waehlt man zuerst die Uebung
// openVow(v)              Formular; v ohne id ist ein neuer Vorsatz

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet } from './sheet.js';
import { undoBar } from './undo.js';
import { pickExercises } from './exercise-picker.js';
import { KINDS, kindsFor, saveVow, dropVow, vowTitle, workoutsIn, streakIn, bestInYear, perWeek, suggestWorkouts, suggestStreak, startKgOf, weightNow } from '../lib/vows.js';
import { canSeal, goalText, suggestKg } from '../lib/capsules.js';
import { isPlyo } from '../lib/stats.js';
import { fmtInt, fmtW, wInput, parseW, wu } from '../lib/format.js';
import { esc, on, toast, uid } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export const kindRows = (year) => `<div class="list">${kindsFor(year).map((k) => `<button class="row" type="button" data-kind="${k}"><span class="icon-disc sm">${icon(KINDS[k].icon)}</span>
    <span class="grow"><span class="row-title">${KINDS[k].name}</span><span class="row-sub">${KINDS[k].sub}</span></span>${icon('chevronRight', 'chev')}</button>`).join('')}</div>`;

export function openKinds(year) {
  const s = openSheet({ title: $t`Vorsatz für ${year}`, body: kindRows(year) });
  on(s.body, 'click', '[data-kind]', (e, b) => { s.close(); startVow(year, b.dataset.kind); });
}

export async function startVow(year, kind) {
  const v = { year, kind };
  if (kind === 'lift') {
    const { ids } = await pickExercises({ title: $t('Welche Übung?'), multi: false, only: canSeal });
    if (!ids.length) return;
    v.exerciseId = ids[0];
  }
  openVow(v);
}

const unitField = (label, name, value, unit, mode = 'decimal') => `<label class="field"><span class="field-label">${label}</span>
    <span class="input-unit"><input class="input" name="${name}" inputmode="${mode}" enterkeyhint="done" autocomplete="off" value="${esc(value)}">${unit ? `<span>${unit}</span>` : ''}</span></label>`;

// Je Art: fields(v) Felder, read(q) -> Werte, check(werte, v) -> Fehlertext oder '', hint(werte, v) Zeile darunter
const whole = (s) => { const t = s.trim(); return /^\d+$/.test(t) ? Number(t) : null; };
const FORM = {
  workouts: {
    fields: (v) => unitField($t('Workouts im Jahr'), 'n', String(v.n ?? suggestWorkouts(v.year)), '', 'numeric'),
    read: (q) => ({ n: whole(q('n')) }),
    check: ({ n }, v) => (!n || n < 2 || n > 500 ? $t('Trag 2 bis 500 Workouts ein.') : n <= workoutsIn(v.year) && n !== v.n ? $t`So viele hast du schon: ${fmtInt(workoutsIn(v.year))}. Nimm dir mehr vor.` : ''),
    hint: ({ n }, v) => {
      const rate = n ? perWeek(v.year, n - workoutsIn(v.year)) : null, last = workoutsIn(v.year - 1);
      return [rate ? $t`Etwa ${rate} pro Woche.` : '', last ? $t`${v.year - 1} waren es ${fmtInt(last)}.` : ''];
    },
  },
  streak: {
    fields: (v) => unitField($t('Wochen in Folge##Feld'), 'n', String(v.n ?? suggestStreak(v.year)), '', 'numeric'),
    read: (q) => ({ n: whole(q('n')) }),
    check: ({ n }, v) => (!n || n < 2 || n > 52 ? $t('Trag 2 bis 52 Wochen ein.') : n <= streakIn(v.year) && n !== v.n ? $t`So viele hast du schon: ${streakIn(v.year)}. Nimm dir mehr vor.` : ''),
    hint: (x, v) => { const last = streakIn(v.year - 1); return [$t('Eine Woche zählt, wenn du alle geplanten Workouts machst.'), last > 1 ? $t`Deine längste ${v.year - 1}: ${last}.` : '']; },
  },
  lift: {
    fields: (v) => {
      const ex = db.exercise(v.exerciseId);
      return `<p class="small muted mb-12">${esc(ex ? ex.name : '–')}</p><div class="cap-goal">
        ${unitField(ex && ex.tracking === 'zusatzgewicht_wdh' && !isPlyo(ex) ? $t('Zusatzgewicht') : $t('Gewicht'), 'kg', wInput(v.kg ?? suggestKg(v.exerciseId)), wu())}
        ${unitField($t('Wiederholungen'), 'reps', String(v.reps ?? 1), '', 'numeric')}</div>`;
    },
    read: (q) => ({ kg: parseW(q('kg')), reps: whole(q('reps')) }),
    check: ({ kg, reps }, v) => {
      if (!(kg > 0) || kg > 1000) return $t('Trag ein Gewicht ein.');
      if (!reps || reps > 100) return $t('Trag 1 bis 100 Wiederholungen ein.');
      const same = v.kg != null && Math.abs(v.kg - kg) < 0.05 && v.reps === reps;
      return !same && (bestInYear({ ...v, reps }) ?? -1) >= kg ? $t('Das hast du in diesem Jahr schon geschafft. Nimm mehr Gewicht.') : '';
    },
    hint: ({ reps }, v) => { const best = reps ? startKgOf(v.exerciseId, reps) : null; return [best == null ? '' : $t`Dein Bestwert: ${goalText({ kg: best, reps }, db.exercise(v.exerciseId))}`]; },
    extra: ({ reps }, v) => ({ startKg: startKgOf(v.exerciseId, reps) }),
  },
  weight: {
    fields: (v) => unitField($t('Zielgewicht'), 'kg', wInput(v.kg), wu()),
    read: (q) => ({ kg: parseW(q('kg')) }),
    check: ({ kg }, v) => (!(kg >= 25 && kg <= 350) ? $t('Trag ein Gewicht ein.') : v.id == null && weightNow() != null && Math.abs(weightNow() - kg) < 0.05 ? $t('So viel wiegst du schon.') : ''),
    hint: () => [weightNow() == null ? '' : $t`Dein Schnitt der letzten 7 Tage: ${fmtW(weightNow(), 1)} ${wu()}`],
    extra: () => ({ startKg: weightNow() }),
  },
  own: {
    fields: (v) => `<label class="field"><span class="field-label">${$t('Was nimmst du dir vor?')}</span>
      <input class="input" name="text" maxlength="80" enterkeyhint="done" autocomplete="off" placeholder="${$t('z. B. Einen Handstand lernen')}" value="${esc(v.text || '')}"></label>`,
    read: (q) => ({ text: q('text').trim() }),
    check: ({ text }) => (text ? '' : $t('Schreib auf, was du dir vornimmst.')),
    hint: () => [],
  },
};

export function openVow(v) {
  const f = FORM[v.kind], isNew = !v.id;
  const s = openSheet({
    title: $t`Vorsatz für ${v.year}`,
    body: `<div class="unit-form vow-form">${f.fields(v)}
      <p class="field-hint mt-8" data-hint aria-live="polite"></p><p class="field-error" data-error role="alert"></p>
      <div class="stack-sm mt-16"><button class="btn" type="button" data-save>${icon('check')}${$t('Speichern')}</button>
        ${isNew ? '' : `<button class="btn btn-text danger" type="button" data-drop>${icon('trash')}${$t('Vorsatz löschen')}</button>`}</div></div>`,
  });
  const $ = (q) => s.body.querySelector(q);
  const read = () => f.read((name) => $(`[name="${name}"]`).value);
  const hint = () => { $('[data-hint]').textContent = f.hint(read(), v).filter(Boolean).join(' '); };
  hint();
  // Noch im Tipp selbst fokussieren: Nur dann oeffnet iOS die Tastatur. Vorausgefuellte Felder brauchen sie nicht gleich
  const first = $('input');
  if (isNew && !first.value && v.kind !== 'lift') first.focus({ preventScroll: true });
  s.body.addEventListener('focusin', (e) => { if (e.target.matches('input') && v.kind !== 'own') e.target.select(); });
  s.body.addEventListener('input', () => { $('[data-error]').textContent = ''; hint(); });
  const save = async () => {
    const x = read(), msg = f.check(x, v);
    if (msg) { $('[data-error]').textContent = msg; return; }
    // Der Ausgangswert gilt ab dem Vornehmen; wer spaeter nur das Ziel aendert, behaelt ihn
    const extra = f.extra && (isNew || (v.reps != null && v.reps !== x.reps)) ? f.extra(x, v) : {};
    s.close();
    await saveVow({ ...v, ...x, ...extra, ...(isNew ? { id: uid(), createdAt: new Date().toISOString() } : {}) });
    toast($t('Vorsatz gespeichert'));
  };
  s.body.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); if (v.kind === 'own') save(); else e.target.blur(); } });
  on(s.body, 'click', '[data-save]', save);
  on(s.body, 'click', '[data-drop]', async () => {
    s.close();
    undoBar($t`„${vowTitle(v)}“ gelöscht`, await dropVow(v.id));
  });
  return s;
}
