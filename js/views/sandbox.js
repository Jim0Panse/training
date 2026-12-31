// Beispieldaten (#/testbereich/daten, aus dem Testbereich, views/lab.js): Funktionen ausprobieren, die Daten brauchen, ohne die
// echten anzufassen. Die App oeffnet dann eine eigene Datenbank (db.inSandbox). Ein Tipp im Testbereich
// oeffnet sie, ein Tipp auf „Verlassen“ schliesst sie, beides ohne Rueckfrage. Wechseln laedt die App neu.
// Dass sie offen sind, steht nur in den Einstellungen und im Testbereich, sonst sieht alles aus wie in der echten App.
// Voreinstellungen ersetzen jeweils alle Testdaten:
// - „Viel trainiert“: 12 Wochen Workouts und Gewicht (dev/testdata.js), Badminton mit Trainingszeiten und
//   Trainings, Wochenplan, ein Turnier in elf Tagen (Statistik, Diagramme, Erholung, Balance, Kalender)
// - „Letztes Workout der Woche“: Plan bis heute erledigt, das heutige Workout laeuft mit einem offenen Satz
//   („Letzter Satz“). Wer es beendet, sieht den gewaehlten Meilenstein und danach „Woche geschafft“.
// - „Zyklus“: wie „Viel trainiert“, dazu sieben Zyklen mit Tagesform (lib/cycle.js)
// - „Wie neu installiert“: nur die vorgespeicherten Uebungen und Workouts (leere Zustaende)
// Dazu der Abschnitt „Erster Start“: Umfrage, Rundgang und die Feier nach dem ersten Workout, zusammen und einzeln
// (STARTS). „Nur Umfrage“ und „Nur Rundgang“ laufen mit den Testdaten, die gerade da sind.
// Dazu die Jahreszeit des Faultiers (gilt nur hier). Verlassen loescht alle Testdaten und laedt die echten.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { sloth, SEASONS, setSeasonOverride } from '../components/sloth.js';
import { newSession, sessionWarmup, closeSession } from '../lib/workout.js';
import { weekdayIdx } from '../lib/sport.js';
import { SPORT_PRESETS, sportFromPreset } from '../data/sports.js';
import { dateKey, addDays, startOfWeek, startOfDay } from '../lib/format.js';
import { on, esc, uid, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { startTour } from '../components/tour.js';
import { savePlanDays, applyStarter } from '../lib/setup.js';
import { markFresh } from './summary.js';

export const SEASON_KEY = 'training-sandbox-season';
const MILESTONES = [10, 25, 50, 100];
let milestone = 10;

/** Im Testbereich: die gemerkte Jahreszeit des Faultiers anwenden (app.js beim Start) */
export function applySandboxSeason() {
  if (!db.inSandbox) return;
  try { setSeasonOverride(localStorage.getItem(SEASON_KEY) || ''); } catch (e) { /* egal */ }
}

// ---------- Wechseln ----------
/** Neu laden mit frischem Stapel: Start unten, darueber die Einstellungen, der Testbereich und ggf. die Beispieldaten */
function restart(...pages) {
  const hash = pages[pages.length - 1];
  try {
    sessionStorage.setItem('training-stack', JSON.stringify(['#/start', ...pages].map((h) => ({ hash: h, scroll: 0 }))));
    sessionStorage.removeItem('training-reopen'); // gehoert zu einem Workout der anderen Datenbank
  } catch (e) { /* egal */ }
  history.replaceState(null, '', hash);
  location.reload();
}

/** Beispieldaten oeffnen (Testbereich) */
export async function enter() {
  await db.flushAll();
  localStorage.setItem(db.SANDBOX_KEY, '1');
  restart('#/einstellungen', '#/testbereich', '#/testbereich/daten');
}

async function leave() {
  await db.flushAll();
  db.closeDB();
  indexedDB.deleteDatabase(db.localKey('training-safety')); // lib/safety-copy.js
  // Blockiert ein anderer offener Tab, laeuft das Loeschen weiter, sobald er schliesst
  await new Promise((resolve) => {
    const r = indexedDB.deleteDatabase(db.SANDBOX_DB);
    r.onsuccess = r.onerror = r.onblocked = () => resolve();
    setTimeout(resolve, 1500);
  });
  [db.SANDBOX_KEY, SEASON_KEY, db.localKey('training-week-done')].forEach((k) => localStorage.removeItem(k));
  restart('#/einstellungen', '#/testbereich');
}

// ---------- Voreinstellungen ----------
async function reset() {
  await db.wipeAll();
  localStorage.removeItem(db.localKey('training-week-done')); // der Haken von „Woche geschafft“ zeichnet sich wieder
}

/** Wochentage der Vorlagen festlegen: { id: [tage] }, alle anderen ohne */
async function setPlanDays(map) {
  db.state.templates.forEach((t) => { t.days = map[t.id] || []; t.eventDays = []; });
  await db.putTemplates(db.state.templates);
}
const at = (day, h, m = 0) => { const d = new Date(day); d.setHours(h, m, 0, 0); return d; };

async function presetBusy() {
  await reset();
  const { generateTestData } = await import('../dev/testdata.js');
  await applyStarter({ goals: ['muskeln'], level: 'geuebt', gear: 'studio', days: [0, 2, 4, 5] }, true);
  await generateTestData({ weeks: 12 });
  // Badminton Di und Do, meistens hingegangen; dazu ein Turnier in elf Tagen
  const p = SPORT_PRESETS.find((x) => x.id === 'badminton') || SPORT_PRESETS[0];
  const schedule = [
    { id: uid(), day: 1, start: '19:00', end: '21:00', name: $t('Vereinstraining') },
    { id: uid(), day: 3, start: '19:30', end: '21:30', name: $t('Freies Spielen') },
  ];
  const now = new Date(), log = [];
  for (let d = addDays(startOfDay(now), -84); d < now; d = addDays(d, 1)) {
    const s = schedule.find((x) => x.day === weekdayIdx(d));
    if (!s || at(d, 21, 30) > now) continue;
    log.push({ id: uid(), date: dateKey(d), start: s.start, min: 120, status: Math.random() < 0.85 ? 'done' : 'skipped', slotId: s.id });
  }
  const event = { id: uid(), kind: 'turnier', name: $t('Bezirksrangliste'), place: $t('Sporthalle Nord'), date: dateKey(addDays(startOfDay(now), 11)), days: 1, start: '09:00', end: '17:00', week: true };
  await db.saveSettings({ sport: { ...sportFromPreset(p), schedule }, sportLog: log, sportEvents: [event] });
}

/** Wie „Viel trainiert“, dazu sieben Zyklen mit Tagesform; die naechste Periode steht kurz bevor */
async function presetCycle() {
  await presetBusy();
  const { cycleTestData } = await import('../dev/testdata.js');
  await db.saveSettings({ sex: 'w', ...cycleTestData() });
}

/** Alle Zeiten einer Session um ms verschieben */
function shift(s, ms) {
  const mv = (iso) => (iso ? new Date(new Date(iso).getTime() + ms).toISOString() : iso);
  s.startedAt = mv(s.startedAt);
  s.endedAt = mv(s.endedAt);
  s.items.forEach((it) => it.sets.forEach((x) => { x.doneAt = mv(x.doneAt); }));
}

/** count: das heutige wird das wievielte Workout? Beim ersten gibt es davor keines, auch nicht in dieser Woche */
async function presetLast(count) {
  await reset();
  const { makeSession } = await import('../dev/testdata.js');
  const now = new Date(), today = weekdayIdx(now), monday = startOfWeek(now);
  const tpls = db.state.templates;
  // Diese Woche: bis zu drei Plantage bis heute, je ein anderes Workout
  const days = count === 1 ? [today] : [...new Set([today - 4, today - 2, today].filter((d) => d >= 0))];
  await setPlanDays(Object.fromEntries(days.map((d, i) => [tpls[i % tpls.length].id, [d]])));
  const kgOf = new Map();
  const sessions = [];
  const past = days.slice(0, -1);
  // Davor so viele Workouts (drei je Woche), dass das heutige das count. wird
  const older = Math.max(0, count - 1 - past.length);
  const dates = [];
  for (let w = 1; dates.length < older; w++) [4, 2, 0].forEach((d) => { if (dates.length < older) dates.push(addDays(monday, d - 7 * w)); });
  dates.reverse().forEach((d, i) => sessions.push(makeSession(tpls[i % tpls.length], at(d, 18, 10), kgOf)));
  past.forEach((d, i) => sessions.push(makeSession(tpls[i % tpls.length], at(addDays(monday, d), 18, 10), kgOf)));
  sessions.forEach((s) => { delete s.dev; });
  await db.bulkPut({ sessions });

  // Heute: das geplante Workout laeuft, alles abgehakt bis auf den letzten Arbeitssatz
  const t = tpls[(days.length - 1) % tpls.length];
  const done = makeSession(t, now, kgOf);
  const s = newSession(t);
  s.items = done.items;
  const lastDone = Math.max(...s.items.flatMap((it) => it.sets.map((x) => new Date(x.doneAt).getTime())));
  s.startedAt = now.toISOString();
  shift(s, now.getTime() - 2 * 60e3 - lastDone); // letzter Haken vor zwei Minuten
  // Kurz nach Mitternacht begaenne es sonst gestern: dann auf die Zeit seit Mitternacht zusammenschieben
  const day0 = startOfDay(now).getTime() + 60e3;
  const a = new Date(s.startedAt).getTime();
  if (a < day0) {
    const b = Math.max(day0 + 60e3, now.getTime() - 60e3), k = (b - day0) / (now.getTime() - 2 * 60e3 - a);
    const squeeze = (iso) => (iso ? new Date(day0 + (new Date(iso).getTime() - a) * k).toISOString() : iso);
    s.startedAt = squeeze(s.startedAt);
    s.items.forEach((it) => it.sets.forEach((x) => { x.doneAt = squeeze(x.doneAt); }));
  }
  const lastItem = s.items[s.items.length - 1];
  const open = lastItem.sets[lastItem.sets.length - 1];
  Object.assign(open, { kg: null, reps: null, seconds: null, km: null, done: false, doneAt: null });
  const w = sessionWarmup(t);
  s.warmup = w ? { ...w, rows: w.rows.map((r) => ({ ...r, done: true })), open: false } : null;
  await db.putSession(s);
  // Erstes Workout: drei Trainingstage planen, einer davon heute, damit die Streak etwas zu zaehlen hat
  if (count === 1) await savePlanDays([today, (today + 2) % 7, (today + 4) % 7]);
  return s;
}

async function presetFresh() {
  await reset();
}

// ---------- Erster Start ----------
/** Wie direkt nach dem Installieren: leere App, die Umfrage beginnt, danach der Rundgang */
async function startAll() {
  await reset();
  await startSurvey();
}
async function startSurvey() {
  await db.saveSettings({ onboarding: 'survey' });
  navigate('#/einrichtung');
}
/** Das erste Workout ist schon beendet: gleich zur Feier */
async function startCheer() {
  const s = await presetLast(1);
  const last = s.items[s.items.length - 1].sets;
  const model = last[last.length - 2] || last[0];
  Object.assign(last[last.length - 1], { kg: model.kg, reps: model.reps, seconds: model.seconds, km: model.km, done: true, doneAt: new Date().toISOString() });
  closeSession(s);
  await db.putSession(s);
  markFresh(s.id);
  navigate(`#/zusammenfassung/${s.id}`);
}

const STARTS = [
  { id: 'all', icon: 'phone', title: $t('Kompletter erster Start'), sub: $t('Leere App, erst die Umfrage, dann der Rundgang'), run: startAll },
  { id: 'survey', icon: 'list', title: $t('Nur Umfrage'), sub: $t('Mit den jetzigen Testdaten'), run: startSurvey },
  { id: 'tour', icon: 'play', title: $t('Nur Rundgang'), sub: $t('Mit den jetzigen Testdaten'), run: () => { startTour(); } },
  { id: 'first', icon: 'dumbbell', title: $t('Erstes Workout'), sub: $t('Läuft schon, nur noch ein Satz ist offen'), run: async () => { await presetLast(1); navigate('#/workout'); } },
  { id: 'cheer', icon: 'trophy', title: $t('Feier des ersten Workouts'), sub: $t('Sofort ansehen, ohne ein Workout zu beenden'), run: startCheer },
];

const PRESETS = [
  { id: 'busy', icon: 'chart', title: $t('Viel trainiert'), sub: $t('12 Wochen Workouts, Gewicht und Badminton, ein Turnier in elf Tagen'), run: presetBusy },
  { id: 'last', icon: 'flame', title: $t('Letztes Workout der Woche'), sub: $t('Das heutige Workout läuft, nur noch ein Satz ist offen'), run: () => presetLast(milestone), milestone: true },
  { id: 'cycle', icon: 'drop', title: $t('Zyklus'), sub: $t('Viel trainiert, dazu sieben Zyklen mit Tagesform'), run: presetCycle },
  { id: 'fresh', icon: 'grid', title: $t('Wie neu installiert'), sub: $t('Nur die vorgespeicherten Übungen und Workouts'), run: presetFresh },
];



// ---------- Seite ----------
function insideHTML() {
  let season = '';
  try { season = localStorage.getItem(SEASON_KEY) || ''; } catch (e) { /* egal */ }
  return `
    <p class="field-hint set-hint sb-lead">${$t('Du siehst Beispieldaten. Eine Voreinstellung ersetzt alle Testdaten.')}</p>
    <h2 class="section-title">${$t('Voreinstellungen')}</h2>
    <div class="list">
      ${PRESETS.map((p) => `<button class="row" type="button" data-preset="${p.id}"><span class="icon-disc sm">${icon(p.icon)}</span>
        <span class="grow"><span class="row-title">${esc(p.title)}</span><span class="row-sub">${esc(p.sub)}</span></span>${icon('chevronRight', 'chev')}</button>`).join('')}
    </div>
    <div class="card set-card mt-12">
      <div class="set-label">${$t('Das heutige Workout wird das')}</div>
      <div class="seg sm mt-8" role="tablist" aria-label="${$t('Meilenstein')}">
        ${MILESTONES.map((m) => `<button type="button" data-ms="${m}" class="${m === milestone ? 'on' : ''}" role="tab" aria-selected="${m === milestone}">${$t`${m}.##Nummer`}</button>`).join('')}
      </div>
      <p class="field-hint mt-8">${$t('Gilt für „Letztes Workout der Woche“.')}</p>
    </div>

    <h2 class="section-title">${$t('Erster Start')}</h2>
    <div class="list">
      ${STARTS.map((p) => `<button class="row" type="button" data-first-start="${p.id}"><span class="icon-disc sm">${icon(p.icon)}</span>
        <span class="grow"><span class="row-title">${esc(p.title)}</span><span class="row-sub">${esc(p.sub)}</span></span>${icon('chevronRight', 'chev')}</button>`).join('')}
    </div>
    <p class="field-hint set-hint">${$t('„Kompletter erster Start“, „Erstes Workout“ und die Feier ersetzen die Testdaten.')}</p>

    <h2 class="section-title">${$t('Faultier')}</h2>
    <div class="card set-card">
      <div class="sb-season" role="group" aria-label="${$t('Jahreszeit')}">
        ${SEASONS.map(([k, l]) => `<button type="button" data-season="${k}" class="${k === season ? 'on' : ''}" aria-pressed="${k === season}">${esc(l)}</button>`).join('')}
      </div>
      <div class="sb-sloths">${sloth('sit')}${sloth('lift', { quotes: 'motivate' })}${sloth('sleep')}</div>
    </div>

    <button class="btn btn-danger mt-24" type="button" data-leave>${$t`${icon('close')}Beispieldaten verlassen`}</button>
    <p class="field-hint center mt-8">${$t('Löscht alle Testdaten und öffnet wieder deine eigenen.')}</p>`;
}

export function render(root) {
  if (!db.inSandbox) { enter(); return undefined; } // Adresse direkt aufgerufen: gleich hinein
  root.classList.add('has-topbar');
  let busy = false;
  const draw = () => {
    root.innerHTML = `${topbar({ title: $t('Beispieldaten'), back: '#/testbereich' })}${insideHTML()}`;
  };
  draw();

  const offs = [
    on(root, 'click', '[data-leave]', () => { if (!busy) { busy = true; leave(); } }),
    on(root, 'click', '[data-preset]', async (e, b) => {
      const p = PRESETS.find((x) => x.id === b.dataset.preset);
      if (!p || busy) return;
      busy = true;
      b.classList.add('busy');
      try {
        await p.run();
        toast($t`„${p.title}“ geladen`);
        navigate('#/start');
      } catch (err) {
        console.error(err);
        toast($t('Hat nicht geklappt'));
      } finally { busy = false; b.classList.remove('busy'); }
    }),
    on(root, 'click', '[data-first-start]', async (e, b) => {
      const p = STARTS.find((x) => x.id === b.dataset.firstStart);
      if (!p || busy) return;
      busy = true;
      b.classList.add('busy');
      try { await p.run(); } catch (err) {
        console.error(err);
        toast($t('Hat nicht geklappt'));
      } finally { busy = false; b.classList.remove('busy'); }
    }),
    on(root, 'click', '[data-ms]', (e, b) => {
      milestone = Number(b.dataset.ms);
      root.querySelectorAll('[data-ms]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', String(x === b)); });
    }),
    on(root, 'click', '[data-season]', (e, b) => {
      const v = b.dataset.season;
      try { if (v) localStorage.setItem(SEASON_KEY, v); else localStorage.removeItem(SEASON_KEY); } catch (err) { /* egal */ }
      setSeasonOverride(v);
      const y = window.scrollY;
      draw();
      window.scrollTo(0, y);
    }),
  ];
  return () => offs.forEach((f) => f());
}
