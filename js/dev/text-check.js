// Pruefung der Schriftgroesse (Einstellungen > Darstellung und Sprache), nur fuer die Entwicklung:
//   (await import('/js/dev/text-check.js')).schrift()            alle Seiten der Liste mit 120 %
//   (await import('/js/dev/text-check.js')).schrift(['#/start'])  nur diese
// Meldet Stellen, die erst mit grosser Schrift ueberlaufen oder abgeschnitten werden (Vergleich mit 100 %).
// Erst document.startViewTransition = undefined setzen.

import * as db from '../db.js';
import { navigate } from '../router.js';

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const view = () => document.querySelector('#view');

/** Alles, was breiter ist als sein Kasten, aus dem Bild ragt oder dessen Text unten abgeschnitten ist */
export function ueberlauf(root = view()) {
  const out = new Set(), W = document.documentElement.clientWidth;
  for (const n of root.querySelectorAll('*')) {
    if (n.closest('svg') || !n.getClientRects().length) continue;
    const cs = getComputedStyle(n), r = n.getBoundingClientRect();
    const name = `${n.tagName.toLowerCase()}.${[...n.classList].join('.')}`;
    const text = n.textContent.trim().replace(/\s+/g, ' ').slice(0, 30);
    if (!text) continue;
    const scrolls = /auto|scroll/.test(cs.overflowX) || n.closest('.chips-scroll');
    if (!scrolls && n.scrollWidth > n.clientWidth + 1 && n.clientWidth && cs.display !== 'inline') out.add(`breit ${name} „${text}“`);
    if (!/auto|scroll/.test(cs.overflowY) && cs.overflowY === 'hidden' && n.scrollHeight > n.clientHeight + 2 && n.clientHeight > 4) out.add(`hoch ${name} „${text}“`);
    if (!scrolls && !n.closest('[data-theme] .chips-scroll, .hscroll') && r.right > W + 1 && r.left < W) out.add(`rechts raus ${name} „${text}“`);
  }
  return out;
}

export async function schrift(pages = null, pct = 120) {
  const st = db.state, done = st.sessions.filter((s) => s.status === 'done');
  const list = pages || ['#/start', '#/einstellungen', '#/erscheinungsbild', '#/workout-auswahl', '#/sport', '#/timer', '#/wochenplan', '#/workouts',
    `#/workouts/${st.templates[0].id}`, `#/vorlage/${st.templates[0].id}`, '#/serie', '#/zyklus', '#/vorsaetze', '#/muskeln', '#/muskelbalance', '#/muskel/brust_mitte', '#/verlauf',
    `#/verlauf/${done[done.length - 1].id}`, `#/zusammenfassung/${done[done.length - 1].id}`, '#/kalender', '#/statistik', '#/uebungen', '#/uebung/bench-press', '#/neue-uebung', '#/nachtragen'];
  const html = document.documentElement, res = {};
  for (const p of list) {
    navigate(p);
    await wait(500);
    html.dataset.text = 100;
    await wait(60);
    const before = ueberlauf();
    html.dataset.text = pct;
    await wait(60);
    const neu = [...ueberlauf()].filter((x) => !before.has(x));
    if (neu.length) res[p] = neu;
  }
  return res;
}
