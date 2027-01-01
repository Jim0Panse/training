// Entwuerfe fuer die Haare des Mannes, nur fuer die Entwicklung (auf einer leeren Seite wie /js/version.js):
//   await (await import('/js/dev/frisuren.js')).bogen()                alle nebeneinander
//   await (await import('/js/dev/frisuren.js')).bogen(['klassisch'])
// Jede Frisur ersetzt die Haarteile in BAU. Das Netz entsteht hier statt im Worker, weil der die Entwuerfe nicht kennt.
import { BAU, waehle } from '../figure/anatomie.js';
import { buildBody } from '../figure/koerper.js';
import { Buehne, ruheVon } from '../figure/render.js';
import { schnitt, fall, weich } from '../figure/haare.js';


const norm = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
export const FRISUREN = {
  jetzt: { name: 'Kurz mit Struktur (eingebaut)' },
  klassisch: { name: 'Klassisch kurz', k: 0.6, teile: () => schnitt({ oben: 0.042, seite: 0.026, fuelle: 0.005, wirr: 9, dicht: 0.0185, heben: (d) => 0.2 + 0.5 * weich(0.45, 0.8, d[2]), fluss: fall((d) => [0.5 * d[0], 0, -1]) }) },
  hoch: { name: 'Vorn leicht hochgestylt', k: 0.55, teile: () => schnitt({ oben: 0.036, seite: 0.024, fuelle: 0.008, wirr: 20, same: 11, heben: (d) => 0.3 + 0.95 * weich(0.3, 0.75, d[2]), fluss: fall((d) => [0.3 * d[0], 0.2, d[2] > 0.55 ? -0.25 : -1]) }) },
  locker: { name: 'Locker nach hinten', k: 0.65, teile: () => schnitt({ oben: 0.058, seite: 0.032, fuelle: 0.01, wirr: 13, welle: 0.18, same: 14, dick: 0.0082, dicht: 0.021, heben: (d) => 0.25 + 0.75 * weich(0.35, 0.8, d[2]), fluss: fall((d) => [0.55 * d[0], 0, -1]) }) },
  wellig: { name: 'Etwas länger, leicht wellig', k: 0.45, a: [0, 0.6, -0.8], teile: () => schnitt({ oben: 0.05, seite: 0.032, fuelle: 0.01, wirr: 26, welle: 0.4, same: 21, dick: 0.0084, dicht: 0.021, heben: () => 0.45, fluss: fall((d) => [0.8 * d[0] + 0.2, 0, d[2] > 0.1 ? 0.8 : 0.1]) }) },
};

const PAL = { haut: '#CFC3B6', haar: '#8B7A6B', haupt: '#FF5F0F', ruhe: '#F0A67B', neben: '#FF9E57', stufen: ['#EFC4A2', '#FFA25E', '#FF6212', '#D92B00'], spur: '#FF8A3D', boden: '#4A2A14', bodenKraft: 0.42, wasser: '#7DB0BF', sonne: [0.62, 1, 0.22], geraet: ['#4B4642', '#C9C5C0', '#2B2623', '#6A645E', '#36312E', '#1C1917', '#B9B4AE'] };
let alt = null;
/** Zeichnet die Frisuren als Zeilen oder in Spalten: je Frisur ein Kasten mit einem grossen Bild und kleinen von der Seite und hinten */
export async function bogen(welche = Object.keys(FRISUREN), { spalten = 4, w = Math.floor(innerWidth / spalten), datei = 'uebungen/bizepscurls', namen = true } = {}) {
  const d = window.devicePixelRatio || 1, H = Math.round(w * 1.42), g = Math.round(w * 0.86), kl = Math.floor(w / 4), kh = H - g - 34, zeilen = Math.ceil(welche.length / spalten), bild = document.createElement('canvas');
  bild.width = w * spalten * d; bild.height = H * zeilen * d; bild.style.cssText = `width:${w * spalten}px;display:block;background:#F4EFE9`; bild.id = 'bogen';
  const x = bild.getContext('2d'); x.fillStyle = '#F4EFE9'; x.fillRect(0, 0, bild.width, bild.height); waehle('m'); alt ||= BAU.filter((b) => b.haar);
  const M = await import(`../figure/${datei}.js`), U = M.default || M, ms = [];
  for (const [n, id] of welche.entries()) {
    const F = FRISUREN[id], t0 = performance.now(); for (let i = BAU.length; i--;) if (BAU[i].haar) BAU.splice(i, 1);
    BAU.push(...(F.teile ? F.teile() : alt));
    const netz = buildBody(ruheVon(U), U.ZIELE); ms.push(Math.round(performance.now() - t0)); await new Promise((ok) => setTimeout(ok));
    const X0 = (n % spalten) * w, Y0 = Math.floor(n / spalten) * H;
    const male = (az, el, px, py, pw, ph, breite) => {
      const c = document.createElement('canvas'); document.body.append(c);
      c.style.cssText = `width:${pw}px;height:${ph}px;position:fixed;left:-9999px`;
      const B = new Buehne(c, { koerper: netz, geraet: { fest: { V: new Float32Array(21), I: new Uint32Array([0, 1, 2]), stride: 7 }, teile: [] }, ruhe: ruheVon(U), pose: U.pose, bewegt: () => [], kamera: { ...U.KAMERA, fov: 18, breite, hoehe: breite * ph / pw, ziel: [0, breite > 0.5 ? 1.45 : 1.7, 0], az, el } });
      if (F.a) { const a = norm(F.a), f = ruheVon(U).kopf, q = (v) => [0, 1, 2].map((i) => f.X[i] * v[0] + f.Y[i] * v[1] + f.Z[i] * v[2]); B.haar.a = q(a); B.haar.v = q(F.v || [0, a[2], -a[1]]); }
      if (F.k) B.haar.k = F.k; B.zeichne(U.ablauf(0), PAL); x.drawImage(c, (X0 + px) * d, (Y0 + py) * d, pw * d, ph * d); B.gl.getExtension('WEBGL_lose_context').loseContext(); c.remove();
    };
    for (const [az, el, ...r] of [[35, 8, 0, 34, w, g, 0.34], [90, 4, 0, 34 + g, kl, kh, 0.3], [0, 4, kl, 34 + g, kl, kh, 0.26], [155, 14, 2 * kl, 34 + g, kl, kh, 0.3], [30, 8, 3 * kl, 34 + g, kl, kh, 0.78]]) male(az, el, ...r);
    if (namen) { x.fillStyle = '#2B2623'; x.font = `600 ${18 * d}px system-ui`; x.fillText(`${F.nr ?? n}  ${F.name}`, (X0 + 14) * d, (Y0 + 25) * d); }
  }
  document.body.innerHTML = ''; document.body.style.cssText = 'margin:0;background:#fff'; document.body.append(bild);
  return ms;
}
