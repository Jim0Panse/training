// Die Figur, im Stand beschrieben (1,80 m; x = links der Figur, y = oben, z = vorn; Meter).
// Bewusst eine neutrale, einfarbige Figur: Das Gesicht ist nur als Form angedeutet, die Muskeln sind weiche Konturen
// unter einer glatten Oberflaeche, ohne Fasern, Sehnen oder Hautfarben (Wunsch des Nutzers).
// Nur die linke Seite, die rechte ist gespiegelt. Ein Muskel ist ein Strang aus Punkten [x, y, z, Radius, Knochen?]
// von Ansatz zu Ansatz. Die Punkte haengen an Knochen und duerfen ueber Gelenke laufen (z. B. Gesaess -> Oberschenkel).

import { HALS } from './mathe.js';

// Gelenke. hals: am Rumpf, kopf: dieselbe Stelle in den Massen des Kopfs
export const J = {
  huefte: [0.09, 0.93, 0], knie: [0.095, 0.5, 0], knoechel: [0.095, 0.075, 0],
  schulter: [0.203, 1.44, -0.005], ellbogen: [0.223, 1.155, 0], faust: [0.223, 0.85, 0], handgelenk: [0.223, 0.925, 0], hals: [0, 1.5, -0.01], kopf: [0, 1.5 + HALS.kurz, -0.01], zehen: [0.1, 0.018, 0.115],
};
export const L = { oberschenkel: 0.43, unterschenkel: 0.425, oberarm: 0.285, unterarm: 0.305 };
// Reihenfolge der Muskeln in der Belastungskarte (Bewegungen aus dem Sport): Ecken im Netz und Farben im Zeichner nennen Muskeln mit dieser Nummer
export const KARTE = ['trapez', 'latissimus', 'brust', 'bauch_oben', 'bauch_unten', 'seitl_bauch', 'unterer_ruecken', 'gesaess', 'quadrizeps', 'adduktoren', 'beinbeuger', 'waden', 'schienbein', 'schulter_vorne', 'schulter_seite', 'schulter_hinten', 'bizeps', 'trizeps', 'unterarme'];

// Gesamteindruck je Koerper (m, w): Muskelumfang, Abstand der Muskeln vom Knochen (Arme, Beine), Weichheit der Uebergaenge
// (kleiner = definierter), Kopfgroesse. staerke: wie viel vom Umfang ein Muskel abbekommt (ohne Eintrag 1).
// Beide Koerper haben dasselbe Skelett bis auf die Schulterbreite. So passen Geraete und Haltungen fuer beide.
const FORMEN = {
  m: {
    muskel: 1.38, breit: 1.2, weich: 0.5, kopf: 1, platte: 1, rille: 1, bauch: 1,
    weicher: { gesaess: 1.5 }, // einzelne Muskeln weicher
    vor: { gesaess: 0.011 },    // Meter, die ein Muskel weiter vorn sitzt: Der Po steht so weniger vor
    staerke: { gesaess: 0, trapez: 0.9, latissimus: 0.1, brust: 0.75, adduktoren: 0.35, schulter_hinten: 0.7, unterarme: 1.15, bizeps: 1.45, trizeps: 1.45, schulter_vorne: 1.1, schulter_seite: 1.15 },
    schulter: 0.018, // so viel breiter als unten in BAU beschrieben sitzen die Arme
    glied: {}, klein: {},
  },
  // Sportliche Frau: schmalere Schultern und Taille, breiteres Becken, schlankere Glieder, weichere Konturen
  w: {
    muskel: 1.12, breit: 1.04, weich: 1.1, kopf: 1, platte: 0.7, rille: 0.45, bauch: 0.5,
    weicher: { gesaess: 1.45 }, // einzelne Muskeln noch weicher
    staerke: { gesaess: -1.2, trapez: -0.5, brust: -2.2, adduktoren: 0.8, latissimus: -0.8, schulter_vorne: -0.8, schulter_seite: -0.8, schulter_hinten: -0.9, bizeps: -0.3, trizeps: 0, unterarme: 0, quadrizeps: 1.5, beinbeuger: 1.4, waden: 0.8 },
    schulter: -0.016,
    glied: { arm: 0.86, hand: 0.87, ober: 1.04, unter: 0.97 }, // Dicke der Glieder ohne Muskeln
    klein: { hand: 0.9, fuss: 0.92 },                         // Haende und Fuesse im Ganzen
    // Rumpf je Hoehe: Faktor fuer Breite und Tiefe
    rumpf: [[0.86, 0.98, 0.86], [0.93, 1.05, 0.87], [1.0, 1.04, 0.93], [1.1, 0.87, 0.94], [1.2, 0.805, 0.91], [1.32, 0.865, 0.93], [1.45, 0.85, 0.93], [1.52, 0.8, 0.87], [1.575, 0.735, 0.86]],
  },
};
export const FIX = { kopf: [0, 1.6, -0.012], hand: [0.205, 0.85, 0], fuss: [0.095, 0, 0] }; // Fixpunkte beim Vergroessern
// Gesaess bei 90 Grad gebeugter Huefte: so viel naeher rueckt es an das Gelenk, so viel duenner wird es
export const GESAESS = { naeher: 0.18, duenner: 0.22 };
export const ACHSE = { ober: 0.095, unter: 0.095, arm: 0.2, hand: 0.205 };
export let art = '', FORM = null, BAU = [];
/** Koerper waehlen: 'm' oder 'w'. Danach gelten J, FORM und BAU fuer ihn */
export function waehle(a) {
  if (a === art) return;
  art = a; FORM = FORMEN[a]; BAU = TEILE.filter((b) => !b.nur || b.nur === a);
  J.schulter[0] = 0.185 + FORM.schulter; J.ellbogen[0] = J.faust[0] = J.handgelenk[0] = 0.205 + FORM.schulter;
}

// e: Ellipsoid (Knochen, Mitte, Radien, Weichheit), s: Strang (Knochen, Muskel-Id der App oder null, Punkte).
// k = Weichheit der Verschmelzung (je groesser, desto flacher die Furche), teil trennt Koepfe eines Muskels
const e = (b, c, r, k = 0.03, o = {}) => ({ t: 'e', b, c, r, k, ...o });
const s = (b, m, pts, o = {}) => ({ t: 's', b, m, pts, k: 0.02, ...o });
// p: flaechiger Rumpfmuskel als Platte. Umriss [Winkel, Hoehe]: 0 Grad = vorn Mitte, 90 = Seite, 180 = Wirbelsaeule.
// d = Dicke, w = Breite der Rundung am Rand, voll = Stellen, an denen der Muskel dicker ist [Winkel, Hoehe, Streuung, Streuung, mehr]
// rillen = angedeutete Faserzuege [Winkel, Hoehe, Winkel, Hoehe, Tiefe, Breite]; bund = Platten mit gleichem bund haben dazwischen
// keine dunkle Furche, nur eine weiche Mulde
const p = (m, umriss, o = {}) => ({ t: 'p', b: 'rumpf', m, umriss, d: 0.009, w: 0.024, k: 0.006, ...o });

// nur: Teil gibt es nur an einem der beiden Koerper; fix: Masse gelten so, wie sie dastehen
const TEILE = [
  // ---------- Rumpf ----------
  e('rumpf', [0, 1.31, -0.004], [0.153, 0.195, 0.104], 0.03),
  e('rumpf', [0, 1.1, 0.004], [0.132, 0.185, 0.088], 0.06),
  e('rumpf', [0, 0.962, 0.0], [0.138, 0.092, 0.084], 0.04),
  e('rumpf', [0, 0.905, 0.01], [0.055, 0.05, 0.058], 0.05),
  s('rumpf', null, [[0, 1.425, -0.014, 0.058], [0.085, 1.432, -0.016, 0.052], [0.165, 1.442, -0.014, 0.04]], { k: 0.05 }),
  // Hals: schmaler als der Kiefer, vom Nacken leicht nach vorn geneigt
  s('rumpf', null, [[0, 1.44, -0.03, 0.06], [0, 1.518, -0.02, 0.051], [0, 1.61, -0.014, 0.048]], { k: 0.045 }),
  e('rumpf', [0, 1.533, 0.031], [0.0085, 0.013, 0.0075], 0.014, { nur: 'm' }), // Kehlkopf
  s('rumpf', null, [[0.02, 1.466, 0.034, 0.006], [0.085, 1.474, 0.036, 0.006], [0.16, 1.482, 0.0, 0.007]], { k: 0.022 }),
  s('rumpf', null, [[0.056, 1.652, -0.02, 0.0085, 'kopf'], [0.043, 1.548, 0.01, 0.0105], [0.017, 1.472, 0.034, 0.0075]], { k: 0.028, nur: 'm' }),
  s('rumpf', null, [[0.052, 1.65, -0.02, 0.006, 'kopf'], [0.04, 1.545, 0.01, 0.0085], [0.018, 1.472, 0.034, 0.007]], { k: 0.036, nur: 'w' }),
  s('rumpf', 'trapez', [[0.021, 1.625, -0.048, 0.011, 'kopf'], [0.029, 1.54, -0.046, 0.0185], [0.085, 1.497, -0.037, 0.0245], [0.165, 1.482, -0.02, 0.016]], { k: 0.035 }),
  s('rumpf', 'latissimus', [[0.04, 1.11, -0.055, 0.01], [0.098, 1.205, -0.054, 0.032], [0.15, 1.3, -0.036, 0.037], [0.172, 1.38, -0.01, 0.014, 'arm']], { k: 0.034 }),
  // Brust: zwei Straenge, die zu einer flachen Platte verschmelzen
  s('rumpf', 'brust', [[0.02, 1.428, 0.058, 0.014], [0.085, 1.415, 0.066, 0.026], [0.148, 1.41, 0.05, 0.025], [0.184, 1.395, 0.02, 0.012, 'arm']], { k: 0.05, flach: [[0.25, 0, 1], 0.7] }),
  s('rumpf', 'brust', [[0.016, 1.385, 0.072, 0.018], [0.082, 1.377, 0.081, 0.033], [0.145, 1.38, 0.06, 0.03], [0.184, 1.388, 0.02, 0.012, 'arm']], { k: 0.05, flach: [[0.25, 0, 1], 0.7] }),
  s('rumpf', 'brust', [[0.018, 1.336, 0.079, 0.018], [0.079, 1.332, 0.085, 0.032], [0.137, 1.35, 0.062, 0.029], [0.182, 1.382, 0.018, 0.012, 'arm']], { k: 0.03, flach: [[0.25, 0, 1], 0.7] }),
  p('brust', [[5, 1.436], [30, 1.446], [55, 1.44], [66, 1.4], [58, 1.34], [36, 1.312], [14, 1.316], [5, 1.332]], { d: 0.012, k: 0.02 }),
  // Weibliche Brust: eine weiche, schlichte Rundung
  e('rumpf', [0.067, 1.327, 0.074], [0.053, 0.055, 0.056], 0.03, { m: 'brust', nur: 'w', fix: true }),
  // Weicher Uebergang vom Becken zum Oberschenkel
  s('rumpf', null, [[0.108, 1.0, -0.01, 0.02], [0.12, 0.94, -0.008, 0.034], [0.125, 0.87, -0.005, 0.035, 'ober'], [0.122, 0.79, 0, 0.03, 'ober']], { k: 0.06, nur: 'w', fix: true }),
  // Flaechige Rumpfmuskeln nach anatomischen Tafeln, aufgeteilt wie auf der Muskelkarte der App (data/body-shapes.js)
  // Gerader Bauch: zwei Reihen oben, unten die dritte Reihe und der lange Teil bis zum Schambein
  p('bauch_oben', [[5, 1.286], [30, 1.28], [35, 1.262], [36, 1.24], [31, 1.23], [5, 1.234]], { teil: 'b0', bund: 'bauch', d: 0.0095, k: 0.006 }),
  p('bauch_oben', [[5, 1.226], [31, 1.222], [37, 1.205], [37, 1.182], [32, 1.17], [5, 1.17]], { teil: 'b1', bund: 'bauch', d: 0.0095, k: 0.006 }),
  p('bauch_unten', [[5, 1.162], [32, 1.162], [38, 1.145], [38, 1.12], [33, 1.105], [3, 1.099]], { teil: 'b2', bund: 'bauch', d: 0.0095, k: 0.006 }),
  // Unter dem Nabel zwei volle Baeuche, die zum Schambein schmaler und flacher werden
  p('bauch_unten', [[3, 1.101], [33, 1.099], [38, 1.07], [36, 1.025], [30, 0.98], [20, 0.94], [6, 0.912]], { teil: 'b3', bund: 'bauch', d: 0.0095, k: 0.006, w: 0.02,
    voll: [[19, 1.035, 12, 0.045, 0.0045], [12, 0.925, 16, 0.03, -0.003]], rillen: [[2, 1.1, 2, 0.93, 0.006, 0.011]] }),
  // Bauchnabel: kleine Mulde in der Mittellinie, auf Hoehe des Beckenkamms
  e('rumpf', [0, 1.075, 0.104], [0.0105, 0.0125, 0.0125], 0.008, { minus: true }),
  // Seitlicher Bauch: eine Platte vom Rippenbogen bis zum Beckenkamm, vorn an der Kante des geraden Bauchs, hinten am
  // Latissimus. Ueber dem Beckenkamm am vollsten. Die Faserzuege sind nur angedeutet: wenige, steil und unterhalb des Brustkorbs, sonst wirken sie wie Rippen
  p('seitl_bauch', [[41, 1.272], [54, 1.262], [70, 1.268], [90, 1.25], [104, 1.205], [116, 1.145], [129, 1.085], [135, 1.045], [120, 1.022], [94, 1.01], [70, 0.988], [46, 0.955], [26, 0.915], [30, 0.945], [42, 1.0], [44, 1.05], [43, 1.12], [41, 1.2]],
    { d: 0.011, w: 0.03, voll: [[78, 1.05, 34, 0.038, 0.013], [66, 1.27, 40, 0.035, -0.006], [30, 0.93, 18, 0.03, -0.004]],
      rillen: [[84, 1.225, 48, 1.135, 0.0052, 0.011], [92, 1.165, 49, 1.06, 0.0055, 0.011], [97, 1.1, 60, 1.005, 0.0044, 0.011]] }),
  // Trapez / oberer Ruecken: die Raute an der Wirbelsaeule und die Muskeln auf dem Schulterblatt
  p('trapez', [[177, 1.585], [152, 1.575], [146, 1.518], [138, 1.48], [130, 1.435], [146, 1.405], [158, 1.36], [168, 1.29], [177, 1.2]], { teil: 'r', d: 0.011, voll: [[160, 1.41, 14, 0.04, 0.007]] }),
  p('trapez', [[152, 1.36], [139, 1.405], [122, 1.422], [106, 1.4], [112, 1.365], [130, 1.335], [148, 1.325]], { teil: 's', d: 0.012, w: 0.03 }),
  s('rumpf', 'trapez', [[0.09, 1.36, -0.078, 0.01], [0.13, 1.385, -0.064, 0.02], [0.17, 1.41, -0.036, 0.016, 'arm']], { teil: 's', k: 0.04 }),
  // Latissimus: von der Achsel als breite Flaeche schraeg zur Lendenraute
  p('latissimus', [[168, 1.255], [159, 1.312], [135, 1.325], [112, 1.35], [94, 1.36], [88, 1.31], [98, 1.24], [112, 1.175], [126, 1.105], [140, 1.055], [150, 1.05], [158, 1.12], [164, 1.19]], { d: 0.01, w: 0.032 }),
  // Unterer Ruecken: Strecker links und rechts der Wirbelsaeule in der Lendenraute
  p('unterer_ruecken', [[176, 1.18], [170, 1.19], [164, 1.13], [157, 1.06], [154, 1.01], [162, 0.975], [175, 0.96]], { d: 0.009, voll: [[165, 1.08, 9, 0.07, 0.007]] }),
  // ---------- Kopf ----------
  // In echter Groesse (24 cm beim Mann, 22,5 cm bei der Frau vom Scheitel zum Kinn), die Augen auf halber Hoehe. Alles nur als
  // weiche Form wie bei einer Statue: Lider statt Augen, keine Brauen und Lippenfarben. Haare (haar) sind eine geschlossene
  // Form mit Haaransatz (linie: Hoehe je Winkel, 0 Grad = Stirn, 90 = Ohr, 180 = Nacken) in einem dunkleren Ton der Figur
  // Mann: Schaedel, Stirn, Mittelgesicht, Jochbein, Kiefer, Kinn, Mundpartie
  e('kopf', [0, 1.733, -0.01], [0.0765, 0.082, 0.098], 0.03, { nur: 'm' }),
  e('kopf', [0, 1.735, 0.03], [0.058, 0.045, 0.057], 0.03, { nur: 'm' }),
  e('kopf', [0, 1.677, 0.024], [0.0535, 0.068, 0.06], 0.035, { nur: 'm' }),
  e('kopf', [0.046, 1.682, 0.044], [0.022, 0.014, 0.026], 0.03, { nur: 'm' }),
  // Der Kiefer steigt vom Kinn zum Kieferwinkel unter dem Ohr an, darunter geht der Mundboden zurueck zum Hals
  s('kopf', null, [[0.0565, 1.672, -0.006, 0.0105], [0.0525, 1.638, -0.001, 0.0115], [0.0345, 1.612, 0.042, 0.0105], [0.013, 1.604, 0.07, 0.0105], [0, 1.603, 0.074, 0.011]], { k: 0.024, nur: 'm' }),
  e('kopf', [0, 1.605, 0.0785], [0.0185, 0.0135, 0.0125], 0.018, { nur: 'm' }),
  s('kopf', null, [[0, 1.612, 0.05, 0.013], [0, 1.604, 0.02, 0.02]], { k: 0.03, nur: 'm' }),
  e('kopf', [0, 1.639, 0.069], [0.0275, 0.024, 0.0205], 0.022, { nur: 'm' }),
  // Brauenwulst, Augenhoehle, Augapfel unter dem Lid, Lidkante
  s('kopf', null, [[0, 1.7125, 0.079, 0.0055], [0.028, 1.7185, 0.0748, 0.0062], [0.053, 1.7105, 0.054, 0.0055]], { k: 0.02, nur: 'm' }),
  e('kopf', [0.0315, 1.6955, 0.0968], [0.018, 0.0125, 0.0165], 0.013, { minus: true, nur: 'm' }),
  e('kopf', [0.0315, 1.6938, 0.0688], [0.0138, 0.0125, 0.0125], 0.006, { nur: 'm' }),
  s('kopf', null, [[0.0183, 1.6922, 0.0742, 0.0015], [0.0253, 1.6988, 0.0802, 0.0021], [0.034, 1.6996, 0.0808, 0.0022], [0.0458, 1.6932, 0.0718, 0.0018]], { k: 0.0025, nur: 'm' }),
  s('kopf', null, [[0.0195, 1.6902, 0.074, 0.0012], [0.0265, 1.6866, 0.0784, 0.0015], [0.035, 1.6866, 0.0785, 0.0016], [0.0447, 1.6912, 0.072, 0.0013]], { k: 0.003, nur: 'm' }),
  // Nase: Koerper (fuellt bis zum Gesicht), Ruecken, Spitze, Fluegel
  s('kopf', null, [[0, 1.7, 0.077, 0.0065], [0, 1.682, 0.0835, 0.0095], [0, 1.6685, 0.0885, 0.0115]], { k: 0.012, nur: 'm' }),
  s('kopf', null, [[0, 1.71, 0.0825, 0.0055], [0, 1.688, 0.0945, 0.0058], [0, 1.6705, 0.1035, 0.0068]], { k: 0.012, nur: 'm' }),
  e('kopf', [0, 1.6655, 0.1035], [0.0082, 0.0075, 0.0085], 0.007, { nur: 'm' }),
  e('kopf', [0.0112, 1.6632, 0.0905], [0.0055, 0.0064, 0.0098], 0.006, { nur: 'm' }),
  // Lippen
  s('kopf', null, [[0, 1.637, 0.091, 0.0044], [0.0065, 1.6379, 0.0899, 0.0042], [0.0145, 1.6374, 0.0859, 0.0034], [0.0225, 1.6378, 0.0797, 0.0025], [0.0275, 1.6402, 0.0742, 0.0014]], { k: 0.006, nur: 'm' }),
  s('kopf', null, [[0, 1.6268, 0.0897, 0.0054], [0.0125, 1.628, 0.0862, 0.0044], [0.0205, 1.6322, 0.0802, 0.0027], [0.026, 1.6378, 0.0745, 0.0013]], { k: 0.006, nur: 'm' }),
  // Ohr: Muschel und Rand
  e('kopf', [0.0755, 1.691, -0.017], [0.0055, 0.024, 0.014], 0.008, { nur: 'm' }),
  e('kopf', [0.0775, 1.697, -0.023], [0.006, 0.02, 0.011], 0.008, { nur: 'm' }),
  e('kopf', [0.0335, 1.654, 0.044], [0.0215, 0.03, 0.0265], 0.03, { nur: 'm' }), // Wange
  s('kopf', null, [[0.0755, 1.7, -0.003, 0.0034], [0.0805, 1.7145, -0.013, 0.0038], [0.0845, 1.713, -0.027, 0.004], [0.084, 1.695, -0.0325, 0.0038], [0.079, 1.675, -0.024, 0.0036], [0.0755, 1.665, -0.0125, 0.0046]], { k: 0.004, nur: 'm' }),
  // Haare: an den Seiten kurz, oben laenger und in Straehnen nach hinten gelegt. helm: false = nicht unter dem Fahrradhelm
  e('kopf', [0, 1.7365, -0.0125], [0.0808, 0.0865, 0.1025], 0.004, { nur: 'm', haar: true, linie: [[0, 1.777], [14, 1.779], [30, 1.785], [42, 1.772], [54, 1.742], [64, 1.72], [74, 1.689], [82, 1.688], [91, 1.714], [104, 1.716], [118, 1.694], [135, 1.668], [158, 1.644], [180, 1.634]] }),
  ...[[[0, 1.779, 0.0745, 0.008], [0, 1.8015, 0.0715, 0.0145], [0, 1.8215, 0.04, 0.0185], [0, 1.8265, -0.008, 0.0165], [0, 1.812, -0.052, 0.012], [0, 1.785, -0.082, 0.007]],
    [[0.02, 1.779, 0.0725, 0.0075], [0.0225, 1.8005, 0.068, 0.014], [0.025, 1.8185, 0.036, 0.0175], [0.0245, 1.8225, -0.012, 0.016], [0.02, 1.808, -0.055, 0.011], [0.016, 1.782, -0.082, 0.007]],
    [[0.037, 1.7815, 0.063, 0.007], [0.0425, 1.796, 0.055, 0.013], [0.0465, 1.8085, 0.024, 0.0155], [0.0455, 1.8095, -0.018, 0.0145], [0.037, 1.796, -0.058, 0.01], [0.03, 1.775, -0.08, 0.007]],
    [[0.0515, 1.775, 0.047, 0.006], [0.0585, 1.783, 0.034, 0.0105], [0.0615, 1.788, 0.004, 0.0125], [0.0585, 1.785, -0.03, 0.0115], [0.048, 1.772, -0.062, 0.008], [0.04, 1.756, -0.08, 0.006]]]
    .map((q) => s('kopf', null, q, { k: 0.016, nur: 'm', haar: true, helm: false })),
  // Frau: schmaler, runde Stirn ohne Wulst, hohe Wangen, kleine Nase, volle Lippen, schmales Kinn
  e('kopf', [0, 1.727, -0.012], [0.0715, 0.077, 0.091], 0.03, { nur: 'w' }),
  e('kopf', [0, 1.733, 0.026], [0.053, 0.044, 0.0535], 0.03, { nur: 'w' }),
  e('kopf', [0, 1.677, 0.021], [0.048, 0.064, 0.0555], 0.035, { nur: 'w' }),
  e('kopf', [0.0415, 1.678, 0.0425], [0.019, 0.014, 0.0225], 0.032, { nur: 'w' }),
  s('kopf', null, [[0.05, 1.67, -0.006, 0.009], [0.0425, 1.639, 0.002, 0.0095], [0.027, 1.616, 0.04, 0.009], [0.009, 1.609, 0.063, 0.0095], [0, 1.608, 0.0655, 0.01]], { k: 0.028, nur: 'w' }),
  e('kopf', [0, 1.6095, 0.0685], [0.014, 0.0115, 0.011], 0.018, { nur: 'w' }),
  s('kopf', null, [[0, 1.616, 0.044, 0.0115], [0, 1.609, 0.018, 0.018]], { k: 0.03, nur: 'w' }),
  e('kopf', [0, 1.64, 0.061], [0.0245, 0.021, 0.019], 0.022, { nur: 'w' }),
  e('kopf', [0.0295, 1.6935, 0.0904], [0.0178, 0.0132, 0.0155], 0.013, { minus: true, nur: 'w' }),
  e('kopf', [0.0295, 1.6918, 0.0618], [0.0141, 0.0128, 0.0128], 0.006, { nur: 'w' }),
  s('kopf', null, [[0.0163, 1.6897, 0.0679, 0.0015], [0.0231, 1.6971, 0.0738, 0.0021], [0.0325, 1.6984, 0.0741, 0.0024], [0.0449, 1.6932, 0.0646, 0.0022]], { k: 0.0025, nur: 'w' }),
  s('kopf', null, [[0.0175, 1.6877, 0.0677, 0.0011], [0.0245, 1.684, 0.0715, 0.0014], [0.033, 1.6841, 0.0715, 0.0015], [0.0432, 1.6892, 0.0645, 0.0012]], { k: 0.003, nur: 'w' }),
  s('kopf', null, [[0, 1.697, 0.07, 0.0055], [0, 1.681, 0.0755, 0.0078], [0, 1.6705, 0.0798, 0.0096]], { k: 0.011, nur: 'w' }),
  s('kopf', null, [[0, 1.704, 0.0755, 0.0042], [0, 1.6855, 0.0848, 0.0044], [0, 1.6715, 0.0928, 0.0054]], { k: 0.011, nur: 'w' }),
  e('kopf', [0, 1.6685, 0.0932], [0.0067, 0.0061, 0.0068], 0.006, { nur: 'w' }),
  e('kopf', [0.0086, 1.6658, 0.0828], [0.0046, 0.0053, 0.0078], 0.005, { nur: 'w' }),
  s('kopf', null, [[0, 1.6415, 0.0818, 0.0048], [0.006, 1.6427, 0.0809, 0.0047], [0.0125, 1.6418, 0.0777, 0.0038], [0.0195, 1.6424, 0.072, 0.0026], [0.0243, 1.645, 0.0668, 0.0014]], { k: 0.0055, nur: 'w' }),
  s('kopf', null, [[0, 1.6311, 0.0808, 0.0059], [0.0112, 1.6322, 0.0773, 0.0048], [0.018, 1.6365, 0.0725, 0.0029], [0.023, 1.6424, 0.0672, 0.0013]], { k: 0.0055, nur: 'w' }),
  e('kopf', [0.0695, 1.687, -0.018], [0.005, 0.0205, 0.012], 0.008, { nur: 'w' }),
  e('kopf', [0.0712, 1.692, -0.023], [0.0052, 0.017, 0.0095], 0.008, { nur: 'w' }),
  e('kopf', [0.0295, 1.656, 0.0395], [0.0195, 0.027, 0.024], 0.03, { nur: 'w' }), // Wange
  s('kopf', null, [[0.0695, 1.695, -0.006, 0.0029], [0.074, 1.707, -0.015, 0.0033], [0.0775, 1.7055, -0.027, 0.0034], [0.077, 1.69, -0.0315, 0.0032], [0.0725, 1.6735, -0.0235, 0.0032], [0.0695, 1.665, -0.0135, 0.004]], { k: 0.004, nur: 'w' }),
  // Haare nach hinten zum hohen Dutt gebunden: So liegt nichts zwischen Kopf und Bank oder unter der Hantelstange
  e('kopf', [0, 1.729, -0.014], [0.0765, 0.083, 0.0965], 0.004, { nur: 'w', haar: true, linie: [[0, 1.768], [18, 1.766], [38, 1.752], [54, 1.727], [68, 1.706], [78, 1.69], [86, 1.697], [94, 1.71], [106, 1.708], [120, 1.684], [140, 1.66], [160, 1.645], [180, 1.638]] }),
  s('kopf', null, [[0, 1.785, -0.05, 0.03], [0, 1.806, -0.066, 0.024]], { k: 0.018, nur: 'w', haar: true, helm: false }),
  // Dutt: ein umeinander gelegter Zopf mit kleiner Mulde in der Mitte
  s('kopf', null, [...[0, 30, 60, 90, 120, 150, 180].map((g) => { const w = g * Math.PI / 180, r = 0.0205; return [r * Math.sin(w), 1.8235 + r * 0.55 * Math.cos(w), -0.0785 + r * 0.835 * Math.cos(w), 0.0155 + 0.0015 * Math.cos(2 * w)]; })], { k: 0.005, nur: 'w', haar: true, helm: false }),
  e('kopf', [0, 1.83, -0.0835], [0.0135, 0.0125, 0.0135], 0.006, { nur: 'w', haar: true, helm: false }),
  // Unter dem Fahrradhelm stattdessen ein tiefer Knoten im Nacken
  s('kopf', null, [[0, 1.675, -0.092, 0.02], [0, 1.668, -0.112, 0.021]], { k: 0.012, nur: 'w', haar: true, helm: true }),
  e('kopf', [0, 1.664, -0.121], [0.025, 0.026, 0.021], 0.006, { nur: 'w', haar: true, helm: true }),
  // ---------- Huefte und Gesaess ----------
  s('rumpf', 'gesaess', [[0.035, 0.99, -0.055, 0.02], [0.075, 0.945, -0.066, 0.048, 'halb'], [0.118, 0.9, -0.05, 0.045, 'halb'], [0.142, 0.83, -0.014, 0.018, 'ober']], { k: 0.026 }),
  s('rumpf', 'gesaess', [[0.032, 0.935, -0.052, 0.024], [0.068, 0.895, -0.066, 0.049, 'halb'], [0.105, 0.86, -0.05, 0.043, 'halb'], [0.132, 0.79, -0.014, 0.016, 'ober']], { k: 0.026 }),
  s('rumpf', 'gesaess', [[0.095, 1.02, -0.02, 0.014], [0.122, 0.98, -0.014, 0.028], [0.142, 0.92, -0.004, 0.014, 'ober']], { k: 0.034 }),
  e('halb', [0.088, 0.925, -0.03], [0.067, 0.1, 0.064], 0.05, { m: 'gesaess' }), // fuellt den Bogen zwischen den Straengen, sobald sich die Huefte beugt
  // ---------- Oberschenkel ----------
  s('ober', null, [[0.093, 0.9, 0, 0.066], [0.094, 0.72, 0, 0.058], [0.095, 0.5, 0, 0.044]], { k: 0.03 }),
  s('ober', 'quadrizeps', [[0.112, 0.94, 0.036, 0.014, 'rumpf'], [0.11, 0.86, 0.05, 0.026], [0.105, 0.73, 0.055, 0.034], [0.1, 0.62, 0.046, 0.026], [0.097, 0.55, 0.036, 0.015]], { teil: 'q1', k: 0.016 }),
  s('ober', 'quadrizeps', [[0.138, 0.88, 0.01, 0.02], [0.138, 0.75, 0.017, 0.036], [0.131, 0.64, 0.021, 0.034], [0.115, 0.55, 0.026, 0.018]], { teil: 'q2', k: 0.016 }),
  s('ober', 'quadrizeps', [[0.078, 0.77, 0.032, 0.014], [0.07, 0.67, 0.033, 0.026], [0.068, 0.598, 0.029, 0.029], [0.079, 0.54, 0.028, 0.017]], { teil: 'q3', k: 0.016 }),
  s('ober', 'adduktoren', [[0.036, 0.885, 0.012, 0.016, 'rumpf'], [0.055, 0.82, 0.014, 0.034], [0.068, 0.72, 0.012, 0.026], [0.074, 0.63, 0.006, 0.014]], { k: 0.026 }),
  s('ober', 'adduktoren', [[0.034, 0.87, -0.012, 0.02, 'rumpf'], [0.05, 0.79, -0.01, 0.037], [0.062, 0.68, -0.01, 0.026], [0.066, 0.58, -0.008, 0.014]], { k: 0.026 }),
  s('ober', 'beinbeuger', [[0.075, 0.87, -0.036, 0.018, 'rumpf'], [0.108, 0.745, -0.042, 0.036], [0.117, 0.63, -0.036, 0.028], [0.122, 0.5, -0.016, 0.014]], { teil: 'h1', k: 0.015 }),
  s('ober', 'beinbeuger', [[0.062, 0.87, -0.036, 0.018, 'rumpf'], [0.072, 0.745, -0.044, 0.036], [0.067, 0.63, -0.037, 0.027], [0.068, 0.5, -0.016, 0.014]], { teil: 'h2', k: 0.015 }),
  e('ober', [0.096, 0.51, 0.034], [0.026, 0.032, 0.018], 0.024),
  e('ober', [0.095, 0.505, -0.002], [0.053, 0.042, 0.044], 0.03),
  // ---------- Unterschenkel ----------
  s('unter', null, [[0.094, 0.47, 0.0, 0.046], [0.094, 0.36, 0.002, 0.041], [0.094, 0.22, 0.0, 0.032], [0.094, 0.09, -0.002, 0.03]], { k: 0.03 }),
  s('unter', 'waden', [[0.074, 0.49, -0.02, 0.016], [0.07, 0.41, -0.032, 0.035], [0.075, 0.33, -0.031, 0.031], [0.089, 0.22, -0.026, 0.014]], { teil: 'w1', k: 0.013 }),
  s('unter', 'waden', [[0.116, 0.49, -0.02, 0.016], [0.118, 0.415, -0.029, 0.033], [0.113, 0.34, -0.028, 0.028], [0.1, 0.24, -0.026, 0.014]], { teil: 'w2', k: 0.013 }),
  s('unter', null, [[0.094, 0.24, -0.028, 0.017], [0.095, 0.08, -0.034, 0.014]], { k: 0.022 }),
  s('unter', 'schienbein', [[0.112, 0.45, 0.012, 0.014], [0.111, 0.36, 0.019, 0.022], [0.103, 0.24, 0.016, 0.015], [0.095, 0.13, 0.012, 0.01]], { k: 0.016 }),
  // ---------- Fuss: Ferse, Knoechel, Spann, Laengsgewoelbe, Ballen und angedeutete Zehen ----------
  e('fuss', [0.094, 0.034, -0.036], [0.029, 0.036, 0.034], 0.03),
  s('fuss', null, [[0.094, 0.105, -0.004, 0.031], [0.094, 0.075, 0.002, 0.033], [0.094, 0.05, -0.012, 0.03]], { k: 0.03 }),
  s('fuss', null, [[0.095, 0.11, -0.036, 0.0125], [0.094, 0.06, -0.05, 0.016]], { k: 0.03 }),
  e('fuss', [0.125, 0.076, -0.008], [0.0105, 0.014, 0.012], 0.014),
  e('fuss', [0.0635, 0.085, 0.002], [0.0105, 0.014, 0.012], 0.014),
  s('fuss', null, [[0.093, 0.082, 0.014, 0.029], [0.092, 0.064, 0.045, 0.027], [0.094, 0.043, 0.085, 0.022], [0.098, 0.027, 0.12, 0.015]], { k: 0.026 }),
  s('fuss', null, [[0.112, 0.024, -0.02, 0.02], [0.121, 0.02, 0.05, 0.0185], [0.127, 0.0165, 0.112, 0.0155]], { k: 0.026 }),
  s('fuss', null, [[0.082, 0.046, 0.03, 0.02], [0.078, 0.034, 0.075, 0.019], [0.077, 0.0205, 0.125, 0.0195]], { k: 0.024 }),
  e('fuss', [0.101, 0.017, 0.118], [0.04, 0.0165, 0.032], 0.02),
  ...[[0.0775, 0.152, 0.0745, 0.186, 0.0145, 0.0125], [0.0965, 0.15, 0.0965, 0.187, 0.0105, 0.0088], [0.109, 0.146, 0.1105, 0.178, 0.01, 0.0083], [0.1205, 0.139, 0.123, 0.167, 0.0095, 0.0079], [0.131, 0.128, 0.1345, 0.152, 0.009, 0.0076]]
    .map(([x, z, x2, z2, r, r2]) => s('fuss', null, [[x, 0.017, z - 0.015, r], [x2, 0.0105, z2 - 0.006, r2]], { k: 0.007 })),
  // ---------- Schulter und Arm ----------
  s('arm', null, [[0.18, 1.435, -0.004, 0.046], [0.198, 1.3, 0, 0.038], [0.205, 1.165, 0, 0.036]], { k: 0.03 }),
  s('arm', 'schulter_vorne', [[0.142, 1.468, 0.014, 0.016, 'rumpf'], [0.18, 1.445, 0.024, 0.03], [0.199, 1.385, 0.019, 0.027], [0.205, 1.32, 0.006, 0.013]], { teil: 'd1', k: 0.015 }),
  s('arm', 'schulter_seite', [[0.168, 1.474, -0.008, 0.018, 'rumpf'], [0.2, 1.447, -0.004, 0.032], [0.209, 1.385, 0, 0.03], [0.208, 1.315, 0.002, 0.013]], { teil: 'd2', k: 0.015 }),
  s('arm', 'schulter_hinten', [[0.142, 1.464, -0.042, 0.016, 'rumpf'], [0.179, 1.44, -0.034, 0.029], [0.2, 1.38, -0.02, 0.027], [0.207, 1.32, -0.004, 0.013]], { teil: 'd3', k: 0.015 }),
  s('arm', 'bizeps', [[0.192, 1.39, 0.012, 0.014], [0.202, 1.305, 0.021, 0.03], [0.204, 1.235, 0.02, 0.0295], [0.205, 1.165, 0.012, 0.016]], { k: 0.013 }),
  s('arm', 'trizeps', [[0.205, 1.39, -0.014, 0.016], [0.216, 1.31, -0.018, 0.027], [0.214, 1.24, -0.017, 0.022], [0.207, 1.165, -0.014, 0.014]], { teil: 't1', k: 0.013 }),
  s('arm', 'trizeps', [[0.178, 1.39, -0.018, 0.018], [0.19, 1.31, -0.024, 0.029], [0.197, 1.24, -0.021, 0.024], [0.205, 1.165, -0.014, 0.014]], { teil: 't2', k: 0.013 }),
  s('hand', null, [[0.205, 1.155, 0, 0.037], [0.205, 1.05, 0, 0.031], [0.206, 0.91, 0, 0.023]], { k: 0.03 }),
  s('hand', 'unterarme', [[0.217, 1.195, 0.005, 0.013, 'arm'], [0.22, 1.11, 0.009, 0.026], [0.214, 1.03, 0.007, 0.019], [0.208, 0.94, 0.002, 0.012]], { teil: 'u1', k: 0.016 }),
  s('hand', 'unterarme', [[0.194, 1.165, 0.0, 0.014, 'arm'], [0.192, 1.09, 0.0, 0.027], [0.196, 1.0, 0.0, 0.019], [0.203, 0.93, 0.0, 0.012]], { teil: 'u2', k: 0.016 }),
  // Hand umschliesst einen Griff laengs z. form: faust oder flach (aufgestuetzt), die Haltung waehlt mit `flach`
  s('hand', null, [[0.2065, 0.925, 0, 0.021], [0.2095, 0.902, 0, 0.0205], [0.221, 0.88, 0, 0.02]], { k: 0.024, form: 'faust' }),
  e('hand', [0.231, 0.868, 0], [0.015, 0.036, 0.041], 0.02, { form: 'faust' }),
  ...[-0.031, -0.0105, 0.01, 0.0305].map((z) => s('hand', null, [[0.237, 0.848, z, 0.0115], [0.228, 0.822, z, 0.0112], [0.203, 0.814, z, 0.0106], [0.182, 0.83, z, 0.01], [0.18, 0.852, z, 0.0092]], { k: 0.006, form: 'faust' })),
  s('hand', null, [[0.225, 0.888, 0.03, 0.014], [0.204, 0.886, 0.046, 0.0122], [0.182, 0.868, 0.047, 0.011], [0.172, 0.85, 0.042, 0.0095]], { k: 0.01, form: 'faust' }),
  // Flache Hand: Finger nach unten, Handflaeche nach innen (-x), Daumen nach vorn
  s('hand', null, [[0.207, 0.925, 0, 0.021], [0.207, 0.89, 0, 0.019]], { k: 0.024, form: 'flach' }),
  e('hand', [0.207, 0.868, 0], [0.0145, 0.042, 0.041], 0.02, { form: 'flach' }),
  ...[[-0.032, 0.782], [-0.0112, 0.764], [0.0104, 0.758], [0.0318, 0.768]].map(([z, y]) => s('hand', null, [[0.207, 0.845, z * 0.95, 0.0112], [0.206, 0.808, z * 1.08, 0.0103], [0.203, y, z * 1.2, 0.0086]], { k: 0.006, form: 'flach' })),
  s('hand', null, [[0.207, 0.898, 0.024, 0.014], [0.204, 0.87, 0.052, 0.0118], [0.202, 0.84, 0.066, 0.0096]], { k: 0.012, form: 'flach' }),
  // Lockere Hand (Bewegungen aus dem Sport): die Finger sind leicht gebeugt und gefaechert, jeder etwas anders
  s('hand', null, [[0.207, 0.925, 0, 0.021], [0.208, 0.89, 0, 0.019]], { k: 0.024, form: 'locker' }),
  e('hand', [0.208, 0.868, 0], [0.0145, 0.04, 0.04], 0.02, { form: 'locker' }),
  ...[[-0.032, 0.792, 0.166, 1.45], [-0.0112, 0.773, 0.17, 1.2], [0.0104, 0.766, 0.176, 1.15], [0.0318, 0.772, 0.182, 1.3]].map(([z, y, x, w]) => s('hand', null, [[0.209, 0.846, z, 0.0112], [0.206, 0.818, z * (1 + (w - 1) * 0.45), 0.0104], [(0.206 + x) / 2 + 0.004, (0.818 + y) / 2, z * (1 + (w - 1) * 0.75), 0.0096], [x, y, z * w, 0.0085]], { k: 0.006, form: 'locker' })),
  s('hand', null, [[0.207, 0.9, 0.022, 0.0145], [0.197, 0.874, 0.047, 0.012], [0.186, 0.846, 0.058, 0.0098]], { k: 0.012, form: 'locker' }),
  // Geballte Faust ohne Griff (Boxen): die Finger sind ganz eingerollt, der Daumen liegt vorn darueber
  s('hand', null, [[0.206, 0.925, 0, 0.021], [0.207, 0.89, 0, 0.0205]], { k: 0.024, form: 'box' }),
  e('hand', [0.205, 0.868, 0], [0.019, 0.034, 0.041], 0.02, { form: 'box' }),
  ...[[-0.0305, 0.842, 0.0112], [-0.0103, 0.837, 0.0118], [0.0103, 0.8365, 0.0118], [0.0305, 0.84, 0.0115]].map(([z, y, r]) => s('hand', null, [[0.212, y + 0.014, z, r], [0.206, y, z, r], [0.183, y - 0.004, z * 0.97, r * 0.97], [0.171, y + 0.012, z * 0.95, r * 0.93], [0.174, y + 0.032, z * 0.94, r * 0.86]], { k: 0.0045, form: 'box' })),
  s('hand', null, [[0.206, 0.902, 0.022, 0.0155], [0.19, 0.876, 0.044, 0.0135], [0.168, 0.852, 0.036, 0.0118], [0.157, 0.846, 0.012, 0.0108]], { k: 0.006, form: 'box' }),
  // Pinzettengriff: Finger und Daumen gestreckt nach unten, dazwischen eine Scheibe (Mitte x 0.205, 4 cm dick)
  s('hand', null, [[0.207, 0.925, 0, 0.021], [0.212, 0.89, 0, 0.02]], { k: 0.024, form: 'zange' }),
  e('hand', [0.226, 0.872, 0], [0.016, 0.036, 0.041], 0.02, { form: 'zange' }),
  ...[[-0.032, 0.79], [-0.0112, 0.772], [0.0104, 0.768], [0.0318, 0.778]].map(([z, y]) => s('hand', null, [[0.236, 0.85, z * 0.95, 0.0112], [0.24, 0.815, z * 1.05, 0.0104], [0.236, y, z * 1.15, 0.0088]], { k: 0.006, form: 'zange' })),
  s('hand', null, [[0.208, 0.895, 0.018, 0.015], [0.184, 0.872, 0.02, 0.0135], [0.172, 0.838, 0.016, 0.0125], [0.174, 0.806, 0.012, 0.0105]], { k: 0.012, form: 'zange' }),
  // Hand um einen Fuss: die Handflaeche liegt an der Aussenkante, die Finger gehen ueber den Spann, der Daumen ueber die Sohle
  s('hand', null, [[0.207, 0.925, 0, 0.021], [0.209, 0.89, 0, 0.019]], { k: 0.024, form: 'umfasst' }),
  e('hand', [0.209, 0.868, 0], [0.0145, 0.04, 0.041], 0.02, { form: 'umfasst' }),
  ...[[-0.032, 0.146], [-0.0112, 0.134], [0.0104, 0.131], [0.0318, 0.138]].map(([z, x]) => { const y = -0.35 * z; return s('hand', null, [[0.211, 0.848, z * 0.95, 0.0112], [0.205, 0.825 + y * 0.6, z, 0.0108], [0.182, 0.811 + y, z * 1.03, 0.0102], [0.157, 0.803 + y, z * 1.05, 0.0095], [x, 0.806 + y, z * 1.05, 0.0086]], { k: 0.006, form: 'umfasst' }); }),
  s('hand', null, [[0.207, 0.905, 0.02, 0.0145], [0.191, 0.902, 0.039, 0.0128], [0.168, 0.894, 0.045, 0.0116], [0.149, 0.888, 0.044, 0.0098]], { k: 0.01, form: 'umfasst' }),
];
waehle('m');
export const GRUPPE = { rumpf: 0, halb: 0, kopf: 0, ober: 1, unter: 1, fuss: 1, arm: 2, hand: 2 };
