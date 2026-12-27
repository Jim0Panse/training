// Blatt zum Import aus Strong oder Hevy (lib/csv-import.js): was in der Datei steckt, welche Uebung wozu gehoert, und
// die Einheit, wenn die Datei sie nicht nennt. Uebernommen wird erst mit dem Knopf, und das laesst sich zuruecknehmen.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet, confirmSheet, actionSheet } from './sheet.js';
import { pickExercises } from './exercise-picker.js';
import { undoBar } from './undo.js';
import { readWorkouts, matcher, freshOnes, importWorkouts } from '../lib/csv-import.js';
import { fmtDateNum, weightUnit } from '../lib/format.js';
import { esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export async function openImport(file) {
  let data;
  try {
    if (file.size > 50 * 1024 * 1024) throw new Error($t('Die Datei ist zu groß.'));
    data = readWorkouts(await file.text());
  } catch (err) {
    await confirmSheet({ title: $t('Import nicht möglich'), message: err.message, confirm: 'OK', cancel: null });
    return;
  }
  const list = freshOnes(data), old = data.workouts.length - list.length;
  if (!list.length) {
    await confirmSheet({ title: $t('Alles schon da'), message: $t('Die Workouts aus dieser Datei hast du bereits übernommen.'), confirm: 'OK', cancel: null });
    return;
  }
  const find = await matcher(), map = new Map(), names = [...new Set(list.flatMap((w) => w.items.map((it) => it.name)))];
  names.forEach((n) => { const ex = find(n); if (ex) map.set(n, ex.id); });
  // Was keinen Treffer hat, steht oben: Da lohnt der Blick
  names.sort((a, b) => map.has(a) - map.has(b) || a.localeCompare(b));
  let unit = data.unit || weightUnit();

  const s = openSheet({ title: $t`Aus ${data.app} importieren`, full: true, cls: 'imp-sheet' });
  const draw = () => {
    const open = names.filter((n) => !map.has(n)).length;
    const row = (n) => { const ex = map.has(n) && db.exercise(map.get(n)); return `<button class="row" type="button" data-name="${esc(n)}"><span class="grow"><span class="row-title">${esc(n)}</span>
        <span class="row-sub ${ex ? '' : 'imp-new'}">${ex ? esc(ex.name) : $t('Wird neu angelegt')}</span></span>${icon('chevronRight', 'chev')}</button>`; };
    s.body.innerHTML = `
      <div class="info-note">${icon('calendar')}<span><strong>${list.length === 1 ? $t('1 Workout') : $t`${list.length} Workouts`}</strong> ${list.length === 1 ? $t`vom ${fmtDateNum(list[0].start)}.` : $t`vom ${fmtDateNum(list[0].start)} bis ${fmtDateNum(list[list.length - 1].start)}.`} ${old ? $t`${old} aus der Datei sind schon da und werden übersprungen.` : ''} ${$t('Deine vorhandenen Workouts bleiben.')}</span></div>
      ${data.unit ? '' : `<h3 class="section-title">${$t('In welcher Einheit stehen die Gewichte?')}</h3>
        <div class="seg" role="tablist" aria-label="${$t('Gewichtseinheit')}">${[['kg', 'kg'], ['lb', 'lbs']].map(([v, l]) => `<button type="button" data-imp-unit="${v}" class="${unit === v ? 'on' : ''}" role="tab" aria-selected="${unit === v}">${l}</button>`).join('')}</div>`}
      <h3 class="section-title">${$t('Übungen')}</h3>
      <p class="field-hint">${open ? $t('Tipp eine Übung an, um sie einer aus der App zuzuordnen. Neu angelegten fehlen noch die Muskeln, bis du sie einträgst.') : $t('Alle Übungen gibt es in der App. Tipp eine an, um die Zuordnung zu ändern.')}</p>
      <div class="list set-list">${names.map(row).join('')}</div>
      <div class="sticky-actions"><button class="btn" type="button" data-go>${icon('download')}${list.length === 1 ? $t('1 Workout übernehmen') : $t`${list.length} Workouts übernehmen`}</button></div>`;
  };
  draw();
  on(s.body, 'click', '[data-imp-unit]', (e, b) => { unit = b.dataset.impUnit; draw(); });
  on(s.body, 'click', '[data-name]', async (e, b) => {
    const n = b.dataset.name;
    const v = map.has(n) ? await actionSheet({ title: n, actions: [{ label: $t('Andere Übung wählen'), value: 'pick', icon: 'swap' }, { label: $t('Neu anlegen'), value: 'new', icon: 'plus' }] }) : 'pick';
    if (v === 'new') map.delete(n);
    if (v === 'pick') {
      const r = await pickExercises({ title: n, multi: false });
      if (r.ids[0]) map.set(n, r.ids[0]); else if (r.create != null) map.delete(n);
    }
    if (v) draw();
  });
  on(s.body, 'click', '[data-go]', async (e, b) => {
    b.disabled = true;
    try {
      const r = await importWorkouts(data, map, unit);
      s.close();
      undoBar(r.sessions.length === 1 ? $t('1 Workout übernommen') : $t`${r.sessions.length} Workouts übernommen`, r.undo, { ms: 12000 });
    } catch (err) {
      console.error(err);
      b.disabled = false;
      await confirmSheet({ title: $t('Import fehlgeschlagen'), message: $t('Die Daten konnten nicht gespeichert werden. Bitte noch einmal versuchen.'), confirm: 'OK', cancel: null });
    }
  });
}
