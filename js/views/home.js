// Startseite: Hinweisleisten (laufendes Workout, Backup-Erinnerung), darunter die Kacheln (TILES): „Heute dran“ (nur, wenn ein
// Workout offen ist), „Streak“ mit
// aufklappbarem Wochenplan, Koerpergewicht, Diese Woche (mit haengendem Faultier), Jahresvorsaetze (in Erprobung), Hauptsport und Muskel-Mensch
// (Woche | Erholung). Gestartet wird ueber den Play-Knopf in der Tab-Leiste.
// Gedrueckt halten und ziehen aendert die Reihenfolge (lib/tile-sort.js, settings.homeOrder). Solange alles flach ist,
// lassen sich Kacheln auch aus- und wieder einblenden, und es geht zurueck zur Anordnung ab Werk. Ohne eigene Reihenfolge
// steht der Hauptsport an Trainingstagen oben, weil er dann etwas fragt, sonst ganz unten.
// Kacheln mit data-zoom gehen in ihre Seite auf und schrumpfen beim Zurueck wieder hinein (router.js).

import { $t } from '../lib/i18n.js';
import { pageHead } from '../components/header.js';
import { sloth } from '../components/sloth.js';
import { bodyCardInner, getBodyMode, setBodyMode } from '../components/body-card.js';
import { recharge, growFigures } from '../components/body-map.js';
import { openBodyweight, openQuickWeight } from '../components/bodyweight-sheet.js';
import { openSearchAll, bindPullSearch } from '../components/search-all.js';
import { reviewYear } from '../lib/year-review.js';
import { sportCard, sportRows, sportHref, bindSportCard } from '../components/sport-card.js';
import { wishForEvent } from '../components/sloth-wish.js';
import { streakCard, togglePlan, playStreak } from '../components/dot-gauge.js';
import { openDayPlan } from '../components/plan-parts.js';
import { tileSort, layoutTiles } from '../lib/tile-sort.js';
import { hasPlan, weekPlan, todayPlan } from '../lib/plan.js';
import { streak, pauseOn } from '../lib/streak.js';
import { tracksWeight, setupState } from '../lib/setup.js';
import { runningIcon, runningText, startWorkout } from '../lib/workout.js';
import { cycleRing, ringState, cycleLines } from '../components/cycle-ring.js';
import { energyHTML, periodButton, bindCycleInputs } from '../components/cycle-sheet.js';
import * as cy from '../lib/cycle.js';
import { vowTile } from '../components/vow-parts.js';
import { sport, sports, sportIcon, sportLabel, countBySport, doneEntries, weekdayIdx, WEEKDAYS } from '../lib/sport.js';
import { trial, vowsOn, systemOn } from '../lib/trial.js';
import { todayCard } from '../components/today-card.js';
import { nextStep, skipLate } from '../lib/next-step.js';
import { missingRowHTML, openMissing } from '../components/missing-sheet.js';
import * as db from '../db.js';
import { zoomNext } from '../router.js';
import { latest, avgChange, weightGoal, goalBase } from '../lib/bodyweight.js';
import { rollSwap } from '../lib/roll.js';
import { undoBar } from '../components/undo.js';
import { sessionVolume, sessionWorkSets, sessionDuration } from '../lib/stats.js';
import { exportBackup, backupDue, backupReason, daysSinceBackup } from '../lib/backup.js';
import { adHTML, bindAds } from '../components/ad.js';
import { icon } from '../lib/icons.js';
import { on, esc, toast } from '../lib/dom.js';
import { fmtDayMonthShort, fmtKg, fmtW, wu, fmtVolume, fmtClock, dateKey, startOfWeek, addDays } from '../lib/format.js';

/** Begruessung oben links nach Tageszeit: 4–11 Uhr Morgen, 11–17 Uhr Mittag, sonst Abend */
export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h >= 4 && h < 11) return $t('Guten Morgen');
  if (h >= 11 && h < 17) return $t('Guten Mittag');
  return $t('Guten Abend');
}
const headSub = (d) => fmtDayMonthShort(d); // kurz („12. Dez.“), damit es neben die Begruessung passt

/** Abgeschlossene Workouts der aktuellen Woche (Mo–So) */
export function weekSummary(now = new Date()) {
  const from = startOfWeek(now).getTime();
  const to = addDays(startOfWeek(now), 7).getTime();
  const list = db.doneSessions().filter((s) => { const t = new Date(s.startedAt).getTime(); return t >= from && t < to; });
  return {
    count: list.length,
    sets: list.reduce((n, s) => n + sessionWorkSets(s), 0),
    volume: list.reduce((v, s) => v + sessionVolume(s), 0),
  };
}

/** Laufendes Workout: immer ganz oben */
function runHTML() {
  let out = '';
  const a = db.activeSession();
  if (a) {
    // Das Workout geht aus dieser Leiste auf und schrumpft beim Zurueck-Pfeil wieder hinein
    out += `<a class="banner" href="#/workout" data-zoom="workout">${icon(runningIcon(a))}
      <span class="grow">${runningText(a)}\u2003<span class="num" id="run-clock">${fmtClock(sessionDuration(a))}</span>
        <span class="banner-sub">${esc(a.name)}</span></span>
      <span class="banner-action">${$t('Fortsetzen')}</span></a>`;
  }
  return out;
}
/** Hinweise, die warten koennen: Jahresrueckblick und Sicherung */
function notesHTML() {
  let out = '';
  const year = reviewYear();
  if (year && (db.state.settings.yearSeen || 0) < year) {
    out += `<div class="banner banner-soft year-banner"><span class="icon-disc sm">${icon('star')}</span>
      <a class="grow" href="#/rueckblick/${year}">${$t`Dein Jahr ${year}`}<span class="banner-sub">${$t('Dein Faultier klettert durch deine Erfolge')}</span></a>
      <button class="icon-btn plain sm" type="button" data-year-close="${year}" aria-label="${$t('Ausblenden')}">${icon('close')}</button></div>`;
  }
  if (backupDue()) {
    const d = daysSinceBackup();
    out += `<div class="banner banner-soft backup-banner" id="backup-banner">
      <span class="icon-disc sm">${icon('download')}</span>
      <button class="grow" type="button" data-backup>${backupReason()}<span class="banner-sub">${d == null ? $t('Jetzt sichern') : $t`Letzte Sicherung vor ${d} Tagen. Jetzt sichern`}</span></button>
      <button class="icon-btn plain sm" type="button" data-snooze aria-label="${$t('Erinnerung für 7 Tage ausblenden')}">${icon('close')}</button>
    </div>`;
  }
  return out;
}

/** Hinweise ueber den Kacheln */
const bannersHTML = () => runHTML() + notesHTML();

/**
 * Woche geschafft: Alle Workouts, die der Wochenplan fuer diese Woche vorsieht, sind erledigt. Dann ist die Kachel
 * „Diese Woche“ im Kopf gruen mit Haken, sonst bleibt sie, wie sie ist (Wunsch des Nutzers). Beim ersten Mal, einmal je Woche,
 * wird aus dem Kalender der Haken und das Gruen laeuft durch den Schriftzug.
 */
function weekDone(now = new Date()) {
  if (!hasPlan()) return streak(now).week.ok; // Ziel ohne feste Tage
  const wp = weekPlan(now, now);
  return wp.slots.length > 0 && wp.slots.every((s) => s.done);
}
const DONE_KEY = db.localKey('training-week-done');
let playUntil = 0; // solange laeuft die Bewegung: Ein Neuzeichnen darf sie nicht abbrechen
let aside = false; // die Seite liegt noch neben dem Bild (router.js, data-peek): Was es nur einmal gibt, wartet
/** true nur beim ersten Mal in dieser Woche */
function firstDone(now = new Date()) {
  const week = dateKey(startOfWeek(now));
  try {
    if (localStorage.getItem(DONE_KEY) === week) return Date.now() < playUntil;
    localStorage.setItem(DONE_KEY, week);
  } catch (e) { return false; }
  playUntil = Date.now() + 2500;
  return true;
}

const hasToday = () => trial('next') || systemOn();
/**
 * In Erprobung („next“): Oben steht immer der naechste Schritt: das Workout, das laut Wochenplan heute noch offen ist (ein Tipp
 * zeigt es, der Knopf startet es), ein verpasstes zum Nachholen oder das naechste. An Sporttagen folgt darunter die Frage nach
 * dem Hauptsport. -> { html, asked: Sportarten, die hier stehen und keine eigene Karte brauchen }
 */
function todayTile(now = new Date()) {
  // „Plan, Sport und Balance“: eigene Kachel mit allem zu Training und Sport, der Sport hat dann keine eigene mehr
  if (systemOn()) return { html: tileOn('today') ? todayCard(now) : '', asked: sports() };
  if (!hasToday() || !tileOn('today')) return { html: '', asked: [] };
  const sportsOn = tileOn('sport') ? (o) => sportRows(now, o) : () => [];
  const asks = sportsOn().length > 0;
  const w = workoutPart(asks);
  const rows = sportsOn({ done: !!w && w.due });
  if (!w && !rows.length) return { html: '', asked: [] };
  const main = w || { zoom: 'sport', href: sportHref(rows[0].sp), label: $t('Hauptsport'), html: `<span class="tile-head">${icon('calendar')}<span>${$t('Heute dran')}</span></span>` };
  return { asked: rows.map((r) => r.sp), html: `<section class="card tile today-tile" data-zoom="${esc(main.zoom)}">
      <a class="stretch-link" href="${esc(main.href)}" aria-label="${main.label}"></a>
      ${main.html}${rows.map((r) => r.html).join('')}
    </section>` };
}
/** Das Workout in der Kachel -> { zoom, href, label, html, due: heute offen } oder null */
function workoutPart(asks) {
  if (db.activeSession() || pauseOn(dateKey())) return null;
  const part = (t, html, due) => ({ zoom: 'tpl-' + t.id, href: '#/workouts/' + t.id, label: $t`„${esc(t.name)}“ ansehen`, html, due });
  const t = todayPlan().open;
  if (t) return part(t, startHTML(t, $t('Heute dran')), true);
  const n = nextStep();
  if (!n) return null;
  if (n.kind === 'late') return part(n.slot.t, startHTML(n.slot.t, $t`Von ${WEEKDAYS[n.slot.day]} noch offen`, true), true);
  const day = n.next.inDays === 1 ? $t('morgen') : n.next.inDays < 7 ? WEEKDAYS[weekdayIdx(n.next.date)] : fmtDayMonthShort(n.next.date);
  // Mit einer Frage nach dem Sport darunter ist der Tag nicht frei
  const head = n.kind === 'done' ? (asks ? $t('Workout geschafft') : $t('Für heute geschafft')) : asks ? $t('Heute kein Workout') : $t('Heute frei');
  return part(n.next.t, `<span class="tile-head">${icon(n.kind === 'done' ? 'check' : 'calendar')}<span>${head}</span></span>
      <span class="next-line">${$t`Als Nächstes: <strong>${esc(n.next.t.name)}</strong>, ${esc(day)}`}</span>`, false);
}
/** Nur der Name: Uebungen und Dauer stehen auf der Seite des Workouts (Wunsch des Nutzers) */
function startHTML(t, head, late = false) {
  return `<span class="tile-head">${icon('dumbbell')}<span>${head}</span>${late ? `<button class="icon-btn plain sm late-skip" type="button" data-late-skip aria-label="${$t('Diese Woche auslassen')}">${icon('close')}</button>` : ''}</span>
      <span class="today-row"><span class="grow today-name">${esc(t.name)}</span>
        <button class="btn btn-sm" type="button" data-today="${esc(t.id)}">${late ? $t('Nachholen') : $t('Starten')}</button></span>`;
}

/** Kachel Koerpergewicht. Gewicht verfolgen ist abschaltbar (Einrichtung, Einstellungen), dann gibt es sie nicht */
function bwHTML() {
  if (!tracksWeight()) return '';
  const l = latest();
  const ch = avgChange(7);
  let enter = ''; // heute noch nichts eingetragen: eigener Knopf in der Kachel, ohne Umweg ueber das Menue
  let delta = '';
  if (ch != null) {
    const r = Math.round(ch * 10) / 10;
    // Mit Zielgewicht: gruen, wenn es in Richtung Ziel geht, sonst rot (ohne Ziel bleibt die Zeile grau)
    const g = weightGoal();
    const down = g ? g.kg <= (g.startKg ?? goalBase() ?? g.kg) : null;
    const tone = !g || r === 0 ? '' : (r < 0) === down ? 'good' : 'bad';
    const sign = r > 0 ? '+' : r < 0 ? '−' : '±';
    // Die Veraenderung steht klein neben der Zahl, damit die Kachel flacher wird
    delta = `<span class="bw-delta ${tone}"><span class="bw-d-num"><span data-roll="bw-ch">${sign}${esc(fmtW(Math.abs(r), 1))}</span> ${wu()}</span><span>${$t('7 Tage')}</span></span>`;
  }
  if (!l || l.date !== dateKey(new Date())) enter = `<button class="bw-today" type="button" data-bw-today>${$t`${icon('plus')}Heute eintragen`}</button>`;
  return `<div class="card tile bw-tile${enter ? '' : ' entered'}">
      <button class="stretch-link" type="button" data-bw aria-label="${$t('Körpergewicht öffnen')}"></button>
      <span class="tile-head">${icon('scale')}<span>${$t('Körpergewicht')}</span></span>
      <span class="bw-row"><span class="big-md"><span data-roll="bw-kg">${l ? esc(fmtKg(l.kg)) : '–'}</span><span class="unit">${wu()}</span></span>${delta}</span>
      ${enter}
    </div>`;
}

/** Kachel „Diese Woche“ mit dem haengenden Faultier */
function weekHTML() {
  const w = weekSummary();
  // Unter der Zahl der Workouts nur das Volumen der Woche, etwas groesser (Zahl gross, Einheit klein)
  const vol = w.volume > 0 ? fmtVolume(w.volume).split(' ') : null;
  const weekLine = !w.count ? '<div class="tile-line"><span>' + $t('Noch kein Training') + '</span></div>'
    : vol ? `<div class="tile-vol"><span class="num">${esc(vol[0])}</span><span class="unit">${esc(vol[1])}</span></div>`
    : '';

  // Hauptsport diese Woche als eigene Zeile, z. B. „2× Badminton“
  const sportLine = countBySport(doneEntries(startOfWeek(new Date()).getTime(), addDays(startOfWeek(new Date()), 7).getTime()))
    .map((x) => `<div class="tile-line"><i class="pt sport"></i><span>${esc(x)}</span></div>`).join('');

  const done = weekDone();
  const play = done && !aside && firstDone();
  const mark = play ? `<span class="week-mark">${icon('calendar')}${icon('check')}</span>` : icon(done ? 'check' : 'calendar');

  // Das Faultier liegt neben dem Link (Antippen = Spruch, nicht Statistik); ab 10 Workouts braucht die Zahl den Platz.
  return `<div class="tile-wrap">
      <a class="card card-tap tile ${done ? 'week-done' : ''} ${play ? 'week-play' : ''}" href="#/statistik/woche" data-zoom="woche"${play ? ' data-once="week-play"' : ''}>
        <span class="tile-head">${mark}<span class="week-name">${$t('Diese Woche')}</span>${done ? '<span class="sr-only">' + $t(': Woche geschafft') + '</span>' : ''}</span>
        <span class="big-md"><span data-roll="wk-n">${w.count}</span><span class="unit">${w.count === 1 ? $t('Workout##Anzahl') : $t('Workouts##Anzahl')}</span></span>
        ${weekLine}
        ${sportLine}
      </a>
      ${w.count < 10 ? sloth('hang', { cls: 'sloth-tile' }) : ''}
    </div>`;
}

/**
 * Kachel „Zyklus“ (nur eingeschaltet, lib/cycle.js): Tag und Schaetzung, darunter das, was gerade ansteht: Beginn oder Ende
 * der Periode, sonst die Frage nach der Tagesform und nach der Antwort die Empfehlung fuer heute.
 */
function cycleHTML() {
  if (cy.isPending()) {
    return `<a class="card card-tap tile cy-tile cy-new" href="#/zyklus" data-zoom="zyklus"><span class="tile-head">${icon('drop')}<span>${$t('Zyklus')}</span></span>
      <span class="cy-t-line">${$t('Zyklus jetzt einrichten')}${icon('chevronRight')}</span></a>`;
  }
  if (!cy.isOn() || !cy.cfg().tile) return '';
  const t = dateKey(), st = ringState(), l = cycleLines(st), f = st.f, e = cy.entry(t);
  const open = cy.openPeriod();
  const ask = !st.day || (f && !open && cy.periodOn(t) == null && f.from <= t) || (open && cy.gap(open.start, t) + 1 >= cy.usualBleed());
  const felt = e && (e.energy != null || e.pain != null || (e.sym || []).length);
  const a = felt ? cy.advice() : null;
  return `<section class="card tile cy-tile">
      <a class="stretch-link" href="#/zyklus" data-zoom="zyklus" aria-label="${$t('Zyklus öffnen')}"></a>
      <div class="cy-t-top">
        <div class="grow"><span class="tile-head">${icon('drop')}<span>${$t('Zyklus')}</span></span>
          <span class="big-md">${st.day ? $t`Tag <span data-roll="cy-t">${st.day}</span>` : '–'}</span>
          <span class="tile-line">${st.day ? l.short : $t('Trag deine letzte Periode ein')}</span></div>
        ${cycleRing(st, { mini: true })}
      </div>
      ${ask ? periodButton('btn btn-secondary btn-sm cy-t-btn') : ''}
      ${a ? `<span class="cy-t-line">${icon('dumbbell')}<span class="grow">${a.title}</span></span>` : ask ? '' : `<span class="cy-t-q">${$t('Wie geht es dir heute?')}</span>${energyHTML(t, null)}`}
    </section>`;
}

// Kacheln in der Reihenfolge ab Werk: Name und Symbol fuer das Sortieren, half: teilt sich die Zeile mit der naechsten
const TILES = {
  today: { name: () => (systemOn() ? $t('Heute') : $t('Heute dran')), icon: () => (systemOn() ? 'calendar' : 'dumbbell') },
  goal: { name: () => $t('Streak'), icon: 'flame' },
  bw: { name: () => $t('Körpergewicht'), icon: 'scale', half: true },
  week: { name: () => $t('Diese Woche'), icon: 'calendar', half: true },
  cycle: { name: () => $t('Zyklus'), icon: 'drop' },
  vows: { name: () => $t('Jahresvorsätze'), icon: 'flag' },
  sport: { name: () => (sport() ? sportLabel() : ''), icon: () => sportIcon() },
  body: { name: () => $t('Muskeln'), icon: 'body' },
};
/** Kacheln, die es gerade gibt, in ihrer Reihenfolge -> [{ id, name, icon, on }] */
function homeTiles() {
  const there = { today: hasToday(), cycle: cy.isOn(), vows: vowsOn(), sport: !!sport() && !systemOn() };
  return tileOrder(false).filter((id) => there[id] !== false).map((id) => {
    const t = TILES[id];
    return { id, name: t.name(), icon: typeof t.icon === 'function' ? t.icon() : t.icon, on: tileOn(id) };
  });
}
const bodyExtra = (mode) => (mode === 'week' && trial('missing') ? missingRowHTML() : '');
const tileOn = (id) => (id === 'bw' ? tracksWeight() : id === 'cycle' ? !!cy.cfg().tile : !(db.state.settings.homeHidden || []).includes(id));
/** Kachel zeigen oder ausblenden; Koerpergewicht und Zyklus haben denselben Schalter auch auf ihrer Seite */
function setTile(id, on) {
  if (id === 'bw') return db.saveSettings({ trackWeight: on });
  if (id === 'cycle') return cy.saveCfg({ tile: on });
  const rest = (db.state.settings.homeHidden || []).filter((x) => x !== id);
  return db.saveSettings({ homeHidden: on ? rest : [...rest, id] });
}

function tileOrder(sportTop) {
  const own = db.state.settings.homeOrder;
  if (!own) return sportTop ? ['today', 'goal', 'bw', 'week', 'cycle', 'sport', 'vows', 'body'] : ['today', 'goal', 'bw', 'week', 'cycle', 'vows', 'body', 'sport'];
  const ids = Object.keys(TILES);
  const miss = ids.filter((id) => !own.includes(id)), first = (id) => id === 'today';
  // „Heute dran“ gehoert nach oben, auch wenn die eigene Reihenfolge noch aus der Zeit davor stammt
  return [...miss.filter(first), ...own.filter((id) => ids.includes(id)), ...miss.filter((id) => !first(id))];
}
const nameHTML = (t) => `<span class="tile-name" aria-hidden="true">${icon(typeof t.icon === 'function' ? t.icon() : t.icon)}<span class="grow">${esc(t.name())}</span>${icon('grip')}</span>`;

export function render(root) {
  const now = new Date();
  let mode = getBodyMode();
  const active = db.activeSession();
  let editing = false; // Startseite wird umgestellt, alle Kacheln sind flach
  let held = false;    // eine davon ist gerade in der Hand: erst danach neu zeichnen
  root.innerHTML = `
    ${pageHead({
      title: greeting(now),
      subtitle: headSub(now),
      cls: 'inline', // Datum neben der Begruessung: spart eine Zeile
      actions: `<button class="icon-btn" type="button" data-search aria-label="${$t('Suche')}">${icon('search')}</button><a class="icon-btn" href="#/einstellungen" aria-label="${$t('Einstellungen')}" data-zoom="einstellungen">${icon('gear')}</a>`,
    })}
    <div class="stack">
      <div class="contents" id="home-banners">${bannersHTML()}</div>
      <div class="home-grid" id="home-grid"></div>
      <div class="home-more" id="home-more"></div>
      <div class="contents" id="home-ad">${active ? '' : adHTML('start')}</div>
      <div class="contents" id="home-new">${newHTML(active)}</div>
    </div>`;

  const grid = root.querySelector('#home-grid');
  const boxes = {}; // id -> { el, html }: Kachel und was zuletzt darin stand
  const card = document.createElement('section');
  Object.assign(card, { className: 'card body-card', id: 'body-card' });
  card.dataset.zoom = 'muskeln';

  /** Eine Kachel zeichnen, nur bei Aenderung: sonst bricht ihre Bewegung ab. Leer (kein Hauptsport) = keine Kachel */
  const drawTile = (id, make) => {
    const t = TILES[id], html = tileOn(id) ? make() : '';
    let b = boxes[id];
    if (!html) { if (b) b.el.remove(); delete boxes[id]; return; }
    if (b && b.html === html) return;
    const fill = (box) => { box.innerHTML = nameHTML(t) + (id === 'body' ? '' : html); if (id === 'body') { card.innerHTML = html; box.append(card); } };
    if (b) { b.html = html; rollSwap(b.el, fill); } else {
      b = boxes[id] = { html, el: document.createElement('div') };
      b.el.className = 'home-tile';
      b.el.dataset.tile = id;
      if (t.half) b.el.dataset.half = '';
      fill(b.el);
    }
    if (id === 'goal' && !aside) playStreak(b.el);
  };
  const drawTiles = () => {
    aside = 'peek' in root.dataset;
    const today = todayTile(), c = sportCard(new Date(), today.asked);

    drawTile('today', () => today.html);
    drawTile('bw', bwHTML);
    drawTile('week', weekHTML);
    drawTile('cycle', cycleHTML);
    drawTile('vows', () => (vowsOn() ? vowTile() : ''));
    drawTile('sport', () => c.html);
    drawTile('body', () => bodyCardInner(mode, { extra: bodyExtra(mode) }));
    drawTile('goal', () => streakCard());
    const want = tileOrder(c.top).filter((id) => boxes[id]).map((id) => boxes[id].el);
    if (want.some((n, i) => grid.children[i] !== n)) grid.append(...want);
    layoutTiles(grid);
  };
  /** Unter dem Raster: beim Umstellen das Ausgeblendete und der Weg zurueck („Fertig“ schwebt darunter, lib/tile-sort.js); sind alle Kacheln weg, der Weg dorthin */
  const more = root.querySelector('#home-more');
  let moreWas = '';
  const drawMore = () => {
    const off = homeTiles().filter((t) => !t.on);
    const html = editing ? `${off.length ? `<p class="field-label">${$t('Ausgeblendet')}</p>
        ${off.map((t) => `<button class="tile-add" type="button" data-tile-on="${t.id}" aria-label="${$t`„${esc(t.name)}“ wieder anzeigen`}">${icon(t.icon)}<span class="grow">${esc(t.name)}</span>${icon('plus')}</button>`).join('')}` : ''}${off.length || db.state.settings.homeOrder ? `<button class="btn btn-secondary" type="button" data-tile-reset>${icon('undo')}${$t('Ursprüngliche Anordnung')}</button>` : ''}`
      : grid.children.length ? '' : `<button class="btn btn-secondary" type="button" data-tile-edit>${$t('Startseite anpassen')}</button>`;
    if (html !== moreWas) more.innerHTML = moreWas = html;
  };
  drawTiles();
  drawMore();
  // In Erprobung: eine Anzeige unter den Kacheln; nicht beim Umstellen und nicht, solange ein Workout laeuft
  const drawAd = () => { root.querySelector('#home-ad').innerHTML = editing || db.activeSession() ? '' : adHTML('start'); };
  const redraw = () => {
    if (held) return;
    if (editing) { sort.change(() => { drawTiles(); drawMore(); }); return; }
    root.querySelector('#home-banners').innerHTML = bannersHTML();
    drawTiles();
    drawMore();
    drawAd();
    root.querySelector('#home-new').innerHTML = newHTML(db.activeSession());
  };
  const sort = tileSort(grid, {
    more,
    field: (id) => `${icon('eyeOff')}<span>${$t`„${esc(TILES[id].name())}“ ausblenden`}</span>`,
    done: $t('Fertig'),
    onEdit: () => { editing = true; drawMore(); drawAd(); },
    onLift: () => { held = true; },
    onHide: (id) => {
      setTile(id, false); // steht sofort im Speicher
      drawTiles();
      drawMore(); // dort holt ein Tipp sie zurueck, darum hier keine Leiste zum Rueckgaengigmachen
    },
    onDrop: (ids, changed) => {
      held = false;
      if (changed) {
        // Kacheln, die es gerade nicht gibt (kein Hauptsport), behalten ihren Platz hinter ihrer Vorgaengerin
        const all = tileOrder(false), order = [...ids];
        all.forEach((id, i) => { if (!order.includes(id)) order.splice(i ? order.indexOf(all[i - 1]) + 1 : 0, 0, id); });
        db.saveSettings({ homeOrder: order });
      }
      drawTiles();
      drawMore();
    },
    onDone: () => { editing = held = false; redraw(); },
  });
  /** Alles zeigen, Reihenfolge ab Werk */
  const resetTiles = async () => {
    const { homeOrder, homeHidden, trackWeight } = db.state.settings, tile = cy.isOn() ? cy.cfg().tile : null;
    if (tile === false) cy.saveCfg({ tile: true });
    await db.saveSettings({ homeOrder: null, homeHidden: [], trackWeight: true });
    undoBar($t('Anordnung zurückgesetzt'), async () => {
      if (tile === false) cy.saveCfg({ tile });
      await db.saveSettings({ homeOrder, homeHidden, trackWeight });
    });
  };

  // Am Tag eines Spiels oder Turniers wuenscht das Faultier viel Erfolg, sobald Start ruhig dasteht
  let gone = false;
  const wish = () => setTimeout(() => { if (!gone && !('peek' in root.dataset) && !setupState()) wishForEvent(); }, 900);
  window.splashDone.then(wish);
  // Zwischen den Menues hergewischt (router.js): Jetzt erst ist die Seite zu sehen
  const onShown = () => { drawTiles(); if (boxes.goal) playStreak(boxes.goal.el); wish(); };
  root.addEventListener('shown', onShown);

  // Laufende Dauer im Banner. Begruessung und Datum ziehen mit, wenn die Seite lange offen war
  // oder die App aus dem Hintergrund zurueckkommt (iOS laedt sie dann nicht neu).
  const head = root.querySelector('.page-head');
  let headKey = `${dateKey(now)} ${now.getHours()}`;
  let sportMin = Math.floor(Date.now() / 60000);
  const clock = setInterval(() => {
    const a = db.activeSession();
    const c = root.querySelector('#run-clock');
    if (a && c) c.textContent = fmtClock(sessionDuration(a));
    // Die Sport-Karte wechselt mit der Uhr (Training beginnt, ist vorbei, neuer Tag): einmal pro Minute pruefen
    if (Math.floor(Date.now() / 60000) !== sportMin) {
      sportMin = Math.floor(Date.now() / 60000);
      if (!editing) drawTiles();
    }
    const d = new Date();
    const key = `${dateKey(d)} ${d.getHours()}`;
    if (key === headKey || !head) return;
    if (key.split(' ')[0] !== headKey.split(' ')[0]) { redraw(); wish(); } // neuer Tag: anderes Workout dran
    headKey = key;
    head.querySelector('h1').textContent = greeting(d);
    head.querySelector('.subtitle').textContent = headSub(d);
  }, 1000);

  // Backup-Banner wegwischen (= 7 Tage ausblenden)
  let drag = null;
  const snooze = async () => {
    await db.saveSettings({ backupSnoozeUntil: addDays(new Date(), 7).toISOString() });
    toast($t('Erinnerung für 7 Tage ausgeblendet'));
  };
  const onDown = (e) => {
    const b = e.target.closest('#backup-banner');
    if (!b || e.target.closest('[data-snooze]')) return;
    drag = { b, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, dx: 0 };
  };
  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      if (Math.abs(dx) < 10) return;
      drag.on = true;
      drag.b.classList.add('dragging');
      try { drag.b.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
    }
    drag.dx = dx;
    drag.b.style.transform = `translateX(${dx}px)`;
    drag.b.style.opacity = String(Math.max(0.2, 1 - Math.abs(dx) / 260));
  };
  const onUp = (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag;
    drag = null;
    if (!d.on) return;
    d.b.classList.remove('dragging');
    if (Math.abs(d.dx) > 90) {
      d.b.style.transform = `translateX(${d.dx > 0 ? 120 : -120}%)`;
      d.b.style.opacity = '0';
      setTimeout(snooze, 180);
    } else {
      d.b.style.transform = '';
      d.b.style.opacity = '';
    }
    // Klick nach dem Wischen unterdruecken
    const stop = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    d.b.addEventListener('click', stop, { capture: true, once: true });
    setTimeout(() => d.b.removeEventListener('click', stop, { capture: true }), 60);
  };
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerup', onUp);
  root.addEventListener('pointercancel', onUp);

  const offs = [
    on(card, 'click', '[data-bodymode]', (e, b) => {
      e.stopPropagation();
      mode = b.dataset.bodymode;
      setBodyMode(mode);
      growFigures(card, () => { card.innerHTML = boxes.body.html = bodyCardInner(mode, { extra: bodyExtra(mode) }); });
      if (mode === 'recovery') recharge(card); // erholte Muskeln laden sich auf
    }),
    on(root, 'click', '[data-today]', (e, b) => {
      const t = db.template(b.dataset.today);
      if (!t || b.disabled) return;
      b.disabled = true; // Doppeltipp
      zoomNext('tpl-' + t.id); // das Workout geht aus der Kachel auf
      startWorkout(t);
    }),
    on(root, 'click', '[data-late-skip]', () => { const undo = skipLate(nextStep().slot); redraw(); undoBar($t('Diese Woche ausgelassen'), () => { undo(); redraw(); }); }),
    on(root, 'click', '[data-missing]', () => openMissing()),
    on(root, 'click', '[data-bw]', () => openBodyweight()),
    on(root, 'click', '[data-bw-today]', () => openQuickWeight()),
    on(root, 'click', '[data-plan-toggle]', (e, b) => togglePlan(b)),
    on(root, 'click', '[data-plan-day]', (e, b) => openDayPlan(Number(b.dataset.planDay))),
    on(root, 'click', '[data-search]', () => openSearchAll()),
    bindPullSearch(root, head, () => editing),
    on(more, 'click', '[data-tile-on]', (e, b) => setTile(b.dataset.tileOn, true)),
    on(more, 'click', '[data-tile-reset]', resetTiles),
    on(more, 'click', '[data-tile-edit]', () => sort.edit()),
    on(root, 'click', '[data-year-close]', (e, b) => db.saveSettings({ yearSeen: Number(b.dataset.yearClose) })),
    on(root, 'click', '[data-snooze]', snooze),
    on(root, 'click', '[data-backup]', async () => {
      const r = await exportBackup();
      if (r.ok) toast(r.shared ? $t('Backup erstellt') : $t`Backup gespeichert: ${r.name}`);
    }),
    bindSportCard(root),
    bindAds(root),
    bindCycleInputs(grid),
    sort.off,
    db.subscribe(redraw),
  ];
  return () => {
    offs.forEach((f) => f());
    clearInterval(clock);
    gone = true;
    root.removeEventListener('shown', onShown);
    root.removeEventListener('pointerdown', onDown);
    root.removeEventListener('pointermove', onMove);
    root.removeEventListener('pointerup', onUp);
    root.removeEventListener('pointercancel', onUp);
  };
}


function newHTML(active) {
  return active ? '' : `<div class="btn-row start-more"><a class="btn btn-text" href="#/vorlage/neu">${$t`${icon('plus')}Neues Workout`}</a></div>`;
}
