// Test-Design „Glut“ (Testbereich): Beige mit weicher Orange-Glut, Glaskacheln, Punkt-Fortschritt.
// Nur eine Darstellung: Der Schalter liegt in localStorage, gilt fuer echte und Testdaten und aendert keine Daten.
// boot.js setzt html[data-skin] schon vor dem ersten Zeichnen; css/skin.css haengt alles daran.
//
// Hauptfarbe (Einstellungen › Darstellung, nur mit „Glut“): Orange ist die Vorgabe und steht von Hand in
// skin.css. Jede andere Farbe ergibt hier alle abgeleiteten Tokens fuer hell und dunkel; sie landen als
// <style id="accent-style"> im Kopf. Den fertigen CSS-Text merkt sich localStorage, damit boot.js ihn schon
// vor dem ersten Zeichnen einsetzen kann.

export const SKIN_KEY = 'training-skin';
const ACCENT_KEY = 'training-accent';
const ACCENT_CSS_KEY = 'training-accent-css';
export const DEFAULT_ACCENT = '#FF7A2E';
export const ACCENTS = [
  ['#FF7A2E', 'Orange'], ['#F5B82E', 'Gold'], ['#E5484D', 'Rot'], ['#E8559A', 'Pink'],
  ['#8B6CEF', 'Violett'], ['#3A8DFF', 'Blau'], ['#14B8A6', 'Türkis'],
];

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

// ---------- Hauptfarbe ----------
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
export const toRGB = (hex) => { const h = hex.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
export const toHex = (c) => `#${c.map((v) => clamp(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
/** a nach b mischen, t = Anteil von b */
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgba = (c, a) => `rgba(${c.map(clamp).join(', ')}, ${a})`;
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** c so lange Richtung to mischen, bis es auf bg mindestens 4,5 : 1 erreicht */
function readable(c, bg, to) {
  for (let t = 0; t <= 1; t += 0.04) { const x = mix(c, to, t); if (contrast(x, bg) >= 4.6) return x; }
  return to;
}

/** Schrift auf einer Flaeche der Farbe hex: weiss oder fast schwarz, was mehr Kontrast hat */
export function onColor(hex) {
  const c = toRGB(hex);
  return contrast(c, [255, 255, 255]) >= contrast(c, [21, 17, 14]) ? '#FFFFFF' : '#15110E';
}

/** Gewaehlte Hauptfarbe (#RRGGBB) */
export function accent() {
  try { const v = localStorage.getItem(ACCENT_KEY); if (/^#[0-9A-F]{6}$/i.test(v || '')) return v.toUpperCase(); } catch (e) { /* egal */ }
  return DEFAULT_ACCENT;
}
/** Hauptfarbe als [r, g, b], im Dunkeln etwas heller (wie --gym) */
export function accentRGB(dark = document.documentElement.getAttribute('data-theme') === 'dark') {
  const c = toRGB(accent());
  return dark ? mix(c, [255, 255, 255], 0.08) : c;
}

/** Alle Tokens einer Hauptfarbe fuer hell und dunkel als CSS-Text */
export function accentCSS(hex) {
  const c = toRGB(hex), W = [255, 255, 255], K = [0, 0, 0];
  const BG_L = [239, 230, 218], BG_D = [14, 12, 10];
  const inkL = toHex(readable(c, BG_L, K)), inkD = toHex(readable(mix(c, W, 0.15), BG_D, W));
  const gymD = mix(c, W, 0.08);
  const light = {
    '--accent': inkL, '--accent-ink': inkL, '--gym-ink': inkL, '--gym': toHex(c),
    '--accent-soft': rgba(c, 0.16), '--gym-soft': rgba(c, 0.16), '--ink': rgba(c, 0.11),
    '--lvl-1': toHex(mix(c, W, 0.62)), '--lvl-2': toHex(mix(c, W, 0.32)), '--lvl-3': toHex(c), '--lvl-4': toHex(mix(c, K, 0.24)),
    '--b-low': toHex(mix(c, K, 0.1)), '--b-mid': toHex(mix(c, W, 0.45)),
    '--glow-1': rgba(mix(c, K, 0.05), 0.7), '--glow-2': rgba(mix(c, W, 0.12), 0.5), '--glow-3': rgba(mix(c, W, 0.38), 0.55),
  };
  const dark = {
    '--accent': inkD, '--accent-ink': inkD, '--gym-ink': inkD, '--gym': toHex(gymD),
    '--accent-soft': rgba(gymD, 0.14), '--gym-soft': rgba(gymD, 0.14), '--ink': rgba(gymD, 0.1),
    '--lvl-1': toHex(mix(c, BG_D, 0.72)), '--lvl-2': toHex(mix(c, BG_D, 0.45)), '--lvl-3': toHex(mix(c, K, 0.08)), '--lvl-4': toHex(mix(c, W, 0.35)),
    '--b-low': toHex(gymD), '--b-mid': toHex(mix(c, BG_D, 0.45)),
    '--glow-1': rgba(c, 0.2), '--glow-2': rgba(mix(c, W, 0.1), 0.1),
  };
  const block = (o) => Object.entries(o).map(([k, v]) => `${k}: ${v};`).join(' ');
  return `html[data-skin="glut"][data-theme="light"] { ${block(light)} }\nhtml[data-skin="glut"][data-theme="dark"] { ${block(dark)} }`;
}

/** CSS-Text in den Kopf (leer = Vorgabe aus skin.css) */
export function applyAccentCSS(css) {
  let st = document.getElementById('accent-style');
  if (!css) { if (st) st.remove(); return; }
  if (!st) { st = document.createElement('style'); st.id = 'accent-style'; document.head.append(st); }
  st.textContent = css;
}

/** Hauptfarbe waehlen; die Vorgabe (Orange) loescht die eigene Farbe */
export function setAccent(hex) {
  const v = (hex || '').toUpperCase();
  const css = !/^#[0-9A-F]{6}$/.test(v) || v === DEFAULT_ACCENT ? '' : accentCSS(v);
  try {
    if (css) { localStorage.setItem(ACCENT_KEY, v); localStorage.setItem(ACCENT_CSS_KEY, css); }
    else { localStorage.removeItem(ACCENT_KEY); localStorage.removeItem(ACCENT_CSS_KEY); }
  } catch (e) { /* privat-Modus */ }
  applyAccentCSS(css);
}
