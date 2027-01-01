// Netz der Figur: aus den Muskeln und Knochen in anatomie.js wird einmal je Uebung, in einer mittleren Haltung, eine
// glatte Oberflaeche berechnet (Abstandsfunktionen + Surface Nets). Danach bewegen sie nur noch die Knochen.
import { add, sub, mul, dot, cross, norm, ortho, frame, len, mix, clamp, smooth, toBone, toWorld, HALS } from './mathe.js';
import { ACHSE, BAU, FIX, FORM, GESAESS, GRUPPE, J, KARTE, L, art, waehle } from './anatomie.js';
import { netzhaltung } from './haltung.js';

export { J, L, art, waehle };
// je Ecke 20 Werte: Ort 3, Normale 3, Gewichte 3, Seite, Zielmuskeln 3, Furche, Nische, Zehen (am Kopf: Haar), Oberarm, Unterarm, Hand, Kopf
// Mit karte 4 mehr: naechster Muskel, naechster anderer Muskel (Nummern in KARTE), Anteil des anderen, liegt auf einem Muskel (-1 bis 1)

const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
/** Haaransatz als Tabelle: Hoehe je Winkelgrad, weich zwischen den Stuetzstellen */
const ansatz = (l) => Float64Array.from({ length: 182 }, (_, w) => { let i = 0; while (i < l.length - 2 && w > l[i + 1][0]) i++; return l[i][1] + (l[i + 1][1] - l[i][1]) * smooth(0, 1, (w - l[i][0]) / (l[i + 1][0] - l[i][0])); });
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

/** Glatte Kurve durch die Punkte (Catmull-Rom), je Abschnitt n Teile */
function kurve(p, n = 4) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n;
      out.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
    }
  }
  out.push(p[p.length - 1]);
  return out.map((q) => [q[0], q[1], q[2], Math.max(0.002, q[3])]);
}

/** Bauteile auf die Masse des gewaehlten Koerpers (FORM) bringen */
const ARM = { arm: 1, hand: 1 };
function forme(b) {
  const F = FORM;
  if (b.t === 'p') return { ...b, d: b.d * (b.bund === 'bauch' ? F.bauch : F.platte), k: b.k * Math.max(1, F.weich * 1.6), voll: (b.voll || []).map((v) => [v[0], v[1], v[2], v[3], v[4] * F.platte]), rillen: (b.rillen || []).map((r) => [r[0], r[1], r[2], r[3], r[4] * F.rille, r[5]]) };
  const kopf = b.b === 'kopf', ax = ACHSE[b.b], punkte = b.t === 'e' ? [b.c] : b.pts;
  const s = kopf ? F.kopf : b.m ? 1 + (F.muskel - 1) * (F.staerke[b.m] ?? 1) : F.glied[b.b] ?? 1;
  const klein = F.klein[b.b] && punkte.every((p) => b.b !== 'hand' || p[1] < 0.93) ? F.klein[b.b] : 1;
  const um = (p, m, q) => m.map((f, i) => f + (p[i] - f) * q);
  const rumpf = (p) => { // Breite und Tiefe des Rumpfs in dieser Hoehe
    const T = F.rumpf; if (!T || b.fix || (b.b !== 'rumpf' && b.b !== 'halb') || !['rumpf', 'halb'].includes(p[4] || 'rumpf')) return [1, 1];
    let i = 0; while (i < T.length - 2 && p[1] > T[i + 1][0]) i++;
    const t = clamp((p[1] - T[i][0]) / (T[i + 1][0] - T[i][0])); return [1, 2].map((q) => T[i][q] + (T[i + 1][q] - T[i][q]) * t);
  };
  const ort = (p) => {
    if (kopf) return um(p, FIX.kopf, s);
    const w = b.m && ax && !p[4] ? F.breit : 1, dx = ARM[p[4]] || ARM[b.b] ? F.schulter : 0, [fx, fz] = rumpf(p);
    const q = [(w === 1 ? p[0] : ax + (p[0] - ax) * w) * fx, p[1], p[2] * w * fz + (F.vor?.[b.m] ?? 0)], k = klein === 1 ? q : um(q, FIX[b.b], klein);
    return [k[0] + dx, k[1], k[2]];
  };
  const o = { ...b, k: b.m ? b.k * F.weich * (F.weicher?.[b.m] ?? 1) : b.k };
  if (b.t === 'e') { const [fx, fz] = rumpf(b.c), g = b.m ? 1 : s; return { ...o, c: ort(b.c), r: [b.r[0] * g * fx * klein, b.r[1] * g * klein, b.r[2] * g * fz * klein] }; }
  return { ...o, pts: b.pts.map((p) => { const [fx, fz] = rumpf(p); return [...ort(p), p[3] * (klein === 1 ? s : klein) * (fx + fz) / 2, p[4]]; }) };
}

// ---------- Platten: Muskeln, die als Flaeche auf dem Rumpf liegen ----------
// Der Rumpf wird abgerollt (Winkel um die Koerperachse, Hoehe). Der Abstand zum Umriss steht in einem Raster.
const RU = 2, RV = 0.004, U0 = -20, V0 = 0.84, NU = 111, NV = 200, GRAD = 0.0021; // GRAD: Meter je Winkelgrad
const winkel = (x, z) => Math.atan2(Math.max(x, 0), z * 1.35) * 180 / Math.PI;
function raster(umriss) {
  const n = umriss.length, P = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((q) => umriss[(i + q + n) % n]);
    for (let j = 0; j < 4; j++) {
      const t = j / 4;
      P.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t) * (q ? 1 : GRAD)));
    }
  }
  let R = new Float32Array(NU * NV);
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const x = (U0 + i * RU) * GRAD, y = V0 + j * RV;
    let m = 1e3, innen = false;
    for (let q = 0, r = P.length - 1; q < P.length; r = q++) {
      const ax = P[r][0], ay = P[r][1], dx = P[q][0] - ax, dy = P[q][1] - ay, h = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
      m = Math.min(m, (x - ax - dx * h) ** 2 + (y - ay - dy * h) ** 2);
      if ((P[q][1] > y) !== (ay > y) && x < ax + dx * (y - ay) / dy) innen = !innen;
    }
    R[i + j * NU] = innen ? Math.sqrt(m) : -Math.sqrt(m);
  }
  for (let m = 0; m < 2; m++) { // Grate in der Mitte und Ecken abrunden
    const S = R.slice();
    for (let j = 1; j < NV - 1; j++) for (let i = 1; i < NU - 1; i++) { const c = i + j * NU; S[c] = (R[c] * 4 + (R[c - 1] + R[c + 1] + R[c - NU] + R[c + NU]) * 2 + R[c - NU - 1] + R[c - NU + 1] + R[c + NU - 1] + R[c + NU + 1]) / 16; }
    R = S;
  }
  return R;
}
/** Abstand zur glatten Rumpfform ohne Muskeln; den letzten Punkt merken, weil alle Platten ihn brauchen */
function grundform(kern) {
  let X = NaN, Y = 0, Z = 0, D = 0;
  return (x, y, z) => {
    if (x === X && y === Y && z === Z) return D;
    X = x; Y = y; Z = z; D = 1e3;
    for (const o of kern) { const d = abstand(o, x, y, z); D = D > 100 ? d : smin(D, d, o.k); }
    return D;
  };
}
function platte(o, x, y, z) {
  const f = o.f, a = x - f.o[0], b = y - f.o[1], c = z - f.o[2];
  const px = a * f.X[0] + b * f.X[1] + c * f.X[2] + f.j[0], py = a * f.Y[0] + b * f.Y[1] + c * f.Y[2] + f.j[1], pz = a * f.Z[0] + b * f.Z[1] + c * f.Z[2] + f.j[2];
  const w = winkel(px, pz), u = clamp((w - U0) / RU, 0, NU - 1.001), v = clamp((py - V0) / RV, 0, NV - 1.001), i = u | 0, j = v | 0, s = u - i, t = v - j, R = o.raster, q = i + j * NU;
  const e = (R[q] * (1 - s) + R[q + 1] * s) * (1 - t) + (R[q + NU] * (1 - s) + R[q + NU + 1] * s) * t, grund = o.grund(x, y, z);
  if (e < 0) return grund - e * 0.6;
  let d = o.d;
  for (const [mu, mv, su, sv, mehr] of o.voll) d += mehr * Math.exp(-(((w - mu) / su) ** 2) - ((py - mv) / sv) ** 2);
  // Rillen: flache Linien im Muskel, zu den Enden hin auslaufend
  for (const [u1, v1, u2, v2, tief, breit] of o.rillen) {
    const ax = (w - u1) * GRAD, ay = py - v1, bx = (u2 - u1) * GRAD, by = v2 - v1, t = clamp((ax * bx + ay * by) / (bx * bx + by * by));
    const q2 = (ax - bx * t) ** 2 + (ay - by * t) ** 2;
    d -= tief * Math.exp(-q2 / (breit * breit)) * smooth(0, 0.3, t) * smooth(0, 0.3, 1 - t);
  }
  const h = 1 - Math.min(1, e / o.w);
  return grund - d * (1 - h * h);
}

/** Hilfsknochen zwischen Becken und Oberschenkel (Knochen 'halb' in anatomie.js): halbe Drehung um das Hueftgelenk. f: Beugung der Huefte, 1 = 90 Grad */
function hueftknochen(pose) {
  const a = pose.gesaess || pose.rumpf, b = pose.ober, Y = norm(add(a.Y, b.Y)), X = ortho(add(a.X, b.X), Y);
  return { ...frame(X, Y, cross(X, Y), J.huefte, b.o), f: Math.acos(clamp(dot(a.Y, b.Y), -1, 1)) / (Math.PI / 2) };
}
/** Bauteile in die Haltung bringen */
function stelle(pose, form) {
  pose = { ...pose, halb: hueftknochen(pose) }; const po = pose.po ?? 1; // po in der Ruhehaltung: flacheres Gesaess fuer sehr tief gebeugte Hueften
  // Das Gesaess spannt sich bei gebeugter Huefte als flacher Bogen um das Gelenk, sonst steht es spitz heraus
  const flach = ([x, y, z, r, kn]) => { if (kn !== 'halb') return [x, y, z, r, kn]; const f = Math.min(1.4, pose.halb.f), d = (1 - GESAESS.naeher * f) * po; return [x, J.huefte[1] + (y - J.huefte[1]) * d, z * d, r * (1 - GESAESS.duenner * f) * po, kn]; }, weicher = 1 + 1.2 * Math.min(1, pose.halb.f); // hoechstens 0.052: weiter reicht netz() nicht
  const kern = [], grund = grundform(kern);
  const greif = pose.griff || pose.hand;
  return BAU.filter((b) => (!b.form || b.form === form) && (b.helm === undefined || b.helm === !!pose.helm)).map(forme).map((b, nr) => {
    const f = b.form ? greif : pose[b.b], o = { nr, t: b.t, m: b.m || null, teil: b.bund || `${b.m}${b.teil || ''}`, k: b.m === 'gesaess' ? Math.min(b.k * weicher, 0.052) : b.k, g: GRUPPE[b.g || b.b], b: b.b, minus: b.minus, haar: b.haar, linie: b.linie && ansatz(b.linie) };
    if (b.t === 'p') {
      const P = b.umriss.map(([u, v]) => { const w = u * Math.PI / 180; return toWorld(f, [0.155 * Math.sin(w), v, 0.105 * Math.cos(w)]); });
      const lo = [0, 1, 2].map((q) => Math.min(...P.map((p) => p[q]))), hi = [0, 1, 2].map((q) => Math.max(...P.map((p) => p[q])));
      return Object.assign(o, { f, grund, raster: raster(b.umriss), d: b.d, w: b.w, voll: b.voll || [], rillen: b.rillen || [], mitte: lo.map((v, q) => (v + hi[q]) / 2), R: len(sub(hi, lo)) / 2 + 0.03 });
    }
    if (b.t === 'e') {
      if (b.b === 'halb') { const v = clamp(pose.halb.f * 1.4); b = { ...b, r: b.r.map((r) => r * mix(0.8, 1, v) * po) }; }
      Object.assign(o, { f, c: b.c, r: b.r, mitte: toWorld(f, b.c), R: Math.max(...b.r) });
      if (b.b === 'rumpf' && !b.m) kern.push(o);
      return o;
    }
    const roh = b.pts.map(flach).map(([x, y, z, r, kn]) => [...toWorld(kn ? pose[kn] : f, [x, y, z]), r]), pts = b.fein ? roh : kurve(roh); // fein: hat schon genug Punkte (Haarstraehnen)
    // Abflachen: Raum in Richtung n strecken, dort als runder Strang rechnen
    if (b.flach) {
      const [n, s] = b.flach, w = norm(add(add(mul(f.X, n[0]), mul(f.Y, n[1])), mul(f.Z, n[2])));
      o.n = w; o.q = 1 / s - 1;
    }
    const st = (p) => (o.n ? add(p, mul(o.n, dot(p, o.n) * o.q)) : p);
    o.seg = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = st(pts[i]), z = st(pts[i + 1]), d = sub(z, a);
      o.seg.push([a[0], a[1], a[2], d[0], d[1], d[2], 1 / (dot(d, d) || 1), pts[i][3], pts[i + 1][3] - pts[i][3]]);
    }
    const rMax = Math.max(...pts.map((p) => p[3]));
    const lo = [0, 1, 2].map((q) => Math.min(...pts.map((p) => p[q]))), hi = [0, 1, 2].map((q) => Math.max(...pts.map((p) => p[q])));
    o.mitte = lo.map((v, q) => (v + hi[q]) / 2);
    o.R = len(sub(hi, lo)) / 2 + rMax;
    o.seg = Float64Array.from(o.seg.flat());
    if (b.b === 'rumpf' && !b.m && rMax > 0.03) kern.push(o);
    return o;
  });
}

function abstand(o, x, y, z) {
  if (o.t === 'p') return platte(o, x, y, z);
  if (o.t === 'e') {
    const f = o.f, a = x - f.o[0], b = y - f.o[1], c = z - f.o[2], r = o.r;
    const u = (a * f.X[0] + b * f.X[1] + c * f.X[2] + f.j[0] - o.c[0]) / r[0], v = (a * f.Y[0] + b * f.Y[1] + c * f.Y[2] + f.j[1] - o.c[1]) / r[1], w = (a * f.Z[0] + b * f.Z[1] + c * f.Z[2] + f.j[2] - o.c[2]) / r[2];
    const k0 = Math.sqrt(u * u + v * v + w * w), k1 = Math.sqrt((u / r[0]) ** 2 + (v / r[1]) ** 2 + (w / r[2]) ** 2);
    const d = k1 < 1e-6 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
    if (!o.linie) return d;
    const g = Math.atan2(Math.abs(u) * r[0], w * r[2]) * 180 / Math.PI, i = g | 0, h = o.linie[i] + (o.linie[i + 1] - o.linie[i]) * (g - i); // Haar endet am Haaransatz
    return smax(d, (h - v * r[1] - o.c[1]) * 0.75, 0.011);
  }
  const n = o.n, S = o.seg;
  if (o.haar) { const l = Math.hypot(x - o.mitte[0], y - o.mitte[1], z - o.mitte[2]) - o.R; if (l > 0.02) return l + o.R * 0.5; } // viele kleine Straehnen: weiter weg reicht der ungefaehre Abstand
  if (n) { const h = (x * n[0] + y * n[1] + z * n[2]) * o.q; x += n[0] * h; y += n[1] * h; z += n[2] * h; }
  let best = 1e3, bi = 0, bh = 0;
  for (let i = 0; i < S.length; i += 9) {
    const px = x - S[i], py = y - S[i + 1], pz = z - S[i + 2], ax = S[i + 3], ay = S[i + 4], az = S[i + 5];
    let h = (px * ax + py * ay + pz * az) * S[i + 6]; h = h < 0 ? 0 : h > 1 ? 1 : h;
    const dx = px - ax * h, dy = py - ay * h, dz = pz - az * h;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz) - S[i + 7] - S[i + 8] * h;
    if (d < best) { best = d; bi = i; bh = h; }
  }
  if (n) { // Abstand im gestreckten Raum auf den echten zurueckrechnen
    const dx = x - S[bi] - S[bi + 3] * bh, dy = y - S[bi + 1] - S[bi + 4] * bh, dz = z - S[bi + 2] - S[bi + 5] * bh, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    const c = (dx * n[0] + dy * n[1] + dz * n[2]) / l;
    best /= Math.sqrt(1 + c * c * ((o.q + 1) ** 2 - 1));
  }
  return best;
}

/** Anteil des Halses: 0 am Ansatz (HALS.n), 1 am Schaedel, an der Laengsachse gleichmaessig verteilt */
const halsanteil = (q) => { const h = q[1] + 0.55 * (q[2] - HALS.n[2]) - HALS.n[1] - HALS.kurz; return 0.6 * clamp(h / HALS.l) + 0.4 * smooth(0, HALS.l, h); };

/** ziele: die drei Farben einer Uebung oder 'karte': jede Ecke kennt ihren Muskel, die Farbe kommt spaeter aus der Belastung */
export function buildBody(pose, ziele) {
  pose = netzhaltung(pose);
  const karte = ziele === 'karte', WERTE = karte ? 24 : 20;
  if (karte) ziele = [];
  const targets = [0, 1, 2].map((i) => (ziele[i] || '-').split('+')); // je Ecke drei Farben: zwei fuer Hauptmuskeln, eine fuer Nebenmuskeln ('a+b' = beide)
  // Handform: faust (um einen Griff), box (geballt), flach (aufgestuetzt), locker, zange (Pinzettengriff) oder umfasst (um einen Fuss); die rechte Hand darf eine andere haben
  const form = pose.form || (pose.flach ? 'flach' : 'faust'), formRe = pose.re ? pose.re.form || (pose.re.flach ? 'flach' : 'faust') : form;
  let teile = stelle(pose, form);
  // Arm nur an der Schulter weich mit dem Rumpf verbinden; Fusssohle eben abschneiden
  const hoehe = (fr, x, y, z) => (x - fr.o[0]) * fr.Y[0] + (y - fr.o[1]) * fr.Y[1] + (z - fr.o[2]) * fr.Y[2] + fr.j[1];
  const kn = toWorld(pose.fuss, J.knoechel); // nur am Fuss, sonst schneidet die Ebene beim Knien durch den Oberschenkel
  function dist(list, x, y, z) {
    let a = 1e3, b = 1e3, c = 1e3;
    for (let i = 0; i < list.length; i++) {
      const o = list[i], d = abstand(o, x, y, z), v = o.g === 0 ? a : o.g === 1 ? b : c;
      let w;
      if (o.minus) { const h = Math.max(o.k - Math.abs(v + d), 0) / o.k; w = Math.max(v, -d) + h * h * o.k * 0.25; } else w = v > 100 ? d : smin(v, d, o.k);
      if (o.g === 0) a = w; else if (o.g === 1) b = w; else c = w;
    }
    if (b < 0.03 && (x - kn[0]) ** 2 + (y - kn[1]) ** 2 + (z - kn[2]) ** 2 < 0.09) { const s = -hoehe(pose.fuss, x, y, z); if (s > -0.01 && s < 0.05) b = Math.max(b, s); }
    const r = smin(a, b, 0.012);
    return Math.abs(r - c) > 0.034 ? Math.min(r, c) : smin(r, c, 0.004 + 0.03 * smooth(1.32, 1.42, hoehe(pose.arm, x, y, z)));
  }
  const nah = (list, x, y, z, rand) => list.filter((o) => { const a = x - o.mitte[0], b = y - o.mitte[1], c = z - o.mitte[2], r = o.R + rand; return a * a + b * b + c * c < r * r; });

  const V = [], I = [], greif = pose.griff || pose.hand;
  const kopfHoehe = (p) => toBone(pose.kopf, p)[1], handHoehe = (p) => toBone(greif, p)[1], fussHoehe = (p) => toBone(pose.fuss, p)[1];

  /** Normalen, Furchen und Farbraender mit den Nachbarecken mitteln: nimmt feine Rillen weg, die Raender der Teilnetze bleiben */
  function glaette(w, tri, mal = 4) {
    const N = w.length, kante = new Map(), nachbar = w.map(() => new Set()), rand = new Uint8Array(N), felder = karte ? [3, 4, 5, 13, 14, 23] : [3, 4, 5, 10, 11, 12, 13, 14], falte = [6, 7, 8, 14, 16, 17, 18, 19];
    for (let t = 0; t < tri.length; t += 3) for (let q = 0; q < 3; q++) {
      const a = tri[t + q], b = tri[t + (q + 1) % 3], key = Math.min(a, b) * N + Math.max(a, b);
      kante.set(key, (kante.get(key) || 0) + 1); nachbar[a].add(b); nachbar[b].add(a);
    }
    for (const [key, n] of kante) if (n === 1) { const b = key % N, a = (key - b) / N; if (w[a][0] > 0 || w[b][0] > 0) rand[a] = rand[b] = 1; }
    // Knochengewichte und Nischen weiter verteilen, sonst franst die Hueftfalte aus, wenn sich das Bein streckt
    for (let m = 0; m < 16; m++) {
      const neu = w.map((e, i) => (rand[i] ? null : falte.map((q) => { let s = 0; for (const j of nachbar[i]) s += w[j][q]; return (e[q] + s / nachbar[i].size) / 2; })));
      neu.forEach((v, i) => { if (v) falte.forEach((q, j) => { w[i][q] = v[j]; }); });
    }
    if (mal < 4) for (let m = 0; m < 3; m++) { // Haaransatz
      const neu = w.map((e, i) => { let s = 0; for (const j of nachbar[i]) s += w[j][15]; return rand[i] ? e[15] : (e[15] + s / nachbar[i].size) / 2; });
      neu.forEach((v, i) => { w[i][15] = v; });
    }
    for (let m = 0; m < mal; m++) {
      const neu = w.map((e, i) => {
        if (rand[i]) return null;
        const n = nachbar[i].size;
        return felder.map((q) => { let s = 0; for (const j of nachbar[i]) s += w[j][q]; return (e[q] + s / n) / 2; });
      });
      neu.forEach((v, i) => {
        if (!v) return;
        felder.forEach((q, j) => { w[i][q] = v[j]; });
        const n = norm([w[i][0] === 0 ? 0 : v[0], v[1], v[2]]);
        w[i][3] = n[0]; w[i][4] = n[1]; w[i][5] = n[2];
      });
    }
  }

  // Ein Netz ueber einen Quader. weg(p): Ecke gehoert zu einem feineren Netz. seite: nur links (1) oder nur rechts (-1) anhaengen
  function netz(lo, hi, h, weg, seite = 0, mal = 4) {
    const N = lo.map((v, i) => Math.ceil((hi[i] - v) / h / 4) * 4), sx = N[0] + 1, sy = N[1] + 1, sz = N[2] + 1;
    const F = new Float32Array(sx * sy * sz).fill(1), id = (i, j, k) => i + sx * (j + sy * k), B = 4, rho = h * 1.5 * 1.7321, ecken = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => [a * h * 4, b * h * 4, c * h * 4])));
    const fern = (x, y, z) => weg([x, y, z]) && ecken.every((e) => weg([x + e[0], y + e[1], z + e[2]]));
    for (let k = 0; k < sz; k += B) for (let j = 0; j < sy; j += B) for (let i = 0; i < sx; i += B) {
      const cx = lo[0] + (i + 1.5) * h, cy = lo[1] + (j + 1.5) * h, cz = lo[2] + (k + 1.5) * h;
      if (weg && fern(cx, cy, cz)) continue; // dieser Teil gehoert ganz zu einem anderen Netz
      const ds = [], cand = nah(teile, cx, cy, cz, 0.12);
      let D = 1e3;
      for (const o of cand) { const d = abstand(o, cx, cy, cz); ds.push(d); if (!o.minus) D = Math.min(D, d); }
      if (D > rho * 1.4 + 0.02) continue;
      if (cand.some((o, n) => !o.minus && o.b !== 'fuss' && ds[n] < -rho * 1.5)) { // Block liegt ganz im Koerper
        for (let c = k; c < Math.min(k + B, sz); c++) for (let b = j; b < Math.min(j + B, sy); b++) F.fill(-1, id(i, b, c), id(Math.min(i + B, sx), b, c));
        continue;
      }
      const list = cand.filter((o, n) => ds[n] < Math.max(D, 0) + rho * 2.8 + 0.05);
      for (let c = k; c < Math.min(k + B, sz); c++) for (let b = j; b < Math.min(j + B, sy); b++) for (let a = i; a < Math.min(i + B, sx); a++) F[id(a, b, c)] = dist(list, lo[0] + a * h, lo[1] + b * h, lo[2] + c * h);
    }
    const cell = new Int32Array(sx * sy * sz).fill(-1), pts = [];
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
    const mitte = Math.abs(lo[0]) < 1e-9;
    for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) {
      let neg = 0;
      for (let n = 0; n < 8; n++) { v[n] = F[id(i + (n & 1), j + ((n >> 1) & 1), k + (n >> 2))]; if (v[n] < 0) neg++; }
      if (!neg || neg === 8) continue;
      const s = [0, 0, 0]; let n = 0;
      for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) {
        const t = v[a] / (v[a] - v[b]);
        for (let q = 0; q < 3; q++) { const u = (a >> q) & 1; s[q] += u + (((b >> q) & 1) - u) * t; }
        n++;
      }
      cell[id(i, j, k)] = pts.length;
      pts.push([mitte && i === 0 ? 0 : lo[0] + (i + s[0] / n) * h, lo[1] + (j + s[1] / n) * h, lo[2] + (k + s[2] / n) * h]);
    }
    const vier = [], quad = (a, b, c, d, flip) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      if (weg && weg(pts[a]) && weg(pts[b]) && weg(pts[c]) && weg(pts[d])) return;
      vier.push(flip ? [a, d, c, b] : [a, b, c, d]);
    };
    for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) {
      const f = F[id(i, j, k)] < 0;
      if (j && k && f !== F[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], !f);
      if (i && k && f !== F[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], !f);
      if (i && j && f !== F[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], !f);
    }
    // Ecken gleichmaessig verteilen (ecke() setzt sie danach wieder genau auf die Oberflaeche), dann je Viereck die kurze Diagonale
    const nb = pts.map(() => []), rand = new Uint8Array(pts.length), zahl = new Map(), M = pts.length;
    for (const q of vier) for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], key = Math.min(a, b) * M + Math.max(a, b), n = zahl.get(key) || 0;
      zahl.set(key, n + 1); if (!n) { nb[a].push(b); nb[b].push(a); }
    }
    for (const [key, n] of zahl) if (n === 1) { const b = key % M, a = (key - b) / M; if (pts[a][0] > 0 || pts[b][0] > 0) rand[a] = rand[b] = 1; }
    for (let m = 0; m < 5; m++) {
      const alt = pts.map((p) => p.slice());
      nb.forEach((l, i) => {
        if (!l.length || rand[i]) return;
        for (let q = alt[i][0] === 0 ? 1 : 0; q < 3; q++) pts[i][q] = (alt[i][q] + l.reduce((s, j) => s + alt[j][q], 0) / l.length) / 2;
      });
    }
    const weite = (a, b) => len(sub(pts[a], pts[b])), tri = [];
    for (const [a, b, c, d] of vier) if (weite(a, c) <= weite(b, d)) tri.push(a, b, c, a, c, d); else tri.push(a, b, d, b, c, d);
    // Ecken ausrechnen, linke und gespiegelte rechte Seite anhaengen
    const neu = new Int32Array(pts.length).fill(-1), basis = V.length / WERTE, werte = [];
    for (const t of tri) if (neu[t] < 0) { neu[t] = werte.length; werte.push(ecke(pts[t])); }
    glaette(werte, tri.map((t) => neu[t]), mal);
    if (seite >= 0) for (const w of werte) V.push(...w);
    if (seite <= 0) for (const w of werte) { const q = w.slice(); q[0] = -q[0]; q[3] = -q[3]; q[9] = -1; if (pose.einseitig) for (const i of [10, 11, 12]) q[i] = Math.min(q[i], -0.5); V.push(...q); } // einarmige Uebung: rechts leuchtet nichts
    const versatz = seite ? 0 : werte.length;
    for (let t = 0; t < tri.length; t += 3) {
      const [a, b, c] = [neu[tri[t]], neu[tri[t + 1]], neu[tri[t + 2]]].map((x) => x + basis);
      if (seite >= 0) I.push(a, b, c);
      if (seite <= 0) I.push(a + versatz, c + versatz, b + versatz);
    }
  }

  const down = (f) => mul(f.Y, -1);
  const eKnie = [pose.unter.o, norm(add(down(pose.ober), down(pose.unter)))];
  const eEll = [pose.hand.o, norm(add(down(pose.arm), down(pose.hand)))], eHand = [greif === pose.hand ? toWorld(pose.hand, J.handgelenk) : greif.o, norm(add(down(pose.hand), down(greif)))];
  const rumpfkern = teile.filter((o) => o.g === 0 && !o.m && o.b === 'rumpf'), beinkern = teile.filter((o) => o.g === 1 && !o.m), armkern = teile.filter((o) => o.g === 2 && !o.m && o.b === 'arm');

  function ecke(p) {
    const da = nah(teile, ...p, 0.14).map((o) => [o, abstand(o, ...p)]), weit = da.filter((q) => q[1] < 0.13).map((q) => q[0]), eng = da.filter((q) => q[1] < 0.05).map((q) => q[0]), ep = kopfHoehe(p) > 1.59 && p[0] < 0.1 ? 0.0012 : 0.003, D = (q) => dist(eng, q[0], q[1], q[2]);
    const grad = (q) => { let g = [0, 0, 0]; for (const t of [[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1]]) g = add(g, mul(t, D(add(q, mul(t, ep))))); return norm(g); };
    const m0 = p[0] === 0, eben = (n) => (m0 ? norm([0, n[1], n[2]]) : n);
    let n = eben(grad(p));
    for (let i = 0; i < 2; i++) p = sub(p, mul(n, clamp(D(p), -0.006, 0.006)));
    n = eben(grad(p));
    // Naechster Muskel, naechster anderer Muskel(kopf), naechster Nichtmuskel
    let haar = 1e3, haut = 1e3; // naechstes Haar und naechste Haut am Kopf
    let d1 = 1e3, d2 = 1e3, t1 = '', rumpf = 1e3, arm = 1e3, rest = 1e3;
    const ziel = targets.map(() => 1e3), andere = targets.map(() => 1e3), je = new Map();
    for (const o of eng) {
      if (o.minus) continue;
      const d = abstand(o, ...p);
      if (o.haar) haar = Math.min(haar, d); else haut = Math.min(haut, d);
      if (o.g === 2) arm = Math.min(arm, d); else rest = Math.min(rest, d);
      targets.forEach((t, i) => { if (t.includes(o.m)) ziel[i] = Math.min(ziel[i], d); else andere[i] = Math.min(andere[i], o.m ? d : d + 0.003); });
      if (karte && o.m) je.set(o.m, Math.min(je.get(o.m) ?? 1e3, d));
      if (!o.m) rumpf = Math.min(rumpf, d);
      else if (o.teil === t1) d1 = Math.min(d1, d);
      else if (d < d1) { d2 = d1; d1 = d; t1 = o.teil; } else d2 = Math.min(d2, d);
    }
    // Gewichte der Beinknochen; f: Punkt am Fussknochen
    const f = toBone(pose.fuss, p), gelenk = clamp((1 - Math.hypot((f[0] - 0.094) / 0.075, (f[1] - 0.088) / 0.044, (f[2] + 0.004) / 0.07)) * 4, -1, 1); // Bereich um das Sprunggelenk
    let ober = 0, unter = 0, fuss = 0, oa = 0, ua = 0, hd = 0, kf = 0;
    const kern = (l) => l.reduce((m, o) => Math.min(m, abstand(o, ...p)), 1e3);
    // Arm: um die Schulter weich in den Rumpf, am Ellbogen und Handgelenk quer zur Halbierenden getrennt
    if (arm < rest + 0.03) {
      const t = J.schulter[1] - toBone(pose.arm, p)[1];
      oa = smooth(-0.035, 0.045, kern(rumpfkern) - kern(armkern)) * smooth(-0.045, 0.06, t);
      if (arm < rest && t > 0.12) oa = 1;
      ua = arm < rest ? smooth(-0.05, 0.05, dot(sub(p, eEll[0]), eEll[1])) : 0;
      if (ua > 0.98) oa = 1;
      hd = ua * smooth(-0.022, 0.024, dot(sub(p, eHand[0]), eHand[1]));
    }
    if (arm > rest - 0.002) {
      // Der Hals dreht ueber seine ganze Laenge: vorn endet er unter dem Kinn, hinten hoeher am Nacken
      const q = toBone(pose.kopf, p); kf = halsanteil(q) * (1 - oa) * (1 - smooth(0.075, 0.13, p[0]) * (1 - smooth(1.56, 1.6, q[1])));
      const hip = smooth(-0.05, 0.05, kern(rumpfkern) - kern(beinkern));
      const kn = smooth(-0.05, 0.05, dot(sub(p, eKnie[0]), eKnie[1]));
      // Knoechel: vom Schienbein weich in den Fuss. Vor dem Knoechel zaehlt alles zum Fuss, sonst blieben die Zehen am Unterschenkel haengen
      const an = smooth(-0.07, 0.035, J.knoechel[1] - f[1] + 0.8 * Math.max(0, f[2] - 0.04));
      ober = hip * (1 - kn); unter = hip * kn * (1 - an); fuss = hip * kn * an;
    }
    const feld = targets.map((t, i) => (t.includes('sprunggelenk') ? gelenk : ziel[i] > 100 ? -1 : clamp((andere[i] - ziel[i]) / 0.014, -1, 1)));
    let ao = 0;
    const umfeld = weit.filter((o) => (ua > 0.5 ? o.g === 2 : o.b !== 'hand')); // Unterarm und Hand bewegen sich weg: Sie duerfen keinen Schatten am Bein hinterlassen
    for (const [s, w] of [[0.01, 0.9], [0.025, 0.8], [0.055, 0.6], [0.1, 0.4]]) ao += Math.max(0, s - dist(umfeld, p[0] + n[0] * s, p[1] + n[1] * s, p[2] + n[2] * s)) / s * w;
    // Furche: 0 genau zwischen zwei Muskeln, 1 auf dem Muskelbauch; tief unter der Oberflaeche zaehlt sie nicht
    const furche = 1 - (1 - smooth(0, 0.014, d2 - d1)) * (1 - smooth(0.008, 0.02, d1));
    const werte = [...p, ...n, ober, unter, fuss, 1, ...feld, furche, clamp(1 - ao * 0.42, 0.2), fuss > 0.5 ? smooth(0.1, 0.132, f[2]) : haar > 0.02 ? 0 : clamp(0.5 + (haut - haar) / 0.009), oa, ua, hd, kf];
    if (karte) {
      const [a = ['', 1e3], b = a] = [...je].sort((x, y) => x[1] - y[1]), nr = (m) => Math.max(0, KARTE.indexOf(m[0]));
      werte.push(nr(a), nr(b), 0.5 - 0.5 * clamp((b[1] - a[1]) / 0.012), je.size ? clamp((rumpf + 0.003 - a[1]) / 0.014, -1, 1) : -1);
    }
    return werte;
  }

  // Der Kopf gehoert ganz ins feine Netz, auch der Nackenansatz: Bei geneigtem Kopf liegt der ausserhalb der Kopfteile, und dort klaffte sonst ein Loch
  const kopfRaum = () => { const l = kiste(teile.filter((o) => o.b === 'kopf'), 0.04), e = [-0.125, 0.125].flatMap((x) => [-0.13, 0.1].map((z) => toWorld(pose.kopf, [x, 1.555, z]))); return l.map((v, i) => (i < 3 ? Math.min(v, ...e.map((p) => p[i])) : Math.max(v, ...e.map((p) => p[i - 3])))); };
  // Grenzen aus der Haltung: grobes Netz fuer den Koerper, feine Netze fuer Kopf, Hand und Fuss
  const kiste = (l, r) => [0, 1, 2].map((q) => Math.min(...l.map((o) => o.mitte[q] - o.R)) - r).concat([0, 1, 2].map((q) => Math.max(...l.map((o) => o.mitte[q] + o.R)) + r));
  const alle = kiste(teile, 0.01), kopf = kopfRaum(), handKiste = (l) => kiste(l.filter((o) => o.b === 'hand' && !o.m && o.R < 0.08), 0.012), fuss = kiste(teile.filter((o) => o.b === 'fuss'), 0.012);
  // Zwei Handformen teilen sich einen Ausschnitt, sonst klafft an der rechten Hand ein Spalt zum groben Netz
  const teileRe = formRe === form ? null : stelle(pose, formRe), h0 = handKiste(teile), h1 = teileRe ? handKiste(teileRe) : h0, hand = h0.map((v, i) => (i < 3 ? Math.min : Math.max)(v, h1[i]));
  const naechst = (p, arm) => teile.reduce((m, o) => ((o.g === 2) === arm ? Math.min(m, abstand(o, ...p)) : m), 1e3);
  const armRaum = kiste(teile.filter((o) => o.g === 2), 0.02); // Haende vor dem Gesicht gehoeren nicht zum Kopf
  const inKopf = (p) => kopfHoehe(p) > 1.572 && p[0] < 0.12 && !([0, 1, 2].every((q) => p[q] > armRaum[q] && p[q] < armRaum[q + 3]) && naechst(p, true) < naechst(p, false));
  const inHand = (p) => handHoehe(p) < 0.936 && /* ueber dem Daumenballen, dort sind alle Handformen gleich */ [0, 1, 2].every((q) => p[q] > hand[q] && p[q] < hand[q + 3]) && naechst(p, true) < naechst(p, false);
  const inFuss = (p) => fussHoehe(p) < 0.088 && [0, 1, 2].every((q) => p[q] > fuss[q] && p[q] < fuss[q + 3]);
  netz([0, alle[1], alle[2]], [alle[3], alle[4], alle[5]], 0.0085, (p) => inKopf(p) || inHand(p) || inFuss(p));
  netz([0, kopf[1], kopf[2]], [kopf[3], kopf[4], kopf[5]], 0.0029, (p) => !inKopf(p) || kopfHoehe(p) < 1.567, 0, 1); // wenig glaetten, sonst verschwimmt das Gesicht
  const handnetz = (seite) => netz([hand[0], hand[1], hand[2]], [hand[3], hand[4], hand[5]], 0.0045, (p) => !inHand(p), seite);
  handnetz(formRe === form ? 0 : 1);
  netz([fuss[0], fuss[1], fuss[2]], [fuss[3], fuss[4], fuss[5]], 0.0048, (p) => !inFuss(p));
  if (teileRe) { teile = teileRe; handnetz(-1); }
  return { V: new Float32Array(V), I: new Uint32Array(I), stride: WERTE };
}
