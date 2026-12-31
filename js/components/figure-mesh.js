// Netze der 3D-Figur: holt sie aus dem Worker und haelt nur wenige im Arbeitsspeicher; die letzten 15 liegen gepackt auf dem
// Geraet (figure/speicher.js). Ein Netz ist rund 8 MB gross, dazu kommt je Buehne der Grafikspeicher. Frueher blieb beides nach dem Verlassen liegen, und iOS beendete die App nach etwa zehn Uebungen.
//
// Darum gilt fuer jede Buehne (exercise-figure.js, sport-move.js): beim Abbau netz.lassen(), Buehne.frei() und die
// Funktion aus imBild() aufrufen.

const HALTEN = 3; // so viele fertige Netze bleiben, zum schnellen Zurueckblaettern
const netze = new Map(); // `${datei} ${art}` -> { koerper: Promise, fertig, nutzer, ende() }; zuletzt benutzte hinten

/**
 * Netz zu einer Datei in js/figure/ -> { koerper: Promise, lassen() }. Wer es nicht mehr braucht, ruft lassen() auf: Wird es
 * gerade noch gerechnet und wartet sonst niemand, hoert der Worker auf. koerper bleibt dann offen, darum danach nichts mehr tun
 */
export function mesh(datei, art) {
  const key = `${datei} ${art}`, n = netze.get(key) || rechne(key, datei, art);
  netze.delete(key); netze.set(key, n);
  n.nutzer++;
  let weg = false;
  return {
    koerper: n.koerper,
    lassen() {
      if (weg) return;
      weg = true;
      n.nutzer--;
      if (!n.fertig && !n.nutzer) { n.ende(); netze.delete(key); }
    },
  };
}

// Beim Entwickeln immer neu rechnen, sonst zeigte die Buehne nach einer Aenderung an der Figur noch die alte (wie beim Service Worker)
const LOCAL = ['localhost', '127.0.0.1', '[::1]'];
function merken() {
  try { return !LOCAL.includes(location.hostname) || localStorage.getItem('training-sw') === '1'; } catch (e) { return false; }
}
/** Alle gespeicherten Netze loeschen, mit „Alle Daten löschen“ */
export function forgetFigures() { try { indexedDB.deleteDatabase('training-figures'); } catch (e) { /* nichts da */ } }

function rechne(key, datei, art) {
  const n = { fertig: false, nutzer: 0 };
  n.koerper = new Promise((ok, fail) => {
    const w = new Worker(new URL('../figure/worker.js', import.meta.url), { type: 'module' });
    n.ende = () => w.terminate();
    const schief = (text) => { w.terminate(); netze.delete(key); fail(new Error(text)); };
    w.onmessage = ({ data }) => {
      if (data.fehler) { schief(data.fehler); return; }
      if (data.fertig) { w.terminate(); return; } // erst jetzt ist es auch gespeichert
      if (!data.mehr) w.terminate();
      n.fertig = true;
      ok(data.koerper);
      const alte = [...netze].filter(([, x]) => x.fertig).slice(0, -HALTEN);
      for (const [k] of alte) netze.delete(k);
    };
    w.onerror = (e) => schief(e.message || 'Worker');
    w.postMessage({ datei, art, merken: merken() });
  });
  return n;
}

/**
 * Meldet, ob ziel gerade im Bild ist -> Funktion zum Beenden. Der Browser haelt den Rueckruf auch nach disconnect() fest und
 * mit ihm alles, was darin vorkommt. Darum wird er am Ende abgehaengt.
 */
export function imBild(ziel, melde) {
  const h = { melde }, o = new IntersectionObserver((l) => { if (h.melde) h.melde(l[l.length - 1].isIntersecting); });
  o.observe(ziel);
  return () => { h.melde = null; o.disconnect(); };
}
