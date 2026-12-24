// Leiste des laufenden Timers: Verlaesst man seine Seite, laeuft er weiter, und diese Pille zeigt ueberall Phase und
// Restzeit. Ein Tipp fuehrt zurueck. Sie liegt ausserhalb der Ansichten und bleibt ueber Seitenwechsel stehen; auf der
// Timer-Seite selbst, beim Tippen und unter Blaettern blendet app.css sie aus.

import { $t } from '../lib/i18n.js';
import { timerState, onTimer, clearTimer } from '../lib/timer.js';
import { PHASE, bigTime } from '../views/timer-run.js';
import { fmtStopwatch } from '../lib/format.js';
import { el, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const DONE_MS = 8000; // so lange steht „Timer fertig“ noch da

export function initTimerPill() {
  let pill = null, key = '', gone = null;
  const remove = () => { if (pill) pill.remove(); pill = null; key = ''; clearTimeout(gone); gone = null; };
  const draw = () => {
    const s = timerState();
    if (!s) { remove(); return; }
    const big = bigTime(s);
    const time = big.includes(':') ? big : fmtStopwatch(Number(big) * 1000);
    const label = s.done ? $t('Timer fertig') : s.paused ? $t('Angehalten') : s.step.name || PHASE[s.step.phase];
    const round = !s.done && s.cfg.rounds > 1 && s.step.phase !== 'prep' ? `${s.step.round}/${s.cfg.rounds}` : '';
    const k = [label, s.done ? '' : time, round].join('|');
    if (k === key) return;
    key = k;
    if (!pill) {
      pill = el('<a class="tm-pill" href="#/timer/lauf"></a>');
      document.body.append(pill);
    }
    pill.dataset.phase = s.done ? 'done' : s.step.phase;
    pill.innerHTML = `${icon(s.done ? 'check' : s.paused ? 'pause' : 'timer')}<span class="tm-pill-l">${esc(label)}</span>${s.done ? '' : `<strong class="num">${time}</strong>`}${round ? `<small class="num">${round}</small>` : ''}`;
    pill.setAttribute('aria-label', $t`Timer öffnen: ${label}`);
    // Fertig, aber niemand auf der Timer-Seite: nach einer Weile von selbst verschwinden
    if (s.done && !gone && !document.querySelector('.tm-done, .tm-run')) gone = setTimeout(() => { gone = null; const n = timerState(); if (n && n.done && !document.querySelector('.tm-done')) clearTimer(); }, DONE_MS);
  };
  onTimer(draw);
  draw();
}
