// Bilderreihe einer Bewegung zum Pruefen, nur fuer die Entwicklung (auf einer leeren Seite wie /js/version.js):
//   await (await import('/js/dev/figure-sheet.js')).sheet('sport/badminton-smash', { zeiten: [0, 0.5, 1], az: 90 })
// Nahaufnahme, die mitgeht: { folgt: 'kopf', zoom: 5 }, ebenso 'griff' und 'griffRe' fuer die Haende.
// Zeichnet die Augenblicke nebeneinander und liefert Masse, die im Bild leicht untergehen.
import { waehle } from '../figure/koerper.js';
import { Buehne, ruheVon } from '../figure/render.js';
import { toWorld } from '../figure/mathe.js';

const PAL = { haut: '#CFC3B6', haar: '#8B7A6B', haupt: '#FF5F0F', ruhe: '#F0A67B', neben: '#FF9E57', stufen: ['#EFC4A2', '#FFA25E', '#FF6212', '#D92B00'], spur: '#FF8A3D', boden: '#4A2A14', bodenKraft: 0.42, wasser: '#7DB0BF', sonne: [0.62, 1, 0.22], geraet: ['#4B4642', '#C9C5C0', '#2B2623', '#6A645E', '#36312E', '#1C1917', '#B9B4AE'] };
const netz = {};
/** Netz einer Uebung, je Koerper einmal gerechnet. Mehrere zugleich rufen spart Zeit */
export async function netzFuer(datei, art) { const key = `${datei} ${art}`; netz[key] = await (netz[key] ||= new Promise((ok, fail) => { const k = new Worker(new URL('../figure/worker.js', import.meta.url), { type: 'module' }); k.onmessage = ({ data }) => { k.terminate(); if (data.fehler) fail(new Error(data.fehler)); else ok(data.koerper); }; k.postMessage({ datei, art }); })); }
export async function sheet(datei, { zeiten, n = 8, von = 0, bis, az, el, art = 'm', w = 220, h = 280, spalten = 6, neu = true, zoom = 1, hoch = 1.27, folgt } = {}) {
  waehle(art);
  const M = await import(`../figure/${datei}.js`), U = M.default || M, key = `${datei} ${art}`;
  await netzFuer(datei, art);
  const T = U.DAUER, l = zeiten || Array.from({ length: n }, (_, i) => von + ((bis ?? T) - von) * i / (n - (bis ? 1 : 0)));
  w = Math.floor(innerWidth / spalten); h = Math.round(w * hoch);
  const c = document.createElement('canvas'); c.style.cssText = `width:${w}px;height:${h}px;position:fixed;left:-9999px`; document.body.append(c);
  const K = { ...U.KAMERA, breite: U.KAMERA.breite / zoom, hoehe: U.KAMERA.hoehe / zoom, ...(az === undefined ? {} : { az }), ...(el === undefined ? {} : { el }) };
  const B = new Buehne(c, { koerper: netz[key], geraet: U.geraet(), ruhe: ruheVon(U), pose: U.pose, bewegt: U.bewegt, kamera: K, wasser: U.WASSER, karte: U.ZIELE === 'karte', spur: U.SPUR });
  const z = Math.ceil(l.length / spalten), bild = document.createElement('canvas'), d = window.devicePixelRatio || 1; bild.width = w * spalten * d; bild.height = h * z * d; bild.style.cssText = `width:${w * spalten}px;display:block;background:#F4EFE9`;
  const x = bild.getContext('2d');
  l.forEach((t, i) => { if (folgt) { const p = U.pose(U.ablauf(t).k), re = folgt.endsWith('Re'), f = (re ? p.re : p)[folgt.replace('Re', '')], o = toWorld(f, folgt === 'kopf' ? [0, 1.62, 0] : f.j); K.ziel = re ? [-o[0], o[1], o[2]] : o; } B.zeichne(U.ablauf(t), PAL); const q = [(i % spalten) * w * d, Math.floor(i / spalten) * h * d]; x.drawImage(c, ...q, w * d, h * d); x.font = `${12 * d}px sans-serif`; x.fillStyle = '#333'; x.fillText(t.toFixed(2), q[0] + 6 * d, q[1] + 16 * d); });
  B.gl.getExtension('WEBGL_lose_context').loseContext(); c.remove();
  if (neu) document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#fff'; document.body.append(bild);
  // Haende, die ihr Ziel nicht erreichen: groesster Abstand in cm mit Zeitpunkt
  let weit = [0, 0]; if (U.pruefe) for (let i = 0; i < 80; i++) { const d = U.pruefe(T * i / 80); if (d > weit[0]) weit = [d, T * i / 80]; }
  return { T, bilder: l.length, weit: [Math.round(weit[0] * 100), +weit[1].toFixed(2)] };
}
