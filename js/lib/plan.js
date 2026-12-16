// Wochenplan: Workouts mit festen Wochentagen, zusammen mit den Trainingszeiten des Hauptsports.
//
// Die Tage liegen an der Vorlage selbst: template.days = [0 … 6] (0 = Montag). So kommen sie ohne
// Extra-Aufwand ins Backup und verschwinden mit der Vorlage. Die Sport-Termine stehen weiter in
// settings.sport.schedule (lib/sport.js); der Plan zeigt sie nur mit an.
//
// Bewertung (analyzePlan): dieselbe Rechnung wie die Muskelbalance (lib/balance.js), nur mit den geplanten
// statt den erledigten Saetzen einer Woche. Der Hauptsport zaehlt bei den Saetzen mit, wenn er das laut
// Einstellung soll. Dazu eine Probe der Erholung (lib/muscle-load.js): Die Woche laeuft im Kreis, und fuer
// jede Einheit wird geschaut, welche Muskeln von den Einheiten davor noch ermuedet sind.

import * as db from '../db.js';
import { MUSCLE } from '../data/muscles.js';
import { muscleSets, fatigueAfter, TIRED } from './muscle-load.js';
import { newTally, tallyLoad, tallyWorkout, evaluateTally, volumeNote } from './balance.js';
import { sport, unitMuscleSets, slotMin, toMin, weekdayIdx } from './sport.js';
import { templateMinutes } from './estimate.js';
import { startOfWeek, addDays } from './format.js';

const DAY = 1440, WEEK = 7 * DAY;  // Minuten
const DEFAULT_START = 17 * 60;     // Beginn eines Workouts, solange es keine Erfahrungswerte gibt
const STILL_TIRED = 0.6;           // ab dieser Restermuedung kommt ein Muskel zu frueh wieder dran (etwas ueber TIRED: knappe Faelle nicht melden)
const MIN_LOAD = 3;                // erst ab so vielen Saetzen in der naechsten Einheit zaehlt ein ermuedeter Muskel
const GOOD_MOVE = 0.7;              // ein Vorschlag muss die Ueberschneidungen mindestens auf diesen Anteil senken

// ---------- Tage ----------
/** Wochentage einer Vorlage, aufsteigend (0 = Montag) */
export function planDays(t) {
  const d = t && Array.isArray(t.days) ? t.days : [];
  return [...new Set(d.filter((x) => Number.isInteger(x) && x >= 0 && x <= 6))].sort((a, b) => a - b);
}

/** Workouts an einem Wochentag, in der Reihenfolge der Auswahl */
export const workoutsOn = (day) => db.state.templates.filter((t) => planDays(t).includes(day));

/** Feste Trainingszeiten des Hauptsports an einem Wochentag */
export function sportUnitsOn(day) {
  const sp = sport();
  return ((sp && sp.schedule) || []).filter((s) => s.day === day).sort((a, b) => toMin(a.start) - toMin(b.start));
}

export const hasPlan = () => db.state.templates.some((t) => planDays(t).length);

export async function setDays(id, days) {
  const t = db.template(id);
  if (t) await db.putTemplate({ ...t, days: planDays({ days }) });
}

export async function toggleDay(id, day) {
  const days = planDays(db.template(id));
  await setDays(id, days.includes(day) ? days.filter((d) => d !== day) : [...days, day]);
}

// ---------- Stand dieser Woche ----------
/**
 * Welche geplanten Workouts sind diese Woche erledigt? -> Map „vorlage|tag“ -> Tag, an dem es war.
 * Zuerst zaehlt der geplante Tag selbst. Ein Workout an einem anderen Tag hakt den ersten noch offenen
 * Termin derselben Vorlage ab (nachgeholt oder vorgezogen).
 */
export function weekDone(now = new Date()) {
  const from = startOfWeek(now).getTime(), to = addDays(startOfWeek(now), 7).getTime();
  const byTpl = new Map();
  db.doneSessions().forEach((s) => {
    const d = new Date(s.startedAt);
    if (!s.templateId || d.getTime() < from || d.getTime() >= to) return;
    if (!byTpl.has(s.templateId)) byTpl.set(s.templateId, new Set());
    byTpl.get(s.templateId).add(weekdayIdx(d));
  });
  const out = new Map();
  for (const [id, days] of byTpl) {
    const plan = planDays(db.template(id));
    const open = plan.filter((d) => !days.has(d));
    plan.filter((d) => days.has(d)).forEach((d) => out.set(`${id}|${d}`, d));
    [...days].filter((d) => !plan.includes(d)).forEach((d) => { if (open.length) out.set(`${id}|${open.shift()}`, d); });
  }
  return out;
}

/**
 * Was ist heute dran? -> { items: Workouts heute, open: das erste noch offene oder null,
 * next: { t, day, inDays } das naechste offene nach heute oder null }
 */
export function todayPlan(now = new Date()) {
  const done = weekDone(now);
  const today = weekdayIdx(now);
  const items = workoutsOn(today);
  const open = items.find((t) => !done.has(`${t.id}|${today}`)) || null;
  let next = null;
  for (let i = 1; i <= 7 && !next; i++) {
    const day = (today + i) % 7;
    const thisWeek = today + i < 7; // ab Montag beginnt eine neue Woche, dort ist noch nichts erledigt
    const t = workoutsOn(day).find((x) => !thisWeek || !done.has(`${x.id}|${day}`));
    if (t) next = { t, day, inDays: i };
  }
  return { items, open, next };
}

// ---------- Erholung im Plan ----------
/** Uebliche Startzeit (Minuten ab Mitternacht): Mittelwert der letzten Workouts dieser Vorlage, sonst aller */
function usualStart(t) {
  const min = (s) => { const d = new Date(s.startedAt); return d.getHours() * 60 + d.getMinutes(); };
  const all = db.doneSessions();
  const own = all.filter((s) => s.templateId === t.id).slice(-12);
  const list = (own.length >= 3 ? own : all.slice(-12)).map(min).sort((a, b) => a - b);
  return list.length ? list[Math.floor(list.length / 2)] : DEFAULT_START;
}

const planEntries = (t) => (t.items || []).map((it) => [db.exercise(it.exerciseId), it.sets || 0]);

/** Baustein fuer die Wochenprobe: alles, was sich beim Verschieben auf einen anderen Tag nicht aendert */
const gymBase = (t) => ({ kind: 'gym', t, name: t.name, at: usualStart(t), min: Math.max(20, templateMinutes(t)), load: muscleSets(planEntries(t), { plyo: true }) });
const sportBase = (s, sp) => ({ kind: 'sport', slot: s, name: (s.name || '').trim() || sp.name, at: toMin(s.start), min: slotMin(s), load: unitMuscleSets(s, slotMin(s), sp) });

/** Termine der Woche mit Beginn und Ende; ueberschneiden sich zwei, beginnt der zweite nach dem ersten */
function layOut(list) {
  const ev = list.map((x) => ({ ...x, start: x.day * DAY + x.at })).sort((a, b) => a.start - b.start);
  ev.forEach((e, i) => {
    if (i && e.start < ev[i - 1].end) e.start = ev[i - 1].end;
    e.end = e.start + e.min;
  });
  return ev;
}

/**
 * Wo trifft eine Einheit auf Muskeln, die von den Einheiten davor noch ermuedet sind?
 * -> { list: [{ to, from: [{ e, gapH }], muscles, earlyH }], strain, rest }
 * from: was dazu beitraegt, das Wichtigste zuerst; earlyH: um so viele Stunden kommt die Einheit zu frueh.
 * strain: Gesamtmass aller Ueberschneidungen, rest: Restermuedung insgesamt (zum Vergleichen von Plaenen)
 */
function checkRecovery(list) {
  const ev = layOut(list);
  const out = [];
  let strain = 0, rest = 0;
  ev.forEach((e, ei) => {
    const muscles = [], share = new Map();
    let earlyH = 0;
    for (const m in e.load) {
      if (e.load[m] < MIN_LOAD || !MUSCLE[m]) continue;
      const prev = ev.map((f, fi) => ({ f, gap: (((e.start - f.end) % WEEK) + WEEK) % WEEK / 60, use: fi !== ei && f.load[m] > 0 })).filter((x) => x.use);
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
 * Beste kleine Aenderung gegen die Ueberschneidungen: ein beteiligtes Workout auf einen anderen Tag legen
 * oder den Tag mit einem anderen Workout tauschen. Nur, wenn es deutlich hilft.
 * -> { type: 'move', t, from, to } | { type: 'swap', t, from, t2, to } oder null
 */
function bestMove(list, strain, conflicts) {
  const involved = new Set(conflicts.flatMap((c) => [c.to, ...c.from.map((x) => x.e)]).filter((e) => e.kind === 'gym').map((e) => `${e.t.id}|${e.day}`));
  const gym = list.filter((e) => e.kind === 'gym');
  const has = (t, day) => gym.some((e) => e.t.id === t.id && e.day === day);
  let best = null;
  const test = (change, next, extra) => {
    const { strain: s, rest } = checkRecovery(next);
    const score = s + rest * 0.1 + extra; // bei Gleichstand gewinnt die gleichmaessigere Woche
    if (s <= strain * GOOD_MOVE && (!best || score < best.score - 1e-9)) best = { ...change, score, left: s };
  };
  for (const g of gym) {
    if (!involved.has(`${g.t.id}|${g.day}`)) continue;
    for (let day = 0; day < 7; day++) {
      if (day === g.day || has(g.t, day)) continue;
      const far = Math.min(Math.abs(day - g.day), 7 - Math.abs(day - g.day)) * 0.01;
      const there = gym.filter((e) => e.day === day);
      if (!there.length) {
        const busy = list.some((e) => e.kind === 'sport' && e.day === day) ? 0.12 : 0;
        test({ type: 'move', t: g.t, from: g.day, to: day }, list.map((e) => (e === g ? { ...e, day } : e)), far + busy);
      }
      for (const h of there) {
        if (has(h.t, g.day)) continue;
        test({ type: 'swap', t: g.t, from: g.day, t2: h.t, to: day },
          list.map((e) => (e === g ? { ...e, day } : e === h ? { ...e, day: g.day } : e)), far + 0.05);
      }
    }
  }
  return best;
}

/** Vorgeschlagene Aenderung uebernehmen */
export async function applyMove(mv) {
  const swap = (id, a, b) => setDays(id, [...planDays(db.template(id)).filter((d) => d !== a), b]);
  await swap(mv.t.id, mv.from, mv.to);
  if (mv.type === 'swap') await swap(mv.t2.id, mv.to, mv.from);
}

// ---------- Bewertung ----------
/**
 * Geplante Woche bewerten. Gleicher Aufbau wie analyzeBalance (muscles, pairs, suggestions, notes), dazu
 * conflicts (zu wenig Erholung), move (Vorschlag dagegen), verdict (Kurzurteil), freeDays.
 * Ein Muskel mit tight: true steht im Plan auf „ueberlastet“, weil er ermuedet wieder drankommt.
 */
export function analyzePlan() {
  const sp = sport();
  const tally = newTally();
  const tplFreq = new Map();
  const list = [];
  const busy = new Set();
  for (const t of db.state.templates) {
    const days = planDays(t);
    if (!days.length) continue;
    tplFreq.set(t.id, days.length);
    const entries = planEntries(t);
    const base = gymBase(t);
    days.forEach((day) => { tallyWorkout(tally, entries); list.push({ ...base, day }); busy.add(day); });
  }
  const workouts = list.length;
  for (const s of (sp && sp.schedule) || []) {
    const b = sportBase(s, sp);
    if (sp.countWeek) tallyLoad(tally, b.load);
    list.push({ ...b, day: s.day });
    busy.add(s.day);
  }
  const { list: conflicts, strain } = checkRecovery(list);
  const tight = new Set(conflicts.flatMap((c) => c.muscles.map((m) => m.id)));
  const { muscles, pairs, suggestions } = evaluateTally(tally, 1, { tplFreq, skip: tight });
  muscles.forEach((m) => { m.tight = tight.has(m.id); });
  const vol = workouts ? volumeNote(muscles) : null;
  const res = {
    plan: true, workouts, units: list.length - workouts, freeDays: 7 - busy.size, enough: workouts > 0,
    sportCounts: !!(sp && sp.countWeek && (sp.schedule || []).length),
    muscles, pairs, notes: vol ? [vol] : [], tplFreq,
    suggestions: workouts ? suggestions : [],
    conflicts: workouts ? conflicts : [],
    move: workouts && conflicts.length ? bestMove(list, strain, conflicts) : null,
  };
  res.verdict = workouts ? verdictOf(res) : null;
  return res;
}

/** Zaehlt im Plan als ueberlastet: kommt ermuedet wieder dran oder liegt ueber dem Zielbereich */
export const isOver = (m) => m.tight || m.status === 'high';
/** Farbe eines Muskels in Figur und Liste des Plans */
export const planStatus = (m) => (isOver(m) ? 'high' : m.status);
export const PLAN_LABEL = { low: 'Vernachlässigt', mid: 'Ausbaufähig', ok: 'Im Ziel', high: 'Überlastet' };
export const PLAN_COUNT_LABEL = { low: 'vernachlässigt', mid: 'ausbaufähig', ok: 'im Ziel', high: 'überlastet' };

const N = ['', 'Ein Muskel', 'Zwei Muskeln', 'Drei Muskeln'];
const count = (n) => N[n] || `${n} Muskeln`;

/** Kurzurteil: { level: 'ok' | 'mild' | 'strong', title } */
function verdictOf(res) {
  const low = res.muscles.filter((m) => planStatus(m) === 'low').length;
  const mid = res.muscles.filter((m) => planStatus(m) === 'mid').length;
  const over = res.muscles.filter(isOver).length;
  const tired = res.muscles.some((m) => m.tight);
  const strong = low > 3 || over > 3;
  if (low && over) return { level: strong ? 'strong' : 'mild', title: 'Teils vernachlässigt, teils überlastet' };
  if (low) return { level: strong ? 'strong' : 'mild', title: low === 1 ? 'Ein Muskel kommt zu kurz' : `${count(low)} kommen zu kurz` };
  if (tired) return { level: strong ? 'strong' : 'mild', title: 'Etwas wenig Erholung' };
  if (over) return { level: 'mild', title: 'Stellenweise sehr viel Umfang' };
  if (!mid) return { level: 'ok', title: 'Gut ausgewogen' };
  return { level: 'ok', title: mid <= 6 ? 'Fast ausgewogen' : 'Solide Basis, noch Luft nach oben' };
}

/** Muskelnamen aufzaehlen: „Brust, Trizeps und Waden“; ab mehr als max „… und 2 weitere“ */
export function nameList(names, max = 4) {
  const n = names.length > max ? [...names.slice(0, max - 1), `${names.length - max + 1} weitere`] : names;
  return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} und ${n[n.length - 1]}`;
}
