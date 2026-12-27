// Setzt Farbschema und Hauptfarbe (lib/skin.js) vor dem ersten Zeichnen, damit nichts aufblitzt.
(function () {
  var pref = 'system';
  try { pref = localStorage.getItem('training-theme') || 'system'; localStorage.removeItem('training-skin'); } catch (e) { /* privat-Modus */ }
  var dark = pref === 'dark' || (pref === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  // Eigene Hauptfarbe (lib/skin.js, setAccent): fertiger CSS-Text aus localStorage
  try {
    var acc = localStorage.getItem('training-accent-css');
    if (acc) acc = acc.split('html[data-skin="glut"]').join('html:root'); // Stand vor 1.34
    if (acc) { var st = document.createElement('style'); st.id = 'accent-style'; st.textContent = acc; document.head.appendChild(st); }
  } catch (e) { /* privat-Modus */ }
  // Echtes Schwarz, Farbschein und Schriftgroesse (lib/look.js)
  var black = false;
  try {
    var look = JSON.parse(localStorage.getItem('training-look')) || {}, root = document.documentElement;
    black = !!look.black;
    if (black) root.setAttribute('data-black', '');
    root.setAttribute('data-glow', look.glow || 'normal');
    root.setAttribute('data-text', look.textSize || 100);
  } catch (e) { /* privat-Modus */ }
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? (black ? '#000000' : '#0E0C0A') : '#EFE6DA');
})();

// Kein versehentliches Zoomen: iOS ignoriert „user-scalable=no“, darum die Zwei-Finger-Geste
// (Pinch) abfangen. Doppeltipp-Zoom verhindert das CSS (touch-action).
(function () {
  var stop = function (e) { e.preventDefault(); };
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) {
    document.addEventListener(t, stop, { passive: false });
  });
})();
