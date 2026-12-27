// Zahlen rollen wie ein Zaehlwerk: Aendert sich ein Wert, laeuft jede geaenderte Ziffer weich ueber die
// Zwischenziffern auf die neue (steigt der Wert, von unten nach oben, sonst umgekehrt). Die Einer
// beginnen, die Stellen links davon folgen kurz danach. Zeiten (0:55 -> 1:00) rollen in einem Schritt: Bei den
// Sekunden kommt nach der 5 die 0, eine 7 dazwischen saehe falsch aus.
// Aendert sich der Wert mitten im Rollen (Knopf gedrueckt halten), geht es von dem Stand weiter, der gerade zu sehen ist.
// - rollTo(el, text): Text eines Elements setzen, geaenderte Ziffern rollen.
// - rollSwap(box, draw): Inhalt neu zeichnen; danach rollen alle [data-roll="…"] darin, deren Text sich
//   gegenueber vorher geaendert hat (gleicher Schluessel), vom alten Wert aus.
// - rollOn(el, text): fuer die Schieberegler. Die Ziffern rollen immer von unten nach oben, egal wohin man zieht, und
//   behalten beim naechsten Wert ihren Schwung.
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

/** Ziffernfolge von a nach b in Laufrichtung (a null: aus dem Leeren; direct: ohne Zwischenziffern) */
function column(a, b, up, direct) {
  if (a == null) a = '\u2007';
  if (direct || !isDigit(a)) return up ? [a, b] : [b, a];
  const seq = [];
  let d = Number(a);
  const to = Number(b);
  seq.push(String(d));
  while (d !== to) { d = (d + (up ? 1 : 9)) % 10; seq.push(String(d)); }
  return up ? seq : seq.reverse();
}

/** Laufende Ziffern eines Elements: je Stelle von rechts { seq, at } – Folge von oben nach unten und Stand darin */
function running(el) {
  if (!el || !el._roll) return null;
  const out = new Map();
  for (const r of el._roll) {
    const h = r.col.getBoundingClientRect().height / r.seq.length;
    const y = new DOMMatrixReadOnly(getComputedStyle(r.col).transform).m42;
    if (h) out.set(r.place, { seq: r.seq, at: Math.min(r.seq.length - 1, Math.max(0, -y / h)) });
  }
  return out;
}
/** Vom sichtbaren Stand (zwischen zwei Ziffern) weiter nach b -> { seq, from, to } */
function carryOn({ seq, at }, b, up) {
  const i = Math.floor(at), rest = at - i;
  if (rest < 0.02) return seq[i] === b ? null : up ? { seq: [seq[i], b], from: 0, to: 1 } : { seq: [b, seq[i]], from: 1, to: 0 };
  const two = [seq[i], seq[i + 1]];
  if (two[1] === b) return { seq: two, from: rest, to: 1 };
  if (two[0] === b) return { seq: two, from: rest, to: 0 };
  return up ? { seq: [...two, b], from: rest, to: 2 } : { seq: [b, ...two], from: 1 + rest, to: 0 };
}

export function rollTo(el, next, prev = el.textContent, live = running(el)) {
  next = String(next);
  prev = String(prev ?? '');
  if (el._roll) { el._roll.forEach((r) => r.anim.cancel()); el._roll = null; }
  clearTimeout(el._rollT);
  if ((prev === next && !live) || !prev || reduced() || !el.isConnected || !Element.prototype.animate) { el.textContent = next; return; }
  const a = numOf(prev), b = numOf(next);
  const up = a == null || b == null ? true : b >= a;
  // Rechtsbuendig vergleichen: Einer unter Einern
  const n = next.length, o = prev.length;
  const direct = !!live || (/\d:\d/.test(prev) && /\d:\d/.test(next));
  const parts = [];
  let html = '';
  for (let i = 0; i < n; i++) {
    const c = next[i];
    const j = o - (n - i);
    const oc = j >= 0 ? prev[j] : null;
    const was = live && live.get(n - 1 - i);
    let p = null;
    if (isDigit(c)) {
      if (was) p = carryOn(was, c, up);
      else if (c !== oc && (oc == null || isDigit(oc))) {
        const seq = column(oc, c, up, direct);
        p = up ? { seq, from: 0, to: seq.length - 1 } : { seq, from: seq.length - 1, to: 0 };
      }
    }
    if (p) {
      parts.push({ ...p, place: n - 1 - i, fresh: !was && oc == null });
      html += `<span class="roll-d"><span class="roll-sz">${c}</span><span class="roll-col">${p.seq.map((x) => `<span>${x}</span>`).join('')}</span></span>`;
    } else html += esc(c);
  }
  if (!parts.length) { el.textContent = next; return; }
  el.innerHTML = `<span class="sr-only">${esc(next)}</span><span aria-hidden="true">${html}</span>`;
  const cols = [...el.querySelectorAll('.roll-col')];
  let longest = 0;
  el._roll = cols.map((c, k) => {
    const { seq, from, to, place, fresh } = parts[k];
    if (fresh) { // eine Stelle mehr („9:45“ -> „10:00“): Sie schiebt die anderen weich zur Seite
      const box = c.parentElement;
      box.animate([{ width: 0 }, { width: `${box.getBoundingClientRect().width}px` }], { duration: 240, easing: 'cubic-bezier(.2, .75, .25, 1)' });
    }
    const y = (at) => `translateY(${(-at / seq.length) * 100}%)`;
    const delay = direct ? 0 : place * 45; // Einer zuerst
    const duration = Math.min(760, 280 + Math.abs(to - from) * 55);
    longest = Math.max(longest, delay + duration);
    return { col: c, seq, place, anim: c.animate([{ transform: y(from) }, { transform: y(to) }],
      { duration, delay, easing: 'cubic-bezier(.2, .75, .25, 1)', fill: 'both' }) };
  });
  el._rollT = setTimeout(() => { el._roll = null; el.textContent = next; }, longest + 40);
}

const SPRING = 15;       // wie straff die Ziffern ihrem Ziel folgen (1/s)
const BLANK = '\u2007'; // Leerraum so breit wie eine Ziffer

/** Eine Stelle: Streifen aus Ziffern (seq), at = Stand darin, v = Tempo; sie laeuft nur vorwaerts */
function wheel(c) {
  const box = document.createElement('span');
  box.className = 'roll-d';
  box.innerHTML = `<span class="roll-sz">${esc(c)}</span><span class="roll-col"><span>${esc(c)}</span></span>`;
  return { box, strip: box.lastElementChild, seq: [c], at: 0, v: 0, gone: false, size: null };
}
/** Naechstes Ziel. Was noch nicht zu sehen ist, wird ersetzt: So haeuft sich beim schnellen Ziehen nichts an */
function aim(w, c) {
  if (c !== BLANK) w.box.firstElementChild.textContent = c; // so breit wie die Zielziffer: In manchen Schriften ist die 1 schmaler
  const last = w.seq.length - 1;
  if (w.seq[last] === c) return;
  if (last > Math.ceil(w.at)) {
    if (w.seq[last - 1] === c) { w.seq.pop(); w.strip.lastElementChild.remove(); return; }
    w.seq[last] = c;
    w.strip.lastElementChild.textContent = c;
    return;
  }
  w.seq.push(c);
  const n = document.createElement('span');
  n.textContent = c;
  w.strip.append(n);
}
/** Stelle kommt dazu oder faellt weg („95“ -> „100“): Ihre Breite waechst oder schrumpft weich */
function widen(w, open) {
  const now = w.box.getBoundingClientRect().width;
  if (w.size) w.size.cancel();
  const full = w.box.getBoundingClientRect().width;
  w.size = w.box.animate([{ width: `${open && !w.gone ? 0 : now}px` }, { width: `${open ? full : 0}px` }], { duration: 240, easing: 'ease-out', fill: open ? 'none' : 'forwards' });
  w.gone = !open;
}

export function rollOn(el, next) {
  next = String(next);
  let f = el._flow;
  if (reduced() || !el.isConnected || document.hidden || !Element.prototype.animate) {
    if (f) { cancelAnimationFrame(f.raf); el._flow = null; }
    el.textContent = next;
    return;
  }
  if (!f) {
    const prev = el.textContent;
    if (prev === next) return;
    f = el._flow = { wheels: [...prev].reverse().map(wheel), raf: 0, t: 0 }; // Einer zuerst
    el.textContent = '';
    f.wheels.forEach((w) => el.prepend(w.box));
  }
  f.text = next;
  for (let p = 0; p < Math.max(next.length, f.wheels.length); p++) {
    const c = p < next.length ? next[next.length - 1 - p] : BLANK;
    let w = f.wheels[p];
    if (!w) {
      w = f.wheels[p] = wheel(BLANK);
      el.prepend(w.box);
      aim(w, c);
      widen(w, true);
      continue;
    }
    aim(w, c);
    if (w.gone !== (c === BLANK)) widen(w, c !== BLANK);
  }
  if (f.raf) return;
  const step = (now) => {
    if (!el.isConnected) { el._flow = null; return; }
    const dt = f.t ? Math.min(0.032, (now - f.t) / 1000) : 0.016;
    f.t = now;
    let busy = false;
    f.wheels.forEach((w) => {
      const to = w.seq.length - 1;
      w.v = Math.max(0, w.v + (SPRING * SPRING * (to - w.at) - 2 * SPRING * w.v) * dt);
      w.at += w.v * dt;
      if (w.at > to - 0.004) { w.at = to; w.v = 0; } else busy = true;
      while (w.at >= 1) { w.at -= 1; w.seq.shift(); w.strip.firstElementChild.remove(); }
      w.strip.style.transform = `translateY(${(-w.at / w.seq.length) * 100}%)`;
    });
    if (busy) { f.raf = requestAnimationFrame(step); return; }
    el._flow = null;
    el.textContent = f.text;
  };
  f.raf = requestAnimationFrame(step);
}

export function rollSwap(box, draw) {
  if (!box) { draw(box); return; }
  const before = new Map([...box.querySelectorAll('[data-roll]')].map((e) => [e.dataset.roll, { text: e.querySelector('.sr-only')?.textContent ?? e.textContent, live: running(e) }]));
  draw(box);
  box.querySelectorAll('[data-roll]').forEach((e) => {
    const old = before.get(e.dataset.roll);
    if (old && (old.live || old.text !== e.textContent)) rollTo(e, e.textContent, old.text, old.live);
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
