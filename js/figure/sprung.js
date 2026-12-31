// Spruenge: jede Uebung ist eine Reihe von Schluesselhaltungen, k ist die Zeit in Sekunden (wie beim Gewichtheben).
// Wer sich fortbewegt, bleibt auf der Buehne: Boden, Linien und Huerden ziehen unter ihm vorbei.
import { add, sub, mul, mix, dot, norm, len, clamp, smooth, dirDeg, schluessel, ruhig, fliessend, ik, weichStrecken } from './mathe.js';
import { Mesh } from './formen.js';
import { J, L } from './koerper.js';
import { figur, amKoerper, rumpfLage, ballen, kippe, X, Y, Z } from './haltung.js';
import { eigenerTakt } from './uebung.js';
import { kasten, bodenlinie, huerde, querbank, BANK, trapbar, TRAPGRIFF } from './geraete.js';
import { schiebe } from './maschine.js';
import { mitRuhe, OHNE } from './rumpf.js';
import { mitHanteln, STEH } from './frei.js';
import { aufBank } from './ausfall.js';

export const BODEN = -0.03; // Fuss am Boden: etwas darunter, die Hoehe wird bei 0 abgeschnitten. So setzt er beim Landen ohne Abbremsen auf
const LANG = 0.8525, HOCHGEZOGEN = 20; // so weit (Grad) zieht der Fuss in der Luft hoechstens zum Schienbein
/**
 * Bein zum Fuss [zur Seite, Hoehe, Ort der Ferse nach vorn, Ferse angehoben (Grad)]. unten: Hoehe der Unterlage.
 * In der Luft gehen die Zehen mit dem Fuss, und das Bein ist hoechstens gestreckt
 */
export function bein(hw, [x, y, z, w, los], { unten = 0, vorn = [0.12, 0, 1], aus = 0.12 } = {}) {
  const h = Math.max(unten, y), p = w < 0 ? w : w * (los ?? smooth(0, 0.05, h - unten)), n = Math.hypot(aus, 1), frei = smooth(0.03, 0.14, h - unten);
  const setze = (mehr) => { const g = (p + mehr) * Math.PI / 180, c = Math.cos(g), s = Math.sin(g), T = norm([aus, -s * n, c * n]), N = norm(sub([0, c, s], mul(T, c * T[1] + s * T[2]))); return ballen([x, h + 0.018, z + J.zehen[2]], N, T, w - p); };
  let f = setze(0);
  // In der Luft haengt der Fuss locker, statt sich weiter zum Schienbein zu ziehen, als das Sprunggelenk es kann
  for (let i = 0, mehr = 0; i < 4 && frei; i++) {
    const b = ik(hw, f.knoechel, L.oberschenkel, L.unterschenkel, vorn), zu = Math.asin(dot(f.fuss.Z, norm(sub(b.mid, b.end)))) * 180 / Math.PI - HOCHGEZOGEN;
    if (zu < 0.2 && mehr === 0) break;
    mehr = Math.max(0, frei * (mehr + zu)); f = setze(mehr);
  }
  const d = sub(f.knoechel, hw), l = len(d), kurz = weichStrecken(l, 0.822, LANG - 0.001);
  if (l > kurz) { const v = mul(d, kurz / l - 1), um = (q) => ({ ...q, o: add(q.o, v) }); f = { knoechel: add(f.knoechel, v), fuss: um(f.fuss), zehen: um(f.zehen) }; }
  return { ...f, vorn };
}
/** Arm aus Winkeln: [Oberarm in der Seitenansicht (-90 = haengt, 0 = vorn, 90 = oben), Ellbogen gebeugt, Oberarm nach aussen, Unterarm nach aussen]. S: Schultergelenk, b: amKoerper() des Brustkorbs, hand: so weit (Grad) haengt die Hand dem Unterarm nach */
export function arm(b, [o, e, aus = 0.12, ein = 0.05], hand = 0) {
  const d = norm(add(dirDeg(o), [aus, 0, 0])), h = smooth(-0.1, 1, d[1]), S = b.p(add(J.schulter, [-0.014 * h, 0.045 * h, 0])), E = add(S, mul(d, L.oberarm)), u = norm(add(dirDeg(o + e), [ein, 0, 0])), W = add(E, mul(u, 0.23));
  return { ort: W, oben: [1, 0.05, 0], finger: hand ? add(dirDeg(o + e + hand), [ein, 0, 0]) : u, form: 'locker', pol: add(mul(sub(E, mul(add(S, W), 0.5)), 6), dirDeg(o + e / 2 - 90)) };
}
// ---------- Vom Bild zur Bewegung ----------
// Schluesselhaltungen allein wirken wie ein Roboter: alles startet und stoppt zugleich. Darum laeuft jede Angabe weich durch die Haltungen, in denen
// sie nicht genannt ist, Rumpf und Arme folgen etwas versetzt aufeinander, die Haende haengen locker nach, und im Flug gilt die Wurfbahn.
const DT = 0.01, MEHR = 40; // Schritt der Tabelle (Sekunden) und so viele Schritte davor und danach
const FOLGT = { h: [0, 0.014], hx: [0, 0.022], m: [0, 0.012], w: [0.012, 0.028], wende: [0.03, 0.028], kipp: [0.02, 0.03], dreh: [0.012, 0.03], neige: [0, 0.03], beuge: [-0.01, 0.035], kopf: [-0.02, 0.05], al: [-0.014, 0.024], ar: [-0.02, 0.024] }; // Vorlauf und Weichheit in Sekunden
const LEBT = { w: [0.5, 0.45, 2.2], dreh: [0.9, 0.4, 0.9], hx: [0.004, 0.35, 1.9], 'al.0': [1.6, 0.5, 0.3], 'ar.0': [1.6, 0.42, 2.6], 'al.1': [2.4, 0.6, 1.2], 'ar.1': [2.4, 0.5, 4.1], kopf: [0.9, 0.35, 3.3] }; // kleine Schwankungen: Groesse, Hertz, Versatz
/** fahrt und unten wie bei haltungen(). Eine leere Haltung haelt alles an. Fuehrt das Ende wieder zum Anfang, laeuft die Bewegung ueber die Naht weiter */
function natuerlich(liste, fahrt, unten, hand) {
  const { alle } = schluessel(liste), letzte = alle.length - 1, A = alle[0][0], T = alle[letzte][0], G = fahrt(T) - fahrt(0), felder = Object.keys(alle[0][1]);
  const weiter = (k, v, z) => (k === 'h' ? [v[0], v[1] + z] : k === 'li' || k === 're' ? [v[0], v[1], v[2] + z, v[3]] : v), gleich = (a, b) => [a].flat().every((x, i) => Math.abs(x - [b].flat()[i]) < 1e-3);
  const kreis = A === 0 && felder.every((k) => alle[letzte][1][k] === undefined || typeof alle[0][1][k] === 'object' && !Array.isArray(alle[0][1][k]) || gleich(weiter(k, alle[0][1][k], G), alle[letzte][1][k]));
  const bahn = (k) => {
    const fest = k === 'li' || k === 're', l = alle.filter((_, i) => !i || i === letzte || fest || !FOLGT[k] || k in liste[i][1] || !Object.keys(liste[i][1]).length).map(([t, h]) => [t, h[k]]);
    const um = (n) => l.slice(0, -1).map(([t, v]) => [t + n * T, weiter(k, v, n * G)]), voll = kreis ? [...um(-1), ...um(0), ...um(1), [2 * T, weiter(k, l[0][1], 2 * G)]] : l;
    const f = schluessel(voll.map(([t, v]) => [t, { v }]), fest || !FOLGT[k] ? ruhig : fliessend); return (t) => f(t).v;
  };
  const f = Object.fromEntries(felder.map((k) => [k, bahn(k)])), n = Math.ceil((T - A) / DT), zeit = (i) => A + i * DT, tafel = {};
  const zahl = (g, j) => { const a = new Float64Array(n + 1 + 2 * MEHR); for (let i = -MEHR; i <= n + MEHR; i++) { const v = g(zeit(i)); a[i + MEHR] = j === undefined ? v : v[j]; } return a; };
  const glatt = (a, [eilt, sigma]) => { const r = Math.min(MEHR - 4, Math.ceil(2.6 * sigma / DT)), s = Math.round(eilt / DT), g = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-0.5 * (((i - r) * DT) / sigma) ** 2)), w = g.reduce((x, y) => x + y, 0); return a.map((_, i) => { let v = 0; for (let j = -r; j <= r; j++) v += g[j + r] * a[clamp(i + j + s, 0, a.length - 1)]; return v / w; }); };
  const lebt = (a, [g, hz, ph]) => { const d = T - A, w = Math.max(1, Math.round(hz * d)), s = g * Math.min(1, d / 1.6); return a.map((v, i) => v + s * Math.sin(2 * Math.PI * w * zeit(i - MEHR) / d + ph)); };
  for (const k of felder) if (FOLGT[k]) { const v = alle[0][1][k], eins = (j) => { const q = j === undefined ? k : `${k}.${j}`, a = glatt(zahl(f[k], j), FOLGT[k]); return LEBT[q] ? lebt(a, LEBT[q]) : a; }; if (typeof v === 'number') tafel[k] = eins(); else if (Array.isArray(v)) tafel[k] = v.map((_, j) => eins(j)); }
  // Im Flug: die Huefte steigt und faellt wie ein geworfener Ball. Absprung und Landung nehmen dieses Tempo auf
  if (tafel.h && f.li && f.re) {
    const h = tafel.h[0], N = h.length, frei = Array.from({ length: N }, (_, i) => { const t = zeit(i - MEHR), u = unten(kreis ? ((t % T) + T) % T : clamp(t, A, T)); return f.li(t)[1] > u[0] + 0.004 && f.re(t)[1] > u[1] + 0.004; }), roh = h.slice();
    for (let a = 1; a < N; a++) if (frei[a] && !frei[a - 1]) {
      let b = a; while (b < N && frei[b]) b++; if (b >= N) break; a--;
      const D = (b - a) * DT, gerade = (i) => mix(roh[a], roh[b], (i - a) / (b - a)); let H = 0; for (let i = a; i <= b; i++) H = Math.max(H, roh[i] - gerade(i));
      if (D > 0.07 && H > 0.012) {
        for (let i = a; i <= b; i++) { const u = (i - a) / (b - a); h[i] = gerade(i) + 4 * H * u * (1 - u); }
        const v = (roh[b] - roh[a]) / D, stoss = (i0, r, dv) => { for (let j = 1; j <= 20; j++) { const i = i0 + r * j, u = j / 20; if (i >= 0 && i < N) h[i] += r * clamp(dv, -2.6, 2.6) * 0.2 * u * (1 - u) ** 2; } };
        if (a > 3) stoss(a, -1, v + 4 * H / D - (roh[a] - roh[a - 3]) / (3 * DT)); if (b < N - 3) stoss(b, 1, v - 4 * H / D - (roh[b + 3] - roh[b]) / (3 * DT));
      }
      a = b;
    }
  }
  // Die Haende sind schwer und haengen dem Unterarm etwas nach
  for (const k of ['al', 'ar']) if (tafel[k]) { const [o, e] = tafel[k]; tafel[`${k}h`] = glatt(o.map((v, i) => { const j = Math.max(0, i - 7); return clamp(hand * (o[j] + e[j] - v - e[i]), -32, 32); }), [0, 0.02]); }
  return (t) => {
    const x = clamp((t - A) / DT, 0, n) + MEHR, i = Math.min(n + MEHR - 1, Math.floor(x)), lies = (a) => mix(a[i], a[i + 1], x - i), s = {};
    for (const k of felder) s[k] = tafel[k] ? (Array.isArray(tafel[k]) ? tafel[k].map(lies) : lies(tafel[k])) : f[k](t);
    if (tafel.alh) s.alh = lies(tafel.alh); if (tafel.arh) s.arh = lies(tafel.arh); return s;
  };
}
/**
 * liste: [[Zeit, { h: [Hoehe, vor] der Huefte, w: Rumpf, kopf, beuge, dreh, kipp, m: ganzer Koerper zur linken Seite versetzt, hx: nur die Huefte,
 *   g: ganzer Koerper nach links gedreht (Grad), li, re: Fuesse wie bei bein(), al, ar: Arme wie bei arm() }], ...]
 * Statt der Liste geht auch eine Funktion t -> Haltung.
 * unten(t): Hoehe der Unterlage je Fuss [links, rechts]; vorn(t): { li, re } Richtung der Knie, { aus: [links, rechts] } so weit zeigen die Zehen nach aussen (1 = 45 Grad); fahrt(t): so weit ist der Boden unter der Figur gelaufen; rund(s, t): Haltung danach noch aendern; hand: so stark haengen die Haende dem Unterarm nach
 */
export function haltungen(liste, { fahrt = () => 0, unten = () => [0, 0], vorn, rund, hand = 1.1 } = {}) {
  let tafel = typeof liste === 'function' ? liste : null;
  const bei = (t) => { const s = (tafel ||= natuerlich(liste, fahrt, unten, hand))(t); return rund ? rund(s, t) : s; };
  const o = (t) => { const s = bei(t), z = fahrt(t); return { ...s, z, huefte: [s.m + s.hx, s.h[0], s.h[1] - z], rumpf: s.w }; };
  const pose = (t, armFrei) => {
    const s = o(t), l = rumpfLage(s), b = amKoerper(l.rumpf), hw = amKoerper(l.becken), [ul, ur] = unten(t), v = vorn ? vorn(t) : {};
    const q = (f, m) => [f[0] + m * s.m, f[1], f[2] - s.z, ...f.slice(3)];
    const p = figur({ ...s, einseitig: false, bein: bein(hw.p(J.huefte), q(s.li, 1), { unten: ul, vorn: v.li, aus: v.aus?.[0] }), beinRe: bein(hw.re.p(J.huefte), q(s.re, -1), { unten: ur, vorn: v.re, aus: v.aus?.[1] }), arm: arm(b, s.al, s.alh), armRe: arm(b.re, s.ar, s.arh), ...(armFrei ? armFrei(s, b, t) : {}) });
    if (!s.g) return p;
    const r = s.g * Math.PI / 180, c = Math.cos(r), n = Math.sin(r);
    return kippe(p, [[c, 0, -n], Y, [n, 0, c]], [0, 0, 0]);
  };
  return { bei: o, pose };
}

// ---------- Haltungen, aus denen die Spruenge bestehen. z: Ort der Fuesse ----------
export const HAENGT = [-94, 14, 0.12, 0.04], ZURUECK = [-146, 14, 0.14, 0.04], VOR = [38, 26, 0.1, 0.0], HOCH = [74, 14, 0.16, 0.04], LANDET = [-30, 34, 0.24, 0.02];
/** Bei Huerden schwingen die Arme kurz und mit gebeugten Ellbogen, die Haende bleiben ruhig in der Linie des Unterarms */
const ARMZUG = [-124, 46, 0.16, 0.04], HANDRUHE = 0.15;
export const beide = (y, z, w, x = 0.13) => ({ li: [x, y, z, w], re: [x, y, z, w] }), arme = (a) => ({ al: a, ar: a });
export const GRUND = { m: 0, hx: 0, g: 0, dreh: 0, beuge: 0, kipp: 0, wende: 0 };
export const steht = (z = 0, y = 0) => ({ h: [STEH + y, z], w: 89, kopf: 0, beuge: 0, ...beide(y + BODEN, z, 0), ...arme(HAENGT) });
/** Ausholen: Huefte zurueck, Arme hinten */
export const holt = (z = 0, y = 0, tief = 0.62) => ({ h: [y + tief, z - 0.19], w: 50, kopf: -20, ...beide(y + BODEN, z, 0), ...arme(ZURUECK) });
/** Letzter Augenblick am Boden: alles gestreckt, auf den Ballen */
export const streckt = (z = 0, y = 0, vor = 0.07) => ({ h: [y + 0.985, z + vor], w: 87, kopf: -4, ...beide(y + BODEN, z, 52) });
/** Aufsetzen auf den Ballen und abfedern */
export const setzt = (z = 0, y = 0) => ({ h: [y + 0.87, z - 0.03], w: 78, kopf: -6, ...beide(y + BODEN, z, 20) });
export const federt = (z = 0, y = 0, tief = 0.64) => ({ h: [y + tief, z - 0.17], w: 54, kopf: -18, ...beide(y + BODEN, z, 0), ...arme(LANDET) });

const RUHE = { hueft: 32, knie: 35, heb: 45 };
/** Boden, Linien oder Huerden, die mit fahrt(t) nach hinten laufen. abstand: so weit liegen sie auseinander, rand: hier werden sie unsichtbar klein */
export function bodenlinien(fahrt, abstand = 0.5, { bau = bodenlinie, start = 0, rand = 1.1, blende = 0.35, halb, senkrecht = false, lage: M } = {}) {
  const n = 2 * Math.ceil(rand / abstand) + 1, ganz = n * abstand;
  return {
    teile: () => Array.from({ length: n }, () => bau(halb).done()),
    lage: (t) => Array.from({ length: n }, (_, i) => {
      const z = ((i * abstand + start - fahrt(t) + ganz / 2) % ganz + ganz) % ganz - ganz / 2, s = Math.max(0.001, 1 - smooth(rand - blende, rand, Math.abs(z)));
      const d = s < 0.02 ? 0.001 : 1, q = senkrecht ? [d, 0, 0, 0, 0, s, 0, 0, 0, 0, d, 0, 0, 0, z, 1] : [s, 0, 0, 0, 0, d, 0, 0, 0, 0, d, 0, 0, 0, z, 1];
      return M ? M(q) : q;
    }),
  };
}
/** Aus Schluesselhaltungen, Takt und Geraet eine Uebung machen */
export function sprung(liste, takt, { fahrt, unten, vorn, rund, hand, geraet, linien, arme: armFrei, PLATZ = [1, 0], KAMERA, ruhe = RUHE } = {}) {
  const f = haltungen(liste, { fahrt, unten, vorn, rund, hand });
  return {
    ...eigenerTakt(takt), ...mitRuhe((t) => f.pose(t, armFrei), { form: armFrei ? undefined : 'locker', ...ruhe }), PLATZ, ...OHNE,
    ...(linien ? { bewegt: (t) => linien.lage(t) } : {}),
    geraet: () => { const m = new Mesh(); if (geraet) geraet(m); return { fest: m.done(), teile: linien ? linien.teile() : [] }; },
    KAMERA: { az: 30, el: 7, ziel: [0, 1.08, 0], breite: 2.2, hoehe: 2.5, ...KAMERA },
  };
}
/** Anspannung: ruhig, beim Absprung und bei der Landung hoch */
const kraft = (T, ab, an) => [[0, 0.3], [ab - 0.5, 0.65], [ab - 0.1, 1], [ab + 0.12, 0.5], [an, 0.6], [an + 0.2, 0.95], [an + 0.8, 0.4], [T, 0.3]];

// ---------- Auf der Stelle ----------
/** Ein Sprung nach oben: holen, strecken, fliegen, landen. flug: Haltung im hoechsten Punkt, h: Sprunghoehe */
function hoch({ h = 0.27, start = holt(), tief, flug = {}, warte = 0, mitArmen = true }) {
  const t1 = 0.95 + warte, ab = t1 + 0.34, oben = ab + 0.32, an = oben + 0.32, T = an + 2.0, A = mitArmen ? null : arme(start.al);
  const liste = [
    [0, { ...GRUND, ...steht(), ...(A || {}) }], [0.25, {}], [t1 - warte, start], ...(warte ? [[t1, {}]] : []), [ab, { ...streckt(), ...arme(HOCH), ...(A || {}) }],
    [oben, { h: [0.985 + h, 0.02], w: 89, kopf: 0, ...beide(h - 0.01, -0.03, 58), ...arme([84, 14, 0.16, 0.04]), ...(A || {}), ...flug }],
    [an, { ...setzt(), beuge: 0, ...arme([-6, 28, 0.24, 0.02]), ...(A || {}) }], [an + 0.28, { ...federt(0, 0, tief), ...(A || {}) }], [an + 0.55, {}], [T - 0.15, { ...steht(), ...(A || {}) }], [T, {}],
  ];
  return { liste, ab, oben, an, T, takt: { T, luft: [[0, 0.4], [t1 - 0.1, 1], [ab, 0.7], [oben, 0], [an, 0.3], [an + 0.5, 0.8], [T - 0.4, 0.1], [T, 0.4]], last: kraft(T, ab, an), phasen: [[0, 'ab'], [t1 + 0.02, 'hoch'], [an - 0.04, 'landen']] } };
}
const LANG_OBEN = { ziel: [0, 1.26, 0], breite: 2.4, hoehe: 2.9 }; // Ausschnitt fuer gestreckte Arme im Flug
export function strecksprung() { const s = hoch({}); return sprung(s.liste, s.takt, { KAMERA: LANG_OBEN }); }
/** Aus der tiefen Hocke, unten kurz warten. Die Haende sind hinter dem Kopf gedacht: die Arme bleiben hier vor dem Koerper */
export function hockenStrecksprung() {
  const s = hoch({ start: { h: [0.5, -0.235], w: 56, kopf: -20, ...beide(BODEN, 0, 0, 0.16), ...arme([-22, 26, 0.12, -0.05]) }, warte: 0.7, h: 0.25 });
  return sprung(s.liste, s.takt, { KAMERA: LANG_OBEN });
}
/** Beide Knie zur Brust */
export function hocksprung() {
  const s = hoch({ h: 0.33, flug: { h: [1.3, -0.02], w: 80, beuge: 14, kopf: 4, li: [0.12, 0.77, 0.04, 18], re: [0.12, 0.77, 0.04, 18], ...arme([-28, 46, 0.3, 0.05]) } });
  return sprung(s.liste, s.takt, { PLATZ: [1, 0], KAMERA: { az: 24 } });
}
/** Mit Kurzhanteln: die Arme haengen und schwingen nicht mit */
export function hantelsprung() {
  const s = hoch({ h: 0.2, start: { ...holt(0, 0, 0.6), w: 58 }, mitArmen: false }), f = haltungen(s.liste);
  const griff = (o, b, z) => { const S = b.p(J.schulter); return { griff: [S[0] + 0.065, S[1] - 0.553, S[2] + 0.02 - z], achse: [-0.1, 0, 1], pol: [0.2, 0, -1] }; };
  const pose = (t) => f.pose(t, (o, b) => ({ arm: griff(o, b, 0), armRe: griff(o, b.re, 0) }));
  return mitHanteln({ ...eigenerTakt(s.takt), ...mitRuhe(pose, { hueft: 32, knie: 35, flach: false }), PLATZ: [1, 0], KAMERA: { az: 30, el: 7, ziel: [0, 1.0, 0], breite: 2.2, hoehe: 2.35 } });
}
/** Sprung mit der Trap-Bar: die Stange haengt die ganze Zeit an den Armen, nach der Landung federt der Koerper nur ab */
export function trapbarsprung() {
  const T = 2.7, GX = TRAPGRIFF;
  const liste = [
    [0, { ...GRUND, ...steht() }], [0.3, {}], [0.9, { h: [0.74, -0.15], w: 60, kopf: -13 }], [1.2, streckt(0, 0, 0.04)],
    [1.42, { h: [1.12, 0.02], w: 89, ...beide(0.12, -0.03, 50) }], [1.64, setzt()], [1.86, { ...federt(0, 0, 0.72), w: 60 }], [2.45, { ...steht() }], [T, {}],
  ], f = haltungen(liste);
  const mitte = (t) => { const S = amKoerper(rumpfLage(f.bei(t)).rumpf).p([0, J.schulter[1], J.schulter[2]]); return [0, S[1] - 0.56, mix(S[2], 0.03, 0.75)]; };
  const pose = (t) => { const m = mitte(t), a = { griff: [GX, m[1], m[2]], achse: Z, pol: [0.4, 0, -1], fest: true }; return f.pose(t, () => ({ arm: a, armRe: a })); };
  return {
    ...eigenerTakt({ T, luft: [[0, 0.3], [0.85, 1], [1.4, 0], [2.1, 0.6], [T, 0.3]], last: [[0, 0.5], [0.8, 0.8], [1.1, 1], [1.4, 0.5], [1.85, 0.95], [T, 0.5]], phasen: [[0, 'ab'], [0.92, 'hoch'], [1.6, 'landen']] }),
    ...mitRuhe(pose, { hueft: 32, knie: 35, flach: false }), PLATZ: [1, 0], bewegt: (t) => [schiebe(mitte(t))], geraet: () => ({ fest: new Mesh().done(), teile: [trapbar().done()] }),
    KAMERA: { az: 34, el: 9, ziel: [0, 0.96, 0], breite: 2.4, hoehe: 2.3 },
  };
}
/** Kleine schnelle Spruenge aus dem Fussgelenk. ein: nur auf dem linken Bein */
export function pogo(ein) {
  const D = ein ? 0.62 : 0.56, h = ein ? 0.09 : 0.13, A = [-72, 52, 0.22, 0.02], B = [-58, 60, 0.24, 0.02], frei = (y) => (ein ? { re: [0.1, 0.26 + y, -0.22, 40] } : {});
  const b = ein ? { kipp: -1.5, hx: -0.035 } : {};
  const liste = [
    [0, { ...GRUND, ...b, h: [0.885, 0.0], w: 87, kopf: 0, ...beide(BODEN, 0, 12, 0.1), ...arme(A), ...frei(0) }], [D * 0.27, { h: [0.965, 0.05], w: 87, ...beide(BODEN, 0, 44, 0.1), ...arme(B), ...frei(0.05) }],
    [D * 0.6, { h: [0.965 + h, 0.03], ...beide(h - 0.02, -0.01, 34, 0.1), ...frei(h + 0.02) }], [D * 0.92, { h: [0.915, 0.01], ...beide(BODEN, 0, 22, 0.1), ...arme(A), ...frei(0.02) }], [D, { h: [0.885, 0.0], ...beide(BODEN, 0, 12, 0.1), ...frei(0) }],
  ];
  const o = sprung(liste, { T: D, luft: [[0, 0.5], [D, 0.5]], last: [[0, 1], [D * 0.35, 0.7], [D * 0.7, 0.55], [D, 1]], phasen: [[0, 'hoch'], [D * 0.5, 'ab']] }, { PLATZ: 1, KAMERA: { az: 24, ziel: [0, 0.98, 0], hoehe: 2.25, breite: 1.9 }, ruhe: { hueft: 10, knie: 12, heb: 30, einseitig: !!ein } });
  // Atem und Anzeige laufen ueber mehrere Spruenge, sonst flackern sie
  const N = 8, T = D * N, alt = o.ablauf;
  o.DAUER = T; o.ablauf = (t) => { t = ((t % T) + T) % T; const s = alt(t), u = t / T; return { ...s, t, luft: 0.5 - 0.5 * Math.cos(4 * Math.PI * u), phase: u % 0.5 < 0.25 ? 'ab' : 'hoch', anteil: u }; };
  return ein ? einbeinig(o) : o;
}
/** Nur das linke Bein leuchtet */
const einbeinig = (o) => ({ ...o, pose: ((p) => (k) => (k < 0 ? p(k) : { ...p(k), einseitig: true }))(o.pose) });
/** Wechselspruenge im Ausfallschritt: die Beine tauschen in der Luft */
export function wechsel() {
  const D = 1.75, V = [0.1, BODEN, 0.3, 0], H = [0.1, BODEN, -0.42, 48], tief = { h: [0.55, -0.04], w: 84, kopf: -4 }, halb = (t, a, b, l, r) => [
    [t, { ...tief, [a]: V, [b]: H, [l]: [-128, 62, 0.14, 0.02], [r]: [-52, 78, 0.12, -0.05] }], [t + 0.3, { h: [0.51, -0.04] }],
    [t + 0.72, { h: [0.9, 0.02], w: 88, [a]: [0.1, BODEN, 0.3, 40], [b]: [0.1, BODEN, -0.42, 66], [l]: [-90, 60, 0.2, 0.02], [r]: [-90, 60, 0.2, 0.02] }],
    [t + 1.0, { h: [1.13, 0.0], [a]: [0.1, 0.27, 0.0, 40], [b]: [0.1, 0.27, -0.06, 40] }], [t + 1.3, { h: [0.88, -0.03], w: 87, [a]: [0.1, BODEN, -0.42, 56], [b]: [0.1, BODEN, 0.3, 6], [l]: [-62, 74, 0.14, 0], [r]: [-118, 66, 0.14, 0] }],
  ];
  const liste = [[0, GRUND], ...halb(0, 'li', 're', 'al', 'ar'), ...halb(D, 're', 'li', 'ar', 'al'), [2 * D, { ...tief, li: V, re: H, al: [-128, 62, 0.14, 0.02], ar: [-52, 78, 0.12, -0.05] }]];
  liste[0][1] = { ...GRUND, ...liste[1][1] }; liste.splice(1, 1);
  const zwei = (l) => [...l, ...l.slice(1).map(([t, v]) => [t + D, v])];
  return sprung(liste, {
    T: 2 * D, luft: zwei([[0, 0.9], [0.3, 1], [0.95, 0.1], [1.4, 0.5], [D, 0.9]]), last: zwei([[0, 0.9], [0.55, 1], [0.95, 0.45], [1.3, 0.6], [1.6, 0.95], [D, 0.9]]),
    phasen: [[0, 'ab'], [0.32, 'hoch'], [1.28, 'ab'], [D + 0.32, 'hoch'], [D + 1.28, 'ab']],
  }, { PLATZ: [1, 0], KAMERA: { az: 26, ziel: [0, 1.02, -0.04], hoehe: 2.35, breite: 2.1 } });
}
/** Halbe Drehung in der Luft, dann zurueck */
export function drehsprung() {
  const s = hoch({ h: 0.24 }), D = s.an + 1.25, eine = (t0, von, nach) => [
    [t0, { ...steht(), g: von }], [t0 + 0.75, { ...holt(0, 0, 0.66), w: 58, dreh: Math.sign(von - nach) * 12 }], [t0 + s.ab - 0.2, { ...streckt(), ...arme(HOCH), g: von + (nach - von) * 0.02, dreh: Math.sign(nach - von) * 16 }],
    [t0 + s.oben - 0.2, { h: [1.24, 0], w: 89, ...beide(0.25, -0.02, 52), ...arme([20, 60, 0.2, -0.1]), g: (von + nach) / 2, dreh: 0 }], [t0 + s.an - 0.2, { ...setzt(), g: nach - (nach - von) * 0.02, ...arme([-20, 40, 0.3, 0.05]) }], [t0 + s.an + 0.08, { ...federt(), g: nach }], [t0 + s.an + 0.35, {}],
  ];
  const t = s.takt, zwei = (l) => [...l.map(([a, v]) => [a, v]), ...l.slice(1).map(([a, v]) => [a + D, v])];
  return sprung([[0, { ...GRUND, ...steht() }], ...eine(0.001, 0, 180), ...eine(D, 180, 0), [2 * D, { ...steht(), g: 0 }]], {
    T: 2 * D, luft: zwei([[0, 0.4], [0.75, 1], [1.4, 0], [1.9, 0.6], [D, 0.4]]), last: zwei([[0, 0.3], [0.8, 0.8], [1, 1], [1.4, 0.45], [s.an, 0.95], [D, 0.3]]),
    phasen: [0, D].flatMap((a) => [[a, 'ab'], [a + 0.78, 'hoch'], [a + s.an - 0.22, 'landen']]),
  }, { KAMERA: { ...LANG_OBEN, az: 34 } });
}

// ---------- Zur Seite ----------
const gespiegelt = ({ li, re, al, ar, m = 0, hx = 0, kipp = 0, dreh = 0, ...s }) => ({ ...s, li: re, re: li, al: ar, ar: al, m: -m, hx: -hx, kipp: -kipp, dreh: -dreh });
/** Eine Haelfte und ihr Spiegelbild hintereinander: hin und zurueck. halb: Schluesselhaltungen mit allen Angaben, D: ihre Dauer */
function hinUndZurueck(halb, D, takt, o) {
  const voll = []; let v = GRUND; for (const [t, s] of halb) { v = { ...v, ...s }; voll.push([t, v]); }
  const liste = [...voll, ...voll.map(([t, s]) => [t + D, gespiegelt(s)]), [2 * D, voll[0][1]]], zwei = (l) => [...l, ...l.slice(1).map(([t, w]) => [t + D, w])];
  return sprung(liste, { T: 2 * D, luft: zwei(takt.luft), last: zwei(takt.last), phasen: [...takt.phasen, ...takt.phasen.map(([t, n]) => [t + D, n])] }, o);
}
/** Skatersprung: von einem Bein auf das andere, das freie Bein kreuzt hinten. Start auf dem rechten Bein (aussen rechts) */
export function skater(o) {
  const M = 0.44, D = 1.7, frei = [-0.16, 0.12, -0.42, 40];
  const tief = { m: -M, hx: 0.07, h: [0.66, -0.12], w: 52, kipp: 5, dreh: -14, kopf: -16, re: [0.1, BODEN, 0, 0], li: frei, al: [-40, 50, 0.1, -0.35], ar: [-150, 30, 0.2, 0.05] };
  return hinUndZurueck([
    [0, tief], [0.42, { h: [0.62, -0.13] }], [0.8, { m: -M, hx: 0.28, h: [0.9, 0], w: 74, kipp: -12, dreh: 0, kopf: -6, re: [0.1, BODEN, 0, 46], li: [0.3, 0.12, -0.1, 30], al: [-70, 40, 0.4, 0.2], ar: [-80, 50, 0.3, 0.05] }],
    [1.05, { m: 0, hx: 0, h: [1.0, -0.02], w: 74, kipp: 0, re: [0.26, 0.2, -0.14, 44], li: [0.22, 0.17, 0, 26] }], [1.32, { m: M, hx: -0.12, h: [0.85, -0.04], w: 68, kipp: -6, li: [0.1, BODEN, 0, 14], re: [0.08, 0.16, -0.34, 44], al: [-120, 36, 0.24, 0.05], ar: [-56, 48, 0.14, -0.2] }],
  ], D, { luft: [[0, 0.9], [0.42, 1], [1.05, 0.1], [D, 0.9]], last: [[0, 0.85], [0.6, 1], [1.05, 0.45], [1.35, 0.8], [D, 0.85]], phasen: [[0, 'ab'], [0.45, 'hoch'], [1.3, 'ab']] }, { PLATZ: [0, 1], KAMERA: { az: 66, ziel: [0, 0.9, 0], breite: 2.45, hoehe: 2.1 }, ...o });
}
/** Kleine schnelle Spruenge seitlich ueber eine Linie */
export function linie() {
  const M = 0.17, D = 0.6, A = arme([-66, 58, 0.22, 0.02]), f = (y, w, x = 0) => ({ li: [0.09 + x, y, 0, w], re: [0.09 - x, y, 0, w] });
  const o = hinUndZurueck([
    [0, { m: -M, hx: 0.03, h: [0.845, -0.03], w: 82, kopf: 6, ...f(BODEN, 10), ...A }], [D * 0.34, { m: -M, hx: 0.1, h: [0.94, 0.02], w: 84, ...f(BODEN, 42) }], [D * 0.62, { m: 0, hx: 0, h: [1.035, 0.01], ...f(0.11, 34) }], [D * 0.9, { m: M, hx: -0.05, h: [0.89, -0.01], ...f(BODEN, 20) }],
  ], D, { luft: [[0, 0.5], [D, 0.5]], last: [[0, 1], [D * 0.6, 0.55], [D, 1]], phasen: [[0, 'hoch'], [D * 0.62, 'ab']] }, { PLATZ: 1, KAMERA: { az: 56, ziel: [0, 0.96, 0], breite: 1.95, hoehe: 2.2 }, ruhe: { hueft: 16, knie: 20, heb: 30 }, geraet: (m) => m.box([0, 0.0025, 0.02], [0.02, 0.0025, 0.62], 0.002, [X, Y, Z], 3) });
  const N = 3, T = o.DAUER * N, alt = o.ablauf;
  return { ...o, DAUER: T, ablauf: (t) => { t = ((t % T) + T) % T; const u = t / T; return { ...alt(t), t, luft: 0.5 - 0.5 * Math.cos(4 * Math.PI * u), phase: u % 0.5 < 0.25 ? 'ab' : 'hoch', anteil: u }; } };
}
/** Seitlich ueber eine Huerde und zurueck */
export function huerdeSeit() {
  const M = 0.37, D = 1.75, f = (y, z, w) => ({ li: [0.12, y, z, w], re: [0.12, y, z, w] });
  return hinUndZurueck([
    [0, { m: -M, hx: 0.02, h: [0.66, -0.17], w: 56, kopf: -14, ...f(BODEN, 0, 0), ...arme([-52, 54, 0.22, 0.02]) }], [0.4, { h: [0.62, -0.18], w: 52, ...arme(ARMZUG) }], [0.76, { hx: 0.16, h: [0.975, 0.05], w: 86, kopf: -4, ...f(BODEN, 0, 50), ...arme([12, 52, 0.16, 0.02]) }],
    [1.06, { m: 0, hx: 0, h: [1.22, 0], w: 78, ...f(0.52, 0.0, 26), ...arme([0, 58, 0.24, 0.02]) }], [1.38, { m: M, hx: -0.1, h: [0.87, -0.04], w: 74, ...f(BODEN, 0, 18), ...arme([-20, 40, 0.24, 0.02]) }],
  ], D, { luft: [[0, 0.8], [0.4, 1], [1.05, 0], [D, 0.8]], last: [[0, 0.85], [0.6, 1], [1.05, 0.45], [1.5, 0.95], [D, 0.85]], phasen: [[0, 'ab'], [0.42, 'hoch'], [1.34, 'ab']] }, {
    hand: HANDRUHE, KAMERA: { az: 62, ziel: [0, 1.14, 0], breite: 2.5, hoehe: 2.65 },
    geraet: (m) => m.versetzt([0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0.02, 1], () => m.dazu(huerde())),
  });
}

// ---------- Nach vorn: der Boden laeuft mit ----------
/** Alle Orte einer Haltung um z nach vorn */
const vor = (s, z) => ({ ...s, ...(s.h ? { h: [s.h[0], s.h[1] + z] } : {}), ...(s.li ? { li: [s.li[0], s.li[1], s.li[2] + z, s.li[3]] } : {}), ...(s.re ? { re: [s.re[0], s.re[1], s.re[2] + z, s.re[3]] } : {}) });
/** Fluglage beim Weitsprung: erst gestreckt nach hinten, dann die Beine vor. t0 Absprung, d Dauer, W Weite */
const weit = (t0, d, W, h = 0.2) => [
  [t0, { ...streckt(), h: [0.93, 0.27], w: 66, kopf: -14, ...arme([64, 14, 0.14, 0.03]), ...beide(BODEN, 0, 62) }], [t0 + d * 0.45, { h: [0.93 + h, 0.27 + W * 0.36], w: 70, kopf: -6, ...beide(0.42, W * 0.36 + 0.1, 40), ...arme([58, 20, 0.14, 0.03]) }],
  [t0 + d * 0.8, { h: [0.93 + h * 0.4, 0.14 + W * 0.72], w: 62, ...beide(0.2, W * 0.94, -4), ...arme([10, 24, 0.16, 0.02]) }], [t0 + d, { h: [0.72, W - 0.3], w: 56, kopf: -14, ...beide(BODEN, W, 0), ...arme([-30, 26, 0.18, 0.02]) }],
];
/** Standweitsprung. serie: Landung ist gleich das naechste Ausholen. W: Weite, schnitt: am Ende ausblenden, wenn das Geraet nicht wieder am Anfang steht */
export function weitsprung(serie, { W = serie ? 1.35 : 1.5, schnitt = false } = {}) {
  const d = 0.62, t1 = serie ? 0.45 : 1.0, ab = t1 + 0.34, an = ab + d, T = serie ? an + 0.36 : an + 1.9;
  const anfang = serie ? { ...holt(0, 0, 0.57), w: 48 } : steht();
  const liste = serie ? [[0, { ...GRUND, ...anfang }], [t1 - 0.1, { h: [0.6, -0.12], w: 46 }], ...weit(ab, d, W), [T, vor(anfang, W)]]
    : [[0, { ...GRUND, ...steht() }], [0.25, {}], [t1, { ...holt(0, 0, 0.6), w: 46 }], ...weit(ab, d, W), [an + 0.3, vor({ ...federt(0, 0, 0.52), h: [0.52, -0.2], w: 50 }, W)], [an + 0.55, {}], [T - 0.1, vor(steht(), W)], [T, {}]];
  const fahrt = (t) => ruhig(t, serie ? [[0, 0], [ab, 0.27 + 0.14], [an, W - 0.16], [T, W]] : [[0, 0], [t1, -0.05], [ab, 0.2], [an, W - 0.2], [an + 0.5, W - 0.08], [T, W]]);
  return { fahrt, ...sprung(liste, {
    T, ...(schnitt ? { schnitt } : {}), luft: serie ? [[0, 0.8], [t1, 1], [ab + 0.3, 0], [T, 0.8]] : [[0, 0.4], [t1, 1], [ab + 0.3, 0.1], [an + 0.4, 0.8], [T - 0.4, 0.1], [T, 0.4]],
    last: serie ? [[0, 0.95], [ab - 0.1, 1], [ab + 0.3, 0.5], [an, 0.7], [T, 0.95]] : kraft(T, ab, an), phasen: serie ? [[0, 'ab'], [t1 - 0.05, 'hoch'], [an - 0.04, 'landen']] : [[0, 'ab'], [t1, 'hoch'], [an - 0.05, 'landen']],
  }, { fahrt, linien: bodenlinien(fahrt, W / 3, { start: 0.2 }), KAMERA: { az: 20, ziel: [0, 1.08, 0], breite: 2.6, hoehe: 2.6 } }) };
}
/** Auf dem linken Bein nach vorn springen. n = 1: ein Sprung mit fester Landung, 3: drei Spruenge am Stueck */
export function einbeinWeit(n) {
  const W = n === 1 ? 1.1 : 1.0, d = 0.55, t1 = 1.0, liste = [], fahrtP = [[0, 0], [t1, -0.03]], last = [[0, 0.4], [t1 - 0.2, 0.75]], luft = [[0, 0.4], [t1, 1]], phasen = [[0, 'ab'], [t1 - 0.02, 'hoch']];
  const FREI = [0.09, 0.27, -0.22, 36], st = { h: [0.9, 0.01], w: 88, kopf: 0, li: [0.07, BODEN, 0, 0], re: FREI, ...arme([-90, 24, 0.2, 0.05]), hx: -0.045 }, mZ = (s, z) => vor(s, z);
  const tief = { h: [0.66, -0.13], w: 54, kopf: -16, li: [0.07, BODEN, 0, 0], re: [0.09, 0.24, -0.4, 50], ...arme([-140, 24, 0.18, 0.04]) };
  liste.push([0, { ...GRUND, ...st }], [0.25, {}], [t1, tief]);
  let t = t1 + 0.32;
  for (let i = 0; i < n; i++) {
    const z = i * W;
    liste.push([t, mZ({ h: [0.93, 0.25], w: 72, kopf: -8, li: [0.07, BODEN, 0, 60], re: [0.09, 0.5, 0.2, 20], ...arme([24, 40, 0.16, 0.02]) }, z)], [t + d * 0.5, mZ({ h: [1.07, 0.25 + W * 0.36], w: 78, li: [0.07, 0.36, W * 0.3, 44], re: [0.09, 0.4, 0.28 + W * 0.2, 24], ...arme([0, 50, 0.26, 0.05]) }, z)],
      [t + d, mZ({ h: [0.83, W - 0.18], w: 68, kopf: -10, li: [0.07, BODEN, W, 4], re: [0.09, 0.28, W - 0.36, 40], ...arme([-60, 40, 0.32, 0.1]) }, z)]);
    fahrtP.push([t, z + 0.18], [t + d, z + W - 0.12]); last.push([t - 0.08, 1], [t + 0.25, 0.5], [t + d + 0.15, 0.95]); luft.push([t + 0.25, i % 2 ? 0.5 : 0.05], [t + d, 0.4]);
    if (i < n - 1) { liste.push([t + d + 0.2, mZ({ h: [0.7, W - 0.02], w: 60, re: [0.09, 0.26, W - 0.38, 50], ...arme([-130, 40, 0.2, 0.05]) }, z)]); phasen.push([t + d - 0.03, 'landen'], [t + d + 0.2, 'hoch']); t += d + 0.48; } else t += d;
  }
  const G = n * W, T = t + 2.0;
  liste.push([t + 0.28, vor({ ...tief, h: [0.64, -0.13], w: 58, re: [0.09, 0.22, -0.38, 46], ...arme([-24, 40, 0.34, 0.08]) }, G)], [t + 0.7, {}], [T - 0.1, vor(st, G)], [T, {}]);
  fahrtP.push([t + 0.6, G - 0.06], [T, G]); last.push([t + 0.8, 0.8], [T, 0.4]); luft.push([t + 0.5, 0.9], [T - 0.5, 0.1], [T, 0.4]); phasen.push([t - 0.04, 'landen']);
  const fahrt = (q) => ruhig(q, fahrtP);
  return einbeinig(sprung(liste, { T, luft, last, phasen }, { fahrt, linien: bodenlinien(fahrt, n === 1 ? W / 2 : G / 6, { start: 0.2 }), PLATZ: [1, 0], KAMERA: { az: 20, ziel: [0, 0.96, 0], breite: 2.4, hoehe: 2.3 }, ruhe: { ...RUHE, einseitig: true } }));
}
/** Ueber eine Huerde nach der anderen */
export function huerdenVor() {
  const W = 1.1, D = 1.5, ab = 0.62, an = 1.24, A = { h: [0.64, -0.16], w: 54, kopf: -14, ...beide(BODEN, 0, 0, 0.12), ...arme([-52, 54, 0.22, 0.02]) };
  const liste = [
    [0, { ...GRUND, ...A }], [0.28, { h: [0.6, -0.13], w: 52, ...arme(ARMZUG) }], [ab, { h: [0.955, 0.17], w: 80, kopf: -6, ...beide(BODEN, 0, 56, 0.12), ...arme([12, 52, 0.16, 0.02]) }], [0.92, { h: [1.24, W * 0.52], w: 74, ...beide(0.56, W * 0.52 - 0.02, 24, 0.12), ...arme([2, 58, 0.2, 0.02]) }],
    [an, { h: [0.86, W - 0.08], w: 70, kopf: -8, ...beide(BODEN, W, 18, 0.12), ...arme([-22, 56, 0.24, 0.02]) }], [D, vor(A, W)],
  ];
  const fahrt = (t) => ruhig(t, [[0, 0], [ab, 0.24], [an, W - 0.1], [D, W]]), lauf = bodenlinien(fahrt, W, { bau: huerde, start: W / 2 + 0.05, rand: 1.75, senkrecht: true });
  return sprung(liste, { T: D, luft: [[0, 0.8], [0.3, 1], [0.95, 0], [D, 0.8]], last: [[0, 0.95], [ab - 0.05, 1], [0.95, 0.45], [an, 0.7], [D, 0.95]], phasen: [[0, 'ab'], [0.3, 'hoch'], [an - 0.04, 'ab']] }, { fahrt, linien: lauf, hand: HANDRUHE, KAMERA: { az: 24, ziel: [0, 1.16, 0], breite: 2.6, hoehe: 2.75 } });
}

// ---------- Mit dem Kasten ----------
const KA = 0.5, KZ = 0.62; // Hoehe des Kastens und seine Mitte vor der Startstellung
/** Rueckwaerts herunter: erst das rechte, dann das linke Bein. t: Beginn, H: Kastenhoehe, z: Ort der Fuesse oben */
const herunter = (t, H, z) => [
  [t, steht(z, H)], [t + 0.5, { h: [H + 0.76, z - 0.12], w: 70, kopf: 10, re: [0.13, H + 0.06, z - 0.3, 30], li: [0.13, H + BODEN, z, 0], ...arme([-70, 30, 0.2, 0.05]) }],
  [t + 1.05, { h: [0.72, 0.1], w: 66, re: [0.13, BODEN, 0, 22], li: [0.13, H + BODEN, z, 0] }], [t + 1.28, { h: [0.82, -0.02], w: 72, re: [0.13, BODEN, 0, 0], li: [0.13, H + BODEN, z, 20] }], [t + 1.48, { h: [0.85, -0.02], li: [0.13, H + 0.07, z - 0.12, 40] }], [t + 1.8, { h: [0.895, -0.01], w: 82, li: [0.13, H - 0.12, 0.08, 34] }], [t + 2.15, { ...steht() }],
];
/** Hoehe der Unterlage: ueber dem Kasten traegt er */
const oben = (von, bisRe, bisLi, H) => (t) => [t > von && t < bisLi ? H : 0, t > von && t < bisRe ? H : 0];
/** Auf den Kasten springen. sitz: Start im Sitzen auf der Bank, ein: Absprung vom linken Bein */
export function boxsprung({ sitz, ein } = {}) {
  const H = ein ? 0.42 : KA, z = KZ - 0.05, t1 = sitz ? 1.0 : 0.95, ab = t1 + (sitz ? 0.42 : 0.34), fl = 0.58, an = ab + fl, ho = an + 1.0, T = ho + 2.35;
  const SI = { h: [BANK + 0.118, -0.3], w: 84, kopf: 0, ...beide(BODEN, 0, 0, 0.15), ...arme([-70, 40, 0.16, 0.0]) }, frei = [0.09, 0.27, -0.2, 34];
  const E = (s) => (ein ? { ...s, re: frei, li: [0.07, s.li[1], s.li[2], s.li[3]] } : s);
  const start = sitz ? SI : E(steht());
  const abflug = { ...streckt(), h: [0.965, 0.14], w: 80, ...arme(HOCH), ...(ein ? { re: [0.09, 0.42, 0.12, 24], li: [0.07, BODEN, 0, 54] } : beide(BODEN, 0, 56)) };
  const liste = [
    [0, { ...GRUND, hx: ein ? -0.045 : 0, ...start }], [0.25, {}], ...(sitz ? [[t1, { h: [BANK + 0.118, -0.3], w: 56, kopf: -14, ...arme(ZURUECK) }], [t1 + 0.14, { h: [0.58, -0.21], w: 54, ...arme([-122, 16, 0.14, 0.04]) }]] : [[t1, { ...holt(), ...(ein ? { h: [0.68, -0.14], w: 54, li: [0.07, BODEN, 0, 0], re: [0.09, 0.24, -0.38, 46] } : {}) }]]),
    [ab, abflug], [ab + fl * 0.52, { h: [H + 0.83, z * 0.55], w: 72, hx: 0, ...beide(H + 0.17, z * 0.72, 26), ...(ein ? { li: [0.1, H + 0.14, z * 0.66, 30] } : {}), ...arme([30, 40, 0.18, 0.02]) }],
    [an, { h: [H + 0.68, z - 0.13], w: 60, kopf: -14, ...beide(H + BODEN, z, 0), ...arme([-18, 34, 0.2, 0.02]) }], [an + 0.24, { h: [H + 0.6, z - 0.17], w: 54, ...arme(LANDET) }], [an + 0.4, {}],
    ...herunter(ho, H, z).map(([t, s]) => (sitz || ein ? [t, s] : [t, s])),
  ];
  // Zurueck zum Anfang: hinsetzen oder das freie Bein heben
  liste.push(...(sitz ? [[T + 0.35, SI], [T + 0.5, {}]] : ein ? [[T + 0.2, { ...start, hx: -0.045 }], [T + 0.3, {}]] : [[T, {}]]));
  const TT = liste[liste.length - 1][0];
  const o = sprung(liste, {
    T: TT, luft: [[0, 0.4], [t1, 1], [ab + 0.3, 0], [an + 0.4, 0.7], [ho, 0.2], [ho + 1, 0.9], [TT, 0.4]], last: [[0, sitz ? 0.25 : 0.35], [t1 - 0.1, 0.7], [ab - 0.08, 1], [ab + 0.25, 0.5], [an + 0.15, 0.9], [ho, 0.4], [ho + 0.8, 0.55], [TT, sitz ? 0.25 : 0.35]],
    phasen: [[0, 'ab'], [t1 + 0.02, 'hoch'], [an - 0.04, 'landen'], [ho + 0.1, 'zurueck']],
  }, {
    unten: oben(ab + fl * 0.5, ho + 0.45, ho + 1.42, H), PLATZ: [1, 0], KAMERA: { az: 24, ziel: [0, 1.2, 0.22], breite: 2.6, hoehe: 2.8 }, ruhe: { ...RUHE, einseitig: !!ein },
    geraet: (m) => { kasten(m, H, KZ + 0.05); if (sitz) querbank(m, -0.32); },
  });
  return ein ? einbeinig(o) : o;
}
/** Seitlich auf den Kasten und auf derselben Seite wieder herunter */
export function boxSeit() {
  const H = 0.42, M = 0.62, ab = 1.29, an = 1.87, ho = 2.8, T = 4.9, f = (y, w, x = 0.12) => ({ li: [x, y, 0, w], re: [x, y, 0, w] });
  const S = { ...steht(), ...f(BODEN, 0) }, hoch = (s) => ({ ...s, h: [s.h[0] + H, s.h[1]], li: [0.12, H + BODEN, 0, 0], re: [0.12, H + BODEN, 0, 0] });
  return sprung([
    [0, { ...GRUND, ...S, m: -0.12 }], [0.25, {}], [0.95, { ...holt(), ...f(BODEN, 0), hx: 0.03 }], [ab, { ...streckt(), ...f(BODEN, 50), hx: 0.14, kipp: -6, ...arme(HOCH) }], [ab + 0.31, { m: M * 0.5, hx: 0, h: [H + 0.84, 0], w: 78, kipp: 0, ...f(H + 0.17, 26), ...arme([30, 40, 0.2, 0.02]) }],
    [an, { m: M, hx: -0.04, h: [H + 0.7, -0.1], w: 62, kopf: -12, ...f(H + BODEN, 0), ...arme([-18, 34, 0.22, 0.02]) }], [an + 0.24, { ...hoch(federt(0, 0, 0.62)), hx: 0 }], [an + 0.4, {}], [ho, hoch(steht())],
    [ho + 0.22, { hx: -0.05, re: [0.18, H + 0.05, 0.01, 24] }], [ho + 0.5, { hx: -0.16, h: [H + 0.7, -0.08], w: 70, kopf: 8, re: [0.36, H * 0.7, 0.02, 20], ...arme([-80, 26, 0.3, 0.1]) }], [ho + 0.95, { hx: -0.42, h: [0.8, -0.04], w: 78, re: [M + 0.24, BODEN, 0, 8], li: [0.02, H + BODEN, 0, 0] }], [ho + 1.35, { hx: -0.62, h: [0.88, 0], w: 84, re: [M + 0.24, BODEN, 0, 0], li: [-0.24, H + 0.08, 0, 20] }], [ho + 1.75, { hx: -0.73, li: [-0.6, 0.03, 0, 16], h: [0.895, 0], w: 88 }],
    [ho + 1.95, { hx: -0.74, h: [STEH, 0], w: 89, kopf: 0, li: [-0.62, BODEN, 0, 0], re: [M + 0.24, BODEN, 0, 0], ...arme(HAENGT) }], [T, {}],
  ], {
    T, luft: [[0, 0.4], [0.95, 1], [1.6, 0], [2.3, 0.7], [2.9, 0.2], [3.9, 0.9], [T, 0.4]], last: [[0, 0.35], [0.85, 0.7], [1.2, 1], [1.55, 0.5], [2.02, 0.9], [2.8, 0.4], [3.5, 0.55], [T, 0.35]], phasen: [[0, 'ab'], [0.97, 'hoch'], [an - 0.04, 'landen'], [ho + 0.1, 'zurueck']],
  }, { unten: (t) => [t > 1.6 ? H * (1 - smooth(ho + 1.12, ho + 1.38, t)) : 0, t > 1.6 && t < ho + 0.16 ? H : 0], KAMERA: { az: 62, ziel: [0.24, 1.18, 0], breite: 2.6, hoehe: 2.8 }, geraet: (m) => kasten(m, H, 0.05, M + 0.03) });
}
/** Vom Kasten heruntertreten und landen. sprung: sofort wieder hochspringen. Der Anfang wird eingeblendet */
export function vomKasten(mitSprung) {
  const H = 0.4, z = -0.42, t0 = 0.5, an = 1.45, liste = [
    [0, { ...GRUND, ...steht(z, H) }], [t0, {}], [t0 + 0.24, { li: [0.12, H + 0.06, z + 0.13, 22] }], [t0 + 0.45, { h: [H + 0.885, z + 0.13], w: 86, kopf: 12, li: [0.12, H - 0.01, z + 0.36, 4], re: [0.12, H + BODEN, z, 14], ...arme([-100, 22, 0.18, 0.04]) }],
    [t0 + 0.62, { re: [0.12, H + 0.03, z + 0.06, 30] }], [an - 0.18, { h: [H + 0.72, 0.0], w: 86, li: [0.12, 0.2, 0.12, 20], re: [0.12, 0.33, 0.06, 26], ...arme([-110, 24, 0.24, 0.05]) }],
  ];
  const Zs = 0.13; let T, phasen, last, luft;
  if (mitSprung) {
    liste.push([an, { ...vor(setzt(), Zs), h: [0.83, Zs - 0.02], w: 78, ...arme([-130, 20, 0.16, 0.04]) }], [an + 0.16, { h: [0.72, Zs - 0.1], w: 66, kopf: -12, ...beide(BODEN, Zs, 8) }], [an + 0.38, { ...vor(streckt(), Zs), ...arme(HOCH) }], [an + 0.72, vor({ h: [1.3, 0.02], w: 89, kopf: 0, ...beide(0.31, -0.03, 58), ...arme([84, 14, 0.16, 0.04]) }, Zs)],
      [an + 1.06, { ...vor(setzt(), Zs), ...arme([-6, 28, 0.24, 0.02]) }], [an + 1.34, vor(federt(), Zs)], [an + 1.6, {}], [an + 2.3, vor(steht(), Zs)], [an + 2.7, {}]);
    T = an + 2.7; phasen = [[0, 'ab'], [an - 0.05, 'hoch'], [an + 1.0, 'landen']]; last = [[0, 0.3], [an - 0.1, 0.55], [an + 0.1, 1], [an + 0.35, 1], [an + 0.6, 0.5], [an + 1.3, 0.95], [T, 0.3]]; luft = [[0, 0.5], [an - 0.1, 1], [an + 0.6, 0.1], [an + 1.5, 0.8], [T, 0.3]];
  } else {
    liste.push([an, { ...vor(setzt(), Zs), ...arme([-120, 20, 0.2, 0.04]) }], [an + 0.42, vor(federt(0, 0, 0.6), Zs)], [an + 1.35, { h: [0.615, Zs - 0.165], w: 56 }], [an + 2.15, vor(steht(), Zs)], [an + 2.55, {}]);
    T = an + 2.55; phasen = [[0, 'ab'], [an - 0.05, 'landen'], [an + 1.4, 'hoch']]; last = [[0, 0.3], [an - 0.1, 0.55], [an + 0.2, 1], [an + 1.4, 0.8], [T, 0.3]]; luft = [[0, 0.5], [an - 0.1, 1], [an + 0.9, 0.2], [an + 1.5, 0.8], [T, 0.2]];
  }
  return sprung(liste, { T, phasen, last, luft, schnitt: true }, { unten: (t) => [H * (1 - smooth(t0 + 0.12, t0 + 0.32, t)), H * (1 - smooth(t0 + 0.5, t0 + 0.68, t))], PLATZ: mitSprung ? [0, 1] : [1, 0], KAMERA: { az: 26, ziel: [0, mitSprung ? 1.26 : 1.08, -0.1], breite: 2.4, hoehe: mitSprung ? 2.9 : 2.55 }, geraet: (m) => kasten(m, H, z + 0.02) });
}
/** Ein Fuss steht auf dem Kasten: hochspringen, in der Luft die Beine tauschen */
export function stufenwechsel() {
  const H = 0.4, D = 1.7, ZK = 0.36, OB = [0.1, H + BODEN, 0.2, 0], UN = [0.1, BODEN, -0.2, 26], halb = (t, a, b, l, r) => [
    [t, { h: [0.86, -0.06], w: 72, kopf: -6, [a]: OB, [b]: UN, [l]: [-136, 40, 0.16, 0.03], [r]: [-70, 70, 0.14, 0] }], [t + 0.28, { h: [0.82, -0.08], w: 68 }],
    [t + 0.72, { h: [H + 0.955, 0.17], w: 86, [a]: [0.1, H + BODEN, 0.2, 44], [b]: [0.1, 0.42, -0.04, 50], [l]: [20, 60, 0.2, 0.02], [r]: [20, 60, 0.2, 0.02] }], [t + 1.0, { h: [H + 1.1, 0.08], w: 86, [a]: [0.1, H + 0.17, 0.06, 44], [b]: [0.1, H + 0.2, 0.1, 34] }],
    [t + 1.36, { h: [0.95, -0.03], w: 78, [a]: [0.1, BODEN, -0.2, 40], [b]: [0.1, H + BODEN, 0.2, 2], [l]: [-60, 70, 0.16, 0], [r]: [-110, 50, 0.16, 0.03] }],
  ];
  const liste = [...halb(0, 'li', 're', 'al', 'ar'), ...halb(D, 're', 'li', 'ar', 'al')]; liste[0][1] = { ...GRUND, ...liste[0][1] }; liste.push([2 * D, { ...liste[0][1] }]);
  const zwei = (l) => [...l, ...l.slice(1).map(([t, v]) => [t + D, v])];
  return sprung(liste, { T: 2 * D, luft: zwei([[0, 0.8], [0.3, 1], [0.95, 0], [D, 0.8]]), last: zwei([[0, 0.8], [0.55, 1], [1, 0.45], [1.45, 0.75], [D, 0.8]]), phasen: [0, D].flatMap((a) => [[a, 'ab'], [a + 0.3, 'hoch'], [a + 1.32, 'ab']]) }, {
    unten: (t) => { const u = t % D, l = u < 0.98 ? H : 0, r = u > 1.02 ? H : 0; return t % (2 * D) < D ? [l, r] : [r, l]; }, PLATZ: [1, 0], KAMERA: { az: 26, ziel: [0, 1.28, 0.05], breite: 2.5, hoehe: 2.9 }, geraet: (m) => kasten(m, H, ZK - 0.06),
  });
}

// ---------- Laeufe ----------
/** Sprunglauf: weite Schritte mit langer Flugphase. hopser: Hopserlauf, zwei Kontakte je Bein und hoch statt weit */
export function sprunglauf() {
  const W = 1.4, D = 0.86, kontakt = 0.24;
  const halb = (t, z, a, b, l, r) => [
    [t, { h: [0.885, z - 0.1], w: 83, kopf: -2, [a]: [0.07, BODEN, z + 0.02, 4], [b]: [0.08, 0.46, z - 0.52, 66], [l]: [-128, 70, 0.14, 0.02], [r]: [-44, 74, 0.1, -0.08] }], [t + kontakt * 0.45, { h: [0.875, z + 0.07], [a]: [0.07, BODEN, z, 6], [b]: [0.08, 0.42, z - 0.12, 40] }],
    [t + kontakt, { h: [0.94, z + 0.29], w: 82, [a]: [0.07, BODEN, z, 60], [b]: [0.08, 0.53, z + 0.44, 14], [l]: [-36, 72, 0.1, -0.08], [r]: [-138, 66, 0.14, 0.02] }], [t + kontakt + 0.31, { h: [1.08, z + 0.29 + (W - 0.39) * 0.5], [a]: [0.07, 0.42, z + 0.16, 78], [b]: [0.08, 0.52, z + 1.12, 8] }],
  ];
  const A = halb(0, 0, 'li', 're', 'al', 'ar'), B = halb(D, W, 're', 'li', 'ar', 'al'), liste = [...A, ...B]; liste[0][1] = { ...GRUND, ...liste[0][1] }; liste.push([2 * D, vor(liste[0][1], 2 * W)]);
  return laufend(liste, 2 * D, 2 * W, D, W / 3, { luft: [[0, 0.3], [D, 1], [2 * D, 0.3]] }, { az: 18, ziel: [0, 0.98, 0], breite: 2.6, hoehe: 2.35 }, [0, 1]);
}
/** Hopserlauf: Absprung und Landung auf demselben Bein, dann ein Schritt auf das andere */
export function hopserlauf() {
  const W = 1.0, D = 1.02, F = 0.72; // F: Weite des Hopsers
  const halb = (t, z, a, b, l, r) => [
    [t, { h: [0.87, z - 0.06], w: 86, kopf: 0, [a]: [0.08, BODEN, z, 6], [b]: [0.09, 0.2, z - 0.34, 54], [l]: [-112, 60, 0.14, 0.02], [r]: [-72, 72, 0.1, -0.05] }], [t + 0.24, { h: [0.965, z + 0.12], w: 88, [a]: [0.08, BODEN, z, 54], [b]: [0.09, 0.56, z + 0.24, 6], [l]: [-10, 84, 0.12, 0], [r]: [-118, 58, 0.14, 0.03] }],
    [t + 0.5, { h: [1.2, z + 0.12 + F * 0.42], [a]: [0.08, 0.27, z + 0.3, 56], [b]: [0.09, 0.82, z + 0.12 + F * 0.42 + 0.2, 4], [l]: [2, 82, 0.12, 0], [r]: [-114, 58, 0.14, 0.03] }], [t + 0.78, { h: [0.9, z + F - 0.06], w: 86, [a]: [0.08, BODEN, z + F, 18], [b]: [0.09, 0.4, z + F + 0.22, 2], [l]: [-50, 72, 0.14, 0], [r]: [-100, 62, 0.14, 0] }],
    [t + 0.9, { h: [0.885, z + F + 0.1], [a]: [0.08, BODEN, z + F, 34], [b]: [0.09, 0.16, z + W + 0.04, 0] }],
  ];
  const liste = [...halb(0, 0, 'li', 're', 'al', 'ar'), ...halb(D, W, 're', 'li', 'ar', 'al')]; liste[0][1] = { ...GRUND, ...liste[0][1] }; liste.push([2 * D, vor(liste[0][1], 2 * W)]);
  return laufend(liste, 2 * D, 2 * W, D, W / 2, { luft: [[0, 0.3], [D, 1], [2 * D, 0.3]] }, { az: 22, ziel: [0, 1.18, 0], breite: 2.4, hoehe: 2.75 }, [1, 0], 0.3);
}
/** Kreislauf: die Haltungen davor und danach dazunehmen, damit die Bewegung an der Naht nicht kurz steht. T: Dauer, G: Weg einer Runde */
export function runde(liste, T, G) {
  let v = {}; const voll = liste.map(([t, s]) => [t, (v = { ...v, ...s })]), n = voll.length;
  return [...voll.slice(n - 4, n - 1).map(([t, s]) => [t - T, vor(s, -G)]), ...voll, ...voll.slice(1, 4).map(([t, s]) => [t + T, vor(s, G)])];
}
/** Gleichmaessige Fahrt mit wechselnden Beinen */
function laufend(liste, T, G, D, abstand, takt, KAMERA, PLATZ = [1, 0], hand) {
  const fahrt = (t) => G * t / T, zwei = (l) => [...l, ...l.slice(1).map(([t, v]) => [t + D, v])];
  return sprung(liste, { T, luft: takt.luft, last: zwei([[0, 0.85], [0.2, 1], [0.5, 0.5], [D, 0.85]]), phasen: [[0, 'hoch'], [0.42, 'ab'], [D, 'hoch'], [D + 0.42, 'ab']] }, { fahrt, linien: bodenlinien(fahrt, abstand), PLATZ, KAMERA, hand, rund: (s, t) => rundlauf(s, t / D, { wende: 7, kipp: 3, seit: 0.012 }) });
}
/** Was Gehen und Laufen menschlich macht: Das Becken dreht sich mit dem vorderen Bein nach vorn und die Schultern dagegen, es sinkt auf der Seite des freien
 *  Beins etwas ab, der Koerper wandert ueber den stehenden Fuss, und der Kopf schaut dabei ruhig nach vorn. F: Schritte seit dem Aufsetzen links */
export function rundlauf(s, F, { wende = 6, kipp = 3, seit = 0.012, nick = 1, st = 0.45 } = {}) {
  const a = Math.cos(Math.PI * F), b = Math.cos(Math.PI * (F - st * 0.55)), v = Math.cos(2 * Math.PI * (F - 0.12)), dreh = s.dreh + wende * 1.15 * a, kopf = typeof s.kopf === 'object' ? s.kopf : { nick: s.kopf };
  return { ...s, wende: (s.wende || 0) - wende * a, dreh, kipp: s.kipp - kipp * b, neige: (s.neige || 0) + kipp * 1.15 * b, hx: s.hx + seit * b, w: s.w - nick * v, kopf: { ...kopf, nick: (kopf.nick || 0) - 0.7 * nick * v, dreh: (kopf.dreh || 0) - (dreh - wende * a) * 0.85 } };
}
/** Auftaktsprung in die Breite, dann Antritt nach vorn. Danach wird neu eingeblendet */
export function auftakt() {
  const B = [-66, 60, 0.24, -0.02], breit = (y, z, w, x = 0.27) => ({ li: [x, y, z, w], re: [x, y, z, w] });
  // Antritt: a = Bein am Boden, b = Knie vorn
  const druck = (t, z, a, b, l, r, w) => [
    [t, { h: [0.78, z + 0.1], w, kopf: -8, [a]: [0.09, BODEN, z, 26], [b]: [0.09, 0.34, z - 0.1, 50], [l]: [-90, 80, 0.14, 0], [r]: [-90, 80, 0.14, 0] }], [t + 0.17, { h: [0.85, z + 0.44], [a]: [0.09, BODEN, z, 68], [b]: [0.09, 0.42, z + 0.42, 16], [l]: [-20, 86, 0.1, -0.08], [r]: [-150, 78, 0.14, 0.02] }],
  ];
  const liste = [
    [0, { ...GRUND, h: [0.82, -0.08], w: 74, kopf: -4, ...breit(BODEN, 0, 6, 0.17), ...arme(B) }], [0.55, { h: [0.78, -0.09], w: 70 }], [0.8, { h: [0.93, 0.0], w: 80, ...breit(BODEN, 0, 44, 0.17) }], [0.98, { h: [0.98, 0], w: 78, ...breit(0.08, 0, 26, 0.23) }], [1.16, { h: [0.82, -0.06], w: 70, kopf: -8, ...breit(BODEN, 0, 14) }],
    [1.36, { h: [0.7, -0.08], w: 60, kopf: -12, ...breit(BODEN, 0, 8) }], [1.54, { h: [0.74, 0.12], w: 56, li: [0.24, BODEN, 0, 40], re: [0.12, 0.12, 0.05, 40], al: [-30, 86, 0.12, -0.08], ar: [-140, 78, 0.14, 0.02] }],
    ...druck(1.72, 0.36, 're', 'li', 'ar', 'al', 58), ...druck(1.99, 1.02, 'li', 're', 'al', 'ar', 62), ...druck(2.26, 1.78, 're', 'li', 'ar', 'al', 66), ...druck(2.53, 2.62, 'li', 're', 'al', 'ar', 70), ...druck(2.8, 3.52, 're', 'li', 'ar', 'al', 74),
  ];
  const T = 3.0, fahrt = (t) => ruhig(t, [[0, 0], [1.4, 0], [1.72, 0.4], [1.99, 1.05], [2.26, 1.82], [2.53, 2.68], [2.8, 3.58], [T, 4.24]]);
  return sprung(liste, { T, schnitt: true, luft: [[0, 0.5], [0.6, 1], [1.3, 0.4], [1.9, 0.9], [2.4, 0.1], [T, 0.8]], last: [[0, 0.5], [0.7, 0.8], [0.98, 0.45], [1.3, 1], [1.6, 1], [T, 0.95]], phasen: [[0, 'hoch'], [1.1, 'landen'], [1.42, 'ab']] }, { fahrt, linien: bodenlinien(fahrt, 0.6, { rand: 0.95 }), KAMERA: { az: 34, ziel: [0, 0.92, 0], breite: 2.4, hoehe: 2.15 } });
}
/** Bulgarian Split Squat Jumps: der Spann des rechten Fusses bleibt auf der Bank, das linke Bein springt ab */
export function bulgarischSprung() {
  const ZB = -0.62, F = (y, w) => [0.1, y, 0.24, w], v = { h: [0.86, -0.04], w: 84, kopf: -4, li: F(BODEN, 0) }, T = 2.7;
  const f = haltungen([
    [0, { ...GRUND, ...arme(HAENGT), ...v, re: F(BODEN, 0) }], [0.2, {}], [1.05, { h: [0.52, -0.09], w: 74, kopf: -10 }], [1.15, {}], [1.42, { h: [0.91, -0.02], w: 85, kopf: -4, li: F(BODEN, 42) }],
    [1.64, { h: [1.0, -0.01], w: 86, li: F(0.14, 40) }], [1.86, { h: [0.86, -0.04], w: 82, li: F(BODEN, 14) }], [2.12, { h: [0.66, -0.08], w: 77, li: F(BODEN, 0) }], [T, v],
  ]);
  const griff = (b) => { const S = b.p(J.schulter); return { griff: [S[0] + 0.075, S[1] - 0.553, S[2] + 0.015], achse: [-0.12, 0, 1], pol: [0.2, 0, -1] }; };
  const pose = (t) => f.pose(t, (s, b) => ({ arm: griff(b), armRe: griff(b.re), beinRe: aufBank(s.h[0], ZB), einseitig: true }));
  const takt = { T, luft: [[0, 0.2], [1.1, 1], [1.6, 0.1], [2.1, 0.6], [T, 0.2]], last: [[0, 0.45], [1.05, 0.9], [1.35, 1], [1.62, 0.5], [2.0, 0.95], [T, 0.45]], phasen: [[0, 'ab'], [1.12, 'hoch'], [1.76, 'landen']] };
  return mitHanteln({ ...eigenerTakt(takt), ...mitRuhe(pose, { hueft: 32, knie: 35, flach: false, einseitig: true }), PLATZ: [1, 0], KAMERA: { az: 26, el: 8, ziel: [0, 0.94, -0.12], breite: 2.2, hoehe: 2.25 } }, { dazu: (m) => querbank(m, ZB - 0.15) });
}
/** Split Squat Jumps seitlich: die Schrittstellung bleibt (links vorn), beide Fuesse springen ueber eine Linie hin und her */
export function schrittSeitlich() {
  const M = 0.24, D = 1.5, V = (y, w) => [0.09, y, 0.3, w], H = (y, w) => [0.09, y, -0.4, w];
  const halb = (t, s) => [ // s: von dieser Seite geht es ab, zur anderen hin
    [t, { m: s * M, hx: -0.02 * s, h: [0.58, -0.05], w: 80, kopf: -6, kipp: 0, li: V(BODEN, 0), re: H(BODEN, 46), ...arme([-62, 84, 0.2, -0.05]) }], [t + 0.3, { h: [0.55, -0.05] }],
    [t + 0.62, { hx: -0.12 * s, h: [0.86, 0], w: 86, kopf: -2, kipp: 3 * s, li: V(BODEN, 38), re: H(BODEN, 64), ...arme([-34, 88, 0.24, -0.02]) }],
    [t + 0.86, { m: 0, hx: 0, h: [0.96, 0], kipp: 0, li: V(0.13, 32), re: H(0.13, 58) }], [t + 1.1, { m: -s * M, hx: 0.05 * s, h: [0.82, -0.02], w: 84, li: V(BODEN, 12), re: H(BODEN, 54), ...arme([-60, 80, 0.24, -0.02]) }],
  ];
  const liste = [...halb(0, -1), ...halb(D, 1), halb(2 * D, -1)[0]]; liste[0][1] = { ...GRUND, ...liste[0][1] };
  const zwei = (l) => [...l, ...l.slice(1).map(([t, v]) => [t + D, v])];
  return sprung(liste, {
    T: 2 * D, luft: zwei([[0, 0.8], [0.3, 1], [0.86, 0.1], [D, 0.8]]), last: zwei([[0, 0.9], [0.5, 1], [0.86, 0.45], [1.15, 0.9], [D, 0.9]]), phasen: [[0, 'ab'], [0.32, 'hoch'], [1.02, 'ab'], [D + 0.32, 'hoch'], [D + 1.02, 'ab']],
  }, { PLATZ: [1, 0], KAMERA: { az: 52, ziel: [0, 0.88, 0], breite: 2.1, hoehe: 2.05 }, geraet: (m) => m.box([0, 0.0025, 0.0], [0.02, 0.0025, 0.66], 0.002, [X, Y, Z], 3) });
}
