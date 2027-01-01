// Gemeinsames aller Uebungen in js/figure/uebungen/: Takt, Muskeln mit ihren Beschriftungspunkten, Vorgaben.
import { mix, smooth, stufen } from './mathe.js';
import { takt, DAUER } from './maschine.js';
import { matteBlick } from './geraete.js';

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
  sprunggelenk: ['Sprunggelenk', 'fuss', [0.128, 0.085, 0.012]], // kein Muskel: koerper.js faerbt den Bereich um den Knoechel
};
/** Der Trapez von vorn gesehen: neben dem Hals statt zwischen den Schulterblaettern */
export const TRAPEZ_VORN = { trapez: [0.088, 1.512, -0.012] };
/** orte: eigene Beschriftungspunkte statt der ueblichen */
function muskeln(haupt, neben, platz = 1, orte = {}, gelenk = []) {
  if (gelenk.length) { // Ein Gelenk leuchtet wie ein Hauptmuskel und bekommt eine Linie, heisst in der Liste aber Gelenk
    const m = muskeln([...haupt, ...gelenk], neben, platz, orte);
    return { ...m, MUSKELN: m.MUSKELN.map((q, i) => (i >= haupt.length && i < haupt.length + gelenk.length ? { ...q, art: 'Gelenk' } : q)) };
  }
  const eintrag = (id, art, platz) => ({ name: PUNKTE[id][0], art, b: PUNKTE[id][1], p: orte[id] || PUNKTE[id][2], ...(platz === undefined ? {} : { platz }) });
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

/** Eine Uebung: Bewegung ({ pose, bewegt, geraet, KAMERA }) und Text zusammensetzen. gelenk: ['sprunggelenk'] leuchtet mit */
export function uebung(bewegung, { haupt, neben = [], gelenk = [], phasen, geraet, ausfuehrung, achten, kamera }) {
  const PHASEN = Object.fromEntries(Object.entries(phasen).map(([n, [titel, atem, text]]) => [n, { titel, atem, text }]));
  if (PHASEN.halten) for (const [n, atem] of [['ein', 'Einatmen'], ['aus', 'Ausatmen']]) PHASEN[n] = { ...PHASEN.halten, atem };
  const KAMERA = { schwenk: 13, fov: 24, ...bewegung.KAMERA, ...kamera };
  return {
    DAUER, REST: 0.5, ablauf: senken, ...bewegung, geraet: () => { matteBlick(KAMERA.az); return bewegung.geraet(); }, ...muskeln(haupt, neben, bewegung.PLATZ, bewegung.ORTE, gelenk),
    PHASEN, GERAET: geraet, ERKLAERUNG: { ausfuehrung, achten },
    KAMERA,
  };
}
/** Takt zum Halten auf Zeit: der Muskel bleibt angespannt, nur der Atem bewegt sich (k 0 -> 1 einatmen) */
export function halten(t) {
  t = ((t % DAUER) + DAUER) % DAUER;
  const k = smooth(0.2, 2.2, t) * (1 - smooth(2.4, 4.8, t)), a = 0.86 + 0.06 * (1 - k);
  return { t, k, act: [a, a, a * 0.7], kurz: [0.7, 0.7, 0.7], luft: k, phase: t < 2.3 ? 'ab' : 'hoch', anteil: t / DAUER };
}

/** Takt aus Stuetzpunkten [[t, Wert], ...]: k = Bewegung (fehlt es, ist k die Zeit), luft = Atem, last = Anspannung, phasen = [[Beginn, Name], ...],
 *  schnitt = am Ende steht die Figur woanders als am Anfang: die Buehne blendet kurz aus (weg) */
export function eigenerTakt({ T, k, luft, last, phasen, schnitt }) {
  const ablauf = (t) => {
    t = ((t % T) + T) % T;
    const a = stufen(t, last); let phase = phasen[0][1];
    for (const [ab, name] of phasen) if (t >= ab) phase = name;
    return { t, k: k ? stufen(t, k) : t, act: [a, a, a * 0.7], kurz: [a * 0.7, a * 0.7, a * 0.7], luft: stufen(t, luft), phase, anteil: t / T, ...(schnitt && t > T - 0.32 ? { weg: true } : {}) };
  };
  return { ablauf, DAUER: T };
}
/** Dehnen: mit dem Ausatmen hinein, halten und weiteratmen, mit dem Einatmen loesen. Beim zweiten Ausatmen geht es noch etwas tiefer */
export const DEHNEN = eigenerTakt({
  T: 9, k: [[0.2, 0], [2.6, 0.93], [4.3, 0.9], [6.8, 1], [7.1, 1], [8.8, 0]], luft: [[0, 1], [2.6, 0], [4.3, 1], [6.9, 0], [8.8, 1]],
  last: [[0.3, 0.3], [2.6, 0.85], [7.1, 0.92], [8.8, 0.3]], phasen: [[0, 'hoch'], [2.6, 'ein'], [4.4, 'aus'], [7, 'ab']],
});
/** Seiten im Wechsel: k 1 = Mitte, 2 = links, 0 = rechts */
export const WECHSELN = eigenerTakt({
  T: 7, k: [[0.1, 1], [1.5, 2], [1.8, 2], [3.4, 1], [3.6, 1], [5, 0], [5.3, 0], [6.9, 1]], luft: [[0, 1], [1.7, 0], [3.5, 1], [5.2, 0], [7, 1]],
  last: [[0, 0.45], [1.5, 0.95], [1.9, 0.95], [3.5, 0.45], [5, 0.95], [5.4, 0.95], [7, 0.45]], phasen: [[0, 'hoch'], [1.75, 'ab'], [3.5, 'hoch'], [5.25, 'ab']],
});
/** Kreisen: k laeuft gleichmaessig von 0 bis 1 */
export const kreisen = (T = 7) => ({ DAUER: T, ablauf: (t) => { t = ((t % T) + T) % T; const k = t / T, l = 0.5 + 0.5 * Math.cos(2 * Math.PI * k); return { t, k, act: [0.75, 0.75, 0.52], kurz: [0.4, 0.4, 0.4], luft: 1 - l, phase: k < 0.5 ? 'hoch' : 'ab', anteil: k }; } });
