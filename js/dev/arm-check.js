// Behaelt der Oberarm in jeder Haltung seine Dicke? Nur fuer die Entwicklung (auf einer leeren Seite wie /js/version.js):
//   await (await import('/js/dev/arm-check.js')).dicke(['uebungen/push-press-lh'], { art: 'm' })
// Schneidet den bewegten Arm quer zum Knochen in Scheiben und misst je Scheibe den Umfang (cm). SCHNITT: Abstand zur Schulter (m)
import { ecken, frei } from './contact-check.js';
import { J } from '../figure/koerper.js';
import { toBone } from '../figure/mathe.js';

export const SCHNITT = [0.05, 0.08, 0.11, 0.14, 0.17, 0.2, 0.23, 0.26];
/** Umfang der konvexen Huelle, damit Falten nicht zaehlen */
export function huelle(p) {
  if (p.length < 6) return 0;
  p.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const halb = (l) => { const h = []; for (const q of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
  const h = [...halb(p), ...halb(p.slice().reverse())];
  return h.reduce((s, q, i) => s + Math.hypot(q[0] - h[(i + 1) % h.length][0], q[1] - h[(i + 1) % h.length][1]), 0) * 100;
}
/** Ist der Arm im Netz mit Bein, Rumpf oder Kopf verwachsen? Zahl solcher Kanten; mehr als 0 reisst in der Bewegung auf */
export function verwachsen(netz) {
  const S = netz.stride, V = netz.V, I = netz.I; let n = 0;
  const teil = (i) => { const o = i * S, bein = V[o + 6] + V[o + 7] + V[o + 8]; return V[o + 17] > 0.8 ? 1 : bein > 0.5 ? 2 : V[o + 16] < 0.2 ? 3 : 0; };
  for (let t = 0; t < I.length; t += 3) for (let q = 0; q < 3; q++) { const a = teil(I[t + q]), b = teil(I[t + (q + 1) % 3]); if ((a === 1 && b > 1) || (b === 1 && a > 1)) n++; }
  return n;
}
/** Je Uebung und Augenblick: { t, hoch (Oberarm gegen den Rumpf, 1 = ueber Kopf), beuge (Ellbogen in Grad), u: Umfang je Scheibe } */
export async function dicke(dateien, { art = 'm', n = 5, zeiten, kerne = 4, fertig = {}, behalten = false } = {}) {
  const l = [...dateien];
  await Promise.all(Array.from({ length: kerne }, async () => {
    for (let d; (d = l.shift());) try {
      const M = await import(`../figure/${d}.js`), U = M.default || M, q = await ecken(d, art, zeiten || Array.from({ length: n }, (_, i) => U.DAUER * i / n), true), S = q.netz.stride, V = q.netz.V;
      fertig[d] = q.aus.map((e) => {
        const P = U.pose(U.ablauf(e.t).k), scheiben = SCHNITT.map(() => []);
        for (let i = 0; i < q.n; i++) {
          if (V[i * S + 9] < 0 || V[i * S + 16] < 0.3) continue;
          const b = toBone(P.arm, [e.V[i * 6], e.V[i * 6 + 1], e.V[i * 6 + 2]]), s = J.schulter[1] - b[1];
          for (let j = 0; j < SCHNITT.length; j++) if (Math.abs(s - SCHNITT[j]) < 0.007 && Math.hypot(b[0] - J.schulter[0], b[2] - J.schulter[2]) < 0.12) scheiben[j].push([b[0], b[2]]);
        }
        const c = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
        return { t: +e.t.toFixed(2), hoch: +(-c(P.arm.Y, P.rumpf.Y)).toFixed(2), beuge: Math.round(Math.acos(Math.min(1, c(P.arm.Y, P.hand.Y))) * 57.3), u: scheiben.map((p) => +huelle(p).toFixed(1)) };
      });
      if (!behalten) await frei(d, art);
    } catch (e) { fertig[d] = e.message; }
  }));
  return fertig;
}
