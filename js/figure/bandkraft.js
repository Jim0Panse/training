// Krafttraining mit dem Widerstandsband: Rudern, Latzug, Klimmzuege mit Hilfe, Liegestuetze, Druecken, Kreuzheben, Beckenheben, seitliche Schritte, Trizeps, Aussenrotation.
import { add, sub, mul, dot, mix, norm, smooth, schluessel, fliessend, toWorld } from './mathe.js';
import { J, L, art } from './koerper.js';
import { figur, amRumpf, amKoerper, RUMPF, X, Y } from './haltung.js';
import { ziehen, senken, eigenerTakt } from './uebung.js';
import { matte, MATTE, SITZ, KNIE_Y, SPANN, STANGE, klimmzugstange } from './geraete.js';
import { stand, STEH } from './frei.js';
import { r, inDerFaust, beide, baender, unterDenFuessen, pfosten, umPfosten, umBeide, gespannt, UM_PFOSTEN, UM_BEIDE, alle, STEHKAMERA } from './band.js';
import { beuge, griffachse } from './arme.js';
import { stuetz } from './stuetz.js';
import { rumaenisch } from './heben.js';
import { rotation } from './schulter.js';
import { beckenheben } from './bruecke.js';
import { haltungen, BODEN, GRUND } from './sprung.js';
import { mitRuhe } from './rumpf.js';

const O = { REST: 0.5, ablauf: ziehen, PLATZ: 0 };
const mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
/** Zwei Stellen aussen am Pfosten und dahinter: das Band liegt um ihn herum, ein Ende laeuft zu jeder Hand */
const anPfosten = (P) => umPfosten(P, add(P, [1, 0, -1]), add(P, [-1, 0, -1]));

/** Rudern im Sitzen: das Band liegt um beide Fusssohlen */
export function rudernBand() {
  const H = [0, SITZ, -0.44], w = (k) => mix(80, 95, k), S = amRumpf(H, 80, RUMPF), nah = amRumpf(H, 95, 0.225, 0.13);
  const pose = (k) => figur({
    huefte: H, liegt: true, rumpf: w(k), kopf: mix(2, 0, k), bein: { winkel: [12, -17, -12], x: 0.03, xu: 0.03 },
    arm: { griff: [mix(0.15, 0.215, k), mix(S[1] - 0.2, nah[1], k), mix(S[2] + 0.52, nah[2], k)], achse: [-0.12, 1, mix(0.35, 0.1, k)], pol: [0.35, -1, -0.5], blatt: true },
  });
  return {
    ...O, ...mitRuhe(pose, { hueft: 45, knie: 25, heb: 30, flach: false }), PLATZ: 1,
    bewegt: (k) => { const p = pose(k), a = toWorld(p.fuss, [0.153, -0.002, 0.085]); return beide(inDerFaust(p.griff, a, 1), [[r(a), a]]); },
    geraet: baender(7, (m) => matte(m, -0.75, 0.62)), KAMERA: { az: -40, el: 12, ziel: [0, 0.42, -0.02], breite: 1.75, hoehe: 1.35 },
  };
}
/** Latzug im Knien: das Band ist hoch oben befestigt */
export function latzugBand() {
  const K = [0.095, KNIE_Y, -0.3], P = [0, 2.06, 0.66], H = (k) => [0, K[1] + L.oberschenkel, K[2] - 0.012 * k], w = (k) => mix(84, 95, k), S0 = amRumpf(H(0), 84, RUMPF), S1 = amRumpf(H(1), 95, RUMPF);
  const pose = (k) => figur({
    huefte: H(k), rumpf: w(k), kopf: mix(-14, -4, k), bein: { ober: sub(K, [J.huefte[0], ...H(k).slice(1)]), unter: [0, 0, -1], streck: SPANN, vorn: [0, -0.2, 1] },
    arm: { griff: [mix(0.17, 0.27, k), mix(S0[1] + 0.47, S1[1] - 0.01, k), mix(S0[2] + 0.31, S1[2] + 0.13, k) + 0.05 * Math.sin(Math.PI * k)], achse: [mix(-0.35, -0.6, k), mix(0.35, 0.1, k), -1], pol: [0.75, -1, mix(-0.25, -0.35, k)], blatt: true },
  });
  const [[, c1], [, h1], [, h2]] = anPfosten(P), aussen = c1[0] > 0 ? [c1, h1] : [r(c1), r(h1)];
  return {
    ...O, ...mitRuhe(pose, { hueft: 5, knie: 45, heb: 70, flach: false }), 
    // Das kurze Ende faellt vom Unterarm weg
    bewegt: (k) => { const p = pose(k), u = norm(sub(p.griff.o, p.hand.o)), s = p.griff.stab, weg = add(norm(sub(s, mul(u, dot(s, u)))), [0, -0.75, 0]); return beide([...inDerFaust(p.griff, aussen[0], -1, mul(norm(mix3(weg, [-0.35, -1, 0.35], smooth(0.3, 0.9, k))), 0.1)), aussen], [[r(aussen[1]), aussen[1]]]); },
    geraet: baender(9, (m) => { matte(m, -0.88, 0.1); pfosten(m, [P[0], P[2]]); }), KAMERA: { az: -40, el: 7, ziel: [0, 1.08, 0.06], breite: 2.3, hoehe: 2.4, schwenk: 10 },
  };
}
/** Klimmzug mit Hilfe: das Band haengt an der Stange, der linke Fuss steht darin. Der Koerper haengt etwas hinter der Stange, das Band laeuft vor ihm vorbei */
export function klimmzugBand() {
  const lage = (k) => ({ huefte: [0, mix(1.168, 1.545, k), mix(-0.135, -0.165, k)], rumpf: mix(90, 97, k), kopf: mix(-4, -10, k) });
  const pose = (k) => figur({ ...lage(k), bein: { winkel: [mix(-75, -77, k), mix(-78, -82, k), 26], x: -0.1, xu: -0.02 }, beinRe: { winkel: [-84, -112, 36], x: 0.05, xu: 0.02 }, einseitig: false, arm: { griff: [0.36, STANGE, 0], achse: [-1, 0, 0], pol: [0.7, -1, -0.15], fest: true } });
  const V = 0.022;
  return {
    ...O, pose, bewegt: (k) => {
      const f = pose(k).fuss, s = (x, y = 0) => toWorld(f, [x, y, 0.045]), oben = (x) => [[x, STANGE - 0.012, V], [x, STANGE + V, 0], [x, STANGE - 0.012, -V]], [a, b, c] = oben(0.014), [d, e, g] = oben(-0.014);
      return alle([[s(0.146, -0.004), a], [a, b], [b, c], [c, g], [g, e], [e, d], [d, s(0.05, -0.004)], [s(0.05, -0.007), s(0.146, -0.007)]]);
    },
    geraet: baender(8, (m) => klimmzugstange(m)), KAMERA: { az: 40, el: 6, ziel: [0, 1.2, 0], breite: 2.4, hoehe: 2.75 },
  };
}
/** Liegestuetze gegen das Band: es laeuft hinten um die Oberarme und ueber die Schulterblaetter, die Haende halten die Enden am Boden fest */
export function stuetzBand() {
  const s = stuetz({});
  return {
    pose: s.pose, REST: s.REST, ablauf: senken, PLATZ: 1,
    bewegt: (k) => {
      const p = s.pose(k), b = amKoerper(p.rumpf), h = (x, y, z) => toWorld(p.griff, [J.handgelenk[0] + y, J.handgelenk[1] - x, z]);
      const M = b.p([0, 1.352, -0.13]), G = h(0.07, -0.03, -0.052), I = h(0.07, -0.03, 0.052), W = p.griff.o;
      // Hinten aussen am Oberarm wird das Band umgelenkt, sonst rutscht es zum Nacken
      const u = norm(sub(p.arm.o, p.hand.o)), nach = b.v([0.75, 0, -1]), Q = add(add(p.arm.o, mul(u, -0.055)), mul(norm(sub(nach, mul(u, dot(nach, u)))), 0.079));
      const ruecken = [[b.p([-0.1, 1.352, -0.012]), b.p([0.15, 1.352, -0.012]), 0.122]], arm = [[p.arm.o, p.hand.o, 0.074], [p.hand.o, W, 0.056]];
      return beide([...gespannt(M, Q, b.p([0.12, 1.352, -0.2]), ruecken, 5), ...gespannt(Q, G, add(mul(add(Q, G), 0.5), [0.1, 0, -0.1]), arm, 7), [G, I], [I, add(I, [-0.085, -0.002, 0.03])]]);
    },
    geraet: () => { const g = s.geraet(), t = baender(28)(); return { fest: g.fest, teile: t.teile }; }, KAMERA: s.KAMERA,
  };
}
/** Schulterdruecken: beide Fuesse stehen auf der Mitte des Bands, es laeuft aussen an den Armen vorbei */
export function drueckenBand() {
  const H = [0, STEH, -0.02], S = amRumpf(H, 90, RUMPF), F = [0.222, 0.0095, -0.07];
  const pose = (k) => figur({
    huefte: H, rumpf: 90, kopf: -2, bein: stand(-0.01, 0.16),
    arm: { griff: [mix(0.34, 0.42, k), mix(S[1] + 0.055, S[1] + 0.505, k), S[2] + mix(0.1, 0.03, k)], achse: [-1, 0, mix(-0.25, 0, k)], pol: [mix(0.25, 0.9, k), -1, mix(0.75, 0.3, k)], blatt: true },
  });
  // Das Band liegt hinten am Arm an und wird dort umgelenkt
  const lauf = (p) => { const [[, rein], ...rest] = inDerFaust(p.griff, F, -1, [-0.02, -0.095, 0.03]); return [...gespannt(F, rein, [0.62, 1.1, -0.5], [[p.arm.o, p.hand.o, 0.07], [p.hand.o, p.griff.o, 0.055]], 18), ...rest]; };
  return { ...O, pose, bewegt: (k) => beide(lauf(pose(k)), unterDenFuessen(F)), geraet: baender(41), KAMERA: { ...STEHKAMERA, az: 40, ziel: [0, 1.12, 0], breite: 2.2, hoehe: 2.5 } };
}
/** Rumaenisches Kreuzheben, beide Fuesse auf dem Band */
export function kreuzhebenBand() {
  const o = rumaenisch('kh'), F = [0.182, 0.0095, 0.06];
  return { pose: o.pose, REST: o.REST, ablauf: o.ablauf, PLATZ: o.PLATZ, bewegt: (k) => beide(inDerFaust(o.pose(k).griff, F, -1, [-0.02, -0.095, 0.02]), unterDenFuessen(F)), geraet: baender(7), KAMERA: o.KAMERA };
}
/** Beckenheben mit einem Schlaufenband ueber den Knien */
const schenkel = () => ({ y: 0.675, x: 0.1, z: 0.005, ...(art === 'w' ? { rx: 0.086, rz: 0.088 } : { rx: 0.096, rz: 0.097 }) });
export function beckenhebenBand() {
  const o = beckenheben();
  return { ...o, bewegt: (k) => { const p = o.pose(k); return alle(umBeide(p.ober, p.ober, schenkel())); }, geraet: () => ({ fest: o.geraet().fest, teile: baender(UM_BEIDE)().teile }) };
}
/** Seitliche Schritte in halber Hocke, das Schlaufenband liegt um die Knoechel: zwei Schritte nach links, zwei zurueck */
export function seitschritte() {
  const D = 0.72, T = 8 * D, A = 0.16, W = 0.3, KNOECHEL = { y: 0.135, x: 0.094, z: -0.009, rx: 0.036, rz: 0.044 };
  // Ort der Fuesse (links positiv) vor und nach jedem halben Schritt: der vordere geht hinaus, der hintere kommt nach
  const li = [-W, 0, 0, W, W, W, 0, 0, -W].map((x) => x + A), re = [-W, -W, 0, 0, W, 0, 0, -W, -W].map((x) => x - A);
  const fuss = (l, t) => { const i = Math.min(7, Math.floor(t / D)), u = smooth(0.14, 0.86, t / D - i), weg = l[i + 1] - l[i]; return [l[i] + weg * u, weg ? 0.075 * Math.sin(Math.PI * u) ** 1.4 : 0]; };
  // Der Koerper geht erst ueber das Standbein und dann mit dem Schritt mit
  const mitte = []; for (let n = -1; n < 2; n++) for (let i = 0; i < 8; i++) { const links = li[i + 1] !== li[i], [s, a, b] = links ? [re[i], li[i], li[i + 1]] : [li[i], re[i], re[i + 1]], g = a + (b - a) * 0.45; mitte.push([(i + 0.42 + 8 * n) * D, { x: 0.56 * s + 0.44 * g }]); }
  const m = schluessel(mitte, fliessend);
  const f = haltungen((t) => {
    t = Math.min(t, T - 1e-6); const [xl, yl] = fuss(li, t), [xr, yr] = fuss(re, t), x = m(t).x, puls = Math.sin(2 * Math.PI * t / D - 0.9), a = [-58, 92, 0.16, -0.42];
    return { ...GRUND, m: x, h: [0.782 + 0.007 * puls, -0.115], w: 66 + 0.8 * puls, kopf: -12, kipp: 1.4 * Math.sin(Math.PI * t / D), li: [xl - x, yl || BODEN, 0, 4 * yl / 0.075], re: [x - xr, yr || BODEN, 0, 4 * yr / 0.075], al: a, ar: a };
  }, { vorn: () => ({ li: [0.24, 0, 1], re: [0.24, 0, 1] }) });
  const atem = [0, 1, 2, 3, 4].map((i) => [T * i / 4, i % 2 ? 0 : 1]);
  return {
    ...eigenerTakt({ T, luft: atem, last: [[0, 0.75], ...[0, 1, 2, 3].map((i) => [(2 * i + 0.8) * D, 1]), [T, 0.75]], phasen: [0, 1, 2, 3].flatMap((i) => [[2 * i * D, 'hoch'], [(2 * i + 1) * D, 'ab']]) }),
    ...mitRuhe((t) => f.pose(t), { hueft: 35, knie: 40, spreiz: 8, heb: 40, form: 'locker' }), PLATZ: 1,
    bewegt: (t) => { const p = f.pose(t); return alle(umBeide(p.unter, p.re.unter, KNOECHEL)); }, geraet: baender(UM_BEIDE), KAMERA: { az: 24, el: 8, ziel: [0, 0.84, 0], breite: 2.1, hoehe: 1.95 },
  };
}
/** Trizepsdruecken: das Band ist hoch oben befestigt, die Oberarme bleiben am Koerper */
export function trizepsBand() {
  const P = [0, 2.0, 0.6], H = [0, 0.893, -0.14], w = 78, S = amRumpf(H, w, RUMPF), u = (k) => mix(24, -77, k), [[, c1], [, h1]] = anPfosten(P), V = c1[0] > 0 ? [c1, h1] : [r(c1), r(h1)];
  const pose = (k) => { const g = beuge(S, mix(-84, -92, k), u(k), mix(0.12, 0.225, smooth(0.25, 1, k))), q = smooth(0.1, 1, k); return figur({ huefte: H, rumpf: w, kopf: -4, bein: stand(-0.11, 0.13), arm: { griff: g.griff, achse: norm(add(mul(norm(sub(V[0], g.griff)), 1 - q), mul(griffachse(-38, u(k)), q))), pol: g.pol } }); };
  return { ...O, pose, bewegt: (k) => beide([...inDerFaust(pose(k).griff, V[0], 1, [0.012, -0.1, -0.02]), V], [[r(V[1]), V[1]]]), geraet: baender(9, (m) => pfosten(m, [P[0], P[2]])), KAMERA: { az: -30, el: 7, ziel: [0, 1.08, 0.12], breite: 2.4, hoehe: 2.4, schwenk: 10 } };
}
/** Aussenrotation: der Pfosten steht rechts, das Band laeuft vor dem Bauch zur linken Hand */
export function rotationBand() {
  const o = rotation(true), P = [-0.98, amRumpf([0, STEH, -0.02], 89, RUMPF)[1] - 0.285, 0.2];
  return {
    ...o, bewegt: (k) => { const [[, rein], ...rest] = inDerFaust(o.pose(k).griff, P, 1); return alle([...umPfosten(P, rein), ...rest]); },
    geraet: baender(UM_PFOSTEN + 2, (m) => pfosten(m, [P[0], P[2]], 'rechts')), LOGO: undefined,
  };
}
