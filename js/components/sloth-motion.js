// Faultiere bewegen sich beim Scrollen mit: das haengende pendelt an den Haenden, das sitzende lehnt
// sich mit und laesst die Unterschenkel baumeln, das stemmende balanciert seine Hantel. Das in der
// Haltung pullup (gerade nirgends im Einsatz) macht Klimmzuege, und zwar dann, wenn man es sieht: beim Hochscrollen, sobald
// es im Bild ist (auch wenn man oben ueber den Rand zieht), und wenn die Seite mit ihm im Bild zur Ruhe
// kommt; hoechstens einen je Wischer. Beim Runterscrollen rutscht es meist gleich aus dem Bild, darum
// turnt es dort erst, wenn die Seite steht. Ausserdem beim Antippen. Eine Wiederholung laeuft immer
// ganz durch: hochziehen, kurz halten, ablassen.
// Feder-Physik fuers Schwingen: Das Ziel folgt dem Tempo, mit dem das Tier ueber den Bildschirm
// wandert; die Feder laeuft nach und kommt zur Ruhe. Gemessen wird am Elternelement (das dreht sich
// nicht mit). Ein neu gezeichnetes Tier startet in Ruhe, daher schlaegt es nicht aus und turnt nicht
// los, wenn der Router beim Seitenwechsel die Scrollposition setzt.
// Gedreht wird ueber die CSS-Eigenschaft `rotate` (Drehpunkt je Haltung per transform-origin in
// app.css), so addiert sie sich zu den Antipp-Animationen, die `transform` nutzen. Die Beine des
// sitzenden haengen an einer zweiten, weicheren Feder; sie drehen sich ueber --sl-legs um die Knie.
// Die rAF-Schleife laeuft nur, solange gescrollt wird, etwas nachschwingt oder ein Klimmzug laeuft;
// „Bewegung reduzieren“ schaltet alles ab. Beim Wischen zwischen den Hauptmenues (router.js, swaySloths) schwingen das
// haengende und das sitzende zur Seite mit und wackeln nach, wenn das Menue steht. Das schlafende Faultier bleibt liegen;
// es schnarcht dauerhaft, allein ueber app.css.
// Das stemmende drueckt die Hantel vom Bauch nach oben (pressSloth): in der Zusammenfassung und am Ende eines
// Timers beim Erscheinen, ueberall beim Antippen. Oben angekommen spritzen die Sterne weg und funkeln weiter.
// An Silvester (Partyhut, .sl-fw in sloth.js) zuendet ein Faultier beim Schwingen und beim Antippen
// ein kleines Feuerwerk ueber dem Kopf, hoechstens alle 2,4 s (Klasse .fw-go, Animation in app.css).

import { pullupPose, liftPose } from './sloth.js';

// gain: Grad je 1000 px/s, max: Zielwinkel, dem sich schnelles Scrollen weich naehert (beim
// Nachschwingen etwas mehr), k: Federhaerte, c: Daempfung. side/sideMax: dasselbe fuer Bewegung zur Seite. Der Koerper
// bleibt hinter der Seite zurueck: Wer haengt, schleift unten nach, wer sitzt, oben.
// Ergibt beim Pendel etwa 4 Grad bei langsamem Ziehen und bis 12 Grad bei kraeftigem Wischen.
// legs: Die Unterschenkel streben zum Winkel follow × Koerperwinkel (gegenlaeufig, sie bleiben
// also eher haengen) und schwingen mit eigener Feder nach.
// rep: Klimmzug, Dauer einer Wiederholung in ms
const MOTION = {
  hang: { gain: -8, max: 8, side: 15, sideMax: 17, k: 38, c: 2.2 }, // Pendel: gemaechlich, schwingt ein paar Mal nach
  sit: { gain: 14, max: 15, side: -13, sideMax: 15, k: 70, c: 6, legs: { follow: -1.4, k: 46, c: 3.2 } }, // lehnt sich deutlich mit, Beine baumeln nach
  lift: { gain: 4, max: 5, side: -6, sideMax: 7, k: 70, c: 6 },    // wankt mit der Hantel
  pullup: { rep: 1500 },
};
const SELECTOR = Object.keys(MOTION).map((p) => `.sloth-${p}`).join(', ');
const paramsOf = (el) => MOTION[Object.keys(MOTION).find((p) => el.classList.contains(`sloth-${p}`))];

// Klimmzug ueber die Zeit (t von 0 bis 1): hochziehen, oben halten, langsamer ablassen
const inOut = (x) => (x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x));
function repAt(t) {
  if (t < 0.4) return inOut(t / 0.4);
  if (t < 0.55) return 1;
  return 1 - inOut((t - 0.55) / 0.45);
}
// Zum Turnen muss das Tier gut zu sehen sein: hoechstens zu einem Drittel oben aus dem Bild und
// nicht unten hinter der Tableiste
function inView(r) {
  return r.top > -r.height / 3 && r.bottom < window.innerHeight - 90;
}

// Element -> { y, x: letzte Lage, v, h: Tempo in px/s (hoch/runter, zur Seite), a: Winkel, w: dessen Tempo, l/lw: Beine;
//              Klimmzug: act (scrollt gerade), last (letzte Bewegung), moved (px in diesem Wischer),
//              did (in diesem Wischer schon geturnt), rep (Start der laufenden Wiederholung) }
const state = new WeakMap();
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let raf = 0, lastT = 0, lastScroll = 0;

// Silvester-Feuerwerk: Klasse kurz setzen, CSS laesst die drei Funken aufgehen
const fwAt = new WeakMap();
function firework(el) {
  if (reduced.matches || !el.querySelector('.sl-fw')) return;
  const now = performance.now();
  if (now - (fwAt.get(el) || -1e9) < 2400) return;
  fwAt.set(el, now);
  el.classList.add('fw-go');
  setTimeout(() => el.classList.remove('fw-go'), 1900);
}

// ---------- Hantel hochdruecken ----------
const PRESS_MS = 1250, TOP = 0.72; // Dauer; ab TOP ist die Hantel oben
const clamp1 = (x) => Math.max(0, Math.min(1, x));
const seg = (t, a, b) => clamp1((t - a) / (b - a));
const io = (x) => x * x * (3 - 2 * x);
const back = (x) => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; // federt leicht ueber das Ziel
const pressing = new WeakMap(); // Faultier -> laufende Bewegung

/** Hantel unten: Ausgangslage, bis pressSloth laeuft */
export function readySloth(el) { if (el && !reduced.matches) liftPose(el, 0); }
/** Das stemmende Faultier drueckt die Hantel einmal hoch; ist sie schon oben, laesst es sie vorher ab */
export function pressSloth(el) {
  if (!el || reduced.matches || !el.querySelector('.sl-bar') || pressing.has(el)) return;
  const up0 = el.classList.contains('sl-strain') ? 0 : 1; // sl-strain: Hantel ist unten
  const down = up0 ? 420 : 0;
  const t0 = performance.now();
  let burst = false;
  const frame = (now) => {
    if (!el.isConnected) { pressing.delete(el); return; }
    const past = Math.max(0, now - t0); // der Zeitstempel des ersten Bildes liegt oft knapp vor t0
    if (past < down) liftPose(el, 1 - io(past / down), 0.5 * io(past / down));
    else {
      const t = clamp1((past - down) / PRESS_MS);
      const dip = (down ? Math.max(0.5 * (1 - seg(t, 0, 0.1)), io(seg(t, 0.04, 0.24))) : io(seg(t, 0.04, 0.24))) * (1 - io(seg(t, 0.24, 0.4)));
      const tip = io(seg(t, 0.28, 0.46)) * (1 - io(seg(t, 0.74, 0.96)));
      const e = seg(t, 0.34, TOP);
      liftPose(el, e < 1 ? io(e) + (back(e) - io(e)) * e : 1, dip, tip);
      if (e >= 1 && !burst) { burst = true; sparkle(el); }
      if (t >= 1) { liftPose(el, 1); pressing.delete(el); return; }
    }
    requestAnimationFrame(frame);
  };
  pressing.set(el, true);
  requestAnimationFrame(frame);
}
/** Sterne einmal wegspritzen lassen; danach funkeln sie weiter */
function sparkle(el) {
  el.classList.remove('sl-burst');
  el.getBoundingClientRect(); // Animation neu beginnen
  el.classList.add('sl-burst');
  setTimeout(() => el.classList.remove('sl-burst'), 1300);
}

const blank = (y, x = 0) => ({ y, x, v: 0, h: 0, a: 0, w: 0, l: 0, lw: 0, act: false, last: 0, moved: 0, did: false, rep: 0 });

function step(t) {
  const dt = lastT ? Math.min(0.05, Math.max(0.004, (t - lastT) / 1000)) : 1 / 60;
  lastT = t;
  const now = performance.now();
  let moving = now - lastScroll < 120; // solange Scroll-Ereignisse kommen
  // Erst alle Lagen lesen, dann bewegen (kein Hin und Her zwischen Layout und Stil)
  const els = [...document.querySelectorAll(SELECTOR)].filter((el) => el.parentElement);
  const boxes = els.map((el) => el.parentElement.getBoundingClientRect()), ys = boxes.map((b) => b.top);
  const rects = els.map((el) => (paramsOf(el).rep ? el.getBoundingClientRect() : null));
  els.forEach((el, i) => {
    const p = paramsOf(el);
    let s = state.get(el);
    if (!s) state.set(el, (s = blank(ys[i], boxes[i].left)));
    const dx = boxes[i].left - s.x;
    s.x = boxes[i].left;
    const dy = s.y - ys[i]; // nach unten scrollen: Inhalt wandert hoch, dy > 0
    s.y = ys[i];
    if (p.rep) {
      const move = Math.abs(dy) > 300 ? 0 : dy; // Spruenge (Router) zaehlen nicht
      const seen = inView(rects[i]);
      if (Math.abs(move) > 0.3) {
        s.act = true;
        s.last = now;
        s.moved += Math.abs(move);
        if (move < 0 && seen && !s.rep && !s.did) { s.rep = now; s.did = true; } // Hochscrollen
      } else if (s.act && now - s.last > 160) { // Der Wischer ist zu Ende, die Seite steht
        if (seen && !s.rep && !s.did && s.moved > 24) s.rep = now;
        s.act = false;
        s.moved = 0;
        s.did = false;
      }
      if (s.rep) {
        const k = (now - s.rep) / p.rep;
        if (k >= 1) s.rep = 0;
        pullupPose(el, k >= 1 ? 0 : repAt(k));
      }
      if (s.act || s.rep) moving = true;
      return;
    }
    s.v += ((Math.abs(dy) > 300 ? 0 : dy) / dt - s.v) * Math.min(1, dt * 14); // Spruenge zaehlen nicht
    s.h += ((Math.abs(dx) > 300 ? 0 : dx) / dt - s.h) * Math.min(1, dt * 14);
    if (Math.abs(s.v) > 350 || Math.abs(s.h) > 350) firework(el);
    const target = p.max * Math.tanh((s.v / 1000) * p.gain / p.max) + p.sideMax * Math.tanh((s.h / 1000) * p.side / p.sideMax);
    s.w += (p.k * (target - s.a) - p.c * s.w) * dt;
    s.a += s.w * dt;
    if (Math.abs(s.v) > 8 || Math.abs(s.h) > 8 || Math.abs(target - s.a) > 0.08 || Math.abs(s.w) > 0.8) moving = true;
    el.style.rotate = `${s.a.toFixed(2)}deg`;
    if (p.legs) {
      s.lw += (p.legs.k * (p.legs.follow * s.a - s.l) - p.legs.c * s.lw) * dt;
      s.l += s.lw * dt;
      if (Math.abs(s.l) > 0.1 || Math.abs(s.lw) > 1) moving = true;
      el.style.setProperty('--sl-legs', `${s.l.toFixed(2)}deg`);
    }
  });
  if (moving) { raf = requestAnimationFrame(step); return; }
  // Zur Ruhe gekommen: aufraeumen, bis wieder gescrollt wird
  raf = 0;
  lastT = 0;
  els.forEach((el) => {
    state.delete(el);
    if (paramsOf(el).rep) return;
    el.style.rotate = '';
    el.style.removeProperty('--sl-legs');
  });
}

const run = () => { if (!raf) raf = requestAnimationFrame(step); };

function onScroll() {
  lastScroll = performance.now();
  if (!reduced.matches) run();
}

/** Die Seite bewegt sich zur Seite, noch mindestens ms lang (router.js): Die Faultiere schwingen mit */
export function swaySloths(ms = 0) {
  lastScroll = performance.now() + ms;
  if (!reduced.matches) run();
}

// Antippen: eine Wiederholung (die Sprechblase kommt von sloth-talk.js)
function onTap(e) {
  const any = e.target.closest && e.target.closest('.sloth');
  if (any) firework(any);
  if (any && any.classList.contains('sloth-lift')) pressSloth(any);
  const el = e.target.closest && e.target.closest('.sloth-pullup');
  if (!el || !el.parentElement || reduced.matches) return;
  let s = state.get(el);
  if (!s) state.set(el, (s = blank(el.parentElement.getBoundingClientRect().top)));
  if (!s.rep) s.rep = performance.now();
  run();
}

export function initSlothMotion() {
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('click', onTap);
}
