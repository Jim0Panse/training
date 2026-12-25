// Blatt „Streak pausieren“ (Test-Design „Glut“, Kachel „Streak“ auf Start): Urlaub, krank oder Dienstreise, von bis.
// Nach dem Eintragen taucht das Faultier auf und wuenscht etwas Passendes (sloth-wish.js).
// Geplante Workouts an Pausentagen fallen weg (lib/streak.js); der Kalender im Verlauf zeigt die Tage.
// Darunter laufende und kommende Pausen, jede loeschbar (mit Rueckgaengig).
// openPauseInfo(id): kleines Blatt zu einer Pause, nach einem Tipp auf ihr Band im Kalender.

import { $t } from '../lib/i18n.js';
import { openSheet } from './sheet.js';
import { undoBar } from './undo.js';
import { slothWish } from './sloth-wish.js';
import { openPauses, pauses, savePause, deletePause, PAUSE_WHY } from '../lib/streak.js';
import { dateKey, addDays, fromKey, fmtDateShort, fmtDateFull, dayDiff } from '../lib/format.js';
import { navigate } from '../router.js';
import { esc, uid, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as db from '../db.js';

const range = (p) => (p.from === p.to ? fmtDateShort(fromKey(p.from)) : `${fmtDateShort(fromKey(p.from))} – ${fmtDateShort(fromKey(p.to))}`);

export function openPauseInfo(id) {
  const p = pauses().find((x) => x.id === id);
  if (!p) return;
  const from = fromKey(p.from), to = fromKey(p.to), n = dayDiff(from, to) + 1;
  const row = (label, value) => `<div class="row"><span class="grow row-title">${label}</span><span class="row-value">${esc(value)}</span></div>`;
  const s = openSheet({
    title: PAUSE_WHY[p.why] || $t('Pause##Streak'),
    body: `<div class="list">${n === 1 ? row($t('Tag##Datum'), fmtDateFull(from))
      : row($t('Von##Datum'), fmtDateFull(from)) + row($t('Bis##Datum'), fmtDateFull(to)) + row($t('Dauer'), $t`${n} Tage`)}</div>
      <p class="field-hint mt-12">${$t('In dieser Zeit zählt kein Workout aus dem Plan für deine Streak.')}</p>
      <button class="btn btn-secondary mt-16" type="button" data-streak>${$t('Zur Streak')}</button>`,
  });
  s.body.querySelector('[data-streak]').addEventListener('click', () => { s.close(); navigate('#/serie'); });
}

export function openPauseSheet() {
  let why = 'urlaub';
  const today = dateKey(new Date());
  const s = openSheet({ title: $t('Streak pausieren'), cls: 'pause-sheet', onClose: () => off() });
  const draw = () => {
    if (s.closed) return;
    const list = openPauses();
    s.body.innerHTML = `<div class="stack">
      <p class="field-hint">${$t('Im Urlaub, krank oder auf Dienstreise? In der Pause zählt kein Workout aus dem Plan. Deine Streak wächst nicht, reißt aber auch nicht ab.')}</p>
      <div class="seg" role="tablist" aria-label="${$t('Grund')}">${Object.entries(PAUSE_WHY).map(([k, l]) => `<button type="button" data-why="${k}" class="${why === k ? 'on' : ''}" role="tab" aria-selected="${why === k}">${l}</button>`).join('')}</div>
      <div class="pause-dates">
        <label class="field"><span class="field-label">${$t('Von##Datum')}</span><input class="input" type="date" id="ps-from" value="${today}"></label>
        <label class="field"><span class="field-label">${$t('Bis##Datum')}</span><input class="input" type="date" id="ps-to" value="${dateKey(addDays(new Date(), 6))}"></label>
      </div>
      <button class="btn" type="button" data-ps-save>${icon('pause')}${$t('Pause eintragen')}</button>
      ${list.length ? `<p class="sk-label">${$t('Eingetragen##Pausen')}</p><div class="list">${list.map((p) => `<div class="row">
          <span class="grow"><span class="row-title">${esc(PAUSE_WHY[p.why] || $t('Pause##Streak'))}</span><span class="row-sub">${esc(range(p))}</span></span>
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
