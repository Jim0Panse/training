// Ring des Zyklus: ein Strich aus Punkten je Tag, im selben Bild wie Streak (dot-gauge.js) und Timer (timer-ring.js).
// Oben beginnt Tag 1. Vergangene Tage leuchten in der Hauptfarbe, die Periode in Beere (--cyc), heute ist der helle Kopf.
// Blass in Beere am Ende: die Spanne, in der die naechste Periode beginnen kann. Fruchtbare Tage zeigt der Ring nicht.
//
// cycleRing(state) fuer die Seite, cycleRing(state, { mini: true }) fuer die Kachel auf Start.
// ringState() sammelt, was beide brauchen; ohne Vorhersage gibt es keinen Ring (null), nur die Zahl.

import { $t } from '../lib/i18n.js';
import { cfg, forecast, periods, periodOn, cycleDay, usualBleed, openPeriod, plus, gap, phaseOn } from '../lib/cycle.js';
import { dateKey, fromKey, fmtRange } from '../lib/format.js';

/** -> { day, f, n: Striche, kinds: ['p'|'d'|'x'|'e'|''], phase } ; day null = noch keine Periode, f null = keine Vorhersage */
export function ringState(now = new Date()) {
  const t = dateKey(now), day = cycleDay(t), f = forecast(t);
  if (!day) return { day: null, f: null, n: 0, kinds: [], phase: null };
  const start = periods().filter((p) => p.start <= t).pop().start;
  const n = f ? Math.max(f.len, day) : 0;
  const open = openPeriod(), bleed = usualBleed();
  const kinds = Array.from({ length: n }, (_, k) => {
    const key = plus(start, k);
    if (k + 1 <= day) return periodOn(key, t) ? 'p' : 'd';
    if (open && k < bleed) return 'x'; // laeuft noch, bis zur ueblichen Dauer
    return key >= f.from ? 'e' : '';
  });
  return { day, f, n, kinds, phase: phaseOn(t, f) };
}

const C = 150, DEEP = 5;

export function cycleRing(st, { mini = false } = {}) {
  const { n, kinds, day } = st;
  if (!n) return '';
  const now = day - 1;
  if (mini) {
    const dots = kinds.map((k, i) => {
      const a = (i / n) * 2 * Math.PI - Math.PI / 2;
      return `<circle class="${k}${i === now ? ' now' : ''}" cx="${(36 + 31.5 * Math.cos(a)).toFixed(1)}" cy="${(36 + 31.5 * Math.sin(a)).toFixed(1)}" r="${i === now ? 3.6 : k ? 2.5 : 1.7}"/>`;
    }).join('');
    return `<svg class="cy-ring cy-mini" viewBox="0 0 72 72" aria-hidden="true">${dots}</svg>`;
  }
  const step = 360 / n;
  const ticks = kinds.map((k, i) => {
    let dots = '';
    for (let j = 0; j < DEEP; j++) {
      const core = 1 - Math.abs(j - (DEEP - 1) / 2) / DEEP;
      for (let q = -1; q <= 1; q++) dots += `<circle cx="${(C + q * 5.4).toFixed(1)}" cy="${(6 + j * 5.6).toFixed(1)}" r="${(0.9 + 1.5 * core * (q ? 0.8 : 1) + (i === now ? 0.55 : 0)).toFixed(2)}"/>`;
    }
    return `<g class="${k}${i === now ? ' now' : ''}" transform="rotate(${((i + 0.5) * step).toFixed(2)} ${C} ${C})">${dots}</g>`;
  }).join('');
  // Schein hinter den vergangenen Tagen: ein Bogen fuer die Periode, einer fuer den Rest
  const bleeding = kinds.filter((k) => k === 'p').length, passed = now + 1 - bleeding;
  const arc = (cls, from, len) => (len > 0 ? `<circle class="${cls}" cx="${C}" cy="${C}" r="132.8" pathLength="${n}" stroke-dasharray="0 ${from} ${len} ${n}" transform="rotate(-90 ${C} ${C})"/>` : '');
  return `<span class="cy-ring" aria-hidden="true">
    <svg class="cy-glow" viewBox="0 0 300 300">${arc('p', 0, bleeding)}${arc('d', bleeding, passed)}</svg>
    <svg viewBox="0 0 300 300">${ticks}</svg></span>`;
}

/** Zwei Zeilen zum Stand -> { head, sub }; short: die Zeile fuer die Kachel */
export function cycleLines(st, now = new Date()) {
  const t = dateKey(now), { f, day, phase } = st;
  const span = f ? fmtRange(fromKey(f.from), fromKey(f.to)) : '';
  if (phase === 'periode') return { head: f ? $t`Danach wieder etwa ${span}` : '', sub: '', short: $t('Periode läuft') };
  if (!f) return { head: '', sub: '', short: day ? $t('seit der letzten Periode') : '' };
  if (f.late) {
    const n = f.late === 1 ? $t('1 Tag später als geschätzt') : $t`${f.late} Tage später als geschätzt`;
    return { head: n, sub: $t`Die Schätzung war ${span}, aber ein paar Tage Unterschied sind normal.${f.late > 6 && cfg().mode === 'natur' ? ` ${$t('Könntest du schwanger sein, gibt ein Test Klarheit.')}` : ''}`, short: n };
  }
  const a = gap(t, f.from), b = gap(t, f.to);
  const few = f.n < 3 ? ` ${$t('Mit jedem Zyklus wird die Schätzung genauer.')}` : '';
  if (a <= 0) return { head: $t('Periode kann jeden Tag beginnen'), sub: $t`Geschätzt ${span}`, short: $t('Periode jeden Tag möglich') };
  return { head: $t`Nächste Periode etwa ${span}`, sub: `${$t`In ${a} bis ${b} Tagen.`}${few}`, short: $t`Periode etwa ${span}` };
}
