// Sucht zu einer Bewegung mit fuehrt (Golf, Eishockey) Haende und Ellbogen, bei denen beide Handgelenke in ihren Grenzen bleiben. Nur fuer die Entwicklung:
//   (await import('/js/dev/stick-solver.js')).loese(f, [{ t: 1.14, d: [-0.36, -0.72, 0.58], el: 40, er: 14, g: 0.42, y: 0.04, lang: 1.3 }], 26)
// f: Ergebnis von haltungen() (die Datei der Bewegung muss es exportieren), t: Zeit, d: gewuenschte Richtung des Schlaegers, el und er: so weit sind linker und rechter Ellbogen gebeugt, g: Abstand der Haende,
// y: Hoehe des Schlaegerkopfs, lang: Laenge bis dorthin, p: gewuenschter Ort der oberen Hand. Liefert a, l, d, vl und vr fuer die Schluesselhaltung.
import { waehle, J } from '../figure/koerper.js';
import { add, sub, mul, dot, cross, norm, len, clamp, toWorld } from '../figure/mathe.js';
import { rumpfLage, amKoerper, arme, blatt } from '../figure/haltung.js';
import { amStiel, inHand, spiegelx } from '../figure/sport.js';

const G = 180 / Math.PI, ueber = (v, m, s) => (Math.max(0, Math.abs(v) - m) / s) ** 2;
export const masse = (s) => { const u = s.hand.Y, g = s.griff, z0 = cross(s.arm.X, u), z1 = sub(g.Z, mul(u, dot(g.Z, u))); return { ellbogen: Math.acos(clamp(dot(s.arm.Y, u), -1, 1)) * G, hand: Math.atan2(dot(u, g.X), dot(u, g.Y)) * G, kante: Math.asin(clamp(dot(u, g.Z), -1, 1)) * G, drall: Math.atan2(dot(cross(z0, z1), u), dot(z0, z1)) * G }; };
export function loese(f, wuensche, schraeg = 25, { art = 'm', schief = 28, n = 5000 } = {}) {
  waehle(art); let saat = 7; const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647, z = () => zufall() + zufall() + zufall() - 1.5;
  let vor = null;
  return wuensche.map((w) => {
    const k = f.bei(w.t), R = rumpfLage({ ...k, huefte: [k.h[2] || 0, k.h[0], k.h[1]], rumpf: k.w }).rumpf, b = amKoerper(R), am = (v) => [dot(v, R.X), dot(v, R.Y), dot(v, R.Z)], D = norm(w.d);
    const baue = ([p, d, vl, vr]) => {
      const dd = norm(d), A = norm(sub(b.p(p), b.p(J.schulter))), v = am(A), S = b.p(add(J.schulter, blatt(v[1], v[2]))), P = b.p(p);
      const L = arme(R, R.Y, { griff: P, achse: dd, pol: mul(b.v(vl), 4), fest: true, genau: true, blatt: true, schief: schraeg });
      const o = P, Rr = { ...R, X: mul(spiegelx(R.X), -1), Y: spiegelx(R.Y), Z: spiegelx(R.Z), o: spiegelx(R.o) }, ar = amStiel(o, dd, w.g, { pr: b.re.v(vr), schief }).armRe;
      return { L, R: arme(Rr, Rr.Y, ar), ziel: ar.griff, S, P, d: dd };
    };
    const kosten = (x) => {
      const q = baue(x), l = masse(q.L), r = masse(q.R), winkel = Math.acos(clamp(dot(q.d, D), -1, 1)) * G, nl = Math.acos(clamp(-dot(q.L.hand.Y, q.d), -1, 1)) * G;
      let c = (winkel / 12) ** 2 + ((l.ellbogen - w.el) / 14) ** 2 + ((r.ellbogen - w.er) / 9) ** 2 + (len(sub(toWorld(q.R.griff, J.faust), q.ziel)) / 0.006) ** 2 + (len(sub(toWorld(q.L.griff, J.faust), q.P)) / 0.01) ** 2;
      c += ueber(nl - 66, 30, 6) + ueber(l.drall, 45, 20) + ueber(r.kante, 30, 6) + ueber(r.hand, 15, 12) + ueber(r.drall, 50, 20);
      if (w.y !== undefined) c += ((add(q.P, mul(q.d, w.lang))[1] - w.y) / 0.02) ** 2;
      if (w.p) c += (len(sub(q.P, w.p)) / 0.1) ** 2;
      for (const [s, m] of [[q.L, 1], [q.R, -1]]) for (const u of [0, 0.5, 1]) { const o = add(mul(s.hand.o, 1 - u), mul(s.griff.o, u)), k = am(sub(m < 0 ? spiegelx(o) : o, R.o)), y = k[1] + R.j[1]; if (y > 0.85 && y < 1.5) c += Math.max(0, 1.35 - Math.hypot(k[0] / 0.17, (k[2] + R.j[2]) / 0.13)) * 14; }
      for (const v of [x[2], x[3]]) c += Math.max(0, v[1] - 0.1) * 6 + Math.max(0, v[2]) * 3 + Math.max(0, -v[0]) * 4; // Ellbogen nach unten, hinten und aussen
      if (vor) c += (len(sub(x[0], vor[0])) / 0.35) ** 2 + (len(sub(norm(x[2]), norm(vor[2]))) / 0.7) ** 2 + (len(sub(norm(x[3]), norm(vor[3]))) / 0.7) ** 2;
      return c;
    };
    let best = null;
    for (let start = 0; start < 5; start++) {
      let x = [[(start - 2) * 0.12, 1.1, 0.42], D, [0.7, -0.6, -0.4], [0.7, -0.8, -0.3]], c = kosten(x), s = 1;
      for (let i = 0; i < n; i++) { const y = x.map((v, j) => (zufall() < 0.6 ? v.map((q) => q + z() * s * [0.12, 0.2, 0.5, 0.5][j]) : v)); y[1] = norm(y[1]); y[2] = norm(y[2]); y[3] = norm(y[3]); const k = kosten(y); if (k < c) { c = k; x = y; } s = 0.02 + 0.98 * (1 - i / n) ** 2; }
      if (!best || c < best.c) best = { c, x };
    }
    vor = best.x; const q = baue(best.x), r2 = (v) => v.map((x) => +x.toFixed(2)), a = sub(q.P, q.S), m = (s) => Object.values(masse(s)).map(Math.round).join(' ');
    return { t: w.t, kosten: +best.c.toFixed(1), a: r2(norm(a)), l: +len(a).toFixed(3), d: r2(q.d), vl: r2(best.x[2]), vr: r2(best.x[3]), links: m(q.L), rechts: m(q.R), p: r2(q.P), kopf: r2(add(q.P, mul(q.d, w.lang || 1))) };
  });
}
