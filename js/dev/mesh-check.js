// Sind im Netz Koerperteile verwachsen, die sich spaeter trennen? Nur fuer die Entwicklung (auf einer leeren Seite wie /js/version.js):
//   await (await import('/js/dev/mesh-check.js')).netze(['uebungen/hampelmann'], { art: 'm' })
// Rechnet das Netz jeder Uebung (rund eine Sekunde je Stueck) und nennt nur Auffaelliges. beine: Ecken in der Koerpermitte unterhalb des Schritts,
// dort haengen beide Beine zusammen und reissen beim Oeffnen auf. arm: siehe verwachsen() in arm-check.js. wade: Unterschenkel oder Fuss klebt am Oberschenkel oder Rumpf
import { waehle } from '../figure/koerper.js';
import { toBone } from '../figure/mathe.js';
import { netzhaltung, ruheVon } from '../figure/haltung.js';
import { verwachsen } from './arm-check.js';

export async function netze(dateien, { art = 'm', kerne = 6, fertig = {} } = {}) {
  const l = [...dateien]; waehle(art);
  await Promise.all(Array.from({ length: kerne }, async () => {
    for (let d; (d = l.shift());) try {
      const M = await import(`../figure/${d}.js`), U = M.default || M; waehle(art);
      const ruhe = netzhaltung(ruheVon(U)), netz = await new Promise((ok, fail) => { const k = new Worker(new URL('../figure/worker.js', import.meta.url), { type: 'module' }); k.onmessage = ({ data }) => { k.terminate(); if (data.fehler) fail(new Error(data.fehler)); else ok(data.koerper); }; k.postMessage({ datei: d, art }); });
      const { V, I, stride: S } = netz; let beine = 0, wade = 0;
      for (let i = 0; i < V.length; i += S) if (V[i] === 0 && (V[i + 7] + V[i + 8] > 0.3 || (V[i + 6] > 0.6 && toBone(ruhe.ober, [0, V[i + 1], V[i + 2]])[1] < 0.72))) beine++;
      const teil = (i) => { const o = i * S; return V[o + 9] < 0 ? 0 : V[o + 7] + V[o + 8] > 0.9 ? 1 : V[o + 6] < 0.05 && V[o + 7] + V[o + 8] < 0.05 && V[o + 16] < 0.2 ? 3 : 0; };
      for (let t = 0; t < I.length; t += 3) for (let q = 0; q < 3; q++) { const a = teil(I[t + q]), b = teil(I[t + (q + 1) % 3]); if (a && b && a !== b) wade++; }
      const e = { beine, arm: verwachsen(netz), wade }; if (beine || e.arm || wade) fertig[d.replace('uebungen/', '')] = Object.entries(e).filter((x) => x[1]).map((x) => x.join(' ')).join(', ');
    } catch (e) { fertig[d] = e.message; }
  }));
  return fertig;
}
