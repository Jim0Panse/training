// Statistik: Zeitraum Woche | Monat | Jahr | Alle.
// Kacheln (Workouts, Trainingszeit, Volumen, Arbeitssaetze) mit Vergleich zum gleichen Abschnitt
// des vorherigen Zeitraums, Volumen-Balken, Kurzansicht der Muskelbalance (eigener Zeitraum: letzte
// 4 Wochen; die Koerperfigur steht erst auf ihrer Seite) und Uebungsliste mit Mini-Trendlinie.
// Alles wird live aus den Sessions berechnet.

import * as db from '../db.js';
import { pageHead } from '../components/header.js';
import { barChart, sparkline } from '../components/chart.js';
import { sloth } from '../components/sloth.js';
import { doneWorkSets } from '../lib/muscle-load.js';
import { trial } from '../lib/trial.js';
import { nameList } from '../lib/plan.js';
import { sessionVolume, sessionWorkSets, sessionDuration, exerciseSeries, bestMarks, progressKey, progressText, isWeighted } from '../lib/stats.js';
import { analyzeBalance, topFindings, waitText, byNeed } from '../lib/balance.js';
import { findingHTML, stripHTML } from '../components/balance-parts.js';
import {
  fmtNum, fmtInt, fmtVolume, toW, fromW, wu, weightUnit, fmtDuration, fmtDayMonth, fmtDayMonthShort, fmtMonthShort, fmtMonthLong,
  fmtMonthYear, isoWeek, startOfWeek, startOfMonth, startOfYear, addDays, addMonths,
} from '../lib/format.js';
import { on, esc } from '../lib/dom.js';
import { rollSwap } from '../lib/roll.js';
import { $t, isEn } from '../lib/i18n.js';
import { icon } from '../lib/icons.js';

const PERIODS = [['woche', $t('Woche')], ['monat', $t('Monat')], ['jahr', $t('Jahr')], ['alle', $t('Alle##Zeitraum')]];
const WD_SHORT = [$t('So.'), $t('Mo.'), $t('Di.'), $t('Mi.'), $t('Do.'), $t('Fr.'), $t('Sa.')];
const WEEK_MS = 7 * 864e5;
const EX_LIMIT = 8;

let period = 'woche';  // bleibt beim Wechsel zwischen den Tabs erhalten
let showAllEx = false;

// ---------- Zeitraeume ----------
/**
 * Aktueller Zeitraum ab `from` und Vergleichsabschnitt [prevFrom, prevTo): der vorherige Zeitraum
 * bis zum gleichen Zeitpunkt (Vorwoche bis heute, gleiche Uhrzeit) – sonst waere der laufende
 * Zeitraum fast immer „schlechter“.
 */
function rangeOf(p, now) {
  const done = db.doneSessions();
  const first = done.length ? new Date(done[0].startedAt) : null;
  if (p === 'woche') {
    const from = startOfWeek(now);
    return { from, prevFrom: addDays(from, -7), prevTo: addDays(now, -7), first };
  }
  if (p === 'monat') {
    const from = startOfMonth(now);
    const prevFrom = addMonths(from, -1);
    const dim = new Date(from.getFullYear(), from.getMonth(), 0).getDate(); // Tage im Vormonat
    const full = now.getDate() > dim;
    const prevTo = full ? from : new Date(prevFrom.getFullYear(), prevFrom.getMonth(), now.getDate(), now.getHours(), now.getMinutes(), now.getSeconds());
    return { from, prevFrom, prevTo, full, first };
  }
  if (p === 'jahr') {
    const from = startOfYear(now);
    const y = now.getFullYear() - 1, m = now.getMonth();
    const day = Math.min(now.getDate(), new Date(y, m + 1, 0).getDate());
    return { from, prevFrom: new Date(y, 0, 1), prevTo: new Date(y, m, day, now.getHours(), now.getMinutes(), now.getSeconds()), first };
  }
  return { from: first ? startOfWeek(first) : startOfWeek(now), prevFrom: null, prevTo: null, first };
}

/**
 * In Erprobung („stats“): Ist der Zeitraum noch leer (montags, am Monatsersten), gilt der letzte volle. Zeitpunkt, von dem aus
 * die Seite rechnet.
 */
function refOf(p, now) {
  if (p === 'alle' || !trial('stats')) return now;
  const from = rangeOf(p, now).from;
  return db.doneSessions().some((s) => new Date(s.startedAt) >= from) ? now : new Date(from.getTime() - 1);
}

function totals(from, to = null) {
  const t0 = from.getTime(), t1 = to ? to.getTime() : Infinity;
  const list = db.doneSessions().filter((s) => { const t = new Date(s.startedAt).getTime(); return t >= t0 && t < t1; });
  return {
    count: list.length,
    min: Math.round(list.reduce((a, s) => a + sessionDuration(s), 0) / 60000),
    volume: Math.round(list.reduce((a, s) => a + sessionVolume(s), 0)),
    sets: list.reduce((a, s) => a + sessionWorkSets(s), 0),
  };
}

function periodLabel(p, r, now) {
  if (p === 'woche') return $t`KW ${isoWeek(now).week}\u2003${fmtDayMonthShort(r.from)} – ${fmtDayMonthShort(addDays(r.from, 6))}`;
  if (p === 'monat') return fmtMonthYear(now);
  if (p === 'jahr') return String(now.getFullYear());
  return r.first ? $t`seit ${fmtDayMonth(r.first)} ${r.first.getFullYear()}` : $t('Noch keine Workouts');
}

function compareText(p, r, now) {
  if (p === 'woche') {
    const d = (now.getDay() + 6) % 7; // 0 = Montag
    return $t`Vergleich mit der Vorwoche (${d ? $t`Mo.–${WD_SHORT[now.getDay()]}` : $t('Mo.')})`;
  }
  if (p === 'monat') {
    const last = r.full ? new Date(r.prevFrom.getFullYear(), r.prevFrom.getMonth() + 1, 0).getDate() : now.getDate();
    if (isEn) return $t`Vergleich mit ${last > 1 ? `${fmtDayMonthShort(r.prevFrom)} – ${fmtDayMonthShort(new Date(r.prevFrom.getFullYear(), r.prevFrom.getMonth(), last))}` : fmtDayMonthShort(r.prevFrom)}`;
    return $t`Vergleich mit ${last > 1 ? `1.–${last}.` : '1.'} ${fmtMonthLong(r.prevFrom)}`;
  }
  return $t`Vergleich mit ${fmtDayMonthShort(r.prevFrom)} – ${fmtDayMonthShort(r.prevTo)} ${r.prevFrom.getFullYear()}`;
}

// ---------- Kacheln ----------
function timeHTML(min) {
  const h = Math.floor(min / 60), m = min % 60;
  if (!h) return `<span data-roll="st-m">${m}</span><span class="unit">min</span>`;
  if (h >= 100 || !m) return `<span data-roll="st-h">${fmtInt(h)}</span><span class="unit">h</span>`;
  return `<span data-roll="st-h">${h}</span><span class="unit">h</span> <span data-roll="st-m">${m}</span><span class="unit">min</span>`;
}
function volumeHTML(kg) {
  if (weightUnit() === 'lb') { const lb = toW(kg); return lb >= 100000 ? `<span data-roll="st-t">${fmtNum(lb / 1000, 0)}</span><span class="unit">k lbs</span>` : `<span data-roll="st-kg">${fmtInt(lb)}</span><span class="unit">lbs</span>`; }
  return kg >= 100000 ? `<span data-roll="st-t">${fmtNum(kg / 1000, 1)}</span><span class="unit">t</span>` : `<span data-roll="st-kg">${fmtInt(kg)}</span><span class="unit">kg</span>`;
}

function deltaHTML(cur, prev, fmt) {
  const d = cur - prev;
  if (!d) return `<div class="st-sub">${icon('minus')}<span>${$t('gleich viel')}</span></div>`;
  return `<div class="st-sub ${d > 0 ? 'up' : ''}">${icon(d > 0 ? 'arrowUp' : 'arrowDown')}<span>${d > 0 ? $t`${esc(fmt(Math.abs(d)))} mehr` : $t`${esc(fmt(Math.abs(d)))} weniger`}</span></div>`;
}
const avgHTML = (text) => (text ? `<div class="st-sub"><span>${esc(text)}</span></div>` : '');

function tile(iconName, label, valueHTML, sub) {
  return `<div class="card st-tile">
    <div class="st-tile-head"><span class="icon-disc">${icon(iconName)}</span><span class="st-label">${esc(label)}</span></div>
    <div class="st-value">${valueHTML}</div>
    ${sub || '<div class="st-sub" aria-hidden="true">&nbsp;</div>'}
  </div>`;
}

function tilesHTML(p, r, now) {
  const cur = totals(r.from);
  let subs = ['', '', '', ''];
  if (p === 'alle') {
    const weeks = Math.max(1, (now - r.from) / WEEK_MS);
    const n = cur.count;
    subs = [
      n ? avgHTML($t`Ø ${fmtNum(n / weeks, 1)} pro Woche`) : '',
      n ? avgHTML($t`Ø ${fmtDuration((cur.min / n) * 60000)} pro Workout`) : '',
      n && cur.volume ? avgHTML($t`Ø ${fmtVolume(cur.volume / n)} pro Workout`) : '',
      n ? avgHTML($t`Ø ${fmtNum(cur.sets / n, 0)} pro Workout`) : '',
    ];
  } else if (r.first && r.first < r.from) {
    const prev = totals(r.prevFrom, r.prevTo);
    subs = [
      deltaHTML(cur.count, prev.count, (v) => String(v)),
      deltaHTML(cur.min, prev.min, (v) => fmtDuration(v * 60000)),
      deltaHTML(cur.volume, prev.volume, fmtVolume),
      deltaHTML(cur.sets, prev.sets, (v) => String(v)),
    ];
  }
  return `<div class="grid-2">
      ${tile('dumbbell', $t('Workouts'), `<span data-roll="st-n">${cur.count}</span>`, subs[0])}
      ${tile('clock', $t('Trainingszeit##Gesamt'), timeHTML(cur.min), subs[1])}
      ${tile('kettlebell', $t('Volumen'), volumeHTML(cur.volume), subs[2])}
      ${tile('layers', $t('Arbeitssätze'), `<span data-roll="st-sets">${cur.sets}</span>`, subs[3])}
    </div>
    ${p !== 'alle' && r.first && r.first < r.from ? `<p class="st-note">${esc(compareText(p, r, now))}</p>` : ''}`;
}

/**
 * In Erprobung („stats“): eine Karte statt vier Kacheln. Oben die Zahl der Workouts, darunter in Worten, was sich getan hat,
 * unten Zeit, Volumen und Saetze nebeneinander.
 */
function wordsHTML(p, r, now) {
  const cur = totals(r.from), cmp = p !== 'alle' && r.first && r.first < r.from, prev = cmp ? totals(r.prevFrom, r.prevTo) : null;
  const rows = exerciseRows(r).map(({ ex }) => ({ ex, t: progressIn(ex, r.from).trend })).filter((x) => x.t);
  const up = rows.reduce((a, x) => (x.t.value > (a ? a.t.value : 0) ? x : a), null);
  const down = rows.reduce((a, x) => (x.t.value < (a ? a.t.value : -2) ? x : a), null); // 1 oder 2 weniger ist Tagesform
  const marks = bestMarks(), ids = new Set(db.doneSessions().filter((s) => new Date(s.startedAt) >= r.from).flatMap((s) => marks.get(s.id) || []));
  const best = [...ids].map((id) => db.exercise(id)).filter(Boolean).map((ex) => ex.name);
  const line = (sym, text, cls = '') => `<li class="${cls}">${icon(sym)}<span>${text}</span></li>`;
  const go = ({ ex, t }) => `<a href="#/uebung/${esc(ex.id)}/diagramm">${esc(ex.name)}</a> ${esc(t.text)}`;
  const list = [
    best.length ? line('trophy', best.length === 1 ? $t`Neuer Bestwert: ${esc(best[0])}` : best.length > 3 ? $t`Neue Bestwerte in ${best.length} Übungen` : $t`Neue Bestwerte: ${esc(nameList(best, 3))}`, 'gold') : '',
    up ? line('trendUp', $t`Am stärksten gewachsen: ${go(up)}`, 'up') : '',
    down ? line('arrowDown', $t`Schwächer als zuvor: ${go(down)}`) : '',
  ].join('');
  const cell = (label, html, d) => `<div><span class="l">${label}</span><span class="v">${html}</span>${d}</div>`;
  const delta = (k, fmt) => (prev ? deltaHTML(cur[k], prev[k], fmt) : '');
  return `<section class="card st-words">
      <div class="st-w-top"><span class="big-md"><span data-roll="st-n">${cur.count}</span><span class="unit">${cur.count === 1 ? $t('Workout##Anzahl') : $t('Workouts##Anzahl')}</span></span>${delta('count', String)}</div>
      ${list ? `<ul class="st-w-list">${list}</ul>` : ''}
      <div class="st-w-nums">${cell($t('Trainingszeit##Gesamt'), timeHTML(cur.min), delta('min', (v) => fmtDuration(v * 60000)))}
        ${cell($t('Volumen'), volumeHTML(cur.volume), delta('volume', fmtVolume))}
        ${cell($t('Arbeitssätze'), `<span data-roll="st-sets">${cur.sets}</span>`, delta('sets', String))}</div>
    </section>
    ${cmp ? `<p class="st-note">${esc(compareText(p, r, now))}</p>` : ''}`;
}
/** Noch gar keine Workouts: ein klarer naechster Schritt statt lauter Nullen */
const nothingHTML = () => `${pageHead({ title: $t('Statistik') })}<div class="card empty">${sloth('sleep', { cls: 'sloth-empty' })}<strong>${$t('Noch keine Workouts')}</strong>${$t('Nach deinem ersten Workout siehst du hier, wie viel du trainierst und worin du stärker wirst.')}
    <a class="btn mt-16" href="#/workout-auswahl">${$t`${icon('play')}Workout starten`}</a></div>
    <a class="btn btn-text mt-8" href="#/muskelbalance/plan">${$t('Balance deines Wochenplans ansehen')}</a>`;

// ---------- Volumen-Balken ----------
function chartData(p, now) {
  const done = db.doneSessions();
  const note = (b) => `${b.count} ${b.count === 1 ? $t('Workout##Anzahl') : $t('Workouts##Anzahl')}\u2003${b.sets} ${b.sets === 1 ? $t('Satz##Anzahl') : $t('Sätze##Anzahl')}`;
  if (p === 'woche' || p === 'monat') {
    const cur = startOfWeek(now);
    // Monat: bis zu 26 Wochen, aber keine leeren Wochen vor dem ersten Workout (mind. 12)
    const since = done.length ? Math.round((cur - startOfWeek(new Date(done[0].startedAt))) / WEEK_MS) + 1 : 12;
    const n = p === 'woche' ? 12 : Math.min(26, Math.max(12, since));
    const first = addDays(cur, -7 * (n - 1));
    const buckets = Array.from({ length: n }, (_, i) => ({ start: addDays(first, 7 * i), vol: 0, count: 0, sets: 0 }));
    for (const s of done) {
      const d = new Date(s.startedAt);
      if (d < first) continue;
      const i = Math.round((startOfWeek(d) - first) / WEEK_MS); // gerundet: sommerzeitfest
      if (i < 0 || i >= n) continue;
      buckets[i].vol += sessionVolume(s); buckets[i].count++; buckets[i].sets += sessionWorkSets(s);
    }
    const m0 = startOfMonth(now);
    return {
      title: $t('Volumen pro Woche'),
      sub: p === 'woche' ? $t('Letzte 12 Wochen') : $t`Letzte ${n} Wochen\u2003${fmtMonthLong(now)} hervorgehoben`,
      labelHl: p === 'woche',
      bars: buckets.map((b) => {
        const wk = isoWeek(b.start).week;
        const end = addDays(b.start, 6);
        return {
          label: String(wk),
          tip: $t`KW ${wk}\u2003${fmtDayMonthShort(b.start)} – ${fmtDayMonthShort(end)}`,
          value: b.vol / 1000,
          hl: p === 'woche' ? b.start.getTime() === cur.getTime() : end >= m0,
          note: note(b),
        };
      }),
    };
  }
  // pro Monat: Jahr = Jan–Dez des laufenden Jahres, Alle = seit dem ersten Workout (mind. 6 Monate)
  const curM = startOfMonth(now);
  let start, last;
  if (p === 'jahr') { start = startOfYear(now); last = new Date(now.getFullYear(), 11, 1); }
  else {
    const f = done.length ? startOfMonth(new Date(done[0].startedAt)) : curM;
    const min6 = addMonths(curM, -5);
    start = f < min6 ? f : min6;
    last = curM;
  }
  const idx = (d) => d.getFullYear() * 12 + d.getMonth();
  const months = [];
  for (let m = start; idx(m) <= idx(last); m = addMonths(m, 1)) months.push({ start: m, vol: 0, count: 0, sets: 0 });
  for (const s of done) {
    const i = idx(new Date(s.startedAt)) - idx(start);
    if (i < 0 || i >= months.length) continue;
    months[i].vol += sessionVolume(s); months[i].count++; months[i].sets += sessionWorkSets(s);
  }
  return {
    title: $t('Volumen pro Monat'),
    sub: p === 'jahr' ? String(now.getFullYear()) : $t`Seit ${fmtMonthYear(start)}`,
    labelHl: true,
    bars: months.map((b) => ({
      label: fmtMonthShort(b.start),
      tip: fmtMonthYear(b.start),
      value: b.vol / 1000,
      hl: idx(b.start) === idx(curM),
      note: note(b),
    })),
  };
}

// ---------- Muskelbalance (Kurzansicht, Details unter #/muskelbalance) ----------
function balanceHTML(now) {
  const res = analyzeBalance({ weeks: 4, now, trends: false });
  const head = (sub) => `<div class="bal-head">
      <span class="grow"><span class="card-title">${$t('Muskelbalance')}</span><span class="card-sub">${esc(sub)}</span></span>
      ${icon('chevronRight', 'chev')}
    </div>`;
  if (!res.enough) {
    return `<a class="card card-tap bal-card" href="#/muskelbalance" data-zoom="balance">${head($t('Welche Muskeln kommen zu kurz?'))}<p class="bal-wait">${esc(waitText(res))}</p></a>`;
  }
  const ms = res.muscles.slice().sort(byNeed);
  const finds = topFindings(res, 3);
  return `<a class="card card-tap bal-card" href="#/muskelbalance" data-zoom="balance">
    ${head($t('Letzte 4 Wochen\u2003Ø Sätze pro Woche'))}
    ${stripHTML(ms)}
    ${finds.length ? `<ul class="bal-find">${finds.map(findingHTML).join('')}</ul>` : '<p class="bal-wait">' + $t('Gut verteilt – kein Muskel kommt zu kurz.') + '</p>'}
  </a>`;
}

// ---------- Uebungen ----------
function exerciseRows(r) {
  const t0 = r.from.getTime();
  const per = new Map();
  for (const s of db.doneSessions()) {
    if (new Date(s.startedAt).getTime() < t0) continue;
    const seen = new Set();
    for (const it of s.items) {
      const n = doneWorkSets(it).length;
      if (!n) continue;
      const e = per.get(it.exerciseId) || { sets: 0, sessions: 0 };
      e.sets += n;
      if (!seen.has(it.exerciseId)) { e.sessions++; seen.add(it.exerciseId); }
      per.set(it.exerciseId, e);
    }
  }
  return [...per.entries()]
    .map(([id, v]) => ({ ex: db.exercise(id), ...v }))
    .filter((x) => x.ex)
    .sort((a, b) => b.sets - a.sets || a.ex.name.localeCompare(b.ex.name));
}

/**
 * Mini-Linie und Steigerung im gewaehlten Zeitraum. Startpunkt ist die letzte Einheit davor, damit auch eine
 * Woche mit nur einer Einheit zeigt, was sich getan hat. -> { values, trend: { value, text } | null }
 */
function progressIn(ex, from) {
  const series = exerciseSeries(ex.id);
  const first = series.findIndex((x) => x.date >= from);
  if (first < 0) return { values: [], trend: null };
  const inPeriod = (get) => {
    const before = series.slice(0, first).map(get).filter((v) => v != null).slice(-1);
    const now = series.slice(first).map(get).filter((v) => v != null);
    return now.length ? [...before, ...now] : [];
  };
  if (isWeighted(ex)) {
    const values = inPeriod((x) => x[progressKey(ex)]);
    if (values.length) return { values, trend: values.length > 1 ? progressText(ex, values[0], values[values.length - 1]) : null };
    return { values: inPeriod((x) => x.maxReps), trend: null }; // nur Saetze ueber 12 Wdh.: kein e1RM
  }
  const get = { wdh: (x) => x.maxReps, zeit: (x) => x.maxSec, distanz_zeit: (x) => Math.max(0, ...x.sets.map((s) => s.km || 0)) || null }[ex.tracking];
  return { values: get ? inPeriod(get) : [], trend: null };
}

function exRow({ ex, sets, sessions }, from) {
  const { values, trend: t } = progressIn(ex, from);
  const trend = t == null ? '' : `<span class="trend ${t.value > 0 ? 'up' : 'down'}">${esc(t.text)}</span>`;
  return `<a class="row st-ex" href="#/uebung/${esc(ex.id)}">
    <span class="grow"><span class="row-title">${esc(ex.name)}</span>
      <span class="row-sub">${sets}&nbsp;${sets === 1 ? $t('Satz##Anzahl') : $t('Sätze##Anzahl')}\u2003${sessions}&nbsp;${sessions === 1 ? $t('Einheit##Anzahl') : $t('Einheiten##Anzahl')}</span></span>
    <span class="st-ex-r">${sparkline(values)}${trend}</span>${icon('chevronRight', 'chev')}
  </a>`;
}

function exercisesHTML(r) {
  const rows = exerciseRows(r);
  const head = `<h2 class="section-title">${$t('Übungen')} <span class="count">${rows.length}</span></h2>`;
  if (!rows.length) {
    return `${head}<div class="card empty">${sloth('sleep', { cls: 'sloth-empty' })}<strong>${$t('Keine Workouts')}</strong>${$t('In diesem Zeitraum wurde noch nicht trainiert.')}</div>`;
  }
  // „Alle anzeigen“ erst, wenn sich das Aufklappen lohnt (mehr als 2 versteckte Uebungen)
  const unit = db.state.settings.trendUnit === 'kg' ? 'kg' : 'pct';
  const shown = showAllEx || rows.length <= EX_LIMIT + 2 ? rows : rows.slice(0, EX_LIMIT);
  return `<div class="st-ex-head">${head}
      <div class="seg sm" role="tablist" aria-label="${$t('Steigerung der Kraftübungen anzeigen in')}">
        ${[['pct', '%', $t('Prozent')], ['kg', wu(), wu()]].map(([k, l, name]) => `<button type="button" data-trend-unit="${k}" class="${k === unit ? 'on' : ''}" role="tab" aria-selected="${k === unit}" aria-label="${name}">${l}</button>`).join('')}
      </div></div>
    <div class="list">${shown.map((x) => exRow(x, r.from)).join('')}
      ${rows.length > shown.length ? `<button class="row st-more" type="button" data-more-ex>${$t`Alle ${rows.length} Übungen anzeigen`}</button>` : ''}
    </div>
    <p class="st-foot">${$t`Linie und Steigerung passen zum gewählten Zeitraum und beginnen bei der letzten Einheit davor. Kraftübungen: e1RM, Plyometrie: höchstes Gewicht, immer in ${wu()}.`}</p>`;
}

// ---------- Seite ----------
export function render(root, params = {}, { isBack } = {}) {
  if (!isBack && params.period && PERIODS.some(([k]) => k === params.period)) period = params.period;
  let chart = null;

  // grow: beim Wechsel des Zeitraums wachsen die Balken neu, so wie die Zahlen rollen
  const draw = (grow = false) => {
    const words = trial('stats'), today = new Date(), now = refOf(period, today);
    if (chart) { chart.destroy(); chart = null; }
    if (words && !db.doneSessions().length) { root.innerHTML = nothingHTML(); return; }
    const r = rangeOf(period, now);
    const cd = chartData(period, now);
    // Kacheln: Beim Wechsel des Zeitraums rollen die Zahlen auf die neuen Werte (lib/roll.js)
    rollSwap(root, () => { root.innerHTML = `
      ${pageHead({ title: $t('Statistik') })}
      <div class="seg" role="tablist" aria-label="${$t('Zeitraum')}">
        ${PERIODS.map(([k, l]) => `<button type="button" data-period="${k}" class="${k === period ? 'on' : ''}" role="tab" aria-selected="${k === period}">${l}</button>`).join('')}
      </div>
      <p class="st-period">${esc(periodLabel(period, r, now))}${now === today ? '' : `\u2003${period === 'woche' ? $t('letzte Woche') : period === 'monat' ? $t('letzter Monat') : $t('letztes Jahr')}`}</p>
      <div class="stack mt-12">
        ${words ? wordsHTML(period, r, now) : tilesHTML(period, r, now)}
        <section class="card st-chart-card">
          <div class="card-title">${esc(cd.title)}</div>
          <div class="card-sub">${esc(cd.sub)}</div>
          <div class="mt-12" id="st-chart"></div>
        </section>
        ${balanceHTML(today)}
      </div>
      <div id="st-ex">${exercisesHTML(r)}</div>`; });
    const hasVolume = cd.bars.some((b) => b.value > 0);
    const big = weightUnit() === 'lb' ? 'k lbs' : 't';
    chart = barChart(root.querySelector('#st-chart'), {
      // Balken in Tonnen bzw. in Tausend Pfund (k lbs)
      bars: hasVolume ? cd.bars.map((b) => ({ ...b, value: toW(b.value) })) : [],
      height: 180,
      labelHl: cd.labelHl,
      yFormat: (v, dec) => (v === 0 ? '0' : `${fmtNum(v, dec ?? 1, dec ?? 0)} ${big}`),
      valueFormat: (v) => fmtVolume(fromW(v) * 1000),
      hlFormat: (v) => (v >= 1 ? `${fmtNum(v, 1)} ${big}` : `${fmtInt(v * 1000)} ${wu()}`),
      empty: $t('Noch kein Volumen in diesem Zeitraum'),
      label: cd.title,
      ...(grow === true ? { animate: true } : {}),
    });
  };

  draw();
  const offs = [
    on(root, 'click', '[data-period]', (e, b) => {
      if (b.dataset.period === period) return;
      period = b.dataset.period;
      showAllEx = false;
      draw(true);
    }),
    on(root, 'click', '[data-more-ex]', () => {
      showAllEx = true;
      root.querySelector('#st-ex').innerHTML = exercisesHTML(rangeOf(period, refOf(period, new Date())));
    }),
    // Gilt auch fuer den 4-Wochen-Trend auf den Seiten der Uebungen und Muskeln; subscribe zeichnet neu
    on(root, 'click', '[data-trend-unit]', (e, b) => {
      if (b.dataset.trendUnit !== (db.state.settings.trendUnit || 'pct')) db.saveSettings({ trendUnit: b.dataset.trendUnit });
    }),
    db.subscribe(draw),
  ];
  return () => {
    offs.forEach((f) => f());
    if (chart) chart.destroy();
  };
}
