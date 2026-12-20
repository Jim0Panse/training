// Test-Design „Glut“ (lib/skin.js): Kachel „Serie“ oben auf Start, nach Bild 1 und 5 der Designvorlagen.
// In der Mitte die Serie (lib/streak.js): wie viele Wochen in Folge der Wochenplan geschafft wurde. Der Bogen
// aus Punkten zeigt, wie weit diese Woche ist: Jedes Workout aus dem Plan fuellt ihn weiter, voll heisst die
// Serie waechst. 28 Striche ueber 200 Grad, jeder aus 10 x 3 Punkten; gefuellte gluehen in der Hauptfarbe, in
// der Mitte groesser und heller. Leere Punkte nehmen die Textfarbe (CSS).
//
// Darunter klappt der Wochenplan auf („Wochenplan anzeigen“): je Tag ein Punkt pro Einheit, Krafttraining in
// der Hauptfarbe, der Hauptsport in Schwarz (dunkel: hell). Gefuellt = erledigt, Ring = offen. Pausen
// (Urlaub, krank) setzt das Blatt aus components/pause-sheet.js.

import { streak, pauseOn, pauses, PAUSE_WHY } from '../lib/streak.js';
import { weekPlan } from '../lib/plan.js';
import { sport, weekdayIdx, eventTitle, WEEKDAYS, WEEKDAYS_SHORT } from '../lib/sport.js';
import { isDark } from '../lib/theme.js';
import { accentRGB, mix, toHex, onColor } from '../lib/skin.js';
import { icon } from '../lib/icons.js';
import { esc } from '../lib/dom.js';
import { dateKey, fromKey, fmtDateShort } from '../lib/format.js';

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

function gaugeSVG(frac) {
  const dark = isDark();
  const c = accentRGB(dark);
  const f = Math.max(0, Math.min(N, Math.round(N * frac)));
  const cx = 150, cy = 150, rad = (d) => (d * Math.PI) / 180;
  const ang = (k) => rad(190 - (200 * k) / (N - 1));
  let out = '';
  if (f > 0) {
    const a0 = ang(0), a1 = ang(f - 1);
    const p = (a, r) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy - r * Math.sin(a)).toFixed(1)}`;
    const large = (200 * (f - 1)) / (N - 1) > 180 ? 1 : 0;
    // Schein hinter den gefuellten Strichen; im Dunkeln schwaecher, damit es ruhig bleibt
    out += `<path d="M${p(a0, 112)} A112 112 0 ${large} 1 ${p(a1, 112)}" fill="none" stroke="${toHex(c)}" stroke-width="40" stroke-linecap="round" opacity="${dark ? 0.16 : 0.3}" filter="url(#dg-glow)"/>`;
    out += `<circle cx="${(cx + 112 * Math.cos(a1)).toFixed(1)}" cy="${(cy - 112 * Math.sin(a1)).toFixed(1)}" r="22" fill="${toHex(mix(c, [255, 255, 255], 0.4))}" opacity="${dark ? 0.25 : 0.5}" filter="url(#dg-glow)"/>`;
  }
  let off = '';
  for (let k = 0; k < N; k++) {
    const a = ang(k), s = Math.sin(a), co = Math.cos(a);
    for (let j = 0; j < 10; j++) {
      const r = 91 + j * 4.7, gr = Math.exp(-((j / 9 - 0.45) ** 2) / 0.1);
      for (let q = -1; q <= 1; q++) {
        const x = (cx + r * co + q * 3.2 * s).toFixed(1), y = (cy - r * s + q * 3.2 * co).toFixed(1);
        if (k < f) {
          let g = gr * (0.45 + 0.55 * (f > 1 ? k / (f - 1) : 1)) * (q === 0 ? 1 : 0.78);
          if (k === f - 1) g = Math.min(1, g * 1.15);
          out += `<circle cx="${x}" cy="${y}" r="${(0.6 + 1.25 * g).toFixed(2)}" fill="${col(g, dark, c)}"/>`;
        } else off += `<circle cx="${x}" cy="${y}" r=".85"/>`;
      }
    }
  }
  return `<svg class="dg-svg" viewBox="0 0 300 180" aria-hidden="true">
    <defs><filter id="dg-glow" filterUnits="userSpaceOnUse" x="-60" y="-60" width="420" height="300"><feGaussianBlur stdDeviation="12"/></filter></defs>
    <g class="dg-off">${off}</g>${out}</svg>`;
}

const workouts = (n) => `${n} ${n === 1 ? 'Workout' : 'Workouts'}`;
const weeks = (n) => `${n} ${n === 1 ? 'Woche' : 'Wochen'}`;

/** Wochenplan als Punkte: je Tag ein Punkt pro Einheit */
export function weekDotsHTML(now = new Date()) {
  const sp = sport();
  const wp = weekPlan(now, now);
  const today = weekdayIdx(now);
  const list = pauses();
  const cells = WEEKDAYS_SHORT.map((l, i) => {
    const d = wp.days[i];
    const paused = !!pauseOn(dateKey(d.date), list);
    const dots = [
      ...d.slots.map((s) => `<i class="sd gym ${s.done ? 'done' : ''}"></i>`),
      ...d.units.map((u) => `<i class="sd sport ${u.done ? 'done' : ''}"></i>`),
    ].join('');
    const text = [...d.slots.map((s) => `${s.t.name}${s.done ? ', erledigt' : ''}`),
      ...d.units.map((u) => `${u.s.event ? eventTitle(u.s.event) : (sp ? sp.name : 'Sport')}${u.done ? ', erledigt' : ''}`)].join(', ') || 'frei';
    return `<li class="sw-d ${i === today ? 'today' : ''} ${i < today ? 'past' : ''} ${paused ? 'paused' : ''}">
        <span class="sw-l" aria-hidden="true">${l}</span>
        <span class="sw-dots" aria-hidden="true">${dots || '<i class="sd free"></i>'}</span>
        <span class="sr-only">${WEEKDAYS[i]}: ${esc(text)}${paused ? ', Pause' : ''}</span>
      </li>`;
  }).join('');
  return `<ul class="sw-week">${cells}</ul>
    <div class="sw-legend"><span><i class="sd gym done"></i>Krafttraining</span>${sp ? `<span><i class="sd sport done"></i>${esc(sp.name)}</span>` : ''}<span><i class="sd gym"></i>offen</span></div>
    <a class="sw-link" href="#/wochenplan" data-zoom="wochenplan">Wochenplan bearbeiten${icon('chevronRight')}</a>`;
}

/** Satz zum Stand der Woche (HTML), fuer Kachel und Seite „Serie“; st aus streak() */
export function streakHint(st) {
  const { week, count, pause } = st;
  if (!st.on) return 'Gib deinen Workouts im Wochenplan feste Tage. Dann zählt hier, wie viele Wochen in Folge du ihn schaffst.';
  if (pause) return `<strong>Pausiert bis ${esc(fmtDateShort(fromKey(pause.to)))}</strong> (${esc(PAUSE_WHY[pause.why] || 'Pause')}). Deine Serie wartet so lange.`;
  if (week.ok) return `<strong>Woche geschafft.</strong> Deine Serie steht bei ${weeks(count)}.`;
  if (week.neutral) return 'Diese Woche ist pausiert. Deine Serie bleibt stehen.';
  return `<strong>Noch ${workouts(week.target - week.done)}</strong> diese Woche, dann wächst deine Serie auf ${weeks(count + 1)}.`;
}

/** Kachel „Serie“ fuer Start */
export function streakCard(now = new Date()) {
  const st = streak(now);
  const { week, count, pause } = st;
  const open = planOpen();
  const frac = week.ok ? 1 : week.target ? week.done / week.target : 0;
  const hint = streakHint(st);
  const label = `Serie: ${weeks(count)} in Folge. Diese Woche ${week.done} von ${workouts(week.target)}.`;
  return `<section class="card dg-card ${open ? 'plan-open' : ''} ${pause ? 'is-paused' : ''}">
    <a class="stretch-link" href="#/serie" data-zoom="serie" aria-label="${esc(label)} Serie öffnen"></a>
    <span class="dg-wrap">${gaugeSVG(frac)}
      <span class="dg-num">${flameHTML(count, { paused: !!pause })}<span class="dg-of">${count === 1 ? 'Woche' : 'Wochen'} in Folge</span></span>
    </span>
    ${st.on ? `<span class="dg-scale"><span>0</span><span>${week.done} von ${workouts(week.target)}</span></span>` : ''}
    <span class="dg-hint">${hint}</span>
    ${st.on ? `<button class="dg-toggle" type="button" data-plan-toggle aria-expanded="${open}">${open ? 'Wochenplan ausblenden' : 'Wochenplan anzeigen'}${icon('chevronDown')}</button>
    <div class="dg-plan"><div class="dg-plan-in">${weekDotsHTML(now)}</div></div>`
    : `<a class="dg-toggle" href="#/wochenplan" data-zoom="wochenplan">Wochenplan öffnen${icon('chevronRight')}</a>`}
  </section>`;
}

/** Wochenplan auf- oder zuklappen, ohne die Kachel neu zu zeichnen (damit es gleitet) */
export function togglePlan(btn) {
  const card = btn.closest('.dg-card');
  const on = !card.classList.contains('plan-open');
  setPlanOpen(on);
  card.classList.toggle('plan-open', on);
  btn.setAttribute('aria-expanded', String(on));
  btn.firstChild.textContent = on ? 'Wochenplan ausblenden' : 'Wochenplan anzeigen';
}

// ---------- Flamme mit der Zahl der Serie ----------
// Gefuellt mit einem Verlauf der Hauptfarbe (oben heller), die Zahl steht im bauchigen unteren Teil. Je mehr
// Stellen, desto kleiner die Schrift, damit auch 10, 52 oder 104 Wochen in die Flamme passen. Pausiert: grau.
const FLAME = 'M50 3C54 22 66 32 76 44C88 58 93 72 91 87C88 108 71 121 50 121C29 121 12 108 9 87C7 71 13 58 22 49C23 59 27 66 34 70C30 52 36 34 50 3Z';
const FLAME_SIZE = { md: [70, [40, 33, 26]], lg: [120, [66, 56, 44]] };

/** Flamme mit Zahl; size 'md' (Kachel) oder 'lg' (Seite „Serie“) */
export function flameHTML(count, { paused = false, size = 'md' } = {}) {
  const dark = isDark();
  const [w, fonts] = FLAME_SIZE[size];
  const c = accentRGB(dark);
  const grey = dark ? [92, 85, 79] : [176, 166, 157];
  const base = paused ? grey : c;
  const top = toHex(mix(base, [255, 255, 255], 0.3)), bottom = toHex(mix(base, [0, 0, 0], 0.12));
  const ink = onColor(bottom);
  const digits = String(count).length;
  const id = `fl-${size}`;
  return `<span class="flame flame-${size}" style="width:${w}px" aria-hidden="true">
    <svg viewBox="0 0 100 124"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>
      <path d="${FLAME}" fill="url(#${id})"/></svg>
    <span class="flame-num num" style="color:${ink};font-size:${fonts[Math.min(digits, 3) - 1]}px">${count}</span>
  </span>`;
}
