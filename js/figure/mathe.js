// Kleine Vektor- und Matrixhilfen. Achsen: x = seitlich (links der Figur positiv), y = oben, z = vorn.
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => mul(a, 1 / (len(a) || 1));
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Richtung in der Seitenansicht: 0 Grad = nach vorn, 90 Grad = nach oben */
export const dirDeg = (g) => { const r = g * Math.PI / 180; return [0, Math.sin(r), Math.cos(r)]; };
/** b von der Komponente entlang a befreien */
export const ortho = (b, a) => norm(sub(b, mul(a, dot(a, b))));

// Knochen-Lage: Achsen X, Y, Z in der Welt, Drehpunkt j (im Stand) liegt in der Pose bei o
export const frame = (X, Y, Z, j, o) => ({ X, Y, Z, j, o });
export const frameYZ = (Y, front, j, o) => { const y = norm(Y), z = ortho(front, y); return frame(cross(y, z), y, z, j, o); };
export const toWorld = (f, p) => { const q = sub(p, f.j); return add(f.o, add(add(mul(f.X, q[0]), mul(f.Y, q[1])), mul(f.Z, q[2]))); };
export const toBone = (f, p) => { const q = sub(p, f.o); return [dot(q, f.X) + f.j[0], dot(q, f.Y) + f.j[1], dot(q, f.Z) + f.j[2]]; };
/** Matrix (spaltenweise), die einen Punkt der Ruhepose a in die Pose b bringt */
export function delta(a, b) {
  const c = [];
  for (let i = 0; i < 3; i++) c.push(add(add(mul(b.X, a.X[i]), mul(b.Y, a.Y[i])), mul(b.Z, a.Z[i])));
  const R = (p) => add(add(mul(c[0], p[0]), mul(c[1], p[1])), mul(c[2], p[2]));
  const t = sub(b.o, R(a.o));
  return [...c[0], 0, ...c[1], 0, ...c[2], 0, ...t, 1];
}
/** Drehung einer Matrix als Quaternion [x, y, z, w] */
function quat(m) {
  const t = m[0] + m[5] + m[10];
  if (t > 0) { const s = 2 * Math.sqrt(t + 1); return [(m[6] - m[9]) / s, (m[8] - m[2]) / s, (m[1] - m[4]) / s, s / 4]; }
  const i = m[0] > m[5] && m[0] > m[10] ? 0 : m[5] > m[10] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, e = (z, sp) => m[sp * 4 + z];
  const s = 2 * Math.sqrt(1 + e(i, i) - e(j, j) - e(k, k)), q = [0, 0, 0, 0];
  q[i] = s / 4; q[j] = (e(j, i) + e(i, j)) / s; q[k] = (e(k, i) + e(i, k)) / s; q[3] = (e(k, j) - e(j, k)) / s;
  return q;
}
/** Matrix mit der Drehung genau zwischen a und b, die den Punkt von nach nach bringt */
export function halb(a, b, von, nach) {
  const p = quat(a), r = quat(b), v = p[0] * r[0] + p[1] * r[1] + p[2] * r[2] + p[3] * r[3] < 0 ? -1 : 1;
  const s = p.map((x, i) => x + r[i] * v), l = Math.hypot(...s) || 1, [x, y, z, w] = s.map((c) => c / l);
  const A = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], B = [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], C = [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
  const t = sub(nach, add(add(mul(A, von[0]), mul(B, von[1])), mul(C, von[2])));
  return [...A, 0, ...B, 0, ...C, 0, ...t, 1];
}
/** Spiegelt eine Matrix an der Koerpermitte (x = 0) */
export const mirrorM = (m) => m.map((v, i) => ((i % 4 === 0) !== (i < 4) ? -v : v));

/** Spiegelbild eines Knochens. Die rechte Seite wird gespiegelt gerechnet, als waere sie links */
export const spiegel = (f) => { const s = (v) => [-v[0], v[1], v[2]]; return frame(mul(s(f.X), -1), s(f.Y), s(f.Z), s(f.j), s(f.o)); };
/** Vektor v um die Achse a drehen (Grad) */
export const drehV = (v, a, g) => { const w = g * Math.PI / 180, c = Math.cos(w), s = Math.sin(w); return add(add(mul(v, c), mul(cross(a, v), s)), mul(a, dot(a, v) * (1 - c))); };

/** Zwei-Knochen-Kette: Gelenk in der Mitte zwischen a und c, ausgebeult Richtung pole */
export function ik(a, c, l1, l2, pole) {
  const ac = sub(c, a), d = Math.min(len(ac), (l1 + l2) * 0.9995), dir = norm(ac);
  const x = (d * d + l1 * l1 - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = ortho(pole, dir);
  return { mid: add(a, add(mul(dir, x), mul(p, h))), bend: p, end: add(a, mul(dir, d)) };
}

export function matMul(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
export function lookAt(eye, at, up = [0, 1, 0]) {
  const z = norm(sub(eye, at)), x = norm(cross(up, z)), y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
}
export const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
export const orthoM = (w, h, n, f) => [1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];
export const project = (m, p) => { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [0, 1].map((i) => (m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]) / w); };
