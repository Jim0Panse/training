// Aussehen aus den Einstellungen anwenden: Hell/Dunkel, Hauptfarbe, echtes Schwarz, Farbschein und Schriftgroesse.
//
// Alles liegt in settings (theme, accent, black, glow, textSize) und faehrt so im Backup mit. localStorage haelt nur eine
// Kopie, damit boot.js das Aussehen schon vor dem ersten Zeichnen setzen kann.
// null heisst „nie gewaehlt“. Dann gilt die Vorgabe, im Testbereich das, was auf dem Geraet gerade eingestellt ist: Er
// soll aussehen wie die echte App. Die Hauptfarbe stand bis 1.77 nur in localStorage; syncLook() uebernimmt sie einmal.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { applyTheme } from './theme.js';
import { accent, setAccent, themeColor } from './skin.js';

const KEY = 'training-look';
export const GLOWS = [['off', $t('Aus##Farbschein')], ['soft', $t('Dezent')], ['normal', $t('Normal##Farbschein')], ['strong', $t('Kräftig')]];
export const TEXT_SIZES = [[100, $t('Normal##Schrift')], [110, $t('Groß##Schrift')], [120, $t('Sehr groß')]];
const DEFAULTS = { black: false, glow: 'normal', textSize: 100 };

/** Was gerade gilt: { black, glow, textSize } */
export function look() {
  let stored = {};
  if (db.inSandbox) try { stored = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* egal */ }
  const st = db.state.settings;
  return Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, st[k] ?? stored[k] ?? DEFAULTS[k]]));
}

function applyLook() {
  const l = look(), root = document.documentElement;
  root.toggleAttribute('data-black', l.black);
  root.setAttribute('data-glow', l.glow);
  root.setAttribute('data-text', l.textSize);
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
  return db.saveSettings({ accent: accent() });
}

/** Alles nach den Einstellungen richten: beim Start, nach einem Import und nach dem Loeschen */
export async function syncLook() {
  const st = db.state.settings;
  applyTheme(st.theme);
  applyLook();
  setAccent(st.accent || accent()); // rechnet auch die abgeleiteten Farben neu aus
  if (!st.accent && !db.inSandbox) await db.saveSettings({ accent: accent() });
}
