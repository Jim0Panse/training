// Schalter (.switch) aus Glas: Beim Druecken und Umlegen wird der Knopf fuer einen Moment zur klaren Linse,
// waechst ueber die Rinne hinaus, gleitet hinueber und setzt sich wieder. Er laesst sich auch mit dem Finger
// ziehen: Die Rinne faerbt sich dabei mit, losgelassen rastet er auf der naeheren Seite ein.
// Das Aussehen steht in app.css (.switch.lens, .switch.dragging mit --p = 0 aus … 1 an).
// Die Ansichten merken davon nichts, sie hoeren wie bisher auf „change“.

const GLIDE_MS = 300; // so lange bleibt die Linse nach dem Umlegen: bis der Knopf drueben ist
const TRAVEL = 18;    // Weg des Knopfs in px (app.css)
const DRAG = 4;       // ab so vielen px zur Seite folgt der Knopf dem Finger

let held = null; // { sw, input, pid, x0, y0, p0, p, on }

const switchOf = (e) => (e.target instanceof Element ? e.target.closest('.switch') : null);
const lens = (sw) => { clearTimeout(sw._lens); sw.classList.add('lens'); };
const settle = (sw) => { clearTimeout(sw._lens); sw._lens = setTimeout(() => sw.classList.remove('lens'), GLIDE_MS); };

function onDown(e) {
  if (held || e.button > 0 || !e.isPrimary) return;
  const sw = switchOf(e);
  const input = sw && sw.querySelector('input');
  if (!input || input.disabled) return;
  const p = input.checked ? 1 : 0;
  held = { sw, input, pid: e.pointerId, x0: e.clientX, y0: e.clientY, p0: p, p, on: false };
  lens(sw);
}

function onMove(e) {
  const h = held;
  if (!h || e.pointerId !== h.pid) return;
  const dx = e.clientX - h.x0, dy = e.clientY - h.y0;
  if (!h.on) {
    if (Math.abs(dx) < DRAG || Math.abs(dy) > Math.abs(dx)) return;
    h.on = true;
    h.x0 = e.clientX; // von hier an folgt der Knopf ohne Sprung
    h.sw.style.setProperty('--p', h.p);
    h.sw.classList.add('dragging');
    try { h.input.setPointerCapture(h.pid); } catch (err) { /* egal */ }
    return;
  }
  h.p = Math.min(1, Math.max(0, h.p0 + dx / TRAVEL));
  h.sw.style.setProperty('--p', h.p.toFixed(3));
}

function release(cancel) {
  const h = held;
  held = null;
  if (!h) return;
  settle(h.sw);
  if (!h.on) return; // nur getippt: Das Umlegen macht der Klick
  if (!cancel && (h.p >= 0.5) !== h.input.checked) h.input.click();
  h.sw.classList.remove('dragging');
  h.sw.style.removeProperty('--p');
  // Der echte Klick nach dem Loslassen (falls einer kommt) wuerde gleich wieder zurueckschalten. Er kann auch
  // auf der Beschriftung landen, zu der der Schalter gehoert.
  const scope = h.sw.closest('label:not(.switch)') || h.sw;
  const stop = (ev) => { if (ev.isTrusted && scope.contains(ev.target)) { ev.stopPropagation(); ev.preventDefault(); } };
  document.addEventListener('click', stop, true);
  setTimeout(() => document.removeEventListener('click', stop, true), 80);
}

export function initSwitch() {
  document.addEventListener('pointerdown', onDown);
  document.addEventListener('pointermove', onMove);
  document.addEventListener('pointerup', (e) => { if (held && e.pointerId === held.pid) release(false); });
  document.addEventListener('pointercancel', (e) => { if (held && e.pointerId === held.pid) release(true); });
  window.addEventListener('blur', () => release(true));
  // Beruehrung auf dem Schalter nicht an Zurueckwischen und Blatt weitergeben; beim Ziehen nicht scrollen
  const claim = (e) => { if (switchOf(e)) e.stopPropagation(); };
  document.addEventListener('touchstart', claim, { capture: true, passive: true });
  document.addEventListener('mousedown', claim, true);
  document.addEventListener('touchmove', (e) => { if (held && held.on) e.preventDefault(); }, { passive: false });
  // Auch beim Tipp auf die Beschriftung oder per Tastatur
  document.addEventListener('change', (e) => {
    const sw = switchOf(e);
    if (sw) { lens(sw); settle(sw); }
  }, true);
}
