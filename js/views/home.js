// Startseite: Hinweisleisten (laufendes Workout, Backup-Erinnerung), Kacheln Koerpergewicht
// und Diese Woche (mit haengendem Faultier), Startknopf (ohne Scrollen erreichbar; laut Wochenplan gleich mit
// dem Workout, das heute dran ist), Karte des Hauptsports (an Trainingstagen oben mit Frage, sonst unten),
// Wochenplan auf einen Blick, Muskel-Mensch (Woche | Erholung).
// Kacheln mit data-zoom gehen in ihre Seite auf und schrumpfen beim Zurueck wieder hinein (router.js).

import { pageHead } from '../components/header.js';
import { sloth } from '../components/sloth.js';
import { bodyCardInner, getBodyMode, setBodyMode } from '../components/body-card.js';
import { breathe } from '../components/body-map.js';
import { openBodyweight, openQuickWeight } from '../components/bodyweight-sheet.js';
import { sportCard, bindSportCard } from '../components/sport-card.js';
import { planCard } from '../components/plan-parts.js';
import { streakCard, togglePlan, playStreak } from '../components/dot-gauge.js';
import { skinOn } from '../lib/skin.js';
import { todayPlan, hasPlan, weekPlan } from '../lib/plan.js';
import { startWorkout, runningIcon, runningText } from '../lib/workout.js';
import { templateMinutes, fmtEstimate } from '../lib/estimate.js';
import { sport, doneEntries, eventKind, weekdayIdx, WEEKDAYS } from '../lib/sport.js';
import { zoomNext } from '../router.js';
import * as db from '../db.js';
import { latest, avgChange, weightGoal, goalBase } from '../lib/bodyweight.js';
import { rollSwap } from '../lib/roll.js';
import { sessionVolume, sessionWorkSets, sessionDuration } from '../lib/stats.js';
import { exportBackup, backupDue, daysSinceBackup } from '../lib/backup.js';
import { icon } from '../lib/icons.js';
import { on, esc, toast } from '../lib/dom.js';
import { fmtDateShort, fmtDayMonthShort, fmtKg, fmtNum, fmtVolume, fmtClock, dateKey, startOfWeek, addDays } from '../lib/format.js';

/** Begruessung oben links nach Tageszeit: 4–11 Uhr Morgen, 11–17 Uhr Mittag, sonst Abend */
export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h >= 4 && h < 11) return 'Guten Morgen';
  if (h >= 11 && h < 17) return 'Guten Mittag';
  return 'Guten Abend';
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

function bannersHTML() {
  let out = '';
  const a = db.activeSession();
  if (a) {
    // Das Workout geht aus dieser Leiste auf und schrumpft beim Zurueck-Pfeil wieder hinein
    out += `<a class="banner" href="#/workout" data-zoom="workout">${icon(runningIcon(a))}
      <span class="grow">${runningText(a)}\u2003<span class="num" id="run-clock">${fmtClock(sessionDuration(a))}</span>
        <span class="banner-sub">${esc(a.name)}</span></span>
      <span class="banner-action">Fortsetzen</span></a>`;
  }
  if (backupDue()) {
    const d = daysSinceBackup();
    out += `<div class="banner banner-soft backup-banner" id="backup-banner">
      <span class="icon-disc sm">${icon('download')}</span>
      <button class="grow" type="button" data-backup>${d == null ? 'Noch keine Sicherung' : `Letzte Sicherung vor ${d} Tagen`}<span class="banner-sub">Jetzt sichern</span></button>
      <button class="icon-btn plain sm" type="button" data-snooze aria-label="Erinnerung für 7 Tage ausblenden">${icon('close')}</button>
    </div>`;
  }
  return out;
}

/**
 * Woche geschafft: Alle Workouts, die der Wochenplan fuer diese Woche vorsieht, sind erledigt. Dann ist die Kachel
 * „Diese Woche“ gruen mit Haken; beim ersten Mal (einmal je Woche) fuellt sie sich sanft von unten.
 */
function weekDone(now = new Date()) {
  if (!hasPlan()) return false;
  const wp = weekPlan(now, now);
  return wp.slots.length > 0 && wp.slots.every((s) => s.done);
}
const DONE_KEY = db.localKey('training-week-done');
/** true nur beim ersten Mal in dieser Woche */
function firstDone(now = new Date()) {
  const week = dateKey(startOfWeek(now));
  try {
    if (localStorage.getItem(DONE_KEY) === week) return false;
    localStorage.setItem(DONE_KEY, week);
  } catch (e) { return false; }
  return true;
}

function tilesHTML() {
  const l = latest();
  const ch = avgChange(7);
  let lines = '';
  let enter = ''; // heute noch nichts eingetragen: eigener Knopf in der Kachel, ohne Umweg ueber das Menue
  let delta = '';
  if (ch != null) {
    const r = Math.round(ch * 10) / 10;
    // Mit Zielgewicht: gruen, wenn es in Richtung Ziel geht, sonst rot (ohne Ziel bleibt die Zeile grau)
    const g = weightGoal();
    const down = g ? g.kg <= (g.startKg ?? goalBase() ?? g.kg) : null;
    const tone = !g || r === 0 ? '' : (r < 0) === down ? 'good' : 'bad';
    const sign = r > 0 ? '+' : r < 0 ? '−' : '±';
    // Glut: die Veraenderung steht klein neben der Zahl, damit die Kachel flacher wird
    if (skinOn()) delta = `<span class="bw-delta ${tone}"><span class="bw-d-num"><span data-roll="bw-ch">${sign}${esc(fmtNum(Math.abs(r), 1))}</span> kg</span><span>7 Tage</span></span>`;
    else lines += `<div class="tile-line ${tone}">${icon(r < 0 ? 'arrowDown' : r > 0 ? 'arrowUp' : 'minus')}<span><span data-roll="bw-ch">${sign}${esc(fmtNum(Math.abs(r), 1))}</span> kg in 7 Tagen</span></div>`;
  }
  if (!l || l.date !== dateKey(new Date())) enter = `<button class="bw-today" type="button" data-bw-today>${icon('plus')}Heute eintragen</button>`;

  const w = weekSummary();
  // Unter der Zahl der Workouts nur das Volumen der Woche, etwas groesser (Zahl gross, Einheit klein)
  const vol = w.volume > 0 ? fmtVolume(w.volume).split(' ') : null;
  const weekLine = !w.count ? '<div class="tile-line"><span>Noch kein Training</span></div>'
    : vol ? `<div class="tile-vol"><span class="num">${esc(vol[0])}</span><span class="unit">${esc(vol[1])}</span></div>`
    : '';

  // Hauptsport diese Woche als eigene Zeile, z. B. „2× Badminton“
  const sp = sport();
  const played = sp ? doneEntries(startOfWeek(new Date()).getTime(), addDays(startOfWeek(new Date()), 7).getTime()).length : 0;
  const sportLine = played ? `<div class="tile-line"><i class="pt sport"></i><span>${played}× ${esc(sp.name)}</span></div>` : '';

  const done = weekDone();
  const fill = done && firstDone() ? 'fill-anim' : '';

  // Das Faultier liegt neben dem Link (Antippen = Spruch, nicht Statistik); ab 10 Workouts braucht die Zahl den Platz.
  return `
    <div class="card tile bw-tile">
      <button class="stretch-link" type="button" data-bw aria-label="Körpergewicht öffnen"></button>
      <span class="tile-head">${icon('scale')}<span>Körpergewicht</span></span>
      <span class="bw-row"><span class="big-md"><span data-roll="bw-kg">${l ? esc(fmtKg(l.kg)) : '–'}</span><span class="unit">kg</span></span>${delta}</span>
      ${lines}${enter}
    </div>
    <div class="tile-wrap">
      <a class="card card-tap tile ${done ? 'week-done' : ''} ${fill}" href="#/statistik/woche" data-zoom="woche"${fill ? ' data-once="fill-anim"' : ''}>
        ${done ? '<span class="tile-fill" aria-hidden="true"></span>' : ''}
        <span class="tile-head">${icon(done ? 'check' : 'calendar')}<span>Diese Woche</span>${done ? '<span class="sr-only">: Woche geschafft</span>' : ''}</span>
        <span class="big-md"><span data-roll="wk-n">${w.count}</span><span class="unit">${w.count === 1 ? 'Workout' : 'Workouts'}</span></span>
        ${weekLine}
        ${sportLine}
      </a>
      ${w.count < 10 ? sloth('hang', { cls: 'sloth-tile' }) : ''}
    </div>`;
}

export function render(root) {
  const now = new Date();
  let mode = getBodyMode();
  const active = db.activeSession();
  let sportKey = ''; // zuletzt gezeigte Karte (Lage + HTML), neu zeichnen nur bei Aenderung
  root.innerHTML = `
    ${pageHead({
      title: greeting(now),
      subtitle: headSub(now),
      cls: 'inline', // Datum neben der Begruessung: spart eine Zeile
      actions: `<a class="icon-btn" href="#/einstellungen" aria-label="Einstellungen" data-zoom="einstellungen">${icon('gear')}</a>`,
    })}
    <div class="stack">
      <div class="contents" id="home-banners">${bannersHTML()}</div>
      <div class="contents" id="home-goal"></div>
      <div class="grid-2" id="home-tiles">${tilesHTML()}</div>
      <div class="contents" id="home-start">${skinOn() ? "" : startHTML(active)}</div>
      <div class="contents" id="home-sport"></div>
      <div class="contents" id="home-plan">${skinOn() ? "" : planCard(now)}</div>
      <section class="card body-card" id="body-card" data-zoom="muskeln">${bodyCardInner(mode)}</section>
      <div class="contents" id="home-sport-low"></div>
      <div class="contents" id="home-new">${newHTML(active)}</div>
    </div>`;

  const card = root.querySelector('#body-card');
  let starting = false;
  // Sport-Karte oben (fragt heute etwas) oder unten unter der Muskelfigur
  const drawSport = () => {
    const c = sportCard();
    const key = `${c.top}|${c.html}`;
    if (key === sportKey) return;
    sportKey = key;
    root.querySelector('#home-sport').innerHTML = c.top ? c.html : '';
    root.querySelector('#home-sport-low').innerHTML = c.top ? '' : c.html;
  };
  drawSport();
  // Kachel „Serie“ nur bei Aenderung neu zeichnen, sonst bricht ihre Bewegung ab (dot-gauge.js, playStreak)
  let goalKey = null;
  const drawGoal = () => {
    const html = goalHTML();
    if (html === goalKey) return;
    goalKey = html;
    const box = root.querySelector('#home-goal');
    box.innerHTML = html;
    playStreak(box);
  };
  drawGoal();
  const redraw = () => {
    const a = db.activeSession();
    root.querySelector('#home-banners').innerHTML = bannersHTML();
    drawGoal();
    rollSwap(root.querySelector('#home-tiles'), (box) => { box.innerHTML = tilesHTML(); });
    root.querySelector('#home-start').innerHTML = skinOn() ? '' : startHTML(a);
    drawSport();
    root.querySelector('#home-plan').innerHTML = skinOn() ? '' : planCard();
    root.querySelector('#home-new').innerHTML = newHTML(a);
    card.innerHTML = bodyCardInner(mode);
  };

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
      drawSport();
    }
    const d = new Date();
    const key = `${dateKey(d)} ${d.getHours()}`;
    if (key === headKey || !head) return;
    if (key.split(' ')[0] !== headKey.split(' ')[0]) redraw(); // neuer Tag: anderes Workout dran
    headKey = key;
    head.querySelector('h1').textContent = greeting(d);
    head.querySelector('.subtitle').textContent = headSub(d);
  }, 1000);

  // Backup-Banner wegwischen (= 7 Tage ausblenden)
  let drag = null;
  const snooze = async () => {
    await db.saveSettings({ backupSnoozeUntil: addDays(new Date(), 7).toISOString() });
    toast('Erinnerung für 7 Tage ausgeblendet');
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
      card.innerHTML = bodyCardInner(mode);
      if (mode === 'recovery') breathe(card); // erholte Muskeln atmen einmal
    }),
    on(root, 'click', '[data-bw]', () => openBodyweight()),
    on(root, 'click', '[data-bw-today]', () => openQuickWeight()),
    on(root, 'click', '[data-start-today]', async (e, b) => {
      const t = db.template(b.dataset.startToday);
      if (!t || starting) return;
      starting = true; // Doppeltipp: nur ein Workout anlegen
      zoomNext('workout'); // das Workout geht aus dem Knopf auf
      try { await startWorkout(t); } finally { starting = false; }
    }),
    on(root, 'click', '[data-plan-toggle]', (e, b) => togglePlan(b)),
    on(root, 'click', '[data-snooze]', snooze),
    on(root, 'click', '[data-backup]', async () => {
      const r = await exportBackup();
      if (r.ok) toast(r.shared ? 'Backup erstellt' : `Backup gespeichert: ${r.name}`);
    }),
    bindSportCard(root),
    db.subscribe(redraw),
  ];
  return () => {
    offs.forEach((f) => f());
    clearInterval(clock);
    root.removeEventListener('pointerdown', onDown);
    root.removeEventListener('pointermove', onMove);
    root.removeEventListener('pointerup', onUp);
    root.removeEventListener('pointercancel', onUp);
  };
}

/**
 * Startknopf. Laeuft ein Workout, uebernimmt die Leiste oben das „Fortsetzen“.
 * - Laut Wochenplan ist heute ein Workout offen: Der Knopf nennt und startet es direkt, daneben geht es zur Auswahl.
 * - Sonst fuehrt er zur Auswahl (sie geht aus dem Knopf auf und schrumpft beim Zurueck-Pfeil wieder hinein);
 *   mit Plan steht darunter, ob heute alles erledigt oder frei ist und was als Naechstes kommt.
 */
function startHTML(active) {
  if (active) return '';
  const { items, open, events, next } = hasPlan() ? todayPlan() : { items: [], open: null, events: [], next: null };
  if (open) {
    const sub = ['Heute dran', fmtEstimate(templateMinutes(open))].filter(Boolean).map((x) => `<span class="nowrap">${esc(x)}</span>`).join('\u2003');
    return `<div class="start-row">
        <button class="btn start-btn" type="button" data-start-today="${esc(open.id)}" data-zoom="workout">${icon('play')}<span class="start-txt"><strong>${esc(open.name)} starten</strong><small>${sub}</small></span></button>
        <a class="btn btn-card start-other" href="#/workout-auswahl" data-zoom="workout-auswahl" aria-label="Anderes Workout wählen">${icon('list')}<small>Andere</small></a>
      </div>`;
  }
  const when = next && (next.inDays === 1 ? 'Morgen' : next.inDays < 7 ? WEEKDAYS[weekdayIdx(next.date)] : fmtDateShort(next.date));
  const sub = next ? `${items.length ? 'Schon erledigt' : events.length ? `Heute ${eventKind(events[0])}` : 'Heute frei'}\u2003${when}: ${next.t.name}` : '';
  return `<a class="btn ${sub ? 'start-btn' : ''}" href="#/workout-auswahl" data-zoom="workout-auswahl">${icon('play')}${sub ? `<span class="start-txt"><strong>Workout starten</strong><small>${esc(sub)}</small></span>` : 'Workout starten'}</a>`;
}

/** Test-Design „Glut“: Serie mit Punkt-Bogen und aufklappbarem Wochenplan oben auf Start (components/dot-gauge.js).
 *  Der Startknopf sitzt dort als Play-Knopf in der Tab-Leiste (components/tabbar.js), der Wochenplan in der Kachel. */
function goalHTML() {
  return skinOn() ? streakCard() : '';
}

function newHTML(active) {
  return active ? '' : `<a class="btn btn-text" href="#/vorlage/neu">${icon('plus')}Neues Workout</a>`;
}
