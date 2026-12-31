// Die zuletzt angesehenen Netze der 3D-Figur auf dem Geraet, damit sie beim naechsten Mal nicht neu gerechnet werden.
//
// Eigene kleine Datenbank, denn das sind keine Daten des Nutzers: Sie stehen in keinem Backup und lassen sich jederzeit neu
// rechnen. Gepackt braucht ein Netz rund 1,5 MB statt 8 (jede Spalte auf 16 Bit gerundet, das sind bei einer Laenge
// Hundertstelmillimeter, dann gzip). Ein Netz gilt nur fuer die Version der App, die es gerechnet hat; so wirkt jede Aenderung
// an Figur und Haltung sofort. Laeuft im Worker (worker.js). Geht etwas schief, wird einfach gerechnet.

import { APP_VERSION } from '../version.js';

const DB = 'training-figures', MAX = 15;

const warte = (r) => new Promise((ok, fail) => { r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); });
async function mit(modus, fn) {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('netz'); r.result.createObjectStore('info'); }; // info: { v, at }, damit das Alter ohne die Netze zu lesen ist
  const d = await warte(r);
  try {
    const tx = d.transaction(['netz', 'info'], modus);
    const ende = new Promise((ok, fail) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => fail(tx.error); });
    ende.catch(() => {}); // wird unten gemeldet, sobald fn durch ist
    const wert = await fn(tx.objectStore('netz'), tx.objectStore('info'));
    await ende;
    return wert;
  } finally { d.close(); }
}
const zip = (daten, art) => new Response(new Blob([daten]).stream().pipeThrough(art)).arrayBuffer();
export const kann = () => typeof indexedDB !== 'undefined' && typeof CompressionStream !== 'undefined';

/** Netz -> gerundete Fassung; muss fertig sein, bevor V und I an die Seite gehen */
export function runde({ V, I, stride: n }) {
  const zeilen = V.length / n, Q = new Uint16Array(V.length), von = new Float32Array(n), weite = new Float32Array(n);
  for (let s = 0; s < n; s++) {
    let a = Infinity, b = -Infinity;
    for (let i = s; i < V.length; i += n) { if (V[i] < a) a = V[i]; if (V[i] > b) b = V[i]; }
    von[s] = a; weite[s] = (b - a) / 65535;
    // Spalte fuer Spalte abgelegt, das packt besser
    if (weite[s]) for (let z = 0, o = s * zeilen; z < zeilen; z++) Q[o + z] = Math.round((V[z * n + s] - a) / weite[s]);
  }
  return { Q, I: I.slice(), von, weite };
}
export async function merke(key, { Q, I, von, weite }) {
  const satz = { von, weite, Q: await zip(Q, new CompressionStream('gzip')), I: await zip(I, new CompressionStream('gzip')) };
  await mit('readwrite', async (netz, info) => {
    netz.put(satz, key); info.put({ v: APP_VERSION, at: Date.now() }, key);
    const [keys, infos] = await Promise.all([warte(info.getAllKeys()), warte(info.getAll())]);
    const alle = keys.map((k, i) => ({ k, ...infos[i] })).sort((a, b) => b.at - a.at), gut = alle.filter((x) => x.v === APP_VERSION).slice(0, MAX);
    for (const x of alle) if (!gut.includes(x)) { netz.delete(x.k); info.delete(x.k); }
  });
}
/** -> Netz oder null */
export async function hole(key) {
  const satz = await mit('readwrite', async (netz, info) => {
    const i = await warte(info.get(key));
    if (!i || i.v !== APP_VERSION) return null;
    info.put({ ...i, at: Date.now() }, key);
    return warte(netz.get(key));
  });
  if (!satz) return null;
  const [q, i] = await Promise.all([zip(satz.Q, new DecompressionStream('gzip')), zip(satz.I, new DecompressionStream('gzip'))]);
  const { von, weite } = satz, n = von.length, Q = new Uint16Array(q), V = new Float32Array(Q.length), zeilen = Q.length / n;
  for (let s = 0; s < n; s++) for (let z = 0, o = s * zeilen; z < zeilen; z++) V[z * n + s] = von[s] + Q[o + z] * weite[s];
  return { V, I: new Uint32Array(i), stride: n };
}
