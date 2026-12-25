// Haltezeit im laufenden Workout (Plank, Wandsitz, Dehnungen): Die eingetragene Zeit laeuft bildschirmfuellend herunter,
// lesbar auch vom Boden aus. Aussehen und Toene sind die des Intervalltimers (views/timer-run.js, lib/timer.js), sein
// Stand bleibt unberuehrt. Vorweg gibt es ein paar Sekunden, um in Position zu gehen.
//
// holdTimer({ name, sub, seconds, onEnd }) -> { close() }
//   onEnd(sek) kommt genau einmal: volle Zeit, die bis „Jetzt beenden“ gehaltenen Sekunden oder null beim Abbrechen.

import { $t } from '../lib/i18n.js';
import { schedule, cuesOf } from '../lib/timer.js';
import { play, say, hush, wakeSound } from '../lib/timer-sound.js';
import { fmtStopwatch } from '../lib/format.js';
import { el, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const PREP = 5;                 // Sekunden, um in Position zu gehen
const TICK = 100, LOOK = 260;   // Toene liegen etwas im Voraus in der Audio-Uhr (wie lib/timer.js)

export function holdTimer({ name, sub = '', seconds, onEnd }) {
  const cfg = { kind: 'interval', prep: PREP, work: seconds, rest: 0, rounds: 1, sets: 1, setRest: 0 };
  const steps = schedule(cfg), cues = cuesOf(cfg, steps);
  const from = PREP * 1000, end = from + seconds * 1000;
  const wrap = el(`<div class="tm-run hold-run guide" data-phase="prep" role="dialog" aria-modal="true" aria-label="${esc(name)}">
      <div class="tm-level" aria-hidden="true"></div>
      <div class="tm-top"><button class="icon-btn" type="button" data-cancel aria-label="${$t('Abbrechen')}">${icon('close')}</button><h1>${esc(name)}</h1><span></span></div>
      <div class="tm-face"><div class="tm-phase"></div><div class="tm-digits num" role="timer"></div><div class="tm-next">${$t`Ziel ${`<span class="num">${fmtStopwatch(seconds * 1000)}</span>`}##Haltezeit`}</div></div>
      <div class="tm-foot">${esc(sub)}</div>
      <button class="tm-lap" type="button" data-stop>${$t`${icon('stop')}Jetzt beenden`}</button>
      <p class="sr-only" aria-live="assertive"></p>
    </div>`);
  const $ = (s) => wrap.querySelector(s);
  const behind = document.getElementById('view');
  const origin = Date.now();
  let heard = -1, phase = '', big = '', over = false;

  /** Schliessen und melden; bei voller Zeit klingt das Endsignal noch aus */
  function finish(sec) {
    if (over) return;
    over = true;
    clearInterval(clock);
    if (sec !== seconds) hush();
    document.removeEventListener('visibilitychange', onVisible);
    document.removeEventListener('keydown', onKey, true);
    behind.inert = false;
    wrap.classList.add('out');
    setTimeout(() => wrap.remove(), 240);
    onEnd(sec);
  }
  function tick() {
    const e = Date.now() - origin;
    for (const c of cues) {
      if (c.at <= heard || c.at > e + LOOK) continue;
      heard = c.at;
      if (c.at < e - 400) continue; // nach dem Entsperren nicht alles nachholen
      const wait = Math.max(0, c.at - e);
      if (c.tone) play(c.tone, wait);
      if (c.text) say(c.text, wait + (c.tone ? 320 : 0));
    }
    if (e >= end) { finish(seconds); return; }
    const p = e < from ? 'prep' : 'work';
    const left = (p === 'prep' ? from : end) - e;
    if (p !== phase) {
      phase = p;
      wrap.dataset.phase = p;
      $('[data-stop]').disabled = p === 'prep';
      $('.tm-phase').textContent = $('.sr-only').textContent = p === 'prep' ? $t('Bereit machen') : $t('Halten##Haltezeit');
    }
    const ms = Math.ceil(left / 1000) * 1000;
    const text = ms < 60000 ? String(ms / 1000) : fmtStopwatch(ms);
    if (text !== big) { big = text; $('.tm-digits').textContent = text; $('.tm-digits').dataset.len = text.length; }
    $('.tm-level').style.transform = `scaleY(${(left / (p === 'prep' ? from : end - from)).toFixed(4)})`;
    wrap.classList.toggle('last', left <= 3000);
  }
  const onVisible = () => { if (document.visibilityState === 'visible') { wakeSound(); tick(); } };
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); finish(null); } };

  hush();
  wakeSound(); // aus dem Tipp heraus, sonst bleibt iOS stumm
  document.body.append(wrap);
  behind.inert = true;
  $('[data-cancel]').addEventListener('click', () => finish(null));
  $('[data-stop]').addEventListener('click', () => {
    const sec = Math.floor((Date.now() - origin - from) / 1000);
    finish(sec > 0 ? Math.min(sec, seconds) : null);
  });
  document.addEventListener('visibilitychange', onVisible);
  document.addEventListener('keydown', onKey, true);
  const clock = setInterval(tick, TICK);
  tick();
  return { close: () => finish(null) };
}
