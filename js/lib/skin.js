// Design „Glut“: Beige mit weicher Orange-Glut, Glaskacheln, Punkt-Fortschritt (css/app.css, Teil „Glut“).
// Seit 1.34 das einzige Design. Hier liegen die Farbe der Statusleiste und die Hauptfarbe.
//
// Hauptfarbe (Einstellungen › Darstellung und Sprache): Orange ist die Vorgabe und steht von Hand in
// app.css. Aus jeder anderen rechnet js/tint.js alle abgeleiteten Tokens fuer hell und dunkel; sie landen als
// <style id="accent-style"> im Kopf. Gewaehlt wird sie ueber saveAccent() (lib/look.js), das sie auch in den Einstellungen
// ablegt. Hier merkt sich localStorage den fertigen CSS-Text, damit boot.js ihn schon vor dem ersten Zeichnen einsetzt.
// Laeuft der Hintergrund nach der Tageszeit (js/sky.js), gibt er auch die Hauptfarbe vor: accent() ist die Farbe, die
// gerade zu sehen ist (auf Wunsch die gewaehlte, nur im Ton der Tageszeit), chosenAccent() die gewaehlte. Gespeichert wird immer nur die gewaehlte.

import { $t } from './i18n.js';

const ACCENT_KEY = 'training-accent';
const ACCENT_CSS_KEY = 'training-accent-css';
export const DEFAULT_ACCENT = '#FF7A2E';
export const ACCENTS = [
  ['#FF7A2E', $t('Orange')], ['#F5B82E', $t('Gold')], ['#E5484D', $t('Rot')], ['#E8559A', $t('Pink')],
  ['#8B6CEF', $t('Violett')], ['#3A8DFF', $t('Blau')], ['#14B8A6', $t('Türkis')],
];


/** Farbe der Statusleiste passend zum Schema */
export function themeColor() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  meta.setAttribute('content', dark ? (document.documentElement.hasAttribute('data-black') ? '#000000' : '#0E0C0A') : '#EFE6DA');
}

// ---------- Hauptfarbe ----------
const { contrast, css: accentCSS } = window.tint;
export const { toRGB, toHex, mix } = window.tint;

/** Schrift auf einer Flaeche der Farbe hex: weiss oder fast schwarz, was mehr Kontrast hat */
export function onColor(hex) {
  const c = toRGB(hex);
  return contrast(c, [255, 255, 255]) >= contrast(c, [21, 17, 14]) ? '#FFFFFF' : '#15110E';
}

/** Hauptfarbe, die gerade gilt (#RRGGBB): die der Tageszeit oder die gewaehlte */
export const accent = () => window.sky.accent() || chosenAccent();
/** Gewaehlte Hauptfarbe (#RRGGBB) */
export function chosenAccent() {
  try { const v = localStorage.getItem(ACCENT_KEY); if (/^#[0-9A-F]{6}$/i.test(v || '')) return v.toUpperCase(); } catch (e) { /* egal */ }
  return DEFAULT_ACCENT;
}
/** Hauptfarbe als [r, g, b], im Dunkeln etwas heller (wie --gym) */
export function accentRGB(dark = document.documentElement.getAttribute('data-theme') === 'dark') {
  const c = toRGB(accent());
  return dark ? mix(c, [255, 255, 255], 0.08) : c;
}

/** CSS-Text in den Kopf (leer = Vorgabe aus app.css) */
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
  window.sky.refresh();
}
