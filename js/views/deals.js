// Vorteile von Partnern (#/vorteile, aus den Einstellungen; in Erprobung, lib/trial.js „deals“): alle Anzeigen an einem Ort,
// den man nur aufsucht, wenn man will. Jede Zeile oeffnet das Blatt mit dem Code (components/ad.js).

import { $t } from '../lib/i18n.js';
import { topbar } from '../components/header.js';
import { bindAds } from '../components/ad.js';
import { PARTNERS } from '../data/partners.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

export function render(root) {
  root.classList.add('has-topbar');
  root.innerHTML = `
    ${topbar({ title: $t('Vorteile'), back: '#/einstellungen' })}
    <h2 class="section-title">${$t('Anzeigen')}</h2>
    <div class="list">${Object.entries(PARTNERS).map(([id, p]) => `<button class="row" type="button" data-ad="${id}"><span class="icon-disc sm">${icon(p.icon)}</span>
      <span class="grow"><span class="row-title">${esc(p.offer)}</span><span class="row-sub">${esc(p.name)}\u2003${esc(p.title)}</span></span>${icon('chevronRight', 'chev')}</button>`).join('')}</div>
    <p class="st-foot">${$t('Diese Partner sind nur Beispiele. Echte würden dafür bezahlen, hier zu stehen.')}</p>`;
  return bindAds(root);
}
