// Haare aus vielen einzelnen Straehnen. Wird in anatomie.js in das Koerpernetz eingebaut, Entwuerfe stehen in js/dev/frisuren.js.
// Ein Schnitt besteht aus einer duennen Haube mit Haaransatz (bleibt auch unter dem Helm) und Straehnen darueber. Alles ist fest
// gewuerfelt, also bei jedem Aufbau gleich, und gespiegelt wie der ganze Koerper.

const C = [0, 1.7365, -0.0125], R = [0.0808, 0.0865, 0.1025], rad = Math.PI / 180;
const haube = (linie, r = R, c = C) => ({ t: 'e', b: 'kopf', c, r, k: 0.004, nur: 'm', haar: true, linie });
const str = (pts, k = 0.008, o = {}) => ({ t: 's', b: 'kopf', m: null, pts, k, nur: 'm', haar: true, helm: false, fein: true, ...o });
const zufall = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const mix = (a, b, t) => a + (b - a) * t;
const norm = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], plus = (a, b, s = 1) => a.map((q, i) => q + b[i] * s);
export const weich = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const NATUR = [[0, 1.776], [16, 1.777], [30, 1.776], [42, 1.764], [52, 1.745], [62, 1.72], [72, 1.694], [82, 1.69], [91, 1.712], [104, 1.714], [118, 1.69], [135, 1.664], [158, 1.644], [180, 1.636]];
const linieBei = (l, g) => { let i = 0; while (i < l.length - 2 && g > l[i + 1][0]) i++; return mix(l[i][1], l[i + 1][1], (g - l[i][0]) / (l[i + 1][0] - l[i][0])); };
/**
 * Straehnen ueber den ganzen Kopf. fluss(n, v) -> Richtung, in die das Haar faellt (n: Richtung vom Kopf weg, v: 0 hinten bis 1 vorn),
 * oben, seite: Laenge in Metern auf dem Kopf und an den Seiten, heben: so stark stellt sich das Haar auf, wirr: zufaellig verdreht (Grad), welle: seitlicher Schwung
 */
export function schnitt({ fluss, oben = 0.04, seite = 0.016, heben = () => 0.3, wirr = 18, welle = 0, dick = 0.0074, dicht = 0.0195, fuelle = 0.006, linie = NATUR, same = 0, k = 0.0065 }) {
  const l = [haube(linie, [0.0803, 0.086, 0.102]), haube(linie, [0.0745, 0.086 + fuelle * 0.6, 0.0965], [0, C[1] + fuelle * 0.55, C[2] + 0.002])], n = Math.round(4 * Math.PI * 0.0081 / (dicht * dicht));
  l[1].k = 0.02; l[1].helm = false;
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + 0.5) / n, w = i * 2.399963 + same, q = Math.sqrt(1 - y * y), d = [q * Math.sin(w), y, q * Math.cos(w)];
    if (d[0] < -0.03 || y < 0.2) continue;
    d[0] = Math.abs(d[0]); const g = Math.atan2(d[0] * R[0], d[2] * R[2]) / rad, root = C.map((c, j) => c + d[j] * R[j]);
    if (root[1] < linieBei(linie, g) + 0.004) continue;
    const a = zufall(i + same * 31), b = zufall(i * 1.7 + 5 + same), o = weich(0.2, 0.66, y), v = (d[2] + 1) / 2, hinten = mix(0.55, 1, weich(-0.85, -0.1, d[2])), L = mix(seite, oben, o) * (0.78 + 0.44 * a) * hinten, N = norm([d[0] / R[0], d[1] / R[1], d[2] / R[2]]);
    let f = fluss(d, v), t = norm(plus(f, N, -dot(f, N))); const s = norm([N[1] * t[2] - N[2] * t[1], N[2] * t[0] - N[0] * t[2], N[0] * t[1] - N[1] * t[0]]), dreh = (b - 0.5) * 2 * wirr * rad;
    t = norm(plus(t.map((e) => e * Math.cos(dreh)), s, Math.sin(dreh))); const hoch = hinten ** 2 * heben(d, v) * (0.75 + 0.5 * zufall(i + 77)) * (0.35 + 0.65 * o), pts = [], M = 5, r0 = dick * mix(0.5, 1, o) * (0.85 + 0.3 * b);
    let p = plus(root, N, mix(-0.0045, -0.001, o));
    for (let j = 0; j <= M; j++) {
      const u = j / M, e = p.map((c, m) => (c - C[m]) / R[m]), rr = Math.hypot(...e), nn = norm(e.map((c, m) => c / R[m]));
      if (rr < 1 + mix(-0.03, 0.02, o) * (1 - u * 0.6)) p = C.map((c, m) => c + e[m] / rr * R[m] * (1 + mix(-0.03, 0.02, o) * (1 - u * 0.6))); // nicht in den Kopf hinein
      if (p[0] < 0) p[0] = 0;
      pts.push([...p, r0 * (1 - 0.68 * u ** 1.4)]);
      const tt = norm(plus(t, nn, -dot(t, nn))), q2 = norm(plus(plus(tt, nn, hoch * (1 - 1.75 * u)), s, welle * Math.sin(u * 7 + a * 6.28))); p = plus(p, q2, L / M);
    }
    l.push(str(pts, k));
  }
  return l;
}
const seitlich = (d) => 0.85 * (1 - weich(0.2, 0.62, d[1]));
/** An den Seiten und hinten faellt das Haar nach unten, oben in die Richtung, die der Schnitt vorgibt */
export const fall = (obenhin) => (d, v) => { const s = seitlich(d), o = obenhin(d, v), u = d[2] > 0.2 ? [0, -1, -0.25] : d[2] < -0.5 ? [0, -1, 0.05] : [0, -1, -0.45]; return [0, 1, 2].map((i) => mix(o[i], u[i], s)); };
/** Die Frisur des Mannes: kurz, oben mit Struktur nach vorn. STRAEHNEN: so zeichnet render.js sie, k = Staerke, a = Richtung am Kopf */
export const STRAEHNEN = { k: 0.5, a: [0, 0.5, -0.86] };
export const haareMann = () => schnitt({ oben: 0.036, seite: 0.022, fuelle: 0.007, wirr: 30, same: 2, heben: () => 0.5, fluss: fall((d) => [0.35 * d[0] + 0.1, 0, 1]) });
