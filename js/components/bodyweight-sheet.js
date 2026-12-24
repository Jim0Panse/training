// Koerpergewicht (Bottom-Sheet, fast vollflaechig): Kennzahlen, Graph mit 7-Tage-Mittel und goldener
// Ziellinie, Zielgewicht mit Datum, Eingabe mit Nachtragen und Liste aller Eintraege
// (Tippen: bearbeiten/loeschen, Wischen: loeschen). Dazu das kleine Blatt „Heute eintragen“ (openQuickWeight).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet, actionSheet } from './sheet.js';
import { lineChart } from './chart.js';
import { latest, entryFor, avg7, avgChange, weightSeries, rangeDomain, weightGoal, goalBase, goalStatus } from '../lib/bodyweight.js';
import { rollSwap } from '../lib/roll.js';
import { fmtKg, fmtW, fmtNum, fmtSigned, numToInput, wInput, parseW, toW, fromW, wu, roundKg, dateKey, fromKey, addDays, addMonths, fmtDateShort, fmtDayMonth, fmtRelDay } from '../lib/format.js';
import { esc, on, toast, flash } from '../lib/dom.js';
import { undoBar } from './undo.js';
import { swipeRows } from '../lib/swipe.js';
import { icon } from '../lib/icons.js';

const RANGES = [['30', $t('30 Tage')], ['90', $t('90 Tage')], ['365', $t('1 Jahr')], ['all', $t('Alle##Zeitraum')]];
const PAGE = 7; // so viele Eintraege zeigt die Liste, bis man „Alle anzeigen“ tippt
const MIN_KG = 20, MAX_KG = 400;
let range = '30'; // bleibt erhalten, solange die App offen ist

const today = () => dateKey(new Date());
/** Punkte des Graphen (y in kg) in der Anzeigeeinheit */
const inW = (pts) => pts.map((p) => ({ ...p, y: toW(p.y) }));
/** „Heute“, „Gestern“, „Mi., 18. Nov.“ (+ Jahr, wenn nicht aktuell) */
function dayLabel(key) {
  if (key === today()) return $t('Heute');
  if (key === dateKey(addDays(new Date(), -1))) return $t('Gestern');
  return dayTitle(key);
}
function dayTitle(key) {
  const d = fromKey(key);
  const s = fmtDateShort(d);
  return d.getFullYear() === new Date().getFullYear() ? s : `${s} ${d.getFullYear()}`;
}
/** kg (oder lbs) pro Woche: eine Nachkommastelle, sehr kleine Werte mit zwei („0,05“) */
const fmtRate = (kg) => { const v = toW(kg); return fmtNum(v, v < 0.095 ? 2 : 1); };
/** „1. März“ (+ Jahr, wenn nicht aktuell) */
function goalDay(key) {
  const d = fromKey(key);
  const s = fmtDayMonth(d);
  return d.getFullYear() === new Date().getFullYear() ? s : `${s} ${d.getFullYear()}`;
}
/** Gleicher Tag n Monate spaeter, am Monatsende auf den letzten Tag gekuerzt (addMonths liefert den Monatsersten) */
function sameDayIn(months, from = new Date()) {
  const x = addMonths(from, months);
  x.setDate(Math.min(from.getDate(), new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()));
  return x;
}

/** Eingabe pruefen -> { kg } oder { error } */
function readKg(text) {
  const v = parseW(text);
  if (v == null) return { error: $t`Bitte Gewicht eingeben, z. B. ${wu() === 'kg' ? $t('82,4') : $t('181,6')}` };
  if (v < MIN_KG || v > MAX_KG) return { error: $t`Bitte ein Gewicht zwischen ${fmtW(MIN_KG, 0)} und ${fmtW(MAX_KG, 0)} ${wu()} eingeben` };
  return { kg: roundKg(v) };
}

/** „Heute eintragen“ auf der Startseite: kleines Blatt nur mit dem Gewicht von heute, die Tastatur ist gleich offen */
export function openQuickWeight() {
  const l = latest();
  const s = openSheet({
    title: $t('Gewicht heute'),
    body: `
      <div class="bw-entry-row">
        <div class="input-unit bw-num"><input class="input" inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="${$t`Gewicht in ${wu()}`}" placeholder="${l ? esc(wInput(l.kg)) : $t('0,0')}"><span>${wu()}</span></div>
        <button class="btn bw-save" type="button" data-save>${$t('Speichern')}</button>
      </div>
      <div class="bw-hint" aria-live="polite"></div>`,
  });
  const input = s.body.querySelector('input'), hint = s.body.querySelector('.bw-hint');
  // Noch im Tipp selbst fokussieren: Nur dann oeffnet iOS die Tastatur. Nicht scrollen, das Blatt faehrt erst hoch.
  input.focus({ preventScroll: true });
  const save = async () => {
    const { kg, error } = readKg(input.value);
    if (error) { hint.textContent = error; hint.classList.add('err'); input.classList.add('invalid'); input.focus(); return; }
    s.close();
    await db.putBodyweight({ date: today(), kg });
    toast($t`${fmtKg(kg)} ${wu()} gespeichert`);
  };
  input.addEventListener('input', () => { hint.textContent = ''; hint.classList.remove('err'); input.classList.remove('invalid'); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
  s.body.querySelector('[data-save]').addEventListener('click', save);
  return s;
}

/** Zielgewicht festlegen, aendern oder entfernen (eigenes kleines Sheet ueber dem Gewichts-Sheet) */
function editGoal() {
  const g = weightGoal();
  const tomorrow = dateKey(addDays(new Date(), 1));
  const base = goalBase();
  const s = openSheet({
    title: $t('Zielgewicht'),
    body: `
      <div class="field"><label class="field-label" for="goal-kg">${$t('Gewicht')}</label>
        <div class="input-unit"><input class="input" id="goal-kg" inputmode="decimal" enterkeyhint="done" autocomplete="off"
          value="${g ? wInput(g.kg) : ''}" placeholder="${base != null ? esc(numToInput(Math.round(toW(base)))) : $t('0,0')}"><span>${wu()}</span></div></div>
      <div class="field mt-16"><label class="field-label" for="goal-date">${$t('Erreichen bis')}</label>
        <input class="input goal-date" type="date" id="goal-date" min="${tomorrow}" value="${g ? g.date : dateKey(sameDayIn(3))}"></div>
      <p class="bw-hint" id="goal-hint" aria-live="polite"></p>
      <div class="stack-sm mt-8">
        <button class="btn" type="button" data-goal-save>${$t('Speichern')}</button>
        ${g ? `<button class="btn btn-text danger" type="button" data-goal-del>${$t('Ziel entfernen')}</button>` : ''}
      </div>`,
  });
  const kgIn = s.body.querySelector('#goal-kg'), dateIn = s.body.querySelector('#goal-date'), hint = s.body.querySelector('#goal-hint');
  const read = () => ({ kg: parseW(kgIn.value), date: dateIn.value });
  // Hinweis: noetiges Tempo bis zum Datum (vom 7-Tage-Mittel aus)
  const update = () => {
    const { kg, date } = read();
    hint.classList.remove('err');
    kgIn.classList.remove('invalid');
    if (kg == null || kg < MIN_KG || kg > MAX_KG || base == null || !date || date < tomorrow) { hint.textContent = ''; return; }
    const weeks = (fromKey(date) - fromKey(dateKey())) / (7 * 864e5);
    const diff = kg - base;
    hint.textContent = Math.abs(diff) < 0.05 ? $t('Das entspricht deinem aktuellen Gewicht.')
      : $t`${diff < 0 ? $t('Abnehmen##Richtung') : $t('Zunehmen##Richtung')}: ${fmtW(Math.abs(diff), 1)} ${wu()}, etwa ${fmtRate(Math.abs(diff) / weeks)} ${wu()} pro Woche`;
  };
  const fail = (text, el) => { hint.textContent = text; hint.classList.add('err'); el.classList.add('invalid'); el.focus(); };
  const save = async () => {
    const { kg, date } = read();
    if (kg == null || kg < MIN_KG || kg > MAX_KG) { fail($t`Bitte ein Zielgewicht zwischen ${fmtW(MIN_KG, 0)} und ${fmtW(MAX_KG, 0)} ${wu()} eingeben`, kgIn); return; }
    if (!date || date < tomorrow) { fail($t('Bitte ein Datum in der Zukunft wählen'), dateIn); return; }
    const value = roundKg(kg);
    // Bezugswert fuer die Richtung bleibt, wenn nur das Datum geaendert wird
    const startKg = g && g.kg === value && g.startKg != null ? g.startKg : base;
    s.close();
    await db.saveSettings({ weightGoal: { kg: value, date, startKg } });
    toast($t`Ziel ${fmtKg(value)} ${wu()} bis ${goalDay(date)} gespeichert`);
  };
  kgIn.addEventListener('input', update);
  dateIn.addEventListener('change', update);
  dateIn.addEventListener('input', update);
  kgIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); kgIn.blur(); } });
  s.body.addEventListener('click', async (e) => {
    if (e.target.closest('[data-goal-save]')) save();
    if (e.target.closest('[data-goal-del]')) {
      s.close();
      await db.saveSettings({ weightGoal: null });
      undoBar($t('Ziel entfernt'), () => db.saveSettings({ weightGoal: g }));
    }
  });
  update();
}

export function openBodyweight() {
  let date = today();
  let showAll = false;
  let chart = null;

  const s = openSheet({
    title: $t('Körpergewicht'),
    full: true,
    cls: 'bw-sheet',
    body: `
      <div class="stat-row" id="bw-stats"></div>
      <div class="card mt-12 bw-chart-card">
        <div class="seg sm" role="tablist" aria-label="${$t('Zeitraum')}">${RANGES.map(([v, l]) =>
          `<button data-range="${v}" class="${v === range ? 'on' : ''}" role="tab" aria-selected="${v === range}">${l}</button>`).join('')}</div>
        <div id="bw-chart" class="mt-12"></div>
        <div id="bw-goal"></div>
      </div>
      <div class="card mt-12 bw-entry" id="bw-entry">
        <div class="bw-entry-head">
          <span class="card-title">${$t('Eintragen')}</span>
          <label class="chip soft bw-date">${icon('calendar')}<span id="bw-date-label">${$t('Heute')}</span>${icon('chevronDown')}
            <input type="date" id="bw-date" aria-label="${$t('Datum wählen')}"></label>
        </div>
        <div class="bw-entry-row">
          <div class="input-unit bw-num"><input class="input" id="bw-kg" inputmode="decimal" enterkeyhint="done" autocomplete="off" aria-label="${$t`Gewicht in ${wu()}`}"><span>${wu()}</span></div>
          <button class="btn bw-save" type="button" data-save>${$t('Speichern')}</button>
        </div>
        <div class="bw-hint" id="bw-hint" aria-live="polite"></div>
      </div>
      <h2 class="section-title">${$t('Einträge')} <span class="count" id="bw-count"></span></h2>
      <div id="bw-list"></div>`,
    onClose: () => cleanup(),
  });

  const $ = (sel) => s.body.querySelector(sel);
  const kgIn = $('#bw-kg'), dateIn = $('#bw-date'), hint = $('#bw-hint');

  // ---------- Kennzahlen ----------
  function drawStats() {
    const l = latest();
    const a = avg7();
    const c = avgChange(30);
    // Neuer Eintrag: die Werte rollen auf die neuen Zahlen (lib/roll.js)
    rollSwap($('#bw-stats'), (box) => { box.innerHTML = `
      <div class="card stat-mini"><div class="v"><span data-roll="cur">${l ? esc(fmtKg(l.kg)) : '–'}</span><small>${wu()}</small></div>
        <div class="l">${$t('Aktuell')}</div><div class="s">${l ? esc(fmtRelDay(fromKey(l.date))) : $t('noch kein Wert')}</div></div>
      <div class="card stat-mini"><div class="v"><span data-roll="avg">${a ? esc(fmtW(a.kg, 1)) : '–'}</span><small>${wu()}</small></div>
        <div class="l">${$t('Ø 7 Tage')}</div><div class="s">${a ? `${a.n} ${a.n === 1 ? $t('Wert') : $t('Werte')}` : $t('keine Werte')}</div></div>
      <div class="card stat-mini"><div class="v"><span data-roll="d30">${c != null ? esc(fmtSigned(toW(c), 1)) : '–'}</span><small>${wu()}</small></div>
        <div class="l">${$t('30 Tage')}</div><div class="s">${c != null ? $t('Ø-Vergleich') : $t('zu wenig Werte')}</div></div>`; });
  }

  // ---------- Graph ----------
  function drawChart() {
    const { raw, avg } = weightSeries();
    const [x0, x1] = rangeDomain(range);
    const inRange = (p) => p.x >= x0 && p.x <= x1;
    const g = weightGoal();
    const cfg = {
      series: [
        // Messwerte als Punkte, im Hintergrund duenn grau verbunden
        { label: $t('Messwert'), cls: 'soft', line: false, connect: true, format: (v) => fmtKg(fromW(v)), points: inW(raw.filter(inRange)) },
        { label: $t('Ø 7 Tage'), cls: 'main', dots: 'last', points: inW(avg.filter(inRange)) },
      ],
      goal: g ? { y: toW(g.kg) } : null,
      xDomain: [x0, x1],
      snap: 1,
      height: 200,
      yFormat: (v, dec) => fmtNum(v, dec ?? 1, dec ?? 0),
      valueFormat: (v) => fmtNum(v, 1),
      unit: wu(),
      label: $t('Körpergewicht und 7-Tage-Mittel'),
      animate: true, // zeichnet sich beim Oeffnen des Blatts (spaetere Aenderungen nicht)
      empty: db.state.bodyweight.length ? $t('Keine Einträge in diesem Zeitraum') : $t('Noch keine Einträge – trag unten dein Gewicht ein.'),
    };
    if (chart) chart.update(cfg); else chart = lineChart($('#bw-chart'), cfg);
  }

  // ---------- Ziel (Zeile unter dem Graphen) ----------
  function drawGoal() {
    const st = goalStatus();
    if (!st) {
      $('#bw-goal').innerHTML = `<button class="row bw-goal add" type="button" data-goal>${icon('plus')}<span class="grow row-title">${$t('Zielgewicht festlegen')}</span></button>`;
      return;
    }
    const { goal, current, left, reached, daysLeft, perWeek } = st;
    let value = '–', sub = '';
    if (current != null && reached) { value = `${icon('check')}${$t('Erreicht')}`; sub = $t`Ø 7 Tage ${fmtW(current, 1)} ${wu()}`; }
    else if (current != null) {
      value = $t`noch ${fmtW(left, 1)} ${wu()}`;
      sub = perWeek != null ? $t`≈ ${fmtRate(perWeek)} ${wu()} pro Woche` : daysLeft === 0 ? $t('Ziel ist heute') : $t('Datum vorbei');
    }
    $('#bw-goal').innerHTML = `<button class="row bw-goal${reached ? ' done' : ''}" type="button" data-goal aria-label="${$t('Zielgewicht ändern')}">
      <i class="key line goal"></i>
      <span class="grow"><span class="row-title">${$t`Ziel ${esc(fmtKg(goal.kg))} ${wu()}`}</span><span class="row-sub">${$t`bis ${esc(goalDay(goal.date))}`}</span></span>
      <span class="row-value"><strong>${value}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${icon('chevronRight', 'chev')}
    </button>`;
  }

  // ---------- Eingabe ----------
  function setDate(key) {
    date = key;
    $('#bw-date-label').textContent = dayLabel(key);
    dateIn.max = today();
    dateIn.value = key;
    updateHint();
  }
  function updateHint() {
    const e = entryFor(date);
    hint.classList.remove('err');
    kgIn.classList.remove('invalid');
    hint.textContent = e ? $t`ersetzt ${fmtKg(e.kg)} ${wu()}` : '';
    const l = latest();
    kgIn.placeholder = l ? wInput(l.kg) : $t('0,0');
  }
  function showError(text) {
    hint.textContent = text;
    hint.classList.add('err');
    kgIn.classList.add('invalid');
  }
  async function save() {
    const { kg, error } = readKg(kgIn.value);
    if (error) { showError(error); kgIn.focus(); return; }
    const key = date;
    kgIn.value = '';
    kgIn.blur();
    await db.putBodyweight({ date: key, kg });
    toast(`${$t`${fmtKg(kg)} ${wu()} gespeichert`}${key === today() ? '' : `\u2003${dayLabel(key)}`}`);
    setDate(today());
  }
  function editEntry(key) {
    const e = entryFor(key);
    if (!e) return;
    setDate(key);
    kgIn.value = wInput(e.kg);
    const card = $('#bw-entry');
    card.scrollIntoView({ block: 'center', behavior: 'smooth' });
    flash(card, 'pulse-soft', 1200);
  }
  async function remove(key) {
    const e = entryFor(key);
    if (!e) return;
    swiper.forget();
    await db.deleteBodyweight(key);
    if (date === key) updateHint();
    undoBar($t`${fmtKg(e.kg)} ${wu()} gelöscht`, async () => { await db.putBodyweight(e); if (!s.closed && date === key) updateHint(); });
  }

  // ---------- Liste ----------
  function drawList() {
    const all = [...db.state.bodyweight].reverse();
    $('#bw-count').textContent = all.length || '';
    if (!all.length) {
      $('#bw-list').innerHTML = '<div class="card empty small">' + $t('Noch keine Einträge. Am besten morgens nach dem Aufstehen wiegen.') + '</div>';
      return;
    }
    const shown = showAll ? all : all.slice(0, PAGE);
    $('#bw-list').innerHTML = `<div class="list bw-list">${shown.map((b, i) => {
      const prev = all[i + 1];
      const d = prev ? b.kg - prev.kg : null;
      return `<div class="bw-row" data-date="${b.date}">
        <button class="row-del" type="button" data-del tabindex="-1">${icon('trash')}${$t('Löschen')}</button>
        <button class="row bw-main" type="button" data-entry>
          <span class="grow"><span class="row-title">${esc(dayTitle(b.date))}</span><span class="row-sub">${esc(fmtRelDay(fromKey(b.date)))}</span></span>
          <span class="row-value"><strong>${esc(fmtKg(b.kg))} ${wu()}</strong>${d != null ? `<small>${esc(fmtSigned(toW(d), 1))} ${wu()}</small>` : ''}</span>
        </button>
      </div>`;
    }).join('')}</div>
    ${!showAll && all.length > PAGE ? `<button class="btn btn-text" type="button" data-more>${$t('Alle anzeigen')}</button>` : ''}`;
  }

  function drawAll() { drawStats(); drawChart(); drawGoal(); drawList(); updateHint(); }

  // ---------- Ereignisse ----------
  const swiper = swipeRows(s.body, { row: '.bw-row', main: '.bw-main' });
  const fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  const onDateClick = () => { if (fine && dateIn.showPicker) { try { dateIn.showPicker(); } catch (e) { /* egal */ } } };
  const onDateChange = () => {
    const v = dateIn.value;
    if (!v) setDate(today());
    else if (v > today()) { toast($t('Das Datum liegt in der Zukunft')); setDate(today()); }
    else setDate(v);
  };
  dateIn.addEventListener('click', onDateClick);
  dateIn.addEventListener('change', onDateChange);
  dateIn.addEventListener('input', onDateChange);

  const offs = [
    on(s.body, 'click', '[data-range]', (e, b) => {
      range = b.dataset.range;
      s.body.querySelectorAll('[data-range]').forEach((x) => {
        x.classList.toggle('on', x === b);
        x.setAttribute('aria-selected', String(x === b));
      });
      drawChart();
    }),
    on(s.body, 'click', '[data-save]', save),
    on(s.body, 'keydown', '#bw-kg', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } }),
    on(s.body, 'input', '#bw-kg', () => { if (kgIn.classList.contains('invalid')) updateHint(); }),
    on(s.body, 'focusin', '#bw-kg', () => setTimeout(() => $('#bw-entry').scrollIntoView({ block: 'nearest' }), 320)),
    on(s.body, 'click', '[data-more]', () => { showAll = true; drawList(); }),
    on(s.body, 'click', '[data-goal]', editGoal),
    on(s.body, 'click', '[data-del]', (e, b) => remove(b.closest('.bw-row').dataset.date)),
    on(s.body, 'click', '[data-entry]', async (e, b) => {
      const key = b.closest('.bw-row').dataset.date;
      const entry = entryFor(key);
      if (!entry) return;
      const r = await actionSheet({
        title: `${fmtKg(entry.kg)} ${wu()}\u2003${dayTitle(key)}`,
        actions: [
          { label: $t('Bearbeiten'), value: 'edit', icon: 'pencil' },
          { label: $t('Löschen'), value: 'del', icon: 'trash', danger: true },
        ],
      });
      if (r === 'edit') editEntry(key);
      if (r === 'del') remove(key);
    }),
    db.subscribe((store) => { if (store === 'bodyweight' || store === 'settings' || store === 'all') drawAll(); }),
  ];

  function cleanup() {
    offs.forEach((f) => f());
    swiper.destroy();
    if (chart) chart.destroy();
    dateIn.removeEventListener('click', onDateClick);
    dateIn.removeEventListener('change', onDateChange);
    dateIn.removeEventListener('input', onDateChange);
  }

  setDate(today());
  drawAll();
  return s;
}
