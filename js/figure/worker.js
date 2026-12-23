// Rechnet das Netz der Figur im Hintergrund (rund eine Sekunde), damit die Seite dabei nicht haengt.
import { buildBody, waehle } from './koerper.js';

self.onmessage = async ({ data }) => {
  try {
    const U = await import(`./${data.id}.js`);
    waehle(data.art);
    const koerper = buildBody(U.pose(U.REST), U.ZIELE);
    self.postMessage({ koerper }, [koerper.V.buffer, koerper.I.buffer]);
  } catch (e) { self.postMessage({ fehler: String((e && e.message) || e) }); }
};
