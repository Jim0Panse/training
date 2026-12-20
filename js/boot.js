// Setzt Farbschema und Test-Design (lib/skin.js) vor dem ersten Zeichnen, damit nichts aufblitzt.
(function () {
  var pref = 'system', skin = '';
  try { pref = localStorage.getItem('training-theme') || 'system'; skin = localStorage.getItem('training-skin') || ''; } catch (e) { /* privat-Modus */ }
  var dark = pref === 'dark' || (pref === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  if (skin === 'glut') document.documentElement.setAttribute('data-skin', 'glut');
  // Eigene Hauptfarbe des Test-Designs (lib/skin.js, setAccent): fertiger CSS-Text aus localStorage
  try {
    var acc = localStorage.getItem('training-accent-css');
    if (acc) { var st = document.createElement('style'); st.id = 'accent-style'; st.textContent = acc; document.head.appendChild(st); }
  } catch (e) { /* privat-Modus */ }
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', skin === 'glut' ? (dark ? '#0E0C0A' : '#EFE6DA') : (dark ? '#090B0E' : '#F2F4F7'));
})();

// Kein versehentliches Zoomen: iOS ignoriert „user-scalable=no“, darum die Zwei-Finger-Geste
// (Pinch) abfangen. Doppeltipp-Zoom verhindert das CSS (touch-action).
(function () {
  var stop = function (e) { e.preventDefault(); };
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) {
    document.addEventListener(t, stop, { passive: false });
  });
})();
