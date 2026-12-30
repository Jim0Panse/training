// Kachel „Streak“ oben auf Start, nach Bild 1 und 5 der Designvorlagen.
// In der Mitte die Streak (lib/streak.js): wie viele Wochen in Folge der Wochenplan geschafft wurde. Der Bogen
// aus Punkten zeigt, wie weit diese Woche ist: Jedes Workout aus dem Plan fuellt ihn weiter, voll heisst die
// Streak waechst. 28 Striche ueber 200 Grad, jeder aus 10 x 3 Punkten; gefuellte gluehen in der Hauptfarbe, in
// der Mitte groesser und heller. Leere Punkte nehmen die Textfarbe (CSS).
//
// Darunter klappt der Wochenplan auf („Wochenplan anzeigen“): je Tag ein Punkt pro Einheit, Krafttraining in
// der Hauptfarbe, der Hauptsport in Schwarz (dunkel: hell), ein Turnier als Pokal. Gefuellt = erledigt,
// Umriss = offen, freie Tage bleiben leer. Pausen
// (Urlaub, krank) setzt das Blatt aus components/pause-sheet.js.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { streak, weekGoal, pauseOn, pauses, PAUSE_WHY } from '../lib/streak.js';
import { weekPlan } from '../lib/plan.js';
import { realWeek, itemName } from '../lib/week.js';
import { systemOn } from '../lib/trial.js';
import { sports, sportOf, weekdayIdx, eventTitle, WEEKDAYS, WEEKDAYS_SHORT } from '../lib/sport.js';
import { isDark } from '../lib/theme.js';
import { accentRGB, mix, toHex } from '../lib/skin.js';
import { icon } from '../lib/icons.js';
import { esc } from '../lib/dom.js';
import { dateKey, fromKey, fmtDateShort, startOfWeek } from '../lib/format.js';

const N = 28;
const OPEN_KEY = 'training-streak-plan';
export const planOpen = () => { try { return sessionStorage.getItem(OPEN_KEY) === '1'; } catch (e) { return false; } };
export const setPlanOpen = (on) => { try { sessionStorage.setItem(OPEN_KEY, on ? '1' : '0'); } catch (e) { /* egal */ } };

/** Farbverlauf der Glut: g 0..0.72 vom Grund zur Hauptfarbe, darueber zum hellen Kern */
function col(g, dark, c) {
  const base = dark ? mix(c, [14, 12, 10], 0.55) : [30, 22, 18];
  if (g <= 0.72) return toHex(mix(base, c, g / 0.72));
  return toHex(mix(c, [255, 236, 214], ((g - 0.72) / 0.28) * 0.8));
}

// Jeder Strich ist eine eigene Gruppe (data-k), damit playStreak() frisch gefuellte nacheinander aufleuchten
// lassen kann. Die leeren Punkte liegen fuer alle Striche bereit; unter gefuellten sind sie ausgeblendet.
function gaugeSVG(frac) {
  const dark = isDark();
  const c = accentRGB(dark);
  const f = Math.max(0, Math.min(N, Math.round(N * frac)));
  const cx = 150, cy = 150, rad = (d) => (d * Math.PI) / 180;
  const ang = (k) => rad(190 - (200 * k) / (N - 1));
  let glow = '', on = '', off = '';
  if (f > 0) {
    const a0 = ang(0), a1 = ang(f - 1);
    const p = (a, r) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy - r * Math.sin(a)).toFixed(1)}`;
    const large = (200 * (f - 1)) / (N - 1) > 180 ? 1 : 0;
    // Schein hinter den gefuellten Strichen; im Dunkeln schwaecher, damit es ruhig bleibt
    glow += `<path d="M${p(a0, 112)} A112 112 0 ${large} 1 ${p(a1, 112)}" fill="none" stroke="${toHex(c)}" stroke-width="40" stroke-linecap="round" opacity="${dark ? 0.16 : 0.3}"/>`;
    glow += `<circle cx="${(cx + 112 * Math.cos(a1)).toFixed(1)}" cy="${(cy - 112 * Math.sin(a1)).toFixed(1)}" r="22" fill="${toHex(mix(c, [255, 255, 255], 0.4))}" opacity="${dark ? 0.25 : 0.5}"/>`;
  }
  for (let k = 0; k < N; k++) {
    const a = ang(k), s = Math.sin(a), co = Math.cos(a);
    let lit = '', dim = '';
    for (let j = 0; j < 10; j++) {
      const r = 91 + j * 4.7, gr = Math.exp(-((j / 9 - 0.45) ** 2) / 0.1);
      for (let q = -1; q <= 1; q++) {
        const x = (cx + r * co + q * 3.2 * s).toFixed(1), y = (cy - r * s + q * 3.2 * co).toFixed(1);
        dim += `<circle cx="${x}" cy="${y}" r=".85"/>`;
        if (k < f) {
          let g = gr * (0.45 + 0.55 * (f > 1 ? k / (f - 1) : 1)) * (q === 0 ? 1 : 0.78);
          if (k === f - 1) g = Math.min(1, g * 1.15);
          lit += `<circle cx="${x}" cy="${y}" r="${(0.6 + 1.25 * g).toFixed(2)}" fill="${col(g, dark, c)}"/>`;
        }
      }
    }
    off += `<g data-k="${k}"${k < f ? ' class="f"' : ''}>${dim}</g>`;
    if (lit) on += `<g class="dg-k" data-k="${k}">${lit}</g>`;
  }
  // Der Schein darf ueber den Rand des Bilds hinaus weich auslaufen (overflow: visible in skin.css)
  return `<svg class="dg-svg" viewBox="0 0 300 180" aria-hidden="true">
    <defs><filter id="dg-glow" filterUnits="userSpaceOnUse" x="-80" y="-80" width="460" height="360"><feGaussianBlur stdDeviation="13"/></filter></defs>
    <g class="dg-off">${off}</g><g class="dg-glow" filter="url(#dg-glow)">${glow}</g>${on}</svg>`;
}

const workouts = (n) => `${n} ${n === 1 ? $t('Workout##klein') : $t('Workouts##klein')}`;
const weeks = (n) => `${n} ${n === 1 ? $t('Woche##klein') : $t('Wochen##klein')}`;

/** Wochenplan als Punkte: je Tag ein Punkt pro Einheit. Ein Tipp auf den Tag (data-plan-day) zeigt, was dort steht:
 *  Die Ansicht oeffnet dafuer openDayPlan() aus plan-parts.js */
export function weekDotsHTML(now = new Date()) {
  if (systemOn()) return realDotsHTML(now);
  const all = sports();
  const wp = weekPlan(now, now);
  const today = weekdayIdx(now);
  const list = pauses();
  const free = weekGoal() ? db.doneSessions() : null;
  const cells = WEEKDAYS_SHORT.map((l, i) => {
    const d = wp.days[i];
    const paused = !!pauseOn(dateKey(d.date), list);
    // Ohne feste Tage zeigt die Woche einfach, wann man trainiert hat
    if (free) d.slots = free.filter((s) => dateKey(new Date(s.startedAt)) === dateKey(d.date)).map((t) => ({ t, done: true }));
    const dots = [
      ...d.slots.map((s) => `<i class="sd gym ${s.done ? 'done' : ''}"></i>`),
      ...d.units.map((u) => (u.s.event && u.s.event.kind !== 'spiel' ? `<i class="sd-cup ${u.done ? 'done' : ''}">${icon('trophy')}</i>` : `<i class="sd sport ${u.done ? 'done' : ''}"></i>`)),
    ].join('');
    const text = [...d.slots.map((s) => `${s.t.name}${s.done ? $t(', erledigt') : ''}`),
      ...d.units.map((u) => `${u.s.event ? eventTitle(u.s.event) : sportOf(u.s).name}${u.done ? $t(', erledigt') : ''}`)].join(', ') || $t('frei');
    return `<li><button class="sw-d ${i === today ? 'today' : ''} ${i < today ? 'past' : ''} ${paused ? 'paused' : ''}" type="button" data-plan-day="${i}">
        <span class="sw-l" aria-hidden="true">${l}</span>
        <span class="sw-dots" aria-hidden="true">${dots}</span>
        <span class="sr-only">${WEEKDAYS[i]}: ${esc(text)}${paused ? $t(', Pause##Streak') : ''}</span>
      </button></li>`;
  }).join('');
  return `<ul class="sw-week">${cells}</ul>
    <div class="sw-legend"><span><i class="sd gym done"></i>${$t('Krafttraining')}</span>${all.length ? `<span><i class="sd sport done"></i>${esc(all.map((x) => x.name).join(', '))}</span>` : ''}</div>
    <a class="sw-link" href="#/wochenplan" data-zoom="wochenplan">${$t('Wochenplan bearbeiten')}${icon('chevronRight')}</a>`;
}

/** Dasselbe mit „Plan, Sport und Balance“: Jede Einheit steht an dem Tag, an dem sie war (lib/week.js); was schon an einem anderen Tag war, nur als blasser Ring */
function realDotsHTML(now) {
  const list = pauses(), all = sports();
  const cells = realWeek(now, now).days.map((d) => {
    const paused = !!pauseOn(d.key, list), items = d.items.filter((x) => !['skipped'].includes(x.state));
    const dots = items.map((x) => {
      const cls = x.state === 'done' ? 'done' : ['elsewhere', 'missed'].includes(x.state) ? 'gone' : '';
      return x.kind === 'event' && x.unit && x.unit.event.kind !== 'spiel' ? `<i class="sd-cup ${cls}">${icon('trophy')}</i>` : `<i class="sd ${x.kind === 'gym' ? 'gym' : 'sport'} ${cls}"></i>`;
    }).join('');
    const text = items.map((x) => `${itemName(x)}${x.state === 'done' ? $t(', erledigt') : x.state === 'elsewhere' ? `, ${$t`schon am ${WEEKDAYS_SHORT[x.on]} gemacht`}` : ''}`).join(', ') || $t('frei');
    return `<li><button class="sw-d ${d.today ? 'today' : ''} ${d.past ? 'past' : ''} ${paused ? 'paused' : ''}" type="button" data-plan-day="${d.day}">
        <span class="sw-l" aria-hidden="true">${WEEKDAYS_SHORT[d.day]}</span>
        <span class="sw-dots" aria-hidden="true">${dots}</span>
        <span class="sr-only">${WEEKDAYS[d.day]}: ${esc(text)}${paused ? $t(', Pause##Streak') : ''}</span>
      </button></li>`;
  }).join('');
  return `<ul class="sw-week">${cells}</ul>
    <div class="sw-legend"><span><i class="sd gym done"></i>${$t('Krafttraining')}</span>${all.length ? `<span><i class="sd sport done"></i>${esc(all.map((x) => x.name).join(', '))}</span>` : ''}</div>
    <a class="sw-link" href="#/wochenplan" data-zoom="wochenplan">${$t('Wochenplan öffnen')}${icon('chevronRight')}</a>`;
}

/** Satz zum Stand der Woche (HTML), fuer Kachel und Seite „Streak“; st aus streak() */
export function streakHint(st) {
  const { week, count, pause } = st;
  if (!st.on) return $t('Gib deinen Workouts im Wochenplan feste Tage. Dann zählt hier, wie viele Wochen in Folge du ihn schaffst.');
  if (pause) return `<strong>${$t`Pausiert bis ${esc(fmtDateShort(fromKey(pause.to)))}`}</strong> (${esc(PAUSE_WHY[pause.why] || $t('Pause##Streak'))}). ${$t('Deine Streak wartet so lange.')}`;
  if (week.ok) return `<strong>${$t('Woche geschafft.')}</strong> ${$t`Deine Streak steht bei ${weeks(count)}.`}`;
  if (week.neutral) return $t('Diese Woche ist pausiert. Deine Streak bleibt stehen.');
  return `<strong>${$t`Noch ${workouts(week.target - week.done)}`}</strong>${$t` diese Woche, dann wächst deine Streak auf ${weeks(count + 1)}.`}`;
}

/** Kachel „Streak“ fuer Start */
export function streakCard(now = new Date()) {
  const st = streak(now);
  const { week, count, pause } = st;
  const open = planOpen();
  const frac = week.ok ? 1 : week.target ? week.done / week.target : 0;
  // Laeuft die Woche noch oder ist sie geschafft, genuegt in der Kachel „x von y Workouts“; den Satz dazu zeigt nur die Seite „Streak“
  const hint = st.on && !pause && !week.neutral ? '' : streakHint(st);
  const label = $t`Streak: ${weeks(count)} in Folge. Diese Woche ${week.done} von ${workouts(week.target)}.`;
  const f = Math.max(0, Math.min(N, Math.round(N * frac)));
  return `<section class="card dg-card ${open ? 'plan-open' : ''} ${pause ? 'is-paused' : ''}" data-week="${dateKey(startOfWeek(now))}" data-f="${f}" data-count="${count}">
    <a class="stretch-link" href="#/serie" data-zoom="serie" aria-label="${$t`${esc(label)} Streak öffnen`}"></a>
    <span class="dg-wrap">${gaugeSVG(frac)}
      <span class="dg-num">${flameHTML(count, { paused: !!pause })}<span class="dg-of">${$t`${count === 1 ? $t('Woche##klein') : $t('Wochen##klein')} in Folge`}</span>${st.on ? `<span class="dg-prog">${$t`${week.done} von ${workouts(week.target)}`}</span>` : ''}</span>
    </span>
    ${hint ? `<span class="dg-hint">${hint}</span>` : ''}
    ${st.on ? `<button class="dg-toggle" type="button" data-plan-toggle aria-expanded="${open}">${open ? $t('Wochenplan ausblenden') : $t('Wochenplan anzeigen')}${icon('chevronDown')}</button>
    <div class="dg-plan"><div class="dg-plan-in">${weekDotsHTML(now)}</div></div>`
    : `<a class="dg-toggle" href="#/wochenplan" data-zoom="wochenplan">${$t('Wochenplan öffnen')}${icon('chevronRight')}</a>`}
  </section>`;
}

/** Wochenplan auf- oder zuklappen, ohne die Kachel neu zu zeichnen (damit es gleitet) */
export function togglePlan(btn) {
  const card = btn.closest('.dg-card');
  const on = !card.classList.contains('plan-open');
  setPlanOpen(on);
  card.classList.toggle('plan-open', on);
  btn.setAttribute('aria-expanded', String(on));
  btn.firstChild.textContent = on ? $t('Wochenplan ausblenden') : $t('Wochenplan anzeigen');
}

// ---------- Flamme mit der Zahl der Streak ----------
// Sie ist orange, auch bei einer anderen Hauptfarbe: Eine Flamme ist nun mal orange, nur die Punkte ringsum folgen
// der Wahl. Mit dem Ton der Tageszeit oder in Erprobung mit settings.flame (html[data-flame]) nimmt sie die Hauptfarbe an. Ab einer
// Woche (lit) bleibt sie dann auch abends hell (--flame, js/sky.js). Alle Farben leiten sich in app.css aus --fire ab, so wandern sie mit der Tageszeit mit.
// Aussen der Verlauf (oben heller), innen ein heller Kern wie bei einer Kerze, der
// nach oben ausblendet. Die Zahl steht im Bauch des Kerns, in einem tiefen Ton der Flamme. Je mehr Stellen,
// desto breiter der Kern und desto kleiner die Schrift, damit auch 10, 52 oder 104 Wochen gut sitzen. Pausiert: grau.
const FLAME = 'M55 2C58 19 71 28 81 41C92 56 96 72 93 88C89 108 72 122 50 122C28 122 11 108 7 88C4 72 10 57 19 47C20 57 24 63 31 66C27 45 38 24 55 2Z';
const CORE = 'M50 48C55 63 72 72 72 92C72 107 62 116 50 116C38 116 28 107 28 92C28 72 45 63 50 48Z';
// Breite der Flamme in px und Schriftgroesse fuer 1, 2 und 3+ Stellen
const FLAME_SIZE = { md: [66, [27, 22, 18]], lg: [124, [50, 42, 34]] };
const CORE_X = [1, 1.2, 1.38];

/** Flamme mit Zahl; size 'md' (Kachel) oder 'lg' (Seite „Streak“) */
export function flameHTML(count, { paused = false, size = 'md' } = {}) {
  const [w, fonts] = FLAME_SIZE[size];
  const n = Math.min(String(count).length, 3) - 1;
  const id = `fl-${size}`;
  return `<span class="flame flame-${size} ${paused ? 'paused' : count > 0 ? 'lit' : ''}" style="width:${w}px" aria-hidden="true">
    <svg viewBox="0 0 100 124"><defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop class="fl-hi" offset="0"/><stop class="fl-mid" offset=".55"/><stop class="fl-lo" offset="1"/></linearGradient>
      <linearGradient id="${id}-c" x1="0" y1="0" x2="0" y2="1"><stop class="fl-core" offset="0" stop-opacity="0"/><stop class="fl-core" offset=".42" stop-opacity=".96"/><stop class="fl-core" offset="1"/></linearGradient>
    </defs>
      <path d="${FLAME}" fill="url(#${id})"/>
      <path d="${CORE}" fill="url(#${id}-c)" transform="translate(50 0) scale(${CORE_X[n]} 1) translate(-50 0)"/></svg>
    <span class="flame-num num" style="font-size:${fonts[n]}px">${count}</span>
  </span>`;
}

// ---------- Bewegung, wenn sich etwas getan hat ----------
// Gemerkt wird, was die Kachel zuletzt gezeigt hat (Woche, gefuellte Striche, Streak). Ist seitdem ein Workout
// dazugekommen, leuchten die neuen Striche nacheinander auf; ist die Streak gewachsen, lodert danach die Flamme
// auf (litFlame). Beim allerersten Mal und bei weniger Bewegung: nur merken.
const SEEN_KEY = 'training-streak-seen';
const STROKE_MS = 55, FILL_MS = 520;

export function playStreak(root) {
  const card = root && root.querySelector('.dg-card[data-f]');
  if (!card) return;
  const now = { w: card.dataset.week, f: Number(card.dataset.f), c: Number(card.dataset.count) };
  let seen = null;
  try { seen = JSON.parse(localStorage.getItem(SEEN_KEY) || 'null'); } catch (e) { /* neu anfangen */ }
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(now)); } catch (e) { /* egal */ }
  if (!seen || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;

  const from = seen.w === now.w ? seen.f : 0;
  let wait = 0;
  if (now.f > from) {
    // neue Striche: zuerst leer, dann einer nach dem anderen gluehend
    const svg = card.querySelector('.dg-svg');
    for (let k = from; k < now.f; k++) {
      const i = k - from;
      const g = svg.querySelector(`.dg-k[data-k="${k}"]`);
      const o = svg.querySelector(`.dg-off [data-k="${k}"]`);
      if (g) { g.classList.add('dg-new'); g.style.setProperty('--i', i); }
      if (o) { o.classList.add('dg-was'); o.style.setProperty('--i', i); }
    }
    svg.classList.add('dg-anim');
    wait = (now.f - from) * STROKE_MS + FILL_MS;
    setTimeout(() => {
      svg.classList.remove('dg-anim');
      svg.querySelectorAll('.dg-new, .dg-was').forEach((n) => n.classList.remove('dg-new', 'dg-was'));
    }, wait + 400);
  }
  if (now.c > seen.c) {
    const flame = card.querySelector('.dg-num .flame');
    const num = flame && flame.querySelector('.flame-num');
    if (!num) return;
    const end = num.textContent;
    num.textContent = String(seen.c);
    setTimeout(() => {
      if (!num.isConnected) return;
      litFlame(flame, num, end);
    }, wait + 120);
  }
}

// Streak gewachsen: Die Flamme duckt sich kurz, schiesst dann hell auf und setzt sich federnd; dahinter weitet
// sich ein weicher Schein, ein paar Funken steigen auf. Auf dem Hoehepunkt rollt die neue Zahl von unten herein.
const EMBERS = [[-26, -46, 0], [18, -58, 60], [-8, -70, 120], [30, -38, 40], [-34, -30, 170], [6, -52, 220], [24, -66, 260]];
function litFlame(flame, num, end) {
  flame.querySelectorAll('.ember').forEach((n) => n.remove());
  flame.insertAdjacentHTML('beforeend', EMBERS.map(([dx, dy, d]) =>
    `<i class="ember" style="--dx:${dx}px;--dy:${dy}px;--d:${380 + d}ms"></i>`).join(''));
  flame.classList.add('flame-lit');
  num.classList.add('num-out');
  setTimeout(() => { num.textContent = end; num.classList.remove('num-out'); num.classList.add('num-in'); }, 400);
  setTimeout(() => {
    flame.classList.remove('flame-lit');
    num.classList.remove('num-in');
    flame.querySelectorAll('.ember').forEach((n) => n.remove());
  }, 1700);
}
