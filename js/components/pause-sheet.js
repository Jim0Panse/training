// Blatt „Serie pausieren“ (Test-Design „Glut“, Kachel „Serie“ auf Start): Urlaub, krank oder Dienstreise, von bis.
// Nach dem Eintragen taucht das Faultier auf und wuenscht etwas Passendes (sloth-wish.js).
// Geplante Workouts an Pausentagen fallen weg (lib/streak.js); der Kalender im Verlauf zeigt die Tage.
// Darunter laufende und kommende Pausen, jede loeschbar (mit Rueckgaengig).

import { $t } from '../lib/i18n.js';
import { openSheet } from './sheet.js';
import { undoBar } from './undo.js';
import { slothWish } from './sloth-wish.js';
import { openPauses, savePause, deletePause, PAUSE_WHY } from '../lib/streak.js';
import { dateKey, addDays, fromKey, fmtDateShort } from '../lib/format.js';
import { esc, uid, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as db from '../db.js';

const range = (p) => (p.from === p.to ? fmtDateShort(fromKey(p.from)) : `${fmtDateShort(fromKey(p.from))} – ${fmtDateShort(fromKey(p.to))}`);

export function openPauseSheet() {
  let why = 'urlaub';
  const today = dateKey(new Date());
  const s = openSheet({ title: $t('Serie pausieren'), cls: 'pause-sheet', onClose: () => off() });
  const draw = () => {
    if (s.closed) return;
    const list = openPauses();
    s.body.innerHTML = `<div class="stack">
      <p class="field-hint">${$t('Im Urlaub, krank oder auf Dienstreise? In der Pause zählt kein Workout aus dem Plan. Deine Serie wächst nicht, reißt aber auch nicht ab.')}</p>
      <div class="seg" role="tablist" aria-label="${$t('Grund')}">${Object.entries(PAUSE_WHY).map(([k, l]) => `<button type="button" data-why="${k}" class="${why === k ? 'on' : ''}" role="tab" aria-selected="${why === k}">${l}</button>`).join('')}</div>
      <div class="pause-dates">
        <label class="field"><span class="field-label">${$t('Von##Datum')}</span><input class="input" type="date" id="ps-from" value="${today}"></label>
        <label class="field"><span class="field-label">${$t('Bis##Datum')}</span><input class="input" type="date" id="ps-to" value="${dateKey(addDays(new Date(), 6))}"></label>
      </div>
      <button class="btn" type="button" data-ps-save>${icon('pause')}${$t('Pause eintragen')}</button>
      ${list.length ? `<p class="sk-label">${$t('Eingetragen##Pausen')}</p><div class="list">${list.map((p) => `<div class="row">
          <span class="grow"><span class="row-title">${esc(PAUSE_WHY[p.why] || $t('Pause##Serie'))}</span><span class="row-sub">${esc(range(p))}</span></span>
          <button class="icon-btn plain sm" type="button" data-ps-del="${esc(p.id)}" aria-label="${$t`Pause ${esc(range(p))} löschen`}">${icon('trash')}</button></div>`).join('')}</div>` : ''}
    </div>`;
  };
  const off = db.subscribe(draw);
  draw();
  s.body.addEventListener('click', async (e) => {
    const t = (q) => e.target.closest(q);
    if (t('[data-why]')) {
      why = t('[data-why]').dataset.why;
      s.body.querySelectorAll('[data-why]').forEach((b) => { const on = b.dataset.why === why; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    } else if (t('[data-ps-save]')) {
      const from = s.body.querySelector('#ps-from').value, to = s.body.querySelector('#ps-to').value;
      if (!/^\d{4}-\d\d-\d\d$/.test(from) || !/^\d{4}-\d\d-\d\d$/.test(to)) { toast($t('Bitte beide Tage wählen')); return; }
      const p = from <= to ? { from, to } : { from: to, to: from };
      await savePause({ id: uid(), why, ...p });
      s.close();
      slothWish(why, $t`Pause eingetragen: ${range(p)}`);
    } else if (t('[data-ps-del]')) {
      const id = t('[data-ps-del]').dataset.psDel;
      const p = openPauses().find((x) => x.id === id);
      const restore = await deletePause(id);
      undoBar($t`Pause ${p ? range(p) : ''} gelöscht`, restore);
    }
  });
}
