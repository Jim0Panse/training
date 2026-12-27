// Bereich „Plan“ (#/plan, in Erprobung): schaltet zwischen Wochenplan, allen Workouts und den Uebungen um. Die drei Seiten
// sind dieselben wie sonst, sie bekommen nur den gemeinsamen Kopf (area) statt ihrer Kopfleiste mit dem Zurueck-Pfeil.

import * as plan from './plan.js';
import * as templates from './templates.js';
import * as exercises from './exercises.js';
import { trial } from '../lib/trial.js';
import { planPart, setPlanPart } from '../lib/plan-area.js';
import { on } from '../lib/dom.js';

const VIEWS = { woche: plan, workouts: templates, uebungen: exercises };

export function render(root, params, opts = {}) {
  if (!trial('plan')) return exercises.render(root, params, opts);
  let off = null;
  const show = (o) => {
    if (off) { off(); root.className = 'view'; root.innerHTML = ''; window.scrollTo(0, 0); }
    off = VIEWS[planPart()].render(root, {}, { ...o, area: true });
  };
  show(opts);
  const offs = [on(root, 'click', '[data-plan-part]', (e, b) => {
    if (b.dataset.planPart === planPart()) return;
    setPlanPart(b.dataset.planPart);
    show({});
  })];
  return () => { offs.forEach((f) => f()); if (off) off(); };
}
/** #/uebungen: solange der Bereich „Plan“ an ist, dort die Uebungen */
export const renderExercises = (root, params, opts) => { setPlanPart('uebungen'); return render(root, params, opts); };
