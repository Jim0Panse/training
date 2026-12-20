// Blatt „Serie pausieren“ (Test-Design „Glut“, Kachel „Serie“ auf Start): Urlaub oder krank, von bis.
// Geplante Workouts an Pausentagen fallen weg (lib/streak.js); der Kalender im Verlauf zeigt die Tage.
// Darunter laufende und kommende Pausen, jede loeschbar (mit Rueckgaengig).

import { openSheet } from './sheet.js';
import { undoBar } from './undo.js';
import { openPauses, savePause, deletePause, PAUSE_WHY } from '../lib/streak.js';
import { dateKey, addDays, fromKey, fmtDateShort } from '../lib/format.js';
import { esc, uid, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as db from '../db.js';

const range = (p) => (p.from === p.to ? fmtDateShort(fromKey(p.from)) : `${fmtDateShort(fromKey(p.from))} – ${fmtDateShort(fromKey(p.to))}`);

export function openPauseSheet() {
  let why = 'urlaub';
  const today = dateKey(new Date());
  const s = openSheet({ title: 'Serie pausieren', cls: 'pause-sheet', onClose: () => off() });
  const draw = () => {
    if (s.closed) return;
    const list = openPauses();
    s.body.innerHTML = `<div class="stack">
      <p class="field-hint">Im Urlaub oder krank? In der Pause zählt kein Workout aus dem Plan. Deine Serie wächst nicht, reißt aber auch nicht ab.</p>
      <div class="seg" role="tablist" aria-label="Grund">${Object.entries(PAUSE_WHY).map(([k, l]) => `<button type="button" data-why="${k}" class="${why === k ? 'on' : ''}" role="tab" aria-selected="${why === k}">${l}</button>`).join('')}</div>
      <div class="pause-dates">
        <label class="field"><span class="field-label">Von</span><input class="input" type="date" id="ps-from" value="${today}"></label>
        <label class="field"><span class="field-label">Bis</span><input class="input" type="date" id="ps-to" value="${dateKey(addDays(new Date(), 6))}"></label>
      </div>
      <button class="btn" type="button" data-ps-save>${icon('pause')}Pause eintragen</button>
      ${list.length ? `<p class="sk-label">Eingetragen</p><div class="list">${list.map((p) => `<div class="row">
          <span class="grow"><span class="row-title">${esc(PAUSE_WHY[p.why] || 'Pause')}</span><span class="row-sub">${esc(range(p))}</span></span>
          <button class="icon-btn plain sm" type="button" data-ps-del="${esc(p.id)}" aria-label="Pause ${esc(range(p))} löschen">${icon('trash')}</button></div>`).join('')}</div>` : ''}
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
      if (!/^\d{4}-\d\d-\d\d$/.test(from) || !/^\d{4}-\d\d-\d\d$/.test(to)) { toast('Bitte beide Tage wählen'); return; }
      const p = from <= to ? { from, to } : { from: to, to: from };
      await savePause({ id: uid(), why, ...p });
      s.close();
      toast(`Pause eingetragen: ${range(p)}`);
    } else if (t('[data-ps-del]')) {
      const id = t('[data-ps-del]').dataset.psDel;
      const p = openPauses().find((x) => x.id === id);
      const restore = await deletePause(id);
      undoBar(`Pause ${p ? range(p) : ''} gelöscht`, restore);
    }
  });
}
