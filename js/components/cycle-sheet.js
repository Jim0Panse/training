// Zyklus eintragen: Beginn und Ende der Periode (askStart, askEnd), das Blatt zu einem Tag (openCycleDay) und die
// Knoepfe fuer Energie und Schmerzen, die auch auf der Seite „Zyklus“ und in der Kachel auf Start stehen.
// Jeder Tipp speichert sofort; ein zweiter Tipp auf dieselbe Antwort nimmt sie zurueck.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet, actionSheet } from './sheet.js';
import { undoBar } from './undo.js';
import { ENERGY, PAIN, FLOW, SYMPTOMS, entry, saveEntry, startPeriod, endPeriod, setPeriodDay, periodOn, openPeriod, cycleDay, plus } from '../lib/cycle.js';
import { dateKey, fromKey, fmtDateShort, fmtDayMonth, fmtRange } from '../lib/format.js';
import { esc, on, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

// ---------- Bausteine ----------
/** Energie: vier Knoepfe mit ein bis vier gefuellten Punkten. key: Tag, fuer den sie gelten */
export const energyHTML = (key, v) => `<div class="cy-pick cy-energy" role="group" aria-label="${$t('Energie')}" data-cy-day="${key}">${[1, 2, 3, 4].map((n) => `<button type="button" data-cy-energy="${n}" class="${v === n ? 'on' : ''}" aria-pressed="${v === n}">
    <span class="cy-lv" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'f' : ''}"></i>`).join('')}</span>${ENERGY[n]}</button>`).join('')}</div>`;
const pick = (key, attr, label, names, from, v) => `<div class="cy-pick" role="group" aria-label="${label}" data-cy-day="${key}">${names.map((l, i) => (i < from ? '' : `<button type="button" data-cy-${attr}="${i}" class="${v === i ? 'on' : ''}" aria-pressed="${v === i}">${l}</button>`)).join('')}</div>`;
export const painHTML = (key, v) => pick(key, 'pain', $t('Schmerzen'), PAIN, 0, v);
const flowHTML = (key, v) => pick(key, 'flow', $t('Stärke der Blutung'), FLOW, 1, v);
const symHTML = (key, list) => `<div class="chips cy-syms" role="group" aria-label="${$t('Beschwerden')}" data-cy-day="${key}">${SYMPTOMS.map((s) => `<button class="chip ${list.includes(s.id) ? 'on' : ''}" type="button" data-cy-sym="${s.id}" aria-pressed="${list.includes(s.id)}">${s.name}</button>`).join('')}</div>`;

/** Haengt die Knoepfe an eine Seite oder ein Blatt. -> off() */
export function bindCycleInputs(root) {
  const keyOf = (b) => b.closest('[data-cy-day]').dataset.cyDay;
  const choose = (field, attr) => (e, b) => {
    e.stopPropagation();
    const key = keyOf(b), v = Number(b.dataset[attr]);
    saveEntry(key, { [field]: (entry(key) || {})[field] === v ? null : v });
  };
  const offs = [
    on(root, 'click', '[data-cy-energy]', choose('energy', 'cyEnergy')),
    on(root, 'click', '[data-cy-pain]', choose('pain', 'cyPain')),
    on(root, 'click', '[data-cy-flow]', choose('flow', 'cyFlow')),
    on(root, 'click', '[data-cy-sym]', (e, b) => {
      const key = keyOf(b), id = b.dataset.cySym, list = (entry(key) || {}).sym || [];
      saveEntry(key, { sym: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] });
    }),
    on(root, 'click', '[data-cy-start]', (e) => { e.stopPropagation(); askStart(); }),
    on(root, 'click', '[data-cy-end]', (e) => { e.stopPropagation(); askEnd(); }),
  ];
  return () => offs.forEach((f) => f());
}

// ---------- Beginn und Ende ----------
/** Kleines Blatt mit einem Datum -> Tag oder null */
function askDate(title, { min = '', max = dateKey(), value = max } = {}) {
  return new Promise((resolve) => {
    const s = openSheet({
      title,
      body: `<input class="input" type="date" id="cy-date" ${min ? `min="${min}"` : ''} max="${max}" value="${value}" aria-label="${$t('Datum')}">
        <button class="btn mt-16" type="button" data-ok>${$t('Eintragen')}</button>`,
      onClose: (r) => resolve(r || null),
    });
    s.body.querySelector('[data-ok]').addEventListener('click', () => {
      const v = s.body.querySelector('#cy-date').value;
      if (!/^\d{4}-\d\d-\d\d$/.test(v) || v > max || (min && v < min)) { toast($t('Bitte einen Tag wählen, der passt')); return; }
      s.close(v);
    });
  });
}
/** „Heute“, „Gestern“, „Vorgestern“ oder ein anderer Tag */
async function askDay(title, min = '') {
  const t = dateKey();
  const days = [[0, $t('Heute')], [1, $t('Gestern')], [2, $t('Vorgestern')]].filter(([n]) => !min || plus(t, -n) >= min);
  const v = await actionSheet({ title, actions: [...days.map(([n, label]) => ({ label, value: plus(t, -n) })), { label: $t('An einem anderen Tag'), value: 'x', icon: 'calendar' }] });
  return v === 'x' ? askDate(title, { min }) : v;
}

/** Text der Leiste „Rückgängig“ nach dem Eintragen */
function told({ period, guessed, restore }) {
  const a = fromKey(period.start);
  undoBar(guessed && period.end ? $t`Periode ${fmtRange(a, fromKey(period.end))} eingetragen` : $t`Periode ab ${fmtDayMonth(a)} eingetragen`, restore);
}
export async function askStart() {
  const key = await askDay($t('Wann hat deine Periode begonnen?'));
  if (key) told(await startPeriod(key));
}
export async function askEnd() {
  const p = openPeriod();
  if (!p) return;
  const key = await askDay($t('Wann war der letzte Tag deiner Periode?'), p.start);
  if (!key) return;
  const { restore } = await endPeriod(key);
  undoBar($t`Periode ${fmtRange(fromKey(p.start), fromKey(key))} eingetragen`, restore);
}

// ---------- Ein Tag ----------
export const dayTitle = (key) => {
  const t = dateKey();
  return key === t ? $t('Heute') : key === plus(t, -1) ? $t('Gestern') : fmtDateShort(fromKey(key));
};

export function openCycleDay(key) {
  if (key > dateKey()) return;
  let offDb = () => {}, offIn = () => {};
  const s = openSheet({ title: dayTitle(key), cls: 'cy-sheet', onClose: () => { offDb(); offIn(); } });
  s.body.innerHTML = `<div id="cy-form"></div>
    <p class="sk-label">${$t('Notiz')}</p>
    <input class="input" type="text" id="cy-note" maxlength="200" autocomplete="off" enterkeyhint="done" placeholder="${$t('Nur für dich, steht in keinem Bericht')}" aria-label="${$t('Notiz')}" value="${esc((entry(key) || {}).note || '')}">
    <button class="btn mt-16" type="button" data-done>${$t('Fertig')}</button>`;
  const form = s.body.querySelector('#cy-form'), note = s.body.querySelector('#cy-note');
  const draw = () => {
    const e = entry(key) || {}, p = periodOn(key), day = cycleDay(key);
    form.innerHTML = `
      ${day ? `<p class="field-hint cy-dayno">${$t`Tag ${day} des Zyklus`}</p>` : ''}
      <div class="card cy-toggle"><label class="grow row-title" for="cy-per">${$t('Periode an diesem Tag')}</label>
        <label class="switch"><input type="checkbox" id="cy-per" ${p ? 'checked' : ''}><span></span></label></div>
      ${p ? `<p class="sk-label">${$t('Stärke der Blutung')}</p>${flowHTML(key, e.flow)}` : ''}
      <p class="sk-label">${$t('Energie')}</p>${energyHTML(key, e.energy)}
      <p class="sk-label">${$t('Schmerzen')}</p>${painHTML(key, e.pain)}
      <p class="sk-label">${$t('Beschwerden')}</p>${symHTML(key, e.sym || [])}`;
  };
  draw();
  offDb = db.subscribe(() => { if (!s.closed) draw(); });
  offIn = bindCycleInputs(s.body);
  s.body.addEventListener('change', async (e) => {
    if (e.target.id === 'cy-note') saveEntry(key, { note: note.value.trim() });
    if (e.target.id !== 'cy-per') return;
    const add = e.target.checked, before = periodOn(key);
    const restore = await setPeriodDay(key, add);
    const p = periodOn(key);
    // Rueckwirkend eingetragen: Das Ende ist geschaetzt, also sagen, was jetzt drinsteht
    if (add && p) undoBar(p.end && p.end !== p.start ? $t`Periode ${fmtRange(fromKey(p.start), fromKey(p.end))} eingetragen` : $t`Periode ab ${fmtDayMonth(fromKey(p.start))} eingetragen`, restore);
    else if (!add && before) undoBar($t('Periode geändert'), restore);
  });
  note.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); note.blur(); } });
  s.body.querySelector('[data-done]').addEventListener('click', () => { note.blur(); s.close(); });
}

/** Knopf passend zum Stand: Beginn oder Ende eintragen */
export const periodButton = (cls = 'btn') => (openPeriod()
  ? `<button class="${cls}" type="button" data-cy-end>${icon('check')}${$t('Periode ist vorbei')}</button>`
  : `<button class="${cls}" type="button" data-cy-start>${icon('drop')}${$t('Periode hat begonnen')}</button>`);
