// Sicherheitskopie vor einem Import: der ganze Datenstand, wie ihn auch das Backup enthaelt, nur auf dem Geraet.
//
// Sie liegt in einer eigenen kleinen Datenbank, weil ein Import und „Alle Daten löschen“ die normale leeren.
// Es gibt immer nur eine. Nach KEEP Tagen verschwindet sie, ebenso beim Loeschen aller Daten.
// restoreCopy() tauscht: Der Stand von eben wird zur neuen Kopie, so laesst sich auch das Zurueckholen zuruecknehmen.

import * as db from '../db.js';
import { syncLook } from './look.js';

const DB = db.localKey('training-safety'), STORE = 'copy', KEEP = 30;

const open = () => new Promise((resolve, reject) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE);
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
async function run(mode, fn) {
  const d = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = d.transaction(STORE, mode), req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally { d.close(); }
}

const worth = (d) => d.sessions.length || d.bodyweight.length || d.capsules.length || (d.settings.sportLog || []).length || (d.settings.cycleLog || []).length;
const put = (data) => run('readwrite', (s) => s.put({ at: new Date().toISOString(), data }, 'last'));

/** Den jetzigen Stand sichern. -> false, wenn es noch nichts zu sichern gibt; wirft, wenn der Platz nicht reicht */
export async function saveCopy() {
  await db.flushAll();
  const data = db.exportData();
  if (!worth(data)) return false;
  await put(data);
  return true;
}
/** -> { at: Date, workouts } oder null */
export async function copyInfo() {
  try {
    const c = await run('readonly', (s) => s.get('last'));
    if (!c) return null;
    const at = new Date(c.at);
    if (Date.now() - at > KEEP * 864e5) { await dropCopy(); return null; }
    return { at, workouts: c.data.sessions.filter((s) => s.status === 'done').length };
  } catch (e) { return null; /* privat-Modus */ }
}
export async function dropCopy() {
  try { await run('readwrite', (s) => s.delete('last')); } catch (e) { /* nichts da */ }
}
/** Kopie zurueckholen; danach laedt die App neu, falls die Sprache eine andere ist */
export async function restoreCopy() {
  const c = await run('readonly', (s) => s.get('last'));
  if (!c) return;
  await db.flushAll();
  const now = db.exportData();
  const other = await db.replaceAll(c.data);
  if (worth(now)) await put(now); else await dropCopy();
  await syncLook();
  if (other) location.reload();
}
