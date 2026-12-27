// Segment-Umschalter (.seg) fuehlen sich an wie die Tab-Leiste: Unter dem gewaehlten Feld liegt ein
// Knopf, der beim Wechsel hinuebergleitet und nachfedert. Drueckt man auf das schon gewaehlte Feld,
// waechst er, solange man drueckt. Zieht man ihn dabei zur Seite, folgt er dem Finger und rastet
// beim Loslassen im naechsten Feld ein, das damit gewaehlt ist.
//
// Die Ansichten merken davon nichts: Sie zeichnen ihre Umschalter wie bisher (Knoepfe, das gewaehlte
// mit .on) und reagieren auf Klicks. Dieses Modul findet jeden .seg im Dokument (MutationObserver),
// setzt den Knopf ein und klickt nach dem Ziehen das Zielfeld an.
// - Zeichnet eine Ansicht den Umschalter nach einem Klick neu, gleitet der neue Knopf dort weiter,
//   wo der alte gerade war (handoff), auch wenn das Neuzeichnen erst nach dem Speichern kommt.
// - Ein Klick auf das schon gewaehlte Feld erreicht die Ansicht nicht: Manche zeichneten sonst neu
//   und schnitten das Druecken ab. Knoepfe mit data-again bekommen ihn trotzdem (Signalton: nochmal hoeren).
// - Auf dem gewaehlten Feld gehoert die Beruehrung dem Knopf: Weder das Zurueckwischen vom Rand
//   (router.js) noch das Herunterziehen eines Blatts (sheet.js) beginnt dort. Senkrecht bleibt
//   Scrollen moeglich (touch-action: pan-y in app.css).
// Gleiten per Web Animations (laesst sich mitten im Lauf uebernehmen), Wachsen per CSS-Klassen.

const SPRING = 'cubic-bezier(.3, 1.3, .5, 1)'; // wie die Linse der Tab-Leiste: gleitet, prallt ab
const SLIDE_MS = 460;
const MIN_PRESS = 160; // so lange bleibt der Knopf mindestens gross, auch bei einem schnellen Tipp
const DRAG = 6;        // ab so vielen px zur Seite folgt der Knopf dem Finger
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

let handoff = null; // { key, from: { x, w }, t0, pressed } – Knopf eines gerade neu gezeichneten Umschalters
let drag = null;    // { seg, b, pid, x0, y0, kx, w, x, on, at } – Druecken bzw. Ziehen
let dropped = null; // { seg, from } – waehrend des Klicks nach dem Ziehen: dort wurde losgelassen

const buttonsOf = (seg) => [...seg.children].filter((c) => c.tagName === 'BUTTON');
const enabledOf = (seg) => buttonsOf(seg).filter((b) => !b.disabled);
const knobOf = (seg) => seg.querySelector(':scope > .seg-knob');
const selectedOf = (seg) => seg.querySelector(':scope > button.on');
const keyOf = (seg) => `${seg.getAttribute('aria-label') || ''}|${buttonsOf(seg).map((b) => b.textContent.trim()).join('|')}`;
const onSelected = (t) => (t && t.closest ? t.closest('.seg.has-knob > button.on') : null);
const stretch = (v) => 10 * Math.tanh(v / 30); // ueber die Enden hinaus nur gebremst, wie ein Gummiband

/** Lage des Knopfs, wie man sie gerade sieht (auch mitten im Gleiten) */
function visual(k) {
  const cs = getComputedStyle(k);
  return { x: parseFloat(cs.translate) || 0, w: parseFloat(cs.width) || 0 };
}

/** Knopf nach x mit Breite w bringen: gleitend (from: Startlage, delay < 0: schon so lange unterwegs) oder sofort */
function slide(seg, x, w, { animate = true, from = null, delay = 0 } = {}) {
  const k = knobOf(seg);
  const start = animate ? from || visual(k) : null;
  k.getAnimations().forEach((a) => a.cancel());
  k.style.translate = `${x}px 0`;
  k.style.width = `${w}px`;
  seg._x = x;
  seg._w = w;
  if (!start || reduced.matches || (Math.abs(start.x - x) < 0.5 && Math.abs(start.w - w) < 0.5)) return;
  k.animate([{ translate: `${start.x}px 0`, width: `${start.w}px` }, { translate: `${x}px 0`, width: `${w}px` }],
    { duration: SLIDE_MS, easing: SPRING, delay });
}

/** Knopf unter das gewaehlte Feld; animate: gleitet, wenn ein anderes Feld gewaehlt wurde */
function sync(seg, animate) {
  if (!seg.isConnected || (drag && drag.seg === seg && drag.on)) return;
  const b = selectedOf(seg);
  const k = knobOf(seg);
  k.hidden = !b;
  if (!b || !b.offsetWidth) { seg._on = null; return; }
  const x = b.offsetLeft, w = b.offsetWidth;
  if (seg._on === b && seg._x === x && seg._w === w) return;
  const moved = animate && seg._on && seg._on !== b;
  seg._on = b;
  slide(seg, x, w, { animate: !!moved });
}

// Ein anderes Feld wurde gewaehlt (Klasse .on gewechselt) oder ein Feld gesperrt
const flips = new MutationObserver((list) => {
  new Set(list.map((m) => m.target.closest && m.target.closest('.seg.has-knob'))).forEach((s) => s && sync(s, true));
});
// Groesse geaendert (Drehen, erst unsichtbar gezeichnet): ohne Gleiten nachziehen
const sizes = new ResizeObserver((entries) => entries.forEach(({ target }) => {
  if (target.isConnected) sync(target, false); else sizes.unobserve(target);
}));

function enhance(seg) {
  seg.classList.add('has-knob');
  const k = document.createElement('span');
  k.className = 'seg-knob';
  k.setAttribute('aria-hidden', 'true');
  seg.prepend(k);
  const h = handoff;
  const b = selectedOf(seg);
  if (h && b && h.key === keyOf(seg) && performance.now() - h.t0 < SLIDE_MS) {
    // Die Ansicht hat den Umschalter gerade neu gezeichnet: weitergleiten, als waere nichts gewesen
    handoff = null;
    seg._on = b;
    if (h.pressed) {
      seg.classList.add('instant', 'pressing'); // gross uebernehmen und von dort zurueckfedern
      void k.offsetWidth;
      seg.classList.remove('instant');
    }
    slide(seg, b.offsetLeft, b.offsetWidth, { from: h.from, delay: h.t0 - performance.now() });
    if (h.pressed) seg.classList.remove('pressing');
  } else {
    sync(seg, false);
  }
  flips.observe(seg, { attributes: true, attributeFilter: ['class', 'disabled'], subtree: true });
  sizes.observe(seg);
}

function nearest(bs, cx) {
  let best = null, dist = Infinity;
  for (const b of bs) {
    const d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - cx);
    if (d < dist) { dist = d; best = b; }
  }
  return best;
}

// ---------- Klicks ----------
function onClick(e) {
  const b = e.target && e.target.closest ? e.target.closest('.seg.has-knob > button') : null;
  if (!b || b.disabled) return;
  if (b.classList.contains('on') && b.dataset.again != null) return; // darf nochmal
  if (b.classList.contains('on')) { e.stopPropagation(); e.preventDefault(); return; } // schon gewaehlt
  // Falls die Ansicht gleich neu zeichnet: Hier startet das Gleiten
  const seg = b.parentElement;
  const from = dropped && dropped.seg === seg ? dropped.from : visual(knobOf(seg));
  handoff = { key: keyOf(seg), from, t0: performance.now(), pressed: seg.classList.contains('pressing') };
}

// ---------- Druecken und Ziehen ----------
function onDown(e) {
  if (drag || e.button > 0 || !e.isPrimary) return;
  const b = onSelected(e.target);
  if (!b || b.disabled) return;
  const seg = b.parentElement;
  clearTimeout(seg._release);
  const v = visual(knobOf(seg));
  drag = { seg, b, pid: e.pointerId, x0: e.clientX, y0: e.clientY, kx: v.x, w: seg._w || v.w, x: v.x, on: false, at: performance.now() };
  seg.classList.add('pressing');
}

function onMove(e) {
  const d = drag;
  if (!d || e.pointerId !== d.pid) return;
  const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
  if (!d.on) {
    if (Math.abs(dy) > DRAG && Math.abs(dy) > Math.abs(dx)) { finish(true); return; } // eher Scrollen
    if (Math.abs(dx) < DRAG) return;
    d.on = true;
    d.seg.classList.add('dragging');
    knobOf(d.seg).getAnimations().forEach((a) => a.cancel());
    try { d.seg.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
  }
  const bs = enabledOf(d.seg);
  if (!bs.length) return;
  const last = bs[bs.length - 1];
  const min = bs[0].offsetLeft, max = last.offsetLeft + last.offsetWidth - d.w;
  let x = d.kx + dx;
  if (x < min) x = min - stretch(min - x);
  else if (x > max) x = max + stretch(x - max);
  d.x = x;
  knobOf(d.seg).style.translate = `${x}px 0`;
  const over = nearest(bs, x + d.w / 2);
  bs.forEach((b) => b.classList.toggle('seg-over', b === over));
}

function finish(cancel) {
  const d = drag;
  drag = null;
  const { seg } = d;
  const release = () => seg.classList.remove('pressing');
  if (!d.on) {
    // Nur gedrueckt: mindestens kurz gross zeigen (der Klick auf das gewaehlte Feld verpufft)
    seg._release = setTimeout(release, Math.max(0, MIN_PRESS - (performance.now() - d.at)));
    return;
  }
  seg.classList.remove('dragging');
  buttonsOf(seg).forEach((b) => b.classList.remove('seg-over'));
  const from = { x: d.x, w: d.w };
  const target = cancel ? null : nearest(enabledOf(seg), d.x + d.w / 2);
  if (target && !target.classList.contains('on')) {
    seg._on = target;
    slide(seg, target.offsetLeft, target.offsetWidth, { from });
    // Die Ansicht schaltet um. Zeichnet sie dabei neu, gleitet der neue Knopf von der losgelassenen
    // Stelle weiter (onClick gibt sie weiter) und federt dabei aus der gedrueckten Groesse zurueck.
    dropped = { seg, from };
    target.click();
    dropped = null;
  } else {
    const b = selectedOf(seg);
    if (b) slide(seg, b.offsetLeft, b.offsetWidth, { from }); // zurueck ins gewaehlte Feld
  }
  release();
  // Der echte Klick nach dem Loslassen (falls einer kommt) soll nichts mehr ausloesen
  const stop = (ev) => { if (ev.isTrusted && seg.contains(ev.target)) { ev.stopPropagation(); ev.preventDefault(); } };
  document.addEventListener('click', stop, true);
  setTimeout(() => document.removeEventListener('click', stop, true), 400);
}

function onUp(e) { if (drag && e.pointerId === drag.pid) finish(false); }
function onCancel(e) { if (drag && e.pointerId === drag.pid) finish(true); }

export function initSeg() {
  const scan = () => document.querySelectorAll('.seg:not(.has-knob)').forEach(enhance);
  new MutationObserver((list) => {
    for (const m of list) {
      for (const n of m.addedNodes) {
        if (n.nodeType === 1 && (n.matches('.seg') || n.querySelector('.seg'))) { scan(); return; }
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
  scan();
  document.addEventListener('click', onClick, true);
  document.addEventListener('pointerdown', onDown);
  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', onUp);
  document.addEventListener('pointercancel', onCancel);
  // Beruehrung auf dem gewaehlten Feld nicht an Zurueckwischen und Blatt weitergeben; beim Ziehen nicht scrollen
  const claim = (e) => { if (onSelected(e.target)) e.stopPropagation(); };
  document.addEventListener('touchstart', claim, { capture: true, passive: true });
  document.addEventListener('mousedown', claim, true);
  document.addEventListener('touchmove', (e) => { if (drag && drag.on) e.preventDefault(); }, { passive: false });
  window.addEventListener('resize', () => document.querySelectorAll('.seg.has-knob').forEach((s) => sync(s, false)));
}
