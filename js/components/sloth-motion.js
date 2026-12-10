// Faultiere schwingen beim Scrollen mit: das haengende pendelt an den Haenden, das sitzende lehnt
// sich mit und laesst die Unterschenkel baumeln, das stemmende balanciert seine Hantel. Feder-Physik:
// Der Zielwinkel folgt dem Tempo, mit dem das Tier ueber den Bildschirm wandert; beim Anhalten
// schwingt es nach und kommt zur Ruhe.
// Gemessen wird am Elternelement (das dreht sich nicht mit). Ein neu gezeichnetes Tier startet in
// Ruhe, daher schlaegt es nicht aus, wenn der Router beim Seitenwechsel die Scrollposition setzt.
// Gedreht wird ueber die CSS-Eigenschaft `rotate` (Drehpunkt je Haltung per transform-origin in
// app.css), so addiert sie sich zu den Antipp-Animationen, die `transform` nutzen. Die Beine des
// sitzenden haengen an einer zweiten, weicheren Feder; sie drehen sich ueber --sl-legs um die Knie.
// Die rAF-Schleife laeuft nur, solange gescrollt wird oder etwas nachschwingt;
// „Bewegung reduzieren“ schaltet das Mitschwingen ab. Das schlafende Faultier bleibt liegen.

// gain: Grad je 1000 px/s, max: Zielwinkel, dem sich schnelles Scrollen weich naehert (beim
// Nachschwingen etwas mehr), k: Federhaerte, c: Daempfung.
// Ergibt beim Pendel etwa 4 Grad bei langsamem Ziehen und bis 12 Grad bei kraeftigem Wischen.
// legs: Die Unterschenkel streben zum Winkel follow × Koerperwinkel (gegenlaeufig, sie bleiben
// also eher haengen) und schwingen mit eigener Feder nach.
const MOTION = {
  hang: { gain: -8, max: 8, k: 38, c: 2.2 }, // Pendel: gemaechlich, schwingt ein paar Mal nach
  sit: { gain: 14, max: 15, k: 70, c: 6, legs: { follow: -1.4, k: 46, c: 3.2 } }, // lehnt sich deutlich mit, Beine baumeln nach
  lift: { gain: 4, max: 5, k: 70, c: 6 },    // wankt mit der Hantel
};
const SELECTOR = Object.keys(MOTION).map((p) => `.sloth-${p}`).join(', ');
const paramsOf = (el) => MOTION[Object.keys(MOTION).find((p) => el.classList.contains(`sloth-${p}`))];

// Element -> { y: letzte Lage, v: Tempo in px/s, a: Winkel, w: Winkeltempo, l/lw: Beine }
const state = new WeakMap();
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let raf = 0, lastT = 0, lastScroll = 0;

function step(t) {
  const dt = lastT ? Math.min(0.05, Math.max(0.004, (t - lastT) / 1000)) : 1 / 60;
  lastT = t;
  let moving = performance.now() - lastScroll < 120; // solange Scroll-Ereignisse kommen
  // Erst alle Lagen lesen, dann drehen (kein Hin und Her zwischen Layout und Stil)
  const els = [...document.querySelectorAll(SELECTOR)].filter((el) => el.parentElement);
  const ys = els.map((el) => el.parentElement.getBoundingClientRect().top);
  els.forEach((el, i) => {
    const p = paramsOf(el);
    let s = state.get(el);
    if (!s) state.set(el, (s = { y: ys[i], v: 0, a: 0, w: 0, l: 0, lw: 0 }));
    const dy = s.y - ys[i]; // nach unten scrollen: Inhalt wandert hoch, dy > 0
    s.y = ys[i];
    s.v += ((Math.abs(dy) > 300 ? 0 : dy) / dt - s.v) * Math.min(1, dt * 14); // Spruenge zaehlen nicht
    const target = p.max * Math.tanh((s.v / 1000) * p.gain / p.max);
    s.w += (p.k * (target - s.a) - p.c * s.w) * dt;
    s.a += s.w * dt;
    if (Math.abs(s.v) > 8 || Math.abs(s.a) > 0.08 || Math.abs(s.w) > 0.8) moving = true;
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
  els.forEach((el) => { el.style.rotate = ''; el.style.removeProperty('--sl-legs'); state.delete(el); });
}

function onScroll() {
  lastScroll = performance.now();
  if (!raf && !reduced.matches) raf = requestAnimationFrame(step);
}

export function initSlothMotion() {
  window.addEventListener('scroll', onScroll, { passive: true });
}
