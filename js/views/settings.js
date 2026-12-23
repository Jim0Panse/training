// Einstellungen: Testbereich (views/sandbox.js), Darstellung (-> Erscheinungsbild), Einheit kg/lbs, Geschlecht (Koerperfigur), Hauptsport (-> eigene Seite), Pausen-Stoppuhr,
// Koerpergewicht auf Start, Hilfe (Rundgang, Einrichtung wiederholen), Daten (Backup
// exportieren/importieren, alles loeschen), Info. Mit ?dev=1 zusaetzlich Testdaten
// erzeugen/loeschen. Erklaertexte stehen hinter einem ⓘ rechts neben der Ueberschrift und klappen darunter auf.

import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { confirmSheet, openSheet } from '../components/sheet.js';
import { bodyMapHTML, bodySex } from '../components/body-map.js';
import { unlockAudio, beep } from '../components/stopwatch.js';
import { applyTheme, isDark } from '../lib/theme.js';
import { exportBackup, readBackupFile, summaryText } from '../lib/backup.js';
import { fmtDateNum, fmtRelDay, weightUnit } from '../lib/format.js';
import { on, esc, toast } from '../lib/dom.js';
import { undoBar } from '../components/undo.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { enter as enterSandbox } from './sandbox.js';
import { APP_VERSION } from '../version.js';
import { sport, sportIcon, WEEKDAYS_SHORT } from '../lib/sport.js';
import { THEMES, accentName } from './appearance.js';
import { startTour } from '../components/tour.js';
import { tracksWeight } from '../lib/setup.js';

const UNITS = [['kg', 'Kilogramm (kg)'], ['lb', 'Pfund (lbs)']];
const SEXES = [['m', 'Männlich'], ['w', 'Weiblich']];
const INTERVALS = [[30, '30 s'], [60, '60 s'], [90, '90 s'], [120, '120 s'], [0, 'Aus']];

/** Entwicklungsmodus: einmal mit ?dev=1 aufrufen (bleibt gemerkt), ?dev=0 schaltet ab. */
function devMode() {
  try {
    const p = new URLSearchParams(location.search).get('dev');
    if (p === '1') localStorage.setItem('training-dev', '1');
    if (p === '0') localStorage.removeItem('training-dev');
    return localStorage.getItem('training-dev') === '1';
  } catch (e) { return false; }
}

/** „Di, Do 19:00“ bzw. „Keine festen Zeiten“ */
function slotText(sp) {
  const list = sp.schedule || [];
  if (!list.length) return 'Keine festen Trainingszeiten';
  const days = [...new Set(list.map((s) => s.day))].map((d) => WEEKDAYS_SHORT[d]).join(', ');
  return `Training ${days}`;
}

function lastBackupText() {
  const t = db.state.settings.lastBackupAt;
  if (!t) return 'Noch keine';
  const d = new Date(t);
  return `${fmtRelDay(d)}\u2003${fmtDateNum(d)}`;
}

/** Zweite Sicherheitsstufe: „LÖSCHEN“ eintippen */
function typedConfirm() {
  return new Promise((resolve) => {
    const s = openSheet({
      body: `<div class="confirm">
        <h2>Wirklich alles löschen?</h2>
        <p>Zum Bestätigen <strong>LÖSCHEN</strong> eintippen.</p>
        <input class="input mt-16" id="wipe-input" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="LÖSCHEN" aria-label="LÖSCHEN eintippen">
        <div class="stack-sm">
          <button class="btn btn-danger" type="button" data-r="1" disabled>Alle Daten löschen</button>
          <button class="btn btn-secondary" type="button" data-r="0">Abbrechen</button>
        </div></div>`,
      onClose: (r) => resolve(r === true),
    });
    const inp = s.body.querySelector('#wipe-input');
    const btn = s.body.querySelector('[data-r="1"]');
    inp.addEventListener('input', () => { btn.disabled = inp.value.trim().toUpperCase() !== 'LÖSCHEN'; });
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
/** Ueberschrift mit ⓘ rechts; key verbindet sie mit infoHTML() */
const infoTitle = (title, key) => `<h2 class="section-title">${title}<button class="info-btn ${openInfo.has(key) ? 'on' : ''}" type="button" data-info="${key}"
    aria-expanded="${openInfo.has(key)}" aria-controls="info-${key}" aria-label="Erklärung zu ${title}">${icon('info')}</button></h2>`;
/** Aufklappbarer Text unter der Ueberschrift */
const infoHTML = (key, html) => `<div class="info-fold ${openInfo.has(key) ? 'open' : ''}" id="info-${key}" ${openInfo.has(key) ? '' : 'inert'}><div class="info-fold-in">${html}</div></div>`;

export function render(root) {
  root.classList.add('has-topbar');
  const dev = devMode();

  const draw = () => {
    const st = db.state.settings;
    const devS = db.state.sessions.filter((s) => s.dev).length;
    const devB = db.state.bodyweight.filter((b) => b.dev).length;
    const sp = sport();
    root.innerHTML = `
      ${topbar({ title: 'Einstellungen', back: '#/start' })}

      <div class="list">
        <button class="row" type="button" data-sandbox><span class="icon-disc sm">${icon('flask')}</span>
          <span class="grow"><span class="row-title">Testbereich</span><span class="row-sub">${db.inSandbox ? 'Aktiv: Beispieldaten statt deiner Daten' : 'Beispieldaten ausprobieren'}</span></span>${icon('chevronRight', 'chev')}</button>
      </div>

      <h2 class="section-title">Darstellung</h2>
      <div class="list">
        <a class="row" href="#/erscheinungsbild"><span class="icon-disc sm">${icon(isDark() ? 'moon' : 'sun')}</span>
          <span class="grow"><span class="row-title">Erscheinungsbild</span>
            <span class="row-sub">${esc(`${(THEMES.find(([v]) => v === st.theme) || THEMES[0])[1]}\u2003${accentName()}`)}</span></span>${icon('chevronRight', 'chev')}</a>
      </div>

      <h2 class="section-title">Einheit</h2>
      <div class="seg" role="tablist" aria-label="Gewichtseinheit">
        ${UNITS.map(([v, l]) => `<button type="button" data-unit="${v}" class="${weightUnit() === v ? 'on' : ''}" role="tab" aria-selected="${weightUnit() === v}">${l}</button>`).join('')}
      </div>
      <p class="field-hint set-hint">Gilt für alle Gewichte in der App. Ein Wechsel rechnet nur die Anzeige um, deine Daten bleiben gleich.</p>

      <h2 class="section-title">Geschlecht</h2>
      <div class="card set-card">
        <div class="seg" role="tablist" aria-label="Geschlecht">
          ${SEXES.map(([v, l]) => `<button type="button" data-sex="${v}" class="${bodySex() === v ? 'on' : ''}" role="tab" aria-selected="${bodySex() === v}">${l}</button>`).join('')}
        </div>
        ${bodyMapHTML({ cls: 'set-body' })}
      </div>
      <p class="field-hint set-hint">Bestimmt, welcher Körper in allen Muskelansichten erscheint. Deine Daten und die Bewertungen bleiben gleich.</p>

      <h2 class="section-title">Hauptsport</h2>
      <div class="list">
        <a class="row" href="#/sport" data-zoom="sport"><span class="icon-disc sport sm">${icon(sp ? sportIcon(sp) : 'sp_eigene')}</span>
          <span class="grow"><span class="row-title">${sp ? esc(sp.name) : 'Nicht eingetragen'}</span>
            <span class="row-sub">${sp ? esc(slotText(sp)) : 'Z. B. Badminton: Trainings mit einem Tipp festhalten'}</span></span>${icon('chevronRight', 'chev')}</a>
      </div>

      ${infoTitle('Pausen-Stoppuhr', 'sw')}
      ${infoHTML('sw', `<div class="info-note">${icon('timer')}<span>Die Stoppuhr zählt die Pause hoch. Im gewählten Abstand läuft ein Rahmen einmal um den Knopf, dann ertönt ein kurzes Startsignal. Töne gibt es nur bei geöffneter App; ist das iPhone stummgeschaltet, sind sie eventuell nicht zu hören.</span></div>`)}
      <div class="card set-card">
        <div class="set-label">Ton alle</div>
        <div class="seg sm mt-8" role="tablist" aria-label="Signalton-Abstand">
          ${INTERVALS.map(([v, l]) => `<button type="button" data-interval="${v}" class="${Number(st.stopwatchIntervalSec) === v ? 'on' : ''}" role="tab" aria-selected="${Number(st.stopwatchIntervalSec) === v}">${l}</button>`).join('')}
        </div>
        <div class="set-line">
          <label class="grow" for="sw-auto"><span class="row-title">Automatisch starten</span><span class="row-sub">beim Abhaken eines Satzes</span></label>
          <label class="switch"><input type="checkbox" id="sw-auto" ${st.stopwatchAutoStart ? 'checked' : ''}><span></span></label>
        </div>
        <button class="btn btn-secondary mt-12" type="button" data-test-tone>${icon('volume')}Testton abspielen</button>
      </div>

      <h2 class="section-title">Körpergewicht</h2>
      <div class="card set-card"><div class="ob-line">
        <label class="grow" for="bw-track"><span class="row-title">Auf Start anzeigen</span><span class="row-sub">Kachel mit Gewicht, Verlauf und Zielgewicht</span></label>
        <label class="switch"><input type="checkbox" id="bw-track" ${tracksWeight() ? 'checked' : ''}><span></span></label></div></div>

      <h2 class="section-title">Hilfe</h2>
      <div class="list">
        <button class="row" type="button" data-tour><span class="icon-disc sm">${icon('play')}</span>
          <span class="grow"><span class="row-title">Rundgang</span><span class="row-sub">Das Faultier zeigt dir die App</span></span>${icon('chevronRight', 'chev')}</button>
        <a class="row" href="#/einrichtung"><span class="icon-disc sm">${icon('list')}</span>
          <span class="grow"><span class="row-title">Einrichtung wiederholen</span><span class="row-sub">Ziele, Trainingstage und mehr neu festlegen</span></span>${icon('chevronRight', 'chev')}</a>
      </div>

      ${infoTitle('Daten', 'data')}
      ${infoHTML('data', `<div class="stack-sm">
        <div class="info-note">${icon('lock')}<span><strong>Alle Daten liegen nur auf diesem iPhone.</strong> Die App sendet nichts ins Internet. Öffne sie immer über das Symbol auf dem Home-Bildschirm – sie hat einen eigenen Speicher, getrennt vom normalen Safari.</span></div>
        <div class="info-note">${icon('share')}<span><strong>Backup:</strong> eine Datei mit allen Daten. Auf dem iPhone im Teilen-Menü „In Dateien sichern“ wählen, z. B. in iCloud Drive. Beim Import werden alle aktuellen Daten ersetzt.</span></div></div>`)}
      <div class="list">
        <div class="row"><span class="grow row-title">Letzte Sicherung</span><span class="row-value">${esc(lastBackupText())}</span></div>
      </div>
      <div class="stack-sm mt-12">
        <button class="btn" type="button" data-export>${icon('share')}Backup exportieren</button>
        <label class="btn btn-secondary" for="import-file">${icon('download')}Backup importieren</label>
        <input class="file-input" type="file" id="import-file" accept="application/json,.json">
      </div>
      <button class="btn btn-text danger mt-8" type="button" data-wipe>${icon('trash')}Alle Daten löschen</button>

      ${infoTitle('Info', 'info')}
      ${infoHTML('info', `<div class="info-note">${icon('shortcut')}<span><strong>Erinnerung ans Training:</strong> In der Kurzbefehle-App unter „Automation“ eine neue Automation mit „Tageszeit“ anlegen (z. B. 7:00 an Trainingstagen) und als Aktion „App öffnen“ → „SlothyCoach“ wählen.</span></div>`)}
      <div class="list">
        <div class="row"><img class="sloth app-logo" src="icons/icon-180.png" alt="" width="44" height="44"
            role="button" tabindex="0" aria-label="Faultier – antippen für einen Spruch" data-sloth="logo" data-quotes="motivate">
          <span class="grow"><span class="row-title">SlothyCoach</span><span class="row-sub">Version ${esc(APP_VERSION)}</span></span></div>
      </div>

      ${dev ? `
        <h2 class="section-title">Entwicklung</h2>
        <div class="card set-card">
          <p class="small muted">Nur im Entwicklungsmodus sichtbar (?dev=1, abschalten mit ?dev=0). Testdaten: ${devS} Workouts, ${devB} Gewichtswerte.</p>
          <div class="btn-row mt-12">
            <button class="btn btn-secondary btn-sm" type="button" data-dev-gen ${devS ? 'disabled' : ''}>Erzeugen</button>
            <button class="btn btn-secondary btn-sm" type="button" data-dev-del ${devS || devB ? '' : 'disabled'}>Löschen</button>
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
      await confirmSheet({ title: 'Import nicht möglich', message: err.message, confirm: 'OK', cancel: null });
      return;
    }
    const active = db.activeSession();
    const ok = await confirmSheet({
      title: 'Backup importieren?',
      message: `Enthält ${summaryText(res.summary)}. Alle aktuellen Daten auf diesem iPhone werden ersetzt${active ? ' – auch das laufende Workout' : ''}. Das lässt sich nicht rückgängig machen.`,
      confirm: 'Alle aktuellen Daten ersetzen',
      danger: true,
    });
    if (!ok) return;
    try {
      await db.flushAll();
      await db.replaceAll(res.data);
      // Der Datenstand entspricht genau diesem Backup
      await db.saveSettings({ lastBackupAt: (res.summary.exportedAt || new Date()).toISOString(), backupSnoozeUntil: null });
      applyTheme(db.state.settings.theme);
      toast('Backup importiert');
    } catch (err) {
      console.error(err);
      await confirmSheet({ title: 'Import fehlgeschlagen', message: 'Die Daten konnten nicht gespeichert werden. Bitte noch einmal versuchen.', confirm: 'OK', cancel: null });
    }
  }

  async function wipe() {
    const ok = await confirmSheet({
      title: 'Alle Daten löschen?',
      message: 'Alle Workouts, Gewichtseinträge, eigenen Übungen und Änderungen werden von diesem iPhone gelöscht. Die vorgespeicherten Übungen und Workouts werden wiederhergestellt. Tipp: Vorher ein Backup exportieren.',
      confirm: 'Weiter',
      danger: true,
    });
    if (!ok || !(await typedConfirm())) return;
    const st = db.state.settings;
    // onboarding: hier nicht noch einmal mit der Umfrage beginnen (sie steht unter „Hilfe“)
    const keep = { onboarding: null, theme: st.theme, unit: st.unit, sex: st.sex, stopwatchIntervalSec: st.stopwatchIntervalSec, stopwatchAutoStart: st.stopwatchAutoStart };
    await db.flushAll();
    const before = db.exportData();
    await db.wipeAll();
    await db.saveSettings(keep); // Darstellung, Einheit, Koerper und Stoppuhr bleiben wie eingestellt
    applyTheme(keep.theme);
    navigate('#/start', { replace: true });
    undoBar('Alle Daten gelöscht', () => db.replaceAll(before), { ms: 12000 });
  }

  let quiet = false;
  draw();
  const offs = [
    on(root, 'click', '[data-sandbox]', () => (db.inSandbox ? navigate('#/testbereich') : enterSandbox())),
    on(root, 'click', '[data-unit]', (e, b) => db.saveSettings({ unit: b.dataset.unit })),
    on(root, 'click', '[data-sex]', (e, b) => db.saveSettings({ sex: b.dataset.sex })),
    on(root, 'click', '[data-interval]', (e, b) => db.saveSettings({ stopwatchIntervalSec: Number(b.dataset.interval) })),
    // Ohne Neuzeichnen, sonst waere der Schalter ausgetauscht, bevor sein Knopf drueben ist
    on(root, 'change', '#sw-auto', async (e, inp) => { quiet = true; await db.saveSettings({ stopwatchAutoStart: inp.checked }); quiet = false; }),
    on(root, 'change', '#bw-track', async (e, inp) => { quiet = true; await db.saveSettings({ trackWeight: inp.checked }); quiet = false; }),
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
      if (r.ok) toast(r.shared ? 'Backup erstellt' : `Backup gespeichert: ${r.name}`);
    }),
    on(root, 'change', '#import-file', (e, inp) => importFile(inp)),
    on(root, 'click', '[data-wipe]', wipe),
    on(root, 'click', '[data-dev-gen]', async () => {
      const t = await import('../dev/testdata.js');
      const r = await t.generateTestData({ weeks: 12 });
      toast(`${r.sessions} Workouts und ${r.bodyweight} Gewichtswerte erzeugt`);
    }),
    on(root, 'click', '[data-dev-del]', async () => {
      const t = await import('../dev/testdata.js');
      const r = await t.removeTestData();
      undoBar('Testdaten gelöscht', r.undo);
    }),
    db.subscribe(() => { if (!quiet) draw(); }),
  ];
  return () => offs.forEach((f) => f());
}

