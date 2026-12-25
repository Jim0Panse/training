// Intervalltimer: Ablauf und Uhr. Er laeuft unabhaengig von der gezeigten Seite weiter; die Ansichten
// (views/timer-run.js, components/timer-pill.js) lesen nur seinen Stand.
//
// - schedule() macht aus einem Timer (data/timers.js) die Liste der Abschnitte: Vorlauf, Arbeit, Pause, Satzpause.
// - Gerechnet wird immer aus Zeitstempeln: `origin` ist der Zeitpunkt, an dem der Timer bei 0 stand, angehalten
//   steht der Stand in `held`. Springen verschiebt nur diese Werte.
// - Toene werden LOOK ms im Voraus in die Audio-Uhr gelegt, damit sie auf den Punkt kommen.
// - Der Stand liegt in localStorage: Beendet iOS die App im Hintergrund, geht der Timer danach richtig weiter.
//   Bei gesperrtem Bildschirm laeuft die Zeit weiter, Toene gibt es dann nicht (iOS haelt die Web-App an).

import { $t } from './i18n.js';
import * as db from '../db.js';
import { play, say, hush, wakeSound } from './timer-sound.js';

const KEY = db.localKey('training-timer');
const TICK = 100, LOOK = 260;
const WATCH_MAX = 3 * 3600e3; // vergessene Stoppuhr: danach nicht wieder aufnehmen

// ---------- Ablauf ----------
/** Abschnitte [{ phase: 'prep' | 'work' | 'rest' | 'setrest', from, ms, round, set, name }], Zeiten in ms */
export function schedule(c) {
  const out = [];
  let at = 0;
  const add = (phase, sec, o = {}) => { if (sec > 0) { out.push({ phase, from: at, ms: sec * 1000, round: 1, set: 1, name: '', ...o }); at += sec * 1000; } };
  add('prep', c.prep);
  if (c.kind === 'watch') add('work', Infinity);
  else if (c.kind === 'amrap') add('work', c.work);
  else {
    const names = c.names || [];
    const sets = c.kind === 'emom' ? 1 : c.sets;
    for (let set = 1; set <= sets; set++) {
      for (let round = 1; round <= c.rounds; round++) {
        add('work', c.work, { round, set, name: names.length ? names[(round - 1) % names.length] : '' });
        if (round < c.rounds) add('rest', c.kind === 'emom' ? 0 : c.rest, { round, set });
      }
      if (set < sets) add('setrest', c.setRest, { round: c.rounds, set });
    }
  }
  return out;
}
/** Dauer ohne Vorlauf und reine Arbeitszeit in ms */
export function totals(c) {
  const list = schedule({ ...c, prep: 0 });
  return { all: list.reduce((n, s) => n + s.ms, 0), work: list.reduce((n, s) => n + (s.phase === 'work' ? s.ms : 0), 0) };
}

/** Toene und Ansagen zum Ablauf, nach Zeit sortiert: [{ at, tone, text }] */
export function cuesOf(c, steps) {
  const out = [];
  const cue = (at, tone, text = '') => out.push({ at, tone, text });
  steps.forEach((s, i) => {
    const end = s.from + s.ms, next = steps[i + 1];
    if (s.phase === 'work') {
      const last = c.rounds > 1 && s.round === c.rounds && (c.kind === 'emom' || s.set === c.sets);
      const word = last ? $t('Letzte Runde!') : c.kind === 'emom' ? $t`Runde ${s.round}.` : $t('Und los!');
      cue(s.from, 'go', s.name ? (last ? `${word} ${s.name}.` : `${s.name}.`) : word);
      if (c.kind === 'amrap' && s.ms >= 120000) cue(s.from + s.ms / 2, 'mark', $t('Halbzeit!'));
      if (s.ms >= 45000 && s.ms < Infinity) cue(end - 10000, 'mark', $t('Noch zehn Sekunden.'));
    } else if (s.phase === 'prep') {
      cue(s.from, '', next && next.name ? $t`Mach dich bereit. Zuerst: ${next.name}.` : $t('Mach dich bereit.'));
    } else {
      const word = s.phase === 'rest' ? $t('Pause.') : $t('Satzpause. Atme durch.');
      cue(s.from, 'rest', next && next.name ? $t`${word} Als Nächstes: ${next.name}.` : word);
    }
    // 3, 2, 1 vor jedem Wechsel; bei sehr kurzen Abschnitten nur, was hineinpasst
    if (s.ms < Infinity) for (let k = 3; k >= 1; k--) if (s.ms >= (k + 1) * 1000) cue(end - k * 1000, 'tick');
    if (!next && s.ms < Infinity) cue(end, 'end', $t('Geschafft! Stark gemacht.'));
  });
  return out.sort((a, b) => a.at - b.at);
}

// ---------- Laufender Timer ----------
let run = null;   // { cfg, name, steps, cues, end, origin, held, laps, done }
let heard = -1;   // bis zu diesem Stand (ms) sind Toene schon eingeplant
let clock = null;
let lock = null;
const listeners = new Set();
/** fn() laeuft bei jedem Takt (100 ms) und jeder Aenderung */
export function onTimer(fn) { listeners.add(fn); return () => listeners.delete(fn); }
const emit = () => listeners.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });

const elapsed = () => (run.held != null ? run.held : Date.now() - run.origin);

/** Stand des Timers oder null: { cfg, name, steps, i, step, next, left, gone, paused, done, laps, end } (Zeiten in ms) */
export function timerState() {
  if (!run) return null;
  const e = Math.max(0, Math.min(elapsed(), run.end));
  let i = run.steps.findIndex((s) => e < s.from + s.ms);
  if (i < 0) i = run.steps.length - 1;
  const step = run.steps[i];
  return {
    cfg: run.cfg, name: run.name, steps: run.steps, laps: run.laps, end: run.end, done: run.done, paused: run.held != null,
    i, step, next: run.steps[i + 1] || null, at: e, left: step.from + step.ms - e, gone: e - step.from,
  };
}
export const timerActive = () => !!run && !run.done;

function store() {
  try {
    if (!run || run.done) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify({ cfg: run.cfg, name: run.name, origin: run.origin, held: run.held, laps: run.laps }));
  } catch (e) { /* privat-Modus */ }
}
function build({ cfg, name, origin, held = null, laps = [] }) {
  const steps = schedule(cfg);
  const last = steps[steps.length - 1];
  return { cfg, name, steps, cues: cuesOf(cfg, steps), end: last.from + last.ms, origin, held, laps, done: false };
}

function tick() {
  if (!run || run.done || run.held != null) return;
  const e = elapsed();
  // Nur, was jetzt dran ist: Nach dem Entsperren kommen verpasste Toene nicht alle auf einmal
  for (const c of run.cues) {
    if (c.at <= heard || c.at > e + LOOK) continue;
    heard = c.at;
    if (c.at < e - 400) continue;
    const wait = Math.max(0, c.at - e);
    if (c.tone) play(c.tone, wait);
    if (c.text) say(c.text, wait + (c.tone ? 320 : 0));
  }
  if (e >= run.end) { run.done = true; stopClock(); store(); }
  emit();
}
async function keepAwake() {
  try {
    if (lock || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    const l = await navigator.wakeLock.request('screen');
    l.addEventListener('release', () => { if (lock === l) lock = null; });
    if (!clock) { l.release(); return; } // inzwischen angehalten
    lock = l;
  } catch (e) { lock = null; }
}
function startClock() { clearInterval(clock); clock = setInterval(tick, TICK); keepAwake(); }
function stopClock() {
  clearInterval(clock); clock = null;
  if (lock) { lock.release().catch(() => {}); lock = null; }
}

/** Startet einen Timer; muss aus einem Tipp kommen, damit iOS Ton erlaubt */
export function startTimer(cfg, name) {
  hush();
  wakeSound();
  run = build({ cfg: { ...cfg, names: [...(cfg.names || [])] }, name, origin: Date.now() });
  heard = -1;
  store();
  startClock();
  tick();
}
export function pauseTimer() {
  if (!timerActive() || run.held != null) return;
  run.held = elapsed();
  hush(); stopClock(); store(); emit();
}
export function resumeTimer() {
  if (!timerActive() || run.held == null) return;
  wakeSound();
  run.origin = Date.now() - run.held;
  heard = run.held - 1; // ein eben verstummter oder angesprungener Ton kommt noch
  run.held = null;
  store(); startClock(); tick();
}
function seek(ms) {
  if (run.held != null) run.held = ms; else run.origin = Date.now() - ms;
  heard = ms - 1;
  hush(); store();
  if (run.held != null) emit(); else tick();
}
/** Zum naechsten Abschnitt (1) oder an den Anfang dieses bzw. zum vorigen (-1) */
export function skipStep(dir) {
  if (!timerActive()) return;
  wakeSound();
  const s = timerState();
  if (dir > 0) {
    if (s.step.ms === Infinity) return;
    if (s.next) seek(s.next.from);
    else { if (run.held != null) { run.origin = Date.now() - run.held; run.held = null; startClock(); } seek(run.end); }
  } else seek(s.gone > 2000 || !s.i ? s.step.from : run.steps[s.i - 1].from);
}
/** AMRAP und Stoppuhr: Runde geschafft (Zeitpunkt ohne Vorlauf) */
export function addLap() {
  const s = timerState();
  if (!s || s.done || s.paused || s.step.phase !== 'work') return;
  wakeSound();
  run.laps.push(Math.round(s.gone));
  store(); emit();
}
export function undoLap() { if (run && run.laps.length) { run.laps.pop(); store(); emit(); } }
/** Von vorn, mit Vorlauf */
export function restartTimer() { if (run) startTimer(run.cfg, run.name); }
/** Beenden. AMRAP und Stoppuhr zeigen danach ihr Ergebnis (true), sonst ist der Timer weg (false) */
export function stopTimer() {
  if (!run) return false;
  const s = timerState();
  hush(); stopClock();
  if (!run.done && (run.cfg.kind === 'watch' || run.cfg.kind === 'amrap') && s.step.phase === 'work' && s.gone >= 1000) {
    run.held = elapsed();
    run.done = true;
    store(); emit();
    return true;
  }
  clearTimer();
  return false;
}
export function clearTimer() { hush(); stopClock(); run = null; store(); emit(); }

/** Beim App-Start: unterbrochenen Timer wieder aufnehmen. -> 'running', 'paused' oder '' */
export function restoreTimer() {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !clock) return;
    wakeSound(); keepAwake(); tick();
  });
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!d || !d.cfg) return '';
    run = build(d);
    const e = elapsed();
    if (!(e >= 0) || (run.held == null && (e >= run.end || (run.end === Infinity && e > WATCH_MAX)))) { run = null; store(); return ''; }
    heard = e;
    if (run.held != null) return 'paused';
    startClock();
    return 'running';
  } catch (e) { run = null; return ''; }
}
