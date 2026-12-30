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
  // Echtes Schwarz, Farbschein, Schriftgroesse und Symbole ohne Kachel (lib/look.js); den Himmel setzt sky.js
  var black = false;
  try {
    var look = JSON.parse(localStorage.getItem('training-look')) || {}, root = document.documentElement;
    black = !!look.black;
    if (black) root.setAttribute('data-black', '');
    var glow = typeof look.glow === 'number' ? look.glow * 2 : 100; // wie showGlow()
    root.style.setProperty('--glow-m', Math.min(100, glow) + '%');
    root.style.setProperty('--glow-x', Math.max(0, glow - 100) + '%');
    root.style.setProperty('--glow-w', Math.min(glow, 200 - glow) + '%');
    root.setAttribute('data-text', look.textSize || 100);
    if (look.bareIcons) root.setAttribute('data-bare', '');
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
