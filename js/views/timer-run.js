// Laufender Timer (#/timer/lauf): ganzer Bildschirm in der Farbe der Phase, lesbar aus einigen Metern. Die Farbe steht
// wie eine Fuellung im Bild und sinkt, waehrend die Phase ablaeuft. Tippen auf die Zeit haelt an und setzt fort.
// Bei AMRAP und Stoppuhr zaehlt ein grosser Knopf die Runden, am Ende steht das Ergebnis hier.
// Quer gehalten stehen die Zeit links und die Knoepfe rechts (css/app.css, die einzige Seite mit Querformat).
// Der Pfeil oben links legt den Timer nur weg: Er laeuft weiter, die Leiste timer-pill.js fuehrt zurueck.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { timerState, onTimer, pauseTimer, resumeTimer, skipStep, addLap, undoLap, restartTimer, stopTimer, clearTimer } from '../lib/timer.js';
import { soundMode, wakeSound, hasVoice } from '../lib/timer-sound.js';
import { totals } from '../lib/timer.js';
import { sloth } from '../components/sloth.js';
import { pressSloth, readySloth } from '../components/sloth-motion.js';
import { fmtStopwatch } from '../lib/format.js';
import { on, esc, toast, flash } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { goBack } from '../router.js';

export const PHASE = { prep: $t('Bereit machen'), work: $t('Arbeit'), rest: $t('Pause##Satzpause'), setrest: $t('Satzpause') };
const SOUND = {
  tone: ['volume', $t('Töne an')], voice: ['voice', $t('Töne und Stimme an')], off: ['mute', $t('Töne aus')],
};
const NEXT_SOUND = { tone: 'voice', voice: 'off', off: 'tone' };
const free = (c) => c.kind === 'amrap' || c.kind === 'watch'; // Runden zaehlt man selbst

/** Zeit gross: unter einer Minute nur Sekunden. Rueckwaerts aufgerundet, damit „1“ die letzte Sekunde ist */
export function bigTime(s) {
  const ms = s.step.ms === Infinity ? s.gone : Math.ceil(s.left / 1000) * 1000;
  return ms < 60000 && s.step.ms !== Infinity ? String(Math.floor(ms / 1000)) : fmtStopwatch(ms);
}

export function render(root) {
  let shown = {}; // zuletzt gezeigte Texte, nur Geaendertes wird angefasst
  const leave = () => goBack('#/timer');
  if (!timerState()) { // z. B. neu geladen, als der Timer schon vorbei war
    root.innerHTML = `<div class="tm-run idle"><p>${$t('Es läuft kein Timer.')}</p><button class="btn" type="button" data-back="#/timer">${$t('Zum Timer')}</button></div>`;
    return undefined;
  }

  function drawRun(s) {
    shown = { name: s.name };
    root.innerHTML = `<div class="tm-run">
      <div class="tm-level" aria-hidden="true"></div>
      <header class="tm-top">
        <button class="icon-btn" type="button" data-back="#/timer" aria-label="${$t('Zurück, der Timer läuft weiter')}">${icon('chevronLeft')}</button>
        <h1>${esc(s.name)}</h1>
        <button class="icon-btn" type="button" data-sound></button>
      </header>
      <button class="tm-face" type="button" data-toggle>
        <span class="tm-phase"></span>
        <span class="tm-digits num" role="timer"></span>
        <span class="tm-next"></span>
      </button>
      <div class="tm-count">
        ${free(s.cfg) ? `<button class="tm-lap" type="button" data-lap>${$t`${icon('plus')}Runde geschafft`}</button><p class="tm-lapline"></p>` : '<p class="tm-round"></p><div class="tm-dots" aria-hidden="true"></div>'}
      </div>
      <div class="tm-foot">
        <p class="tm-rest"></p>
        <div class="tm-paused"><button type="button" data-restart>${$t`${icon('undo')}Von vorn`}</button><button class="tm-stop" type="button" data-stop>${$t`${icon('stop')}Beenden`}</button></div>
      </div>
      <div class="tm-ctrl">
        <button type="button" data-skip="-1" aria-label="${$t('Abschnitt zurück')}">${icon('skipBack')}</button>
        <button class="tm-main" type="button" data-toggle></button>
        <button type="button" data-skip="1" aria-label="${$t('Abschnitt überspringen')}">${icon('skipNext')}</button>
      </div>
      <p class="sr-only" aria-live="assertive" id="tm-live"></p>
    </div>`;
    drawSound();
  }
  const drawSound = () => {
    const b = root.querySelector('[data-sound]');
    if (!b) return;
    const [ic, l] = SOUND[soundMode()];
    b.innerHTML = icon(ic);
    b.setAttribute('aria-label', l);
  };
  const put = (key, sel, html) => {
    if (shown[key] === html) return false;
    shown[key] = html;
    root.querySelector(sel).innerHTML = html;
    return true;
  };

  function update(s) {
    const box = root.querySelector('.tm-run');
    const count = free(s.cfg);
    const { step, next } = s;
    if (shown.i !== s.i || shown.paused !== s.paused) {
      const level = box.querySelector('.tm-level');
      if (shown.i !== s.i) { level.style.transition = 'none'; requestAnimationFrame(() => requestAnimationFrame(() => { level.style.transition = ''; })); }
      box.dataset.phase = step.phase;
      box.classList.toggle('paused', s.paused);
      const label = s.paused ? $t('Weiter##Timer') : $t('Anhalten');
      box.querySelector('.tm-main').innerHTML = icon(s.paused ? 'play' : 'pause');
      box.querySelector('.tm-main').setAttribute('aria-label', label);
      // Eine einzige Zeit: Springen beendete sie mit einem Fehltipp
      box.querySelectorAll('[data-skip]').forEach((b) => { b.disabled = count && step.phase === 'work'; });
      box.querySelector('#tm-live').textContent = s.paused ? $t('Angehalten') : step.name || PHASE[step.phase];
      shown.i = s.i; shown.paused = s.paused;
    }
    // Fuellstand: laeuft leer; die Stoppuhr fuellt sich jede Minute einmal
    const p = step.ms === Infinity ? (s.gone % 60000) / 60000 : s.left / step.ms;
    box.querySelector('.tm-level').style.transform = `scaleY(${p.toFixed(4)})`;
    const big = bigTime(s);
    if (put('big', '.tm-digits', big)) box.querySelector('.tm-digits').dataset.len = big.length;
    box.classList.toggle('last', !s.paused && step.ms !== Infinity && s.left <= 3000);
    put('phase', '.tm-phase', esc(s.paused ? $t('Angehalten') : count && step.phase === 'work' ? '' : step.name || PHASE[step.phase]));
    const upName = next && (next.name || PHASE[next.phase]);
    put('next', '.tm-next', step.ms === Infinity || count && step.phase === 'work' ? '' : next
      ? $t`Als Nächstes: ${esc(upName)}${next.ms === Infinity || count ? '' : `\u2003<span class="num">${fmtStopwatch(next.ms)}</span>`}`
      : $t('Letzter Abschnitt'));
    if (count) {
      box.querySelector('.tm-lap').disabled = s.paused || step.phase !== 'work';
      const n = s.laps.length;
      const lastLap = n ? s.laps[n - 1] - (s.laps[n - 2] || 0) : 0;
      put('laps', '.tm-lapline', n ? `<strong class="num">${n === 1 ? $t('1 Runde') : $t`${n} Runden`}</strong>\u2003<span class="num">${$t`zuletzt ${fmtStopwatch(lastLap)}##Zeit`}</span><button type="button" data-unlap aria-label="${$t('Letzte Runde zurücknehmen')}">${icon('undo')}</button>` : `<span>${$t('Noch keine Runde')}</span>`);
      if (shown.lapN != null && n > shown.lapN) flash(box.querySelector('.tm-lapline'), 'bump', 500);
      shown.lapN = n;
      put('rest', '.tm-rest', '');
    } else {
      const sets = s.cfg.kind === 'interval' && s.cfg.sets > 1;
      put('round', '.tm-round', `${$t`Runde ${`<b class="num">${step.round}</b>`} von ${s.cfg.rounds}`}${sets ? `\u2003${$t`Satz ${`<b class="num">${step.set}</b>`} von ${s.cfg.sets}`}` : ''}`);
      // Ein Strich je Runde: fertig, laufend, offen
      const n = s.cfg.rounds;
      const doneN = step.phase === 'prep' ? 0 : step.phase === 'work' ? step.round - 1 : step.round;
      put('dots', '.tm-dots', n > 30 ? `<i class="bar" style="--p:${(doneN / n).toFixed(3)}"></i>`
        : Array.from({ length: n }, (_, k) => `<i class="${k < doneN ? 'done' : k === doneN && step.phase === 'work' ? 'now' : ''}"></i>`).join(''));
      put('rest', '.tm-rest', $t`Noch ${`<span class="num">${fmtStopwatch(Math.ceil((s.end - s.at) / 1000) * 1000)}</span>`} insgesamt`);
    }
  }

  /** Ergebnis: Zeit und Runden */
  function drawDone(s) {
    shown = { done: true };
    const c = s.cfg, t = totals(c);
    const all = c.kind === 'watch' || c.kind === 'amrap' ? s.gone : t.all;
    const n = free(c) ? s.laps.length : c.rounds * (c.kind === 'interval' ? c.sets : 1);
    const stat = (v, l) => `<div class="card stat-mini"><div class="v">${v}</div><div class="l">${l}</div></div>`;
    root.innerHTML = `<div class="tm-done">
      ${sloth('lift', { cls: 'tm-sloth' })}
      <h1 class="title-xl">${$t('Geschafft!')}</h1>
      <p class="subtitle">${esc(s.name)}</p>
      <div class="stat-row">
        ${stat(fmtStopwatch(all), $t('gesamt'))}
        ${n || !free(c) ? stat(n, n === 1 ? $t('Runde##Anzahl') : $t('Runden##Anzahl')) : ''}
        ${free(c) ? (n ? stat(fmtStopwatch(s.laps[n - 1] / n), $t('je Runde')) : '') : stat(fmtStopwatch(t.work), $t('Arbeit##Summe'))}
      </div>
      ${n > 1 && free(c) ? `<div class="list tm-laps">${s.laps.map((x, i) => `<div class="row"><span class="grow">${$t`Runde ${i + 1}`}</span><span class="row-value num">${fmtStopwatch(x - (s.laps[i - 1] || 0))}</span></div>`).join('')}</div>` : ''}
      <div class="tm-done-foot"><button class="btn btn-secondary" type="button" data-again>${$t`${icon('repeat')}Noch einmal`}</button><button class="btn" type="button" data-finish>${$t('Fertig')}</button></div>
    </div>`;
    // Wie in der Zusammenfassung: Das Faultier drueckt die Hantel hoch, die Sterne spritzen weg
    const hero = root.querySelector('.tm-sloth');
    readySloth(hero);
    setTimeout(() => pressSloth(hero), 250);
  }

  const draw = () => {
    const s = timerState();
    if (!s) return;
    if (s.done) { if (!shown.done) drawDone(s); return; }
    // Auch neu aufbauen, wenn inzwischen ein anderer Timer laeuft: Rundenknopf und Rundenstriche schliessen sich aus
    const run = root.querySelector('.tm-run');
    if (!run || shown.name !== s.name || !!run.querySelector('[data-lap]') !== free(s.cfg)) drawRun(s);
    update(s);
  };
  draw();

  const offs = [
    onTimer(draw),
    db.subscribe(drawSound),
    on(root, 'click', '[data-toggle]', () => { const s = timerState(); if (s) (s.paused ? resumeTimer : pauseTimer)(); }),
    on(root, 'click', '[data-skip]', (e, b) => skipStep(Number(b.dataset.skip))),
    on(root, 'click', '[data-lap]', addLap),
    on(root, 'click', '[data-unlap]', undoLap),
    on(root, 'click', '[data-restart], [data-again]', () => { root.innerHTML = ''; restartTimer(); }),
    on(root, 'click', '[data-stop]', () => { if (!stopTimer()) leave(); }),
    on(root, 'click', '[data-finish]', () => { clearTimer(); leave(); }),
    on(root, 'click', '[data-sound]', () => {
      let v = NEXT_SOUND[soundMode()];
      if (v === 'voice' && !hasVoice()) v = 'off'; // ohne Stimme auf dem Geraet diese Stufe ueberspringen
      db.saveSettings({ timerSound: v });
      wakeSound();
      toast(SOUND[v][1]);
    }),
  ];
  return () => {
    offs.forEach((f) => f());
    const s = timerState();
    if (s && s.done) clearTimer(); // Ergebnis gesehen
  };
}
