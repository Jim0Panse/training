// Start der App: Datenbank, Theme, Tab-Leiste, Faultier-Sprueche, Router, Service Worker.

import * as db from './db.js';
import { defineRoutes, startRouter, navigate, eachSnapshot, currentHash } from './router.js';
import { autoFinish } from './lib/workout.js';
import { renderTabbar } from './components/tabbar.js';
import { initSlothTalk } from './components/sloth-talk.js';
import { initSlothMotion } from './components/sloth-motion.js';
import { initSeg } from './components/seg.js';
import { initPress } from './components/press.js';
import { initSwitch } from './components/switch.js';
import { bodySex, swapFigures } from './components/body-map.js';
import { watchSystemTheme } from './lib/theme.js';
import { $t, lang } from './lib/i18n.js';
import { syncLook } from './lib/look.js';
import { setupState } from './lib/setup.js';
import { newsAfterUpdate } from './components/news.js';
import { askHealth } from './components/health-note.js';
import { startTour } from './components/tour.js';
import { el } from './lib/dom.js';
import { icon } from './lib/icons.js';

import * as home from './views/home.js';
import * as settings from './views/settings.js';
import * as appearance from './views/appearance.js';
import * as workoutSelect from './views/workout-select.js';
import * as templateEdit from './views/template-edit.js';
import * as routineEdit from './views/routine-edit.js';
import * as activeWorkout from './views/active-workout.js';
import * as summary from './views/summary.js';
import * as historyView from './views/history.js';
import * as calendarYear from './views/calendar-year.js';
import * as yearReviewView from './views/year-review.js';
import * as sessionDetail from './views/session-detail.js';
import * as stats from './views/stats.js';
import * as muscles from './views/muscles.js';
import * as muscleDetail from './views/muscle-detail.js';
import * as exercises from './views/exercises.js';
import * as exerciseDetail from './views/exercise-detail.js';
import * as exerciseEdit from './views/exercise-edit.js';
import * as sport from './views/sport.js';
import * as sportMoveView from './views/sport-move.js';
import * as plan from './views/plan.js';
import * as week from './views/week.js';
import * as sportHub from './views/sport-hub.js';
import * as balanceView from './views/balance.js';
import * as planEvent from './views/plan-event.js';
import * as templates from './views/templates.js';
import * as trialView from './views/trial.js';
import * as templateDetail from './views/template-detail.js';
import * as lab from './views/lab.js';
import * as sandbox from './views/sandbox.js';
import * as streakView from './views/streak.js';
import * as cycleView from './views/cycle.js';
import * as vowsView from './views/vows.js';
import * as deals from './views/deals.js';
import { TEST } from './channel.js';
import { balanceOn, sportOn, yearOn, vowsOn, systemOn, newPlanOn, homeOn, adOn } from './lib/trial.js';
import * as homeWorkout from './views/home-workout.js';
import * as onboarding from './views/onboarding.js';
import * as timer from './views/timer.js';
import * as timerRun from './views/timer-run.js';
import { restoreTimer, timerActive, onTimer } from './lib/timer.js';
import { initTimerPill } from './components/timer-pill.js';

export { APP_VERSION } from './version.js';

// root: Hauptmenue (die vier Tabs). Es liegt immer unten im Stapel und wird nur ueber die Tableiste verlassen.
/** Seite eines Bereichs, der sich abschalten laesst (lib/trial.js) */
const area = (isOn, view) => ({ render: (root, params, o) => (isOn() ? view.render(root, params, o) : trialView.renderOff(root)) });

/** Mit „Plan, Sport und Balance“ die neue Seite, sonst die alte */
const either = (neu, old) => ({ render: (root, params, o) => (systemOn() ? neu : old).render(root, params, o) });

/** Sportart, Muskeln und Belastung hinter dem Zahnrad der neuen Hauptsport-Seite */
const sportSetup = { render: (root, params, o) => sport.render(root, { ...params, setup: true }, o) };

defineRoutes([
  { pattern: '/start', view: home, tab: 'start', root: true },
  { pattern: '/einstellungen', view: settings, tab: 'start' },
  { pattern: '/erscheinungsbild', view: appearance, tab: 'start' },
  { pattern: '/erprobung', view: trialView, tab: 'start' },
  { pattern: '/werbeplaetze', view: { render: (root) => trialView.render(root, { ads: true }) }, tab: 'start' },
  { pattern: '/vorteile', view: area(() => adOn('deals'), deals), tab: 'start' },
  { pattern: '/workout-auswahl', view: workoutSelect, tab: 'start' },
  { pattern: '/zuhause', view: area(homeOn, homeWorkout), tabbar: false },
  { pattern: '/zuhause/:id', view: area(homeOn, homeWorkout), tabbar: false },
  { pattern: '/sport', view: area(sportOn, either(sportHub, sport)), tab: 'start' },
  { pattern: '/sport/anpassen', view: area(systemOn, sportSetup), tab: 'start' },
  { pattern: '/sport/:id', view: area(sportOn, either(sportHub, sport)), tab: 'start' },
  { pattern: '/sport/:id/anpassen', view: area(systemOn, sportSetup), tab: 'start' },
  { pattern: '/bewegung/:sport', view: area(sportOn, sportMoveView), tab: 'start' },
  { pattern: '/timer', view: timer, tab: 'start' },
  // Dieselbe Seite, gleich mit den Intervallen: ueberall, wo „Intervalltimer“ draufsteht
  { pattern: '/timer/intervall', view: { render: (root, params, o) => timer.render(root, { kind: 'interval' }, o) }, tab: 'start' },
  { pattern: '/timer/lauf', view: timerRun, tabbar: false },
  { pattern: '/wochenplan', view: either(week, plan), tab: 'start' },
  { pattern: '/wochenplan/turnier', view: area(sportOn, planEvent), tab: 'start' },
  { pattern: '/workouts', view: templates, tab: 'start' },
  { pattern: '/workouts/:id', view: templateDetail, tab: 'start' },
  { pattern: '/testbereich', view: lab, tab: 'start' },
  { pattern: '/testbereich/daten', view: sandbox, tab: 'start' },
  { pattern: '/serie', view: streakView, tab: 'start' },
  { pattern: '/zyklus', view: cycleView, tab: 'start' },
  { pattern: '/zyklus/einstellungen', view: { render: cycleView.renderSettings }, tab: 'start' },
  { pattern: '/vorsaetze', view: area(vowsOn, vowsView), tab: 'start' },
  { pattern: '/vorsaetze/:year', view: area(vowsOn, vowsView), tab: 'start' },
  { pattern: '/einrichtung', view: onboarding, tabbar: false },
  // Dieselbe Umfrage, um spaeter einen neuen Trainingsplan zu bekommen; darunter der Editor fuer dessen Workouts
  { pattern: '/neuer-plan', view: area(newPlanOn, { render: (root, params, o) => onboarding.render(root, { make: true }, o) }), tabbar: false },
  { pattern: '/neuer-plan/:id', view: area(newPlanOn, { render: (root, params, o) => templateEdit.render(root, { ...params, plan: true }, o) }), tabbar: false },
  { pattern: '/vorlage/:id', view: templateEdit, tabbar: false },
  { pattern: '/routine/:id', view: routineEdit, tabbar: false },
  { pattern: '/workout', view: activeWorkout, tabbar: false },
  { pattern: '/zusammenfassung/:id', view: summary, tabbar: false },
  { pattern: '/muskeln', view: muscles },
  { pattern: '/muskel/:id', view: muscleDetail },
  { pattern: '/verlauf', view: historyView, tab: 'verlauf', root: true },
  { pattern: '/verlauf/:id', view: sessionDetail, tab: 'verlauf' },
  { pattern: '/nachtragen', view: sessionDetail, tabbar: false },
  { pattern: '/kalender', view: calendarYear, tab: 'verlauf' },
  { pattern: '/kalender/:year', view: calendarYear, tab: 'verlauf' },
  { pattern: '/rueckblick/:year', view: area(yearOn, yearReviewView), tabbar: false },
  { pattern: '/statistik', view: stats, tab: 'statistik', root: true },
  { pattern: '/statistik/:period', view: stats, tab: 'statistik', root: true },
  // Dieselbe Seite „Muskeln“, gleich mit der Balance: aus der Statistik und vom Wochenplan (der Tab bleibt, wo er ist)
  { pattern: '/muskelbalance', view: area(balanceOn, either(balanceView, { render: (root, params, o) => muscles.render(root, { range: 'balance' }, o) })), tab: 'statistik' },
  { pattern: '/muskelbalance/:range', view: area(balanceOn, either(balanceView, muscles)) },
  { pattern: '/uebungen', view: exercises, tab: 'uebungen', root: true },
  { pattern: '/neue-uebung', view: exerciseEdit, tabbar: false },
  { pattern: '/uebung/:id', view: exerciseDetail, tab: 'uebungen' },
  { pattern: '/uebung/:id/diagramm', view: { render: (root, params, o) => exerciseDetail.render(root, { ...params, focus: 'chart' }, o) }, tab: 'uebungen' },
  { pattern: '/uebung/:id/bearbeiten', view: exerciseEdit, tabbar: false },
].filter((r) => TEST || !/^\/(testbereich|zyklus|erprobung|werbeplaetze|vorteile|bewegung|sport|muskelbalance|rueckblick|vorsaetze|neuer-plan|zuhause|wochenplan\/turnier)/.test(r.pattern)));

/** Was fest in index.html steht, in der Sprache der App */
function translatePage() {
  document.documentElement.lang = lang;
  document.getElementById('tabbar').setAttribute('aria-label', $t('Hauptnavigation'));
  document.querySelector('.rotate-lock p').textContent = $t('Bitte dreh dein iPhone hochkant.');
}

async function main() {
  translatePage();
  watchSystemTheme();
  try {
    await db.init();
  } catch (e) {
    console.error(e);
    document.getElementById('view').innerHTML =
      '<div class="placeholder"><strong>' + $t('Speicher nicht verfügbar') + '</strong><br>' + $t('Die App braucht IndexedDB. Im privaten Safari-Modus funktioniert sie nicht.') + '</div>';
    return;
  }
  await syncLook(); // Hell/Dunkel, Hauptfarbe, Schwarz, Farbschein, Schriftgroesse
  renderTabbar(document.getElementById('tabbar'));
  sandbox.applySandboxSeason(); // Testbereich: Faultier in der dort gewaehlten Jahreszeit
  initSlothTalk(); // Faultier antippen -> Spruch
  initSlothMotion(); // Faultiere schwingen beim Scrollen mit
  initSeg(); // Segment-Umschalter: gleitender, ziehbarer Knopf
  initPress(); // Tastenfeedback: nachgeben, zurueckfedern, Farbkreis vom Finger aus
  initSwitch(); // Schalter: Knopf wird beim Umlegen zur Glaslinse

  // „Vergessen zu beenden?“: Ein seit Stunden unberuehrtes Workout endet beim letzten Haken und die App
  // zeigt gleich seine Zusammenfassung (lib/workout.js)
  const forgotten = await autoFinish();
  if (forgotten) history.replaceState(null, '', `#/zusammenfassung/${forgotten.id}`);
  // Beim App-Start ein laufendes Workout direkt wieder oeffnen; ein pausiertes wartet auf Start
  const h = location.hash;
  const running = db.activeSession();
  const timerWas = restoreTimer(); // Intervalltimer: laeuft nach einem Neustart weiter (lib/timer.js)
  if (running && !running.pausedAt && (!h || h === '#' || h === '#/' || h === '#/start')) {
    history.replaceState(null, '', '#/workout');
  } else if (timerWas === 'running' && (!h || h === '#' || h === '#/' || h === '#/start')) {
    history.replaceState(null, '', '#/timer/lauf');
  } else if (!h || h === '#' || h === '#/') {
    history.replaceState(null, '', '#/start');
  }
  // Neu installiert: zuerst die Umfrage. Danach beginnt der Rundgang; wurde er unterbrochen, noch einmal von vorn
  const setup = setupState();
  if (setup === 'survey') history.replaceState(null, '', '#/einrichtung');
  else if (setup === 'tour') history.replaceState(null, '', '#/start');
  startRouter(document.getElementById('view'));
  initTimerPill(); // laufender Timer auf allen anderen Seiten
  if (setup === 'tour') window.splashDone.then(startTour);
  // „Was ist neu“ nach einem Update, aber nie mitten in ein Workout und nicht bei neu Installierten.
  // Davor der Gesundheitshinweis, solange „Verstanden“ fehlt; neu Installierte sehen ihn nach dem Rundgang
  if (!db.inSandbox && !running && !forgotten && !timerWas) window.splashDone.then(async () => { if (!setup) await askHealth(); newsAfterUpdate(!setup); });

  // Laeuft ein Workout oder ein Timer, kommt beim naechsten Start kein Ladebildschirm (js/splash.js)
  const noteRunning = () => {
    const s = db.activeSession();
    try {
      if ((s && !s.pausedAt) || timerActive()) localStorage.setItem('training-running', '1');
      else localStorage.removeItem('training-running');
    } catch (e) { /* privat-Modus */ }
  };
  noteRunning();
  db.subscribe(noteRunning);
  let timerOn = timerActive();
  onTimer(() => { if (timerActive() !== timerOn) { timerOn = !timerOn; noteRunning(); } });

  // Anderer Koerper gewaehlt (Einstellungen oder Import): Die gezeigte Seite zeichnet sich selbst neu,
  // die Abzuege der Seiten darunter (Zurueckwischen) brauchen den neuen Koerper auch.
  let sex = bodySex();
  db.subscribe(() => {
    if (bodySex() === sex) return;
    sex = bodySex();
    eachSnapshot(swapFigures);
  });

  // Auch zur laufenden App zurueckgekehrt (oder sie stand lange offen): vergessenes Workout beenden
  const checkForgotten = async () => {
    const s = await autoFinish();
    if (s) navigate(`#/zusammenfassung/${s.id}`, { replace: currentHash() === '#/workout' });
  };
  setInterval(() => { if (document.visibilityState === 'visible') checkForgotten(); }, 60000);

  // Vor dem Verlassen ausstehende Speichervorgaenge erledigen
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { db.flushAll(); noteRunning(); }
    else checkForgotten();
  });
  window.addEventListener('pagehide', () => db.flushAll());

  registerServiceWorker();
}

// ---------- Service Worker / Updates ----------
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const params = new URLSearchParams(location.search);
  try {
    if (params.get('sw') === '1') localStorage.setItem('training-sw', '1');
    if (params.get('sw') === '0') localStorage.removeItem('training-sw');
  } catch (e) { /* egal */ }
  let localSw = false;
  try { localSw = localStorage.getItem('training-sw') === '1'; } catch (e) { /* egal */ }

  if (isLocal && !localSw) {
    // Beim Entwickeln kein Cache, damit Aenderungen sofort sichtbar sind
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
    return;
  }

  let updateRequested = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (updateRequested) window.location.reload();
  });

  navigator.serviceWorker.register('sw.js').then((reg) => {
    const offer = (worker) => {
      if (!worker || !navigator.serviceWorker.controller) return;
      showUpdateBar(async () => {
        updateRequested = true;
        await db.flushAll();
        worker.postMessage('SKIP_WAITING');
      });
    };
    if (reg.waiting) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (!w) return;
      w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
    });
    // Auch beim App-Start einmal nachsehen – iOS prueft beim Oeffnen nicht immer von selbst
    reg.update().catch(() => {});
  }).catch((e) => console.warn('Service Worker nicht registriert', e));
}

function showUpdateBar(onReload) {
  if (document.querySelector('.update-bar')) return;
  const bar = el(`<button class="banner update-bar">${icon('download')}
    <span class="grow">${$t('Update verfügbar')}<span class="banner-sub">${$t('Dein laufendes Workout bleibt gespeichert.')}</span></span>
    <span class="banner-action">${$t('Neu laden')}</span></button>`);
  bar.addEventListener('click', onReload);
  document.body.append(bar);
}

export { navigate };
main();
