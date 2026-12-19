// Zahlen rollen wie ein Zaehlwerk: Aendert sich ein Wert, laeuft jede geaenderte Ziffer weich ueber die
// Zwischenziffern auf die neue (steigt der Wert, von unten nach oben, sonst umgekehrt). Die Einer
// beginnen, die Stellen links davon folgen kurz danach.
// - rollTo(el, text): Text eines Elements setzen, geaenderte Ziffern rollen.
// - rollSwap(box, draw): Inhalt neu zeichnen; danach rollen alle [data-roll="…"] darin, deren Text sich
//   gegenueber vorher geaendert hat (gleicher Schluessel), vom alten Wert aus.
// Nach dem Rollen steht wieder schlichter Text im Element. Vorleser lesen nur den neuen Wert.
// Bei „Bewegung reduzieren“ springt der Wert einfach.

import { esc } from './dom.js';

const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const isDigit = (c) => c >= '0' && c <= '9';

/** Zahlenwert eines Textes („−1,5“, „noch 42 min“, „noch 1:05 h“, „1.250 kg“) fuer die Richtung; null ohne Zahl.
 *  Uhrzeiten zaehlen als eine Zahl (1:05 -> 105), damit sie richtig herum rollen. */
function numOf(t) {
  const m = String(t).replace(/\u2212/g, '-').replace(/(\d):(\d)/g, '$1$2').replace(/(\d)\.(\d{3})/g, '$1$2').replace(',', '.').match(/[-+]?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}

/** Ziffernfolge von a nach b in Laufrichtung (a null: aus dem Leeren) */
function column(a, b, up) {
  if (a == null) return up ? ['\u2007', b] : [b, '\u2007'];
  const seq = [];
  let d = Number(a);
  const to = Number(b);
  seq.push(String(d));
  while (d !== to) { d = (d + (up ? 1 : 9)) % 10; seq.push(String(d)); }
  return up ? seq : seq.reverse();
}

export function rollTo(el, next, prev = el.textContent) {
  next = String(next);
  prev = String(prev ?? '');
  if (el._roll) { el._roll.forEach((a) => a.cancel()); clearTimeout(el._rollT); el._roll = null; }
  if (prev === next || !prev || reduced() || !el.isConnected || !Element.prototype.animate) { el.textContent = next; return; }
  const a = numOf(prev), b = numOf(next);
  const up = a == null || b == null ? true : b >= a;
  // Rechtsbuendig vergleichen: Einer unter Einern
  const n = next.length, o = prev.length;
  const parts = [];
  let html = '';
  for (let i = 0; i < n; i++) {
    const c = next[i];
    const j = o - (n - i);
    const oc = j >= 0 ? prev[j] : null;
    if (isDigit(c) && c !== oc && (oc == null || isDigit(oc))) {
      const col = column(oc, c, up);
      parts.push({ i, col });
      html += `<span class="roll-d"><span class="roll-sz">${c}</span><span class="roll-col">${col.map((x) => `<span>${x}</span>`).join('')}</span></span>`;
    } else html += esc(c);
  }
  if (!parts.length) { el.textContent = next; return; }
  el.innerHTML = `<span class="sr-only">${esc(next)}</span><span aria-hidden="true">${html}</span>`;
  const cols = [...el.querySelectorAll('.roll-col')];
  let longest = 0;
  el._roll = cols.map((c, k) => {
    const steps = parts[k].col.length - 1;
    const last = -(steps / (steps + 1)) * 100;
    const delay = (n - 1 - parts[k].i) * 45; // Einer zuerst
    const duration = Math.min(760, 300 + steps * 55);
    longest = Math.max(longest, delay + duration);
    const from = up ? 0 : last, to = up ? last : 0;
    return c.animate([{ transform: `translateY(${from}%)` }, { transform: `translateY(${to}%)` }],
      { duration, delay, easing: 'cubic-bezier(.2, .75, .25, 1)', fill: 'both' });
  });
  el._rollT = setTimeout(() => { el._roll = null; el.textContent = next; }, longest + 40);
}

export function rollSwap(box, draw) {
  if (!box) { draw(box); return; }
  const before = new Map([...box.querySelectorAll('[data-roll]')].map((e) => [e.dataset.roll, e.querySelector('.sr-only')?.textContent ?? e.textContent]));
  draw(box);
  box.querySelectorAll('[data-roll]').forEach((e) => {
    const old = before.get(e.dataset.roll);
    if (old != null && old !== e.textContent) rollTo(e, e.textContent, old);
  });
}

/**
 * Kennzahl zaehlt beim Erscheinen von 0 auf ihren Wert hoch (schnell, dann langsamer). fmt formatiert
 * jeden Zwischenwert wie den Endwert. Vorleser bekommen gleich den Endwert.
 */
export function countUp(el, to, fmt, { duration = 900, delay = 0 } = {}) {
  const end = fmt(to);
  if (!el || reduced() || !(to > 0)) { if (el) el.textContent = end; return; }
  el.setAttribute('aria-label', end);
  el.textContent = fmt(0);
  const t0 = performance.now() + delay;
  const step = (now) => {
    if (!el.isConnected) return;
    const p = Math.min(1, Math.max(0, (now - t0) / duration));
    const k = 1 - Math.pow(1 - p, 3);
    el.textContent = p >= 1 ? end : fmt(to * k);
    if (p < 1) requestAnimationFrame(step);
    else el.removeAttribute('aria-label');
  };
  requestAnimationFrame(step);
}
