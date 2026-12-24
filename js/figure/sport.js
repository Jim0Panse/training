// Bewegungen aus dem Sport, zerlegt in Phasen. Jede Datei in js/figure/sport/ beschreibt eine Bewegung als Reihe von
// Schluesselhaltungen (k ist die Zeit in Sekunden, in echtem Tempo) und sagt je Phase, wie stark welcher Muskel arbeitet.
//
// Anders als bei den Uebungen (sprung.js) stehen die Arme als Richtungen am Brustkorb: Oberarm o, Unterarm u und, mit
// Schlaeger, dessen Richtung g. So bleibt der Arm auch bei gedrehtem Rumpf in den Grenzen der Gelenke.
import { add, sub, mul, mix, dot, cross, norm, len, clamp, smooth, schluessel, ik, toWorld } from './mathe.js';
import { Mesh } from './formen.js';
import { J, L } from './koerper.js';
import { KARTE } from './anatomie.js';
import { figur, amKoerper, rumpfLage, ballen, beine, kippe, lage, Y } from './haltung.js';
import { mitRuhe } from './rumpf.js';

export const BODEN = -0.03; // Fuss am Boden, wie in sprung.js
const LANG = 0.8525, HOCHGEZOGEN = 20, GRAD = Math.PI / 180;
export const spiegelx = (v) => [-v[0], v[1], v[2]];

/** Alles, was eine Haltung haben kann. Fehlt etwas, gilt es aus der Haltung davor weiter.
 *  h: Huefte [Hoehe, nach vorn, zur linken Seite], w: Rumpf (90 = aufrecht), wende: Koerper nach links gedreht, dreh: Brustkorb gegen das Becken nach links,
 *  kipp und neige: zur linken Seite geneigt (ganz, nur der Brustkorb), beuge: Ruecken gerundet, kopf: [nicken, nach links drehen, zur linken Schulter neigen]
 *  li, re: Fuss [zur Seite, Hoehe, Ferse nach vorn, Ferse angehoben, Spitze nach aussen gedreht (Grad)]; kl, kr: wohin das Knie zusaetzlich zeigt
 *  rolle: Salto um die Huefte, rueckwaerts (Grad)
 *  al, ar: Arm [Oberarm, Unterarm, Faust: Schlaeger oder Daumen, offene Hand: Handruecken] als Richtungen am Brustkorb; rechts ist x positiv = nach rechts */
export const STAND = {
  h: [0.9, 0, 0], w: 88, wende: 0, dreh: 0, kipp: 0, neige: 0, beuge: 0, kopf: [0, 0, 0],
  li: [0.13, BODEN, 0, 0, 7], re: [0.13, BODEN, 0, 0, 7], kl: [0, 0, 0], kr: [0, 0, 0],
  al: [[0.2, -1, 0.05], [0.1, -1, 0.3]], ar: [[0.2, -1, 0.05], [0.1, -1, 0.3]], rolle: 0,
};
const REICHT = 0.605; // so weit reicht die Faust von der Schulter
const DAUMEN = [-0.3, 0.3, 1], RUECKEN = [1, 0.1, 0];

/** Bein zum Fuss. Der Fuss darf nach aussen gedreht sein; in der Luft haengt er locker */
export function bein(hw, [x, y, z, w, aus = 7], k = [0, 0, 0], { unten = 0, starr = false } = {}) {
  const D = [Math.sin(aus * GRAD), 0, Math.cos(aus * GRAD)], h = Math.max(unten, y), p = w < 0 || starr ? w : w * smooth(0, 0.05, h - unten), frei = starr ? 0 : smooth(0.03, 0.14, h - unten), vorn = add(add(D, [0, 0.05, 0]), k);
  const setze = (mehr) => { const g = (p + mehr) * GRAD, c = Math.cos(g), s = Math.sin(g); return ballen(add([x, h + 0.018, z], mul(D, J.zehen[2])), add(mul(Y, c), mul(D, s)), add(mul(D, c), [0, -s, 0]), w - p); };
  let f = setze(0);
  for (let i = 0, mehr = 0; i < 4 && frei; i++) {
    const b = ik(hw, f.knoechel, L.oberschenkel, L.unterschenkel, vorn), zu = Math.asin(clamp(dot(f.fuss.Z, norm(sub(b.mid, b.end))), -1, 1)) / GRAD - HOCHGEZOGEN;
    if (zu < 0.2 && mehr === 0) break;
    mehr = Math.max(0, frei * (mehr + zu)); f = setze(mehr);
  }
  const d = sub(f.knoechel, hw), l = len(d);
  if (l > LANG) { const v = mul(d, LANG / l - 1), um = (q) => ({ ...q, o: add(q.o, v) }); f = { knoechel: add(f.knoechel, v), fuss: um(f.fuss), zehen: um(f.zehen) }; }
  return { ...f, vorn };
}

/** Schultergelenk, wenn der Oberarm in die Richtung o (am Brustkorb) zeigt: ueber Kopf geht es mit nach oben */
const schulter = (o) => { const h = smooth(-0.1, 1, norm(o)[1]); return add(J.schulter, [-0.014 * h, 0.045 * h, 0]); };
/** Arm aus Richtungen am Brustkorb b (amKoerper). faust: haelt etwas, sonst die offene Hand. schraeg: so weit (Grad) liegt der Griff schraeg in der Hand */
export function arm(b, [o, u, g], { faust = false, schraeg = 0 } = {}) {
  g = g || (faust ? DAUMEN : RUECKEN);
  const O = norm(b.v(norm(o))), U = norm(b.v(norm(u))), S = b.p(schulter(o)), E = add(S, mul(O, L.oberarm)), W = add(E, mul(U, 0.23));
  const pol = add(mul(sub(E, mul(add(S, W), 0.5)), 8), b.v([0.12, -0.25, -0.3]));
  if (!faust) return { ort: W, oben: b.v(g), finger: U, pol };
  const G = norm(b.v(norm(g))), quer = norm(sub(G, mul(U, dot(G, U)))), c = Math.cos(schraeg * GRAD), s = Math.sin(schraeg * GRAD);
  // Der Schlaeger zeigt nach G, die Faust steht um schraeg steiler zum Unterarm: so bleibt das Handgelenk fast gerade
  return { gelenk: W, achse: norm(add(mul(G, c), mul(norm(sub(quer, mul(G, dot(quer, G)))), s))), pol, fest: true };
}
/** Ort und Richtungen eines Geraets in der Faust. p: Haltung (rechts: pose.re), gerichtet wie der Schlaeger in geraete.js: y = Stiel, z = Schlagflaeche */
export function inHand(p, re, schraeg = 0) {
  const g = re ? p.re.griff : p.griff, q = add(g.o, [0, 1, 2].map((i) => [g.X, g.Y, g.Z].reduce((s, a, n) => s + a[i] * (J.faust[n] - g.j[n]), 0))), c = Math.cos(schraeg * GRAD), s = Math.sin(schraeg * GRAD);
  const m = re ? spiegelx : (v) => v, y = norm(m(sub(mul(g.Z, c), mul(g.Y, s)))), z = norm(m(mul(g.X, -1)));
  return { o: m(q), y, z, x: cross(y, z) };
}
export const matrix = ({ o, x, y, z }) => lage(x, y, z, o);
/** Punkt am Geraet in der Welt */
export const amGeraet = (g, [a, b, c]) => add(add(g.o, mul(g.x, a)), add(mul(g.y, b), mul(g.z, c)));
/** Teil verschwinden lassen */
export const WEG = [0.001, 0, 0, 0, 0, 0.001, 0, 0, 0, 0, 0.001, 0, 0, -1, 0, 1];
export const bei = (o, s = 1) => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, ...o, 1];
/** Rollende oder fliegende Kugel: um die Achse a gedreht (Grad) */
export function rollt(o, a, grad) {
  const w = grad * GRAD, c = Math.cos(w), s = Math.sin(w), n = norm(a), d = (v) => add(add(mul(v, c), mul(cross(n, v), s)), mul(n, dot(n, v) * (1 - c)));
  return lage(d([1, 0, 0]), d([0, 1, 0]), d([0, 0, 1]), o);
}
const m3 = (a, b, v) => a.map((q, i) => mix(q, b[i], v));
/** Zwei Angaben fuer denselben Arm mischen (beide offene Hand oder beide Faust): v = 0 ist a, 1 ist b */
export const mischArm = (a, b, v) => (v <= 0 ? a : v >= 1 ? b : { ...a, ...Object.fromEntries(['ort', 'oben', 'finger', 'pol', 'griff', 'gelenk', 'achse'].filter((n) => a[n]).map((n) => [n, m3(a[n], b[n], v)])) });
/** Offene Hand an einem Ball. B: Mitte, r: Radius, n: von der Hand zum Ball, f: Richtung der Finger, pol: Ellbogen. re: Angaben in der Welt, Ergebnis gespiegelt wie bei armRe */
export function amBall(B, r, n, f, pol, re) {
  const N = norm(n), F = norm(sub(f, mul(N, dot(f, N)))), o = add(B, sub(mul(N, -(r + 0.02)), mul(F, 0.085))), s = re ? spiegelx : (v) => v;
  return { ort: s(o), oben: s(mul(N, -1)), finger: s(F), pol: s(mul(pol, 6)) };
}
/** Ball in der offenen Hand: vor der Handflaeche */
export function inFlacher(p, re, r) { const g = re ? p.re.griff : p.griff, o = add(g.o, add(mul(g.Y, -0.1), mul(g.X, -(r + 0.018)))); return re ? spiegelx(o) : o; }
/** Beide Haende an einem Stiel. p: Mitte der oberen Hand, d: Richtung des Stiels, weg: Abstand der unteren Hand. oben: 'l' oder 'r' */
export function amStiel(p, d, weg, { oben = 'l', pl = [0.6, -1, -0.2], pr = [0.6, -1, -0.2], b: brust } = {}) {
  const D = norm(d);
  // Mit dem Brustkorb b rueckt der Stiel so weit heran, dass beide Arme ihn erreichen
  if (brust) for (let i = 0, S = [brust.p(J.schulter), spiegelx(brust.re.p(J.schulter))]; i < 6; i++) for (const [n, s] of [[oben === 'l' ? 0 : 1, 0], [oben === 'l' ? 1 : 0, weg]]) { const v = sub(S[n], add(p, mul(D, s))), l = len(v); if (l > REICHT) p = add(p, mul(v, 1 - REICHT / l)); }
  const a = p, b = add(p, mul(D, weg)), [L_, R_] = oben === 'l' ? [a, b] : [b, a];
  return { arm: { griff: L_, achse: D, pol: mul(pl, 4), fest: true, genau: true }, armRe: { griff: spiegelx(R_), achse: spiegelx(D), pol: mul(pr, 4), fest: true, genau: true } };
}
/** Lage eines Stiels in der Welt: y zeigt von p weg, z (Schlagflaeche) moeglichst nach vorn */
export function stiel(p, d, vorn = [0, 0, 1]) { const y = norm(d), z = norm(sub(vorn, mul(y, dot(vorn, y)))); return { o: p, y, z, x: cross(y, z) }; }
/** Tretendes Bein: Richtungen von Ober- und Unterschenkel und des Knies in der Welt der jeweiligen Seite, v: 0 = Fuss aus li/re, 1 = Tritt. streck: Fuss gestreckt */
export function tritt(hw, stand, { o, u, k, streck = 50 }, v) {
  if (v <= 0) return stand;
  const q = beine(hw, { ober: o, unter: u, vorn: k, streck }), kn = add(add(hw, mul(norm(o), L.oberschenkel)), mul(norm(u), L.unterschenkel)), a = stand.fuss, b = q.fuss;
  const P = m3(stand.knoechel, kn, v), y = norm(m3(a.Y, b.Y, v)), z0 = m3(a.Z, b.Z, v), z = norm(sub(z0, mul(y, dot(z0, y))));
  return { knoechel: P, vorn: m3(norm(stand.vorn), norm(k), v), fuss: { X: cross(y, z), Y: y, Z: z, j: J.knoechel, o: P } };
}

/** Flugbahn aus Stuecken [von, bis, Start, Ziel, Bogenhoehe]; ausserhalb null */
export function flug(t, stuecke) {
  for (const [a, b, p, q, h = 0] of stuecke) if (t >= a && t <= b) { const u = (t - a) / (b - a); return add(add(mul(p, 1 - u), mul(q, u)), [0, 4 * h * u * (1 - u), 0]); }
  return null;
}

const DT = 0.005; // Schritt der Tabellen fuer ruhige Haende (Sekunden)
const winkel = (v, d, r) => Math.atan2(dot(v, cross(d, r)), dot(v, r)), nah = (w, alt) => w - 2 * Math.PI * Math.round((w - alt) / (2 * Math.PI));
/** Bezugsrichtung quer zu d(t), die sich nie um d dreht: r(t). Dagegen lassen sich Drehungen um d messen, auch wenn d durch jede Richtung geht */
function mitlauf(d, T) {
  const l = [], quer = (r, D) => norm(sub(r, mul(D, dot(r, D))));
  for (let i = 0, r = Math.abs(d(0)[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; i <= Math.ceil(T / DT); i++) l.push(r = quer(r, d(Math.min(T, i * DT))));
  return (t, D) => quer(l[Math.max(0, Math.min(l.length - 1, Math.floor(t / DT)))], D);
}
/** Griffrichtung einer Faust zwischen den Schluesselhaltungen: Drehung um den Unterarm und Neigung zu ihm werden als Winkel gemischt.
 *  Als Richtung gemischt, wuerde ein Schlaeger zucken, sobald Griff und Unterarm fast gleich zeigen */
function ruhigerGriff(los, zeiten, feld) {
  const U = (t) => norm(los(t)[feld][1]), r = mitlauf(U, zeiten[zeiten.length - 1]);
  let alt = 0;
  const w = schluessel(zeiten.map((t) => { const u = U(t), g = norm(los(t)[feld][2]); alt = nah(winkel(g, u, r(t, u)), alt); return [t, { d: alt, n: Math.acos(Math.max(-1, Math.min(1, dot(g, u)))) }]; }));
  return (t) => { const u = U(t), q = r(t, u), { d, n } = w(t); return add(mul(u, Math.cos(n)), mul(add(mul(q, Math.cos(d)), mul(cross(u, q), Math.sin(d))), Math.sin(n))); };
}
/** Beide Haende an einem Stiel (genau): zeigt er kurz in Richtung des Unterarms, wuerde die Hand um ihn herumspringen. Die Drehung wird ueber die
 *  Nachbarn geglaettet; Augenblicke, in denen der Unterarm klar quer zum Stiel steht, zaehlen mehr. holen(t): { z: Stiel, y: Hand, u: Unterarm } */
function ruhigeHand(holen, T) {
  const n = Math.ceil(T / DT), l = Array.from({ length: n + 1 }, (_, i) => holen(Math.min(T, i * DT))), r = mitlauf((t) => l[Math.round(t / DT)]?.z || l[n].z, T), B = 24;
  let alt = 0;
  const w = l.map((a, i) => (alt = nah(winkel(a.y, a.z, r(i * DT, a.z)), alt))), g = l.map((a) => Math.max(0.002, 1 - dot(a.u, a.z) ** 2) ** 2);
  const s = w.map((_, i) => { let a = 0, b = 0; for (let j = Math.max(0, i - B); j <= Math.min(n, i + B); j++) { const k = g[j] * Math.exp(-(((j - i) / 11) ** 2)); a += k * w[j]; b += k; } return a / b; });
  return (t, z) => { const i = Math.max(0, Math.min(n - 1, Math.floor(t / DT))), d = mix(s[i], s[i + 1], Math.max(0, Math.min(1, t / DT - i))), q = r(t, z); return add(mul(q, Math.cos(d)), mul(cross(z, q), Math.sin(d))); };
}

/** Schluesselhaltungen -> { bei(t), pose(t) }. arme(s, b, t): eigene Angaben fuer figur(), z. B. beide Haende an einem Schlaeger */
export function haltungen(liste, { faust = [false, false], schraeg = [0, 0], arme, starr, unten = () => [0, 0] } = {}) {
  const drei = (a, f) => (a[2] ? a : [a[0], a[1], f ? DAUMEN : RUECKEN]), voll = (h) => ({ ...h, ...(h.al ? { al: drei(h.al, faust[0]) } : {}), ...(h.ar ? { ar: drei(h.ar, faust[1]) } : {}) });
  const roh = typeof liste === 'function' ? liste : schluessel([[liste[0][0], voll({ ...STAND, ...liste[0][1] })], ...liste.slice(1).map(([t, h]) => [t, voll(h)])]);
  const zeiten = Array.isArray(liste) ? liste.map(([t]) => t) : null, griffe = ['al', 'ar'].map((f, i) => (zeiten && faust[i] && !arme ? ruhigerGriff(roh, zeiten, f) : null));
  const los = (t) => { const s = roh(t); return griffe[0] || griffe[1] ? { ...s, ...(griffe[0] ? { al: [s.al[0], s.al[1], griffe[0](t)] } : {}), ...(griffe[1] ? { ar: [s.ar[0], s.ar[1], griffe[1](t)] } : {}) } : s; };
  let haende = null;
  const pose = (t) => {
    if (!arme || !zeiten) return haltung(t);
    if (!haende) {
      const p = arme(roh(0), amKoerper(rumpfLage({ huefte: [0, 1, 0], rumpf: 90 }).rumpf), 0, amKoerper(rumpfLage({ huefte: [0, 1, 0], rumpf: 90 }).becken)), T = zeiten[zeiten.length - 1];
      const holen = (q) => (t) => { const s = q(haltung(t)); return { z: s.griff.Z, y: s.griff.Y, u: s.hand.Y }; };
      haende = [p.arm?.genau ? ruhigeHand(holen((p) => p), T) : null, p.armRe?.genau ? ruhigeHand(holen((p) => p.re), T) : null];
    }
    return haltung(t, haende);
  };
  const haltung = (t, [hl, hr] = []) => {
    const s = los(t), o = { ...s, huefte: [s.h[2] || 0, s.h[0], s.h[1]], rumpf: s.w }, l = rumpfLage(o), b = amKoerper(l.rumpf), hw = amKoerper(l.becken), [ul, ur] = unten(t);
    const p = figur({
      ...o, einseitig: false, kopf: { nick: s.kopf[0], dreh: s.kopf[1], neige: s.kopf[2] },
      bein: bein(hw.p(J.huefte), s.li, s.kl, { starr, unten: ul }), beinRe: bein(hw.re.p(J.huefte), s.re, s.kr, { starr, unten: ur }),
      arm: arm(b, s.al, { faust: faust[0], schraeg: schraeg[0] }), armRe: arm(b.re, s.ar, { faust: faust[1], schraeg: schraeg[1] }),
      ...(arme ? mitHand(arme(s, b, t, hw), t, hl, hr) : {}),
    });
    if (!s.rolle) return p;
    const w = -s.rolle * GRAD, c = Math.cos(w), n = Math.sin(w), H = o.huefte, d = (v) => [v[0], v[1] * c - v[2] * n, v[1] * n + v[2] * c];
    return kippe(p, [[1, 0, 0], d([0, 1, 0]), d([0, 0, 1])], sub(H, d(H)));
  };
  const mitHand = (a, t, hl, hr) => ({ ...a, ...(hl ? { arm: { ...a.arm, quer: hl(t, norm(a.arm.achse)) } } : {}), ...(hr ? { armRe: { ...a.armRe, quer: hr(t, norm(a.armRe.achse)) } } : {}) });
  // Wie weit die Haende von dem Ort weg sind, an dem sie zugreifen sollen (fuer figure-sheet.js)
  const pruefe = (t) => {
    if (!arme) return 0;
    const s = los(t), o = { ...s, huefte: [s.h[2] || 0, s.h[0], s.h[1]], rumpf: s.w }, l = rumpfLage(o), a = arme(s, amKoerper(l.rumpf), t, amKoerper(l.becken)), p = pose(t);
    return Math.max(...[[a.arm, p.griff], [a.armRe, p.re.griff]].map(([w, g]) => (!w ? 0 : w.griff ? len(sub(toWorld(g, J.faust), w.griff)) : w.ort ? len(sub(g.o, w.ort)) : 0)));
  };
  return { bei: los, pose, pruefe };
}

/** Belastung je Muskel ueber die Zeit: [links 19, rechts 19], an den Grenzen der Phasen gehen die Werte ineinander ueber */
function belastung(phasen, T, schnitt) {
  const reihe = (l) => { const v = new Float32Array(38); for (const [m, w] of Object.entries(l)) { const i = KARTE.indexOf(m); if (i < 0) throw new Error(`Muskel ${m}`); const [a, b] = Array.isArray(w) ? w : [w, w]; v[i] = a; v[i + 19] = b; } return v; };
  const n = phasen.length, W = phasen.map((p) => reihe(p.last)), ab = phasen.map((p) => p.ab), lang = ab.map((a, i) => (i < n - 1 ? ab[i + 1] : T + ab[0]) - a);
  return {
    phase: (t) => { let i = n - 1; for (let j = 0; j < n; j++) if (t >= ab[j]) i = j; return t < ab[0] ? (schnitt ? 0 : n - 1) : i; },
    last(t) {
      const i = this.phase(t), u = t - ab[i] + (t < ab[i] && !schnitt ? T : 0), vor = schnitt && !i ? 0 : (i + n - 1) % n, nach = schnitt && i === n - 1 ? i : (i + 1) % n, r = (a, b) => Math.min(0.14, a * 0.35, b * 0.35), a = r(lang[i], lang[vor]), e = r(lang[i], lang[nach]);
      const x = 0.5 - 0.5 * smooth(0, a, u), y = 0.5 * smooth(lang[i] - e, lang[i], u); // an der Grenze haelftig gemischt
      return W[i].map((v, j) => v * (1 - x - y) + W[vor][j] * x + W[nach][j] * y);
    },
  };
}

/**
 * Eine Bewegung: { T, pose, bewegt, geraet (Mesh => fest), teile, phasen, kamera, ruhe, spur, wasser, schnitt, tempo }.
 * phasen: [{ id, ab, titel, text, last: { Muskel: Staerke 0 bis 1 oder [links, rechts] }, uebungen: [IDs, die genau das trainieren] }]
 * tempo: so schnell laeuft die Bewegung im ersten Durchgang (1 = echt), zeitlupe: im zweiten
 */
export function bewegung({ T, pose, pruefe, bewegt = () => [], geraet, teile = () => [], phasen, kamera, ruhe, spur, wasser, schnitt, tempo = 1, zeitlupe = 0.28, name, ausruestung, id }) {
  const B = belastung(phasen, T, schnitt);
  return {
    id, pruefe, NAME: name, GERAET: ausruestung, DAUER: T, TEMPO: tempo, ZEITLUPE: zeitlupe, ZIELE: 'karte', PHASEN: phasen, SCHNITT: !!schnitt, WASSER: wasser, SPUR: spur, ...mitRuhe(pose, { hueft: 28, knie: 34, heb: 70, ...ruhe }),
    ablauf: (t) => { t = ((t % T) + T) % T; return { t, k: t, act: [0, 0, 0], kurz: [0, 0, 0], last: B.last(t), phase: B.phase(t), anteil: t / T, ...(schnitt && t > T - 0.08 ? { weg: true } : {}) }; },
    phasenLast: (i) => { const p = phasen[i], v = B.last(p.ab + ((i < phasen.length - 1 ? phasen[i + 1].ab : T) - p.ab) / 2); return v; },
    bewegt: (t) => bewegt(Math.max(0, t)), geraet: () => { const m = new Mesh(); if (geraet) geraet(m); return { fest: m.done(), teile: teile().map((q) => q.done()) }; },
    // Das Licht steht auf der Seite der Kamera, sonst sieht man die Figur nur im Schatten
    KAMERA: { schwenk: 11, fov: 24, az: 34, el: 7, ziel: [0, 1.05, 0], breite: 2.4, hoehe: 2.5, ...(Math.cos((kamera?.az ?? 34) * GRAD) < -0.1 ? { sonne: [-0.62, 1, 0.22] } : {}), ...kamera },
  };
}
export { mix, smooth };
