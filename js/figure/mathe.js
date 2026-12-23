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
/** Spiegelt eine Matrix an der Koerpermitte (x = 0) */
export const mirrorM = (m) => m.map((v, i) => ((i % 4 === 0) !== (i < 4) ? -v : v));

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
