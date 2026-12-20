// Test-Design „Glut“ (lib/skin.js): Wochenziel auf Start als Bogen aus Punkten, nach Bild 1 und 5 der
// Designvorlagen. 28 Striche ueber 200 Grad, jeder aus 10 x 3 Punkten. Gefuellte Striche gluehen orange,
// in der Mitte groesser und heller, zur Spitze hin fast weiss. Leere Punkte nehmen die Textfarbe (CSS).
//
// Gezaehlt wird, was auf die Wochen-Richtwerte einzahlt: je Muskel die effektiven Saetze dieser Woche, aber
// hoechstens bis zu seinem Richtwert (TARGETS[tier].from). Das Ziel ist die Summe der Richtwerte, 100 %
// heisst also: jeder Muskel hat sein Wochenziel erreicht.

import { MUSCLES, TARGETS } from '../data/muscles.js';
import { weekSets } from '../lib/muscle-load.js';
import { isDark } from '../lib/theme.js';
import { fmtNum } from '../lib/format.js';

const N = 28;

/** { done, target } fuer die Woche von date */
export function weekGoal(date = new Date()) {
  const ws = weekSets(date);
  let done = 0, target = 0;
  for (const m of MUSCLES) {
    const t = (TARGETS[m.tier] || TARGETS.std).from;
    target += t;
    done += Math.min(ws[m.id] || 0, t);
  }
  return { done, target };
}

const hx = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
/** Farbverlauf der Glut: g 0..0.72 vom Grund zum Orange, darueber zum hellen Kern */
function col(g, dark) {
  const [r0, g0, b0] = dark ? [120, 52, 22] : [30, 22, 18];
  if (g <= 0.72) { const t = g / 0.72; return `#${hx(r0 + (255 - r0) * t)}${hx(g0 + (118 - g0) * t)}${hx(b0 + (40 - b0) * t)}`; }
  const t = (g - 0.72) / 0.28;
  return `#ff${hx(118 + 104 * t)}${hx(40 + 150 * t)}`;
}

function gaugeSVG(frac) {
  const dark = isDark();
  const f = Math.max(0, Math.min(N, Math.round(N * frac)));
  const cx = 150, cy = 150, rad = (d) => (d * Math.PI) / 180;
  const ang = (k) => rad(190 - (200 * k) / (N - 1));
  let out = '';
  if (f > 0) {
    const a0 = ang(0), a1 = ang(f - 1);
    const p = (a, r) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy - r * Math.sin(a)).toFixed(1)}`;
    const large = (200 * (f - 1)) / (N - 1) > 180 ? 1 : 0;
    // Schein hinter den gefuellten Strichen; im Dunkeln schwaecher, damit es ruhig bleibt
    out += `<path d="M${p(a0, 112)} A112 112 0 ${large} 1 ${p(a1, 112)}" fill="none" stroke="#FF7A2E" stroke-width="40" stroke-linecap="round" opacity="${dark ? 0.16 : 0.3}" filter="url(#dg-glow)"/>`;
    out += `<circle cx="${(cx + 112 * Math.cos(a1)).toFixed(1)}" cy="${(cy - 112 * Math.sin(a1)).toFixed(1)}" r="22" fill="#FFB27A" opacity="${dark ? 0.25 : 0.5}" filter="url(#dg-glow)"/>`;
  }
  let off = '';
  for (let k = 0; k < N; k++) {
    const a = ang(k), s = Math.sin(a), c = Math.cos(a);
    for (let j = 0; j < 10; j++) {
      const r = 91 + j * 4.7, gr = Math.exp(-((j / 9 - 0.45) ** 2) / 0.1);
      for (let q = -1; q <= 1; q++) {
        const x = (cx + r * c + q * 3.2 * s).toFixed(1), y = (cy - r * s + q * 3.2 * c).toFixed(1);
        if (k < f) {
          let g = gr * (0.45 + 0.55 * (f > 1 ? k / (f - 1) : 1)) * (q === 0 ? 1 : 0.78);
          if (k === f - 1) g = Math.min(1, g * 1.15);
          out += `<circle cx="${x}" cy="${y}" r="${(0.6 + 1.25 * g).toFixed(2)}" fill="${col(g, dark)}"/>`;
        } else off += `<circle cx="${x}" cy="${y}" r=".85"/>`;
      }
    }
  }
  return `<svg class="dg-svg" viewBox="0 0 300 180" aria-hidden="true">
    <defs><filter id="dg-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12"/></filter></defs>
    <g class="dg-off">${off}</g>${out}</svg>`;
}

/** Karte „Wochenziel“ fuer Start */
export function goalCard(date = new Date()) {
  const { done, target } = weekGoal(date);
  const d = Math.round(done), rest = Math.max(0, target - d);
  const hint = rest ? `<strong>Noch ${fmtNum(rest)} Sätze</strong>, bis jeder Muskel sein Wochenziel hat.` : '<strong>Alle Muskeln im Ziel.</strong> Mehr braucht es diese Woche nicht.';
  return `<a class="card card-tap dg-card" href="#/muskeln" aria-label="Wochenziel: ${d} von ${target} Sätzen. Muskeln öffnen">
    <span class="dg-head"><span class="card-title">Wochenziel</span><span class="dg-sub">Sätze bis zum Richtwert je Muskel</span></span>
    <span class="dg-wrap">${gaugeSVG(target ? done / target : 0)}
      <span class="dg-num"><span class="dg-big num">${d}</span><span class="dg-of">von ${target} Sätzen</span></span>
    </span>
    <span class="dg-scale"><span>0</span><span>${target}</span></span>
    <span class="dg-hint">${hint}</span>
  </a>`;
}
