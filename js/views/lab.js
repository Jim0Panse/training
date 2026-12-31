// Testbereich (#/testbereich, ganz oben in den Einstellungen, nur in der Testversion): alles, was noch erprobt wird, an einem
// Ort. Oben die Beispieldaten (#/testbereich/daten, views/sandbox.js), darunter die Versuche in wenigen Gruppen: Training
// planen, neue Bereiche, Bedienung und Aussehen, Workouts und Daten. Die Schalter gelten fuer die Daten, die gerade offen sind.
// Neues bekommt hier eine Zeile und in SETTINGS_INDEX (views/settings.js) einen Eintrag fuer die Suche.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { openSheet, actionSheet } from '../components/sheet.js';
import { openImport } from '../components/import-sheet.js';
import { openHealth } from '../components/health-note.js';
import { exportWorkouts, exportWeights } from '../lib/csv.js';
import { trials, trialCount, balanceOn, sportOn, yearOn, vowsOn, systemOn, newPlanOn, setArea } from '../lib/trial.js';
import { look, saveLook } from '../lib/look.js';
import { lastReview } from '../lib/year-review.js';
import { AUTO_END } from '../lib/workout.js';
import { isOn as cycleOn, cycleDay } from '../lib/cycle.js';
import { on, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { enter as enterSandbox } from './sandbox.js';

let jumpTo = null;
/** Aus der Suche: die Seite oeffnen und zu einem Abschnitt scrollen (id „set-…“) */
export function openLabAt(at) { jumpTo = at; navigate('#/testbereich'); }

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

const text = (title, sub) => `<span class="row-title">${title}</span>${sub ? `<span class="row-sub">${sub}</span>` : ''}`;
const chev = () => icon('chevronRight', 'chev');
const disc = (ic, cls = '') => `<span class="icon-disc${cls} sm">${icon(ic)}</span>`;

/** Ein ganzer Bereich zum Ein- und Ausschalten (lib/trial.js); href: wo man ihn eingeschaltet sieht */
const areaRow = (id, ic, name, sub, isOn, href = '') => `<div class="row tr-row">${disc(ic, id === 'sport' ? ' sport' : '')}<span class="grow"><label for="area-${id}">${text(name, sub)}</label>
    ${isOn && href ? `<a class="link-btn" href="${href}" aria-label="${$t`${name}: ansehen`}">${$t('Ansehen')}</a>` : ''}</span>
  <label class="switch"><input type="checkbox" id="area-${id}" data-area="${id}" ${isOn ? 'checked' : ''}><span></span></label></div>`;

const endSub = () => { const x = AUTO_END.find(([v]) => v === db.state.settings.autoFinishMin); return x && x[0] ? $t`Nach ${x[1]} ohne Eingabe` : $t('Aus##Vergessene Workouts'); };

const pageHTML = () => `
  ${topbar({ title: $t('Testbereich'), back: '#/einstellungen' })}
  <div class="list mt-12"><button class="row" type="button" data-sandbox>${disc('flask')}
    <span class="grow">${text($t('Beispieldaten'), db.inSandbox ? $t('Aktiv: Beispieldaten statt deiner Daten') : $t('Alles ausprobieren, ohne deine Daten anzufassen'))}</span>${chev()}</button></div>

  <h2 class="section-title" id="set-try-plan">${$t('Training planen')}</h2>
  <div class="list">
    ${areaRow('system', 'calendar', $t('Plan, Sport und Balance'), $t('Neu gebaut, damit alle drei zusammenarbeiten'), systemOn(), '#/wochenplan')}
    ${/* mit dem neuen System gehoeren beide dazu */ systemOn() ? '' : `${areaRow('balance', 'body', $t('Muskelbalance'), $t('Welche Muskeln kommen zu kurz?'), balanceOn(), '#/muskelbalance')}
    ${areaRow('sport', 'sp_eigene', $t('Hauptsport'), $t('Trainings, Spiele und Turniere'), sportOn(), '#/sport')}`}
    ${areaRow('plan', 'dumbbell', $t('Neuen Trainingsplan erstellen'), $t('Mit der Umfrage vom ersten Start. Zu finden im Wochenplan'), newPlanOn(), '#/wochenplan')}
  </div>

  <h2 class="section-title" id="set-try-new">${$t('Neue Bereiche')}</h2>
  <div class="list">
    <a class="row" href="#/zyklus" data-zoom="zyklus">${disc('drop')}
      <span class="grow">${text($t('Zyklus und Training'), !cycleOn() ? $t('Periode eintragen, Empfehlungen fürs Training') : cycleDay() ? $t`Tag ${cycleDay()} des Zyklus` : $t('Noch keine Periode eingetragen'))}</span>${chev()}</a>
    ${areaRow('year', 'star', $t('Jahresrückblick'), $t('Dein Faultier klettert durch deine Erfolge'), yearOn(), lastReview() ? `#/rueckblick/${lastReview()}` : '')}
    ${areaRow('vows', 'flag', $t('Jahresvorsätze'), $t('Nimm dir etwas vor und sieh auf Start, wie weit du bist'), vowsOn(), '#/vorsaetze')}
  </div>

  <h2 class="section-title" id="set-try-look">${$t('Bedienung und Aussehen')}</h2>
  <div class="list">
    <a class="row" href="#/erprobung">${disc('sliders')}
      <span class="grow">${text($t('Neue Bedienung'), trialCount() ? $t`${trialCount()} von ${trials().length} eingeschaltet` : $t('Größere Änderungen einzeln ausprobieren'))}</span>${chev()}</a>
    <div class="row">${disc('star')}<label class="grow" for="try-bare">${text($t('Icons ohne Kachel'), $t('Größer und frei auf dem Grund'))}</label>
      <label class="switch"><input type="checkbox" id="try-bare" ${look().bareIcons ? 'checked' : ''}><span></span></label></div>
    ${/* wandert nur der Ton, hat die Flamme immer die Hauptfarbe */ look().sky && look().tone ? '' : `<div class="row">${disc('flame')}<label class="grow" for="try-flame">${text($t('Flamme in der Hauptfarbe'), $t('Die Flamme deiner Streak hat genau dieselbe Farbe'))}</label>
      <label class="switch"><input type="checkbox" id="try-flame" ${look().flame ? 'checked' : ''}><span></span></label></div>`}
  </div>

  <h2 class="section-title" id="set-try-data">${$t('Workouts und Daten')}</h2>
  <div class="list">
    <button class="row" type="button" data-auto-end>${disc('timer')}<span class="grow">${text($t('Vergessene Workouts beenden'), endSub())}</span>${chev()}</button>
    <button class="row" type="button" data-csv>${disc('list')}<span class="grow">${text($t('Als Tabelle exportieren'), $t('CSV für Excel oder Numbers'))}</span>${chev()}</button>
    <label class="row" for="csv-file">${disc('download')}<span class="grow">${text($t('Aus Strong oder Hevy importieren'), $t('Workouts aus deren CSV-Export'))}</span>${chev()}</label>
  </div>
  <input class="file-input" type="file" id="csv-file" accept=".csv,text/csv,text/comma-separated-values,text/plain">
  ${/* Erinnerung fuer den Nutzer: Der Hinweis ist fest eingebaut, soll aber noch durchgesehen werden. Danach faellt die Zeile weg */''}
  <div class="list mt-12"><button class="row" type="button" data-health>${disc('heart')}
    <span class="grow">${text($t('Gesundheitshinweis'), $t('Noch prüfen: So sehen ihn neue Nutzer beim ersten Start'))}</span>${chev()}</button></div>`;

export function render(root) {
  root.classList.add('has-topbar', 'set-view');
  const draw = () => { root.innerHTML = pageHTML(); };
  draw();
  const at = jumpTo;
  jumpTo = null;
  // Aus der Suche: gleich zum Abschnitt, nachdem der Router oben angefangen hat
  const jump = at && setTimeout(() => {
    const h = root.querySelector(`#set-${at}`);
    if (h) window.scrollTo(0, Math.max(0, window.scrollY + h.getBoundingClientRect().top - 90));
  }, 60);

  // Ein Schalter gleitet erst hinueber, dann zeichnet die Seite neu. Kommen oder gehen dabei Zeilen, bleibt er unter dem Finger
  let quiet = false;
  const flip = async (inp, save) => {
    quiet = true;
    await save(inp.checked);
    quiet = false;
    setTimeout(() => {
      if (!root.isConnected || !inp.isConnected) return;
      const was = inp.getBoundingClientRect().top;
      draw();
      const now = root.querySelector(`#${inp.id}`);
      if (now) window.scrollBy(0, now.getBoundingClientRect().top - was);
    }, 260);
  };
  const offs = [
    on(root, 'click', '[data-sandbox]', () => (db.inSandbox ? navigate('#/testbereich/daten') : enterSandbox())),
    on(root, 'change', '[data-area]', (e, inp) => flip(inp, (v) => setArea(inp.dataset.area, v))),
    on(root, 'change', '#try-bare', (e, inp) => flip(inp, (v) => saveLook({ bareIcons: v }))),
    on(root, 'change', '#try-flame', (e, inp) => flip(inp, (v) => saveLook({ flame: v ? 'same' : '' }))),
    on(root, 'click', '[data-auto-end]', async () => {
      const v = await actionSheet({ title: $t('Wie lange ohne Eingabe? Das Workout endet dann beim letzten abgehakten Satz, pausierte bleiben offen.'), actions: AUTO_END.map(([value, label]) => ({ label, value: String(value) })) });
      if (v != null) db.saveSettings({ autoFinishMin: Number(v) });
    }),
    on(root, 'click', '[data-csv]', openCsv),
    on(root, 'change', '#csv-file', (e, inp) => { const f = inp.files && inp.files[0]; inp.value = ''; if (f) openImport(f); }),
    on(root, 'click', '[data-health]', () => openHealth({ first: true })),
    db.subscribe(() => { if (!quiet) draw(); }),
  ];
  return () => { clearTimeout(jump); offs.forEach((f) => f()); };
}
