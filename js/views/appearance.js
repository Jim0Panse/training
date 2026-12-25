// Einstellungen › Erscheinungsbild (#/erscheinungsbild): Hell, Dunkel oder wie das iPhone, dazu die Hauptfarbe.
// Das Schema liegt in den Einstellungen (wandert mit dem Backup), die Hauptfarbe nur in localStorage (lib/skin.js).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { applyTheme } from '../lib/theme.js';
import { accent, setAccent, ACCENTS } from '../lib/skin.js';
import { on, esc } from '../lib/dom.js';
import { undoBar } from '../components/undo.js';
import { icon } from '../lib/icons.js';

export const THEMES = [['system', $t('System')], ['light', $t('Hell')], ['dark', $t('Dunkel')]];

/** Name der gewaehlten Farbe: „Orange“ oder „Eigene Farbe“ */
export const accentName = (cur = accent()) => (ACCENTS.find(([c]) => c === cur) || [, $t('Eigene Farbe')])[1];

export function render(root) {
  root.classList.add('has-topbar');

  const draw = () => {
    const st = db.state.settings;
    root.innerHTML = `
      ${topbar({ title: $t('Erscheinungsbild'), back: '#/einstellungen' })}

      <h2 class="section-title">${$t('Modus')}</h2>
      <div class="seg" role="tablist" aria-label="${$t('Hell oder dunkel')}">
        ${THEMES.map(([v, l]) => `<button type="button" data-theme-set="${v}" class="${st.theme === v ? 'on' : ''}" role="tab" aria-selected="${st.theme === v}">${l}</button>`).join('')}
      </div>
      <p class="field-hint set-hint">${$t('„System“ folgt der Einstellung des iPhones.')}</p>

      ${accentHTML()}
      <h2 class="section-title">${$t('Startseite')}</h2>
      <div id="home-order">${orderHTML()}</div>`;
  };

  draw();
  const offs = [
    on(root, 'click', '[data-theme-set]', async (e, b) => {
      const v = b.dataset.themeSet;
      applyTheme(v);
      await db.saveSettings({ theme: v });
    }),
    // Hauptfarbe: gilt sofort, liegt nur in localStorage (lib/skin.js). Nie neu zeichnen, solange der
    // Farbmischer offen ist: Er gehoert zum Eingabefeld und schloesse sich mit ihm.
    on(root, 'click', '[data-accent]', (e, b) => { setAccent(b.dataset.accent); markAccent(root); }),
    on(root, 'input', '#accent-custom', (e, inp) => { setAccent(inp.value); markAccent(root); }),
    on(root, 'change', '#accent-custom', (e, inp) => { setAccent(inp.value); markAccent(root); }),
    on(root, 'click', '[data-home-reset]', async () => {
      const old = db.state.settings.homeOrder;
      await db.saveSettings({ homeOrder: null });
      undoBar($t('Startseite zurückgesetzt'), () => db.saveSettings({ homeOrder: old }));
    }),
    db.subscribe(() => {
      root.querySelector('#home-order').innerHTML = orderHTML();
      // Nur der Modus kann sich hier von aussen aendern; die Farbauswahl bleibt stehen
      const v = db.state.settings.theme;
      root.querySelectorAll('[data-theme-set]').forEach((b) => { const on = b.dataset.themeSet === v; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    }),
  ];
  return () => offs.forEach((f) => f());
}

/** Startseite: wie man die Kacheln verschiebt, und zurueck zur Reihenfolge ab Werk */
const orderHTML = () => `${db.state.settings.homeOrder ? `<div class="list"><button class="row add-row" type="button" data-home-reset>${icon('undo')}<span class="grow">${$t('Reihenfolge der Kacheln zurücksetzen')}</span></button></div>` : ''}
  <p class="field-hint set-hint">${$t('Halte auf der Startseite eine Kachel gedrückt, um sie zu verschieben.')}</p>`;

/** Hauptfarbe waehlen: Vorgaben als runde Felder, dazu eine freie Farbe */
function accentHTML() {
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
