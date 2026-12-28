// Aussehen aus den Einstellungen anwenden: Hell/Dunkel, Hauptfarbe, echtes Schwarz, Farbschein und Schriftgroesse.
//
// Alles liegt in settings (theme, accent, black, glow, textSize, dazu in Erprobung bareIcons, sky, tone und flame) und faehrt so im Backup mit. localStorage haelt nur eine
// Kopie, damit boot.js das Aussehen schon vor dem ersten Zeichnen setzen kann.
// null heisst „nie gewaehlt“. Dann gilt die Vorgabe, im Testbereich das, was auf dem Geraet gerade eingestellt ist: Er
// soll aussehen wie die echte App. Die Hauptfarbe stand bis 1.77 nur in localStorage; syncLook() uebernimmt sie einmal.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { applyTheme } from './theme.js';
import { chosenAccent, setAccent, themeColor } from './skin.js';
import { TEST } from '../channel.js';

const KEY = 'training-look';
export const TEXT_SIZES = [[90, $t('Klein##Schrift')], [100, $t('Normal##Schrift')], [110, $t('Groß##Schrift')], [120, $t('Sehr groß')]];
// Farbschein von 0 (aus) bis 100: 50 ist der Schein ab Werk, darueber legt sich ein groesserer darauf (app.css)
export const DEFAULT_GLOW = 50;
const DEFAULTS = { black: false, glow: DEFAULT_GLOW, textSize: 100, bareIcons: false, sky: false, tone: false, flame: '' };
const OLD_GLOW = { off: 0, soft: 20, normal: 50, strong: 100 }; // so hiess es in der Testversion vor dem Regler

/**
 * Was gerade gilt: { black, glow, textSize, bareIcons, sky, tone, flame }; tone: Die Hauptfarbe bleibt die gewaehlte, nur ihr Ton folgt
 * der Tageszeit (nur mit sky); flame: '' orange, 'same' wie die Hauptfarbe
 */
export function look() {
  let stored = {};
  if (db.inSandbox) try { stored = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* egal */ }
  const st = db.state.settings;
  const l = Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, st[k] ?? stored[k] ?? DEFAULTS[k]]));
  l.glow = OLD_GLOW[l.glow] ?? (Number(l.glow) || 0);
  if (l.flame === 'match') { l.flame = ''; l.tone = st.tone ?? stored.tone ?? true; } // bis 1.79.7: „Flamme passend zur Hauptfarbe“, dafuer kam tone
  if (!TEST) { l.bareIcons = l.sky = l.tone = false; l.flame = ''; } // wird noch erprobt
  return l;
}

/** Farbschein 0 bis 100 zeigen, ohne ihn zu speichern; dieselbe Rechnung steht in boot.js */
export function showGlow(v) {
  const st = document.documentElement.style, b = v * 2;
  st.setProperty('--glow-m', `${Math.min(100, b)}%`);
  st.setProperty('--glow-x', `${Math.max(0, b - 100)}%`);
  st.setProperty('--glow-w', `${Math.min(b, 200 - b)}%`);
}

function applyLook() {
  const l = look(), root = document.documentElement;
  root.toggleAttribute('data-black', l.black);
  showGlow(l.glow);
  root.setAttribute('data-text', l.textSize);
  root.toggleAttribute('data-bare', l.bareIcons); // Symbole ohne Kachel (app.css)
  root.toggleAttribute('data-flame', !!l.flame || (l.sky && l.tone)); // Flamme der Streak in der Hauptfarbe (app.css)
  window.sky.set(l.sky, true, l.tone); // Hintergrund nach der Tageszeit (js/sky.js)
  try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) { /* privat-Modus */ }
  themeColor();
}
/** Ein oder mehrere Werte aendern ({ black } …), gilt sofort */
export async function saveLook(patch) {
  const saved = db.saveSettings(patch); // steht sofort im Speicher
  applyLook();
  await saved;
}
/** Hauptfarbe waehlen und merken */
export function saveAccent(hex) {
  setAccent(hex);
  return db.saveSettings({ accent: chosenAccent() });
}

/** Alles nach den Einstellungen richten: beim Start, nach einem Import und nach dem Loeschen */
export async function syncLook() {
  const st = db.state.settings;
  applyTheme(st.theme);
  applyLook();
  setAccent(st.accent || chosenAccent()); // rechnet auch die abgeleiteten Farben neu aus
  if (!st.accent && !db.inSandbox) await db.saveSettings({ accent: chosenAccent() });
}
