// Koepfe und Koerper beider Figuren aus mehreren Richtungen, nur fuer die Entwicklung (auf einer leeren Seite wie /js/version.js):
//   await (await import('/js/dev/figure-body.js')).body({ kopf: true })      Nahaufnahme der Koepfe
//   await (await import('/js/dev/figure-body.js')).body({ art: 'w', hell: false })
import { waehle } from '../figure/koerper.js';
import { Buehne, ruheVon } from '../figure/render.js';

const PAL = { haut: '#CFC3B6', haar: '#8B7A6B', haupt: '#FF5F0F', ruhe: '#F0A67B', neben: '#FF9E57', stufen: ['#EFC4A2', '#FFA25E', '#FF6212', '#D92B00'], spur: '#FF8A3D', boden: '#4A2A14', bodenKraft: 0.42, wasser: '#7DB0BF', sonne: [0.62, 1, 0.22], geraet: ['#4B4642', '#C9C5C0', '#2B2623', '#6A645E', '#36312E', '#1C1917', '#B9B4AE'] };
const DUNKEL = { ...PAL, haut: '#8D8177', haar: '#54473C', bodenKraft: 0.3 };
export async function body({ datei = 'uebungen/bizepscurls', art = 'mw', kopf = false, zeit = 0, az = [90, 50, 0, -50, -90], el = kopf ? 2 : 4, hell = true, hoch = kopf ? 1.15 : 2.1, ziel, breite = kopf ? 0.36 : 0.95, w = Math.floor(innerWidth / az.length), v = Date.now() } = {}) {
  const d = window.devicePixelRatio || 1, h = Math.round(w * hoch), bild = document.createElement('canvas');
  bild.width = w * az.length * d; bild.height = h * art.length * d; bild.style.cssText = `width:${w * az.length}px;display:block;background:${hell ? '#F4EFE9' : '#1C1714'}`;
  const x = bild.getContext('2d'), t0 = performance.now(), dauer = [];
  const M = await import(`../figure/${datei}.js`), U = M.default || M;
  for (const [z, a] of [...art].entries()) {
    waehle(a);
    const netz = await new Promise((ok, fail) => { const k = new Worker(new URL('../figure/worker.js', import.meta.url), { type: 'module' }); k.onmessage = ({ data }) => { k.terminate(); if (data.fehler) fail(new Error(data.fehler)); else ok(data.koerper); }; k.postMessage({ datei, art: a }); });
    dauer.push(Math.round(performance.now() - t0));
    const c = document.createElement('canvas'); c.style.cssText = `width:${w}px;height:${h}px;position:fixed;left:-9999px`; document.body.append(c);
    const K = { ...U.KAMERA, fov: kopf ? 18 : 24, breite, hoehe: breite * hoch, ziel: ziel || (kopf ? [0, 1.67, 0.01] : [0, 0.93, 0.02]), el };
    const B = new Buehne(c, { koerper: netz, geraet: { fest: { V: new Float32Array(21), I: new Uint32Array([0, 1, 2]), stride: 7 }, teile: [] }, ruhe: ruheVon(U), pose: U.pose, bewegt: () => [], kamera: K, karte: U.ZIELE === 'karte' });
    for (const [i, g] of az.entries()) { B.az = g; B.el = el; B.zeichne(U.ablauf(zeit), hell ? PAL : DUNKEL); x.drawImage(c, i * w * d, z * h * d, w * d, h * d); }
    B.gl.getExtension('WEBGL_lose_context').loseContext(); c.remove();
  }
  document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#fff'; document.body.append(bild);
  return { ms: dauer };
}
/** Viele Uebungen auf einem Bogen, je zwei Augenblicke: await reihe(['bizepscurls', ...], { art: 'w' }). Ordner fuer den Sport: { ordner: 'sport' } */
export async function reihe(dateien, { art = 'm', ordner = 'uebungen', anteile = [0.02, 0.46], spalten = 6, hoch = 1.2, zoom = 1.1, az, v = 1 } = {}) {
  const d = window.devicePixelRatio || 1, n = anteile.length, w = Math.floor(innerWidth / (spalten * n)), h = Math.round(w * hoch * 1.25), z = Math.ceil(dateien.length / spalten), bild = document.createElement('canvas');
  bild.width = w * n * spalten * d; bild.height = h * z * d; bild.style.cssText = `width:${w * n * spalten}px;display:block;background:#F4EFE9`;
  const x = bild.getContext('2d'), offen = dateien.map((q, i) => [q, i]), fehler = [];
  waehle(art);
  await Promise.all([0, 1, 2, 3].map(async () => {
    const k = new Worker(new URL('../figure/worker.js', import.meta.url), { type: 'module' });
    for (let q; (q = offen.shift());) {
      const [name, i] = q;
      try {
        const datei = `${ordner}/${name}`, M = await import(`../figure/${datei}.js`), U = M.default || M;
        const netz = await new Promise((ok, fail) => { k.onmessage = ({ data }) => (data.fehler ? fail(new Error(data.fehler)) : ok(data.koerper)); k.postMessage({ datei, art }); });
        const c = document.createElement('canvas'); c.style.cssText = `width:${w}px;height:${h}px;position:fixed;left:-9999px`; document.body.append(c);
        const B = new Buehne(c, { koerper: netz, geraet: U.geraet(), ruhe: ruheVon(U), pose: U.pose, bewegt: U.bewegt, kamera: { ...U.KAMERA, breite: U.KAMERA.breite / zoom, hoehe: U.KAMERA.hoehe / zoom, ...(az === undefined ? {} : { az }) }, wasser: U.WASSER, karte: U.ZIELE === 'karte' });
        await B.bereit;
        anteile.forEach((a, j) => { B.zeichne(U.ablauf(a * U.DAUER), PAL); x.drawImage(c, ((i % spalten) * n + j) * w * d, Math.floor(i / spalten) * h * d, w * d, h * d); });
        B.gl.getExtension('WEBGL_lose_context').loseContext(); c.remove();
        x.font = `${11 * d}px sans-serif`; x.fillStyle = '#333'; x.fillText(name, ((i % spalten) * n * w + 4) * d, (Math.floor(i / spalten) * h + 12) * d);
      } catch (e) { fehler.push(`${name}: ${e.message}`); }
    }
    k.terminate();
  }));
  document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#fff'; document.body.append(bild);
  return { n: dateien.length, fehler };
}
