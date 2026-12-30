// Workout starten, Bausteine fuer Sessions, Aufwaermen, Supersatz-Gruppen (A1/A2 …).

import { $t } from './i18n.js';
import * as db from '../db.js';
import { uid, toast } from './dom.js';
import { navigate } from '../router.js';
import { routine, present } from './routines.js';
import { fmtSec } from './stats.js';
import { fmtNum } from './format.js';
import { lightDay } from './cycle.js';
import { lightShare } from './week-edit.js';

export const newSet = (type = 'work') => ({ type, kg: null, reps: null, seconds: null, km: null, done: false, doneAt: null });

// Reine Rumpfuebungen (Abdominal, Pallof Press, Kabelrotation …) kommen am Ende – ohne Aufwaermsatz
const CORE = new Set(['bauch_oben', 'bauch_unten', 'seitl_bauch']);

/**
 * Kraftuebungen mit Gewicht oder Zusatzgewicht starten im Workout mit einem Aufwaermsatz
 * (Vorschlag: halbes Arbeitsgewicht bzw. ohne Zusatzgewicht), reine Rumpfuebungen nicht.
 */
export const presetWarmup = (ex) => !!ex && ex.category === 'kraft'
  && (ex.tracking === 'gewicht_wdh' || ex.tracking === 'zusatzgewicht_wdh')
  && !((ex.primary || []).length && ex.primary.every((m) => CORE.has(m)));

/**
 * Aufwaermen zum Abhaken (Karte oben im Workout), nur in zwei Gruppen: Aufwaermen (warmupItems, dazu der freie Text warmup aus
 * Vorlagen, die seit 1.81 nicht bearbeitet wurden, und aus den Startplaenen) und Mobility (Routine, dann mobilityItems).
 * Wird beim Start in die Session kopiert, spaetere Aenderungen am Plan aendern laufende Workouts nicht.
 * -> { note (der Routine), rows: [{ name, note, kind: 'warmup'|'mobility', exerciseId, optional, done }], open } oder null;
 * in Workouts bis 1.81 gibt es statt 'warmup' noch 'cardio' und 'exercise'
 */
export function sessionWarmup(t) {
  if (!t) return null;
  const rows = [];
  const add = (items, kind) => present(items).forEach((m) => rows.push({ name: m.label, note: m.note || '', kind, ...(m.ex ? { exerciseId: m.exerciseId } : {}), optional: !!m.optional, done: false }));
  add([{ name: t.warmup || '' }], 'warmup');
  add(t.warmupItems, 'warmup');
  const r = routine(t.mobility);
  if (r) add(r.items, 'mobility');
  add(t.mobilityItems, 'mobility');
  return rows.length ? { note: r ? r.note || '' : '', rows, open: true } : null;
}
/** Zeilen je Gruppe -> { warm, mobility } */
export const warmGroups = (w) => ({ warm: w.rows.filter((r) => r.kind !== 'mobility'), mobility: w.rows.filter((r) => r.kind === 'mobility') });

/**
 * Uebung in einer Session; t = Vorlagen-Eintrag (Saetze, Wdh.-Bereich oder Zielzeit in Sekunden und Strecke in km, Notiz, Gewicht mit startAt, siehe plannedKg in stats.js).
 * warmup: true -> bei Kraftuebungen mit Gewicht steht ein Aufwaermsatz vor den Arbeitssaetzen.
 */
export function sessionItem(exerciseId, t = {}, setCount = null, { warmup = false } = {}) {
  const n = Math.max(1, Math.min(20, setCount ?? t.sets ?? 3));
  const warm = warmup && t.warmup !== false && presetWarmup(db.exercise(exerciseId)); // false: Musterplaene (data/plans.js)
  return {
    id: uid(),
    exerciseId,
    supersetGroup: t.supersetGroup ?? null,
    note: t.note || '',
    target: { sets: t.sets ?? null, repsMin: t.repsMin ?? null, repsMax: t.repsMax ?? null, seconds: t.seconds ?? null, km: t.km ?? null, startKg: t.startKg ?? null, ...(t.startAt ? { startAt: t.startAt } : {}) },
    sets: [...(warm ? [newSet('warmup')] : []), ...Array.from({ length: n }, () => newSet())],
  };
}

/** Notiz einer Vorlage. Bis 1.71 gab es zwei (cardNote auf der Karte, note beim Training); der Editor legt sie beim Speichern zusammen */
export const noteOf = (t) => [...new Set([t.cardNote, t.note].map((x) => (x || '').trim()).filter(Boolean))].join('\n');

export function newSession(template = null) {
  return {
    id: uid(),
    templateId: template ? template.id : null,
    name: template ? template.name : $t('Freies Workout'),
    status: 'active',
    startedAt: new Date().toISOString(),
    endedAt: null,
    note: '',
    templateNote: template ? noteOf(template) : '',
    warmup: sessionWarmup(template),
    items: template ? template.items.filter((it) => db.exercise(it.exerciseId)).map((it) => sessionItem(it.exerciseId, it, null, { warmup: true })) : [],
    stopwatch: { startedAt: null },
  };
}

/**
 * „Leichter trainieren“ (lib/cycle.js) und „Leichter machen“ im Wochenplan (lib/week-edit.js, share vor einem Turnier 1/2):
 * etwa ein Drittel weniger Arbeitssaetze, zuerst bei den Uebungen mit den meisten
 * Saetzen und von hinten, einer bleibt immer. Die Vorlage und das Ziel der Uebung bleiben, wie sie sind; light nimmt das
 * Workout aus dem Vergleich der eigenen Kraft im Zyklus. -> Zahl der gestrichenen Saetze
 */
export function lighten(s, share = 1 / 3) {
  const list = s.items.filter((it) => (db.exercise(it.exerciseId) || {}).category === 'kraft').reverse();
  const work = (it) => it.sets.filter((x) => x.type !== 'warmup').length;
  const want = Math.round(list.reduce((n, it) => n + work(it), 0) * share);
  let cut = 0;
  while (cut < want) {
    const most = Math.max(...list.map(work));
    if (most < 2) break;
    list.find((it) => work(it) === most).sets.pop();
    cut += 1;
  }
  s.light = true;
  return cut;
}

/**
 * Startet ein Workout (nur eines gleichzeitig) und oeffnet es. An einem Tag mit „Leichter trainieren“ mit weniger Saetzen.
 * edit(s): die frische Session noch aendern, bevor sie gespeichert wird (kuerzen, lib/shorten.js).
 * replace: die aufrufende Seite (Workout-Auswahl) durch das Workout ersetzen, damit Zurueck zur Startseite fuehrt.
 */
export async function startWorkout(template = null, { replace = false, edit = null } = {}) {
  const active = db.activeSession();
  if (active) { navigate('#/workout', { replace }); return active; }
  const s = newSession(template);
  if (edit) edit(s);
  else if (template && (lightDay() || lightShare(template))) { const n = lighten(s, Math.max(lightDay() ? 1 / 3 : 0, lightShare(template))); if (n) toast(n === 1 ? $t('Heute leichter: 1 Satz weniger') : $t`Heute leichter: ${n} Sätze weniger`, 2600); }
  await db.putSession(s);
  navigate('#/workout', { replace });
  return s;
}

// ---------- Pausieren ----------
// Ein pausiertes Workout bleibt das aktive (es gibt weiter nur eines), seine Uhr steht: pausedAt haelt den
// Beginn der Pause fest, pausedMs sammelt die vergangenen Pausen. sessionDuration() zieht beides ab.

/** Uhr anhalten; auch die Pausen-Stoppuhr zwischen den Saetzen endet */
export function pauseWorkout(s) {
  if (!s.pausedAt) s.pausedAt = new Date().toISOString();
  s.stopwatch = { startedAt: null };
  return db.putSession(s);
}
/** Laufende Pause bis `until` abrechnen */
function endPause(s, until = Date.now()) {
  if (s.pausedAt) s.pausedMs = (s.pausedMs || 0) + Math.max(0, until - new Date(s.pausedAt));
  s.pausedAt = null;
}
/** Uhr laeuft weiter (Tipp auf die Uhr, naechster Haken oder beim Oeffnen eines pausierten Workouts) */
export function resumeWorkout(s) {
  endPause(s);
  return db.putSession(s);
}
// ---------- Beenden und wieder oeffnen ----------
// Beim Beenden fallen offene Saetze weg. Der Stand davor bleibt fuer diese Sitzung der App (sessionStorage)
// liegen, damit der Pfeil in der Zusammenfassung das Workout genau so wieder oeffnen kann.
const REOPEN = 'training-reopen';

/** Workout abschliessen (endedAt: Zeitpunkt des Endes, sonst jetzt). Speichert nicht. */
export function closeSession(s, endedAt = new Date()) {
  try { sessionStorage.setItem(REOPEN, JSON.stringify({ id: s.id, items: s.items })); } catch (e) { /* egal */ }
  s.items.forEach((it) => { it.sets = it.sets.filter((x) => x.done); });
  s.items = s.items.filter((it) => it.sets.length);
  normalizeGroups(s.items);
  s.status = 'done';
  s.endedAt = new Date(endedAt).toISOString();
  endPause(s, new Date(endedAt)); // aus der Pause heraus beendet
  s.stopwatch = { startedAt: null };
  return s;
}

/** Geht das beendete Workout s noch zu oeffnen? (Es laeuft kein anderes.) */
export function canReopen(s) {
  const a = db.activeSession();
  return !!s && s.status === 'done' && (!a || a.id === s.id);
}

/**
 * Beendetes Workout wieder oeffnen, mit den offenen Saetzen von vorher (soweit noch bekannt).
 * Die Zeit seit dem Ende zaehlt als Pause, die Dauer laeuft also dort weiter, wo sie stand.
 */
export async function reopenWorkout(s) {
  if (!canReopen(s)) return false;
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(REOPEN)); } catch (e) { /* egal */ }
  if (saved && saved.id === s.id && Array.isArray(saved.items) && saved.items.length) s.items = saved.items;
  const end = s.endedAt ? new Date(s.endedAt).getTime() : Date.now();
  s.pausedMs = (s.pausedMs || 0) + Math.max(0, Date.now() - end);
  s.status = 'active';
  s.endedAt = null;
  s.pausedAt = null;
  s.activeAt = new Date().toISOString();
  delete s.autoEnded;
  try { sessionStorage.removeItem(REOPEN); } catch (e) { /* egal */ }
  await db.putSession(s);
  return true;
}

// ---------- „Vergessen zu beenden?“ ----------
// Laeuft ein Workout laenger als settings.autoFinishMin ohne jede Aktion (kein Haken, keine Eingabe), endet es von selbst beim
// zuletzt abgehakten Satz und wird gespeichert. Pausierte Workouts warten (die Pause war Absicht), ohne
// einen abgehakten Satz bleibt es ebenfalls offen. Die Zusammenfassung sagt es und bietet den Pfeil zurueck.
// 0 = nie. autoEnded merkt sich die Minuten (bis 1.77 true, damals immer zwei Stunden).
export const AUTO_END = [[0, $t('Aus')], [60, $t('1 h')], [120, $t('2 h')], [180, $t('3 h')], [240, $t('4 h')]];

/** Letzte Aktion: Start, letzte Eingabe (activeAt) oder letzter Haken -> ms */
export function lastActivity(s) {
  let t = Math.max(new Date(s.startedAt).getTime() || 0, s.activeAt ? new Date(s.activeAt).getTime() : 0);
  s.items.forEach((it) => it.sets.forEach((x) => { if (x.doneAt) t = Math.max(t, new Date(x.doneAt).getTime()); }));
  return t;
}

/** Beendet das laufende Workout, wenn es vergessen wurde -> die Session oder null */
export async function autoFinish(now = Date.now()) {
  const s = db.activeSession();
  const min = Number(db.state.settings.autoFinishMin) || 0;
  if (!s || !min || s.pausedAt || now - lastActivity(s) < min * 60e3) return null;
  const times = s.items.flatMap((it) => it.sets.filter((x) => x.done).map((x) => new Date(x.doneAt || 0).getTime()));
  if (!times.length) return null;
  const last = Math.max(...times);
  closeSession(s, last > 0 ? last : lastActivity(s));
  s.autoEnded = min;
  await db.putSession(s);
  return s;
}

/** Symbol und Anfang der Hinweisleiste auf Start, im Verlauf und in der Workout-Auswahl */
export const runningIcon = (s) => (s.pausedAt ? 'pause' : 'timer');
export const runningText = (s) => (s.pausedAt ? $t('Workout pausiert') : $t('Workout läuft'));

/** Letztes abgeschlossenes Workout einer Vorlage */
export function lastSessionOfTemplate(templateId) {
  for (let i = db.state.sessions.length - 1; i >= 0; i--) {
    const s = db.state.sessions[i];
    if (s.status === 'done' && s.templateId === templateId) return s;
  }
  return null;
}

// ---------- Freies Workout als Vorlage ----------
/** Beendetes Workout ohne Vorlage (frei gestartet oder die Vorlage gibt es nicht mehr) */
export const isFree = (s) => s.status === 'done' && s.items.length > 0 && !(s.templateId && db.template(s.templateId));

/** Vorlage aus einem beendeten Workout: seine Uebungen mit der Zahl der Arbeitssaetze und der Spanne der geschafften Wdh. */
export function templateFromSession(s, name) {
  // Mitten in den Saetzen getauscht (splitFrom): Es zaehlt die angefangene Uebung, mit den Saetzen von beiden
  const base = (it) => (it.splitFrom && s.items.find((x) => x.id === it.splitFrom)) || it;
  const work = (it) => it.sets.filter((x) => x.type !== 'warmup');
  const items = s.items.filter((it) => db.exercise(it.exerciseId) && base(it) === it).map((it) => {
    const t = it.target || {};
    const all = (f) => work(it).map((x) => x[f]).filter((v) => v > 0);
    const reps = all('reps'), secs = all('seconds');
    const timed = db.exercise(it.exerciseId).tracking === 'zeit';
    const count = s.items.filter((x) => base(x) === it).reduce((n, x) => n + work(x).length, 0);
    return {
      exerciseId: it.exerciseId, sets: Math.max(1, Math.min(20, count)),
      repsMin: t.repsMin ?? (reps.length ? Math.min(...reps) : null), repsMax: t.repsMax ?? (reps.length ? Math.max(...reps) : null),
      seconds: t.seconds ?? (timed && secs.length ? Math.max(...secs) : null),
      supersetGroup: it.supersetGroup ?? null, note: it.note || '', startKg: null,
      ...(it.sets.some((x) => x.type === 'warmup') ? {} : { warmup: false }), // ohne Aufwaermsatz trainiert, also auch kuenftig ohne
    };
  });
  return {
    id: uid(), name, builtIn: false, order: Math.max(-1, ...db.state.templates.map((x) => x.order ?? 0)) + 1,
    note: '', cardNote: '', warmup: '', warmupItems: [], mobility: '', mobilityItems: [], days: [], eventDays: [], items: normalizeGroups(items),
  };
}

// ---------- Ober- / Unterkoerper ----------
const LOWER = new Set(['quadrizeps', 'beinbeuger', 'adduktoren', 'waden', 'gesaess']);
const UPPER = new Set(['brust', 'schulter_vorne', 'schulter_seite', 'schulter_hinten', 'bizeps', 'trizeps', 'unterarme', 'trapez', 'latissimus']);
export const KIND_LABEL = { upper: $t('Oberkörper'), lower: $t('Unterkörper'), full: $t('Ganzkörper') };

/** Art eines Workouts aus den Hauptmuskeln seiner Uebungen, gewichtet mit der Satzzahl.
 *  Bauch und unterer Ruecken zaehlen nicht mit. -> 'upper' | 'lower' | 'full' | null */
export function templateKind(t) {
  let up = 0, low = 0;
  for (const it of t.items || []) {
    const ex = db.exercise(it.exerciseId);
    if (!ex || !ex.primary.length) continue;
    const w = (it.sets || 1) / ex.primary.length;
    ex.primary.forEach((m) => { if (UPPER.has(m)) up += w; else if (LOWER.has(m)) low += w; });
  }
  const sum = up + low;
  if (!sum) return null;
  if (low / sum >= 0.7) return 'lower';
  if (up / sum >= 0.7) return 'upper';
  return 'full';
}

/**
 * Vorlagen nach Art gruppiert, in der Reihenfolge, in der die Arten zuerst vorkommen; Vorlagen ohne
 * erkennbare Art kommen ans Ende (kind ''). -> [{ kind, list }]
 */
export function templateGroups(list = db.state.templates) {
  const groups = [];
  list.forEach((t) => {
    const kind = templateKind(t) || '';
    let g = groups.find((x) => x.kind === kind);
    if (!g) groups.push((g = { kind, list: [] }));
    g.list.push(t);
  });
  return groups.sort((a, b) => (a.kind ? 0 : 1) - (b.kind ? 0 : 1));
}

const REP_BASED = new Set(['gewicht_wdh', 'zusatzgewicht_wdh', 'wdh']);
/** Neue Uebung in einer Vorlage, mit ueblichen Vorgaben; Uebungen auf Zeit beginnen mit 45 Sekunden */
export function newTemplateItem(exerciseId) {
  const ex = db.exercise(exerciseId);
  const plyo = ex && ex.category === 'plyometrie';
  const reps = ex && REP_BASED.has(ex.tracking);
  return {
    exerciseId, sets: ex && ex.tracking === 'distanz_zeit' ? 1 : 3,
    repsMin: reps ? (plyo ? 5 : 8) : null,
    repsMax: reps ? (plyo ? 5 : 10) : null,
    seconds: ex && ex.tracking === 'zeit' ? 45 : null, km: null,
    supersetGroup: null, note: '', startKg: null,
  };
}

/** Vorgabe einer Uebung in der Vorlage: „3 × 8–10 Wdh.“, „3 × 45 s“, „5 km, 30 min“ oder „3 Sätze“ */
export function targetText(it) {
  const n = it.sets || 0;
  const lo = it.repsMin, hi = it.repsMax;
  const { tracking } = db.exercise(it.exerciseId) || {};
  if (it.seconds > 0 && tracking === 'zeit') return `${n} × ${fmtSec(it.seconds)}`;
  if (tracking === 'distanz_zeit' && (it.km > 0 || it.seconds > 0)) {
    const goal = [it.km > 0 ? `${fmtNum(it.km, 2)} km` : '', it.seconds > 0 ? $t`${fmtNum(it.seconds / 60, 1)} min` : ''].filter(Boolean).join(', ');
    return n > 1 ? `${n} × ${goal}` : goal;
  }
  if (lo == null) return `${n} ${n === 1 ? $t('Satz##Anzahl') : $t('Sätze##Anzahl')}`;
  return $t`${n} × ${hi != null && hi !== lo ? `${lo}–${hi}` : lo} Wdh.`;
}

// ---------- Supersaetze ----------
/** Pro Eintrag: null oder { letter, pos, size, first, last } (nur zusammenhaengende Gruppen ab 2) */
export function groupInfo(items) {
  const out = items.map(() => null);
  let i = 0;
  while (i < items.length) {
    const g = items[i].supersetGroup;
    let j = i + 1;
    if (g) while (j < items.length && items[j].supersetGroup === g) j++;
    if (g && j - i >= 2) {
      for (let k = i; k < j; k++) out[k] = { letter: g, pos: k - i + 1, size: j - i, first: k === i, last: k === j - 1 };
    }
    i = j;
  }
  return out;
}

/** Gruppen aufraeumen: Einzelne -> keine Gruppe, Buchstaben der Reihe nach A, B, C … */
export function normalizeGroups(items) {
  let n = 0;
  let i = 0;
  while (i < items.length) {
    const g = items[i].supersetGroup;
    let j = i + 1;
    if (g) while (j < items.length && items[j].supersetGroup === g) j++;
    const letter = g && j - i >= 2 ? String.fromCharCode(65 + (n++ % 26)) : null;
    for (let k = i; k < j; k++) items[k].supersetGroup = letter;
    i = j;
  }
  return items;
}

/**
 * Eintrag entfernen und Gruppen aufraeumen -> Funktion, die ihn samt Supersatz wieder einsetzt.
 * get liefert die Liste (sie kann bis dahin durch eine neue ersetzt sein, z. B. nach dem Umsortieren).
 */
export function takeItem(get, i) {
  const items = get();
  const g = items[i].supersetGroup;
  const group = g ? items.filter((it) => it.supersetGroup === g) : [];
  const [x] = items.splice(i, 1);
  normalizeGroups(items);
  return () => {
    const list = get();
    list.splice(Math.min(i, list.length), 0, x);
    group.forEach((it) => { it.supersetGroup = '~undo'; }); // Buchstaben vergibt normalizeGroups neu
    normalizeGroups(list);
  };
}

/** Verbindung zwischen Eintrag i und i+1 umschalten (verbinden bzw. Gruppe dort teilen) */
export function toggleLink(items, i) {
  const a = items[i], b = items[i + 1];
  if (!a || !b) return items;
  const info = groupInfo(items);
  const linked = info[i] && info[i + 1] && a.supersetGroup === b.supersetGroup;
  if (linked) {
    const g = a.supersetGroup;
    for (let k = i + 1; k < items.length && items[k].supersetGroup === g; k++) items[k].supersetGroup = '~split';
  } else {
    const gA = info[i] ? a.supersetGroup : null;
    const gB = info[i + 1] ? b.supersetGroup : null;
    if (gA) for (let k = i; k >= 0 && items[k].supersetGroup === gA; k--) items[k].supersetGroup = '~merge';
    else a.supersetGroup = '~merge';
    if (gB) for (let k = i + 1; k < items.length && items[k].supersetGroup === gB; k++) items[k].supersetGroup = '~merge';
    else b.supersetGroup = '~merge';
  }
  return normalizeGroups(items);
}

/** Eintrag verschieben und Gruppen aufraeumen */
export function moveItem(items, from, to) {
  const [x] = items.splice(from, 1);
  items.splice(to, 0, x);
  return normalizeGroups(items);
}
