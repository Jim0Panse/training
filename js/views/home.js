// Startseite: Hinweisleisten (laufendes Workout, Backup-Erinnerung), Kacheln Koerpergewicht
// und Diese Woche (mit haengendem Faultier), „Workout starten“ (ohne Scrollen erreichbar),
// Karte des Hauptsports (an Trainingstagen oben mit Frage, sonst unten), Muskel-Mensch (Woche | Erholung).
// Kacheln mit data-zoom gehen in ihre Seite auf und schrumpfen beim Zurueck wieder hinein (router.js).

import { pageHead } from '../components/header.js';
import { sloth } from '../components/sloth.js';
import { bodyCardInner, getBodyMode, setBodyMode } from '../components/body-card.js';
import { openBodyweight } from '../components/bodyweight-sheet.js';
import { sportCard, bindSportCard } from '../components/sport-card.js';
import { sport, doneEntries } from '../lib/sport.js';
import * as db from '../db.js';
import { latest, avgChange } from '../lib/bodyweight.js';
import { sessionVolume, sessionWorkSets } from '../lib/stats.js';
import { exportBackup, backupDue, daysSinceBackup } from '../lib/backup.js';
import { icon } from '../lib/icons.js';
import { on, esc, toast } from '../lib/dom.js';
import { fmtDayMonthShort, fmtKg, fmtNum, fmtVolume, fmtClock, dateKey, startOfWeek, addDays } from '../lib/format.js';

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
    out += `<a class="banner" href="#/workout" data-zoom="workout">${icon('timer')}
      <span class="grow">Workout läuft\u2003<span class="num" id="run-clock">${fmtClock(Date.now() - new Date(a.startedAt))}</span>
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

function tilesHTML() {
  const l = latest();
  const ch = avgChange(7);
  let lines = '';
  if (ch != null) {
    const r = Math.round(ch * 10) / 10;
    lines += `<div class="tile-line">${icon(r < 0 ? 'arrowDown' : r > 0 ? 'arrowUp' : 'minus')}<span>${r === 0 ? '±0 kg' : `${esc(fmtNum(Math.abs(r), 1))} kg`} in 7 Tagen</span></div>`;
  }
  if (!l) lines += '<div class="tile-line"><span>Tippen zum Eintragen</span></div>';
  else if (l.date !== dateKey(new Date())) lines += '<div class="tile-line"><i class="pt"></i><span>Heute eintragen</span></div>';

  const w = weekSummary();
  const weekLine = w.count
    ? `${w.sets} ${w.sets === 1 ? 'Satz' : 'Sätze'}${w.volume > 0 ? `\u2003${esc(fmtVolume(w.volume))}` : ''}`
    : 'Noch kein Training';

  // Hauptsport diese Woche als eigene Zeile, z. B. „2× Badminton“
  const sp = sport();
  const played = sp ? doneEntries(startOfWeek(new Date()).getTime(), addDays(startOfWeek(new Date()), 7).getTime()).length : 0;
  const sportLine = played ? `<div class="tile-line"><i class="pt sport"></i><span>${played}× ${esc(sp.name)}</span></div>` : '';

  // Das Faultier liegt neben dem Link (Antippen = Spruch, nicht Statistik); ab 10 Workouts braucht die Zahl den Platz.
  return `
    <button class="card card-tap tile" type="button" data-bw>
      <span class="tile-head">${icon('scale')}<span>Körpergewicht</span></span>
      <span class="big-md">${l ? esc(fmtKg(l.kg)) : '–'}<span class="unit">kg</span></span>
      ${lines}
    </button>
    <div class="tile-wrap">
      <a class="card card-tap tile" href="#/statistik/woche" data-zoom="woche">
        <span class="tile-head">${icon('calendar')}<span>Diese Woche</span></span>
        <span class="big-md">${w.count}<span class="unit">${w.count === 1 ? 'Workout' : 'Workouts'}</span></span>
        <div class="tile-line"><span>${weekLine}</span></div>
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
      <div class="grid-2" id="home-tiles">${tilesHTML()}</div>
      <div class="contents" id="home-start">${startHTML(active)}</div>
      <div class="contents" id="home-sport"></div>
      <section class="card body-card" id="body-card" data-zoom="muskeln">${bodyCardInner(mode)}</section>
      <div class="contents" id="home-sport-low"></div>
      <div class="contents" id="home-new">${newHTML(active)}</div>
    </div>`;

  const card = root.querySelector('#body-card');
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
  const redraw = () => {
    const a = db.activeSession();
    root.querySelector('#home-banners').innerHTML = bannersHTML();
    root.querySelector('#home-tiles').innerHTML = tilesHTML();
    root.querySelector('#home-start').innerHTML = startHTML(a);
    drawSport();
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
    if (a && c) c.textContent = fmtClock(Date.now() - new Date(a.startedAt));
    // Die Sport-Karte wechselt mit der Uhr (Training beginnt, ist vorbei, neuer Tag): einmal pro Minute pruefen
    if (Math.floor(Date.now() / 60000) !== sportMin) {
      sportMin = Math.floor(Date.now() / 60000);
      drawSport();
    }
    const d = new Date();
    const key = `${dateKey(d)} ${d.getHours()}`;
    if (key === headKey || !head) return;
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
    }),
    on(root, 'click', '[data-bw]', () => openBodyweight()),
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

// Laeuft ein Workout, uebernimmt die Leiste oben das „Fortsetzen“.
// Die Auswahl geht aus dem Knopf auf und schrumpft beim Zurueck-Pfeil wieder hinein.
function startHTML(active) {
  return active ? '' : `<a class="btn" href="#/workout-auswahl" data-zoom="workout-auswahl">${icon('play')}Workout starten</a>`;
}

function newHTML(active) {
  return active ? '' : `<a class="btn btn-text" href="#/vorlage/neu">${icon('plus')}Neues Workout</a>`;
}
