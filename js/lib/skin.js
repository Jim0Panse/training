// Test-Design „Glut“ (Testbereich): Beige mit weicher Orange-Glut, Glaskacheln, Punkt-Fortschritt.
// Nur eine Darstellung: Der Schalter liegt in localStorage, gilt fuer echte und Testdaten und aendert keine Daten.
// boot.js setzt html[data-skin] schon vor dem ersten Zeichnen; css/skin.css haengt alles daran.

export const SKIN_KEY = 'training-skin';

export function skinOn() {
  return document.documentElement.getAttribute('data-skin') === 'glut';
}

export function setSkin(on) {
  try { if (on) localStorage.setItem(SKIN_KEY, 'glut'); else localStorage.removeItem(SKIN_KEY); } catch (e) { /* privat-Modus */ }
  if (on) document.documentElement.setAttribute('data-skin', 'glut');
  else document.documentElement.removeAttribute('data-skin');
  themeColor();
}

/** Farbe der Statusleiste passend zu Design und Schema */
export function themeColor() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  meta.setAttribute('content', skinOn() ? (dark ? '#0E0C0A' : '#EFE6DA') : (dark ? '#090B0E' : '#F2F4F7'));
}
