// Bleiben alle Gelenke in menschlichen Grenzen, und laufen Arme nirgends durch den Koerper? Nur fuer die Entwicklung (auf einer leeren Seite wie /js/version.js):
//   (await (await import('/js/dev/joint-check.js')).gelenke(['uebungen/bizepscurls', 'sport/golf-abschlag'], 'm')).join('\n')
// Grenzen in Grad: Knie und Ellbogen beugen, hand+ = Handgelenk zum Handruecken, hand- = zur Handflaeche, kante = zur Seite, drall = Unterarm gegen den Oberarm gedreht
// (0 = Daumen in Richtung der Ellenbeuge), oberarm = Oberarm um die eigene Achse, fuss+ = Fuss zum Schienbein, fuss- = gestreckt.
// hueftdrehung = Oberschenkel um die eigene Achse gegen das Becken gedreht (+ nach aussen, - nach innen).
// tief: so weit (cm) steckt ein Arm im Rumpf, Kopf, Bein oder im anderen Arm; boden: unter dem Boden
// fehlt: so weit (cm) bleibt eine Hand oder ein Fuss vom Ziel weg, weil Arm oder Bein zu kurz sind: sie haengen dann in der Luft statt auf Bank, Wand oder Stange
import { waehle, J } from '../figure/koerper.js';
import { sub, add, mul, dot, cross, len, clamp, toWorld, toBone, biege } from '../figure/mathe.js';

export const GRENZE = { knie: 152, ellbogen: 150, 'hand+': 95, 'hand-': 80, kante: 40, drall: 110, 'fuss+': 44, 'fuss-': 85, spreizen: 72, 'huefte+': 156, 'huefte-': 38, 'hueftdrehung+': 60, 'hueftdrehung-': 48, tief: 3, boden: 4, fehlt: 0.9 };
const G = 180 / Math.PI, w3 = (a, b) => Math.acos(clamp(dot(a, b), -1, 1)) * G, sp = (v) => [-v[0], v[1], v[2]];
/** kleinster Abstand zweier Strecken */
function strecken(p1, q1, p2, q2) {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), n = a * e - b * b;
  let s = n > 1e-9 ? clamp((b * f - c * e) / n) : 0, t = (b * s + f) / e;
  if (t < 0) { t = 0; s = clamp(-c / a); } else if (t > 1) { t = 1; s = clamp((b - c) / a); }
  return len(sub(add(p1, mul(d1, s)), add(p2, mul(d2, t))));
}
const RUMPF = [[[0, 1.31, -0.004], [0.15, 0.19, 0.105]], [[0, 1.1, 0.004], [0.13, 0.18, 0.09]], [[0, 0.95, 0], [0.135, 0.09, 0.09]]], KOPF = [[[0, 1.72, -0.01], [0.075, 0.095, 0.098]], [[0, 1.64, 0.03], [0.05, 0.06, 0.055]]];
/** wie tief ein Punkt in einem der Ellipsoide steckt (Meter) */
const drin = (l, p) => Math.max(...l.map(([c, r]) => { const q = p.map((v, i) => (v - c[i]) / r[i]), k = len(q); return (1 - k) * Math.min(...r) * (k > 1e-3 ? 1 : 1); }));

/** Haltung eines Beins am Becken: [gebeugt, abgespreizt, gedreht] in Grad. Gedreht heisst: gegen die Lage, die der Oberschenkel auf dem kuerzesten Weg aus dem Stand erreicht */
export function hueftwinkel(P, re) {
  const s = re ? P.re || P : P, B = P.gesaess || P.rumpf, q = (v) => { const w = re ? sp(v) : v, a = [dot(w, B.X), dot(w, B.Y), dot(w, B.Z)]; return re ? sp(a) : a; }, o = q(mul(s.ober.Y, -1)), z = q(s.ober.Z);
  const ab = [0, -1, 0], a = cross(ab, o), c = dot(ab, o), dreh = (v) => add(add(mul(v, c), cross(a, v)), mul(a, dot(a, v) / (1 + Math.max(-0.95, c)))), z0 = dreh([0, 0, 1]);
  return [Math.atan2(o[2], -o[1]) * G, Math.asin(clamp(o[0], -1, 1)) * G, Math.atan2(dot(cross(z0, z), mul(o, -1)), dot(z0, z)) * G];
}
/** Verlauf der Beine: je Zeit hueftwinkel() und Knie, links | rechts */
export async function beinverlauf(datei, zeiten, art = 'm') {
  waehle(art); const M = await import(`../figure/${datei}.js`), U = M.default || M;
  return zeiten.map((t) => { const P = U.pose(U.ablauf(t).k); return `${t.toFixed(2)}  ${[0, 1].map((r) => [...hueftwinkel(P, r), w3((r ? P.re || P : P).ober.Y, (r ? P.re || P : P).unter.Y)].map((v) => String(Math.round(v)).padStart(5)).join('')).join('  |')}`; });
}
/** Verlauf der Arme einer Bewegung, zum Suchen der Stelle: je Zeit [ellbogen, hand (+ zum Handruecken), kante, drall] links | rechts */
export async function verlauf(datei, zeiten, art = 'm') {
  waehle(art); const M = await import(`../figure/${datei}.js`), U = M.default || M;
  return zeiten.map((t) => { const P = U.pose(U.ablauf(t).k); return `${t.toFixed(2)}  ${[P, P.re || P].map((s) => { const g = s.griff || s.hand, u = s.hand.Y, z0 = cross(s.arm.X, u), z1 = sub(g.Z, mul(u, dot(g.Z, u))); return [w3(s.arm.Y, u), Math.atan2(dot(u, g.X), dot(u, g.Y)) * G, Math.asin(clamp(dot(u, g.Z), -1, 1)) * G, Math.atan2(dot(cross(z0, z1), u), dot(z0, z1)) * G].map((v) => String(Math.round(v)).padStart(5)).join(''); }).join('  |')}`; });
}
export async function gelenke(dateien, art = 'm', n = 48) {
  waehle(art); const aus = [];
  for (const datei of dateien) {
    let U; try { const M = await import(`../figure/${datei}.js`); U = M.default || M; } catch (e) { aus.push(`${datei}: ${e.message}`); continue; }
    const max = {}, merke = (k, v, t) => { if (!max[k] || v > max[k][0]) max[k] = [v, t]; };
    for (let i = 0; i < n; i++) {
      const t = U.DAUER * i / n, P = U.pose(U.ablauf(t).k), seiten = [P, P.re || P], arme = [];
      seiten.forEach((s, r) => {
        const S = r ? ' re' : ' li', m = (k, v) => merke(k + S, v, t), griff = s.griff || s.hand, B = P.gesaess || P.rumpf, R = P.rumpf;
        m('knie', w3(s.ober.Y, s.unter.Y)); m('ellbogen', w3(s.arm.Y, s.hand.Y));
        m('fehlt hand', 100 * (s.fehlt || 0)); m('fehlt fuss', 100 * len(sub(toWorld(s.unter, J.knoechel), toWorld(s.fuss, J.knoechel))));
        const u = s.hand.Y, fl = Math.atan2(dot(u, griff.X), dot(u, griff.Y)) * G, ka = Math.asin(clamp(dot(u, griff.Z), -1, 1)) * G; // X = Handruecken
        m('hand+', fl); m('hand-', -fl); m('kante', Math.abs(ka));
        const z0 = cross(s.arm.X, u), z1 = sub(griff.Z, mul(u, dot(griff.Z, u))); // Daumenseite: Beugen und Strecken der Hand aendern sie nicht
        m('drall', Math.abs(Math.atan2(dot(cross(z0, z1), u), dot(z0, z1)) * G));
        const fz = s.fuss.Y, f = Math.atan2(dot(fz, s.unter.Z), dot(fz, s.unter.Y)) * G; m('fuss+', -f); m('fuss-', f); // Fusssohle gegen Schienbein
        const o = mul(s.ober.Y, -1), bx = r ? -dot(sp(o), B.X) : dot(o, B.X), oo = r ? sp(o) : o;
        m('huefte+', Math.atan2(dot(oo, B.Z), -dot(oo, B.Y)) * G * (Math.abs(bx) < 0.8 ? 1 : 0)); m('huefte-', -Math.atan2(dot(oo, B.Z), -dot(oo, B.Y)) * G * (Math.abs(bx) < 0.8 && dot(oo, B.Y) < 0 ? 1 : 0));
        { const d = hueftwinkel(P, r)[2]; m('hueftdrehung+', d); m('hueftdrehung-', -d); }
        m('spreizen', Math.asin(clamp(bx, -1, 1)) * G);
        const W = (p) => (r ? sp(p) : p), el = W(s.hand.o), hg = W(toWorld(s.hand, J.handgelenk)), fa = W(toWorld(griff, [J.faust[0], 0.86, 0])), knie = W(s.unter.o), hu = W(s.ober.o), kn = W(s.fuss.o);
        arme.push([el, hg, fa]);
        for (const p of [mul(add(el, hg), 0.5), hg, fa]) {
          let q = toBone(R, p); if (P.biegung) q = q[1] < 1.2 ? [0, 9, 0] : q;
          m('tief rumpf', 100 * drin(RUMPF, q)); m('tief kopf', 100 * drin(KOPF, toBone(P.kopf, p)));
        }
        for (const [b, z] of [[seiten[0], (p) => p], [seiten[1], sp]]) { const h = z(b.ober.o), k = z(b.unter.o), f2 = z(b.fuss.o), h2 = add(mul(h, 0.7), mul(k, 0.3)); for (const [a, c, rr] of [[el, hg, 0.03], [hg, fa, 0.025]]) { m('tief bein', 100 * (0.062 + rr - strecken(a, c, h2, k))); m('tief wade', 100 * (0.04 + rr - strecken(a, c, k, f2))); } }
        for (const [k, p, rr] of [['knie', knie, 0.045], ['fuss', kn, 0.05], ['ellbogen', el, 0.03], ['hand', fa, 0.015]]) m(`boden ${k}`, 100 * (rr - p[1]));
      });
      const [a, b] = arme; for (const [p, q] of [[0, 1], [1, 2]]) for (const [c, d] of [[0, 1], [1, 2]]) merke('tief arm', 100 * (0.055 - strecken(a[p], a[q], b[c], b[d])), t);
    }
    const f = Object.entries(max).filter(([k, v]) => { const g = GRENZE[k.replace(/ (li|re)$/, '')] ?? GRENZE[k.split(' ')[0]]; return v[0] > g; }).map(([k, v]) => `${k} ${Math.round(v[0])}@${v[1].toFixed(2)}`);
    if (f.length) aus.push(`${datei.split('/').pop()}: ${f.join(', ')}`);
  }
  return aus;
}
