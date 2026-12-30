// Feier des ersten Workouts: liegt einmal ueber der Zusammenfassung (views/summary.js), mit Konfetti in der
// Hauptfarbe und dem Faultier. Darunter steht, was durch dieses eine Workout ab jetzt moeglich ist, mit echten
// Werten aus der App, und der Weg zum naechsten Meilenstein. Dass sie gezeigt wurde, merkt sich
// settings.firstCheered (ID des Workouts), damit sie nach „Zurueck ins Workout“ nicht noch einmal kommt.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { sloth } from './sloth.js';
import { sessionMuscleSets } from '../lib/muscle-load.js';
import { sessionWorkSets, sessionVolume } from '../lib/stats.js';
import { analyzeBalance, waitText } from '../lib/balance.js';
import { balanceOn } from '../lib/trial.js';
import { streak } from '../lib/streak.js';
import { fmtVolume } from '../lib/format.js';
import { el, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const NEXT = 10; // naechster Meilenstein (summary.js, MILESTONES)
const PIECES = 46;

/** Ist s das erste abgeschlossene Workout? */
export const isFirstWorkout = (s) => s.status === 'done' && db.doneSessions().every((x) => x.id === s.id);
/** Beim Beenden feiern? (nur einmal) */
export const shouldCheer = (s) => isFirstWorkout(s) && sessionWorkSets(s) > 0 && db.state.settings.firstCheered !== s.id;

/** Was jetzt moeglich ist -> [[icon, titel, text]] */
function unlocked(s) {
  const muscles = Object.values(sessionMuscleSets(s)).filter((n) => n > 0).length;
  const st = streak();
  const left = st.week.target - st.week.done;
  const list = [
    ['repeat', $t('Deine Werte sind gemerkt'), s.templateId ? $t`Beim nächsten „${s.name}“ stehen Gewicht und Wiederholungen von heute schon da.` : $t('Bei diesen Übungen stehen Gewicht und Wiederholungen von heute schon da.')],
    ['trophy', $t('Rekorde zählen ab jetzt'), $t('Jede Steigerung gegenüber heute bekommt einen Pokal.')],
  ];
  if (muscles) list.push(['body', $t('Deine Erholung läuft'), muscles === 1 ? $t('Ein Muskel erholt sich gerade. Die Figur auf Start zeigt dir, wann er wieder bereit ist.') : $t`${muscles} Muskeln erholen sich gerade. Die Figur auf Start zeigt dir, wann sie wieder bereit sind.`]);
  list.push(['flame', $t('Deine Streak beginnt'), !st.on ? $t('Gib deinen Workouts im Wochenplan feste Tage, dann zählt sie deine geschafften Wochen.')
    : st.week.ok ? $t('Du hast alle Workouts dieser Woche geschafft. Die Flamme brennt!')
      : left > 0 ? $t`Noch ${left} ${left === 1 ? $t('Workout##klein') : $t('Workouts##klein')} in dieser Woche, dann brennt die Flamme.`
        : $t('Schaffst du alle geplanten Workouts einer Woche, brennt die Flamme.')]);
  const bal = balanceOn() && analyzeBalance({ weeks: 4, trends: false });
  list.push(['chart', $t('Verlauf und Statistik füllen sich'), !bal ? $t('Mit jedem Workout siehst du dort besser, wie du dich steigerst.') : bal.enough ? $t('Die Muskelbalance zeigt dir schon, welche Muskeln zu kurz kommen.') : $t`Als Nächstes kommt die Muskelbalance. ${waitText(bal)}`]);
  return list;
}

function confettiHTML() {
  const colors = ['var(--gym)', 'var(--lvl-2)', 'var(--goal)', 'var(--text)', 'var(--lvl-4)'];
  const r = (a, b) => a + Math.random() * (b - a);
  return `<div class="fw-confetti" aria-hidden="true">${Array.from({ length: PIECES }, (_, i) =>
    `<i style="left:${r(0, 100).toFixed(1)}%;background:${colors[i % colors.length]};width:${r(6, 10).toFixed(1)}px;height:${r(8, 16).toFixed(1)}px;--dx:${r(-70, 70).toFixed(0)}px;--rot:${r(360, 1080).toFixed(0)}deg;--d:${r(0, 0.9).toFixed(2)}s;--t:${r(2.2, 3.8).toFixed(2)}s${i % 3 ? '' : ';border-radius:50%'}"></i>`).join('')}</div>`;
}

/** Feier zeigen -> Promise, erfuellt beim Schliessen */
export function cheerFirstWorkout(s) {
  if (document.querySelector('.fw')) return Promise.resolve();
  if (db.state.settings.firstCheered !== s.id) db.saveSettings({ firstCheered: s.id });
  const sets = sessionWorkSets(s), vol = sessionVolume(s);
  const wrap = el(`<div class="fw guide" role="dialog" aria-modal="true" aria-labelledby="fw-title">
      <div class="fw-scroll">
        <section class="fw-hero">
          <span class="fw-glow" aria-hidden="true"></span>
          ${sloth('lift', { cls: 'fw-sloth' })}
          <h1 class="title-xl" id="fw-title" tabindex="-1">${$t('Dein erstes Workout!')}</h1>
          <p class="fw-lead">${sets} ${sets === 1 ? $t('Satz') : $t('Sätze')} ${vol > 0 ? $t`und ${esc(fmtVolume(vol))} bewegt` : $t('geschafft##Sätze')}. ${$t('Der schwerste Schritt ist gemacht.')}</p>
        </section>
        <h2 class="section-title">${$t('Das geht ab jetzt')}</h2>
        <div class="list">${unlocked(s).map(([ic, t, x], i) => `<div class="row fw-row" style="--i:${i}"><span class="icon-disc sm">${icon(ic)}</span>
          <span class="grow"><span class="row-title">${esc(t)}</span><span class="row-sub">${esc(x)}</span></span></div>`).join('')}</div>
        <section class="card fw-next">
          <div class="fw-dots" aria-hidden="true">${Array.from({ length: NEXT }, (_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
          <p><strong>${$t`1 von ${NEXT}`}</strong> ${$t('bis zu deinem ersten Meilenstein')}</p>
        </section>
      </div>
      <div class="fw-foot"><button class="btn" type="button" data-fw-close>${$t('Zur Zusammenfassung')}</button></div>
      ${confettiHTML()}
    </div>`);
  const behind = document.getElementById('view');
  document.body.append(wrap);
  behind.inert = true;
  wrap.querySelector('#fw-title').focus({ preventScroll: true });
  return new Promise((resolve) => {
    const close = () => {
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('hashchange', close);
      behind.inert = false;
      wrap.classList.add('out');
      setTimeout(() => wrap.remove(), 280);
      resolve();
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    document.addEventListener('keydown', onKey, true);
    wrap.querySelector('[data-fw-close]').addEventListener('click', close, { once: true });
  });
}
