// Einstellungen, geordnet danach, wie oft man sie braucht: erst das Training (Pausen-Stoppuhr, Ziele, Hauptsport ->
// eigene Seite, Koerpergewicht), dann was man einmal einstellt (Darstellung und Sprache -> eigene Seite,
// views/appearance.js), dann Daten (Backup, alles loeschen), Hilfe (Rundgang, Einrichtung wiederholen, Gesundheitshinweis)
// und Info. Ganz unten, nur in der Testversion (channel.js), was vielleicht spaeter kommt: Icons ohne Kachel, Zyklus (-> eigene Seite),
// vergessene Workouts beenden, Muskelbalance, Hauptsport, Jahresrueckblick, Jahresvorsaetze, Export als Tabelle, Import aus Strong und Hevy, dazu der Testbereich (views/sandbox.js),
// mit ?dev=1 auch Testdaten.
// Erklaertexte stehen hinter einem ⓘ rechts neben der Ueberschrift und klappen darunter auf.
// Wenige Gruppen: Eine einzelne Zeile bekommt keine eigene Ueberschrift.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { confirmSheet, openSheet, actionSheet } from '../components/sheet.js';
import { unlockAudio, beep, REST_TONES, restVolume } from '../components/stopwatch.js';
import { isDark } from '../lib/theme.js';
import { look, saveLook, syncLook } from '../lib/look.js';
import { exportBackup, readBackupFile, summaryText, REMIND } from '../lib/backup.js';
import { saveCopy, copyInfo, dropCopy, restoreCopy } from '../lib/safety-copy.js';
import { forgetFigures } from '../components/figure-mesh.js';
import { exportWorkouts, exportWeights } from '../lib/csv.js';
import { openImport } from '../components/import-sheet.js';
import { fmtDateNum, fmtRelDay } from '../lib/format.js';
import { on, esc, toast, debounce, clamp } from '../lib/dom.js';
import { undoBar } from '../components/undo.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { enter as enterSandbox } from './sandbox.js';
import { TEST } from '../channel.js';
import { trials, trialCount, balanceOn, sportOn, yearOn, vowsOn, systemOn, setArea } from '../lib/trial.js';
import { APP_VERSION } from '../version.js';
import { lastReview } from '../lib/year-review.js';
import { sport, sports, sportIcon } from '../lib/sport.js';
import { AUTO_END } from '../lib/workout.js';
import { openLookAt } from './appearance.js';
import { startTour } from '../components/tour.js';
import { openNews } from '../components/news.js';
import { openHealth } from '../components/health-note.js';
import { tracksWeight, GOALS } from '../lib/setup.js';
import { timeSliderHTML, bindTimeSlider, REST, VOLUME } from '../components/time-slider.js';
import { isOn as cycleOn, cycleDay } from '../lib/cycle.js';

/** Entwicklungsmodus: einmal mit ?dev=1 aufrufen (bleibt gemerkt), ?dev=0 schaltet ab. */
function devMode() {
  if (!TEST) return false;
  try {
    const p = new URLSearchParams(location.search).get('dev');
    if (p === '1') localStorage.setItem('training-dev', '1');
    if (p === '0') localStorage.removeItem('training-dev');
    return localStorage.getItem('training-dev') === '1';
  } catch (e) { return false; }
}

function lastBackupText() {
  const t = db.state.settings.lastBackupAt;
  if (!t) return $t('Noch keine##Sicherung');
  const d = new Date(t);
  return `${fmtRelDay(d)}\u2003${fmtDateNum(d)}`;
}

/** Zweite Sicherheitsstufe: „LÖSCHEN“ eintippen */
function typedConfirm() {
  return new Promise((resolve) => {
    const s = openSheet({
      body: `<div class="confirm">
        <h2>${$t('Wirklich alles löschen?')}</h2>
        <p>${$t('Zum Bestätigen <strong>LÖSCHEN</strong> eintippen.')}</p>
        <input class="input mt-16" id="wipe-input" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="${$t('LÖSCHEN')}" aria-label="${$t('LÖSCHEN eintippen')}">
        <div class="stack-sm">
          <button class="btn btn-danger" type="button" data-r="1" disabled>${$t('Alle Daten löschen')}</button>
          <button class="btn btn-secondary" type="button" data-r="0">${$t('Abbrechen')}</button>
        </div></div>`,
      onClose: (r) => resolve(r === true),
    });
    const inp = s.body.querySelector('#wipe-input');
    const btn = s.body.querySelector('[data-r="1"]');
    inp.addEventListener('input', () => { btn.disabled = inp.value.trim().toUpperCase() !== $t('LÖSCHEN'); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !btn.disabled) s.close(true); });
    s.body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-r]');
      if (b && !b.disabled) s.close(b.dataset.r === '1');
    });
  });
}

// ---------- Erklaertexte hinter ⓘ ----------
// Offen bleibt, was man aufgeklappt hat, solange die App laeuft (die Seite zeichnet sich bei jeder Aenderung neu)
const openInfo = new Set();
let restOpen = false; // ebenso die Pausen-Stoppuhr
/** Ueberschrift mit ⓘ rechts; key verbindet sie mit infoHTML() */
const infoTitle = (title, key) => `<h2 class="section-title" id="set-${key}">${title}<button class="info-btn ${openInfo.has(key) ? 'on' : ''}" type="button" data-info="${key}"
    aria-expanded="${openInfo.has(key)}" aria-controls="info-${key}" aria-label="${$t`Erklärung zu ${title}`}">${icon('info')}</button></h2>`;
/** Aufklappbarer Text unter der Ueberschrift */
const infoHTML = (key, html) => `<div class="info-fold ${openInfo.has(key) ? 'open' : ''}" id="info-${key}" ${openInfo.has(key) ? '' : 'inert'}><div class="info-fold-in">${html}</div></div>`;

// ---------- Fuer die Suche auf Start (components/search-all.js) ----------
/** Was man in den Einstellungen findet; at: Abschnitt (id „set-…“), words: weitere Suchwoerter, when: nur dann */
export const SETTINGS_INDEX = [
  { at: 'look', title: $t('Darstellung und Sprache'), words: $t('Erscheinungsbild Aussehen hell dunkel schwarz Farbe Design Hauptfarbe Farbschein Schriftgröße') },
  { at: 'sky', title: $t('Hintergrund nach Tageszeit'), words: $t('Aussehen Himmel Sonne Nacht Design') },
  { at: 'sky', title: $t('Hauptfarbe im Ton der Tageszeit'), words: $t('Aussehen Himmel Sonne Nacht Design') },
  { at: 'lang', title: $t('Sprache'), words: 'Deutsch Englisch English German' },
  { at: 'unit', title: $t('Einheit'), words: $t('Kilogramm kg Pfund lbs Gewicht') },
  { at: 'sex', title: $t('Geschlecht'), words: $t('männlich weiblich Körper Figur') },
  { at: 'goals', title: $t('Ziele'), words: $t('Hauptziel Muskeln aufbauen abnehmen') },
  { at: 'sport', title: $t('Hauptsport'), words: $t('Sportart Trainingszeiten Turnier'), href: '#/sport', when: sportOn },
  { at: 'sw', title: $t('Pausen-Stoppuhr'), words: $t('Pause Pausenzeit Ton Signalton Lautstärke laut leise automatisch') },
  { at: 'weight', title: $t('Körpergewicht'), words: $t('Gewicht Waage') },
  ...(TEST ? [
    { at: 'trial', title: $t('Neue Bedienung'), words: $t('Schalter Ideen ausprobieren'), href: '#/erprobung' },
    { at: 'trial', title: $t('Icons ohne Kachel'), words: $t('Aussehen Symbole Design') },
    { at: 'trial', title: $t('Zyklus und Training'), words: $t('Periode'), href: '#/zyklus' },
    { at: 'trial', title: $t('Plan, Sport und Balance'), words: $t('Wochenplan Hauptsport Muskelbalance Schalter Ideen ausprobieren') },
    { at: 'trial', title: $t('Muskelbalance'), words: $t('Schalter Ideen ausprobieren') },
    { at: 'trial', title: $t('Hauptsport'), words: $t('Sportart Trainingszeiten Turnier'), when: () => !sportOn() },
    { at: 'trial', title: $t('Jahresrückblick'), words: $t('Schalter Ideen ausprobieren') },
    { at: 'trial', title: $t('Jahresvorsätze'), words: $t('Neujahr Ziele vornehmen'), href: '#/vorsaetze', when: vowsOn },
    { at: 'trial', title: $t('Jahresvorsätze'), words: $t('Neujahr Ziele vornehmen'), when: () => !vowsOn() },
    { at: 'trial', title: $t('Vergessene Workouts beenden'), words: $t('automatisches Ende Stunden') },
    { at: 'trial', title: $t('Als Tabelle exportieren'), words: 'CSV Excel Numbers' },
    { at: 'trial', title: $t('Aus Strong oder Hevy importieren'), words: $t('CSV andere App übernehmen umziehen') },
  ] : []),
  { at: 'help', title: $t('Rundgang'), words: $t('Hilfe') },
  { at: 'help', title: $t('Einrichtung wiederholen'), words: $t('Hilfe'), href: '#/einrichtung' },
  { at: 'help', title: $t('Gesundheit und Sicherheit'), words: $t('Hinweis Arzt Schmerzen Verletzung Warnung') },
  { at: 'data', title: $t('Backup exportieren'), words: $t('Sicherung sichern Daten iCloud') },
  { at: 'data', title: $t('Backup importieren'), words: $t('Sicherung wiederherstellen Daten') },
  { at: 'data', title: $t('An Sicherung erinnern'), words: $t('Backup Erinnerung Abstand') },
  { at: 'data', title: $t('Alle Daten löschen'), words: $t('zurücksetzen') },
  { at: 'info', title: $t('Version'), words: $t('Info Update') },
  { at: 'info', title: $t('Was ist neu'), words: $t('Info Update') },
  { title: $t('Wochenplan'), words: $t('Trainingstage Tage'), href: '#/wochenplan' },
  { title: $t('Intervalltimer'), words: 'Timer EMOM AMRAP', href: '#/timer/intervall' },
];
const ON_LOOK = ['look', 'sky', 'lang', 'unit', 'sex']; // stehen auf der Seite „Darstellung und Sprache“
let jumpTo = null;
/** Einstellungen oeffnen und zu einem Abschnitt scrollen */
export function openSettingsAt(at) {
  if (ON_LOOK.includes(at)) { openLookAt(at); return; }
  jumpTo = at;
  navigate('#/einstellungen');
}

const goalNames = () => (db.state.settings.goals || []).map((id) => (GOALS.find((g) => g.id === id) || {}).name).filter(Boolean);
/** Ziele an- und abwaehlen; das erste ist das Hauptziel und laesst sich hier wechseln. Gilt sofort */
function openGoals() {
  const s = openSheet({ title: $t('Deine Ziele') });
  const now = () => db.state.settings.goals || [];
  const draw = () => {
    const list = now();
    s.body.innerHTML = `<div class="list">${GOALS.map((g) => { const on = list.includes(g.id), main = list[0] === g.id; return `<div class="row pick-row goal-row">
        <button class="goal-main" type="button" data-goal="${g.id}" aria-pressed="${on}"><span class="pick-dot ${on ? 'on' : ''}">${on ? icon('check') : ''}</span>
          <span class="grow"><span class="row-title">${esc(g.name)}</span>${main ? `<span class="row-sub">${$t('Hauptziel')}</span>` : ''}</span></button>
        ${on && !main ? `<button class="link-btn" type="button" data-first="${g.id}">${$t('Als Hauptziel')}</button>` : ''}</div>`; }).join('')}</div>
      <p class="field-hint mt-12">${$t('Deine Workouts ändern sich dadurch nicht.')}</p>
      <button class="btn mt-16" type="button" data-ok>${$t('Fertig')}</button>`;
  };
  draw();
  s.body.addEventListener('click', async (e) => {
    const t = (q) => e.target.closest(q);
    if (t('[data-ok]')) { s.close(); return; }
    const list = now();
    const id = t('[data-goal]')?.dataset.goal, first = t('[data-first]')?.dataset.first;
    if (!id && !first) return;
    await db.saveSettings({ goals: first ? [first, ...list.filter((x) => x !== first)] : list.includes(id) ? list.filter((x) => x !== id) : [...list, id] });
    draw();
  });
}

export function render(root) {
  root.classList.add('has-topbar', 'set-view');
  const dev = devMode();

  /** Koerpergewicht: nur der Schalter. Verlauf, Eintragen und Ziel oeffnet die Kachel auf Start */
  const weightRow = () => `<div class="row" id="set-weight"><span class="icon-disc sm">${icon('scale')}</span>
        <label class="grow" for="bw-track"><span class="row-title">${$t('Körpergewicht auf Start')}</span></label>
        <label class="switch"><input type="checkbox" id="bw-track" ${tracksWeight() ? 'checked' : ''}><span></span></label></div>`;

  // Pausenzeit: Der Regler zeigt sie sofort, gespeichert wird kurz nach dem Loslassen und ohne neu zu zeichnen
  let quiet = false;
  let restSec = null; // noch nicht gespeicherter Wert
  const saveRest = debounce(async () => {
    const v = restSec;
    quiet = true;
    await db.saveSettings({ stopwatchIntervalSec: v });
    quiet = false;
    if (restSec === v) restSec = null;
  }, 250);

  // Ebenso die Lautstaerke; beim Loslassen erklingt das Signal so laut, wie es dann ist
  let vol = null;
  const volNow = () => vol ?? restVolume();
  const saveVol = debounce(async () => {
    const v = vol;
    quiet = true;
    await db.saveSettings({ restVolume: v });
    quiet = false;
    if (vol === v) vol = null;
  }, 250);

  const restNow = () => restSec ?? clamp(Number(db.state.settings.stopwatchIntervalSec) || 0, REST.min, REST.max);
  const restSub = () => [REST.label(restNow()), db.state.settings.stopwatchAutoStart ? $t('Startet von selbst') : $t('Startet per Tipp')].join('\u2003');
  const drawRestSub = () => { root.querySelector('[data-rest-sub]').textContent = restSub(); };

  // Sicherheitskopie (lib/safety-copy.js): liegt in einer eigenen Datenbank, darum kommt sie erst nach dem ersten Zeichnen
  let copy = null;
  const copyText = () => `${fmtDateNum(copy.at)}, ${copy.workouts} ${copy.workouts === 1 ? $t('Workout##klein') : $t('Workouts##klein')}`;
  const loadCopy = async () => {
    const c = await copyInfo();
    if (!!c === !!copy && (!c || +c.at === +copy.at)) return;
    copy = c;
    if (root.isConnected) draw();
  };
  async function openCopy() {
    const v = await actionSheet({
      title: $t`Stand vom ${copyText()}`,
      actions: [{ label: $t('Wiederherstellen'), value: 'back', icon: 'undo' }, { label: $t('Diese Kopie löschen'), value: 'del', icon: 'trash', danger: true }],
    });
    if (v === 'del' && await confirmSheet({ title: $t('Kopie löschen?'), message: $t('Deine aktuellen Daten bleiben. Den Stand vor dem Import gibt es danach nicht mehr.'), confirm: $t('Löschen'), danger: true })) await dropCopy();
    if (v === 'back' && await confirmSheet({ title: $t('Alten Stand wiederherstellen?'), message: $t('Er ersetzt deine aktuellen Daten. Die werden dafür zur neuen Kopie, du kannst also zurückwechseln.'), confirm: $t('Wiederherstellen') })) {
      await restoreCopy();
      toast($t('Wiederhergestellt'));
    }
    if (v) await loadCopy();
  }

  /** Zwei Tabellen zur Wahl. Der Tipp gibt die Datei gleich heraus, sonst oeffnet iOS das Teilen-Menue nicht */
  function openCsv() {
    const s = openSheet({
      title: $t('Als Tabelle exportieren'),
      body: `<div class="list">
        <button class="row tile-row" type="button" data-c="w">${icon('dumbbell')}<span class="grow"><span class="row-title">${$t('Workouts')}</span><span class="row-sub">${$t('Eine Zeile für jeden Satz')}</span></span></button>
        <button class="row tile-row" type="button" data-c="b">${icon('scale')}<span class="grow row-title">${$t('Körpergewicht')}</span></button></div>
        <p class="field-hint mt-12">${$t('Zum Ansehen und Auswerten. Um deine Daten zu sichern, exportiere ein Backup.')}</p>`,
    });
    on(s.body, 'click', '[data-c]', async (e, b) => {
      const r = await (b.dataset.c === 'w' ? exportWorkouts() : exportWeights());
      if (r.cancelled) return;
      s.close();
      toast($t('Tabelle erstellt'));
    });
  }

  /** In Erprobung: ein ganzer Bereich zum Ein- und Ausschalten (lib/trial.js); href: wo man ihn eingeschaltet sieht */
  const areaRow = (id, ic, name, sub, isOn, href = '') => `<div class="row tr-row"><span class="icon-disc${id === 'sport' ? ' sport' : ''} sm">${icon(ic)}</span><span class="grow"><label for="area-${id}"><span class="row-title">${name}</span><span class="row-sub">${sub}</span></label>
          ${isOn && href ? `<a class="link-btn" href="${href}" aria-label="${$t`${name}: ansehen`}">${$t('Ansehen')}</a>` : ''}</span>
          <label class="switch"><input type="checkbox" id="area-${id}" data-area="${id}" ${isOn ? 'checked' : ''}><span></span></label></div>`;

  const endSub = () => { const x = AUTO_END.find(([v]) => v === db.state.settings.autoFinishMin); return x && x[0] ? $t`Nach ${x[1]} ohne Eingabe` : $t('Aus##Vergessene Workouts'); };

  /** Signalton: Der Tipp auf ein Feld spielt ihn gleich vor */
  const toneSeg = (key, name, list) => `<div class="set-line set-seg"><span class="row-title">${name}</span>
      <div class="seg sm" role="tablist" aria-label="${name}">${list.map(([v, l]) => { const is = db.state.settings[key] === v; return `<button type="button" data-again data-tone="${key}" data-v="${v}" class="${is ? 'on' : ''}" role="tab" aria-selected="${is}">${l}</button>`; }).join('')}</div></div>`;

  const draw = () => {
    const st = db.state.settings;
    const devS = db.state.sessions.filter((s) => s.dev).length;
    const devB = db.state.bodyweight.filter((b) => b.dev).length;
    const sp = sport();
    root.innerHTML = `
      ${topbar({ title: $t('Einstellungen'), back: '#/start' })}

      <h2 class="section-title" id="set-sw">${$t('Training##Einstellungen')}</h2>
      <div class="card rest-set">
        <button class="bs-top rest-head" type="button" data-rest-fold aria-expanded="${restOpen}" aria-controls="rest-fold"><span class="icon-disc sm">${icon('timer')}</span>
          <span class="grow"><span class="row-title">${$t('Pausenzeit')}</span><span class="row-sub" data-rest-sub>${restSub()}</span></span>${icon('chevronDown', 'chev')}</button>
        <div class="info-fold ${restOpen ? 'open' : ''}" id="rest-fold" ${restOpen ? '' : 'inert'}><div class="info-fold-in"><div class="rest-in">
          ${timeSliderHTML(restNow(), REST)}
          <div class="set-line">
            <label class="grow" for="sw-auto"><span class="row-title">${$t('Automatisch starten')}</span></label>
            <label class="switch"><input type="checkbox" id="sw-auto" ${st.stopwatchAutoStart ? 'checked' : ''}><span></span></label>
          </div>
          <div class="set-line">
            <label class="grow" for="sw-repeat"><span class="row-title">${$t('Signal wiederholen')}</span><span class="row-sub">${$t('nach jeder weiteren Pausenzeit, bis du weitermachst')}</span></label>
            <label class="switch"><input type="checkbox" id="sw-repeat" ${st.restRepeat ? 'checked' : ''}><span></span></label>
          </div>
          ${toneSeg('restTone', $t('Signalton'), REST_TONES)}
          <div class="set-line">${timeSliderHTML(volNow(), VOLUME)}</div>
          <button class="btn btn-secondary mt-12" type="button" data-test-tone>${$t`${icon('volume')}Probe hören`}</button>
          <p class="field-hint tone-hint">${icon('mute')}<span>${$t('Nichts zu hören? Schalte am iPhone den Stummmodus aus und stell es lauter.')}</span></p>
        </div></div></div>
      </div>

      <div class="list mt-12">
        <button class="row" type="button" data-goals id="set-goals"><span class="icon-disc sm">${icon('trophy')}</span>
          <span class="grow"><span class="row-title">${$t('Ziele')}</span><span class="row-sub">${esc(goalNames().join(', ') || $t('Was möchtest du erreichen?'))}</span></span>${icon('chevronRight', 'chev')}</button>
      </div>
      ${sportOn() ? `<div class="list mt-12">
        <a class="row" href="#/sport" data-zoom="sport" id="set-sport"><span class="icon-disc sport sm">${icon(sp ? sportIcon(sp) : 'sp_eigene')}</span>
          <span class="grow"><span class="row-title">${$t('Hauptsport')}</span>
            <span class="row-sub">${sp ? esc(sports().map((x) => x.name).join(', ')) : $t('Z. B. Badminton: Trainings mit einem Tipp festhalten')}</span></span>${icon('chevronRight', 'chev')}</a>
      </div>` : ''}

      <h2 class="section-title">${$t('Allgemein')}</h2>
      <div class="list">
        <a class="row" href="#/erscheinungsbild"><span class="icon-disc sm">${icon(isDark() ? 'moon' : 'sun')}</span>
          <span class="grow"><span class="row-title">${$t('Darstellung und Sprache')}</span>
            <span class="row-sub">${$t('Aussehen, Einheit, Geschlecht')}</span></span>${icon('chevronRight', 'chev')}</a>
        ${weightRow()}
      </div>

      ${infoTitle($t('Daten'), 'data')}
      ${infoHTML('data', `<div class="stack-sm">
        <div class="info-note">${icon('lock')}<span><strong>${$t('Alle Daten liegen nur auf diesem iPhone.')}</strong> ${$t('Die App sendet nichts ins Internet.')}</span></div>
        <div class="info-note">${icon('share')}<span><strong>${$t('Backup:')}</strong> ${$t('eine Datei mit allen Daten. Auf dem iPhone im Teilen-Menü „In Dateien sichern“ wählen. Beim Import werden alle aktuellen Daten ersetzt.')}</span></div></div>`)}
      <div class="list">
        <div class="row"><span class="grow row-title">${$t('Letzte Sicherung')}</span><span class="row-value">${esc(lastBackupText())}</span></div>
        <button class="row" type="button" data-remind><span class="grow row-title">${$t('An Sicherung erinnern')}</span><span class="row-value">${(REMIND.find(([v]) => v === st.backupEvery) || REMIND[1])[1]}</span>${icon('chevronRight', 'chev')}</button>
        ${copy ? `<button class="row" type="button" data-copy><span class="grow"><span class="row-title">${$t('Stand vor dem Import')}</span><span class="row-sub">${$t`${copyText()}. Bleibt 30 Tage auf diesem Gerät.`}</span></span>${icon('chevronRight', 'chev')}</button>` : ''}
      </div>
      <div class="stack-sm mt-12">
        <button class="btn" type="button" data-export>${$t`${icon('share')}Backup exportieren`}</button>
        <label class="btn btn-secondary" for="import-file">${$t`${icon('download')}Backup importieren`}</label>
        <input class="file-input" type="file" id="import-file" accept="application/json,.json">
      </div>
      <button class="btn btn-text danger mt-8" type="button" data-wipe>${$t`${icon('trash')}Alle Daten löschen`}</button>

      <h2 class="section-title" id="set-help">${$t('Hilfe und Info')}</h2>
      <div class="list">
        <button class="row" type="button" data-tour><span class="icon-disc sm">${icon('play')}</span>
          <span class="grow"><span class="row-title">${$t('Rundgang')}</span><span class="row-sub">${$t('Das Faultier zeigt dir die App')}</span></span>${icon('chevronRight', 'chev')}</button>
        <a class="row" href="#/einrichtung"><span class="icon-disc sm">${icon('list')}</span>
          <span class="grow"><span class="row-title">${$t('Einrichtung wiederholen')}</span><span class="row-sub">${$t('Ziele, Trainingstage und mehr neu festlegen')}</span></span>${icon('chevronRight', 'chev')}</a>
        <button class="row" type="button" data-health><span class="icon-disc sm">${icon('heart')}</span><span class="grow row-title">${$t('Gesundheit und Sicherheit')}</span>${icon('chevronRight', 'chev')}</button>
        <button class="row" type="button" data-news><span class="icon-disc sm">${icon('bolt')}</span><span class="grow row-title">${$t('Was ist neu')}</span>${icon('chevronRight', 'chev')}</button>
        <div class="row" id="set-info"><img class="sloth app-logo" src="icons/icon-${isDark() ? '' : 'hell-'}180.png" alt="" width="44" height="44"
            role="button" tabindex="0" aria-label="${$t('Faultier – antippen für einen Spruch')}" data-sloth="logo" data-quotes="motivate">
          <span class="grow"><span class="row-title">SlothyCoach</span><span class="row-sub">${$t`Version ${esc(APP_VERSION)}`}</span></span></div>
      </div>

      ${TEST ? `<h2 class="section-title" id="set-trial">${$t('In Erprobung')}</h2>
      <div class="list mb-12"><a class="row" href="#/erprobung"><span class="icon-disc sm">${icon('sliders')}</span>
        <span class="grow"><span class="row-title">${$t('Neue Bedienung')}</span><span class="row-sub">${trialCount() ? $t`${trialCount()} von ${trials().length} eingeschaltet` : $t('Größere Änderungen einzeln ausprobieren')}</span></span>${icon('chevronRight', 'chev')}</a></div>
      <div class="list mb-12">${areaRow('system', 'calendar', $t('Plan, Sport und Balance'), $t('Neu gebaut, damit alle drei zusammenarbeiten'), systemOn(), '#/wochenplan')}</div>
      ${/* Erinnerung fuer den Nutzer: der Hinweis ist fest eingebaut, soll aber noch durchgesehen werden. Danach faellt die Zeile weg */''}
      <div class="list mb-12"><button class="row" type="button" data-health="first"><span class="icon-disc sm">${icon('heart')}</span>
        <span class="grow"><span class="row-title">${$t('Gesundheitshinweis')}</span><span class="row-sub">${$t('Noch prüfen: So sehen ihn neue Nutzer beim ersten Start')}</span></span>${icon('chevronRight', 'chev')}</button></div>
      <div class="list">
        <div class="row"><span class="icon-disc sm">${icon('star')}</span><label class="grow" for="try-bare"><span class="row-title">${$t('Icons ohne Kachel')}</span><span class="row-sub">${$t('Größer und frei auf dem Grund')}</span></label>
          <label class="switch"><input type="checkbox" id="try-bare" ${look().bareIcons ? 'checked' : ''}><span></span></label></div>
        <div class="row" id="flame-row" ${/* wandert nur der Ton, hat die Flamme immer die Hauptfarbe */ look().sky && look().tone ? 'hidden' : ''}><span class="icon-disc sm">${icon('flame')}</span><label class="grow" for="try-flame"><span class="row-title">${$t('Flamme in der Hauptfarbe')}</span><span class="row-sub">${$t('Die Flamme deiner Streak hat genau dieselbe Farbe')}</span></label>
          <label class="switch"><input type="checkbox" id="try-flame" ${look().flame ? 'checked' : ''}><span></span></label></div>
      </div>
      <div class="list mt-12">
        <a class="row" href="#/zyklus" data-zoom="zyklus"><span class="icon-disc sm">${icon('drop')}</span>
          <span class="grow"><span class="row-title">${$t('Zyklus und Training')}</span>
            <span class="row-sub">${!cycleOn() ? $t('Periode eintragen, Empfehlungen fürs Training') : cycleDay() ? $t`Tag ${cycleDay()} des Zyklus` : $t('Noch keine Periode eingetragen')}</span></span>${icon('chevronRight', 'chev')}</a>
        ${/* mit dem neuen System gehoeren beide dazu */ systemOn() ? '' : `${areaRow('balance', 'body', $t('Muskelbalance'), $t('Welche Muskeln kommen zu kurz?'), balanceOn())}
        ${areaRow('sport', 'sp_eigene', $t('Hauptsport'), $t('Trainings, Spiele und Turniere'), sportOn())}`}
        ${areaRow('year', 'star', $t('Jahresrückblick'), $t('Dein Faultier klettert durch deine Erfolge'), yearOn(), lastReview() ? `#/rueckblick/${lastReview()}` : '')}
        ${areaRow('vows', 'flag', $t('Jahresvorsätze'), $t('Nimm dir etwas vor und sieh auf Start, wie weit du bist'), vowsOn(), '#/vorsaetze')}
        <button class="row" type="button" data-auto-end><span class="icon-disc sm">${icon('timer')}</span>
          <span class="grow"><span class="row-title">${$t('Vergessene Workouts beenden')}</span><span class="row-sub">${endSub()}</span></span>${icon('chevronRight', 'chev')}</button>
        <button class="row" type="button" data-csv><span class="icon-disc sm">${icon('list')}</span>
          <span class="grow"><span class="row-title">${$t('Als Tabelle exportieren')}</span><span class="row-sub">${$t('CSV für Excel oder Numbers')}</span></span>${icon('chevronRight', 'chev')}</button>
        <label class="row" for="csv-file"><span class="icon-disc sm">${icon('download')}</span>
          <span class="grow"><span class="row-title">${$t('Aus Strong oder Hevy importieren')}</span><span class="row-sub">${$t('Workouts aus deren CSV-Export')}</span></span>${icon('chevronRight', 'chev')}</label>
        <button class="row" type="button" data-sandbox><span class="icon-disc sm">${icon('flask')}</span>
          <span class="grow"><span class="row-title">${$t('Testbereich')}</span><span class="row-sub">${db.inSandbox ? $t('Aktiv: Beispieldaten statt deiner Daten') : $t('Beispieldaten ausprobieren')}</span></span>${icon('chevronRight', 'chev')}</button>
      </div>
      <input class="file-input" type="file" id="csv-file" accept=".csv,text/csv,text/comma-separated-values,text/plain">` : ''}

      ${dev ? `
        <h2 class="section-title">${$t('Entwicklung')}</h2>
        <div class="card set-card">
          <p class="small muted">${$t`Nur im Entwicklungsmodus sichtbar (?dev=1, abschalten mit ?dev=0). Testdaten: ${devS} Workouts, ${devB} Gewichtswerte.`}</p>
          <div class="btn-row mt-12">
            <button class="btn btn-secondary btn-sm" type="button" data-dev-gen ${devS ? 'disabled' : ''}>${$t('Erzeugen')}</button>
            <button class="btn btn-secondary btn-sm" type="button" data-dev-del ${devS || devB ? '' : 'disabled'}>${$t('Löschen')}</button>
          </div>
        </div>` : ''}`;
  };

  async function importFile(inp) {
    const file = inp.files && inp.files[0];
    inp.value = ''; // dieselbe Datei spaeter erneut waehlbar
    if (!file) return;
    let res;
    try {
      res = await readBackupFile(file);
    } catch (err) {
      await confirmSheet({ title: $t('Import nicht möglich'), message: err.message, confirm: 'OK', cancel: null });
      return;
    }
    const active = db.activeSession();
    const ok = await confirmSheet({
      title: $t('Backup importieren?'),
      message: $t`Enthält ${summaryText(res.summary)}. Alle aktuellen Daten auf diesem iPhone werden ersetzt${active ? $t(' – auch das laufende Workout') : ''}. Der jetzige Stand bleibt 30 Tage als Kopie auf dem Gerät.`,
      confirm: $t('Alle aktuellen Daten ersetzen'),
      danger: true,
    });
    if (!ok) return;
    let kept = false;
    try { kept = await saveCopy(); } catch (err) {
      const go = await confirmSheet({ title: $t('Keine Kopie möglich'), message: $t('Der jetzige Stand ließ sich nicht sichern, vermutlich fehlt Speicherplatz. Exportiere besser zuerst ein Backup.'), confirm: $t('Trotzdem importieren'), danger: true });
      if (!go) return;
    }
    try {
      await db.flushAll();
      const healthOk = db.state.settings.healthOk; // aeltere Backups kennen den Hinweis nicht, dann gilt das „Verstanden“ von hier
      const other = await db.replaceAll(res.data);
      // Der Datenstand entspricht genau diesem Backup
      await db.saveSettings({ lastBackupAt: (res.summary.exportedAt || new Date()).toISOString(), backupSnoozeUntil: null, healthOk: db.state.settings.healthOk || healthOk });
      await syncLook();
      if (other) { location.reload(); return; }
      await loadCopy();
      if (kept) undoBar($t('Backup importiert'), restoreCopy, { ms: 12000 }); else toast($t('Backup importiert'));
    } catch (err) {
      console.error(err);
      await confirmSheet({ title: $t('Import fehlgeschlagen'), message: $t('Die Daten konnten nicht gespeichert werden. Bitte noch einmal versuchen.'), confirm: 'OK', cancel: null });
    }
  }

  async function wipe() {
    const ok = await confirmSheet({
      title: $t('Alle Daten löschen?'),
      message: $t('Alle Workouts, Gewichtseinträge, eigenen Übungen und Änderungen werden von diesem iPhone gelöscht. Die vorgespeicherten Übungen und Workouts werden wiederhergestellt. Tipp: Vorher ein Backup exportieren.'),
      confirm: $t('Weiter##Warnung'),
      danger: true,
    });
    if (!ok || !(await typedConfirm())) return;
    const st = db.state.settings;
    // onboarding: hier nicht noch einmal mit der Umfrage beginnen (sie steht unter „Hilfe“)
    const keep = { onboarding: null, healthOk: st.healthOk, lang: st.lang, theme: st.theme, accent: st.accent, black: st.black, glow: st.glow, textSize: st.textSize, bareIcons: st.bareIcons, sky: st.sky, tone: st.tone, flame: st.flame, unit: st.unit, sex: st.sex, stopwatchIntervalSec: st.stopwatchIntervalSec, stopwatchAutoStart: st.stopwatchAutoStart, restTone: st.restTone, restVolume: st.restVolume, restRepeat: st.restRepeat, autoFinishMin: st.autoFinishMin, backupEvery: st.backupEvery };
    await db.flushAll();
    const before = db.exportData();
    await db.wipeAll();
    await dropCopy(); // geloescht ist geloescht
    forgetFigures(); // sie verraten, welche Uebungen man sich angesehen hat
    await db.saveSettings(keep); // Darstellung, Einheit, Koerper und Stoppuhr bleiben wie eingestellt
    await syncLook();
    navigate('#/start', { replace: true });
    undoBar($t('Alle Daten gelöscht'), () => db.replaceAll(before), { ms: 12000 });
  }


  draw();
  loadCopy();
  // Aus der Suche: gleich zum Abschnitt, nachdem der Router oben angefangen hat
  const jump = jumpTo && setTimeout(() => {
    const h = root.querySelector(`#set-${at}`);
    if (h) window.scrollTo(0, Math.max(0, window.scrollY + h.getBoundingClientRect().top - 90));
  }, 60);
  const at = jumpTo;
  jumpTo = null;
  const offs = [
    on(root, 'click', '[data-goals]', openGoals),
    on(root, 'click', '[data-sandbox]', () => (db.inSandbox ? navigate('#/testbereich') : enterSandbox())),
    on(root, 'click', '[data-auto-end]', async () => {
      const v = await actionSheet({ title: $t('Wie lange ohne Eingabe? Das Workout endet dann beim letzten abgehakten Satz, pausierte bleiben offen.'), actions: AUTO_END.map(([value, label]) => ({ label, value: String(value) })) });
      if (v != null) db.saveSettings({ autoFinishMin: Number(v) });
    }),
    bindTimeSlider(root, (v) => { restSec = v; drawRestSub(); saveRest(); }, REST),
    bindTimeSlider(root, (v) => { vol = v; saveVol(); }, VOLUME),
    on(root, 'change', '#try-bare', async (e, inp) => { quiet = true; await saveLook({ bareIcons: inp.checked }); quiet = false; }),
    on(root, 'change', '#try-flame', async (e, inp) => { quiet = true; await saveLook({ flame: inp.checked ? 'same' : '' }); quiet = false; }),
    // Der Schalter gleitet erst hinueber, dann zeichnet die Seite neu. Oben kommt oder geht die Zeile „Hauptsport“, der Schalter bleibt unter dem Finger
    on(root, 'change', '[data-area]', async (e, inp) => {
      quiet = true;
      await setArea(inp.dataset.area, inp.checked);
      quiet = false;
      setTimeout(() => {
        if (!root.isConnected || !inp.isConnected) return;
        const was = inp.getBoundingClientRect().top;
        draw();
        window.scrollBy(0, root.querySelector(`#${inp.id}`).getBoundingClientRect().top - was);
      }, 260);
    }),
    on(root, 'pointerup', '.ts-bars[data-ts="volume"]', () => { unlockAudio(); beep(volNow()); }),
    // Ohne Neuzeichnen, sonst waere der Schalter ausgetauscht, bevor sein Knopf drueben ist
    on(root, 'change', '#sw-auto', async (e, inp) => { quiet = true; await db.saveSettings({ stopwatchAutoStart: inp.checked }); quiet = false; drawRestSub(); }),
    on(root, 'change', '#sw-repeat', async (e, inp) => { quiet = true; await db.saveSettings({ restRepeat: inp.checked }); quiet = false; }),
    on(root, 'click', '[data-tone]', async (e, b) => {
      [...b.parentElement.querySelectorAll('[data-tone]')].forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      quiet = true;
      const saved = db.saveSettings({ [b.dataset.tone]: b.dataset.v });
      unlockAudio();
      beep();
      await saved;
      quiet = false;
    }),
    on(root, 'click', '[data-rest-fold]', (e, b) => {
      restOpen = !restOpen;
      b.setAttribute('aria-expanded', restOpen);
      const fold = root.querySelector('#rest-fold');
      fold.classList.toggle('open', restOpen);
      fold.inert = !restOpen;
    }),
    on(root, 'change', '#bw-track', async (e, inp) => {
      quiet = true;
      await db.saveSettings({ trackWeight: inp.checked });
      quiet = false;
    }),
    on(root, 'click', '[data-news]', () => openNews()),
    on(root, 'click', '[data-health]', (e, b) => openHealth({ first: b.dataset.health === 'first' })),
    on(root, 'click', '[data-tour]', () => startTour()),
    on(root, 'click', '[data-info]', (e, b) => {
      const key = b.dataset.info;
      const open = !openInfo.has(key);
      if (open) openInfo.add(key); else openInfo.delete(key);
      b.classList.toggle('on', open);
      b.setAttribute('aria-expanded', open);
      const fold = root.querySelector(`#info-${key}`);
      fold.classList.toggle('open', open);
      fold.inert = !open;
    }),
    on(root, 'click', '[data-test-tone]', () => { unlockAudio(); beep(); }),
    on(root, 'click', '[data-export]', async () => {
      const r = await exportBackup(); // direkt aus dem Tipp heraus (iOS-Teilen-Menue)
      if (r.ok) toast(r.shared ? $t('Backup erstellt') : $t`Backup gespeichert: ${r.name}`);
    }),
    on(root, 'click', '[data-remind]', async () => {
      const v = await actionSheet({ title: $t('Wann soll Start dich an die nächste Sicherung erinnern?'), actions: REMIND.map(([value, label]) => ({ value: String(value), label })) });
      if (v != null) await db.saveSettings({ backupEvery: Number(v), backupSnoozeUntil: null });
    }),
    on(root, 'click', '[data-copy]', openCopy),
    on(root, 'change', '#import-file', (e, inp) => importFile(inp)),
    on(root, 'click', '[data-csv]', openCsv),
    on(root, 'change', '#csv-file', (e, inp) => { const f = inp.files && inp.files[0]; inp.value = ''; if (f) openImport(f); }),
    on(root, 'click', '[data-wipe]', wipe),
    on(root, 'click', '[data-dev-gen]', async () => {
      const t = await import('../dev/testdata.js');
      const r = await t.generateTestData({ weeks: 12 });
      toast($t`${r.sessions} Workouts und ${r.bodyweight} Gewichtswerte erzeugt`);
    }),
    on(root, 'click', '[data-dev-del]', async () => {
      const t = await import('../dev/testdata.js');
      const r = await t.removeTestData();
      undoBar($t('Testdaten gelöscht'), r.undo);
    }),
    db.subscribe(() => { if (!quiet) draw(); }),
  ];
  return () => { clearTimeout(jump); saveRest.flush(); saveVol.flush(); offs.forEach((f) => f()); };
}

