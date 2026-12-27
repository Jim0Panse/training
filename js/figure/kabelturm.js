// Ein einzelner Turm des Kabelzugs, frei aufgestellt, und was am Seil haengt: Einhandgriff, Tau oder Stange.
// Der Turm ist derselbe wie bei den Fliegenden am Kabelzug (kabelzug.js).
import { add, mul, sub, norm, ortho, cross, folge } from './mathe.js';
import { Mesh } from './formen.js';
import { KOPF, schiebe } from './maschine.js';
import { lage, strecke, an, rechts, amKoerper, X, Y } from './haltung.js';
import { handgriff, RING, seil, seilende, tau } from './geraete.js';
import { turm, T, HT, R } from './kabelzug.js';

/** ort: [x, z] des Turms, zu: [x, z] Richtung zum Sportler, hoehe der Umlenkrolle */
export function kabelturm({ ort, zu, hoehe }) {
  const v = norm([zu[0], 0, zu[1]]), A = mul(v, -1), M = lage(A, Y, cross(A, Y), sub([ort[0], 0, ort[1]], mul(A, T)));
  const punkt = (x, y) => add([ort[0], y, ort[1]], mul(v, T - x));
  return {
    quelle: punkt(R - 0.04, hoehe),
    bauen(fest, stapel) { fest.versetzt(M, () => stapel.versetzt(M, () => turm(fest, stapel, 1, hoehe))); },
    bewegt: (hub) => [schiebe([0, hub, 0]), strecke([ort[0], KOPF + hub, ort[1]], [ort[0], HT - 0.03, ort[1]])],
  };
}
/** Teil am Seil: y zeigt zur Rolle */
export const haenge = (o, quelle) => { const y = norm(sub(quelle, o)), x = ortho(X, y); return lage(x, y, cross(x, y), o); };

/** Uebung am Turm. anbau: { teile() -> [Mesh], lage(k) -> { m: [Matrix je Teil], ring: Ende des Seils } }, dazu: weiteres Geraet (fest) */
export function amTurm(turm, anbau, dazu = () => {}) {
  const lang = (k) => Math.hypot(...sub(turm.quelle, anbau.lage(k).ring)), l0 = {};
  return {
    bewegt: (k) => { const l = anbau.lage(k), hub = Math.max(0, (Math.hypot(...sub(turm.quelle, l.ring)) - (l0.v ??= lang(0))) * 0.7); return [...l.m, strecke(l.ring, turm.quelle), ...turm.bewegt(hub)]; },
    geraet: () => {
      const fest = new Mesh(), stapel = new Mesh(); turm.bauen(fest, stapel); dazu(fest);
      return { fest: fest.done(), teile: [...anbau.teile(), seil(), stapel, seil()].map((m) => m.done()) };
    },
  };
}
/** Einhandgriff in der linken Hand */
export const einhand = (pose, quelle) => ({
  teile: () => [handgriff()],
  lage: (k) => { const f = pose(k).griff, o = add(f.o, mul(f.Y, -0.075)), y = norm(sub(quelle, o)), z = ortho(f.Z, y); return { m: [lage(cross(y, z), y, z, o)], ring: add(o, mul(y, RING)) }; },
});
/** Tau mit zwei Enden. knopf: 1 = Knoten an der Daumenseite (Rolle unten oder vorn), -1 = Rolle oben. lang: Abstand der Haende zum Haken */
const GLIEDER = 9;
export const zugtau = (pose, quelle, knopf, lang = 0.2) => ({
  teile: () => [seilende(knopf), seilende(knopf), ...Array.from({ length: 2 * GLIEDER }, () => tau())],
  lage: (k) => {
    const f = pose(k).griff, o = add(f.o, mul(f.Y, -0.075)), a = add(o, mul(f.Z, -0.055 * knopf)), mitte = [0, a[1], a[2]], d = norm(sub(quelle, mitte));
    const ring = add(mitte, mul(d, Math.sqrt(Math.max(0.0025, lang * lang - a[0] * a[0])))), m = an(f);
    // Das Tau ist immer gespannt: nach einer kurzen Rundung an der Faust laeuft es gerade zum Haken
    const w = Math.hypot(...sub(ring, a)) * 0.36, b = add(a, mul(norm(add(mul(f.Z, -knopf * 0.45), norm(sub(ring, a)))), w)), c = sub(ring, mul(norm(add(sub(ring, a), mul(d, 0.12))), w));
    const P = (t) => { const u = 1 - t; return add(add(mul(a, u * u * u), mul(b, 3 * u * u * t)), add(mul(c, 3 * u * t * t), mul(ring, t * t * t))); };
    const s = Array.from({ length: GLIEDER }, (_, i) => strecke(P(i / GLIEDER), P((i + 1.12) / GLIEDER)));
    return { m: [m, rechts(m), ...s.flatMap((x) => [x, rechts(x)])], ring };
  },
});
/** Tau, das im Nacken am Seil haengt und links und rechts am Hals vorbei nach vorn in die Haende laeuft. Stellen im Stand am Brustkorb gemessen */
const HALSWEG = [[0.074, 1.512, 0.03], [0.079, 1.532, -0.035]], KNOTEN = [0, 1.556, -0.125], HALSGLIEDER = 24;
export const nackentau = (pose, quelle) => ({
  teile: () => [seilende(-1), seilende(-1), ...Array.from({ length: 2 * HALSGLIEDER }, () => tau())],
  lage: (k) => {
    const p = pose(k), f = p.griff, b = amKoerper(p.rumpf), o = add(f.o, mul(f.Y, -0.075)), a = add(o, mul(f.Z, 0.05)), n = b.p(KNOTEN), ring = add(n, mul(norm(sub(quelle, n)), 0.05)), m = an(f);
    const w = [a, add(a, mul(f.Z, 0.035)), ...HALSWEG.map(b.p), ring], P = (t) => [0, 1, 2].map((i) => folge(t, w.map((q, j) => [j, q[i]])));
    const s = Array.from({ length: HALSGLIEDER }, (_, i) => strecke(P(Math.max(0, i - 0.15) / HALSGLIEDER * (w.length - 1)), P((i + 1.15) / HALSGLIEDER * (w.length - 1))));
    return { m: [m, rechts(m), ...s.flatMap((x) => [x, rechts(x)])], ring };
  },
});
/** Stange, die mitten am Seil haengt. mitte(k): Ort der Stange */
export const zugstange = (bau, mitte, quelle) => ({ teile: () => [bau()], lage: (k) => { const m = haenge(mitte(k), quelle); return { m: [m], ring: add(mitte(k), mul(m.slice(4, 7), 0.06)) }; } });
