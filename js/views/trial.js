// Neue Bedienung (#/erprobung, aus dem Testbereich): je Aenderung ein Schalter (lib/trial.js). Ist etwas an, fuehrt „Ansehen“ dorthin, wo man es sieht.
// Ebenso die Werbeplaetze (#/werbeplaetze, params.ads), erst was am wenigsten auffaellt.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { trials, trial, setTrial, adPlaces } from '../lib/trial.js';
import { TEST } from '../channel.js';
import { on, esc } from '../lib/dom.js';

const hrefOf = (t) => (typeof t.href === 'function' ? t.href() : t.href);
const switchHTML = (id, checked) => `<label class="switch"><input type="checkbox" id="tr-${id}" ${checked ? 'checked' : ''}><span></span></label>`;

function rowHTML(t) {
  const isOn = trial(t.id), href = isOn && hrefOf(t);
  return `<div class="row tr-row"><span class="grow"><label for="tr-${t.id}"><span class="row-title">${esc(t.name)}</span><span class="row-sub">${esc(t.text)}</span></label>
      ${href ? `<a class="link-btn" href="${esc(href)}" aria-label="${$t`${esc(t.name)}: ansehen`}">${$t('Ansehen')}</a>` : ''}</span>
    ${switchHTML(t.id, isOn)}</div>`;
}

/** Seite eines Bereichs, der ausgeschaltet ist (app.js) */
export function renderOff(root) {
  root.classList.add('has-topbar');
  root.innerHTML = `${topbar({ title: $t('Testbereich'), back: '#/start' })}<div class="empty"><strong>${$t('Dieser Bereich ist ausgeschaltet')}</strong>${$t('Du findest ihn in den Einstellungen im Testbereich.')}</div>`;
}

export function render(root, { ads } = {}) {
  root.classList.add('has-topbar');
  const draw = () => {
    if (!TEST) { root.innerHTML = `${topbar({ title: $t('Neue Bedienung'), back: '#/einstellungen' })}<div class="empty"><strong>${$t('Hier gibt es gerade nichts zu erproben')}</strong></div>`; return; }
    if (ads) {
      root.innerHTML = `
        ${topbar({ title: $t('Werbeplätze'), back: '#/testbereich' })}
        <div class="list mt-12">${adPlaces().map(rowHTML).join('')}</div>
        <p class="st-foot">${$t('Alle Partner sind erfunden. Jede Anzeige ist gekennzeichnet, für alle gleich und sendet nichts.')}</p>`;
      return;
    }
    const list = trials();
    const groups = [...new Set(list.map((t) => t.group))];
    root.innerHTML = `
      ${topbar({ title: $t('Neue Bedienung'), back: '#/testbereich' })}
      ${groups.map((g) => `<h2 class="section-title">${esc(g)}</h2><div class="list">${list.filter((t) => t.group === g).map(rowHTML).join('')}</div>`).join('')}
      <p class="st-foot">${$t('Ausschalten bringt die gewohnte Ansicht sofort zurück. Deine Daten ändern sich dadurch nicht.')}</p>`;
  };
  draw();
  const offs = [
    on(root, 'change', '.switch input', async (e, inp) => {
      await setTrial({ [inp.id.slice(3)]: inp.checked });
    }),
    // Der Schalter gleitet erst hinueber, dann zeichnet die Seite neu
    db.subscribe(() => setTimeout(() => { if (root.isConnected) draw(); }, 220)),
  ];
  return () => offs.forEach((f) => f());
}
