// Backup: Export als JSON-Datei (iOS-Teilen-Menue -> „In Dateien sichern“, sonst Download)
// und Import mit Pruefung + Vorschau. Es verlaesst nie etwas das Geraet ohne Zutun des Nutzers.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { dateKey, fmtDateNum } from './format.js';
import { shareFile } from './share-file.js';

export const backupFileName = (d = new Date()) => `SlothyCoach-${dateKey(d)}.json`;

/**
 * Muss direkt aus einem Tipp heraus aufgerufen werden (vor dem ersten await),
 * sonst blockiert iOS das Teilen-Menue.
 * -> { ok, cancelled?, shared?, name }
 */
export async function exportBackup() {
  const name = backupFileName();
  const { shared, cancelled } = await shareFile(new Blob([JSON.stringify(db.exportData())], { type: 'application/json' }), name);
  if (cancelled) return { ok: false, cancelled: true, name };
  await db.saveSettings({ lastBackupAt: new Date().toISOString(), backupSnoozeUntil: null });
  return { ok: true, shared, name };
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string' && v.length > 0;
const isNumOrNull = (v) => v == null || (typeof v === 'number' && Number.isFinite(v));

/** Prueft ein Backup. Wirft Error mit verstaendlicher Meldung. -> { data, summary } */
export function validateBackup(d) {
  const fail = (m) => { throw new Error(m); };
  if (!isObj(d)) fail($t('Die Datei ist kein Backup dieser App.'));
  if (d.app !== 'training') fail($t('Diese Datei stammt nicht aus dieser App.'));
  if (d.schema !== 1) fail($t`Diese Backup-Version (${esc0(d.schema)}) kennt die App nicht.`);
  for (const k of ['bodyweight', 'exercises', 'templates', 'sessions']) {
    if (!Array.isArray(d[k])) fail($t('Das Backup ist unvollständig.'));
  }
  if (d.settings != null && !isObj(d.settings)) fail($t('Die Einstellungen im Backup sind beschädigt.'));
  // Hauptsport (seit 1.13, lib/sport.js): eingetragene Trainings brauchen ein gueltiges Datum
  const log = d.settings && d.settings.sportLog;
  if (log != null && (!Array.isArray(log) || log.some((e) => !isObj(e) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)))) {
    fail($t('Die Sport-Einträge im Backup sind beschädigt.'));
  }
  // Spiele und Turniere (seit 1.17)
  const evs = d.settings && d.settings.sportEvents;
  if (evs != null && (!Array.isArray(evs) || evs.some((e) => !isObj(e) || !isStr(e.id) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || !isStr(e.start) || !isStr(e.end)))) {
    fail($t('Die Spiele und Turniere im Backup sind beschädigt.'));
  }
  const badSport = (sp) => !isObj(sp) || !Array.isArray(sp.primary) || !Array.isArray(sp.secondary) || !Array.isArray(sp.schedule);
  const { sport: sp, sportMore: more } = d.settings || {}; // weitere Sportarten seit 1.72
  if ((sp != null && badSport(sp)) || (more != null && (!Array.isArray(more) || more.some((x) => badSport(x) || !isStr(x.id))))) {
    fail($t('Der Hauptsport im Backup ist beschädigt.'));
  }
  const own = d.settings && d.settings.sportCustom;
  if (own != null && (!Array.isArray(own) || own.some((c) => !isObj(c) || !isStr(c.id) || typeof c.name !== 'string' || !Array.isArray(c.primary) || !Array.isArray(c.secondary)))) {
    fail($t('Die eigenen Sportarten im Backup sind beschädigt.'));
  }
  // Zyklus (seit 1.71, lib/cycle.js)
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const { cycle, cyclePeriods: cp, cycleLog: cl } = d.settings || {};
  if ((cycle != null && !isObj(cycle))
    || (cp != null && (!Array.isArray(cp) || cp.some((p) => !isObj(p) || !isStr(p.id) || !DAY.test(p.start) || (p.end != null && (!DAY.test(p.end) || p.end < p.start)))))
    || (cl != null && (!Array.isArray(cl) || cl.some((e) => !isObj(e) || !DAY.test(e.date) || (e.sym != null && !Array.isArray(e.sym)))))) {
    fail($t('Die Zykluseinträge im Backup sind beschädigt.'));
  }
  d.bodyweight.forEach((b) => {
    if (!isObj(b) || !/^\d{4}-\d{2}-\d{2}$/.test(b.date) || typeof b.kg !== 'number' || !Number.isFinite(b.kg)) fail($t('Ein Gewichtseintrag im Backup ist beschädigt.'));
  });
  d.exercises.forEach((e) => {
    if (!isObj(e) || !isStr(e.id) || typeof e.name !== 'string' || !Array.isArray(e.primary) || !Array.isArray(e.secondary) || !isStr(e.tracking)) fail($t('Eine Übung im Backup ist beschädigt.'));
  });
  d.templates.forEach((t) => {
    if (!isObj(t) || !isStr(t.id) || typeof t.name !== 'string' || !Array.isArray(t.items)) fail($t('Ein Workout im Backup ist beschädigt.'));
  });
  d.sessions.forEach((s) => {
    if (!isObj(s) || !isStr(s.id) || !isStr(s.startedAt) || Number.isNaN(Date.parse(s.startedAt)) || !Array.isArray(s.items)) fail($t('Ein Training im Backup ist beschädigt.'));
    s.items.forEach((it) => {
      if (!isObj(it) || !isStr(it.exerciseId) || !Array.isArray(it.sets)) fail($t('Ein Training im Backup ist beschädigt.'));
      it.sets.forEach((x) => {
        if (!isObj(x) || !isNumOrNull(x.kg) || !isNumOrNull(x.reps) || !isNumOrNull(x.seconds) || !isNumOrNull(x.km)) fail($t('Ein Satz im Backup ist beschädigt.'));
      });
    });
  });
  // Zeitkapseln (seit 1.61, lib/capsules.js); Foto und Aufnahme stecken als data:-Adresse darin
  if (d.capsules != null && (!Array.isArray(d.capsules) || d.capsules.some((c) => !isObj(c) || !isStr(c.id) || !isStr(c.exerciseId)
    || typeof c.kg !== 'number' || !Number.isFinite(c.kg) || !isStr(c.createdAt) || Number.isNaN(Date.parse(c.createdAt))
    || (c.photo != null && !/^data:image\/(jpeg|png|webp);base64,/.test(c.photo)) || (c.audio != null && !/^data:audio\//.test(c.audio))))) {
    fail($t('Die Zeitkapseln im Backup sind beschädigt.'));
  }
  const ids = new Set();
  d.sessions.forEach((s) => { if (ids.has(s.id)) fail($t('Das Backup enthält doppelte Trainings.')); ids.add(s.id); });
  const exported = Date.parse(d.exportedAt);
  return {
    data: d,
    summary: {
      sessions: d.sessions.filter((s) => s.status === 'done').length,
      bodyweight: d.bodyweight.length,
      exercises: d.exercises.length,
      templates: d.templates.length,
      exportedAt: Number.isNaN(exported) ? null : new Date(exported),
    },
  };
}
const esc0 = (v) => String(v ?? '?').slice(0, 12);

/** Datei lesen und pruefen */
export async function readBackupFile(file) {
  if (!file) throw new Error($t('Keine Datei gewählt.'));
  if (file.size > 200 * 1024 * 1024) throw new Error($t('Die Datei ist zu groß für ein Backup.'));
  let data;
  try { data = JSON.parse(await file.text()); } catch (e) { throw new Error($t('Die Datei ist kein gültiges Backup (kein lesbares JSON).')); }
  return validateBackup(data);
}

/** „142 Workouts, 310 Gewichtseinträge, Stand 12.11.2026“ */
export function summaryText(sum) {
  const parts = [
    `${sum.sessions} ${sum.sessions === 1 ? $t('Workout##klein') : $t('Workouts##klein')}`,
    `${sum.bodyweight} ${sum.bodyweight === 1 ? $t('Gewichtseintrag') : $t('Gewichtseinträge')}`,
    $t`${sum.exercises} Übungen`,
  ];
  return parts.join(', ') + (sum.exportedAt ? $t`, Stand ${fmtDateNum(sum.exportedAt)}` : '');
}

/** Tage seit der letzten Sicherung (null = noch nie) */
export function daysSinceBackup(now = new Date()) {
  const t = db.state.settings.lastBackupAt;
  if (!t) return null;
  return Math.floor((now - new Date(t)) / 864e5);
}

const FIRST = 5;  // so viele Workouts braucht es fuer die erste Erinnerung
/** Tage bis zur naechsten (settings.backupEvery), 0 = nie erinnern */
export const REMIND = [[14, $t('Nach 2 Wochen')], [30, $t('Nach 1 Monat')], [90, $t('Nach 3 Monaten')], [0, $t('Nie##Erinnerung')]];

/** Abgeschlossene Workouts, die in keiner Sicherung stecken */
export function unsavedWorkouts() {
  const t = db.state.settings.lastBackupAt;
  return db.doneSessions().filter((s) => !t || new Date(s.addedAt || s.endedAt || s.startedAt) > new Date(t)).length;
}

/**
 * Soll die Erinnerung auf der Startseite erscheinen? Erst, wenn wirklich etwas verloren ginge: nach ein paar
 * Workouts, spaeter im gewaehlten Abstand, wenn seit der letzten Sicherung eins dazugekommen ist.
 */
export function backupDue(now = new Date()) {
  const every = Number(db.state.settings.backupEvery ?? 30);
  if (!every) return false;
  const snooze = db.state.settings.backupSnoozeUntil;
  if (snooze && new Date(snooze) > now) return false;
  const days = daysSinceBackup(now), n = unsavedWorkouts();
  return days == null ? n >= FIRST : days >= every && n > 0;
}

/** Der Grund dazu: „Deine 12 Workouts liegen nur auf diesem iPhone.“ */
export function backupReason() {
  const n = unsavedWorkouts();
  const where = /iPhone/.test(navigator.userAgent) ? 'iPhone' : $t('Gerät##Sicherung');
  if (!db.state.settings.lastBackupAt) return $t`Deine ${n} Workouts liegen nur auf diesem ${where}.`;
  return n === 1 ? $t`Dein letztes Workout liegt nur auf diesem ${where}.` : $t`Deine letzten ${n} Workouts liegen nur auf diesem ${where}.`;
}

