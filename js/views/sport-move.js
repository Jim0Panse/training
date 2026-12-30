// Seite „Bewegung zerlegt“ (#/bewegung/:sport): die typische Bewegung einer Sportart in Phasen, darunter die der anderen Sportarten. In Erprobung (lib/trial.js „move“).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { sportMoveFigure } from '../components/sport-move.js';
import { SPORT_PRESETS } from '../data/sports.js';
import { sportMove } from '../data/sport-moves.js';
import { esc, on } from '../lib/dom.js';
import { navigate } from '../router.js';
import { icon } from '../lib/icons.js';
import { sport, presetOf } from '../lib/sport.js';

export function render(root, params) {
  const own = presetOf(sport()), p = SPORT_PRESETS.find((x) => x.id === params.sport) || own || SPORT_PRESETS[0];
  // Die eigene Sportart steht vorn
  const others = SPORT_PRESETS.filter((x) => x !== p).sort((a, b) => (b === own) - (a === own));
  root.classList.add('has-topbar');
  root.innerHTML = `${topbar({ title: p.name, back: '#/sport' })}
    <div data-fig></div>
    <h2 class="section-title">${$t('Andere Sportarten')}</h2>
    <div class="list">${others.map((x) => `<button class="row" type="button" data-move="${x.id}"><span class="icon-disc sport sm">${icon(x.icon)}</span><span class="grow"><span class="row-title">${esc(x.name)}</span><span class="row-sub">${esc(sportMove(x.id).name)}</span></span>${icon('chevronRight', 'chev')}</button>`).join('')}</div>`;
  const fig = sportMoveFigure(p.id);
  root.querySelector('[data-fig]').replaceWith(fig.node);
  // Ersetzt die Seite, damit „Zurück“ nicht durch alle angesehenen Sportarten fuehrt
  const offs = [db.subscribe(() => fig.refresh()), on(root, 'click', '[data-move]', (e, b) => navigate(`#/bewegung/${b.dataset.move}`, { replace: true }))];
  return () => { offs.forEach((f) => f()); fig.destroy(); };
}
