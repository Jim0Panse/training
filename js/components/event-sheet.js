// Blatt „Spiel oder Turnier“ des Hauptsports: Art, Name, Ort, Datum, bei Turnieren die Dauer in Tagen, Uhrzeit
// und ob die Woche als Turnierwoche gilt (dann greift der Plan fuer Turnierwochen, lib/plan.js).
// Die Woerter kommen vom Sport (eventWords): Fussball traegt zuerst ein Spiel ein, Laufen nur Wettkaempfe.

import { $t } from '../lib/i18n.js';
import { openSheet, confirmSheet, actionSheet } from './sheet.js';
import { sport, sports, sportId, sportById, sportOf, sportIcon, sportEvents, saveEvent, removeEvent, eventTitle, eventKind, eventWords, weekdayIdx } from '../lib/sport.js';
import { hasEventPlan, sportUnitsOn } from '../lib/plan.js';
import { listText } from '../lib/i18n.js';
import { dateKey, fromKey, addDays, fmtDateShort } from '../lib/format.js';
import { esc, toast } from '../lib/dom.js';
import { undoBar } from './undo.js';
import { icon } from '../lib/icons.js';

const TIMES = { spiel: ['19:00', '21:00'], turnier: ['09:00', '17:00'] };

/** Fuer welche Sportart? Fragt nur, wenn es mehrere gibt -> id oder null (abgebrochen) */
export async function pickSport() {
  const list = sports();
  if (list.length < 2) return list.length ? sportId(list[0]) : null;
  return actionSheet({ title: $t('Für welche Sportart?'), actions: list.map((sp) => ({ label: sp.name, value: sportId(sp), icon: sportIcon(sp) })) });
}

/** id: vorhandenen Termin aendern, sonst neu am Tag date (dateKey) fuer die Sportart of (sonst Hauptsport). onSaved(termin) nach dem Speichern */
export function openEventSheet({ id = null, date = null, sportId: of = null, onSaved = null } = {}) {
  const old = id ? sportEvents().find((e) => e.id === id) : null;
  if (id && !old) return;
  const sp = old ? sportOf(old) : of ? sportById(of) : sport();
  if (!sp) return;
  const W = eventWords(sp);
  const first = W.first;
  const ev = old ? { days: 1, ...old } : { kind: first, name: '', place: '', date: date || dateKey(new Date()), days: 1, start: TIMES[first][0], end: TIMES[first][1], week: first === 'turnier', ...(sportId(sp) === 'main' ? {} : { sportId: sportId(sp) }) };
  if (!W.kinds.includes(ev.kind)) ev.kind = 'turnier'; // Sport ohne Spiele (z. B. Laufen)
  let timeSet = !!old, weekSet = !!old; // selbst gewaehlt: nicht mehr von der Art vorgeben lassen
  const seg = (attr, list, label) => `<div class="seg sm" role="tablist" aria-label="${label}">${list.map(([v, l]) => `<button type="button" data-${attr}="${v}" role="tab">${l}</button>`).join('')}</div>`;
  const txt = (idx, label, val, ph, max) => `<label class="field"><span class="field-label">${label}</span>
      <input class="input" id="${idx}" type="text" maxlength="${max}" autocomplete="off" enterkeyhint="done" placeholder="${esc(ph)}" value="${esc(val || '')}"></label>`;
  const time = (idx, val, label) => `<label class="tfield filled"><input class="input" type="time" step="300" id="${idx}" value="${esc(val)}" aria-label="${label}"></label>`;
  const s = openSheet({
    title: old ? eventTitle(old) : eventKind(ev),
    body: `<div class="stack unit-form">
      ${W.kinds.length > 1 ? seg('ev-kind', W.kinds.map((k) => [k, eventKind({ ...ev, kind: k })]), $t('Art')) : ''}
      ${txt('ev-name', $t('Name'), ev.name, $t('z. B. Stadtmeisterschaft'), 40)}
      <label class="field"><span class="field-label">${$t('Datum')}</span><input class="input" type="date" id="ev-date" value="${esc(ev.date)}"></label>
      <div class="field" id="ev-days"><span class="field-label">${$t('Dauer')}</span>${seg('ev-days', [[1, $t('1 Tag')], [2, $t('2 Tage')], [3, $t('3 Tage')]], $t('Dauer'))}</div>
      <div class="field"><span class="field-label">${$t('Uhrzeit')}</span>
        <div class="slot-edit">${time('ev-start', ev.start, $t('von##Uhrzeit'))}<span class="dash">–</span>${time('ev-end', ev.end, $t('bis##Uhrzeit'))}</div></div>
      ${txt('ev-place', $t('Ort'), ev.place, $t('z. B. Sporthalle Nord'), 60)}
      <div class="list"><div class="row">
        <label class="grow" for="ev-week"><span class="row-title">${esc(W.week)}</span><span class="row-sub" id="ev-week-sub"></span></label>
        <label class="switch"><input type="checkbox" id="ev-week" ${ev.week ? 'checked' : ''}><span></span></label></div></div>
      <p class="field-hint" id="ev-info"></p>
      <button class="btn" type="button" data-ev-save>${icon('check')}${old ? $t('Speichern') : $t('Eintragen##Termin')}</button>
      ${old ? `<button class="btn btn-text danger" type="button" data-ev-del>${icon('trash')}${$t`${eventKind(old)} löschen`}</button>` : ''}
    </div>`,
  });
  const $ = (q) => s.body.querySelector(q);
  const mark = (attr, val) => s.body.querySelectorAll(`[data-${attr}]`).forEach((b) => {
    const on = b.getAttribute(`data-${attr}`) === String(val);
    b.classList.toggle('on', on);
    b.setAttribute('aria-selected', on);
  });
  const validDate = () => /^\d{4}-\d\d-\d\d$/.test($('#ev-date').value);

  const update = () => {
    mark('ev-kind', ev.kind);
    mark('ev-days', ev.days);
    $('#ev-days').hidden = ev.kind !== 'turnier';
    $('#ev-week-sub').textContent = !$('#ev-week').checked ? $t('Aus: Dein normaler Plan gilt.')
      : hasEventPlan() ? $t`In dieser Woche gilt dein Plan für ${W.weeks}.` : $t`Im Wochenplan kannst du festlegen, was du in ${W.weeks} trainierst.`;
    let info = '';
    if (validDate()) {
      const n = ev.kind === 'turnier' ? ev.days : 1;
      const days = Array.from({ length: n }, (_, i) => addDays(fromKey($('#ev-date').value), i));
      const lost = days.filter((d) => sportUnitsOn(weekdayIdx(d), sp).length);
      if (lost.length) info = lost.length === 1 ? $t`Deine feste Trainingszeit entfällt dafür am ${fmtDateShort(lost[0])}` : $t`Deine festen Trainingszeiten entfallen dafür am ${listText(lost.map(fmtDateShort))}`;
    }
    $('#ev-info').textContent = info;
    $('#ev-info').hidden = !info;
  };
  s.body.querySelectorAll('input[type="text"]').forEach((inp) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); }));
  $('#ev-date').addEventListener('input', update);
  $('#ev-week').addEventListener('change', () => { weekSet = true; update(); });
  ['#ev-start', '#ev-end'].forEach((q) => $(q).addEventListener('input', () => { timeSet = true; }));

  s.body.addEventListener('click', async (e) => {
    const t = (q) => e.target.closest(q);
    if (t('[data-ev-kind]')) {
      ev.kind = t('[data-ev-kind]').dataset.evKind;
      const head = s.el.querySelector('.sheet-head h2');
      if (!old && head) head.textContent = eventKind(ev);
      if (!timeSet) [$('#ev-start').value, $('#ev-end').value] = TIMES[ev.kind];
      if (!weekSet) $('#ev-week').checked = ev.kind === 'turnier';
      update();
    } else if (t('[data-ev-days]')) {
      ev.days = Number(t('[data-ev-days]').dataset.evDays);
      update();
    } else if (t('[data-ev-save]')) {
      const TIME = /^\d\d:\d\d$/;
      const start = $('#ev-start').value, end = $('#ev-end').value;
      if (!validDate() || !TIME.test(start) || !TIME.test(end)) {
        $('#ev-info').textContent = $t('Bitte Datum, Beginn und Ende angeben.');
        $('#ev-info').hidden = false;
        return;
      }
      const clean = (q) => $(q).value.trim().replace(/\s+/g, ' ');
      const saved = await saveEvent({ ...ev, name: clean('#ev-name'), place: clean('#ev-place'), date: $('#ev-date').value, days: ev.kind === 'turnier' ? ev.days : 1, start, end, week: $('#ev-week').checked });
      s.close();
      toast(old ? $t`${eventKind(saved)} gespeichert` : $t`${eventKind(saved)} eingetragen`);
      if (onSaved) onSaved(saved);
    } else if (t('[data-ev-del]')) {
      const ok = await confirmSheet({ title: $t`${eventKind(old)} löschen?`, message: `${eventTitle(old)}, ${fmtDateShort(fromKey(old.date))}`, confirm: $t('Löschen'), danger: true });
      if (!ok) return;
      await removeEvent(old.id);
      s.close();
      undoBar($t`${eventKind(old)} gelöscht`, () => saveEvent(old));
    }
  });
  update();
}
