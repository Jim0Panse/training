// Tastenfeedback fuer die ganze App: Jeder Knopf, Link und jede antippbare Karte gibt beim Druecken
// nach (wird etwas kleiner, grosse Karten weniger als kleine Knoepfe) und federt beim Loslassen
// zurueck. Vom Finger aus breitet sich ein weicher Farbkreis (Tinte, --ink) aus, bis er die ganze
// Flaeche fuellt. Die Ansichten merken davon nichts: Ein Zuhoerer am Dokument findet das gedrueckte
// Element.
// Aussen vor bleiben Elemente, zwischen denen man umschaltet oder die eigene Rueckmeldung haben:
// Segment-Umschalter (seg.js), Tableiste (tabbar.js), Pausen-Stoppuhr (stopwatch.js), Faultier,
// Ziehgriffe, Schalter.
// Bewegt sich der Finger (Scrollen, Wischen), wird das Druecken ohne Federn abgebrochen.

const SEL = 'button, a[href], label.btn, label.chip, [role="button"], .card-tap';
const SKIP = '.seg, .tab, .sw-bar, .sloth, .grip, .ex-grip, .sheet-grab, .switch, [data-no-press], [disabled]';
const MIN_MS = 110;   // so lange bleibt ein Druck mindestens sichtbar, auch bei einem schnellen Tipp
const MOVE = 9;       // ab so vielen px Bewegung ist es kein Tippen mehr
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

let cur = null; // { el, x, y, pid, t, ink, pos }

function target(e) {
  const t = e.target instanceof Element ? e.target : null;
  const el = t && t.closest(SEL);
  if (!el || el.closest(SKIP) || el.getAttribute('aria-disabled') === 'true') return null;
  // Ein Link, der unsichtbar eine ganze Karte bedeckt (.stretch-link), oder ein Teil, der zum selben Ziel fuehrt
  // (data-press-card, z. B. die Figur der Muskelkachel): Die ganze Karte gibt nach und faerbt sich
  if (el.hasAttribute('data-press-card') && el.closest('.card')) return el.closest('.card');
  return el.classList.contains('stretch-link') && el.parentElement ? el.parentElement : el;
}

function addInk(el, x, y, r) {
  const ink = document.createElement('span');
  ink.className = 'ink';
  ink.setAttribute('aria-hidden', 'true');
  // Durchmesser: bis in die fernste Ecke
  const d = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
  ink.style.cssText = `--x:${Math.round(x)}px;--y:${Math.round(y)}px;--d:${Math.round(d)}px`;
  ink.append(document.createElement('i'));
  el.append(ink);
  return ink;
}

function removeInk(ink, fast) {
  if (!ink) return;
  ink.classList.add('out');
  setTimeout(() => ink.remove(), fast ? 160 : 360);
}

function down(e) {
  if (e.button > 0 || cur) return;
  const el = target(e);
  if (!el) return;
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return;
  // Je groesser das Element, desto weniger gibt es nach: Knopf 44 px -> 0,94, Karte 340 px -> 0,982
  const s = 1 - Math.min(0.06, Math.max(0.018, 6 / Math.max(r.width, r.height)));
  el.style.setProperty('--press-s', s.toFixed(3));
  el.classList.remove('press-release');
  if (!reduced.matches) el.classList.add('press-down');
  // Die Tinte braucht ein positioniertes Element (absolut/fest positionierte bleiben, wie sie sind)
  let pos = false;
  if (getComputedStyle(el).position === 'static') { el.style.position = 'relative'; pos = true; }
  el.style.isolation = 'isolate'; // Tinte liegt hinter Schrift und Symbol, aber vor dem Hintergrund
  const ink = addInk(el, e.clientX - r.left, e.clientY - r.top, r);
  cur = { el, x: e.clientX, y: e.clientY, pid: e.pointerId, t: performance.now(), ink, pos };
}

function finish(spring) {
  const c = cur;
  cur = null;
  if (!c) return;
  const done = () => {
    c.el.classList.remove('press-down');
    if (spring && !reduced.matches) {
      c.el.classList.add('press-release');
      c.el.addEventListener('animationend', function end(ev) {
        if (ev.target !== c.el) return;
        c.el.classList.remove('press-release');
        c.el.removeEventListener('animationend', end);
      });
    }
    removeInk(c.ink, !spring);
    setTimeout(() => {
      if (c.el.querySelector(':scope > .ink')) return;
      if (c.pos) c.el.style.position = '';
      c.el.style.isolation = '';
    }, 400);
  };
  const wait = spring ? Math.max(0, MIN_MS - (performance.now() - c.t)) : 0;
  if (wait) setTimeout(done, wait); else done();
}

function move(e) {
  if (!cur || e.pointerId !== cur.pid) return;
  if (Math.abs(e.clientX - cur.x) > MOVE || Math.abs(e.clientY - cur.y) > MOVE) finish(false);
}

export function initPress() {
  document.addEventListener('pointerdown', down, { passive: true });
  document.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerup', (e) => { if (cur && e.pointerId === cur.pid) finish(true); }, { passive: true });
  document.addEventListener('pointercancel', () => finish(false), { passive: true });
  // Seite wechselt in den Hintergrund: nichts haengen lassen
  window.addEventListener('blur', () => finish(false));
}
