// Wochenplan: Workouts mit festen Wochentagen, zusammen mit den Trainingszeiten, Spielen und Turnieren des
// Hauptsports.
//
// Es gibt zwei Plaene (mode): 'normal' gilt jede Woche, 'event' in Turnierwochen, sobald man ihn festgelegt
// hat. Die Tage liegen an der Vorlage selbst: template.days bzw. template.eventDays = [0 … 6] (0 = Montag).
// So kommen sie ohne Extra-Aufwand ins Backup und verschwinden mit der Vorlage. Dazu settings.plan:
// { alt: [tage], event: true | false, eventAlt: [tage] }. alt: An diesen Tagen wechseln sich die Workouts
// ab, statt alle dran zu sein (z. B. Lower A/B). Nach einem Wechsel auf einen neuen Plan stehen dort auch since und past,
// siehe adoptPlan() in lib/setup.js.
//
// Wechsel: Dran ist immer das Workout, dessen letztes Mal am laengsten her ist. Fuer spaetere Tage und Wochen
// rechnet weekPlan() vor, als wuerde bis dahin alles nach Plan gemacht. Es wird nichts gespeichert: Macht man
// ein anderes Workout als vorgeschlagen, stimmt die Reihenfolge trotzdem.
//
// Die Sport-Termine stehen in settings.sport.schedule und settings.sportEvents (lib/sport.js). Eine Woche mit
// einem Termin, der week gesetzt hat, ist eine Turnierwoche.
//
// Bewertung (analyzePlan): dieselbe Rechnung wie die Muskelbalance (lib/balance.js), nur mit den geplanten
// statt den erledigten Saetzen. Wechseln sich Workouts ab, zaehlt der Schnitt ueber einen ganzen Durchlauf. Der
// Hauptsport zaehlt bei den Saetzen mit, wenn er das in der Muskelbalance soll. Dazu eine Probe der Erholung
// (lib/muscle-load.js): Der Durchlauf laeuft im Kreis, und fuer jede Einheit wird geschaut, welche Muskeln
// von den Einheiten davor noch ermuedet sind. Fuer Wochen mit Spiel oder Turnier prueft analyzeWeek() nur das.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { MUSCLE } from '../data/muscles.js';
import { muscleSets, sessionMuscleSets, fatigueAfter, TIRED } from './muscle-load.js';
import { newTally, tallyLoad, tallyWorkout, evaluateTally, volumeNote } from './balance.js';
import { sports, sportId, sportOf, sportInBalance, unitMuscleSets, slotMin, toMin, weekdayIdx, entryOn, sportEvents, savedEvents, eventsOn, eventSlot, eventEnd } from './sport.js';
import { sportOn } from './trial.js';
import { applyEdits } from './week-edit.js';
import { templateMinutes } from './estimate.js';
import { listText } from './i18n.js';
import { startOfWeek, addDays, dateKey } from './format.js';

const DAY = 1440, WEEK = 7 * DAY;  // Minuten
const DEFAULT_START = 17 * 60;     // Beginn eines Workouts, solange es keine Erfahrungswerte gibt
const STILL_TIRED = 0.6;           // ab dieser Restermuedung kommt ein Muskel zu frueh wieder dran (etwas ueber TIRED: knappe Faelle nicht melden)
const MIN_LOAD = 3;                // erst ab so vielen Saetzen in der naechsten Einheit zaehlt ein ermuedeter Muskel
const GOOD_MOVE = 0.7;              // ein Vorschlag muss die Ueberschneidungen mindestens auf diesen Anteil senken
const MAX_CYCLE = 6;               // so viele Wochen umfasst ein Durchlauf der Wechsel hoechstens
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

// ---------- Tage ----------
const FIELD = { normal: 'days', event: 'eventDays' };
const ALT = { normal: 'alt', event: 'eventAlt' };
const cleanDays = (d) => [...new Set((Array.isArray(d) ? d : []).filter((x) => Number.isInteger(x) && x >= 0 && x <= 6))].sort((a, b) => a - b);
const planCfg = () => db.state.settings.plan || {};

/** Wochentage einer Vorlage, aufsteigend (0 = Montag) */
export const planDays = (t, mode = 'normal') => cleanDays(t && t[FIELD[mode]]);

/** Workouts an einem Wochentag, in der Reihenfolge der Auswahl */
export const workoutsOn = (day, mode = 'normal') => db.state.templates.filter((t) => planDays(t, mode).includes(day));

/** Wechseln sich die Workouts an diesem Tag ab? (zaehlt erst ab zwei) */
export const isAlt = (day, mode = 'normal') => cleanDays(planCfg()[ALT[mode]]).includes(day);
export async function setAlt(day, on, mode = 'normal') {
  if (isAlt(day, mode) === on) return;
  const days = cleanDays(planCfg()[ALT[mode]]).filter((d) => d !== day);
  await db.saveSettings({ plan: { ...planCfg(), [ALT[mode]]: cleanDays(on ? [...days, day] : days) } });
}

/** Was an einem Wochentag ansteht: je Workout ein Platz, im Wechsel einer fuer alle -> [{ day, ts, alt }] */
export function daySlots(day, mode = 'normal') {
  const ts = workoutsOn(day, mode);
  return ts.length > 1 && isAlt(day, mode) ? [{ day, ts, alt: true }] : ts.map((t) => ({ day, ts: [t], alt: false }));
}

/** Name eines Platzes: „Lower A/B“, sonst „Lower A / Beine“ */
export function slotName(ts) {
  const words = ts.map((t) => t.name.trim().split(/\s+/));
  const base = words[0].slice(0, -1).join(' ');
  const same = ts.length > 1 && base && words.every((w) => w.slice(0, -1).join(' ') === base);
  return same ? `${base} ${words.map((w) => w[w.length - 1]).join('/')}` : ts.map((t) => t.name).join(' / ');
}

/** Feste Trainingszeiten einer oder aller Sportarten, jede mit ihrer sportId */
const sportUnits = (sp = null) => (sp ? [sp] : sports()).flatMap((x) => (x.schedule || []).map((s) => ({ ...s, sportId: sportId(x) })));
/** ... an einem Wochentag */
export function sportUnitsOn(day, sp = null) {
  return sportUnits(sp).filter((s) => s.day === day).sort((a, b) => toMin(a.start) - toMin(b.start));
}

/** Hat man einen eigenen Plan fuer Turnierwochen festgelegt? (er darf auch leer sein) */
export const hasEventPlan = () => planCfg().event === true;
export const hasPlan = () => db.state.templates.some((t) => planDays(t).length || (hasEventPlan() && planDays(t, 'event').length));

export async function setDays(id, days, mode = 'normal') {
  const t = db.template(id);
  if (t) await db.putTemplate({ ...t, [FIELD[mode]]: cleanDays(days) });
}

/**
 * Nach dem Speichern neuer Tage: Kommt an einem Tag ein zweites Workout dazu, wechseln sich die beiden ab. Das
 * ist der uebliche Fall; im Blatt des Tages laesst es sich umstellen.
 */
export async function altNewDays(id, before, after, mode = 'normal') {
  for (const d of after.filter((x) => !before.includes(x))) {
    if (workoutsOn(d, mode).filter((t) => t.id !== id).length === 1) await setAlt(d, true, mode);
  }
}

export async function toggleDay(id, day, mode = 'normal') {
  const before = planDays(db.template(id), mode);
  const after = before.includes(day) ? before.filter((d) => d !== day) : [...before, day];
  await altNewDays(id, before, after, mode);
  await setDays(id, after, mode);
}

/** Plan fuer Turnierwochen anlegen, als Kopie des normalen oder leer */
export async function createEventPlan(copy) {
  for (const t of db.state.templates) {
    const days = copy ? planDays(t) : [];
    if (days.join() !== planDays(t, 'event').join()) await setDays(t.id, days, 'event');
  }
  await db.saveSettings({ plan: { ...planCfg(), event: true, eventAlt: copy ? cleanDays(planCfg().alt) : [] } });
}
/** Plan fuer Turnierwochen loeschen -> Funktion, die ihn zurueckholt */
export async function removeEventPlan() {
  const { eventAlt } = planCfg();
  const days = db.state.templates.map((t) => [t.id, planDays(t, 'event')]).filter(([, d]) => d.length);
  await db.saveSettings({ plan: { ...planCfg(), event: false, eventAlt: [] } });
  for (const t of db.state.templates) if (planDays(t, 'event').length) await setDays(t.id, [], 'event');
  return async () => {
    for (const [id, d] of days) if (db.template(id)) await setDays(id, d, 'event');
    await db.saveSettings({ plan: { ...planCfg(), event: true, eventAlt: eventAlt || [] } });
  };
}

// ---------- Eine bestimmte Woche ----------
/** Spiele und Turniere der Woche ab start */
export function weekEvents(start, list = sportEvents()) {
  const a = dateKey(start), b = dateKey(addDays(start, 6));
  return list.filter((e) => e.date <= b && eventEnd(e) >= a);
}
/** Vergangene Turnierwochen bleiben es auch bei ausgeschaltetem Hauptsport, sonst risse die Streak im Nachhinein */
export const isEventWeek = (start) => weekEvents(start, !sportOn() && start < startOfWeek(new Date()) ? savedEvents() : undefined).some((e) => e.week);
const weekMode = (start) => (hasEventPlan() && isEventWeek(start) ? 'event' : 'normal');

/** Die Tage der Woche, an denen der Plan schon gilt: Ein neuer beginnt mitten in ihr (settings.plan.since, adoptPlan in lib/setup.js) */
function fromDay(start) {
  const { since } = planCfg();
  return since > dateKey(start) && since <= dateKey(addDays(start, 7)) ? ALL_DAYS.filter((d) => dateKey(addDays(start, d)) >= since) : ALL_DAYS;
}
/** Plaetze, die der Plan fuer die Woche ab start vorsieht (auch vergangene Wochen, nach dem heutigen Plan) */
export const plannedSlots = (start) => fromDay(start).flatMap((d) => daySlots(d, weekMode(start)));

/** Aus ts das Workout, dessen letztes Mal am laengsten her ist (nie gemacht zuerst, dann nach der Auswahl) */
const longestAgo = (ts, last) => ts.reduce((a, t) => ((last.get(t.id) || 0) < (last.get(a.id) || 0) ? t : a));

/** Plaetze einer Woche belegen; last (Vorlage -> Zeitpunkt) laeuft dabei mit, als wuerde alles nach Plan gemacht */
function fillWeek(start, now, last) {
  const mode = weekMode(start);
  const slots = applyEdits(plannedSlots(start), start);
  const current = start.getTime() === startOfWeek(now).getTime();
  const today = current ? weekdayIdx(now) : -1;
  if (current) {
    // Erledigte abhaken: zuerst am geplanten Tag selbst, dann der erste noch offene Platz desselben Workouts
    // (nachgeholt oder vorgezogen)
    const seen = new Set();
    const mine = db.doneSessions().filter((s) => s.templateId && new Date(s.startedAt) >= start)
      .map((s) => ({ id: s.templateId, day: weekdayIdx(new Date(s.startedAt)) }))
      .filter((x) => { const k = `${x.id}|${x.day}`; return !seen.has(k) && seen.add(k); });
    const take = (x, same) => {
      const s = slots.find((y) => !y.t && (!same || y.day === x.day) && y.ts.some((t) => t.id === x.id));
      if (s) { s.t = s.ts.find((t) => t.id === x.id); s.done = true; s.on = x.day; }
      return !s;
    };
    mine.filter((x) => take(x, true)).forEach((x) => take(x, false));
  }
  for (const s of slots) {
    if (s.t) continue;
    s.done = false;
    s.t = longestAgo(s.ts, last);
    if (s.day >= today && !s.skip) last.set(s.t.id, addDays(start, s.day).getTime() + 1); // verpasste bleiben dran
  }
  return { start, mode, current, slots };
}

/**
 * Plan einer Woche (diese oder eine spaetere): welche Workouts an welchem Tag, dazu Training, Spiele und
 * Turniere. -> { start, current, mode, eventWeek, events, slots, days: [{ date, slots, units }] }
 * slots: [{ day, ts, alt, t: das Workout, done, on: Tag, an dem es war }]
 * units: [{ s: Einheit (s.event bei Spiel oder Turnier), done, skipped }]
 */
export function weekPlan(week = new Date(), now = new Date()) {
  const last = new Map();
  db.doneSessions().forEach((s) => { if (s.templateId) last.set(s.templateId, Math.max(last.get(s.templateId) || 0, new Date(s.startedAt).getTime())); });
  const target = startOfWeek(week);
  let start = startOfWeek(now);
  let w = fillWeek(start, now, last);
  while (start < target) { start = addDays(start, 7); w = fillWeek(start, now, last); }
  w.events = weekEvents(start);
  w.eventWeek = isEventWeek(start);
  w.days = ALL_DAYS.map((day) => {
    const date = addDays(start, day), key = dateKey(date);
    const units = sports().flatMap((sp) => {
      const e = entryOn(key, sp), evs = eventsOn(key, sp);
      return (evs.length ? evs.map((x) => eventSlot(x, key)) : sportUnitsOn(day, sp)).map((s) => ({ s, done: !!e && e.status === 'done', skipped: !!e && e.status === 'skipped' }));
    }).sort((a, b) => toMin(a.s.start) - toMin(b.s.start));
    return { date, slots: w.slots.filter((s) => s.day === day), units };
  });
  return w;
}

/**
 * Was ist heute dran? -> { items: Plaetze heute, open: das erste noch offene Workout oder null, events: Spiele
 * und Turniere heute, next: { t, date, inDays } das naechste offene nach heute (bis zwei Wochen) oder null }
 */
export function todayPlan(now = new Date()) {
  const today = weekdayIdx(now);
  const weeks = [weekPlan(now, now)];
  const items = weeks[0].days[today].slots;
  let next = null;
  for (let i = 1; i <= 14 && !next; i++) {
    const n = Math.floor((today + i) / 7);
    if (!weeks[n]) weeks[n] = weekPlan(addDays(now, 7 * n), now);
    const d = weeks[n].days[(today + i) % 7];
    const s = d.slots.find((x) => !x.done && !x.skip);
    if (s) next = { t: s.t, date: d.date, inDays: i };
  }
  return { items, open: (items.find((s) => !s.done && !s.skip) || {}).t || null, events: eventsOn(dateKey(now)), next };
}

// ---------- Erholung im Plan ----------
/** Uebliche Startzeit (Minuten ab Mitternacht): Mittelwert der letzten Workouts dieser Vorlage, sonst aller */
export function usualStart(t) {
  const min = (s) => { const d = new Date(s.startedAt); return d.getHours() * 60 + d.getMinutes(); };
  const all = db.doneSessions();
  const own = all.filter((s) => t && s.templateId === t.id).slice(-12);
  const list = (own.length >= 3 ? own : all.slice(-12)).map(min).sort((a, b) => a - b);
  return list.length ? list[Math.floor(list.length / 2)] : DEFAULT_START;
}

export const planEntries = (t) => (t.items || []).map((it) => [db.exercise(it.exerciseId), it.sets || 0]);

/** Baustein fuer die Wochenprobe: alles, was sich beim Verschieben auf einen anderen Tag nicht aendert */
export const gymBase = (t) => ({ kind: 'gym', name: t.name, at: usualStart(t), min: Math.max(20, templateMinutes(t)), load: muscleSets(planEntries(t), { plyo: true }) });
export const sportBase = (s) => ({ kind: s.event ? 'event' : 'sport', event: s.event || null, name: (s.name || '').trim() || sportOf(s).name, at: toMin(s.start), min: slotMin(s), load: unitMuscleSets(s, slotMin(s)) });

/**
 * Termine mit Beginn und Ende; ueberschneiden sich zwei, beginnt der zweite nach dem ersten.
 * week: Nummer der Woche im Durchlauf (0 = erste)
 */
function layOut(list) {
  const ev = list.map((x) => ({ ...x, start: (x.week * 7 + x.day) * DAY + x.at })).sort((a, b) => a.start - b.start);
  ev.forEach((e, i) => {
    if (i && e.start < ev[i - 1].end) e.start = ev[i - 1].end;
    e.end = e.start + e.min;
  });
  return ev;
}

/**
 * Wo trifft eine Einheit auf Muskeln, die von den Einheiten davor noch ermuedet sind?
 * -> { list: [{ to, from: [{ e, gapH }], muscles, earlyH }], strain, rest }
 * loop: Laenge des Durchlaufs in Wochen, danach geht es von vorn los (0 = laeuft nicht im Kreis)
 * from: was dazu beitraegt, das Wichtigste zuerst; earlyH: um so viele Stunden kommt die Einheit zu frueh.
 * strain: Gesamtmass aller Ueberschneidungen, rest: Restermuedung insgesamt (zum Vergleichen von Plaenen)
 */
export function checkRecovery(list, loop) {
  const ev = layOut(list);
  const len = WEEK * loop;
  const out = [];
  let strain = 0, rest = 0;
  ev.forEach((e) => {
    // Alles aus den sieben Tagen davor; was laenger her ist, spuert man nicht mehr
    const before = ev.filter((f) => f !== e).map((f) => ({ f, gap: (loop ? (((e.start - f.end) % len) + len) % len : e.start - f.end) / 60 })).filter((x) => x.gap >= 0 && x.gap < 168);
    const muscles = [], share = new Map();
    let earlyH = 0;
    for (const m in e.load) {
      if (e.load[m] < MIN_LOAD || !MUSCLE[m]) continue;
      const prev = before.filter((x) => x.f.load[m] > 0);
      const at = (h) => prev.reduce((a, x) => a + fatigueAfter(MUSCLE[m], x.f.load[m], x.gap + h), 0);
      const sum = at(0);
      rest += Math.min(1, sum);
      if (sum < STILL_TIRED) continue;
      strain += Math.min(1, sum) - TIRED + 0.25;
      muscles.push({ id: m, name: MUSCLE[m].name, fatigue: Math.min(1, sum) });
      prev.forEach((x) => {
        const r = fatigueAfter(MUSCLE[m], x.f.load[m], x.gap) / sum;
        if (r > 0.2) share.set(x.f, { e: x.f, gapH: x.gap, r: ((share.get(x.f) || {}).r || 0) + r });
      });
      let h = 0;
      while (h < 120 && at(h) >= TIRED) h += 1;
      earlyH = Math.max(earlyH, h);
    }
    if (!muscles.length) return;
    muscles.sort((a, b) => b.fatigue - a.fatigue);
    out.push({ to: e, from: [...share.values()].sort((a, b) => b.r - a.r), muscles, earlyH });
  });
  out.sort((a, b) => b.earlyH - a.earlyH || b.muscles.length - a.muscles.length);
  return { list: out, strain, rest };
}

/**
 * Kommt in diesen Workouts (Vorlagen mit days, die nicht gespeichert sein muessen) ein Muskel zu frueh wieder dran?
 * Nur die Workouts selbst, ohne Hauptsport -> { conflicts, strain, rest } wie checkRecovery
 */
export function planRecovery(list) {
  const { list: conflicts, strain, rest } = checkRecovery(list.flatMap((t) => { const b = gymBase(t); return planDays(t).map((day) => ({ ...b, day, week: 0 })); }), 1);
  return { conflicts, strain, rest };
}

/**
 * Beste kleine Aenderung gegen die Ueberschneidungen: einen beteiligten Platz (ein Workout oder einen Wechsel)
 * auf einen anderen Tag legen oder den Tag mit einem anderen tauschen. Nur, wenn es deutlich hilft.
 * -> { type: 'move', a: platz, from, to } | { type: 'swap', a, from, b: platz, to } oder null
 */
function bestMove(list, loop, strain, conflicts) {
  const involved = new Set(conflicts.flatMap((c) => [c.to, ...c.from.map((x) => x.e)]).map((e) => e.slot).filter(Boolean));
  const gym = [...new Set(list.map((e) => e.slot).filter(Boolean))];
  const on = (day) => gym.filter((s) => s.day === day);
  const has = (slot, day) => on(day).some((s) => s.ts.some((t) => slot.ts.includes(t)));
  let best = null;
  const test = (change, next, extra) => {
    const { strain: s, rest } = checkRecovery(next, loop);
    const score = s + rest * 0.1 + extra; // bei Gleichstand gewinnt die gleichmaessigere Woche
    if (s <= strain * GOOD_MOVE && (!best || score < best.score - 1e-9)) best = { ...change, score, left: s };
  };
  for (const g of gym) {
    if (!involved.has(g)) continue;
    for (const day of ALL_DAYS) {
      if (day === g.day || has(g, day)) continue;
      const far = Math.min(Math.abs(day - g.day), 7 - Math.abs(day - g.day)) * 0.01;
      const there = on(day);
      if (!there.length) {
        const busy = list.some((e) => e.kind === 'sport' && e.day === day) ? 0.12 : 0;
        test({ type: 'move', a: g, from: g.day, to: day }, list.map((e) => (e.slot === g ? { ...e, day } : e)), far + busy);
      }
      for (const h of there) {
        // Ein Wechsel fuellt seinen Tag allein
        if (has(h, g.day) || ((g.alt || h.alt) && (there.length > 1 || on(g.day).length > 1))) continue;
        test({ type: 'swap', a: g, from: g.day, b: h, to: day },
          list.map((e) => (e.slot === g ? { ...e, day } : e.slot === h ? { ...e, day: g.day } : e)), far + 0.05);
      }
    }
  }
  return best;
}

/** Vorgeschlagene Aenderung uebernehmen */
export async function applyMove(mv) {
  const put = async (slot, from, to) => {
    for (const t of slot.ts) await setDays(t.id, [...planDays(db.template(t.id)).filter((d) => d !== from), to]);
    await setAlt(to, slot.alt);
  };
  await put(mv.a, mv.from, mv.to);
  if (mv.type === 'swap') await put(mv.b, mv.to, mv.from);
}

// ---------- Bewertung ----------
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/**
 * Ein ganzer Durchlauf des normalen Plans: so viele Wochen, bis jeder Wechsel einmal herum ist.
 * -> { weeks, slots, entries: [{ slot, t, week }] }
 */
export function planCycle() {
  const slots = ALL_DAYS.flatMap((d) => daySlots(d));
  const weeks = Math.min(MAX_CYCLE, slots.reduce((n, s) => (n * s.ts.length) / gcd(n, s.ts.length), 1));
  const last = new Map();
  const entries = [];
  let n = 0;
  for (let w = -weeks; w < weeks; w++) { // ein Durchlauf Anlauf, der zweite zaehlt
    for (const slot of slots) {
      const t = longestAgo(slot.ts, last);
      last.set(t.id, ++n);
      if (w >= 0) entries.push({ slot, t, week: w });
    }
  }
  return { weeks, slots, entries };
}

/**
 * Normalen Plan bewerten. Gleicher Aufbau wie analyzeBalance (muscles, pairs, suggestions, notes), dazu
 * conflicts (zu wenig Erholung), move (Vorschlag dagegen), verdict (Kurzurteil), freeDays.
 * Ein Muskel mit tight: true steht im Plan auf „ueberlastet“, weil er ermuedet wieder drankommt.
 */
export function analyzePlan() {
  const tally = newTally();
  const tplFreq = new Map();
  const list = [];
  const { weeks, slots, entries } = planCycle();
  const base = new Map();
  for (const { slot, t, week } of entries) {
    if (!base.has(t.id)) base.set(t.id, gymBase(t));
    tplFreq.set(t.id, (tplFreq.get(t.id) || 0) + 1 / weeks);
    tallyWorkout(tally, planEntries(t));
    list.push({ ...base.get(t.id), slot, day: slot.day, week });
  }
  const workouts = slots.length;
  const units = sportUnits();
  const counted = units.filter((s) => sportInBalance(sportOf(s)));
  for (const s of units) {
    const b = sportBase(s);
    for (let week = 0; week < weeks; week++) {
      if (counted.includes(s)) tallyLoad(tally, b.load);
      list.push({ ...b, day: s.day, week });
    }
  }
  const { list: all, strain } = checkRecovery(list, weeks);
  const conflicts = oncePerDay(all);
  const tight = new Set(conflicts.flatMap((c) => c.muscles.map((m) => m.id)));
  const { muscles, pairs, suggestions } = evaluateTally(tally, weeks, { tplFreq, skip: tight });
  muscles.forEach((m) => { m.tight = tight.has(m.id); });
  const vol = workouts ? volumeNote(muscles) : null;
  const res = {
    plan: true, workouts, weeks, enough: workouts > 0,
    units: counted,
    muscles, pairs, notes: vol ? [vol] : [], tplFreq,
    suggestions: workouts ? suggestions : [],
    conflicts: workouts ? conflicts : [],
    move: workouts && conflicts.length ? bestMove(list, weeks, strain, conflicts) : null,
  };
  res.verdict = workouts ? verdictOf(res) : null;
  return res;
}

/** Im Durchlauf mehrfach: dieselbe Einheit am selben Wochentag nur einmal nennen, mit dem staerksten Fall */
function oncePerDay(conflicts) {
  const seen = new Set();
  return conflicts.filter((c) => { const k = `${c.to.name}|${c.to.day}`; return !seen.has(k) && seen.add(k); });
}

/**
 * Woche mit Spiel oder Turnier pruefen: Ist man dafuer erholt? Saetze zu zaehlen waere hier irrefuehrend, denn
 * man trainiert absichtlich weniger. Die Woche davor zaehlt mit, im Kreis laeuft hier nichts.
 * -> { events: noch kommende Termine [einheit], tired: [konflikt] davor, conflicts: [konflikt] alle }
 */
export function analyzeWeek(wp, now = new Date()) {
  const today = wp.current ? weekdayIdx(now) : 0;
  const events = wp.days.slice(today).flatMap((d) => d.units.map((u) => u.s)).filter((s) => s.event && s.first);
  if (!events.length) return { events, tired: [], conflicts: [] };
  const list = [];
  const add = (slots, units, week) => {
    slots.filter((s) => s.done || (!s.skip && (week === 0 || s.day >= today))) // Verpasstes macht nicht muede
      .forEach((s) => list.push({ ...gymBase(s.t), day: s.done ? s.on : s.day, week }));
    units.forEach((s) => list.push({ ...sportBase(s), first: s.first, day: s.day, week }));
  };
  add(wp.slots, wp.days.flatMap((d) => d.units.filter((u) => !u.skipped).map((u) => u.s)), 1);
  const prev = addDays(wp.start, -7);
  if (wp.current) {
    // Letzte Woche so, wie sie war
    list.push(...db.doneSessions().filter((s) => { const d = new Date(s.startedAt); return d >= prev && d < wp.start; }).map((s) => {
      const d = new Date(s.startedAt);
      return { kind: 'gym', name: s.name, at: d.getHours() * 60 + d.getMinutes(), min: 60, load: sessionMuscleSets(s, { plyo: true }), day: weekdayIdx(d), week: 0 };
    }));
  } else {
    const p = weekPlan(prev, now);
    add(p.slots, p.days.flatMap((d) => d.units.map((u) => u.s)), 0);
  }
  const conflicts = checkRecovery(list, 0).list
    .filter((c) => c.to.week === 1 && c.to.day >= today && !(c.to.event && !c.to.first)); // am zweiten Turniertag ist man immer muede
  return { events, tired: conflicts.filter((c) => c.to.event), conflicts };
}

/** Zaehlt im Plan als ueberlastet: kommt ermuedet wieder dran oder hat zu viele Saetze */
export const isOver = (m) => m.tight || m.status === 'high';
/** Farbe eines Muskels in Figur und Liste des Plans */
export const planStatus = (m) => (isOver(m) ? 'high' : m.status);

const N = ['', $t('Ein Muskel'), $t('Zwei Muskeln'), $t('Drei Muskeln')];
const count = (n) => N[n] || $t`${n} Muskeln`;

/** Kurzurteil: { level: 'ok' | 'mild' | 'strong', title } */
function verdictOf(res) {
  const low = res.muscles.filter((m) => planStatus(m) === 'low').length;
  const mid = res.muscles.filter((m) => planStatus(m) === 'mid').length;
  const over = res.muscles.filter(isOver).length;
  const tired = res.muscles.some((m) => m.tight);
  const strong = low > 3 || over > 3;
  if (low && over) return { level: strong ? 'strong' : 'mild', title: $t('Teils vernachlässigt, teils überlastet') };
  if (low) return { level: strong ? 'strong' : 'mild', title: low === 1 ? $t('Ein Muskel kommt zu kurz') : $t`${count(low)} kommen zu kurz` };
  if (tired) return { level: strong ? 'strong' : 'mild', title: $t('Etwas wenig Erholung') };
  if (over) return { level: 'mild', title: $t('Stellenweise sehr viel Umfang') };
  if (!mid) return { level: 'ok', title: $t('Gut ausgewogen') };
  return { level: 'ok', title: mid <= 6 ? $t('Fast ausgewogen') : $t('Solide Basis, noch Luft nach oben') };
}

/** Muskelnamen aufzaehlen: „Brust, Trizeps und Waden“; ab mehr als max „… und 2 weitere“ */
export function nameList(names, max = 4) {
  const n = names.length > max ? [...names.slice(0, max - 1), $t`${names.length - max + 1} weitere##Liste`] : names;
  return listText(n);
}
