// Ist das Faultier auf jedem Geraet zu sehen? Nur fuer die Entwicklung (auf einer leeren Seite wie /js/version.js):
//   await (await import('/js/dev/sloth-check.js')).sichtbar()          alle Uebungen
//   await (await import('/js/dev/sloth-check.js')).sichtbar(['latzug'])
// Je Uebung: n = Faultiere am Geraet, px = groesste sichtbare Flaeche in einer Runde (Bildpunkte einer 375 breiten Buehne),
// geraet = gar kein Geraet, nur flach (Matte, Linien, Wand) oder echt. fehlt: Geraet da, aber kein Faultier zu sehen.
import { waehle } from '../figure/koerper.js';
import { Buehne, ruheVon } from '../figure/render.js';

const PAL = { haut: '#CFC3B6', haar: '#8B7A6B', haupt: '#FF5F0F', ruhe: '#F0A67B', neben: '#FF9E57', stufen: ['#EFC4A2', '#FFA25E', '#FF6212', '#D92B00'], spur: '#FF8A3D', boden: '#4A2A14', bodenKraft: 0.42, wasser: '#7DB0BF', sonne: [0.62, 1, 0.22], geraet: ['#4B4642', '#C9C5C0', '#2B2623', '#6A645E', '#36312E', '#1C1917', '#B9B4AE'] };
export async function liste() {
  const t = await (await fetch('/js/components/exercise-figure.js')).text(), teil = t.slice(t.indexOf('const MODULES'), t.indexOf('const laden'));
  const [a, b] = teil.split(/for \(const id of \[/).slice(1).map((q) => [...q.slice(0, q.indexOf('])')).matchAll(/'([^']+)'/g)].map((m) => m[1]));
  return [...a, ...b.map((id) => `uebungen/${id}`)];
}
export async function sichtbar(welche, { art = 'm', breite = 375, hoehe = 400, n = 8, w = 6 } = {}) {
  const alle = (await liste()).filter((d) => !welche || welche.includes(d.replace('uebungen/', ''))), offen = [...alle], erg = {}, fehler = {};
  waehle(art);
  await Promise.all(Array.from({ length: Math.min(w, navigator.hardwareConcurrency || 4) }, async () => {
    const k = new Worker(new URL('../figure/worker.js', import.meta.url), { type: 'module' });
    for (let d; (d = offen.shift());) {
      const name = d.replace('uebungen/', '');
      try {
        const M = await import(`../figure/${d}.js`), U = M.default || M, G = U.geraet(), netze = [G.fest, ...G.teile];
        let z = 0; for (const m of netze) for (let i = 6; i < m.V.length; i += 7) if (m.V[i] >= 65536 && m.V[i] % 65536 === 0) z++; // obere linke Ecke jedes Bildes
        if (!netze.some((m) => m.V.length)) { erg[name] = { n: 0, px: 0, leer: true }; continue; }
        if (!z) { erg[name] = { n: 0, px: 0 }; continue; }
        const netz = await new Promise((ok, fail) => { k.onmessage = ({ data }) => (data.fehler ? fail(new Error(data.fehler)) : ok(data.koerper)); k.postMessage({ datei: d, art }); });
        const c = document.createElement('canvas'); c.style.cssText = `width:${breite}px;height:${hoehe}px;position:fixed;left:-9999px`; document.body.append(c);
        const B = new Buehne(c, { koerper: netz, geraet: G, ruhe: ruheVon(U), pose: U.pose, bewegt: U.bewegt, kamera: U.KAMERA, wasser: U.WASSER }), gl = B.gl;
        const bild = (weiss) => { // Bild des Faultiers durch eine volle oder leere Flaeche ersetzen
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.logo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(weiss ? [255, 255, 255, 255] : 4));
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.activeTexture(gl.TEXTURE0);
        };
        const lese = (t, ja) => { bild(ja); B.zeichne(U.ablauf(t), PAL); const q = new Uint8Array(c.width * c.height * 4); gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, q); return q; };
        let px = 0; const mass = (window.devicePixelRatio || 1) ** 2;
        for (let i = 0; i < n; i++) { const t = U.DAUER * i / n, a = lese(t, true), b = lese(t, false); let s = 0; for (let j = 0; j < a.length; j += 4) if (Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) > 6) s++; px = Math.max(px, Math.round(s / mass)); }
        erg[name] = { n: z, px }; B.frei(); c.remove();
      } catch (e) { fehler[name] = e.message; }
    }
    k.terminate();
  }));
  const namen = Object.keys(erg);
  return { geprueft: namen.length, ohneGeraet: namen.filter((x) => erg[x].leer), ohneFaultier: namen.filter((x) => !erg[x].leer && !erg[x].n), verdeckt: namen.filter((x) => erg[x].n && erg[x].px < 60).map((x) => `${x} ${erg[x].px}`), klein: namen.filter((x) => erg[x].px >= 60 && erg[x].px < 200).map((x) => `${x} ${erg[x].px}`), gut: namen.filter((x) => erg[x].px >= 200).length, fehler };
}
