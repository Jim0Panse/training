// Leiste „Rückgängig“: erscheint nach jedem Loeschen fuer einige Sekunden unten auf dem Bildschirm.
// Sie gehoert zu keiner Ansicht und bleibt darum ueber Seitenwechsel und Sheets hinweg stehen.
// Das naechste Loeschen ersetzt sie: Zurueckholen laesst sich immer nur das letzte.

import { el, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const SHOW_MS = 7000;
let current = null;

/**
 * undoBar(text, undo) -> { close() }
 * text: was geloescht wurde („Satz 2 gelöscht“).
 * undo: stellt es wieder her (darf async sein); false = ging nicht mehr, hat sich selbst gemeldet.
 * Gilt das Zurueckholen nur in einer Ansicht (Entwurf, laufendes Workout), ruft sie beim Verlassen close().
 */
export function undoBar(text, undo, { ms = SHOW_MS } = {}) {
  if (current) current.close();
  const bar = el(`<div class="undo-bar" role="status">
    <span class="undo-text">${esc(text)}</span>
    <button class="undo-btn" type="button">${icon('undo')}Rückgängig</button>
  </div>`);
  document.body.append(bar);
  void bar.offsetWidth; // Ausgangslage festhalten, damit sie hereingleitet
  bar.classList.add('show');

  let timer = null, closed = false;
  const api = {
    close() {
      if (closed) return;
      closed = true;
      clearTimeout(timer);
      if (current === api) current = null;
      bar.classList.remove('show');
      setTimeout(() => bar.remove(), 300);
    },
  };
  timer = setTimeout(api.close, ms);
  bar.querySelector('.undo-btn').addEventListener('click', async () => {
    if (closed) return;
    api.close();
    const a = document.activeElement; // offene Eingabe erst abschliessen, die Ansicht zeichnet gleich neu
    if (a && a.matches && a.matches('input, textarea')) a.blur();
    try {
      if (await undo() !== false) toast('Wiederhergestellt');
    } catch (err) {
      console.error(err);
      toast('Wiederherstellen hat nicht geklappt');
    }
  });
  current = api;
  return api;
}
