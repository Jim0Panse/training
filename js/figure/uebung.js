// Gemeinsames aller Uebungen in js/figure/uebungen/: Takt, Muskeln mit ihren Beschriftungspunkten, Vorgaben.
import { mix, smooth } from './mathe.js';
import { takt, DAUER } from './maschine.js';

// Name, Knochen und Punkt am Koerper (im Stand gemessen), zu dem die Linie der Beschriftung fuehrt
const PUNKTE = {
  brust: ['Brust', 'rumpf', [0.09, 1.375, 0.115]],
  schulter_vorne: ['Vordere Schulter', 'arm', [0.2, 1.4, 0.055]],
  schulter_seite: ['Seitliche Schulter', 'arm', [0.25, 1.4, 0]],
  schulter_hinten: ['Hintere Schulter', 'arm', [0.2, 1.4, -0.055]],
  trizeps: ['Trizeps', 'arm', [0.21, 1.29, -0.055]],
  bizeps: ['Bizeps', 'arm', [0.215, 1.265, 0.06]],
  unterarme: ['Unterarme', 'hand', [0.235, 1.08, 0.02]],
  latissimus: ['Latissimus', 'rumpf', [0.135, 1.2, -0.075]],
  trapez: ['Oberer Rücken', 'rumpf', [0.06, 1.4, -0.11]],
  unterer_ruecken: ['Unterer Rücken', 'rumpf', [0.045, 1.08, -0.095]],
  gesaess: ['Gesäß', 'gesaess', [0.09, 0.92, -0.105]],
  beinbeuger: ['Beinbeuger', 'ober', [0.1, 0.7, -0.075]],
  quadrizeps: ['Quadrizeps', 'ober', [0.12, 0.72, 0.075]],
  bauch_oben: ['Obere Bauchmuskeln', 'rumpf', [0.04, 1.22, 0.1]],
  bauch_unten: ['Untere Bauchmuskeln', 'rumpf', [0.04, 1.04, 0.1]],
  seitl_bauch: ['Seitliche Bauchmuskeln', 'rumpf', [0.135, 1.1, 0.045]],
  adduktoren: ['Adduktoren', 'ober', [0.045, 0.78, 0.05]],
  waden: ['Waden', 'unter', [0.125, 0.4, -0.055]],
  schienbein: ['Schienbein', 'unter', [0.118, 0.36, 0.04]], // in der App keine eigene Gruppe, zaehlt dort zu den Waden
};
function muskeln(haupt, neben, platz = 1) {
  const eintrag = (id, art, platz) => ({ name: PUNKTE[id][0], art, b: PUNKTE[id][1], p: PUNKTE[id][2], ...(platz === undefined ? {} : { platz }) });
  return {
    ZIELE: [haupt[0], haupt.slice(1).join('+') || '-', neben.join('+') || '-'],
    // Ein einzelner Hauptmuskel steht unten links (platz 1) oder oben rechts (platz 0), wo die Linie kuerzer ist; zwei stehen oben rechts und unten links, mit platz [1, 0] umgekehrt
    MUSKELN: [...haupt.map((id, i) => eintrag(id, 'Hauptmuskel', Array.isArray(platz) ? platz[i] : haupt.length === 1 ? platz : i)), ...neben.map((id) => eintrag(id, 'Nebenmuskel'))],
  };
}

/** Takt zum Druecken: erst ablassen (k 0 -> 1, einatmen), dann hoch (ausatmen) */
export function senken(t) {
  t = ((t % DAUER) + DAUER) % DAUER;
  const k = t < 2.45 ? smooth(0.3, 2.4, t) : 1 - smooth(2.7, 4.4, t);
  const druck = smooth(2.45, 2.9, t) * (1 - smooth(4.2, DAUER, t)); // 1 = druecken, 0 = bremsen
  const a = mix(0.36 + 0.3 * k, 0.66 + 0.34 * k, druck);
  return { t, k, act: [a, a, a * 0.7], kurz: [1 - k, 1 - k, 1 - k], luft: k, phase: t < 2.57 ? 'ab' : 'hoch', anteil: t / DAUER };
}
/** Takt zum Ziehen und fuer Maschinen: erst anspannen (k 0 -> 1, ausatmen), dann zurueck (einatmen) */
export const ziehen = takt;

/** Eine Uebung: Bewegung ({ pose, bewegt, geraet, LOGO?, KAMERA }) und Text zusammensetzen */
export function uebung(bewegung, { haupt, neben = [], phasen, geraet, ausfuehrung, achten, kamera }) {
  const [hoch, ab] = [phasen.hoch, phasen.ab].map(([titel, atem, text]) => ({ titel, atem, text }));
  return {
    DAUER, REST: 0.5, ablauf: senken, ...bewegung, ...muskeln(haupt, neben, bewegung.PLATZ),
    PHASEN: { hoch, ab }, GERAET: geraet, ERKLAERUNG: { ausfuehrung, achten },
    KAMERA: { schwenk: 13, fov: 24, ...bewegung.KAMERA, ...kamera },
  };
}
/** Takt zum Halten auf Zeit: der Muskel bleibt angespannt, nur der Atem bewegt sich (k 0 -> 1 einatmen) */
export function halten(t) {
  t = ((t % DAUER) + DAUER) % DAUER;
  const k = smooth(0.2, 2.2, t) * (1 - smooth(2.4, 4.8, t)), a = 0.86 + 0.06 * (1 - k);
  return { t, k, act: [a, a, a * 0.7], kurz: [0.7, 0.7, 0.7], luft: k, phase: t < 2.3 ? 'ab' : 'hoch', anteil: t / DAUER };
}
