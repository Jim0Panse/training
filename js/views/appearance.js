// Einstellungen › Darstellung und Sprache (#/erscheinungsbild): Hell, Dunkel oder wie das iPhone, echtes Schwarz, Hauptfarbe,
// Farbschein im Hintergrund, Hintergrund nach der Tageszeit (js/sky.js, mit Vorschau), Schriftgroesse, Sprache, Einheit kg/lbs und Geschlecht
// (= Koerperfigur). Gespeichert und angewendet wird ueber lib/look.js.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { applyTheme, isDark, onTheme } from '../lib/theme.js';
import { chosenAccent, setAccent, ACCENTS } from '../lib/skin.js';
import { look, saveLook, saveAccent, showGlow, TEXT_SIZES } from '../lib/look.js';
import { on, esc, debounce } from '../lib/dom.js';
import { timeSliderHTML, bindTimeSlider, GLOW } from '../components/time-slider.js';
import { icon } from '../lib/icons.js';
import { langPref, setLangPref } from '../lib/i18n.js';
import { weightUnit, fmtTime } from '../lib/format.js';
import { bodySex } from '../components/body-map.js';
import { navigate } from '../router.js';

export const THEMES = [['system', $t('System')], ['light', $t('Hell')], ['dark', $t('Dunkel')]];

const UNITS = [['kg', $t('Kilogramm (kg)')], ['lb', $t('Pfund (lbs)')]];
const LANGS = [['system', 'System'], ['de', 'Deutsch'], ['en', 'English']]; // jede Sprache in ihrer eigenen
const SEXES = [['m', $t('Männlich')], ['w', $t('Weiblich')]];

let jumpTo = null;
/** Aus der Suche: die Seite oeffnen und zu einem Abschnitt scrollen (id „set-…“) */
export function openLookAt(at) { jumpTo = at; navigate('#/erscheinungsbild'); }

/** Name der gewaehlten Farbe: „Orange“ oder „Eigene Farbe“ */
const accentName = (cur = chosenAccent()) => (ACCENTS.find(([c]) => c === cur) || [, $t('Eigene Farbe')])[1];

/** Echtes Schwarz wirkt nur im dunklen Modus: Bei „Hell“ gibt es den Schalter nicht, bei „System“ kann es dunkel werden */
const blackMatters = () => db.state.settings.theme !== 'light';

/** Auf echtem Schwarz gibt es keinen Farbschein, also auch keinen Regler */
const glowShows = () => !(look().black && isDark());

/** Regler „Vorschau“ fuer den Hintergrund: zeigt den Himmel zu einer anderen Uhrzeit (Minuten seit Mitternacht) */
const clockOf = (v) => fmtTime(new Date(2026, 0, 1, 0, v));
const SKY = { id: 'sky', name: $t('Vorschau##Tageszeit'), min: 0, max: 1425, step: 15, bar: 30, unit: '', cls: 'line', num: clockOf, label: clockOf };
const nowMin = () => { const d = new Date(); return Math.min(SKY.max, Math.round((d.getHours() * 60 + d.getMinutes()) / 15) * 15); };
const skySlider = () => timeSliderHTML(window.sky.peeking() ?? nowMin(), { ...SKY, mark: [nowMin(), $t('Jetzt')] });
const skySub = () => (look().black && isDark() ? $t('Bei „Echtes Schwarz“ wechselt nur die Hauptfarbe') : look().tone ? $t('Folgt der Sonne') : $t('Auch die Hauptfarbe folgt der Sonne'));

/** Umschalter: attr ist das data-Attribut der Knoepfe, list [[Wert, Name]] */
const seg = (attr, label, list, cur) => `<div class="seg" role="tablist" aria-label="${label}">
    ${list.map(([v, l]) => `<button type="button" ${attr}="${v}" class="${v === cur ? 'on' : ''}" role="tab" aria-selected="${v === cur}">${l}</button>`).join('')}
  </div>`;

export function render(root) {
  root.classList.add('has-topbar', 'set-view');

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

      <h2 class="section-title" id="set-sky">${$t('Tageszeit')}</h2>
      <div class="list sky-list">
        <div class="row"><label class="grow" for="look-sky"><span class="row-title">${$t('Hintergrund nach Tageszeit')}</span><span class="row-sub" id="sky-sub">${skySub()}</span></label>
          <label class="switch"><input type="checkbox" id="look-sky" ${l.sky ? 'checked' : ''}><span></span></label></div>
        <div class="info-fold ${l.sky ? 'open' : ''}" id="sky-fold" ${l.sky ? '' : 'inert'}><div class="info-fold-in">
          <div class="row"><label class="grow" for="look-tone"><span class="row-title">${$t('Hauptfarbe im Ton der Tageszeit')}</span><span class="row-sub">${$t('Deine Farbe bleibt, nur ihr Ton wandert. Die Flamme geht mit.')}</span></label>
            <label class="switch"><input type="checkbox" id="look-tone" ${l.tone ? 'checked' : ''}><span></span></label></div>
          <div class="sky-try"><div id="sky-slider">${skySlider()}</div>
          <p class="field-hint">${$t('Zum Ansehen, auch auf den anderen Seiten. Nach zwei Minuten gilt wieder die echte Uhrzeit.')}</p></div></div></div>
      </div>

      <div id="accent-box">${accentHTML(l.glow)}</div>

      <h2 class="section-title">${$t('Schriftgröße')}</h2>
      ${seg('data-text-set', $t('Schriftgröße'), TEXT_SIZES, l.textSize)}

      <h2 class="section-title" id="set-lang">${$t('Sprache')}</h2>
      ${seg('data-lang', $t('Sprache'), LANGS, langPref())}

      <h2 class="section-title" id="set-unit">${$t('Einheit')}</h2>
      ${seg('data-unit', $t('Gewichtseinheit'), UNITS, weightUnit())}

      <h2 class="section-title" id="set-sex">${$t('Geschlecht')}</h2>
      ${seg('data-sex', $t('Geschlecht'), SEXES, bodySex())}
      <p class="field-hint set-hint end">${$t('Bestimmt, welcher Körper in den Muskelansichten erscheint.')}</p>`;
  };

  /** Umschalter und Schalter auf den neuen Stand bringen, ohne die Seite neu zu zeichnen: Der Farbmischer bliebe sonst nicht offen */
  const mark = () => {
    const l = look();
    const segs = [['data-theme-set', db.state.settings.theme], ['data-text-set', l.textSize], ['data-lang', langPref()], ['data-unit', weightUnit()], ['data-sex', bodySex()]];
    segs.forEach(([attr, cur]) => root.querySelectorAll(`[${attr}]`).forEach((b) => { const is = b.getAttribute(attr) === String(cur); b.classList.toggle('on', is); b.setAttribute('aria-selected', is); }));
    root.querySelector('#look-black').checked = l.black;
    root.querySelector('#look-sky').checked = l.sky;
    root.querySelector('#look-tone').checked = l.tone;
    root.querySelector('#sky-sub').textContent = skySub();
    const sky = root.querySelector('#sky-fold');
    sky.classList.toggle('open', l.sky);
    sky.inert = !l.sky;
    // Gibt die Sonne die Hauptfarbe vor, ist sie nicht zu waehlen: Die Karte zeigt dann nur einen Satz
    const box = root.querySelector('#accent-box');
    if (!!box.querySelector('.accent-row') === window.sky.leads()) box.innerHTML = accentHTML(l.glow);
    else markAccent(root);
    const fold = root.querySelector('#black-fold');
    fold.classList.toggle('open', blackMatters());
    fold.inert = !blackMatters();
    const glow = root.querySelector('#glow-fold');
    glow.classList.toggle('open', glowShows());
    glow.inert = !glowShows();
  };

  const keepGlow = debounce((v) => saveLook({ glow: v }), 250); // beim Ziehen nur zeigen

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
    on(root, 'change', '#look-sky', (e, inp) => saveLook({ sky: inp.checked })),
    on(root, 'change', '#look-tone', (e, inp) => saveLook({ tone: inp.checked })),
    bindTimeSlider(root, (v) => { const now = v === nowMin(); window.sky.peek(now ? null : v); root.querySelector('[data-ts-mark="sky"]').classList.toggle('on', now); }, SKY),
    // Jetzt: Die Marke wandert mit der Uhrzeit, darum hier statt ueber mark im Regler
    on(root, 'click', '[data-ts-mark="sky"]', () => { window.sky.peek(null, true); root.querySelector('#sky-slider').innerHTML = skySlider(); }),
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
    db.subscribe(mark),
    onTheme(mark), // bei „System“ schaltet das iPhone um
  ];
  return () => {
    clearTimeout(jump);
    offs.forEach((f) => f());
    if (chosenAccent() !== db.state.settings.accent) saveAccent(chosenAccent()); // Farbmischer beim Verlassen noch offen
  };
}

/** Hauptfarbe waehlen: Vorgaben als runde Felder, dazu eine freie Farbe. Darunter, wie stark sie im Hintergrund leuchtet */
function accentHTML(glow) {
  const cur = chosenAccent();
  const preset = ACCENTS.some(([c]) => c === cur);
  // Gibt die Sonne die Hauptfarbe vor (js/sky.js), ist hier nichts zu waehlen
  return `<h2 class="section-title">${$t('Hauptfarbe')}</h2>
    <div class="card set-card">
      ${window.sky.leads() ? `<p class="field-hint" id="accent-hint">${$t`Folgt gerade der Tageszeit. Deine Wahl (${esc(accentName(cur))}) gilt wieder, wenn du „Hintergrund nach Tageszeit“ ausschaltest.`}</p>`
    : `<div class="accent-row" role="radiogroup" aria-label="${$t('Hauptfarbe')}">
        ${ACCENTS.map(([c, l]) => `<button type="button" class="accent-sw ${c === cur ? 'on' : ''}" data-accent="${c}" role="radio" aria-checked="${c === cur}" aria-label="${l}" style="--sw:${c}"></button>`).join('')}
        <label class="accent-sw accent-free ${preset ? '' : 'on'}" style="--sw:${preset ? 'transparent' : cur}" aria-label="${$t('Eigene Farbe wählen')}">
          <input type="color" id="accent-custom" value="${cur.toLowerCase()}">${icon('plus')}</label>
      </div>
      <p class="field-hint mt-8" id="accent-hint">${accentHint(cur)}</p>`}
      <div class="info-fold ${glowShows() ? 'open' : ''}" id="glow-fold" ${glowShows() ? '' : 'inert'}><div class="info-fold-in"><div class="set-line">${timeSliderHTML(glow, GLOW)}</div></div></div>
    </div>`;
}

const accentHint = (cur) => (window.sky.accent() ? $t`${esc(accentName(cur))}. Der Ton wandert mit der Tageszeit.` : $t`${esc(accentName(cur))}. Färbt Fortschritt, Muskeln, Glut und alles Antippbare.`);

/** Auswahl der Hauptfarbe auf den neuen Stand bringen, ohne das Eingabefeld zu ersetzen */
function markAccent(root) {
  const cur = chosenAccent();
  const preset = ACCENTS.some(([c]) => c === cur);
  root.querySelectorAll('[data-accent]').forEach((b) => { const on = b.dataset.accent === cur; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  const free = root.querySelector('.accent-free');
  if (free) { free.classList.toggle('on', !preset); free.style.setProperty('--sw', preset ? 'transparent' : cur); }
  const hint = root.querySelector('#accent-hint');
  if (hint) hint.innerHTML = accentHint(cur);
}
