// Holt das Netz der Figur im Hintergrund, damit die Seite dabei nicht haengt: gespeichert (speicher.js) oder neu gerechnet
// (rund eine Sekunde, auf langsamen Geraeten mehr). merken: gespeicherte benutzen und neue ablegen. Mit mehr: true folgt nach dem
// Ablegen noch { fertig }, so lange darf der Worker nicht beendet werden.

self.onmessage = async ({ data: { datei, art, merken } }) => {
  const key = `${datei} ${art}`, senden = (koerper, mehr = false) => self.postMessage({ koerper, mehr }, [koerper.V.buffer, koerper.I.buffer]);
  try {
    const S = merken && await import('./speicher.js'), geht = S && S.kann();
    const alt = geht && await S.hole(key).catch(() => null);
    if (alt) { senden(alt); return; }
    const [M, { buildBody, waehle }, { ruheVon }] = await Promise.all([import(`./${datei}.js`), import('./koerper.js'), import('./haltung.js')]);
    const U = M.default || M;
    waehle(art);
    const koerper = buildBody(ruheVon(U), U.ZIELE), rund = geht && S.runde(koerper);
    senden(koerper, !!rund);
    if (rund) { await S.merke(key, rund).catch(() => {}); self.postMessage({ fertig: true }); } // kein Platz: dann eben nicht
  } catch (e) { self.postMessage({ fehler: String((e && e.message) || e) }); }
};
