// IndexedDB-Wrapper mit Arbeitskopie im Speicher.
// Alle Daten werden beim Start einmal geladen (die Mengen sind klein) und bei jeder
// Aenderung sofort in IndexedDB geschrieben. Statistiken werden immer live berechnet.

import { $t } from './lib/i18n.js';
import { EXERCISES, SEED_ADDED, RENAMED, REMOVED, REGEARED, trackingAllowed } from './data/exercises.js';
import { buildPlan } from './data/plans.js';
import { upgradeExerciseMuscles } from './data/muscles.js';
import { DEFAULT_SPORT } from './data/sports.js';
import { toLang, toStore } from './lib/i18n-data.js';
import { langPref, setLangPref, locale } from './lib/i18n.js';
import { TEST } from './channel.js';

// Testbereich (views/sandbox.js): eine eigene Datenbank mit Beispieldaten. Welche geoeffnet wird, entscheidet
// beim Start ein Schalter in localStorage; die echten Daten bleiben im Testbereich unberuehrt.
export const SANDBOX_KEY = 'training-sandbox';
export const inSandbox = TEST && (() => { try { return localStorage.getItem(SANDBOX_KEY) === '1'; } catch (e) { return false; } })();
/** Eigener localStorage-Schluessel im Testbereich, damit er die Merker der echten App nicht verstellt */
export const localKey = (k) => (inSandbox ? `${k}-test` : k);
export const SANDBOX_DB = 'training-test';
const DB_NAME = inSandbox ? SANDBOX_DB : 'training';
const DB_VERSION = 2; // 2: Zeitkapseln
const DATA_STORES = ['bodyweight', 'exercises', 'templates', 'sessions', 'capsules'];
// 2: neue Uebungen aus dem Trainingsplan Dezember 2026
// 3: Stretching-Uebungen aus dem Aufwaermen (Vorlagen bleiben unberuehrt)
// 4: Uebungen 1-30 aus der Uebungsdatenbank des Nutzers (SEED_4 in data/exercises.js)
// 5: Uebungen 31-60 daraus (SEED_5)
// 6: Uebungen 61-90 daraus (SEED_6)
// 7: Uebungen 91-180 daraus (SEED_7)
// 8: Uebungen 181-300 daraus (SEED_8)
// 9: deutsche Namen fuer Uebungen, die englisch hiessen (RENAMED); keine Tipps fuer alle, die die App schon kennen
// 10: gestrichene Uebungen (REMOVED) verschwinden, wenn sie nie benutzt wurden
// 11: Wandern verschwindet auch, wenn es benutzt oder veraendert wurde
// 12: Band, Kettlebell, hintere und seitliche Schulter, Griffkraft (SEED_12); Aufrechtes Rudern ist wieder da
// 13: mehr mit dem Widerstandsband (SEED_13); die Handgelenk-Liegestuetze ist wieder weg
// 14: explosive Uebungen mit der Landmine (SEED_14); Kettlebell, Landmine und Widerstandsband sind eigenes Equipment (REGEARED)
export const SEED_VERSION = 14;

export const DEFAULT_SETTINGS = {
  theme: 'system',
  // Aussehen (lib/look.js), null = nie gewaehlt: Hauptfarbe '#RRGGBB', schwarzer Grund im dunklen Modus, Farbschein
  // von 0 (aus) bis 100, Schriftgroesse in Prozent
  accent: null,
  black: null,
  glow: null,
  textSize: null,
  // Hintergrund nach der Tageszeit (js/sky.js); tone: Die Hauptfarbe bleibt dabei die gewaehlte, nur ihr Ton wandert. Beides ist an, solange man es nicht ausschaltet (lib/look.js)
  sky: null,
  tone: null,
  trial: null, // neue Bedienung { id: true } (lib/trial.js)
  lang: 'system', // Sprache: 'system', 'de' oder 'en'. Es gilt localStorage (lib/i18n.js), hier faehrt sie im Backup mit
  unit: 'kg', // Anzeige und Eingabe aller Gewichte: 'kg' oder 'lb' (gespeichert wird immer in kg, lib/format.js)
  trendUnit: 'pct', // Steigerung der Kraftuebungen: 'pct' (Prozent) oder 'kg' (Gewichtseinheit)
  sex: 'm', // Koerperfigur: 'm' maennlich, 'w' weiblich (components/body-map.js)
  stopwatchIntervalSec: 60,
  stopwatchAutoStart: false,
  restTone: 'bell', // Pausensignal (components/stopwatch.js): 'bell' | 'soft' | 'short'
  restVolume: 50, // Lautstaerke des Signals, 0 (stumm) bis 100
  restRepeat: true, // Signal nach jeder Pausenzeit erneut, sonst nur einmal
  autoFinishMin: 120, // vergessenes Workout nach so vielen Minuten ohne Aktion beenden, 0 = nie (lib/workout.js)
  lastBackupAt: null,
  backupSnoozeUntil: null,
  weightGoal: null, // Zielgewicht { kg, date: 'YYYY-MM-DD' (bis wann), startKg (Bezugswert beim Festlegen) }
  // Hauptsport und eingetragene Trainings (Aufbau in lib/sport.js). Vorbelegt mit Badminton ohne
  // Trainingszeiten; null = kein Hauptsport (bleibt null, auch wenn hier etwas vorbelegt ist).
  sport: DEFAULT_SPORT,
  sportMore: [], // weitere Sportarten, gebaut wie sport, dazu id
  sportLog: [],
  sportCustom: [], // eigene Sportarten [{ id, name, icon, primary, secondary, intensity }]
  // Intervalltimer (data/timers.js): eigene, zuletzt gestarteter, Signale 'tone', 'voice' (dazu Ansagen) oder 'off'
  timers: [],
  timerLast: null,
  timerSound: 'tone',
  // Einrichtung (lib/setup.js): Stand der Umfrage und des Rundgangs, Ziele, Kachel Koerpergewicht auf Start
  onboarding: null, // 'survey' | 'tour' | null (fertig). Nur seed() beginnt mit 'survey', bestehende Daten nie
  healthOk: null, // wann man dem Gesundheitshinweis zugestimmt hat (components/health-note.js)
  goals: [], // das erste ist das Hauptziel, danach richten sich Startplan und Pausenton
  level: null, // Erfahrung: 'neu' | 'geuebt' (data/plans.js)
  gear: null, // Ausstattung: Liste aus 'studio', 'homegym', 'kurzhanteln', 'park', 'koerper'; bis 1.87 ein einzelner Text
  minutes: null, // gewuenschte Dauer eines Workouts: 45 | 60 | 75 | 90 | 120
  homeTrain: null, // Training fuer zuhause (lib/home-workout.js): { kit: [Geraete], minutes, quiet }, null = noch nie
  trackWeight: true,
  // Zyklus (lib/cycle.js): null = nie eingerichtet; dazu die Perioden und je Tag ein Eintrag zur Tagesform
  cycle: null,
  cyclePeriods: [],
  cycleLog: [],
  vows: [], // Jahresvorsaetze (lib/vows.js)
  homeOrder: null, // eigene Reihenfolge der Kacheln auf Start (views/home.js), null = ab Werk
  homeHidden: [], // ausgeblendete Kacheln auf Start; Koerpergewicht und Zyklus haben eigene Schalter (views/home.js)
  tips: {}, // schon gezeigte Tipps (components/tip.js): { rest, balance }
  routines: null, // eigene Mobility-Routinen (lib/routines.js), null = die mitgelieferten
  yearSeen: 0, // letzter Jahresrueckblick, den man geoeffnet oder ausgeblendet hat
  seedVersion: SEED_VERSION,
  createdAt: null,
};

export const state = {
  settings: { ...DEFAULT_SETTINGS },
  bodyweight: [],   // aufsteigend nach Datum
  exercises: [],
  templates: [],    // nach order
  sessions: [],     // aufsteigend nach startedAt
  capsules: [],     // Zeitkapseln (lib/capsules.js), aufsteigend nach createdAt
};

let idb = null;
const exIndex = new Map();
const listeners = new Set();

// ---------- Grundfunktionen ----------
const req = (r) => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
const done = (tx) => new Promise((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onerror = () => reject(tx.error);
  tx.onabort = () => reject(tx.error || new Error($t('Transaktion abgebrochen')));
});

function openDB() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings');
      if (!db.objectStoreNames.contains('bodyweight')) db.createObjectStore('bodyweight', { keyPath: 'date' });
      if (!db.objectStoreNames.contains('exercises')) db.createObjectStore('exercises', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('templates')) db.createObjectStore('templates', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('sessions')) {
        const s = db.createObjectStore('sessions', { keyPath: 'id' });
        s.createIndex('startedAt', 'startedAt');
        s.createIndex('status', 'status');
      }
      if (!db.objectStoreNames.contains('capsules')) db.createObjectStore('capsules', { keyPath: 'id' });
    };
    r.onsuccess = () => {
      const db = r.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(new Error($t('Datenbank ist blockiert')));
  });
}

async function write(store, fn) {
  const tx = idb.transaction(store, 'readwrite');
  fn(tx.objectStore(store));
  await done(tx);
}

export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(store) { listeners.forEach((fn) => { try { fn(store); } catch (e) { console.error(e); } }); }

// Ausstehende (entprellte) Speichervorgaenge, die vor Neuladen/Schliessen sofort laufen muessen
const flushers = new Set();
export function onFlush(fn) { flushers.add(fn); return () => flushers.delete(fn); }
export async function flushAll() {
  for (const fn of flushers) { try { await fn(); } catch (e) { console.error(e); } }
}

const clone = (o) => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));

// ---------- Start & Seed ----------
async function seed(tx) {
  const now = new Date().toISOString();
  // Neu installiert auf einem Geraet aus den USA: Gewichte gleich in Pfund (die Umfrage fragt noch danach)
  const unit = !inSandbox && /^en-US/i.test(locale) ? 'lb' : DEFAULT_SETTINGS.unit;
  for (const ex of EXERCISES) tx.objectStore('exercises').put(clone(ex));
  // Einfacher Startplan; die Umfrage tauscht ihn gegen den passenden aus (lib/setup.js, applyStarter)
  for (const t of buildPlan()) tx.objectStore('templates').put(t);
  // Neu installiert: mit der Umfrage beginnen. Im Testbereich startet man sie dort von Hand
  tx.objectStore('settings').put({ ...DEFAULT_SETTINGS, unit, lang: langPref(), onboarding: inSandbox ? null : 'survey', createdAt: now }, 'app');
}

export async function init() {
  idb = await openDB();
  let settings = await req(idb.transaction('settings').objectStore('settings').get('app'));
  let firstRun = false;
  if (!settings) {
    // Allererster Start: Uebungen + Vorlagen einmalig anlegen, danach nie wieder ueberschreiben.
    const tx = idb.transaction(['settings', 'exercises', 'templates'], 'readwrite');
    await seed(tx);
    await done(tx);
    firstRun = true;
    settings = await req(idb.transaction('settings').objectStore('settings').get('app'));
  }
  state.settings = { ...DEFAULT_SETTINGS, seedVersion: 1, ...settings };
  await loadAll();
  await upgradeData();
  await upgradePlan();
  await moveTemplateNotes();
  translateState();
  if (state.settings.lang !== langPref()) await saveSettings({ lang: langPref() });
  if (firstRun && navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(() => {});
  }
  return { firstRun };
}

async function loadAll() {
  const tx = idb.transaction(DATA_STORES);
  const [bw, ex, tp, se, ca] = await Promise.all(DATA_STORES.map((s) => req(tx.objectStore(s).getAll())));
  state.bodyweight = bw.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  state.exercises = ex;
  reindex();
  state.templates = tp.sort(byOrder);
  state.sessions = se.sort(byStart);
  state.capsules = ca.sort(byCreated);
}

/** Mitgelieferte Texte in der Sprache der App (lib/i18n-data.js). Erst nach den Migrationen, die arbeiten mit den deutschen. */
function translateState() {
  state.settings = toLang('settings', state.settings);
  for (const k of ['exercises', 'templates', 'sessions']) state[k] = state[k].map((x) => toLang(k, x));
  reindex();
}

/** Aeltere Datenstaende angleichen (z. B. „Bauch“ -> obere/untere Bauchmuskeln). Laeuft bei jedem Start, aendert nur Veraltetes. */
async function upgradeData() {
  const changed = state.exercises.map((ex) => {
    let m = upgradeExerciseMuscles(ex);
    // Die Kategorie „Mobilität“ heisst seit 1.15 „Stretching“
    if (ex.category === 'mobilitaet') m = { ...(m || ex), category: 'stretching' };
    // Plyometrie hat seit 1.36 immer ein Gewichtsfeld (alte Saetze mit Zeit oder Distanz zeigt setLabel weiter an)
    if (!trackingAllowed(ex.category, ex.tracking)) m = { ...(m || ex), tracking: 'zusatzgewicht_wdh' };
    return m;
  }).filter(Boolean);
  if (!changed.length) return;
  const tx = idb.transaction('exercises', 'readwrite');
  changed.forEach((ex) => tx.objectStore('exercises').put(ex));
  await done(tx);
  const byId = new Map(changed.map((ex) => [ex.id, ex]));
  state.exercises = state.exercises.map((ex) => byId.get(ex.id) || ex);
  reindex();
}

/**
 * Neue Seed-Daten (einmal je SEED_VERSION, auch nach dem Import eines aelteren Backups).
 * Ab 4: nur die Uebungen aus SEED_ADDED der neueren Versionen ergaenzen, ausser der Nutzer hat schon eine eigene mit demselben Namen.
 * Auf 3: nur die Stretching-Uebungen ergaenzen; Vorlagen und geloeschte Uebungen bleiben, wie sie sind.
 * Auf 2: fehlende vorgespeicherte Uebungen ergaenzen.
 * Namen aus RENAMED der neueren Versionen anpassen, wenn sie noch unveraendert sind und niemand sonst den neuen traegt.
 * Equipment aus REGEARED anpassen, wenn es noch das vorgespeicherte ist.
 * Uebungen aus REMOVED der neueren Versionen entfernen, wenn sie in keinem Workout, keiner Vorlage und keiner Zeitkapsel stehen
 * und der Nutzer nichts an ihnen geaendert hat. Eintraege ohne Namen gehen immer; benutzte werden dann archiviert.
 * Vorlagen fasst keine Migration an: Sie gehoeren dem Nutzer.
 */
async function upgradePlan() {
  const from = state.settings.seedVersion || 1;
  if (from >= SEED_VERSION) return;
  const first = from < 2;
  const known = new Set(state.exercises.map((e) => e.id));
  const names = new Set(state.exercises.map((e) => e.name.trim().toLowerCase()));
  const since = new Map(Object.entries(SEED_ADDED).flatMap(([v, list]) => list.map((e) => [e.id, Number(v)])));
  // Geloeschte Uebungen bleiben geloescht: ergaenzt wird nur, was erst nach dem Stand „from“ dazukam
  const added = EXERCISES.filter((e) => !known.has(e.id)
    && (since.has(e.id) ? since.get(e.id) > from && !names.has(e.name.toLowerCase()) : first || (from < 3 && e.category === 'stretching'))).map(clone);
  const preset = new Map(EXERCISES.map((e) => [e.id, e]));
  const renamed = Object.entries(RENAMED).filter(([v]) => Number(v) > from).flatMap(([, list]) => list).map(([id, oldName]) => {
    const e = exIndex.get(id), to = preset.get(id)?.name;
    return e && e.name === oldName && !names.has(to.toLowerCase()) ? { ...e, name: to } : null;
  }).filter(Boolean);
  const used = new Set([...state.sessions, ...state.templates].flatMap((x) => (x.items || []).flatMap((it) => [it.exerciseId, it.insteadOf?.id])).concat(state.capsules.map((c) => c.exerciseId)));
  const gone = Object.entries(REMOVED).filter(([v]) => Number(v) > from).flatMap(([, list]) => list);
  const removed = gone.filter(([id, name, note = '']) => {
    const e = exIndex.get(id);
    return e && !used.has(id) && (!name || (e.name === name && (e.note || '').trim() === note && !e.fav && !e.goal));
  }).map(([id]) => id);
  const archived = gone.filter(([id, name]) => !name && used.has(id) && exIndex.has(id)).map(([id]) => ({ ...exIndex.get(id), archived: true, fav: false }));
  // Neues Equipment: nur, wenn es noch das vorgespeicherte ist
  const changed = new Map([...renamed, ...archived].map((e) => [e.id, e]));
  Object.entries(REGEARED).filter(([v]) => Number(v) > from).flatMap(([, list]) => list).forEach(([id, old]) => {
    const e = changed.get(id) || exIndex.get(id);
    if (e && !removed.includes(id) && e.equipment === old) changed.set(id, { ...e, equipment: preset.get(id).equipment });
  });
  const settings = { ...state.settings, seedVersion: SEED_VERSION };
  if (from < 9) settings.tips = { rest: true, balance: true };
  const tx = idb.transaction(['exercises', 'settings'], 'readwrite');
  [...added, ...changed.values()].forEach((e) => tx.objectStore('exercises').put(e));
  removed.forEach((id) => tx.objectStore('exercises').delete(id));
  tx.objectStore('settings').put(settings, 'app');
  await done(tx);
  state.settings = settings;
  state.exercises = [...state.exercises.filter((e) => !removed.includes(e.id)).map((e) => changed.get(e.id) || e), ...added];
  reindex();
}

/**
 * Hinweise aus den Vorlagen („Nicht zu viel Gewicht“) stehen seit 1.22 nur noch in der Notiz der Uebung,
 * damit sie in jedem Workout erscheinen, auch in einem frei zusammengestellten. Einmalig je Datenstand
 * (settings.notesMoved): Notiz leer -> uebernehmen, sonst in einer neuen Zeile anhaengen. Die Vorlage
 * behaelt ihre Notiz; neue Notizen in der Vorlage uebernimmt template-edit.js beim Speichern.
 */
async function moveTemplateNotes() {
  if (state.settings.notesMoved) return;
  const notes = new Map(); // Uebung -> Notizen aus allen Vorlagen
  state.templates.forEach((t) => (t.items || []).forEach((it) => {
    const n = (it.note || '').trim();
    if (!n || !exIndex.has(it.exerciseId)) return;
    if (!notes.has(it.exerciseId)) notes.set(it.exerciseId, []);
    if (!notes.get(it.exerciseId).includes(n)) notes.get(it.exerciseId).push(n);
  }));
  const changed = [];
  notes.forEach((list, id) => {
    const ex = exIndex.get(id);
    let note = (ex.note || '').trim();
    list.forEach((n) => { if (!note.includes(n)) note = note ? `${note}\n${n}` : n; });
    if (note !== (ex.note || '').trim()) changed.push({ ...ex, note: note.slice(0, 300) });
  });
  const settings = { ...state.settings, notesMoved: true };
  const tx = idb.transaction(['exercises', 'settings'], 'readwrite');
  changed.forEach((ex) => tx.objectStore('exercises').put(ex));
  tx.objectStore('settings').put(settings, 'app');
  await done(tx);
  state.settings = settings;
  const byId = new Map(changed.map((ex) => [ex.id, ex]));
  state.exercises = state.exercises.map((ex) => byId.get(ex.id) || ex);
  reindex();
}

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name);
const byStart = (a, b) => (a.startedAt < b.startedAt ? -1 : a.startedAt > b.startedAt ? 1 : 0);
const byCreated = (a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0);
function reindex() { exIndex.clear(); state.exercises.forEach((e) => exIndex.set(e.id, e)); }

// ---------- Lesen ----------
export const exercise = (id) => exIndex.get(id);
export const template = (id) => state.templates.find((t) => t.id === id);
export const session = (id) => state.sessions.find((s) => s.id === id);
export const activeSession = () => state.sessions.find((s) => s.status === 'active') || null;
export const doneSessions = () => state.sessions.filter((s) => s.status === 'done');

// ---------- Schreiben ----------
export async function saveSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  await write('settings', (s) => s.put(toStore('settings', state.settings), 'app'));
  emit('settings');
}

export async function putBodyweight(entry) {
  const i = state.bodyweight.findIndex((b) => b.date === entry.date);
  if (i >= 0) state.bodyweight[i] = entry; else state.bodyweight.push(entry);
  state.bodyweight.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  await write('bodyweight', (s) => s.put(entry));
  emit('bodyweight');
}
export async function deleteBodyweight(date) {
  state.bodyweight = state.bodyweight.filter((b) => b.date !== date);
  await write('bodyweight', (s) => s.delete(date));
  emit('bodyweight');
}

export async function putExercise(ex) {
  const i = state.exercises.findIndex((e) => e.id === ex.id);
  if (i >= 0) state.exercises[i] = ex; else state.exercises.push(ex);
  reindex();
  await write('exercises', (s) => s.put(toStore('exercises', ex)));
  emit('exercises');
}
export async function deleteExercise(id) {
  state.exercises = state.exercises.filter((e) => e.id !== id);
  reindex();
  await write('exercises', (s) => s.delete(id));
  emit('exercises');
}

export async function putTemplate(t) {
  const i = state.templates.findIndex((x) => x.id === t.id);
  if (i >= 0) state.templates[i] = t; else state.templates.push(t);
  state.templates.sort(byOrder);
  await write('templates', (s) => s.put(toStore('templates', t)));
  emit('templates');
}
export async function putTemplates(list) {
  const tx = idb.transaction('templates', 'readwrite');
  list.forEach((t) => tx.objectStore('templates').put(toStore('templates', t)));
  await done(tx);
  state.templates.sort(byOrder);
  emit('templates');
}
/** Vorlagen `remove` (IDs) durch `add` ersetzen, in einem Rutsch */
export async function swapTemplates(remove, add) {
  const tx = idb.transaction('templates', 'readwrite');
  remove.forEach((id) => tx.objectStore('templates').delete(id));
  add.forEach((t) => tx.objectStore('templates').put(toStore('templates', t)));
  await done(tx);
  state.templates = [...state.templates.filter((t) => !remove.includes(t.id)), ...add].sort(byOrder);
  emit('templates');
}
export async function deleteTemplate(id) {
  state.templates = state.templates.filter((t) => t.id !== id);
  await write('templates', (s) => s.delete(id));
  emit('templates');
}

export async function putSession(sess, { silent = false } = {}) {
  const i = state.sessions.findIndex((s) => s.id === sess.id);
  if (i >= 0) state.sessions[i] = sess; else { state.sessions.push(sess); state.sessions.sort(byStart); }
  await write('sessions', (s) => s.put(toStore('sessions', sess)));
  if (!silent) emit('sessions');
}
export async function deleteSession(id) {
  state.sessions = state.sessions.filter((s) => s.id !== id);
  await write('sessions', (s) => s.delete(id));
  emit('sessions');
}

export async function putCapsule(c) {
  state.capsules = [...state.capsules.filter((x) => x.id !== c.id), c].sort(byCreated);
  await write('capsules', (s) => s.put(c));
  emit('capsules');
}
export async function deleteCapsule(id) {
  state.capsules = state.capsules.filter((c) => c.id !== id);
  await write('capsules', (s) => s.delete(id));
  emit('capsules');
}

// ---------- Backup / Loeschen ----------
export function exportData() {
  return {
    app: 'training',
    schema: 1,
    exportedAt: new Date().toISOString(),
    settings: clone(toStore('settings', state.settings)),
    bodyweight: clone(state.bodyweight),
    exercises: clone(state.exercises.map((x) => toStore('exercises', x))),
    templates: clone(state.templates.map((x) => toStore('templates', x))),
    sessions: clone(state.sessions.map((x) => toStore('sessions', x))),
    capsules: clone(state.capsules),
  };
}

/** Ersetzt ALLE Daten (Backup-Import). -> true, wenn das Backup eine andere Sprache mitbringt und die App dafuer neu laden muss */
export async function replaceAll(dump) {
  const tx = idb.transaction(['settings', ...DATA_STORES], 'readwrite');
  ['settings', ...DATA_STORES].forEach((s) => tx.objectStore(s).clear());
  // Wer ein Backup einspielt, ist eingerichtet: nie mit einer halben Umfrage darin weitermachen
  tx.objectStore('settings').put({ ...DEFAULT_SETTINGS, ...(dump.settings || {}), onboarding: null }, 'app');
  dump.bodyweight.forEach((x) => tx.objectStore('bodyweight').put(x));
  dump.exercises.forEach((x) => tx.objectStore('exercises').put(x));
  dump.templates.forEach((x) => tx.objectStore('templates').put(x));
  dump.sessions.forEach((x) => tx.objectStore('sessions').put(x));
  (dump.capsules || []).forEach((x) => tx.objectStore('capsules').put(x)); // aeltere Backups haben keine
  await done(tx);
  state.settings = { ...DEFAULT_SETTINGS, lang: langPref(), seedVersion: 1, ...(dump.settings || {}), onboarding: null };
  await loadAll();
  await upgradeData(); // aeltere Backups
  await upgradePlan();
  await moveTemplateNotes();
  translateState();
  const other = setLangPref(state.settings.lang);
  emit('all');
  return other;
}

/** Loescht alles und legt die vorgespeicherten Uebungen/Workouts neu an. */
export async function wipeAll() {
  const tx = idb.transaction(['settings', ...DATA_STORES], 'readwrite');
  ['settings', ...DATA_STORES].forEach((s) => tx.objectStore(s).clear());
  await seed(tx);
  await done(tx);
  state.settings = { ...DEFAULT_SETTINGS, ...(await req(idb.transaction('settings').objectStore('settings').get('app'))) };
  await loadAll();
  translateState();
  emit('all');
}

/** Schreibt viele Datensaetze auf einmal (Testdaten). */
export async function bulkPut({ sessions = [], bodyweight = [] }) {
  const tx = idb.transaction(['sessions', 'bodyweight'], 'readwrite');
  sessions.forEach((x) => tx.objectStore('sessions').put(toStore('sessions', x)));
  bodyweight.forEach((x) => tx.objectStore('bodyweight').put(x));
  await done(tx);
  await loadAll();
  translateState();
  emit('all');
}

/** Datenbank schliessen (vor dem Loeschen des Testbereichs); danach ist bis zum Neuladen nichts mehr moeglich */
export function closeDB() { if (idb) idb.close(); idb = null; }

/** Loescht viele Datensaetze auf einmal (Testdaten entfernen). */
export async function bulkDelete({ sessions = [], bodyweight = [] }) {
  const tx = idb.transaction(['sessions', 'bodyweight'], 'readwrite');
  sessions.forEach((id) => tx.objectStore('sessions').delete(id));
  bodyweight.forEach((d) => tx.objectStore('bodyweight').delete(d));
  await done(tx);
  await loadAll();
  translateState();
  emit('all');
}
