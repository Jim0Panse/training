// Einstellungen › Darstellung und Sprache (#/erscheinungsbild): Hell, Dunkel oder wie das iPhone, echtes Schwarz, Hauptfarbe,
// Farbschein im Hintergrund, Schriftgroesse, Sprache, Einheit kg/lbs und Geschlecht (= Koerperfigur). Hat man auf Start etwas ausgeblendet oder umsortiert, laesst es sich hier
// zuruecknehmen. Gespeichert und angewendet wird ueber lib/look.js.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { applyTheme, isDark, onTheme } from '../lib/theme.js';
import { accent, setAccent, ACCENTS } from '../lib/skin.js';
import { look, saveLook, saveAccent, showGlow, TEXT_SIZES } from '../lib/look.js';
import { on, esc, debounce } from '../lib/dom.js';
import { timeSliderHTML, bindTimeSlider, GLOW } from '../components/time-slider.js';
import { undoBar } from '../components/undo.js';
import { icon } from '../lib/icons.js';
import { langPref, setLangPref } from '../lib/i18n.js';
import { weightUnit } from '../lib/format.js';
import { bodySex } from '../components/body-map.js';
import { navigate } from '../router.js';
import { homeTiles, setTile } from './home.js';

export const THEMES = [['system', $t('System')], ['light', $t('Hell')], ['dark', $t('Dunkel')]];

const UNITS = [['kg', $t('Kilogramm (kg)')], ['lb', $t('Pfund (lbs)')]];
const LANGS = [['system', 'System'], ['de', 'Deutsch'], ['en', 'English']]; // jede Sprache in ihrer eigenen
const SEXES = [['m', $t('Männlich')], ['w', $t('Weiblich')]];

let jumpTo = null;
/** Aus der Suche: die Seite oeffnen und zu einem Abschnitt scrollen (id „set-…“) */
export function openLookAt(at) { jumpTo = at; navigate('#/erscheinungsbild'); }

/** Name der gewaehlten Farbe: „Orange“ oder „Eigene Farbe“ */
const accentName = (cur = accent()) => (ACCENTS.find(([c]) => c === cur) || [, $t('Eigene Farbe')])[1];

/** Echtes Schwarz wirkt nur im dunklen Modus: Bei „Hell“ gibt es den Schalter nicht, bei „System“ kann es dunkel werden */
const blackMatters = () => db.state.settings.theme !== 'light';

/** Auf echtem Schwarz gibt es keinen Farbschein, also auch keinen Regler */
const glowShows = () => !(look().black && isDark());

/** Umschalter: attr ist das data-Attribut der Knoepfe, list [[Wert, Name]] */
const seg = (attr, label, list, cur) => `<div class="seg" role="tablist" aria-label="${label}">
    ${list.map(([v, l]) => `<button type="button" ${attr}="${v}" class="${v === cur ? 'on' : ''}" role="tab" aria-selected="${v === cur}">${l}</button>`).join('')}
  </div>`;

export function render(root) {
  root.classList.add('has-topbar');

  const draw = () => {
    const l = look();
    root.innerHTML = `
      ${topbar({ title: $t('Darstellung und Sprache'), back: '#/einstellungen' })}

      <h2 class="section-title">${$t('Modus')}</h2>
      ${seg('data-theme-set', $t('Hell oder dunkel'), THEMES, db.state.settings.theme)}
      <p class="field-hint set-hint">${$t('„System“ folgt der Einstellung des iPhones.')}</p>
      <div class="info-fold ${blackMatters() ? 'open' : ''}" id="black-fold" ${blackMatters() ? '' : 'inert'}><div class="info-fold-in black-in"><div class="list">
        <div class="row"><label class="grow" for="look-black"><span class="row-title">${$t('Echtes Schwarz')}</span><span class="row-sub">${$t('Im dunklen Modus ganz schwarz, ohne Farbschein')}</span></label>
          <label class="switch"><input type="checkbox" id="look-black" ${l.black ? 'checked' : ''}><span></span></label></div>
      </div></div></div>

      ${accentHTML(l.glow)}

      <h2 class="section-title">${$t('Schriftgröße')}</h2>
      ${seg('data-text-set', $t('Schriftgröße'), TEXT_SIZES, l.textSize)}

      <h2 class="section-title" id="set-lang">${$t('Sprache')}</h2>
      ${seg('data-lang', $t('Sprache'), LANGS, langPref())}

      <h2 class="section-title" id="set-unit">${$t('Einheit')}</h2>
      ${seg('data-unit', $t('Gewichtseinheit'), UNITS, weightUnit())}

      <h2 class="section-title" id="set-sex">${$t('Geschlecht')}</h2>
      ${seg('data-sex', $t('Geschlecht'), SEXES, bodySex())}
      <p class="field-hint set-hint end">${$t('Bestimmt, welcher Körper in den Muskelansichten erscheint.')}</p>

      <div id="home-back">${homeHTML()}</div>`;
  };

  /** Umschalter und Schalter auf den neuen Stand bringen, ohne die Seite neu zu zeichnen: Der Farbmischer bliebe sonst nicht offen */
  const mark = () => {
    const l = look();
    const segs = [['data-theme-set', db.state.settings.theme], ['data-text-set', l.textSize], ['data-lang', langPref()], ['data-unit', weightUnit()], ['data-sex', bodySex()]];
    segs.forEach(([attr, cur]) => root.querySelectorAll(`[${attr}]`).forEach((b) => { const is = b.getAttribute(attr) === String(cur); b.classList.toggle('on', is); b.setAttribute('aria-selected', is); }));
    root.querySelector('#look-black').checked = l.black;
    const fold = root.querySelector('#black-fold');
    fold.classList.toggle('open', blackMatters());
    fold.inert = !blackMatters();
    const glow = root.querySelector('#glow-fold');
    glow.classList.toggle('open', glowShows());
    glow.inert = !glowShows();
    const back = homeHTML();
    if (back !== shown) { shown = back; root.querySelector('#home-back').innerHTML = back; }
  };

  const keepGlow = debounce((v) => saveLook({ glow: v }), 250); // beim Ziehen nur zeigen

  let shown = homeHTML(); // was gerade unter „Startseite“ steht
  draw();
  // Aus der Suche: gleich zum Abschnitt, nachdem der Router oben angefangen hat
  const at = jumpTo;
  jumpTo = null;
  const jump = at && setTimeout(() => {
    const h = root.querySelector(`#set-${at}`);
    if (h) window.scrollTo(0, Math.max(0, window.scrollY + h.getBoundingClientRect().top - 90));
  }, 60);
  const offs = [
    on(root, 'click', '[data-theme-set]', async (e, b) => {
      const v = b.dataset.themeSet;
      applyTheme(v);
      await db.saveSettings({ theme: v });
    }),
    on(root, 'change', '#look-black', (e, inp) => saveLook({ black: inp.checked })),
    bindTimeSlider(root, (v) => { showGlow(v); keepGlow(v); }, GLOW),
    on(root, 'click', '[data-text-set]', (e, b) => saveLook({ textSize: Number(b.dataset.textSet) })),
    // Viele Texte stehen in Konstanten, darum laedt die App fuer die neue Sprache neu; die Seite bleibt dieselbe
    on(root, 'click', '[data-lang]', async (e, b) => {
      const other = setLangPref(b.dataset.lang);
      await db.saveSettings({ lang: b.dataset.lang });
      if (other) { await db.flushAll(); location.reload(); }
    }),
    on(root, 'click', '[data-unit]', (e, b) => db.saveSettings({ unit: b.dataset.unit })),
    on(root, 'click', '[data-sex]', (e, b) => db.saveSettings({ sex: b.dataset.sex })),
    // Hauptfarbe: gilt sofort. Nie neu zeichnen, solange der Farbmischer offen ist: Er gehoert zum Eingabefeld und
    // schloesse sich mit ihm. Gespeichert wird erst die fertige Wahl
    on(root, 'click', '[data-accent]', (e, b) => { saveAccent(b.dataset.accent); markAccent(root); }),
    on(root, 'input', '#accent-custom', (e, inp) => { setAccent(inp.value); markAccent(root); }),
    on(root, 'change', '#accent-custom', (e, inp) => { saveAccent(inp.value); markAccent(root); }),
    on(root, 'click', '[data-tile-on]', (e, b) => setTile(b.dataset.tileOn, true)),
    on(root, 'click', '[data-home-reset]', async () => {
      const old = db.state.settings.homeOrder;
      await db.saveSettings({ homeOrder: null });
      undoBar($t('Reihenfolge zurückgesetzt'), () => db.saveSettings({ homeOrder: old }));
    }),
    db.subscribe(mark),
    onTheme(mark), // bei „System“ schaltet das iPhone um
  ];
  return () => {
    clearTimeout(jump);
    offs.forEach((f) => f());
    if (accent() !== db.state.settings.accent) saveAccent(accent()); // Farbmischer beim Verlassen noch offen
  };
}

/** Startseite: Ausgeblendetes und die Reihenfolge ab Werk zurueckholen. Ist nichts geaendert, steht hier nichts */
const homeHTML = () => {
  const rows = [
    ...homeTiles().filter((t) => !t.on).map((t) => `<button class="row add-row" type="button" data-tile-on="${t.id}">${icon(t.icon)}<span class="grow">${$t`„${esc(t.name)}“ wieder anzeigen`}</span></button>`),
    ...(db.state.settings.homeOrder ? [`<button class="row add-row" type="button" data-home-reset>${icon('undo')}<span class="grow">${$t('Reihenfolge zurücksetzen')}</span></button>`] : []),
  ];
  return rows.length ? `<h2 class="section-title">${$t('Startseite')}</h2><div class="list">${rows.join('')}</div>` : '';
};

/** Hauptfarbe waehlen: Vorgaben als runde Felder, dazu eine freie Farbe. Darunter, wie stark sie im Hintergrund leuchtet */
function accentHTML(glow) {
  const cur = accent();
  const preset = ACCENTS.some(([c]) => c === cur);
  return `<h2 class="section-title">${$t('Hauptfarbe')}</h2>
    <div class="card set-card">
      <div class="accent-row" role="radiogroup" aria-label="${$t('Hauptfarbe')}">
        ${ACCENTS.map(([c, l]) => `<button type="button" class="accent-sw ${c === cur ? 'on' : ''}" data-accent="${c}" role="radio" aria-checked="${c === cur}" aria-label="${l}" style="--sw:${c}"></button>`).join('')}
        <label class="accent-sw accent-free ${preset ? '' : 'on'}" style="--sw:${preset ? 'transparent' : cur}" aria-label="${$t('Eigene Farbe wählen')}">
          <input type="color" id="accent-custom" value="${cur.toLowerCase()}">${icon('plus')}</label>
      </div>
      <p class="field-hint mt-8" id="accent-hint">${accentHint(cur)}</p>
      <div class="info-fold ${glowShows() ? 'open' : ''}" id="glow-fold" ${glowShows() ? '' : 'inert'}><div class="info-fold-in"><div class="set-line">${timeSliderHTML(glow, GLOW)}</div></div></div>
    </div>`;
}

const accentHint = (cur) => $t`${esc(accentName(cur))}. Färbt Fortschritt, Muskeln, Glut und alles Antippbare.`;

/** Auswahl der Hauptfarbe auf den neuen Stand bringen, ohne das Eingabefeld zu ersetzen */
function markAccent(root) {
  const cur = accent();
  const preset = ACCENTS.some(([c]) => c === cur);
  root.querySelectorAll('[data-accent]').forEach((b) => { const on = b.dataset.accent === cur; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  const free = root.querySelector('.accent-free');
  if (free) { free.classList.toggle('on', !preset); free.style.setProperty('--sw', preset ? 'transparent' : cur); }
  const hint = root.querySelector('#accent-hint');
  if (hint) hint.innerHTML = accentHint(cur);
}
