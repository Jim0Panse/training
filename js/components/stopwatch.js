// Pausen-Stoppuhr (kein Countdown): zaehlt hoch. Im eingestellten Abstand (30/60/90/120 s) baut
// sich ein Rahmen einmal um den Knopf auf; ist er voll, pulsiert der Knopf und das Startsignal
// erklingt. Ohne Ton laeuft der Rahmen im Minutentakt. Startzeit liegt in der Session.
// Klang, Lautstaerke und ob sich das Signal wiederholt, stehen in den Einstellungen.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { fmtStopwatch } from '../lib/format.js';
import { flash, el } from '../lib/dom.js';
import { trial } from '../lib/trial.js';
import { icon } from '../lib/icons.js';

let ctx = null;

/** Muss durch einen Tipp ausgeloest werden (iOS). */
export function unlockAudio() {
  try {
    // Ziel: Musik laeuft weiter und wird nur kurz leiser
    if (navigator.audioSession && navigator.audioSession.type !== 'transient') navigator.audioSession.type = 'transient';
  } catch (e) { /* nicht unterstuetzt */ }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    const buf = ctx.createBuffer(1, 1, 22050);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
  } catch (e) { /* ohne Ton weiter */ }
  return ctx;
}

// Startsignal „weiter geht's“: zwei kurze Toene (G5), dann ein laengerer tieferer Klang (C5 mit
// leiser Terz E5), der sich nach unten aufloest. Jeder Ton glockig: Grundton plus leise Obertoene,
// die schneller abklingen. [Einsatz s, Frequenz Hz, Dauer s, Lautstaerke]
// „Sanft“ sind zwei leise Toene nacheinander, „Kurz“ ist ein einziger heller Schlag.
const SIGNALS = {
  bell: [
    [0, 783.99, 0.2, 0.75], [0.22, 783.99, 0.2, 0.75],
    [0.46, 523.25, 0.9, 1], [0.46, 659.25, 0.75, 0.32],
  ],
  soft: [[0, 440, 0.9, 0.6], [0.32, 554.37, 1.2, 0.6]],
  short: [[0, 1046.5, 0.35, 0.9]],
};
export const REST_TONES = [['bell', $t('Glocke')], ['soft', $t('Sanft')], ['short', $t('Kurz##Ton')]];
const OLD_VOLUME = { low: 20, mid: 50, high: 100 }; // so hiess es in der Testversion vor dem Regler
/** Lautstaerke des Pausensignals von 0 bis 100 */
export const restVolume = () => { const v = db.state.settings.restVolume; return OLD_VOLUME[v] ?? (Number(v) || 0); };
const PARTIALS = [[1, 1], [2, 0.26], [3, 0.09], [4.2, 0.04]]; // [Vielfaches, Anteil]

/** Spielt das Startsignal (hoechstens gut 1 s). Das Ohr hoert Lautstaerke nicht gleichmaessig, darum die leicht gebogene Kurve */
export function beep(volume = restVolume()) {
  if (volume) playNotes(SIGNALS[db.state.settings.restTone] || SIGNALS.bell, { gain: 0.55 * (volume / 100) ** 1.1 });
}

/** Glockige Toene [[Einsatz s, Frequenz Hz, Dauer s, Lautstaerke]] in `at` Sekunden -> Ausgang (disconnect() stoppt sie) oder null */
export function playNotes(notes, { at = 0.03, gain = 0.26 } = {}) {
  if (!ctx) return null;
  try {
    if (ctx.state !== 'running') ctx.resume(); // auch „interrupted“ (iOS)
    const t0 = ctx.currentTime + at;
    const out = ctx.createGain();
    out.gain.value = gain;
    out.connect(ctx.destination);
    notes.forEach(([start, f, dur, vol]) => {
      const s = t0 + start;
      PARTIALS.forEach(([mult, amp], i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f * mult;
        const end = s + dur * (i ? 0.55 : 1);
        g.gain.setValueAtTime(0.0001, s);
        g.gain.exponentialRampToValueAtTime(vol * amp, s + 0.012);
        g.gain.setValueAtTime(vol * amp, s + Math.min(0.06, dur * 0.3));
        g.gain.exponentialRampToValueAtTime(0.0001, end);
        o.connect(g);
        g.connect(out);
        o.start(s);
        o.stop(end + 0.02);
      });
    });
    return out;
  } catch (e) { return null; /* ohne Ton weiter */ }
}

/** In Erprobung (lib/trial.js „flash“): Der Rand des Bildschirms leuchtet zweimal in der Hauptfarbe auf */
function glow() {
  if (document.hidden) return; // sonst sammelt es sich und blitzt beim Zurueckkommen auf
  document.querySelectorAll('.rest-glow').forEach((x) => x.remove());
  const g = el('<div class="rest-glow" aria-hidden="true"></div>');
  g.addEventListener('animationend', () => g.remove());
  document.body.append(g);
}

/**
 * Schwebende Leiste unten. host: Element, session: laufende Session, save(): speichern.
 * -> { restart(sec), running(), stop() -> Beginn der Pause, resume(Beginn), destroy() }
 * sec: eigene Pausenzeit der Uebung (exercise.restSec, 0 = ohne Ton), sonst gilt die aus den Einstellungen. Sie steht mit in
 * session.stopwatch, damit sie ein Neuladen uebersteht.
 */
export function stopwatchBar(host, { session, save }) {
  let timer = null, lastN = 0, lastCycle = 0;
  let per = 0, lastFrac = -1; // Umfang des Rahmens, zuletzt gezeigter Anteil
  const interval = () => Number(session.stopwatch?.sec ?? db.state.settings.stopwatchIntervalSec) || 0;
  /** Takt von Rahmen, Pulsieren und Ton in ms (ohne Ton: eine Minute) */
  const cycle = () => (interval() || 60) * 1000;
  const elapsed = () => (session.stopwatch && session.stopwatch.startedAt ? Math.max(0, Date.now() - new Date(session.stopwatch.startedAt)) : null);

  // Der Knopf bleibt beim Umschalten derselbe, nur Inhalt und Zustand wechseln: So federt er nach
  // dem Druecken weich zurueck, statt mitten in der Bewegung ausgetauscht zu werden.
  function render() {
    const e = elapsed();
    let b = host.querySelector('.sw-bar');
    if (!b) {
      host.innerHTML = '<button class="sw-bar" type="button" data-sw></button>';
      b = host.firstElementChild;
    }
    b.classList.toggle('on', e != null);
    if (e == null) {
      b.removeAttribute('aria-label');
      b.innerHTML = `${icon('timer')}<span class="sw-text grow"><span class="sw-title">${$t('Pause starten')}</span></span>`; // Takt und Ton stehen in den Einstellungen
    } else {
      b.setAttribute('aria-label', $t('Pausen-Stoppuhr stoppen'));
      b.innerHTML = `<svg class="sw-frame" aria-hidden="true"><path class="sw-track"/><path class="sw-prog"/></svg>
          ${icon('timer')}<span class="sw-label">${$t('Pause##Satzpause')}</span><span class="sw-time">${fmtStopwatch(e)}</span><span class="sw-stop">${$t('Stopp')}</span>`;
    }
    per = 0;
    if (e != null) layoutFrame();
  }

  // Rahmen, der sich je Takt einmal um den Knopf aufbaut (Start oben in der Mitte, im Uhrzeigersinn)
  function layoutFrame() {
    const b = host.querySelector('.sw-bar.on');
    const svg = b && b.querySelector('.sw-frame');
    if (!svg) return;
    const w = b.offsetWidth, h = b.offsetHeight;
    if (!w || !h) return;
    const i = 1.5; // halbe Strichstaerke: Rahmen liegt genau auf der Kante
    const R = parseFloat(getComputedStyle(b).borderTopLeftRadius) || 18;
    const r = Math.max(0, Math.min(R - i, (h - 2 * i) / 2));
    const x0 = i, y0 = i, x1 = w - i, y1 = h - i;
    const d = `M${w / 2} ${y0}H${x1 - r}A${r} ${r} 0 0 1 ${x1} ${y0 + r}V${y1 - r}A${r} ${r} 0 0 1 ${x1 - r} ${y1}`
      + `H${x0 + r}A${r} ${r} 0 0 1 ${x0} ${y1 - r}V${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}Z`;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.querySelectorAll('path').forEach((p) => p.setAttribute('d', d));
    per = 2 * (w - 2 * i - 2 * r) + 2 * (h - 2 * i - 2 * r) + 2 * Math.PI * r;
    svg.querySelector('.sw-prog').style.strokeDasharray = `${per} ${per}`;
    lastFrac = -1;
    progress();
  }
  function progress() {
    const e = elapsed();
    const p = host.querySelector('.sw-prog');
    if (e == null || !p || !per) return;
    const c = cycle();
    const frac = (e % c) / c;
    if (frac < lastFrac || lastFrac < 0) {
      // Neuer Takt (oder erstes Zeichnen): ohne Uebergang zuruecksetzen
      p.style.transition = 'none';
      p.style.strokeDashoffset = String(per * (1 - frac));
      p.getBoundingClientRect();
      p.style.transition = '';
    } else {
      p.style.strokeDashoffset = String(per * (1 - frac));
    }
    lastFrac = frac;
  }
  const onResize = () => { if (elapsed() != null) layoutFrame(); };
  window.addEventListener('resize', onResize);

  function tick() {
    const e = elapsed();
    if (e == null) return;
    const t = host.querySelector('.sw-time');
    if (t) t.textContent = fmtStopwatch(e);
    // Takt geaendert (Einstellung): ab jetzt im neuen Abstand weiterzaehlen, nicht nachholen
    const c = cycle();
    if (c !== lastCycle) { lastCycle = c; lastN = Math.floor(e / c); lastFrac = -1; }
    progress();
    const n = Math.floor(e / c);
    if (n > lastN) {
      lastN = n;
      if (interval() > 0 && (n === 1 || db.state.settings.restRepeat !== false)) { beep(); if (trial('flash')) glow(); }
      flash(host.querySelector('.sw-bar'), 'pulse', 1200);
    }
  }
  function run() { clearInterval(timer); timer = setInterval(tick, 250); }
  function start(sec = null) {
    session.stopwatch = { startedAt: new Date().toISOString(), ...(sec != null ? { sec } : {}) };
    lastN = 0; lastCycle = cycle();
    save();
    render();
    run();
  }
  function stop() {
    session.stopwatch = { ...session.stopwatch, startedAt: null };
    clearInterval(timer); timer = null;
    save();
    render();
  }

  const e0 = elapsed();
  if (e0 != null) {
    lastCycle = cycle();
    lastN = Math.floor(e0 / lastCycle);
    run();
  }
  render();
  const onClick = (ev) => {
    if (!ev.target.closest('[data-sw]')) return;
    if (elapsed() != null) stop();
    else { unlockAudio(); start(); }
  };
  host.addEventListener('click', onClick);

  // Beim Beruehren waechst der Knopf etwas und bleibt so, solange der Finger darauf liegt; beim
  // Loslassen federt er zurueck. Mindestens kurz, damit auch ein schneller Tipp sichtbar antwortet.
  let pressAt = 0, releaseTimer = null;
  const onPress = (ev) => {
    const b = ev.target.closest('.sw-bar');
    if (!b || ev.button > 0) return;
    clearTimeout(releaseTimer);
    pressAt = performance.now();
    // Je Seite 5 px groesser, egal wie breit er ist: Der Abstand zu „Beenden“ bleibt sichtbar
    b.style.setProperty('--press', String(1 + 10 / (b.offsetWidth || 200)));
    b.classList.add('pressing');
  };
  const onRelease = () => {
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(() => {
      host.querySelectorAll('.sw-bar.pressing').forEach((b) => b.classList.remove('pressing'));
    }, Math.max(0, 160 - (performance.now() - pressAt)));
  };
  const RELEASE = ['pointerup', 'pointercancel', 'pointerleave'];
  host.addEventListener('pointerdown', onPress);
  RELEASE.forEach((t) => host.addEventListener(t, onRelease));

  return {
    restart(sec) { unlockAudio(); start(sec); },
    running: () => elapsed() != null,
    stop() { const at = session.stopwatch && session.stopwatch.startedAt; if (at) stop(); return at || null; },
    resume(at) {
      session.stopwatch = { ...session.stopwatch, startedAt: at };
      lastCycle = cycle(); lastN = Math.floor(elapsed() / lastCycle);
      save();
      render();
      run();
    },
    destroy() {
      clearInterval(timer);
      clearTimeout(releaseTimer);
      host.removeEventListener('click', onClick);
      host.removeEventListener('pointerdown', onPress);
      RELEASE.forEach((t) => host.removeEventListener(t, onRelease));
      window.removeEventListener('resize', onResize);
    },
  };
}
