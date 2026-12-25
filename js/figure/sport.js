// Bewegungen aus dem Sport, zerlegt in Phasen. Jede Datei in js/figure/sport/ beschreibt eine Bewegung als Reihe von
// Schluesselhaltungen (k ist die Zeit in Sekunden, in echtem Tempo) und sagt je Phase, wie stark welcher Muskel arbeitet.
//
// Anders als bei den Uebungen (sprung.js) stehen die Arme als Richtungen am Brustkorb: Oberarm o, Unterarm u und, mit
// Schlaeger, dessen Richtung g. So bleibt der Arm auch bei gedrehtem Rumpf in den Grenzen der Gelenke.
import { add, sub, mul, mix, dot, cross, norm, len, clamp, smooth, schluessel, ik, weichStrecken, toWorld } from './mathe.js';
import { Mesh } from './formen.js';
import { J, L } from './koerper.js';
import { KARTE } from './anatomie.js';
import { figur, amKoerper, rumpfLage, ballen, beine, arme as armKnochen, kippe, lage, blatt, Y } from './haltung.js';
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
const REICHT = 0.55; // so weit reicht die Faust von der Schulter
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
  const d = sub(f.knoechel, hw), l = len(d), kurz = weichStrecken(l, 0.822, LANG - 0.001);
  if (l > kurz) { const v = mul(d, kurz / l - 1), um = (q) => ({ ...q, o: add(q.o, v) }); f = { knoechel: add(f.knoechel, v), fuss: um(f.fuss), zehen: um(f.zehen) }; }
  return { ...f, vorn };
}

/** Schultergelenk, wenn der Oberarm in die Richtung o (am Brustkorb) zeigt: ueber Kopf geht es mit nach oben */
const schulter = (o) => add(J.schulter, blatt(norm(o)[1], norm(o)[2]));
/** Arm aus Richtungen am Brustkorb b (amKoerper). faust: haelt etwas, sonst die offene Hand. schraeg: so weit (Grad) liegt der Griff schraeg in der Hand */
export function arm(b, [o, u, g], { faust = false, schraeg = 0, stets = false } = {}) {
  g = g || (faust ? DAUMEN : RUECKEN);
  const O = norm(b.v(norm(o))), U = norm(b.v(norm(u))), S = b.p(schulter(o)), E = add(S, mul(O, L.oberarm)), W = add(E, mul(U, 0.23));
  const pol = add(mul(sub(E, mul(add(S, W), 0.5)), 8), b.v([0.12, -0.25, -0.3]));
  if (!faust) return { ort: W, oben: b.v(g), finger: U, pol, blatt: true, form: 'locker' };
  const G = norm(b.v(norm(g))), quer = norm(sub(G, mul(U, dot(G, U)))), c = Math.cos(schraeg * GRAD), s = Math.sin(schraeg * GRAD) * (stets && dot(G, U) < 0 ? -1 : 1);
  // Der Schlaeger zeigt nach G, die Faust steht um schraeg steiler zum Unterarm: so bleibt das Handgelenk fast gerade. stets: auch dann zur selben Seite, wenn er ueber die Senkrechte hinausgeht
  return { gelenk: W, achse: norm(add(mul(G, c), mul(norm(sub(quer, mul(G, dot(quer, G)))), s))), pol, fest: true, blatt: true };
}
/** Ort und Richtungen eines Geraets in der Faust. p: Haltung (rechts: pose.re), gerichtet wie der Schlaeger in geraete.js: y = Stiel, z = Schlagflaeche */
export function inHand(p, re, schraeg = 0) {
  const g = re ? p.re.griff : p.griff, q = add(g.o, [0, 1, 2].map((i) => [g.X, g.Y, g.Z].reduce((s, a, n) => s + a[i] * (J.faust[n] - g.j[n]), 0))), c = Math.cos(schraeg * GRAD), s = Math.sin(schraeg * GRAD);
  const m = re ? spiegelx : (v) => v, Z = g.stab || g.Z, q0 = cross(Z, g.X), y = norm(m(sub(mul(Z, c), mul(q0, s)))), z = norm(m(mul(g.X, -1)));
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
  return { ort: s(o), oben: s(mul(N, -1)), finger: s(F), pol: s(mul(pol, 6)), blatt: true, form: 'locker' };
}
/** Ball in der offenen Hand: vor der Handflaeche */
export function inFlacher(p, re, r) { const g = re ? p.re.griff : p.griff, o = add(g.o, add(mul(g.Y, -0.1), mul(g.X, -(r + 0.018)))); return re ? spiegelx(o) : o; }
/** Beide Haende an einem Stiel. p: Mitte der oberen Hand, d: Richtung des Stiels, weg: Abstand der unteren Hand. oben: 'l' oder 'r'.
 *  schief: so weit (Grad) darf der Stiel schraeg durch die Finger laufen, wie beim Golfschlaeger */
export function amStiel(p, d, weg, { oben = 'l', pl = [0.6, -1, -0.2], pr = [0.6, -1, -0.2], b: brust, schief = 14 } = {}) {
  const D = norm(d);
  // Mit dem Brustkorb b rueckt der Stiel so weit heran, dass beide Arme ihn erreichen
  const vorn = brust && brust.v([0, 0, 1]), hoch = brust && brust.v([0, 1, 0]), schulterZu = (b, z) => { const d = norm(sub(z, b.p(J.schulter))); return b.p(add(J.schulter, blatt(dot(d, hoch), dot(d, vorn)))); };
  if (brust) for (let i = 0, S = [schulterZu(brust, p), spiegelx(schulterZu({ p: brust.re.p }, spiegelx(p)))]; i < 14; i++) for (const [n, s] of [[oben === 'l' ? 0 : 1, 0], [oben === 'l' ? 1 : 0, weg]]) { const v = sub(S[n], add(p, mul(D, s))), l = len(v); if (l > REICHT) p = add(p, mul(v, 1 - REICHT / l)); }
  const a = p, b = add(p, mul(D, weg)), [L_, R_] = oben === 'l' ? [a, b] : [b, a];
  return { arm: { griff: L_, achse: D, pol: mul(pl, 4), fest: true, genau: true, blatt: true, schief }, armRe: { griff: spiegelx(R_), achse: spiegelx(D), pol: mul(pr, 4), fest: true, genau: true, blatt: true, schief } };
}
/** Lage eines Stiels in der Welt: y zeigt von p weg, z (Schlagflaeche) moeglichst nach vorn */
export function stiel(p, d, vorn = [0, 0, 1]) { const y = norm(d), z = norm(sub(vorn, mul(y, dot(vorn, y)))); return { o: p, y, z, x: cross(y, z) }; }
/** Tretendes Bein: Richtungen von Ober- und Unterschenkel und des Knies in der Welt der jeweiligen Seite, v: 0 = Fuss aus li/re, 1 = Tritt. streck: Fuss gestreckt */
export function tritt(hw, stand, { o, u, k, streck = 50 }, v) {
  if (v <= 0) return stand;
  const knie = add(hw, mul(norm(o), L.oberschenkel)), kn = add(knie, mul(norm(u), L.unterschenkel)), d = norm(sub(kn, hw)), aus = sub(sub(knie, hw), mul(d, dot(sub(knie, hw), d)));
  // Das Knie ist ein Scharnier: gebeugt zeigt es dahin, wo es im Raum steht, nur fast gestreckt sagt k die Richtung an
  const vorn = add(mul(aus, 1 / 0.12), mul(norm(sub(k, mul(d, dot(k, d)))), 1 - smooth(0.03, 0.14, len(aus)))), P = m3(stand.knoechel, kn, v), pol = m3(norm(stand.vorn), norm(vorn), v);
  const s = beine(hw, { knoechel: P, vorn: pol }).unter, w = streck * GRAD, a = stand.fuss, b = { Y: add(mul(s.Y, Math.cos(w)), mul(s.Z, Math.sin(w))), Z: add(mul(s.Z, Math.cos(w)), mul(s.Y, -Math.sin(w))) };
  const y = norm(m3(a.Y, b.Y, v)), z0 = m3(a.Z, b.Z, v), z = norm(sub(z0, mul(y, dot(z0, y))));
  return { knoechel: P, vorn: pol, fuss: { X: cross(y, z), Y: y, Z: z, j: J.knoechel, o: P } };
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
  const n = Math.ceil(T / DT), l = Array.from({ length: n + 1 }, (_, i) => holen(Math.min(T, i * DT))), r = mitlauf((t) => l[Math.round(t / DT)]?.z || l[n].z, T), B = 52;
  let alt = 0;
  const w = l.map((a, i) => (alt = nah(winkel(a.y, a.z, r(i * DT, a.z)), alt))), g = l.map((a) => Math.max(0.002, 1 - dot(a.u, a.z) ** 2) ** 2);
  const s = w.map((_, i) => { let a = 0, b = 0; for (let j = Math.max(0, i - B); j <= Math.min(n, i + B); j++) { const k = g[j] * Math.exp(-(((j - i) / 22) ** 2)); a += k * w[j]; b += k; } return a / b; });
  return (t, z) => { const i = Math.max(0, Math.min(n - 1, Math.floor(t / DT))), d = mix(s[i], s[i + 1], Math.max(0, Math.min(1, t / DT - i))), q = r(t, z); return add(mul(q, Math.cos(d)), mul(cross(z, q), Math.sin(d))); };
}
/** Drehung der Hand gegen den Oberarm, ueber die Zeit fortlaufend gezaehlt und geglaettet: der Unterarm macht davon die Haelfte mit */
function drall(holen, T) {
  const n = Math.ceil(T / DT); let alt = 0;
  const w = Array.from({ length: n + 1 }, (_, i) => { const s = holen(Math.min(T, i * DT)), u = s.hand.Y; return (alt = nah(winkel(s.griff.Z, u, cross(s.arm.X, u)), alt)); }), m = 2 * Math.PI * Math.round(w.reduce((a, b) => a + b, 0) / w.length / (2 * Math.PI));
  const g = w.map((_, i) => { let a = 0, b = 0; for (let j = Math.max(0, i - 15); j <= Math.min(n, i + 15); j++) { const k = Math.exp(-(((j - i) / 7) ** 2)); a += k * w[j]; b += k; } return a / b - m; });
  return (t) => { const i = Math.max(0, Math.min(n - 1, Math.floor(t / DT))); return mix(g[i], g[i + 1], clamp(t / DT - i)); };
}

/** Beide Haende an einem Stiel: der Ellbogen weicht zur Seite aus, bevor sich der Unterarm weiter verdreht oder das Handgelenk weiter knickt, als es ein Mensch
 *  kann. kosten(t, g): wie schlecht ein um g Grad geschwenkter Ellbogen waere. Gesucht ist der ruhigste gute Weg durch die ganze Bewegung */
function ruhigerEllbogen(kosten, T) {
  const D = 0.025, n = Math.ceil(T / D), W = [-90, -75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75, 90], von = [];
  let k = W.map((g) => kosten(0, g));
  for (let i = 1; i <= n; i++) {
    const v = []; k = W.map((g, j) => { let b = Infinity; k.forEach((x, q) => { const c = x + ((g - W[q]) / 15) ** 2 * 0.6; if (c < b) { b = c; v[j] = q; } }); return b + kosten(Math.min(T, i * D), g); }); von.push(v);
  }
  const w = []; for (let i = n, j = k.indexOf(Math.min(...k)); i >= 0; i--) { w[i] = W[j]; if (i) j = von[i - 1][j]; }
  const g = w.map((_, i) => { let a = 0, b = 0; for (let j = -8; j <= 8; j++) { const q = Math.exp(-((j / 3.4) ** 2)); a += q * w[Math.max(0, Math.min(n, i + j))]; b += q; } return a / b; });
  return (t) => { const x = Math.max(0, Math.min(T, t)) / D, i = Math.min(n - 1, Math.floor(x)); return mix(g[i], g[i + 1], x - i); };
}
/** Wie weit ein Arm ueber die Grenzen von Unterarm und Handgelenk hinausgeht */
function verdreht(s) {
  const u = s.hand.Y, z0 = cross(s.arm.X, u), z1 = sub(s.griff.Z, mul(u, dot(s.griff.Z, u))), d = Math.abs(Math.atan2(dot(cross(z0, z1), u), dot(z0, z1))) / GRAD, k = Math.abs(Math.asin(clamp(dot(u, s.griff.Z), -1, 1))) / GRAD;
  return (Math.max(0, d - 45) / 22) ** 2 + (Math.max(0, k - 30) / 10) ** 2;
}
/** Ellbogen und Unterarm sollen vor dem Rumpf bleiben: 0 = frei. re: rechter Arm (gespiegelt) */
function imKoerper(p, s, re) {
  let k = 0; for (const u of [0, 0.35, 0.7]) { const o = add(mul(s.hand.o, 1 - u), mul(s.griff.o, u)), q = sub(re ? spiegelx(o) : o, p.rumpf.o), y = dot(q, p.rumpf.Y) + p.rumpf.j[1]; if (y > 1.0 && y < 1.45) k += Math.max(0, 1.25 - Math.hypot(dot(q, p.rumpf.X) / 0.17, (dot(q, p.rumpf.Z) + p.rumpf.j[2]) / 0.13)) * 12; }
  return k;
}

// ---------- Vom Bild zur Bewegung ----------
// Schluesselhaltungen allein sehen nach Animation aus: alles startet und stoppt im selben Augenblick. Ein Koerper bewegt sich anders, und das
// rechnet fluss() fuer jede Bewegung nach: Die Kraft laeuft von der Mitte nach aussen (Becken, Rumpf, Oberarm, Unterarm), in der Luft gibt es nur
// die Schwerkraft, ein belasteter Fuss rutscht nicht, und niemand steht je ganz still. Pruefen mit js/dev/motion-check.js.
const VOR = { wende: 0.05, kipp: 0.035, w: 0.03, dreh: 0.028, neige: 0.022, beuge: 0.018 }, OBERARM = 0.014; // so viele Sekunden eilt das voraus
const WEICH = { h: 0.02, w: 0.024, wende: 0.024, kipp: 0.026, dreh: 0.022, neige: 0.022, beuge: 0.026, kopf: 0.03, li: 0.01, re: 0.01 }, G = 9.81;
/** Wie ruhig(), nur ohne an jeder Zwischenhaltung langsamer zu werden */
function fliessend(k, p) {
  let i = 0; while (i < p.length - 2 && k > p[i + 1][0]) i++;
  const s = (j) => (p[j + 1][1] - p[j][1]) / (p[j + 1][0] - p[j][0]);
  const m = (j) => { if (j === 0 || j === p.length - 1) return 0; const a = s(j - 1), b = s(j); if (a * b <= 0) return 0; const l = p[j][0] - p[j - 1][0], r = p[j + 1][0] - p[j][0], c = (a * r + b * l) / (l + r); return Math.sign(c) * Math.min(Math.abs(c), 2.6 * Math.min(Math.abs(a), Math.abs(b))); };
  const [x0, v0] = p[i], [x1, v1] = p[i + 1], h = x1 - x0, t = clamp((k - x0) / h), q = t * t, c = q * t;
  return (2 * c - 3 * q + 1) * v0 + (c - 2 * q + t) * h * m(i) + (3 * q - 2 * c) * v1 + (c - q) * h * m(i + 1);
}
/** Wie schluessel(), aber was in einer Haltung fehlt, laeuft einfach weiter, statt dort kurz stehen zu bleiben. Eine leere Haltung haelt alles an, und die Fuesse stehen, bis sie wieder genannt werden */
function spuren(liste) {
  const { alle } = schluessel(liste), n = liste.length - 1, zeiten = {}, f = Object.keys(alle[0][1]).map((k) => {
    const l = alle.filter((_, i) => !i || i === n || k === 'li' || k === 're' || k in liste[i][1] || !Object.keys(liste[i][1]).length); zeiten[k] = l.map(([t]) => t);
    return [k, schluessel(l.map(([t, h]) => [t, { [k]: h[k] }]), fliessend)];
  });
  return Object.assign((t) => Object.fromEntries(f.map(([k, g]) => [k, g(t)[k]])), { alle, zeiten });
}
/** Orte der Gelenke in der Welt */
export function gelenke(p) {
  const seite = (q, m) => { const f = (v) => (m ? spiegelx(v) : v); return {
    huefte: f(q.ober.o), knie: f(toWorld(q.ober, J.knie)), knoechel: f(toWorld(q.unter, J.knoechel)), ballen: f(toWorld(q.fuss, J.zehen)), ferse: f(toWorld(q.fuss, [J.knoechel[0], 0.01, -0.045])),
    schulter: f(toWorld(q.arm, J.schulter)), ellbogen: f(toWorld(q.arm, J.ellbogen)), handgelenk: f(toWorld(q.hand, J.handgelenk)), hand: f(toWorld(q.griff, J.faust)) }; };
  return { l: seite(p, false), r: seite(p.re || p, true), kopf: toWorld(p.kopf, [0, 1.62, 0.02]), hals: toWorld(p.rumpf, J.hals), becken: toWorld(p.gesaess, [0, 0.95, 0]) };
}
/** Schwerpunkt aus den Gewichtsanteilen der Koerperteile (nach Winter) */
export function schwerpunkt(p) {
  const g = gelenke(p), o = [0, 0, 0]; let m = 0;
  const dazu = (a, b, u, w) => { for (let i = 0; i < 3; i++) o[i] += w * (a[i] + (b[i] - a[i]) * u); m += w; };
  dazu(g.kopf, g.kopf, 0, 0.081); dazu(g.becken, g.hals, 0.55, 0.355); dazu(g.becken, g.becken, 0, 0.142);
  for (const s of [g.l, g.r]) { dazu(s.schulter, s.ellbogen, 0.436, 0.028); dazu(s.ellbogen, s.hand, 0.55, 0.022); dazu(s.huefte, s.knie, 0.433, 0.1); dazu(s.knie, s.knoechel, 0.433, 0.0465); dazu(s.knoechel, s.ballen, 0.5, 0.0145); }
  return mul(o, 1 / m);
}
/** Alle Zahlen der Haltungen als Tabelle im Abstand DT.
 *  gleitet: die Fuesse duerfen rutschen und haengen nicht am Boden (Schlittschuh, Wand), mit: Orte in der Welt, die im Flug mitfliegen,
 *  folge: eigene Vorlaufzeiten, leben: wie stark Atmen und Ausgleichen zu sehen sind */
function fluss(roh, alle, T, { gleitet = false, mit = [], folge = {}, leben = 1, unten }, haltung) {
  const n = Math.ceil(T / DT), eins = roh(0), wege = [];
  const geh = (v, w) => { if (typeof v === 'number') wege.push(w); else if (v && typeof v === 'object') for (const k of Object.keys(v)) geh(v[k], [...w, k]); }; geh(eins, []);
  const spur = wege.map(() => new Float64Array(n + 1)), nr = Object.fromEntries(wege.map((w, i) => [w.join('.'), i])), hol = (v, w) => { for (const k of w) v = v[k]; return v; };
  const ende = alle[alle.length - 1][1], kreis = wege.every((w) => Math.abs(hol(eins, w) - hol(ende, w)) < 1e-6);
  for (let i = 0; i <= n; i++) { const s = roh(Math.min(T, i * DT)); wege.forEach((w, j) => { spur[j][i] = hol(s, w); }); }
  const an = (i) => (kreis ? ((i % n) + n) % n : Math.max(0, Math.min(n, i))), lies = (a, x) => { const i = Math.floor(x); return mix(a[an(i)], a[an(i + 1)], x - i); };
  const glatt = (a, sigma, vor = 0) => { const r = Math.ceil(2.6 * sigma / DT), k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-0.5 * (((i - r) * DT) / sigma) ** 2)), s = k.reduce((x, y) => x + y, 0); return a.map((_, i) => { let v = 0; for (let j = -r; j <= r; j++) v += k[j + r] * lies(a, i + j + vor / DT); return v / s; }); };

  // Ein Schritt am Boden hebt den Fuss
  if (!gleitet) for (const f of ['li', 're']) alle.slice(1).forEach(([b, z], i) => {
    const [a, v] = alle[i], u = unten(a)[f === 'li' ? 0 : 1], d = Math.hypot(z[f][0] - v[f][0], z[f][2] - v[f][2]);
    if (d < 0.07 || v[f][1] > u + 0.002 || z[f][1] > u + 0.002) return;
    for (let t = Math.ceil(a / DT); t * DT < b; t++) { const q = (t * DT - a) / (b - a), s = Math.sin(Math.PI * q); spur[nr[`${f}.1`]][t] += (0.06 + Math.min(0.14, 0.13 * d)) * s ** 1.3; spur[nr[`${f}.3`]][t] += Math.min(45, 60 * d) * s * (1 - q); }
  });
  wege.forEach(([a, b], j) => { const arm = a === 'al' || a === 'ar'; spur[j] = glatt(spur[j], WEICH[a] || 0.012, folge[a] ?? (arm && b === '0' ? OBERARM : VOR[a] || 0)); });

  // Atmen, das Gleichgewicht suchen, locker bleiben: kleine Schwingungen, die sich nie im selben Takt wiederholen
  const welle = (i, hz, ph) => Math.sin(2 * Math.PI * Math.max(1, Math.round(hz * T)) * i / n + ph), WIEGT = { 'h.1': [0.007, 0.5, 0.4], 'h.2': [0.009, 0.35, 1.9], 'h.0': [0.004, 0.45, 3], w: [0.7, 0.45, 2.2], neige: [0.7, 0.6, 5.1], dreh: [1.1, 0.4, 0.9], beuge: [0.9, 0.5, 4.0] };
  wege.forEach((w, j) => {
    const q = w.join('.'), g = WIEGT[q] || (/^a[lr]\.[01]/.test(q) ? [0.02, 0.4 + 0.13 * (j % 3), j * 2.4] : /^kopf/.test(q) ? [1.2, 0.35 + 0.1 * (j % 2), j * 1.7] : null);
    if (g && leben) spur[j].forEach((_, i) => { spur[j][i] += leben * g[0] * (0.7 * welle(i, g[1], g[2]) + 0.3 * welle(i, g[1] * 2.3, g[2] * 1.7)); });
  });

  // Ein belasteter Fuss bleibt, wo er ist. Der Weg des Schwungbeins passt sich an Anfang und Ende an
  const am = [0, 1].map(() => new Uint8Array(n + 1)), sprung = []; // am: Fuss steht
  if (!gleitet) ['li', 're'].forEach((f, seite) => {
    const y = spur[nr[`${f}.1`]], steht = [];
    for (let i = 0; i <= n; i++) if (y[i] <= unten(i * DT)[seite] + 0.002) { const a = i; while (i < n && y[i + 1] <= unten((i + 1) * DT)[seite] + 0.002) i++; steht.push([a, i]); am[seite].fill(1, a, i + 1); }
    for (const x of ['0', '2']) {
      const s = spur[nr[`${f}.${x}`]], fest = steht.map(([a, b]) => { const k = alle.filter(([t]) => t >= a * DT - 1e-6 && t <= b * DT + 1e-6).map(([, h]) => h[f][x]); return k.length ? k.reduce((p, q) => p + q, 0) / k.length : s[Math.round((a + b) / 2)]; });
      if (kreis && steht.length > 1 && steht[0][0] === 0 && steht[steht.length - 1][1] === n) fest[0] = fest[fest.length - 1] = (fest[0] + fest[fest.length - 1]) / 2;
      const neu = s.slice();
      steht.forEach(([a, b], k) => { for (let i = a; i <= b; i++) neu[i] = fest[k]; });
      for (let k = 0; k <= steht.length; k++) {
        const a = k ? steht[k - 1][1] : 0, b = k < steht.length ? steht[k][0] : n, da = k ? fest[k - 1] - s[a] : k < steht.length ? fest[k] - s[b] : 0, db = k < steht.length ? fest[k] - s[b] : da;
        for (let i = k ? a + 1 : a; i < (k < steht.length ? b : b + 1); i++) {
          neu[i] = s[i] + mix(da, db, smooth(a, b, i));
          // Kurz vor dem Aufsetzen und nach dem Abheben ist der Fuss ueber dem Boden schon fast still
          if (k < steht.length) neu[i] = mix(fest[k], neu[i], smooth(0, 0.07 / DT, b - i));
          if (k) neu[i] = mix(fest[k - 1], neu[i], smooth(0, 0.035 / DT, i - a));
        }
      }
      spur[nr[`${f}.${x}`]] = glatt(neu, 0.008);
    }
  });

  if (!gleitet) for (let i = 0; i <= n; i++) if (!am[0][i] && !am[1][i]) { const a = i; while (i < n && !am[0][i] && !am[1][i]) i++; if (a && i < n && (i - a) * DT > 0.09) sprung.push([a - 1, i]); }

  const los = (t) => {
    const x = Math.max(0, Math.min(T, t)) / DT, i = Math.min(n - 1, Math.floor(x)), r = x - i; let j = 0;
    const bau = (v) => { if (typeof v === 'number') { const a = spur[j++]; return a[i] + (a[i + 1] - a[i]) * r; } if (Array.isArray(v)) return v.map(bau); if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, w]) => [k, bau(w)])); return v; };
    return bau(eins);
  };
  // Im Flug: der Schwerpunkt fliegt auf einer Wurfbahn, die Glieder bewegen sich um ihn herum
  const S = (i) => schwerpunkt(haltung(los(Math.max(0, i) * DT), Math.max(0, i) * DT));
  for (const [a, b] of sprung) {
    const D = (b - a) * DT, A = S(a), E = S(b), v0 = (E[1] - A[1]) / D + G * D / 2, vorher = (A[1] - S(a - 3)[1]) / (3 * DT), nachher = (S(b + 3)[1] - E[1]) / (3 * DT);
    const weg = []; for (let i = a; i <= b; i++) { const u = (i - a) / (b - a), t = (i - a) * DT, s = S(i); weg.push([mix(A[0], E[0], u) - s[0], A[1] + v0 * t - G * t * t / 2 - s[1], mix(A[2], E[2], u) - s[2]]); }
    const plus = (k, i, v) => { if (nr[k] !== undefined) spur[nr[k]][i] += v; };
    weg.forEach(([x, y, z], q) => {
      const i = a + q, frei = smooth(0, 0.05, Math.min(q, b - a - q) * DT);
      plus('h.0', i, y); plus('h.1', i, z); plus('h.2', i, x);
      for (const [f, m] of [['li', 1], ['re', -1]]) { plus(`${f}.0`, i, m * x * frei); plus(`${f}.1`, i, y > 0 ? y * frei : y * smooth(0, 0.12, spur[nr[`${f}.1`]][i])); plus(`${f}.2`, i, z * frei); }
      for (const k of mit) { plus(`${k}.0`, i, x); plus(`${k}.1`, i, y); plus(`${k}.2`, i, z); }
    });
    // Absprung und Landung nehmen genau dieses Tempo auf: tiefer aus den Knien, weicher hinein
    const stoss = (i0, r, dv) => { const N = Math.round(0.2 / DT); for (let k = 1; k <= N; k++) { const i = i0 + r * k, u = k / N; if (i < 0 || i > n) break; plus('h.0', i, r * Math.max(-3.2, Math.min(3.2, dv)) * 0.2 * u * (1 - u) ** 2 * 1.1); } };
    stoss(a, -1, v0 - vorher); stoss(b, 1, v0 - G * D - nachher);
  }
  return los;
}
/** Weiche Grenze des Halses: [nicken, drehen, neigen] kommen nie ueber das hinaus, was ein Mensch locker macht. Nach oben und zur Seite zugleich geht weniger weit */
function halsgrenze([n, d, s]) {
  const w = Math.hypot(n / (n < 0 ? 40 : 46), d / 66), f = w < 1e-3 ? 1 : Math.tanh(w) / w;
  return [n * f, d * f, 20 * Math.tanh(s / 20)];
}
/** Kopf dem Blick nach. ziel(t): Ort in der Welt oder null. Der Blick wird in der Welt geglaettet, nicht am Brustkorb: dreht und kippt der Rumpf schnell, bleibt der Kopf ruhig,
 *  wie beim Menschen. Einen Teil des Wegs machen die Augen (AUGEN), deshalb schaut der Kopf nie ganz zum Ziel. Zur Seite geneigt ist der Rumpf mehr als der Kopf */
const AUGEN = 0.32;
function blickfolge(ziel, pose, bei, T) {
  const D = 0.01, n = Math.ceil(T / D), welt = (f, v) => add(add(mul(f.X, v[0]), mul(f.Y, v[1])), mul(f.Z, v[2]));
  const glatt = (l, sigma) => { const r = Math.ceil(2.5 * sigma / D); return l.map((_, i) => { const s = [0, 0, 0]; let g = 0; for (let j = -r; j <= r; j++) { const w = Math.exp(-0.5 * (j * D / sigma) ** 2), q = l[Math.max(0, Math.min(n, i + j))]; g += w; for (let k = 0; k < 3; k++) s[k] += w * q[k]; } return s.map((x) => x / g); }); };
  const F = [], roh = Array.from({ length: n + 1 }, (_, i) => {
    const t = Math.min(T, i * D), k = bei(t).kopf, z = ziel(t), f = pose(t).rumpf; F.push([f, k]);
    const nk = -k[0] * GRAD, dk = k[1] * GRAD;
    return norm(z ? sub(z, toWorld(f, [0, 1.62, 0.05])) : welt(f, [Math.sin(dk) * Math.cos(nk), Math.sin(nk), Math.cos(dk) * Math.cos(nk)]));
  });
  const weich = glatt(glatt(roh, 0.1).map((d, i) => {
    const [f, k] = F[i], v = norm(add(norm([dot(d, f.X), dot(d, f.Y), dot(d, f.Z)]), [0, 0, AUGEN])), hoch = smooth(0.2, 0.7, f.Y[1]);
    // Liegt das Ziel fast ueber dem Scheitel, waere links oder rechts nur noch Zufall: dann dreht der Kopf kaum, sonst schnellt er herum
    return halsgrenze([-Math.asin(clamp(v[1], -1, 1)) / GRAD, Math.atan2(v[0], Math.hypot(Math.max(0, v[2]), 0.75 * v[1]) + 1e-3) / GRAD, k[2] * 0.5 + 0.5 * hoch * Math.asin(clamp(f.X[1], -1, 1)) / GRAD]);
  }), 0.035);
  return (t) => { const x = Math.max(0, Math.min(T, t)) / D, i = Math.min(n - 1, Math.floor(x)); return weich[i].map((v, k) => mix(v, weich[i + 1][k], x - i)); };
}

/** Schlaeger mit beiden Haenden, den der linke Arm fuehrt. Die Schluesselhaltungen nennen ihn in der Welt: a = Richtung von der linken Schulter zur Hand, l = Abstand dazwischen
 *  (0.575 = Arm fast gestreckt), d = Richtung des Schlaegers, vl = wohin der Ellbogen zeigt (am Brustkorb). Daraus werden hier Richtungen des
 *  linken Arms am Brustkorb (al), und nur die werden gemischt: der Schlaeger schwingt mit Schulter und Handgelenk wie an einem echten Arm, statt dass die Hand einem Punkt
 *  im Raum nachlaeuft und sich dabei verdreht. Der rechte Arm greift dann zum Stiel.
 *  schraeg: so weit liegt der Stiel schraeg in der linken Hand. Winkel zwischen Unterarm und Schlaeger zwischen 25 und 105 Grad halten, sonst knickt das Handgelenk zu weit */
function gefuehrt(liste, { weg, schraeg = 25, schief = 28 }, natur) {
  const roh = spuren([[liste[0][0], { ...STAND, ...liste[0][1] }], ...liste.slice(1)]), abstand = (s) => (weg === undefined ? s.g : weg), ohne = ({ a, l, d, vl, ...h }) => h, koerper = haltungen(liste.map(([t, h]) => [t, ohne(h)]), natur).bei; // so steht der Koerper wirklich, wenn fluss() ihn bewegt hat
  const zu = (t) => {
    const s = roh(t), k0 = koerper(t), f = rumpfLage({ ...k0, huefte: [k0.h[2] || 0, k0.h[0], k0.h[1]], rumpf: k0.w }).rumpf, b = amKoerper(f), am = (v) => [dot(v, f.X), dot(v, f.Y), dot(v, f.Z)], A = norm(s.a), v = am(A);
    const k = armKnochen(f, f.Y, { griff: add(b.p(add(J.schulter, blatt(v[1], v[2]))), mul(A, s.l)), achse: norm(s.d), pol: mul(b.v(s.vl), 4), fest: true, genau: true, blatt: true, schief: 40 });
    return [am(mul(k.arm.Y, -1)), am(mul(k.hand.Y, -1)), am(norm(s.d))];
  };
  return {
    liste: liste.map(([t, h], i) => [t, { ...ohne(h), ...(!i || h.a || h.d || h.vl ? { al: zu(t) } : {}) }]),
    arme: (s, b, t, hw, f) => { const a = { ...arm(b, s.al, { faust: true, schraeg, stets: true }), schief: 0 }, g = inHand(armKnochen(f, f.Y, a), false, schraeg); return { arm: a, armRe: amStiel(g.o, g.y, abstand(s), { pr: b.re.v(s.vr), schief }).armRe }; },
  };
}

/** Schluesselhaltungen -> { bei(t), pose(t), blick(ziel) }. arme(s, b, t): eigene Angaben fuer figur(), z. B. beide Haende an einem Schlaeger. fuehrt: siehe gefuehrt() */
export function haltungen(liste, { faust = [false, false], schraeg = [0, 0], arme, fuehrt, starr, unten = () => [0, 0], ...natur } = {}) {
  if (fuehrt) { ({ liste, arme } = gefuehrt(liste, fuehrt, { ...natur, starr, unten })); faust = [true, true]; }
  const drei = (a, f) => (a[2] ? a : [a[0], a[1], f ? DAUMEN : RUECKEN]), voll = (h) => ({ ...h, ...(h.al ? { al: drei(h.al, faust[0]) } : {}), ...(h.ar ? { ar: drei(h.ar, faust[1]) } : {}) });
  const roh = typeof liste === 'function' ? liste : spuren([[liste[0][0], voll({ ...STAND, ...liste[0][1] })], ...liste.slice(1).map(([t, h]) => [t, voll(h)])]);
  const zeiten = Array.isArray(liste) ? liste.map(([t]) => t) : null, griffe = ['al', 'ar'].map((f, i) => (zeiten && faust[i] && (!arme || (fuehrt && !i)) ? ruhigerGriff(roh, roh.zeiten[f], f) : null));
  const mitGriff = (t) => { const s = roh(t); return griffe[0] || griffe[1] ? { ...s, ...(griffe[0] ? { al: [s.al[0], s.al[1], griffe[0](t)] } : {}), ...(griffe[1] ? { ar: [s.ar[0], s.ar[1], griffe[1](t)] } : {}) } : s; };
  // Die Tabelle entsteht beim ersten Bild. Solange sie rechnet, bekommt haltung() ihre Zahlen von dort
  let tafel = null, haende = null, ziel = null, kopf = null;
  const los = (t) => { if (!zeiten) return mitGriff(t); if (!tafel) tafel = fluss(mitGriff, roh.alle, zeiten[zeiten.length - 1], { ...natur, unten }, (s, t) => haltung(t, [], s)); return tafel(t); };
  const pose = (t) => {
    if (ziel && !kopf) { const z = ziel; ziel = null; kopf = blickfolge(z, pose, los, zeiten[zeiten.length - 1]); }
    if (!zeiten) return haltung(t);
    if (!haende) {
      const p = !arme ? {} : arme(roh(0), amKoerper(rumpfLage({ huefte: [0, 1, 0], rumpf: 90 }).rumpf), 0, amKoerper(rumpfLage({ huefte: [0, 1, 0], rumpf: 90 }).becken), rumpfLage({ huefte: [0, 1, 0], rumpf: 90 }).rumpf), T = zeiten[zeiten.length - 1];
      const seiten = [(p) => p, (p) => p.re], fest = [p.arm?.genau, p.armRe?.genau], weg = seiten.map((q, i) => (fest[i] || (fuehrt && !i) ? ruhigerEllbogen((t, g) => { const p = haltung(t, [, , , , () => g, () => g]), s = q(p); return verdreht(s) + (g / 55) ** 2 + imKoerper(p, s, i); }, T) : null));
      const holen = (q) => (t) => { const s = q(haltung(t, [, , , , ...weg])); return { z: s.griff.stab || s.griff.Z, y: s.griff.Y, u: s.hand.Y }; };
      haende = [...seiten.map((q, i) => (fest[i] ? ruhigeHand(holen(q), T) : null)), null, null, ...weg];
      haende = [haende[0], haende[1], ...seiten.map((q) => drall((t) => q(haltung(t, haende)), T)), ...weg];
    }
    return haltung(t, haende);
  };
  const haltung = (t, [hl, hr, dl, dr, el, er] = [], s = los(t)) => {
    const k = kopf ? kopf(t) : s.kopf, o = { ...s, huefte: [s.h[2] || 0, s.h[0], s.h[1]], rumpf: s.w }, l = rumpfLage(o), b = amKoerper(l.rumpf), hw = amKoerper(l.becken), [ul, ur] = unten(t);
    const p = figur(mitHand({
      ...o, einseitig: false, kopf: { nick: k[0], dreh: k[1], neige: k[2] },
      bein: bein(hw.p(J.huefte), s.li, s.kl, { starr, unten: ul }), beinRe: bein(hw.re.p(J.huefte), s.re, s.kr, { starr, unten: ur }),
      arm: arm(b, s.al, { faust: faust[0], schraeg: schraeg[0] }), armRe: arm(b.re, s.ar, { faust: faust[1], schraeg: schraeg[1] }),
      ...(arme ? arme(s, b, t, hw, l.rumpf) : {}),
    }, t, [hl, hr, dl, dr, el, er]));
    if (!s.rolle) return p;
    const w = -s.rolle * GRAD, c = Math.cos(w), n = Math.sin(w), H = o.huefte, d = (v) => [v[0], v[1] * c - v[2] * n, v[1] * n + v[2] * c];
    return kippe(p, [[1, 0, 0], d([0, 1, 0]), d([0, 0, 1])], sub(H, d(H)));
  };
  const mitHand = (a, t, [hl, hr, dl, dr, el, er]) => { const eine = (q, h, d, e) => ({ ...q, ...(h ? { quer: h(t, norm(q.achse)) } : {}), ...(d ? { drall: d(t) } : {}), ...(e ? { schwenk: e(t) } : {}) }); return { ...a, arm: eine(a.arm, hl, dl, el), armRe: eine(a.armRe, hr, dr, er) }; };
  // Wie weit die Haende von dem Ort weg sind, an dem sie zugreifen sollen (fuer figure-sheet.js)
  const pruefe = (t) => {
    if (!arme) return 0;
    const s = los(t), o = { ...s, huefte: [s.h[2] || 0, s.h[0], s.h[1]], rumpf: s.w }, l = rumpfLage(o), a = arme(s, amKoerper(l.rumpf), t, amKoerper(l.becken), l.rumpf), p = pose(t);
    return Math.max(...[[a.arm, p.griff], [a.armRe, p.re.griff]].map(([w, g]) => (!w ? 0 : w.griff ? len(sub(toWorld(g, J.faust), w.griff)) : w.ort ? len(sub(g.o, w.ort)) : 0)));
  };
  return { bei: los, pose, pruefe, blick: (f) => { ziel = f; kopf = null; } };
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
export function bewegung({ T, pose, pruefe, bewegt = () => [], geraet, teile = () => [], phasen, kamera, ruhe, spur, wasser, schnitt, tempo = 1, zeitlupe = 0.28, name, ausruestung, id, treff, tritt: bein }) {
  const B = belastung(phasen, T, schnitt), stand = mitRuhe(pose, { hueft: 28, knie: 34, heb: 70, ...ruhe }), locker = (p) => { for (const q of [p, p.re]) if (q && q.flach) q.form = 'locker'; return p; };
  return {
    id, pruefe, TREFF: treff, SCHLAGBEIN: bein, NAME: name, GERAET: ausruestung, DAUER: T, TEMPO: tempo, ZEITLUPE: zeitlupe, ZIELE: 'karte', PHASEN: phasen, SCHNITT: !!schnitt, WASSER: wasser, SPUR: spur, REST: stand.REST, pose: (t) => (t < 0 ? locker(stand.pose(t)) : pose(t)),
    ablauf: (t) => { t = ((t % T) + T) % T; return { t, k: t, act: [0, 0, 0], kurz: [0, 0, 0], last: B.last(t), phase: B.phase(t), anteil: t / T, ...(schnitt && t > T - 0.08 ? { weg: true } : {}) }; },
    phasenLast: (i) => { const p = phasen[i], v = B.last(p.ab + ((i < phasen.length - 1 ? phasen[i + 1].ab : T) - p.ab) / 2); return v; },
    bewegt: (t) => bewegt(Math.max(0, t)), geraet: () => { const m = new Mesh(); if (geraet) geraet(m); return { fest: m.done(), teile: teile().map((q) => q.done()) }; },
    // Das Licht steht auf der Seite der Kamera, sonst sieht man die Figur nur im Schatten
    KAMERA: { schwenk: 11, fov: 24, az: 34, el: 7, ziel: [0, 1.05, 0], breite: 2.4, hoehe: 2.5, ...(Math.cos((kamera?.az ?? 34) * GRAD) < -0.1 ? { sonne: [-0.62, 1, 0.22] } : {}), ...kamera },
  };
}
export { mix, smooth };
