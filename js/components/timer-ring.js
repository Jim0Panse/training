// Ring aus Punkten um die grosse Zeit des Timers (views/timer-run.js, components/hold-timer.js), im selben Bild wie der
// Bogen der Streak-Kachel (dot-gauge.js): 60 Striche aus 5 x 3 Punkten. Die leuchtenden zeigen, wie viel von der Phase noch
// uebrig ist, und erloeschen einer nach dem anderen zurueck bis oben. Farbe und Staerke kommen aus dem CSS (--tm).

const N = 60, DEEP = 5, C = 150;

export function ringHTML() {
  let ticks = '';
  for (let k = 0; k < N; k++) {
    let dots = '';
    for (let j = 0; j < DEEP; j++) {
      const core = 1 - Math.abs(j - (DEEP - 1) / 2) / DEEP; // in der Mitte des Bands am kraeftigsten
      for (let q = -1; q <= 1; q++) dots += `<circle cx="${(C + q * 3.3).toFixed(1)}" cy="${(5 + j * 4.7).toFixed(1)}" r="${(0.75 + 1.25 * core * (q ? 0.8 : 1)).toFixed(2)}"/>`;
    }
    ticks += `<g transform="rotate(${(k + 0.5) * 6} ${C} ${C})">${dots}</g>`;
  }
  return `<span class="tm-ring" aria-hidden="true">
    <svg class="tm-ring-glow" viewBox="0 0 300 300"><circle cx="${C}" cy="${C}" r="135.6" pathLength="${N}" transform="rotate(-90 ${C} ${C})"/></svg>
    <svg viewBox="0 0 300 300">${ticks}</svg></span>`;
}

/** p: Anteil, der leuchtet (0 bis 1). Fasst nur an, was sich geaendert hat */
export function setRing(box, p) {
  const ring = box.querySelector('.tm-ring');
  const f = Math.max(0, Math.min(N, Math.ceil(p * N - 0.001)));
  if (ring._f === f) return;
  ring._f = f;
  ring.lastElementChild.querySelectorAll('g').forEach((g, k) => { g.classList.toggle('on', k < f); g.classList.toggle('head', k === f - 1); });
  ring.querySelector('.tm-ring-glow circle').style.strokeDasharray = `${f} ${N}`;
}
