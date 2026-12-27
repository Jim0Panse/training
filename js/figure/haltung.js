// Haltung der Figur aus wenigen Angaben: Huefte, Neigung des Rumpfs, Ziel der Fuesse und der Haende.
// Fuer alle Uebungen, bei denen sich die Arme bewegen (js/figure/uebungen/). Ohne beinRe und armRe sind beide Seiten gespiegelt.
import { add, sub, mul, dot, cross, norm, ortho, dirDeg, frame, frameYZ, toWorld, toBone, ik, weichStrecken, smooth, clamp, spiegel, drehV, biege, halsende, quat } from './mathe.js';
import { J, L, art } from './koerper.js';

export const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];

/** Die Hand muss ihre Auflage wirklich erreichen, sonst bleibt sie in der Luft stehen (der Arm endet nach GREIF Metern). S: Schultergelenk */
export const GREIF = 0.5;
/** Punkt P auf einer waagerechten Flaeche, so weit herangezogen, dass die Hand dort aufliegt: die Hoehe bleibt, nur der Weg wird kuerzer */
export const auflage = (S, P, l = GREIF) => { const r = Math.sqrt(Math.max(0, l * l - (S[1] - P[1]) ** 2)), x = P[0] - S[0], z = P[2] - S[2], n = Math.hypot(x, z); return n <= r ? P : [S[0] + x * r / n, P[1], S[2] + z * r / n]; };
/** Hand gleitet an einem Koerperteil entlang: p(a) ist die Stelle, wo sie liegen soll. Ist sie zu weit weg, rueckt sie so weit wie noetig in Richtung b */
export const entlang = (S, p, a, b, l = GREIF) => { const zu = (t) => Math.hypot(...sub(p(t), S)) - l; if (zu(a) <= 0) return p(a); for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (zu(m) > 0) a = m; else b = m; } return p(b); };

/** Hand liegt flach auf dem Oberschenkel des Beins f (aus figur(), rechts: f.re) und kippt mit ihm. t: Abstand vom Knie, x: nach aussen, quer: Finger nach aussen, hoch: Haut ueber dem Knochen */
export const aufSchenkel = (f, { t = 0.16, x = 0.01, quer = 0.1, hoch = 0.088, pol = [1, 0.2, -0.5] } = {}) => {
  const { ober: o, unter: u } = f;
  return { ort: add(u.o, add(add(mul(o.Y, t), mul(o.Z, hoch)), [x, 0, 0])), oben: o.Z, finger: add(mul(o.Y, -1), [quer, 0, 0]), pol };
};
/** Haende an den Schlaefen, die Fingerspitzen beruehren sie. q: amKoerper() des Kopfs (rechts: q.re) */
export const anSchlaefe = (q) => ({ ort: q.p([0.206, 1.655, 0.004]), oben: q.v([0.45, 0.8, -0.3]), finger: q.v([-0.85, 0.5, 0.12]), pol: q.v([1, -0.25, 0.25]) });
/** Punkt am Rumpf: s entlang des Rueckens ab der Huefte, f nach vorn, x zur Seite */
export const amRumpf = (huefte, grad, s, f = 0, x = 0) => add([x, huefte[1], huefte[2]], add(mul(dirDeg(grad), s), mul(dirDeg(grad - 90), f)));
/** So viel naeher liegt bei der Frau die Haut an den Knochen, hinten und unten: im Liegen und Sitzen kommt sie so viel tiefer */
export const DUENNER = 0.009;
/** So weit liegt das Schultergelenk ueber dem Hueftgelenk */
export const RUMPF = J.schulter[1] - J.huefte[1];

/**
 * huefte: Mitte zwischen den Hueftgelenken, rumpf: Richtung des Rueckens (90 = aufrecht, 180 = Ruecklage, Kopf nach hinten),
 * kopf: Nicken in Grad (+ = Kinn zur Brust) oder mehr, siehe kopfLage().
 * bein: { knoechel, vorn (Richtung des Knies), sohle, spitze } oder { winkel: [Oberschenkel, Unterschenkel, Fuss gestreckt], x (nach aussen) }
 *   oder { ober, unter (Richtungen), streck (Fuss gestreckt), vorn }, dazu zehen
 * arm: { griff, achse, pol, fest } oder { ort, oben, finger, pol } fuer die flache Hand.
 *   griff: Mitte der Faust, achse: Richtung des Griffs zur Daumenseite, pol: dorthin zeigt der Ellbogen,
 *   fest: der Griff liegt genau in achse (Stange), sonst bleibt das Handgelenk gerade; genau: die Faust bleibt auch dann am Stiel, wenn der fast in Richtung des Unterarms zeigt
 *   quer: so liegt die Hand um den Griff (Richtung zum Unterarm hin), statt sie aus dem Unterarm zu errechnen. anteil: 0 bis 1, so stark gilt quer
 *   gelenk: Ort des Handgelenks statt griff
 *   drall: so weit ist die Hand gegen den Oberarm gedreht (Bogenmass, fortlaufend gezaehlt). Ohne Angabe klappt der Unterarm um, wenn sie ueber 180 Grad kommt
 *   knick: Handgelenk zur Handflaeche hin gebeugt (Grad), schulter: Versatz des Schultergelenks am Rumpf (heben, zurueckziehen)
 *   form: 'zange' oder 'umfasst' statt der Faust
 * beinRe, armRe: eigene Haltung der rechten Seite, Orte gespiegelt angegeben (x positiv = rechts)
 * einseitig: nur die linke Seite arbeitet und leuchtet (mit armRe von selbst)
 * beuge: Ruecken nach vorn gerundet (Grad, negativ = gestreckt). rumpf ist dann die Richtung des Beckens, der Brustkorb steht bei rumpf - beuge.
 * liegt: der Rumpf liegt oder sitzt auf (huefte gilt fuer den Mann, die Frau kommt etwas tiefer)
 * neige, dreh, kipp, wende: siehe rumpfLage()
 *   In der Ruhehaltung (REST) muss der Ruecken gerade sein
 */
export function figur(o) {
  const { kopf: nick = 0, bein: b, arm: a, beinRe, armRe, einseitig = !!armRe } = o, { rumpf, becken, biegung } = rumpfLage(o);
  const seite = (r, u, b, a) => ({ ...beine(toWorld(u, J.huefte), b), ...arme(r, r.Y, a), ...(b.zehen ? { zehen: b.zehen } : {}) });
  return { rumpf, gesaess: becken, kopf: kopfLage(rumpf, nick), ...(biegung ? { biegung } : {}), ...seite(rumpf, becken, b, a), ...(beinRe || armRe ? { re: seite(spiegel(rumpf), spiegel(becken), beinRe || b, armRe || a), einseitig } : {}) };
}
/** Becken und Brustkorb als Knochen. kipp: der ganze Rumpf zur linken Seite geneigt, wende: um die eigene Laengsachse nach links gedreht,
 *  neige und dreh: dasselbe nur zwischen Becken und Brustkorb. Alles in Grad */
export function rumpfLage({ huefte, rumpf: grad, kipp = 0, wende = 0, beuge = 0, neige = 0, dreh = 0, liegt = false }) {
  if (liegt && art === 'w') huefte = [huefte[0], huefte[1] - DUENNER, huefte[2]];
  let x = X, y = dirDeg(grad), z = dirDeg(grad - 90);
  if (kipp) { x = drehV(x, z, -kipp); y = drehV(y, z, -kipp); }
  if (wende) { x = drehV(x, y, wende); z = drehV(z, y, wende); }
  const j = [0, J.huefte[1], 0], becken = frame(x, y, z, j, huefte);
  if (!beuge && !neige && !dreh) return { becken, rumpf: becken };
  // Biegung vom Brustkorb aus umkehren: unter dem Beckenkamm ist sie eine starre Bewegung
  const biegung = [beuge, neige, dreh].map((g) => g * Math.PI / 180), o = biege(j, biegung), e = [[0.1, 0, 0], [0, -0.1, 0], [0, 0, 0.1]].map((v, i) => mul(sub(biege(add(j, v), biegung), o), i === 1 ? -10 : 10));
  const G = (v) => add(add(mul(x, v[0]), mul(y, v[1])), mul(z, v[2])), T = (v) => G(e.map((s) => dot(s, v)));
  return { becken, rumpf: frame(T(X), T(Y), T(Z), j, add(huefte, T(sub(j, o)))), biegung };
}
/** Kopf ueber dem Brustkorb. n: Nicken in Grad oder { nick, dreh (nach links), neige (zur linken Schulter), vor (nach vorn geschoben, Meter) } */
function kopfLage(r, n) {
  const { nick = 0, dreh = 0, neige = 0, vor = 0 } = typeof n === 'object' ? n : { nick: n };
  let x = r.X, y = r.Y, z = r.Z;
  if (dreh) { x = drehV(x, y, dreh); z = drehV(z, y, dreh); }
  if (nick) { y = drehV(y, x, nick); z = drehV(z, x, nick); }
  if (neige) [x, y, z] = [x, y, z].map((v) => drehV(v, r.Z, -neige));
  const k = frame(x, y, z, J.kopf, J.kopf);
  return { ...k, o: add(halsende(r, k, J.kopf), mul(r.Z, vor)) };
}
/** So weit ist der Ellbogen im Netz hoechstens gebeugt (Grad). Staerker gebeugt verschmelzen Bizeps und Unterarm, und der gestreckte Arm wird dick wie eine Keule */
export const NETZBEUGE = 60;
/** Abstand eines Punkts zur Strecke von a nach b und die Stelle auf ihr (0 bis 1) */
const zurStrecke = (q, a, b) => { const d = sub(b, a), s = clamp(dot(sub(q, a), d) / dot(d, d)); return [Math.hypot(...sub(q, add(a, mul(d, s)))), s]; };
/** Luft (Meter) an fuenf Stellen des Unterarms vom Ellbogen e entlang u bis zu Rumpf, Kopf, Beinen und Koerpermitte, negativ = stoesst an */
function armLuft(p, e, u) {
  const B = p.gesaess || p.rumpf, huefte = toWorld(B, J.huefte), knie = p.unter.o, fuss = p.fuss.o, spitze = toWorld(p.fuss, [J.knoechel[0], 0.03, 0.17]);
  return [[0.12, 0.055], [0.2, 0.05], [0.28, 0.06], [0.35, 0.065], [0.42, 0.05]].flatMap(([l, r]) => {
    const q = add(e, mul(u, l)), k = toBone(p.kopf, q), rumpf = [p.rumpf, B].map((f) => { const t = toBone(f, q); return t[1] < 0.8 || t[1] > 1.5 ? 1 : (Math.hypot(t[0] / (0.18 + r), t[2] / (0.12 + r)) - 1) * 0.15; });
    return [q[0] - r - 0.01, Math.hypot(k[0], k[1] - 1.7, k[2]) - 0.125 - r, ...rumpf, zurStrecke(q, huefte, knie)[0] - 0.12 - r, zurStrecke(q, knie, fuss)[0] - 0.09 - r, zurStrecke(q, fuss, spitze)[0] - 0.06 - r];
  });
}
/** Luft (Meter) zwischen Hand und Bein. Unter 6 cm verwachsen beide im Netz und reissen in der Bewegung auf */
function handAmBein(p) {
  const g = p.griff || p.hand, h = toWorld(p.gesaess || p.rumpf, J.huefte);
  return Math.min(...[toWorld(p.hand, [J.handgelenk[0], 1, 0]), toWorld(g, J.handgelenk), toWorld(g, J.faust), toWorld(g, [J.faust[0], 0.8, 0])].flatMap((q) => { const [d, s] = zurStrecke(q, h, p.unter.o); return [d - 0.085 + 0.03 * s, zurStrecke(q, p.unter.o, p.fuss.o)[0] - 0.055]; }));
}
/** Innenseite des linken Beins [Knochen, Punkt, Abstand zur Koerpermitte]: naeher waechst es im Netz mit dem rechten zusammen und reisst auf, sobald sich die Beine oeffnen */
const INNEN = [['ober', [0.05, 0.68, 0], 0.012], ['unter', [0.055, 0.5, 0], 0.016], ['unter', [0.02, 0.41, -0.03], 0.012], ['unter', [0.03, 0.33, -0.03], 0.012], ['unter', [0.055, 0.12, 0], 0.012], ['fuss', [0.06, 0.05, -0.03], 0.014], ['fuss', [0.05, 0.03, 0.12], 0.014]];
/** Beine im Netz so weit an der Huefte abspreizen, dass sie sich nirgends beruehren */
function beineAuf(p) {
  const H = toWorld(p.gesaess || p.rumpf, J.huefte), achse = cross(norm(add(norm(sub(p.unter.o, H)), norm(sub(p.fuss.o, H)))), X);
  if (Math.hypot(...achse) < 0.3) return p;
  const a = norm(achse), teile = ['ober', 'unter', 'fuss', 'zehen'].filter((n) => p[n]);
  for (let g = 0; g <= 40; g += 1) {
    const um = (v) => drehV(v, a, g), q = g ? { ...p, ...Object.fromEntries(teile.map((n) => { const f = p[n]; return [n, { ...f, X: um(f.X), Y: um(f.Y), Z: um(f.Z), o: add(H, um(sub(f.o, H))) }]; })) } : p;
    if (INNEN.every(([n, o, l]) => toWorld(q[n], o)[0] >= l)) return q;
  }
  return p;
}
/** Haltung, in der das Netz gebaut wird: die Ruhehaltung der Uebung mit geradem Hals, sonst stuende er bei geneigtem Kopf wie ein Stumpf am Nacken heraus,
 *  und mit wenig gebeugtem Ellbogen. Stoesst der Unterarm dabei an (enger als in der Uebung selbst), schwenkt er etwas zur Seite, spreizt sich der Arm ab oder bleibt der Ellbogen staerker gebeugt */
export function netzhaltung(p) {
  p = beineAuf({ ...p, kopf: frame(p.rumpf.X, p.rumpf.Y, p.rumpf.Z, J.kopf, toWorld(p.rumpf, J.hals)) });
  if (!p.arm || !p.hand) return p;
  const beuge = Math.acos(clamp(dot(p.arm.Y, p.hand.Y), -1, 1)) * 180 / Math.PI, k = cross(p.hand.Y, p.arm.Y), e = p.hand.o;
  const nah = handAmBein(p) < 0.06;
  if (!nah && beuge < NETZBEUGE + 4) return p;
  const achse = Math.hypot(...k) < 0.05 ? p.arm.X : norm(k), vorher = armLuft(p, e, mul(p.hand.Y, -1)), S = p.arm.o;
  // w: Ellbogen strecken, s: Unterarm zur Seite schwenken, a: ganzen Arm an der Schulter abspreizen. eng: so nah am Koerper wie in der Uebung selbst reicht auch
  const versuch = (w, s, a, eng) => {
    const um = (v) => drehV(drehV(drehV(v, achse, w), p.arm.Y, s), p.rumpf.Z, a), ab = (q) => add(S, drehV(sub(q, S), p.rumpf.Z, a)), e2 = ab(e);
    if (!armLuft(p, e2, mul(um(p.hand.Y), -1)).every((l, i) => l >= (eng ? Math.min(0, vorher[i] - 0.003) : 0))) return null;
    const neu = (f) => ({ ...f, X: um(f.X), Y: um(f.Y), Z: um(f.Z), o: add(e2, um(sub(f.o, e))) }), d = (v) => drehV(v, p.rumpf.Z, a);
    return { ...p, arm: { ...p.arm, X: d(p.arm.X), Y: d(p.arm.Y), Z: d(p.arm.Z) }, hand: neu(p.hand), ...(p.griff ? { griff: neu(p.griff) } : {}) };
  };
  for (let w = Math.max(0, beuge - NETZBEUGE); w >= 0; w -= 10) for (const [a, eng] of [[0, false], [12, false], [24, false], [36, false], ...(nah ? [[48, false]] : [[0, true]])]) for (const s of [0, 15, -15, 30, -30]) { const q = versuch(w, s, a, eng); if (q) return q; }
  return p;
}
/** Ruhehaltung einer Uebung (U.REST). Muesste sich der Arm von dort aus an der Schulter mehr als WEIT drehen, steht er stattdessen in der Mitte
 *  seines Bewegungsumfangs: Aus einem haengenden Arm wird ueber Kopf sonst eine Schulter mit Spitzen und Kuhlen */
export function ruheVon(U, WEIT = 1.15) {
  const r = U.pose(U.REST); if (!r.arm || !r.hand || U.ARMRUHE === false) return r;
  const dreh = (R, a) => quat([a.X, a.Y, a.Z].flatMap((v) => [dot(v, R.X), dot(v, R.Y), dot(v, R.Z), 0]).concat(0, 0, 0, 1)), n = 36, Q = [];
  for (let i = 0; i < n; i++) { const p = U.pose(U.ablauf(U.DAUER * i / n).k); Q.push(dreh(p.rumpf, p.arm)); if (p.re && p.re.arm) Q.push(dreh(spiegel(p.rumpf), p.re.arm)); }
  const weite = (q) => { let m = 0; for (const e of Q) m = Math.max(m, 2 * Math.acos(Math.min(1, Math.abs(q[0] * e[0] + q[1] * e[1] + q[2] * e[2] + q[3] * e[3])))); return m; }, jetzt = weite(dreh(r.rumpf, r.arm));
  if (jetzt < WEIT) return r;
  let best = null, w = jetzt - 0.15;
  for (let i = 0; i < Q.length; i++) for (let j = i; j < Q.length; j++) {
    const s = Q[i].reduce((q, v, k) => q + v * Q[j][k], 0) < 0 ? -1 : 1, m = Q[i].map((v, k) => v + s * Q[j][k]), l = Math.hypot(...m); if (l < 0.05) continue;
    const q = m.map((v) => v / l), a = weite(q); if (a < w) { w = a; best = q; }
  }
  if (!best) return r;
  const [x, y, z, c] = best, S = [[1 - 2 * (y * y + z * z), 2 * (x * y + z * c), 2 * (x * z - y * c)], [2 * (x * y - z * c), 1 - 2 * (x * x + z * z), 2 * (y * z + x * c)], [2 * (x * z + y * c), 2 * (y * z - x * c), 1 - 2 * (x * x + y * y)]];
  const R = r.rumpf, welt = (v) => add(add(mul(R.X, v[0]), mul(R.Y, v[1])), mul(R.Z, v[2])), [AX, AY, AZ] = S.map(welt), A = r.arm;
  const um = (v) => add(add(mul(AX, dot(v, A.X)), mul(AY, dot(v, A.Y))), mul(AZ, dot(v, A.Z))), neu = (f) => ({ ...f, X: um(f.X), Y: um(f.Y), Z: um(f.Z), o: add(A.o, um(sub(f.o, A.o))) });
  // Das Netz endet in der Koerpermitte: Ein Arm, der sie kreuzt, dreht sich an der Schulter so weit nach aussen, bis er neben dem Koerper steht
  const seite = (h) => Math.min(...[0, 0.2, 0.42].map((l) => h.o[0] - l * h.Y[0])) > 0.044;
  for (let g = 0; g < 75; g += 5) for (const a of [R.Y, mul(R.Y, -1), mul(R.Z, -1)]) {
    const h = neu(r.hand), d = (f) => ({ ...f, X: drehV(f.X, a, g), Y: drehV(f.Y, a, g), Z: drehV(f.Z, a, g), o: add(A.o, drehV(sub(f.o, A.o), a, g)) });
    if (seite(d(h))) return { ...r, arm: d(neu(A)), hand: d(h), ...(r.griff ? { griff: d(neu(r.griff)) } : {}) };
  }
  return r;
}
/** Punkte und Richtungen am Brustkorb (im Stand gemessen) in der Welt. re: dieselben Stellen auf der rechten Seite (x positiv = rechts), Ergebnis wie armRe es braucht */
export function amKoerper(f) {
  const s = (v) => [-v[0], v[1], v[2]], p = (q) => toWorld(f, q), v = (q) => add(add(mul(f.X, q[0]), mul(f.Y, q[1])), mul(f.Z, q[2]));
  return { p, v, re: { p: (q) => s(p(s(q))), v: (q) => s(v(s(q))) } };
}
/** Brustkorb bei gerundetem Ruecken: [Huefte, Neigung], mit denen amRumpf() Punkte an Brust und Schultern findet */
export function brustkorb(huefte, grad, beuge) {
  if (!beuge) return [huefte, grad];
  const w = grad - beuge, p = biege([0, J.huefte[1], 0], beuge * Math.PI / 180);
  return [sub(huefte, add(mul(dirDeg(w), p[1] - J.huefte[1]), mul(dirDeg(w - 90), p[2]))), w];
}
/** Umgekehrt: der Brustkorb liegt fest (Huefte und Neigung wie bei geradem Ruecken), das Becken rollt sich ein. Liefert [Huefte, Neigung] des Beckens */
export function beckenVon(brust, grad, beuge) {
  const p = biege([0, J.huefte[1], 0], beuge * Math.PI / 180);
  return [add(brust, add(mul(dirDeg(grad), p[1] - J.huefte[1]), mul(dirDeg(grad - 90), p[2]))), grad + beuge];
}
/** Ganze Haltung drehen und verschieben, z. B. auf die Seite legen. achsen: wohin X, Y und Z zeigen, ort: wohin der Ursprung kommt.
 *  Die Ruhehaltung (REST) bleibt ungekippt, weil das Netz an der Koerpermitte gespiegelt wird */
export function kippe(p, achsen, ort) {
  const s = (v) => [-v[0], v[1], v[2]], d = (v) => add(add(mul(achsen[0], v[0]), mul(achsen[1], v[1])), mul(achsen[2], v[2]));
  const li = (f) => ({ ...f, X: d(f.X), Y: d(f.Y), Z: d(f.Z), o: add(d(f.o), ort) }), re = (f) => ({ ...f, X: s(d(s(f.X))), Y: s(d(s(f.Y))), Z: s(d(s(f.Z))), o: s(add(d(s(f.o)), ort)) });
  const alle = (q, f) => Object.fromEntries(Object.entries(q).map(([n, v]) => [n, v && v.o ? f(v) : v])), { re: r, ...l } = p, { rumpf, gesaess, kopf, ...glieder } = r || l;
  return { ...alle(l, li), re: alle(glieder, re) };
}

/** Bein ab dem Hueftgelenk hw, b wie bein in figur() */
export function beine(hw, b) {
  if (b.winkel) {
    const [o, u, p] = b.winkel, x = b.x || 0, seit = (g, w) => norm(add(dirDeg(g), [w, 0, 0]));
    const od = seit(o, x), ud = seit(u, b.xu ?? 0), knie = add(hw, mul(od, L.oberschenkel)), kn = add(knie, mul(ud, L.unterschenkel));
    return { ober: frameYZ(mul(od, -1), dirDeg(o + 90), J.huefte, hw), unter: frameYZ(mul(ud, -1), dirDeg(u + 90), J.knie, knie), fuss: frameYZ(dirDeg(u + 180 - p), dirDeg(u + 90 - p), J.knoechel, kn) };
  }
  if (b.ober) {
    const od = norm(b.ober), ud = norm(b.unter), v = ortho(b.vorn || mul(ud, -1), od), vu = ortho(add(od, mul(v, 0.02)), ud), p = (b.streck || 0) * Math.PI / 180, knie = add(hw, mul(od, L.oberschenkel)), kn = add(knie, mul(ud, L.unterschenkel));
    return { ober: frameYZ(mul(od, -1), v, J.huefte, hw), unter: frameYZ(mul(ud, -1), vu, J.knie, knie), fuss: frameYZ(add(mul(ud, -Math.cos(p)), mul(vu, Math.sin(p))), add(mul(vu, Math.cos(p)), mul(ud, Math.sin(p))), J.knoechel, kn) };
  }
  const k = ik(hw, b.knoechel, L.oberschenkel, L.unterschenkel, b.vorn), ende = k.end;
  return {
    ober: frameYZ(sub(hw, k.mid), k.bend, J.huefte, hw), unter: frameYZ(sub(k.mid, ende), k.bend, J.knie, k.mid),
    fuss: b.fuss || frameYZ(b.sohle || Y, b.spitze || [0.22, 0, 1], J.knoechel, b.knoechel),
  };
}

/** So weit wandert das Schultergelenk mit dem Schulterblatt: ueber Kopf nach oben, beim Greifen nach vorn, beim Ausholen nach hinten. hoch, vor: Richtung des Oberarms */
export const blatt = (hoch, vor) => { const h = smooth(-0.1, 1, hoch), v = smooth(0, 1, vor), r = smooth(0, 1, -vor); return [-0.014 * h - 0.014 * v, 0.045 * h, 0.03 * v - 0.02 * r]; };
export function arme(rumpf, hoch, a) {
  const l2 = J.ellbogen[1] - J.handgelenk[1], lh = J.handgelenk[1] - J.faust[1], flach = !!a.ort;
  const s0 = add(J.schulter, a.schulter || [0, 0, 0]);
  let s = s0, sw, m, yg = null, zg, W, u, yh = null, w = 0; // zg: Stange, yh: Hand, w: so schraeg liegt die Stange in ihr
  const halb = a.quer && (a.anteil ?? 1) < 1, N = a.griff && !flach ? (halb ? 28 : 14) : 8;
  for (let i = 0; i < N; i++) {
    sw = toWorld(rumpf, s);
    W = flach ? a.ort : a.gelenk ? a.gelenk : add(a.griff, mul(yh || norm(sub(sw, a.griff)), lh));
    if (a.blatt) { const d = sub(W, sw), l = Math.hypot(...d); W = add(sw, mul(d, weichStrecken(l, 0.49, 0.513) / l)); }
    m = ik(sw, W, L.oberarm, l2, a.schwenk ? drehV(a.pol, norm(sub(W, sw)), a.schwenk) : a.pol);
    u = norm(sub(m.mid, m.end));
    if (!flach) { const alt = yg; zg = a.fest ? norm(a.achse) : ortho(a.achse, u); yg = halb ? ortho(add(mul(ortho(a.quer, zg), a.anteil), mul(ortho(u, zg), 1 - a.anteil)), zg) : a.quer ? ortho(a.quer, zg) : a.fest ? ortho(u, zg) : u; if (a.knick) yg = drehV(yg, zg, -a.knick); if (alt && (halb || (a.genau && !a.quer))) yg = i === N - 1 ? alt : norm(add(alt, yg));
      // Eine Stange darf etwas schraeg in der Faust liegen, bevor das Handgelenk ueber seine Grenze knickt
      const q = Math.asin(clamp(dot(u, zg), -1, 1)) * 57.3, soll = Math.sign(q) * clamp(Math.abs(q) - 32, 0, a.schief ?? 14);
      if (i < N - 1) w = a.griff ? w + 0.4 * (soll - w) : soll; yh = w ? drehV(yg, cross(yg, zg), w) : yg; }
    // Schulterblatt: ueber Kopf geht die Schulter mit nach oben
    const h = smooth(-0.1, 1, dot(norm(sub(m.mid, sw)), hoch));
    s = add(s0, a.blatt ? blatt(dot(norm(sub(m.mid, sw)), hoch), dot(norm(sub(m.mid, sw)), rumpf.Z)) : [-0.014 * h, 0.045 * h, 0]);
  }
  const arm = frameYZ(sub(sw, m.mid), mul(m.bend, -1), J.schulter, sw);
  let griff;
  if (flach) {
    // Handgelenk in menschlichen Grenzen: zur Seite dreht sich die Hand auf ihrer Auflage mit, zum Handruecken hin hebt sie sich etwas ab
    let oben = norm(a.oben), y = mul(ortho(a.finger, oben), -1), z = cross(oben, y);
    const quer = Math.atan2(dot(u, z), Math.hypot(dot(u, y), 0.35)) * 57.3, zuviel = Math.sign(quer) * Math.max(0, Math.abs(quer) - 30); // steht der Unterarm senkrecht auf der Hand, dreht sie kaum
    if (zuviel) { y = drehV(y, oben, zuviel); z = cross(oben, y); }
    const auf = Math.atan2(dot(u, oben), dot(u, y)) * 57.3 - 88;
    if (auf > 0 && auf < 92) { const w = Math.min(auf, 14); y = drehV(y, z, -w); oben = drehV(oben, z, -w); }
    griff = frame(oben, y, z, J.handgelenk, m.end);
  } else {
    const x = norm(cross(yg, zg)); griff = { ...frame(x, yh, cross(x, yh), J.handgelenk, m.end), stab: zg };
  }
  // Die Drehung der Hand verteilt sich: der Unterarm macht die Haelfte mit
  const z0 = cross(arm.X, u), z1 = ortho(griff.Z, u);
  const hand = frameYZ(u, a.drall === undefined ? add(mul(z0, 0.5), mul(z1, 0.5)) : drehV(z0, u, a.drall * 90 / Math.PI), J.ellbogen, m.mid);
  return { arm, hand, griff, flach, fehlt: flach || a.gelenk ? Math.hypot(...sub(m.end, W)) : Math.hypot(...sub(sub(m.end, mul(yh, lh)), a.griff)), ...(a.form ? { form: a.form } : {}) };
}

/** Fuss auf dem Ballen: ballen = Ort des Zehengelenks, N = von der Flaeche weg, T = Richtung der Zehen, w = so weit ist die Ferse oben (Grad) */
export function ballen(ort, N, T, w) {
  const r = w * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), y = add(mul(N, c), mul(T, s)), z = add(mul(T, c), mul(N, -s));
  const x = cross(y, z), fuss = frame(x, y, z, J.zehen, ort);
  return { fuss, zehen: frame(cross(N, T), N, T, J.zehen, ort), knoechel: toWorld(fuss, J.knoechel) };
}
/** Matrix, die ein Teil am Knochen mitfuehrt (im Stand gemessen) */
export function an(f) {
  const t = sub(f.o, add(add(mul(f.X, f.j[0]), mul(f.Y, f.j[1])), mul(f.Z, f.j[2])));
  return [...f.X, 0, ...f.Y, 0, ...f.Z, 0, ...t, 1];
}
/** Dasselbe Teil auf der rechten Seite */
export const rechts = (m) => m.map((v, i) => (i % 4 === 0 ? -v : v));
/** Matrix aus Achsen und Ort */
export const lage = (x, y, z, o) => [...x, 0, ...y, 0, ...z, 0, ...o, 1];
/** Ein halber Kreis um die Hochachse, dann verschoben: Geraet andersherum aufstellen */
export const umgedreht = (o = [0, 0, 0]) => lage([-1, 0, 0], Y, [0, 0, -1], o);
/** Einheitszylinder (Seil) von a nach b strecken */
export function strecke(a, b) {
  const d = sub(b, a), y = norm(d), x = norm(cross(y, Math.abs(y[2]) > 0.9 ? X : Z)), z = cross(x, y);
  return [...x, 0, ...d, 0, ...z, 0, ...a, 1];
}
