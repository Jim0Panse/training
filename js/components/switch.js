// Schalter (.switch) aus Glas: Beim Druecken und Umlegen wird der Knopf fuer einen Moment zur klaren Linse,
// waechst ueber die Rinne hinaus, gleitet hinueber und setzt sich wieder. Das Aussehen steht in app.css
// (.switch.lens); hier wird nur die Klasse gesetzt, damit die Linse auch bei einem schnellen Tipp zu sehen ist.
// Die Ansichten merken davon nichts, sie hoeren wie bisher auf „change“.

const GLIDE_MS = 300; // so lange bleibt die Linse nach dem Umlegen: bis der Knopf drueben ist

const lens = (sw) => { clearTimeout(sw._lens); sw.classList.add('lens'); };
const settle = (sw, ms) => { clearTimeout(sw._lens); sw._lens = setTimeout(() => sw.classList.remove('lens'), ms); };

export function initSwitch() {
  let held = null;
  document.addEventListener('pointerdown', (e) => {
    const sw = e.target instanceof Element ? e.target.closest('.switch') : null;
    if (!sw || e.button > 0) return;
    held = sw;
    lens(sw);
  }, { passive: true });
  const release = () => { if (held) settle(held, GLIDE_MS); held = null; };
  document.addEventListener('pointerup', release, { passive: true });
  document.addEventListener('pointercancel', release, { passive: true });
  window.addEventListener('blur', release);
  // Auch beim Tipp auf die Beschriftung oder per Tastatur
  document.addEventListener('change', (e) => {
    const sw = e.target instanceof Element ? e.target.closest('.switch') : null;
    if (sw) { lens(sw); settle(sw, GLIDE_MS); }
  }, true);
}
