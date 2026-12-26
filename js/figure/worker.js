// Rechnet das Netz der Figur im Hintergrund (rund eine Sekunde), damit die Seite dabei nicht haengt.
import { buildBody, waehle } from './koerper.js';
import { ruheVon } from './haltung.js';

self.onmessage = async ({ data }) => {
  try {
    const M = await import(`./${data.datei}.js`), U = M.default || M;
    waehle(data.art);
    const koerper = buildBody(ruheVon(U), U.ZIELE);
    self.postMessage({ koerper }, [koerper.V.buffer, koerper.I.buffer]);
  } catch (e) { self.postMessage({ fehler: String((e && e.message) || e) }); }
};
