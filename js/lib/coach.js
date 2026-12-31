// Das Gehirn von „Plan, Sport und Balance“ (lib/trial.js). Drei Fragen, eine Rechnung:
//   Sport:   Welche Bausteine braucht die Sportart, und hat der Plan sie? (coverage, data/athletic.js)
//   Balance: Welche Muskeln, Gegenspieler und Kraftwerte passen nicht zusammen? (balanceCheck)
//   Plan:    Welche eine Uebung, in welchem Workout, loest davon am meisten auf einmal? (advice)
// Darum sagen Wochenplan, Hauptsport und Muskelbalance immer dasselbe, und ein Tipp auf einen Vorschlag wirkt ueberall.
//
// Wie Gleichgewicht gemessen wird, und warum so:
// - Saetze: wie in lib/balance.js, die am besten belegte Groesse (Pelland et al. 2024; Schoenfeld et al. 2017).
// - Entwicklung: der Trend des e1RM jeder Uebung ueber bis zu 12 Wochen, verglichen mit der Gegenseite. Ein 1RM-Test schwankt schon um
//   gut 4 % (Grgic et al. 2020), darum zaehlt eine Aenderung erst ab 5 % und ein Unterschied erst ab 6 Punkten, mit mindestens vier
//   Trainings ueber vier Wochen. Jeder wird nur mit sich selbst verglichen, das gilt fuer alle gleich.
// - Kraftverhaeltnisse: nur zwischen freien Uebungen, die sich zwischen Menschen vergleichen lassen, und fuer Maenner und Frauen
//   getrennt: Aus 809.986 Wettkampf-Versuchen im Kraftdreikampf (van den Hoek et al. 2024, 18 bis 35 Jahre, 90. Perzentil) folgt
//   Bank zu Kniebeuge 0,69 bei Maennern und 0,60 bei Frauen, Kreuzheben zu Kniebeuge 1,15 und 1,18. Frauen haben im Oberkoerper im
//   Verhaeltnis weniger Kraft (Nuzzo 2023), das ist kein Ungleichgewicht. Bankdruecken zu Klimmzug (mit Koerpergewicht) liegt bei
//   Trainierten nahe 1:1 (Baker & Newton 2004), gemessen nur an Maennern, darum bei Frauen ohne Urteil. Die Spannen sind bewusst weit.
// - Nicht gemessen wird, was sich nicht belegen laesst: ein Gesamtwert, ein Verletzungsrisiko (das Verhaeltnis vorn zu hinten am
//   Oberschenkel sagt es kaum voraus, Kellis et al. 2023) und Unterschiede links zu rechts (die App kennt keine Seiten).
// - Maenner und Frauen: Muskelaufbau und Satzzahlen gelten fuer beide (Roberts et al. 2020; Refalo et al. 2025). Anders ist die
//   Reihenfolge der Bausteine in Sportarten mit Spruengen und Drehungen: Frauen verletzen sich dort oefter am Kreuzband, und
//   Vorbeugetraining ist bei ihnen am besten belegt (Webster & Hewett 2018).

import { $t } from './i18n.js';
import * as db from '../db.js';
import { MUSCLE, MUSCLES } from '../data/muscles.js';
import { BLOCKS, SPORT_NEEDS } from '../data/athletic.js';
import { NEEDS } from '../data/plans.js';
import { ADDED_IDS, STAND_INS } from '../data/exercises.js';
import { analyzePlan, planCycle, hasPlan, sportUnitsOn } from './plan.js';
import { analyzeBalance, pattern } from './balance.js';
import { sports, sport, presetOf } from './sport.js';
import { doneWorkSets } from './muscle-load.js';
import { exerciseSeries, exerciseUseCount, isWeighted, isPlyo } from './stats.js';
import { templateKind, newTemplateItem } from './workout.js';
import { templateMinutes } from './estimate.js';
import { weekGoal } from './streak.js';
import { addDays, dayDiff, startOfDay } from './format.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const r1 = (v) => Math.round(v * 10) / 10;
export const WEEKS = 4;         // Rueckblick auf die Saetze
export const GROW_WEEKS = 12;   // Rueckblick auf die Kraft
const sex = () => db.state.settings.sex;

// ---------- Was steht im Plan, was wurde gemacht ----------
/** Die Workouts einer typischen Woche -> [{ t, perWeek }]. Ohne feste Tage teilen sich die Vorlagen das Wochenziel */
export function planMix() {
  if (hasPlan()) {
    const { weeks, entries } = planCycle(), n = new Map();
    entries.forEach(({ t }) => n.set(t, (n.get(t) || 0) + 1 / weeks));
    return [...n].map(([t, perWeek]) => ({ t, perWeek }));
  }
  const goal = weekGoal(), list = db.state.templates.filter((t) => (t.items || []).length);
  return goal && list.length ? list.map((t) => ({ t, perWeek: goal / list.length })) : [];
}
/** Uebung -> Saetze pro Woche laut Plan */
const planned = (mix) => { const out = new Map(); mix.forEach(({ t, perWeek }) => (t.items || []).forEach((it) => out.set(it.exerciseId, (out.get(it.exerciseId) || 0) + (it.sets || 0) * perWeek))); return out; };
/** Uebung -> Saetze pro Woche in den letzten Wochen; kuerzer, wenn man noch nicht so lange trainiert */
function done(now) {
  const from = startOfDay(addDays(now, -(WEEKS * 7 - 1))), all = db.doneSessions(), out = new Map();
  if (!all.length) return out;
  const first = new Date(all[0].startedAt), wk = clamp((dayDiff(first > from ? first : from, now) + 1) / 7, 1, WEEKS);
  all.filter((s) => new Date(s.startedAt) >= from).forEach((s) => s.items.forEach((it) => out.set(it.exerciseId, (out.get(it.exerciseId) || 0) + doneWorkSets(it).length / wk)));
  return out;
}

// ---------- Sport: Bausteine ----------
const JUMPS = new Set(['fussball', 'handball', 'basketball', 'volleyball', 'skifahren', 'badminton', 'tennis']);
/** Fuer eigene Sportarten: Bausteine nach ihren Muskeln */
const BY_MUSCLE = [
  ['beinkraft', ['quadrizeps', 'gesaess'], 'power', $t('Dein Sport fordert vor allem die Beine.')],
  ['zug', ['latissimus', 'bizeps', 'trapez'], 'power', $t('Dein Sport lebt vom Ziehen.')],
  ['druck', ['brust', 'trizeps'], 'power', $t('Dein Sport lebt vom Drücken und Stoßen.')],
  ['schulter', ['schulter_vorne', 'schulter_seite', 'schulter_hinten'], 'protect', $t('Dein Sport fordert die Schultern. Ihre Rückseite hält sie stabil.')],
  ['rotation', ['seitl_bauch'], 'power', $t('Dein Sport lebt von Drehungen.')],
  ['waden', ['waden'], 'protect', $t('Waden und Achillessehne arbeiten bei jedem Schritt und Sprung.')],
  ['griff', ['unterarme'], 'power', $t('Dein Sport fordert die Hände und Unterarme.')],
  ['ruecken', ['unterer_ruecken'], 'protect', $t('Dein Sport belastet den unteren Rücken.')],
];
/** Bausteine einer Sportart -> { need: [[baustein, art, warum]], side } */
export function needsOf(sp) {
  const p = presetOf(sp), own = p && SPORT_NEEDS[p.id];
  if (!own) {
    const all = [...(sp.primary || []), ...(sp.secondary || [])];
    const need = BY_MUSCLE.filter(([, ms]) => ms.some((m) => (sp.primary || []).includes(m))).slice(0, 4).map(([id, , kind, why]) => [id, kind, why]);
    if (all.length && !need.some(([id]) => id === 'rumpf')) need.push(['rumpf', 'power', $t('Ein fester Rumpf hilft in jedem Sport.')]);
    return { need, side: null };
  }
  if (sex() !== 'w' || !JUMPS.has(p.id)) return own;
  // Frauen in Sportarten mit Spruengen und Drehungen: Landen und Kontrolle zuerst
  const i = own.need.findIndex(([id]) => id === 'einbeinig');
  if (i < 0) return own;
  const why = $t('Frauen verletzen sich beim Landen und Drehen öfter am Kreuzband. Mit gezieltem Training gab es in Studien nur etwa halb so viele Verletzungen.');
  return { ...own, need: [['einbeinig', 'protect', why], ...own.need.filter((_, k) => k !== i)] };
}

/**
 * Wie gut deckt der Plan ('plan') oder das Training der letzten Wochen ('done') die Bausteine einer Sportart ab?
 * -> [{ id, block, kind, why, sets, status: 'ok' | 'part' | 'open', in: [uebungen, die dazu zaehlen] }]
 */
export function coverage(sp, source = 'plan', now = new Date()) {
  const sets = source === 'plan' ? planned(planMix()) : done(now);
  return needsOf(sp).need.map((n) => cover(n, sets));
}
function cover([id, kind, why], sets) {
  const block = BLOCKS[id], hits = [...sets].map(([ex, n]) => [db.exercise(ex), n]).filter(([ex, n]) => ex && n && block.match(ex));
  const n = hits.reduce((a, [, x]) => a + x, 0);
  return { id, block, kind, why, sets: r1(n), status: n >= block.sets * 0.75 ? 'ok' : n > 0 ? 'part' : 'open', in: hits.sort((a, b) => b[1] - a[1]).map(([ex]) => ex) };
}
/** Ein Baustein wie in coverage(), auch wenn er nur gegen die Einseitigkeit hilft und nicht zu den wichtigsten gehoert */
export function blockOf(sp, id, source = 'plan', now = new Date()) {
  const { need, side } = needsOf(sp);
  return cover(need.find(([x]) => x === id) || [id, 'balance', side ? side.text : ''], source === 'plan' ? planned(planMix()) : done(now));
}

/** Wie sich die Kraft in einem Baustein entwickelt -> { total, rate, weeks, state } oder null, wenn die Daten nicht reichen */
export const blockGrowth = (c, now = new Date()) => growth(c.block.match, done(now), now);

// ---------- Welche Uebungen kommen infrage ----------
/** Geht die Uebung mit der Ausstattung aus der Einrichtung? Ohne Angabe geht alles, und was man schon gemacht hat, immer */
export function canUse(ex) {
  const gear = [].concat(db.state.settings.gear || []);
  if (!gear.length || gear.includes('studio') || exerciseUseCount(ex.id)) return true;
  const more = db.state.settings.gearMore || [], need = NEEDS[ex.id];
  const byKit = (kit) => (need ? need.every((x) => x.split('|').some((y) => kit.includes(y))) : ex.equipment === 'koerpergewicht');
  return gear.some((g) => byKit(g === 'homegym' ? more : g === 'kurzhanteln' ? ['kh', ...more] : g === 'park' ? ['stange', 'barren', 'niedrig', ...more] : more));
}
/** Uebungen fuer einen Baustein: bekannte zuerst, dann die Empfehlungen in ihrer Reihenfolge, fuer Einsteiger die leichteren */
export function blockExercises(id, max = 5) {
  const b = BLOCKS[id], beginner = db.state.settings.level === 'neu', list = beginner ? b.easy : b.ex;
  const known = db.state.exercises.filter((e) => !e.archived && b.match(e) && exerciseUseCount(e.id)).sort((x, y) => exerciseUseCount(y.id) - exerciseUseCount(x.id)).slice(0, 2);
  return [...new Set([...known, ...list.map((x) => db.exercise(x)).filter((e) => e && !e.archived && canUse(e))])].slice(0, max);
}

// ---------- Balance ----------
/** Trend des e1RM einer Uebung -> { rate: Aenderung in 8 Wochen, total: im ganzen Zeitraum, days, n } oder null bei zu wenig Daten */
function trendOf(id, now) {
  const from = startOfDay(addDays(now, -GROW_WEEKS * 7)).getTime();
  const pts = exerciseSeries(id).filter((x) => x.e1rm > 0 && x.date.getTime() >= from && !x.session.light).map((x) => [x.date.getTime() / 864e5, Math.log(x.e1rm)]);
  if (pts.length < 4) return null;
  const days = pts[pts.length - 1][0] - pts[0][0];
  if (days < 28) return null;
  const mx = pts.reduce((a, [x]) => a + x, 0) / pts.length, my = pts.reduce((a, [, y]) => a + y, 0) / pts.length;
  const k = pts.reduce((a, [x, y]) => a + (x - mx) * (y - my), 0) / pts.reduce((a, [x]) => a + (x - mx) ** 2, 0);
  return { rate: Math.exp(k * 56) - 1, total: Math.exp(k * days) - 1, days, n: pts.length };
}
/** Entwicklung einer Gruppe von Uebungen, gewichtet nach ihren Saetzen -> { total, rate, weeks, state: 'up' | 'flat' | 'down' } oder null */
function growth(fits, sets, now) {
  let w = 0, total = 0, rate = 0, days = 0;
  for (const [id, n] of sets) {
    const ex = db.exercise(id);
    if (!ex || !isWeighted(ex) || isPlyo(ex) || !fits(ex)) continue;
    const g = trendOf(id, now);
    if (!g) continue;
    w += n; total += g.total * n; rate += g.rate * n; days += g.days * n;
  }
  if (!w) return null;
  total /= w; rate /= w;
  return { total, rate, weeks: Math.round(days / w / 7), state: total >= 0.05 ? 'up' : total <= -0.05 ? 'down' : 'flat' };
}

const region = (r) => (e) => e.primary.length > 0 && e.primary.every((m) => MUSCLE[m] && MUSCLE[m].region === r);
const only = (a, b) => (e) => e.primary.includes(a) && !e.primary.includes(b);
const SIDES = {
  pushpull: [(e) => pattern(e) === 'push', (e) => pattern(e) === 'pull'],
  shoulder: [only('schulter_vorne', 'schulter_hinten'), only('schulter_hinten', 'schulter_vorne')],
  legs: [only('quadrizeps', 'beinbeuger'), only('beinbeuger', 'quadrizeps')],
  body: [region('upper'), region('lower')],
};
const LAG = 0.06; // so viele Punkte muss eine Seite in acht Wochen zurueckliegen

/**
 * Ein Paar beurteilen: Saetze und Entwicklung zusammen. -> { …p, ga, gb, level, text, lag: 'a' | 'b' | null }
 * Erst wenn beides in dieselbe Richtung zeigt, ist es deutlich; weniger Saetze bei gleicher Entwicklung sind kein Problem.
 */
function judgePair(p, sets, now) {
  const [fa, fb] = SIDES[p.id], ga = sets && growth(fa, sets, now), gb = sets && growth(fb, sets, now);
  const lag = ga && gb && Math.abs(ga.rate - gb.rate) >= LAG ? (ga.rate < gb.rate ? 'a' : 'b') : null;
  const slow = lag && (lag === 'a' ? ga : gb).state !== 'up' ? lag : null;
  const name = (s) => (s === 'a' ? p.a : p.b), other = (s) => (s === 'a' ? 'b' : 'a');
  const g = { a: ga, b: gb };
  let level = p.level, text;
  if (p.level === 'none') text = '';
  else if (p.weak && slow === p.weak) { level = 'strong'; text = $t`${name(p.weak)}: weniger Sätze, und die Kraft kommt nicht nach.`; }
  else if (p.weak && g[p.weak] && g[p.weak].state === 'up') { level = 'mild'; text = $t`${name(p.weak)}: weniger Sätze, wird aber trotzdem stärker. Kein Grund zur Eile.`; }
  else if (p.weak) text = p.level === 'strong' ? $t`${name(p.weak)}: deutlich weniger Sätze als ${name(other(p.weak))}.` : $t`${name(p.weak)}: etwas weniger Sätze als ${name(other(p.weak))}.`;
  else if (slow) { level = 'mild'; text = $t`${name(slow)}: genug Sätze, aber kein Fortschritt. Oft hilft eine andere Übung oder ein anderer Wiederholungsbereich.`; }
  else text = ga && gb ? $t('Beide Seiten bekommen genug und entwickeln sich ähnlich.') : $t('Beide Seiten bekommen genug.');
  return { ...p, ga, gb, level, text, slow };
}

// Kraftverhaeltnisse: [unten, oben] je Geschlecht um den Wert aus der Forschung, 20 % nach beiden Seiten
const BAND = 0.2;
const LIFTS = {
  squat: { name: $t('Kniebeuge'), ids: ['kniebeuge'] }, bench: { name: $t('Bankdrücken'), ids: ['bankdruecken-lh'] },
  dead: { name: $t('Kreuzheben'), ids: ['kreuzheben', 'kreuzheben-sumo'] }, pull: { name: $t('Klimmzug'), ids: ['klimmzuege', 'klimmzuege-neutral', 'klimmzuege-untergriff'] },
};
const RATIOS = [{ a: 'bench', b: 'squat', m: 0.69, w: 0.6 }, { a: 'dead', b: 'squat', m: 1.15, w: 1.18 }, { a: 'bench', b: 'pull', m: 1, w: null }];
/** -> [{ a, b: { name, kg }, value, from, to, weak: 'a' | 'b' | null }] aus den besten Saetzen der letzten 8 Wochen */
function ratios(now) {
  const from = addDays(now, -56), best = {};
  for (const k in LIFTS) best[k] = Math.max(0, ...LIFTS[k].ids.flatMap((id) => exerciseSeries(id).filter((x) => x.date >= from && x.e1rm > 0).map((x) => x.e1rm)));
  return RATIOS.map((r) => {
    const mid = sex() === 'w' ? [r.w] : sex() === 'm' ? [r.m] : [r.m, r.w].filter(Boolean);
    if (!best[r.a] || !best[r.b] || mid[0] == null) return null;
    const value = best[r.a] / best[r.b], lo = Math.min(...mid) * (1 - BAND), hi = Math.max(...mid) * (1 + BAND);
    return { id: `${r.a}-${r.b}`, a: { ...LIFTS[r.a], kg: best[r.a] }, b: { ...LIFTS[r.b], kg: best[r.b] }, value, from: lo, to: hi, weak: value < lo ? 'a' : value > hi ? 'b' : null };
  }).filter(Boolean);
}

/** Muskeln, bei denen Umfang und Entwicklung nicht zusammenpassen -> [{ m, kind: 'stall' | 'over', g }] */
function muscleNotes(muscles, sets, now) {
  return muscles.map((m) => {
    if (!['ok', 'much', 'high'].includes(m.status)) return null;
    const g = growth((e) => e.primary.includes(m.id), sets, now);
    if (!g || g.weeks < 6) return null;
    if (g.state === 'down' && m.status !== 'ok') return { m, kind: 'over', g };
    return g.total < 0.02 ? { m, kind: 'stall', g } : null;
  }).filter(Boolean).sort((a, b) => (a.kind === 'over' ? 0 : 1) - (b.kind === 'over' ? 0 : 1) || a.g.total - b.g.total);
}

/**
 * Plan oder Training pruefen -> { mode, enough, res (analyzePlan bzw. analyzeBalance), muscles, pairs, ratios, notes, verdict: { level, title } }
 * mode 'plan': was der Wochenplan bringt; 'done': was in den letzten Wochen wirklich war, mit der Entwicklung der Kraft.
 */
export function balanceCheck(mode = 'done', now = new Date()) {
  const plan = mode === 'plan', res = plan ? analyzePlan() : analyzeBalance({ weeks: WEEKS, now, trends: false });
  const sets = plan ? null : done(now);
  const pairs = res.enough ? res.pairs.filter((p) => p.level !== 'none').map((p) => judgePair(p, sets, now)) : [];
  const out = { mode, enough: res.enough, res, muscles: res.muscles, pairs, ratios: plan || !res.enough ? [] : ratios(now), notes: plan || !res.enough ? [] : muscleNotes(res.muscles, sets, now) };
  out.verdict = res.enough ? verdict(out) : null;
  return out;
}
function verdict({ muscles, pairs, notes }) {
  const low = muscles.filter((m) => m.status === 'low'), high = muscles.filter((m) => m.status === 'high'), off = pairs.filter((p) => p.level === 'strong');
  if (low.length > 3) return { level: 'strong', title: $t`${low.length} Muskeln kommen zu kurz` };
  if (off.length) return { level: 'strong', title: $t`${off[0].title}: nicht im Gleichgewicht` };
  if (low.length) return { level: 'mild', title: low.length === 1 ? $t`${low[0].name}: zu wenige Sätze` : $t`${low.length} Muskeln kommen zu kurz` };
  if (high.length || notes.some((n) => n.kind === 'over')) return { level: 'mild', title: $t('Stellenweise sehr viel') };
  if (pairs.some((p) => p.level === 'mild')) return { level: 'ok', title: $t('Fast im Gleichgewicht') };
  return { level: 'ok', title: $t('Im Gleichgewicht') };
}

// ---------- Vorschlaege aus allem zusammen ----------
/** Was fehlt? -> [{ id, w: Gewicht, fit(uebung): 0 … 1, tag: { icon, text } }] */
function needs(check, sportsList, mode, now) {
  const out = [];
  sportsList.forEach((sp, s) => {
    const plan = coverage(sp, 'plan', now), real = mode === 'done' ? coverage(sp, 'done', now) : plan;
    real.forEach((c, i) => {
      // Fehlt es nur, weil Workouts ausgefallen sind, hilft keine neue Uebung
      if (c.status === 'ok' || plan[i].status === 'ok') return;
      out.push({ id: `sport-${sp.name}-${c.id}`, w: (1.7 - i * 0.2) * (c.status === 'open' ? 1 : 0.5) * (s ? 0.6 : 1), fit: (e) => (c.block.match(e) ? 1 : 0), want: c.block.sets - c.sets, list: blockExercises(c.id), tag: { kind: 'sport', sp, text: c.block.name } });
    });
  });
  const inPlan = new Map((mode === 'done' ? analyzePlan().muscles : check.muscles).map((m) => [m.id, m.status]));
  const short = (s) => s === 'low' || s === 'mid';
  check.muscles.filter((m) => short(m.status) && short(inPlan.get(m.id) || 'low')).forEach((m) => {
    const gap = 1 - m.perWeek / m.target.from;
    const w = (m.status === 'low' ? 1.1 : 0.5) * (m.tier === 'std' ? 1 : 0.6) * (0.5 + gap / 2);
    out.push({ id: `muscle-${m.id}`, w, fit: (e) => (e.category !== 'kraft' ? 0 : e.primary.includes(m.id) ? 1 : e.secondary.includes(m.id) ? 0.35 : 0), want: m.target.from - m.perWeek, muscle: m.id, tag: { kind: 'muscle', text: m.name } });
  });
  check.pairs.filter((p) => p.weak && p.level !== 'ok').forEach((p) => {
    const side = SIDES[p.id][p.weak === 'a' ? 0 : 1];
    out.push({ id: `pair-${p.id}`, w: p.level === 'strong' ? 1.1 : 0.5, fit: (e) => (e.category === 'kraft' && side(e) ? 1 : 0), want: p.need, tag: { kind: 'pair', text: p.title } });
  });
  return out;
}

/** Wohin mit der Uebung? Steht sie schon in einem Workout, ein bis zwei Saetze mehr, sonst dazu, wo sie passt */
function place(ex, want, mix) {
  const has = mix.map((x) => ({ ...x, it: x.t.items.find((it) => it.exerciseId === ex.id) })).filter((x) => x.it).sort((a, b) => (a.it.sets || 0) - (b.it.sets || 0))[0];
  if (has) {
    const from = has.it.sets || 0, to = Math.min(5, from + clamp(Math.ceil(want / has.perWeek), 1, 2));
    return to > from ? { type: 'more', t: has.t, from, to } : null;
  }
  const r = (MUSCLE[ex.primary[0]] || {}).region || 'core', leg = r === 'lower';
  const score = ({ t, perWeek }) => {
    const kind = templateKind(t), days = (t.days || []);
    const fits = r === 'core' || !kind || kind === 'full' ? 1 : kind === r ? 2 : -2;
    const eve = leg && days.some((d) => sportUnitsOn((d + 1) % 7).length) ? 0.6 : 0; // am Tag vor dem Sport nicht noch mehr Beine
    return fits - eve - templateMinutes(t) / 60 + Math.min(1, perWeek) * 0.5;
  };
  const best = mix.slice().sort((a, b) => score(b) - score(a))[0];
  return best ? { type: 'new', t: best.t, from: 0, to: clamp(Math.round(want / Math.max(0.5, best.perWeek)), 2, 3) } : null;
}

/**
 * Die Vorschlaege, die am meisten auf einmal loesen, hoechstens max. -> [{ id, ex, tags: [{ kind, text, sp }], type: 'new' | 'more', t, from, to }]
 * mode: 'plan' prueft den Wochenplan, 'done' das Training der letzten Wochen. sportOnly: nur, was eine bestimmte Sportart braucht.
 */
export function advice(mode = 'plan', { max = 3, now = new Date(), check = balanceCheck(mode, now) } = {}) {
  const mix = planMix(), open = needs(check, sports(), mode, now), out = [];
  if (!mix.length && !db.state.templates.length) return out;
  // Was laut Plan schon zu viel ist, zaehlt in beiden Ansichten: Der Vorschlag kommt ja in den Plan
  const over = new Set([...check.muscles, ...(mode === 'done' ? analyzePlan().muscles || [] : [])].filter((m) => m.status === 'high' || m.tight).map((m) => m.id));
  const beginner = db.state.settings.level === 'neu', listed = new Map();
  open.filter((n) => n.list).forEach((n) => n.list.forEach((e, i) => listed.set(e.id, Math.min(listed.get(e.id) ?? 9, i))));
  const easy = new Set(Object.values(BLOCKS).flatMap((b) => b.easy)), pool = new Set(mix.flatMap((x) => x.t.items.map((it) => it.exerciseId)));
  const cands = db.state.exercises.filter((e) => !STAND_INS.has(e.id) || listed.has(e.id)) // Vertreter wie die Aussenrotation nur als Baustein
    .filter((e) => !e.archived && ['kraft', 'plyometrie'].includes(e.category) && (listed.has(e.id) || pool.has(e.id) || exerciseUseCount(e.id) || (!ADDED_IDS.has(e.id) && e.builtIn)) && canUse(e));
  const left = [...open];
  while (out.length < max && left.length) {
    let best = null;
    for (const e of cands) {
      if (out.some((o) => o.ex === e)) continue;
      const hit = left.filter((n) => n.fit(e) >= 1);
      if (!hit.length) continue;
      let s = left.reduce((a, n) => a + n.w * n.fit(e), 0);
      if (exerciseUseCount(e.id)) s *= 1.15;
      if (listed.has(e.id)) s *= 1.2 - listed.get(e.id) * 0.07; // die Reihenfolge der Bausteine zaehlt, dann nennen alle Seiten dieselbe Uebung
      if (beginner && !easy.has(e.id) && !exerciseUseCount(e.id)) s *= 0.7;
      s -= [...e.primary, ...e.secondary].filter((m) => over.has(m)).length * 0.5;
      if (s > 0.35 && (!best || s > best.s)) best = { e, s, hit };
    }
    if (!best) break;
    const at = place(best.e, Math.max(...best.hit.map((n) => n.want)), mix.length ? mix : db.state.templates.map((t) => ({ t, perWeek: 1 })));
    if (at) out.push({ id: `${best.e.id}|${at.t.id}`, ex: best.e, tags: best.hit.sort((a, b) => b.w - a.w).map((n) => n.tag), ...at });
    else cands.splice(cands.indexOf(best.e), 1);
    if (at) best.hit.forEach((n) => left.splice(left.indexOf(n), 1));
  }
  return out;
}

/** Vorschlag fuer eine bestimmte Uebung (Blatt eines Bausteins); want: so viele Saetze pro Woche fehlen -> wie advice() oder null ohne Workout */
export function suggestFor(ex, want = 3) {
  const mix = planMix(), at = place(ex, Math.max(2, want), mix.length ? mix : db.state.templates.map((t) => ({ t, perWeek: 1 })));
  return at ? { id: `${ex.id}|${at.t.id}`, ex, tags: [], ...at } : null;
}

/** Einen Vorschlag ins Workout uebernehmen -> Funktion, die ihn zuruecknimmt */
export async function takeAdvice(a) {
  const t = db.template(a.t.id);
  if (!t) return () => false;
  const old = t.items;
  let items;
  if (a.type === 'more') items = old.map((it) => (it.exerciseId === a.ex.id ? { ...it, sets: a.to } : it));
  else {
    // Spruenge und Wuerfe gehoeren an den Anfang, solange man frisch ist: vor die erste Kraftuebung. Alles andere kommt ans Ende
    const first = isPlyo(a.ex) ? old.findIndex((it) => (db.exercise(it.exerciseId) || {}).category === 'kraft') : -1;
    items = old.slice();
    items.splice(first < 0 ? old.length : first, 0, { ...newTemplateItem(a.ex.id), sets: a.to });
  }
  await db.putTemplate({ ...t, items });
  return async () => { const cur = db.template(t.id); if (!cur) return false; await db.putTemplate({ ...cur, items: old }); return true; };
}

/** Kurzpruefung des Plans fuer den Wochenplan -> null ohne Plan oder { recovery, sport, balance, plan } mit je { level: 'ok' | 'mild' | 'strong', text } */
export function planCheck(now = new Date()) {
  if (!hasPlan()) return null;
  const c = balanceCheck('plan', now), n = c.res.conflicts.length, sp = sport();
  if (!c.enough) return null;
  const cov = sp ? coverage(sp, 'plan', now) : [], ok = cov.filter((x) => x.status === 'ok').length;
  return {
    check: c,
    recovery: { level: !n ? 'ok' : n > 2 ? 'strong' : 'mild', text: !n ? $t('Genug Abstand zwischen allen Einheiten') : n === 1 ? $t('Eine Einheit kommt etwas zu früh') : $t`${n} Einheiten kommen etwas zu früh` },
    sport: sp && cov.length ? { sp, level: ok === cov.length ? 'ok' : ok >= cov.length / 2 ? 'mild' : 'strong', text: ok === cov.length ? $t('Alles dabei, was deinem Sport hilft') : $t`${ok} von ${cov.length} Bausteinen sind drin` } : null,
    balance: { level: c.verdict.level, text: c.verdict.title },
  };
}

/** Name der Region, die der Sport einseitig fordert, fuer die Figur: { muskel: klasse } */
export const sideClasses = (side) => Object.fromEntries(MUSCLES.filter((m) => side && side.over.includes(m.id)).map((m) => [m.id, 'pri']));
