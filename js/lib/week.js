// Die Woche, wie sie wirklich ist (Teil von „Plan, Sport und Balance“, lib/trial.js). lib/plan.js kennt nur, was geplant ist; hier
// steht jede Einheit an dem Tag, an dem sie war. Was an einem anderen Tag geplant war, bleibt dort als Schatten stehen
// („schon am Mo gemacht“). Dazu die Fragen, die daraus folgen: Welcher Tag passt noch (fitDays), was ist heute dran
// (todayState), was sollte man in dieser Woche aendern (weekHint).
//
// Alles rechnet mit derselben Erholung wie Muskeln und Wochenplan (checkRecovery in lib/plan.js), nur mit den echten Einheiten der
// letzten Tage statt der geplanten. Vorschlaege aendern immer nur diese Woche (lib/week-edit.js).
//
// Grundlagen: Nach schwerem Beintraining sind Spruenge und Sprints bis zu 48, Richtungswechsel bis zu 72 Stunden schwaecher (Doma et
// al.; Harrison et al. 2024). Vor einem Wettkampf hilft es, den Umfang um 41 bis 60 % zu senken und das Gewicht zu halten (Bosquet et
// al. 2007). Ein Workout auszulassen ist kein Rueckschritt: Schon eine Einheit pro Woche haelt die Kraft (Spiering et al. 2021).

import { $t, listText } from './i18n.js';
import * as db from '../db.js';
import { weekPlan, todayPlan, analyzePlan, checkRecovery, gymBase, sportBase, usualStart, hasEventPlan } from './plan.js';
import { slotKey, moveSlot, skipSlot, lightSlots, hideHint, isHidden } from './week-edit.js';
import { sports, sportOf, sportLog, slotOf, slotsOn, entryOn, entryMuscleSets, entryStart, eventEnd, eventsOn, eventKind, occurrence, weekdayIdx, toMin, WEEKDAYS, WEEKDAYS_SHORT } from './sport.js';
import { sessionMuscleSets } from './muscle-load.js';
import { sessionDuration } from './stats.js';
import { weekGoal, pauseOn } from './streak.js';
import { startOfWeek, addDays, dateKey, dayDiff, fromKey } from './format.js';

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const ASK_DAYS = 6; // so weit zurueck fragt der Wochenplan noch, ob man beim Training war
const minOf = (d) => d.getHours() * 60 + d.getMinutes();

// ---------- Muskeln in Alltagsworten ----------
const REGION = {
  brust: 'brust', schulter_vorne: 'schulter', schulter_seite: 'schulter', schulter_hinten: 'schulter', bizeps: 'arme', trizeps: 'arme', unterarme: 'arme',
  bauch_oben: 'rumpf', bauch_unten: 'rumpf', seitl_bauch: 'rumpf', trapez: 'ruecken', latissimus: 'ruecken', unterer_ruecken: 'ruecken',
  gesaess: 'beine', quadrizeps: 'beine', beinbeuger: 'beine', adduktoren: 'beine', waden: 'beine',
};
const REGION_NAME = { beine: $t('Beine'), brust: $t('Brust'), schulter: $t('Schultern'), ruecken: $t('Rücken'), arme: $t('Arme'), rumpf: $t('Rumpf') };
/** „Beine“ oder „Beine und Rücken“ statt sechs einzelner Muskeln */
export const regionText = (ids, max = 2) => listText([...new Set(ids.map((m) => REGION[m]).filter(Boolean))].slice(0, max).map((r) => REGION_NAME[r]));

// ---------- Die Woche ----------
/**
 * -> { start, past, current, eventWeek, events, days: [{ day, date, key, today, past, items }] }
 * Eintrag: { kind: 'gym' | 'sport' | 'event', state, at: Uhrzeit in min, … }
 *   gym:   t (Vorlage), sess (gemachtes Workout), slot (Platz im Plan)
 *   sport: sp, unit (Trainingszeit oder Termin), entry (Eintrag)
 * state: 'done' war so, 'running' laeuft gerade, 'open' steht noch an, 'ask' vorbei und unbeantwortet, 'missed' nicht gemacht,
 *        'elsewhere' schon an einem anderen Tag gemacht (on), 'skipped' ausgelassen oder nicht dabei
 * from:  bei einem gemachten Workout der Tag, an dem es geplant war, wenn das ein anderer war
 */
export function realWeek(week = new Date(), now = new Date()) {
  const start = startOfWeek(week), cur = startOfWeek(now), today = dateKey(now);
  const past = start < cur, current = start.getTime() === cur.getTime();
  const wp = past ? null : weekPlan(start, now);
  const t0 = start.getTime(), t1 = addDays(start, 7).getTime();
  const sessions = db.doneSessions().filter((s) => { const t = new Date(s.startedAt).getTime(); return t >= t0 && t < t1; });
  const active = current ? db.activeSession() : null;
  const taken = new Set(); // Plaetze, deren Workout schon als gemacht dasteht
  const days = ALL_DAYS.map((day) => {
    const date = addDays(start, day), key = dateKey(date), items = [];
    for (const sess of sessions.filter((s) => dateKey(new Date(s.startedAt)) === key)) {
      const slot = wp && wp.slots.find((s) => !taken.has(s) && s.done && s.on === day && s.t.id === sess.templateId);
      if (slot) taken.add(slot);
      items.push({ kind: 'gym', state: 'done', sess, t: db.template(sess.templateId) || null, slot: slot || null, at: minOf(new Date(sess.startedAt)), ...(slot && slot.day !== day ? { from: slot.day } : {}) });
    }
    if (active && dateKey(new Date(active.startedAt)) === key) items.push({ kind: 'gym', state: 'running', sess: active, t: db.template(active.templateId) || null, slot: null, at: minOf(new Date(active.startedAt)) });
    for (const slot of wp ? wp.slots.filter((s) => s.day === day) : []) {
      if (slot.done && slot.on === day) continue;
      if (active && key === today && active.templateId === slot.t.id) continue;
      const state = slot.done ? 'elsewhere' : slot.skip ? 'skipped' : key < today ? 'missed' : 'open';
      items.push({ kind: 'gym', state, slot, t: slot.t, at: usualStart(slot.t), ...(slot.done ? { on: slot.on } : {}) });
    }
    for (const sp of sports()) {
      const entry = entryOn(key, sp);
      const kindOf = (u) => (u && u.event ? 'event' : 'sport');
      if (entry) {
        const unit = slotOf(entry, sp);
        if (entry.status === 'done' || !past) items.push({ kind: kindOf(unit), state: entry.status === 'done' ? 'done' : 'skipped', sp, unit, entry, at: toMin(entry.start || '18:00') });
        continue;
      }
      if (past) { eventsOn(key, sp).forEach((e) => items.push({ kind: 'event', state: 'missed', sp, unit: slotsOn(date, sp).find((u) => u.event === e), at: toMin(e.start) })); continue; }
      for (const unit of slotsOn(date, sp)) {
        const over = occurrence(date, unit).endAt <= now;
        items.push({ kind: kindOf(unit), state: !over ? 'open' : dayDiff(date, now) <= ASK_DAYS ? 'ask' : 'missed', sp, unit, at: toMin(unit.start) });
      }
    }
    return { day, date, key, today: key === today, past: key < today, items: items.sort((a, b) => a.at - b.at) };
  });
  return { start, past, current, eventWeek: wp ? wp.eventWeek : false, events: wp ? wp.events : [], days };
}

/** Name eines Eintrags: Workout, eigener Name der Einheit oder Sportart */
export const itemName = (x) => (x.kind === 'gym' ? (x.sess ? x.sess.name : x.t.name) : (x.unit && (x.unit.name || '').trim()) || x.sp.name);

// ---------- Erholung mit dem, was wirklich war ----------
/** Alles, was noch in den Muskeln steckt, und alles, was bis Ende naechster Woche kommt, als Eintraege fuer checkRecovery() */
function timeline(now) {
  const start = startOfWeek(now), today = weekdayIdx(now), since = addDays(now, -8), list = [];
  for (const s of db.doneSessions()) {
    const d = new Date(s.startedAt);
    if (d < since) continue;
    list.push({ kind: 'gym', real: true, name: s.name, at: minOf(d), min: Math.max(15, sessionDuration(s) / 60000 || 60), load: sessionMuscleSets(s, { plyo: true }), day: dayDiff(start, d), week: 0 });
  }
  for (const e of sportLog()) {
    const d = entryStart(e);
    if (e.status !== 'done' || !sportOf(e) || d < since) continue;
    const unit = slotOf(e);
    list.push({ kind: unit && unit.event ? 'event' : 'sport', real: true, name: sportOf(e).name, at: minOf(d), min: e.min, load: entryMuscleSets(e), day: dayDiff(start, d), week: 0 });
  }
  [weekPlan(now, now), weekPlan(addDays(now, 7), now)].forEach((w, week) => {
    w.slots.filter((s) => !s.done && !s.skip && (week || s.day >= today)).forEach((slot) => {
      const b = gymBase(slot.t);
      list.push({ ...b, load: slot.light ? scaled(b.load, 2 / 3) : b.load, at: !week && slot.day === today ? Math.max(b.at, minOf(now)) : b.at, slot, day: slot.day, week });
    });
    w.days.forEach((d, day) => d.units.filter((u) => !u.done && !u.skipped && (week || day >= today)).forEach((u) => list.push({ ...sportBase(u.s), first: u.s.first, unit: u.s, day, week })));
  });
  return list;
}
const scaled = (load, f) => Object.fromEntries(Object.entries(load).map(([m, v]) => [m, v * f]));

const LEVELS = [[0.2, 'good'], [1, 'ok'], [Infinity, 'bad']];
/**
 * Wie gut passt ein Workout an die uebrigen Tage dieser Woche? -> [{ day, level: 'good' | 'ok' | 'bad', why, score }], heute zuerst.
 * score: so viel mehr trifft auf noch muede Muskeln, beim Workout selbst und bei allem, was danach kommt. why: der wichtigste Grund.
 */
export function fitDays(slot, now = new Date()) {
  const list = timeline(now), key = slotKey(slot), today = weekdayIdx(now);
  const rest = list.filter((e) => !(e.slot && !e.week && slotKey(e.slot) === key));
  const base = gymBase(slot.t), before = checkRecovery(rest, 0).strain;
  return ALL_DAYS.slice(today).map((day) => {
    const at = day === today ? Math.max(base.at, minOf(now)) : base.at;
    const { list: found, strain } = checkRecovery([...rest, { ...base, at, day, week: 0, me: true }], 0);
    const mine = found.find((c) => c.to.me);
    const hit = found.filter((c) => !c.to.me && !c.to.real && c.from.some((x) => x.e.me)).sort((a, b) => (b.to.event ? 1 : 0) - (a.to.event ? 1 : 0))[0];
    const same = rest.filter((e) => e.kind === 'gym' && !e.week && e.day === day)[0];
    const cup = rest.find((e) => e.kind === 'event' && !e.week && e.day === day);
    const near = hit && hit.to.week * 7 + hit.to.day - day <= 2; // erst dann ist es „knapp davor“
    let score = Math.max(0, strain - before) + (hit && hit.to.event ? 0.8 : 0) + (cup ? 1.2 : 0);
    const why = cup ? cup.name
      : mine && (!hit || !hit.to.event) ? $t`${regionText(mine.muscles.map((m) => m.id))} noch müde`
      : near ? $t`knapp vor ${hit.to.name}`
      : same ? (same.real ? $t`schon ${same.name} gemacht` : $t`auch ${same.name}##geplant`) : '';
    if (same) score = Math.max(score, 0.3) + 0.2;
    return { day, score, why, level: LEVELS.find(([max]) => score < max)[1], tired: mine ? mine.muscles.map((m) => m.id) : [], sport: hit || null };
  });
}
/** Der beste Tag aus fitDays(); bei Gleichstand der frueheste */
export const bestDay = (fits) => fits.reduce((a, b) => (b.score < a.score - 0.05 ? b : a));

/**
 * Ist man zur naechsten Einheit des Sports erholt? -> { unit, day, week, tired: [muskeln], from: das Workout davor, das am meisten ausmacht } oder null
 */
export function sportReady(sp, now = new Date()) {
  const list = timeline(now).map((e) => ({ ...e, me: false }));
  const next = list.filter((e) => e.unit && sportOf(e.unit) === sp).sort((a, b) => a.week * 7 + a.day - b.week * 7 - b.day || a.at - b.at)[0];
  if (!next) return null;
  next.me = true;
  const c = checkRecovery(list, 0).list.find((x) => x.to.me);
  return { unit: next.unit, day: next.day, week: next.week, tired: c ? c.muscles.map((m) => m.id) : [], from: c && c.from.length ? c.from[0].e : null };
}

// ---------- Heute ----------
/** Ohne feste Tage, nur mit einem Ziel je Woche: das erholteste Workout, das diese Woche noch nicht dran war, bei Gleichstand das am laengsten nicht gemachte */
function freePick(now) {
  const t0 = startOfWeek(now).getTime(), last = new Map(), week = new Set();
  db.doneSessions().forEach((s) => { if (s.templateId) { const t = new Date(s.startedAt).getTime(); last.set(s.templateId, t); if (t >= t0) week.add(s.templateId); } });
  if (db.doneSessions().filter((s) => new Date(s.startedAt).getTime() >= t0).length >= weekGoal()) return null;
  const list = db.state.templates.filter((t) => !week.has(t.id) && (t.items || []).length)
    .map((t) => ({ t, score: (fitDays({ day: -1, ts: [t], t }, now)[0] || {}).score || 0 }));
  return list.length ? list.sort((a, b) => a.score - b.score || (last.get(a.t.id) || 0) - (last.get(b.t.id) || 0))[0].t : null;
}

/**
 * Das Krafttraining von heute fuer die Kachel auf Start -> null (Pause oder laufendes Workout) oder
 * { kind: 'open' (t, slot), 'pick' (t: Vorschlag ohne festen Tag), 'late' (t, slot: verpasst, heute passt es), 'done' | 'free' (next: { t, date, inDays } oder null) }
 * Was in dieser Woche schon dran war, steht nie da: weekPlan() rechnet es an, egal an welchem Tag es war.
 */
export function todayGym(now = new Date()) {
  if (db.activeSession() || pauseOn(dateKey(now))) return null;
  const today = weekdayIdx(now), wp = weekPlan(now, now);
  const open = wp.days[today].slots.find((s) => !s.done && !s.skip);
  if (open) return { kind: 'open', t: open.t, slot: open };
  const trained = db.doneSessions().some((s) => dateKey(new Date(s.startedAt)) === dateKey(now));
  if (!trained && weekGoal()) { const t = freePick(now); if (t) return { kind: 'pick', t }; }
  if (!trained) {
    const late = wp.slots.filter((s) => !s.done && !s.skip && s.day < today).map((slot) => ({ slot, fits: fitDays(slot, now) }))
      .find(({ fits }) => bestDay(fits).day === today && fits[0].level !== 'bad');
    if (late) return { kind: 'late', t: late.slot.t, slot: late.slot };
  }
  const { next } = todayPlan(now);
  return next || trained ? { kind: trained ? 'done' : 'free', next } : null;
}

// ---------- Der eine Hinweis der Woche ----------
const dayName = (day, now) => { const n = day - weekdayIdx(now); return n === 0 ? $t('heute') : n === 1 ? $t('morgen') : WEEKDAYS[day]; };
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * Was sollte man in dieser Woche aendern? Hoechstens eines, das Wichtigste zuerst: frisch zum Spiel oder Turnier, Verpasstes, ein
 * Workout auf mueden Muskeln. Was jede Woche so ist, gehoert nicht hierher, sondern in die Pruefung des Plans (planCheck in
 * lib/coach.js). line: ein Satz fuer die Kachel „Heute“, nur wenn es heute schon zaehlt.
 * -> { id, icon, title, text, line, actions: [{ label, done, run -> undo }], hide } oder null
 */
export function weekHint(now = new Date()) {
  if (pauseOn(dateKey(now))) return null;
  const start = startOfWeek(now), today = weekdayIdx(now), wp = weekPlan(now, now);
  const open = wp.slots.filter((s) => !s.done && !s.skip);
  const show = (h) => (h && !isHidden(start, h.id) ? { ...h, hide: () => hideHint(start, h.id) } : null);
  const move = (s, day) => ({ label: day === today ? $t('Auf heute legen') : $t`Auf ${WEEKDAYS_SHORT[day]} legen`, done: $t`${s.t.name}: diese Woche am ${WEEKDAYS[day]}`, run: () => moveSlot(start, s, day) });
  const light = (list, o) => ({ label: $t('Leichter machen'), done: o ? $t('Diese Woche mit halb so vielen Sätzen') : $t`${list[0].t.name}: diesmal ein Drittel weniger Sätze`, run: () => lightSlots(start, list, true, o) });

  const skipIt = (s) => ({ label: $t('Auslassen'), soft: true, done: $t`${s.t.name}: diese Woche ausgelassen`, run: () => skipSlot(start, s) });
  // Workout und Spiel oder Turnier am selben Tag
  for (const s of open.filter((x) => x.day >= today)) {
    const key = dateKey(addDays(start, s.day)), ev = wp.events.find((e) => e.date <= key && eventEnd(e) >= key);
    if (!ev) continue;
    const best = bestDay(fitDays(s, now)), better = best.day !== s.day && best.level !== 'bad', kind = eventKind(ev);
    const text = better ? $t`„${s.t.name}“ liegt am selben Tag wie dein ${kind}. ${cap(dayName(best.day, now))} passt es besser.` : $t`„${s.t.name}“ liegt am selben Tag wie dein ${kind}. Auslassen ist in Ordnung.`;
    const h = show({ id: `clash-${ev.id}-${slotKey(s)}`, icon: 'trophy', title: $t`Frisch zum ${kind}`, text, line: s.day === today || (better && best.day === today) ? text : '', actions: better ? [move(s, best.day), skipIt(s)] : [skipIt(s)] });
    if (h) return h;
  }
  // Spiel oder Turnier in dieser Woche
  const cup = wp.events.filter((e) => eventEnd(e) >= dateKey(now) && e.date > dateKey(now))[0];
  if (cup) {
    const cupDay = weekdayIdx(fromKey(cup.date)), before = open.filter((s) => s.day >= today && s.day < cupDay), kind = eventKind(cup);
    if (cup.week && !hasEventPlan() && before.length && !before.every((s) => s.light)) {
      const h = show({ id: `taper-${cup.id}`, icon: 'trophy', title: $t`Frisch zum ${kind}`, text: $t('Gleiches Gewicht, aber halb so viele Sätze: So bleibst du stark und kommst ausgeruht an.'), line: $t`Frisch zum ${kind}: halb so viele Sätze`, actions: [light(before, { taper: true })] });
      if (h) return h;
    }
    for (const s of before.filter((x) => !x.light)) {
      const fits = fitDays(s, now), at = fits.find((f) => f.day === s.day);
      if (!at || !at.sport || !at.sport.to.event) continue;
      const best = bestDay(fits.filter((f) => f.day < cupDay)), better = best.day !== s.day && best.level !== 'bad' && best.score < at.score * 0.6;
      const text = better ? $t`„${s.t.name}“ am ${WEEKDAYS[s.day]} ist knapp davor. ${cap(dayName(best.day, now))} passt es besser.` : $t`„${s.t.name}“ am ${WEEKDAYS[s.day]} ist knapp davor. Mach ein paar Sätze weniger.`;
      const h = show({ id: `cup-${cup.id}-${slotKey(s)}`, icon: 'trophy', title: $t`Frisch zum ${kind}`, text, line: s.day === today || best.day === today ? text : '',
        actions: [better ? move(s, best.day) : light([s])] });
      if (h) return h;
    }
  }
  // Verpasst
  for (const s of open.filter((x) => x.day < today)) {
    const best = bestDay(fitDays(s, now)), skip = skipIt(s);
    const h = show({ id: `late-${slotKey(s)}`, icon: 'repeat', title: best.level === 'bad' ? $t`„${s.t.name}“ ist ausgefallen` : $t`„${s.t.name}“ nachholen?`,
      text: best.level === 'bad' ? $t('Diese Woche passt es kaum noch dazwischen. Auslassen ist in Ordnung.') : best.level === 'good' ? $t`${cap(dayName(best.day, now))} passt es am besten: Dann bist du dafür erholt.` : $t`${cap(dayName(best.day, now))} passt es am ehesten.`,
      actions: best.level === 'bad' ? [skip] : [move(s, best.day), skip] });
    if (h) return h;
  }
  // Auf muede Muskeln, aber nur, weil diese Woche anders lief als geplant
  const usual = analyzePlan().conflicts;
  const known = (s) => s.home == null && usual.some((c) => [c.to, ...c.from.map((x) => x.e)].some((e) => e.kind === 'gym' && e.name === s.t.name && e.day === s.day));
  for (const s of open.filter((x) => x.day >= today && x.day <= today + 2 && !x.light && !known(x))) {
    const fits = fitDays(s, now), at = fits.find((f) => f.day === s.day);
    if (!at || at.level !== 'bad' || !at.tired.length) continue;
    const best = bestDay(fits), better = best.day !== s.day && best.level === 'good';
    const text = better ? $t`Für „${s.t.name}“ passt ${dayName(best.day, now)} besser.` : $t`Mach „${s.t.name}“ mit etwas weniger Sätzen.`;
    const h = show({ id: `tired-${slotKey(s)}`, icon: 'heart', title: $t`${regionText(at.tired)} noch müde`, text, line: s.day === today ? text : '',
      actions: better ? [move(s, best.day), light([s])] : [light([s])] });
    if (h) return h;
  }
  return null;
}
