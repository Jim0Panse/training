// Bausteine fuer die Geraete: Kaesten mit runden Kanten, Rohre, Gewichtsscheiben.
// Je Ecke 7 Werte: Ort 3, Normale 3, Werkstoff
import { add, sub, mul, norm, cross, len, clamp } from './mathe.js';

export class Mesh {
  constructor() { this.v = []; this.i = []; }
  vert(p, n, m) { this.v.push(...p, ...n, m); return this.v.length / 7 - 1; }
  /** Kasten: Mitte, halbe Masse, Kantenradius, Achsen */
  box(c, h, r, [X, Y, Z], m) {
    r = Math.min(r, ...h);
    const ax = h.map((a) => { const i = a - r; return [-a, -i - r * 0.4142, -i, i, i + r * 0.4142, a]; });
    const w = (p) => add(add(mul(X, p[0]), mul(Y, p[1])), mul(Z, p[2]));
    const right = cross(X, Y)[0] * Z[0] + cross(X, Y)[1] * Z[1] + cross(X, Y)[2] * Z[2] > 0;
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const b = (a + 1) % 3, d = (a + 2) % 3, base = this.v.length / 7;
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
        const q = [0, 0, 0]; q[a] = s * h[a]; q[b] = ax[b][i]; q[d] = ax[d][j];
        const inn = q.map((x, k) => clamp(x, -(h[k] - r), h[k] - r)), n = norm(sub(q, inn));
        this.vert(add(c, w(add(inn, mul(n, r)))), w(n), m);
      }
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        const A = base + i * 6 + j, B = A + 6, C = B + 1, D = A + 1;
        if ((s > 0) === right) this.i.push(A, B, C, A, C, D); else this.i.push(A, C, B, A, D, C);
      }
    }
  }
  /** Vierkantprofil von a nach b, halbe Breite w */
  beam(a, b, w, m) {
    const d = norm(sub(b, a)), X = Math.abs(d[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0], Y = norm(cross(d, X));
    this.box(mul(add(a, b), 0.5), [w, w, len(sub(b, a)) / 2], w * 0.35, [norm(cross(Y, d)), Y, d], m);
  }
  /** Drehkoerper um die Achse: Profil aus [Hoehe, Radius, Werkstoff?], jede Strecke mit eigener Normale */
  lathe(c, axis, prof, m, seg = 40) {
    const d = norm(axis), X = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), Y = cross(d, X);
    for (let k = 0; k < prof.length - 1; k++) {
      const [h0, r0] = prof[k], [h1, r1, mm] = prof[k + 1], nl = Math.hypot(h1 - h0, r1 - r0) || 1, nr = (h1 - h0) / nl, nh = -(r1 - r0) / nl, base = this.v.length / 7;
      for (let i = 0; i <= seg; i++) {
        const t = i / seg * Math.PI * 2, e = add(mul(X, Math.cos(t)), mul(Y, Math.sin(t))), n = add(mul(e, nr), mul(d, nh));
        this.vert(add(c, add(mul(d, h0), mul(e, r0))), n, mm ?? m); this.vert(add(c, add(mul(d, h1), mul(e, r1))), n, mm ?? m);
      }
      for (let i = 0; i < seg; i++) { const a = base + i * 2; this.i.push(a, a + 2, a + 3, a, a + 3, a + 1); }
    }
  }
  cyl(a, b, r, m) {
    const h = len(sub(b, a)), f = Math.min(r * 0.25, 0.006);
    this.lathe(a, sub(b, a), [[0, 0], [0, r - f], [f, r], [h - f, r], [h, r - f], [h, 0]], m, 24);
  }
  /** Rohr durch die Punkte p. r: Radius oder je Punkt einer, zu: Anfang und Ende verbunden (Schlaegerkopf) */
  rohr(p, r, m, { zu = false, n = 10 } = {}) {
    const N = p.length, base = this.v.length / 7, rad = (i) => (Array.isArray(r) ? r[i] : r); let X = null;
    for (let i = 0; i < N; i++) {
      const d = norm(sub(p[zu ? (i + 1) % N : Math.min(N - 1, i + 1)], p[zu ? (i + N - 1) % N : Math.max(0, i - 1)]));
      const h = X || (Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]); X = norm(sub(h, mul(d, h[0] * d[0] + h[1] * d[1] + h[2] * d[2]))); // Richtung mitnehmen, damit sich das Rohr nicht verdreht
      const Y = cross(d, X);
      for (let j = 0; j <= n; j++) { const w = j / n * 2 * Math.PI, c = Math.cos(w), s = Math.sin(w), q = rad(i), [a, b] = Array.isArray(q) ? q : [q, q]; this.vert(add(p[i], add(mul(X, a * c), mul(Y, b * s))), norm(add(mul(X, b * c), mul(Y, a * s))), m); }
    }
    for (let i = 0; i < (zu ? N : N - 1); i++) for (let j = 0; j < n; j++) { const a = base + i * (n + 1) + j, b = base + ((i + 1) % N) * (n + 1) + j; this.i.push(a, a + 1, b + 1, a, b + 1, b); }
  }
  /** Kugel mit glatter Oberflaeche */
  kugel(c, r, m, seg = 32) {
    const prof = []; for (let i = 0; i <= 20; i++) { const w = i / 20 * Math.PI; prof.push([-r * Math.cos(w), r * Math.sin(w)]); }
    const v0 = this.v.length; this.lathe(c, [0, 1, 0], prof, m, seg);
    for (let i = v0; i < this.v.length; i += 7) { const n = norm(sub(this.v.slice(i, i + 3), c)); this.v[i + 3] = n[0]; this.v[i + 4] = n[1]; this.v[i + 5] = n[2]; }
  }
  /** Polsterrolle mit runden Kanten */
  rolle(a, b, r, m) {
    const h = len(sub(b, a)), f = 0.02, prof = [[0, 0], [0, r - f]];
    for (let i = 1; i <= 5; i++) { const w = i / 5 * Math.PI / 2; prof.push([f - f * Math.cos(w), r - f + f * Math.sin(w)]); }
    this.lathe(a, sub(b, a), [...prof, ...prof.map(([x, y]) => [h - x, y]).reverse()], m, 32);
  }
  /** Gewichtsscheibe mit Rand, Vertiefung und Stahlnabe */
  plate(c, axis, R, w, m, hub) {
    const h = w / 2, g = 0.008;
    this.lathe(c, axis, [[-h, 0.03, hub], [-h, 0.055, hub], [-h + g, 0.062], [-h + g, R * 0.8], [-h, R * 0.85], [-h, R - 0.006], [-h + 0.006, R], [h - 0.006, R], [h, R - 0.006], [h, R * 0.85], [h - g, R * 0.8], [h - g, 0.062], [h, 0.055], [h, 0.03, hub]], m, 56);
  }
  /** Baut mit fn(this) und versetzt alles Neue mit der Matrix M (nur Drehung und Verschiebung) */
  versetzt(M, fn) {
    const v0 = this.v.length; fn(this);
    for (let i = v0; i < this.v.length; i += 7) {
      const [a, b, c, p, q, r] = this.v.slice(i, i + 6);
      for (let j = 0; j < 3; j++) { this.v[i + j] = M[j] * a + M[4 + j] * b + M[8 + j] * c + M[12 + j]; this.v[i + 3 + j] = M[j] * p + M[4 + j] * q + M[8 + j] * r; }
    }
    return this;
  }
  /** Uebernimmt alles aus einem anderen Netz */
  dazu(n) { const o = this.v.length / 7; for (const x of n.v) this.v.push(x); for (const i of n.i) this.i.push(i + o); return this; }
  done() { return { V: new Float32Array(this.v), I: new Uint32Array(this.i), stride: 7 }; }
}
