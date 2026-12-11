// Waagrecht blaettern mit dem Finger (Wochen der Muskelansicht, Jahre im Kalender).
// Die Flaeche folgt dem Finger. Weit oder schnell genug losgelassen gleitet sie hinaus, die Ansicht
// zeichnet den naechsten Abschnitt, und der gleitet von der anderen Seite herein. Die Pfeiltasten
// nutzen dieselbe Bewegung (slide). Gibt es in der Richtung nichts mehr, gibt die Flaeche nur gebremst
// nach und federt zurueck.
// Nach links wischen = spaeter (dir +1), nach rechts = frueher (dir -1).
// Der linke Rand gehoert dem Zurueckwischen (router.js), dort beginnt hier nichts.

const EDGE = 24;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

/**
 * pager(root, { el, canGo, go, also })
 * el(): die Flaeche, die gewischt wird (oder null: gerade nicht blaetterbar)
 * canGo(dir): gibt es in der Richtung etwas?
 * go(dir): umstellen und neu zeichnen (synchron)
 * also(): weitere Elemente, die kurz mitgleiten (z. B. die Beschriftung)
 * -> { slide(dir), destroy() }
 */
export function pager(root, { el, canGo, go, also = () => [] }) {
  let g = null;      // { host, x0, y0, pid, on, dx, t, v }
  let busy = false;  // Hinaus-/Hereingleiten laeuft
  let swallow = false;

  const down = (e) => {
    if (g || busy || e.button > 0 || !e.isPrimary || e.clientX <= EDGE) return;
    const host = el();
    if (!host || !host.contains(e.target) || e.target.closest('.seg, input, textarea')) return;
    g = { host, x0: e.clientX, y0: e.clientY, pid: e.pointerId, on: false, dx: 0, t: performance.now(), v: 0 };
  };

  const move = (e) => {
    if (!g || e.pointerId !== g.pid) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { g = null; return; } // Scrollen
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      g.on = true;
      try { g.host.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      g.host.getAnimations().forEach((a) => a.cancel());
    }
    const dir = dx < 0 ? 1 : -1;
    const x = canGo(dir) ? dx : 36 * Math.tanh(dx / 110); // am Ende nur gebremst
    const now = performance.now(), dt = now - g.t;
    if (dt > 0) g.v = 0.6 * ((x - g.dx) / dt) + 0.4 * g.v; // px/ms, geglaettet
    g.t = now;
    g.dx = x;
    g.host.style.transform = `translateX(${x}px)`;
  };

  const up = (e, cancel) => {
    if (!g || e.pointerId !== g.pid) return;
    const s = g;
    g = null;
    if (!s.on) return;
    swallow = true;
    setTimeout(() => { swallow = false; }, 60);
    const dir = s.dx < 0 ? 1 : -1;
    const w = s.host.offsetWidth || window.innerWidth;
    const far = Math.abs(s.dx) > w * 0.22 || (Math.abs(s.v) > 0.35 && Math.sign(s.v) === Math.sign(s.dx));
    if (!cancel && far && canGo(dir)) { slide(dir, s.dx); return; }
    s.host.style.transform = '';
    if (!reduced.matches) {
      s.host.animate([{ transform: `translateX(${s.dx}px)` }, { transform: 'none' }],
        { duration: 320, easing: 'cubic-bezier(.3, 1.3, .5, 1)' });
    }
  };

  /** Zum naechsten (dir +1) bzw. vorigen (-1) Abschnitt, mit Gleiten; from: wo die Flaeche gerade steht */
  function slide(dir, from = 0) {
    if (busy || !canGo(dir)) return;
    const host = el();
    if (!host || reduced.matches) { go(dir); return; }
    const w = host.offsetWidth || window.innerWidth;
    const extra = also().filter(Boolean);
    busy = true;
    host.style.transform = '';
    const out = host.animate([{ transform: `translateX(${from}px)`, opacity: 1 }, { transform: `translateX(${-dir * w * 0.7}px)`, opacity: 0 }],
      { duration: 170, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' });
    extra.forEach((x) => x.animate([{ transform: 'none', opacity: 1 }, { transform: `translateX(${-dir * 18}px)`, opacity: 0 }],
      { duration: 150, easing: 'ease-in', fill: 'forwards' }));
    out.onfinish = () => {
      try { go(dir); } finally {
        out.cancel();
        extra.forEach((x) => x.getAnimations().forEach((a) => a.cancel()));
        const next = el();
        if (next) {
          next.animate([{ transform: `translateX(${dir * w * 0.55}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
            { duration: 320, easing: 'cubic-bezier(.2, .8, .2, 1)' });
        }
        also().filter(Boolean).forEach((x) => x.animate([{ transform: `translateX(${dir * 18}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 300, easing: 'cubic-bezier(.2, .8, .2, 1)' }));
        busy = false;
      }
    };
  }

  // Nach dem Wischen keinen Klick ausloesen (z. B. auf einen Muskel der Figur)
  const click = (e) => { if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); } };
  const onUp = (e) => up(e, false);
  const onCancel = (e) => up(e, true);
  root.addEventListener('pointerdown', down);
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerup', onUp);
  root.addEventListener('pointercancel', onCancel);
  root.addEventListener('click', click, true);
  return {
    slide,
    destroy() {
      root.removeEventListener('pointerdown', down);
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onCancel);
      root.removeEventListener('click', click, true);
    },
  };
}
