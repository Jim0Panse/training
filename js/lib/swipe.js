// Nach links wischen loescht, wie in iOS-Listen: Hinter der Zeile waechst eine rote Pille. Bis zu ihrer vollen
// Breite folgt die Zeile dem Finger, danach nur noch gegen Widerstand, und die Pille zieht sich in die Laenge.
// Weit genug gezogen gibt der Widerstand ruckartig nach: Loslassen loescht dann direkt. Kuerzer losgelassen
// bleibt die Zeile offen, und ein Tipp auf die Pille loescht.
// Zeile und Pille liegen immer nebeneinander, nie uebereinander: Die Kacheln sind aus Glas, sonst schiene Rot durch.
// Alles bewegt ein einziger Ablauf je Bild (tick), auch das Zurueckfedern nimmt das Tempo des Fingers mit.
//
// Nach rechts wischen (nur mit onAlt) wechselt etwas um, z. B. die Satzart: Links waechst eine zweite Pille, die sagt,
// was daraus wird. Erst nur das Symbol; weit genug gezogen springt sie auf, faerbt sich und nennt die neue Art.
// Loslassen wechselt dann, die Zeile federt immer zurueck.
//
// Aufbau je Zeile: <div class="ROW sw-row">${delButton()}<div class="MAIN">…</div></div>; Karten zusaetzlich sw-card.
// Mit onAlt dazu ${altHint(symbol, text)} neben delButton().

import { $t } from './i18n.js';
import { clamp } from './dom.js';
import { icon } from './icons.js';
import { tabsEdge } from '../router.js';

const SLOP = 8;       // ab so vielen px zur Seite ist es ein Wischen
const SOFT = 0.55;    // so viel vom Fingerweg kommt jenseits der offenen Stellung noch an
const ARM = 0.56;     // Fingerweg, ab dem Loslassen loescht (Anteil der Zeilenbreite)
const BACK = 28;      // px: so weit zurueck, und es loescht doch nicht
const ALT_ARM = 84;   // Fingerweg nach rechts, ab dem Loslassen umwechselt
const LEFT_EDGE = 28; // px: links davon gehoert der Finger dem Zurueckwischen (router.js)
const FLICK = 0.35;   // px/ms: schnelles Wischen oeffnet oder schliesst, egal wie weit
const LAG_MS = 55;    // Ausgleich, wenn der Widerstand nachgibt
const FOLD_MS = 240;
const EASE = 'cubic-bezier(.3, .7, .2, 1)';
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Die rote Pille; steht vor dem Inhalt der Zeile */
export const delButton = () => `<button class="sw-del" type="button" data-del tabindex="-1"><span class="sw-lab">${icon('trash')}<span>${$t('Löschen')}</span></span></button>`;

/** Die Pille fuers Wischen nach rechts. Nur ein Hinweis: Denselben Wechsel gibt es immer auch im Menue */
export const altHint = (sym, text) => `<span class="sw-del sw-alt" aria-hidden="true"><span class="sw-lab">${icon(sym)}<span>${text}</span></span></span>`;

/** Element klappt auf Hoehe 0 zusammen (samt Abstand zum naechsten), danach fn */
export function foldAway(el, fn, ms = FOLD_MS) {
  if (!el || !el.isConnected || reduced.matches || !el.animate) { fn(); return; }
  let over = false;
  const end = () => { if (!over) { over = true; fn(); } };
  const cs = getComputedStyle(el);
  const gap = parseFloat(getComputedStyle(el.parentElement).rowGap) || 0;
  el.style.overflow = 'hidden';
  el.style.pointerEvents = 'none';
  const a = el.animate([
    { height: `${el.offsetHeight}px`, marginTop: cs.marginTop, marginBottom: cs.marginBottom },
    { height: '0px', marginTop: '0px', marginBottom: `${-gap}px` },
  ], { duration: ms, easing: EASE, fill: 'forwards' });
  a.onfinish = end;
  setTimeout(end, ms + 120); // im Hintergrund laufen keine Bilder
}

/**
 * swipeRows(root, { row, main, open, gap, inset, onDelete, fold })
 * row: Selektor der Zeile, main: verschobener Inhalt, open: Weg im geoeffneten Zustand,
 * gap: Luft zwischen Inhalt und Pille, inset: Luft rechts von der Pille.
 * onDelete(row): gleich beim Loeschen gerufen; gibt die Funktion zurueck, die es nach der Bewegung ausfuehrt
 *   (bis dahin kann sich die Liste schon veraendert haben).
 * fold(row): was zusammenklappt, wenn es mehr ist als die Zeile (z. B. eine Gruppe samt Ueberschrift).
 * onAlt(row): weit genug nach rechts gewischt; gibt die Funktion zurueck, die laeuft, sobald die Zeile wieder liegt.
 * -> { close(), forget(), destroy() }
 */
export function swipeRows(root, { row: rowSel, main: mainSel, open = 104, gap = 6, inset = 6, onDelete, fold, onAlt } = {}) {
  const states = new WeakMap();
  const leaving = new Set(); // Zeilen, die gerade hinausfliegen oder nach dem Umwechseln zurueckfedern
  let drag = null, openRow = null, swallow = false, tapClose = false;

  const stateOf = (r) => {
    let s = states.get(r);
    if (!s) {
      s = { row: r, main: r.querySelector(mainSel), del: r.querySelector('.sw-del:not(.sw-alt)'), alt: onAlt ? r.querySelector('.sw-alt') : null, side: 1, x: 0, v: 0, to: 0, lag: 0, arm: 0, armed: false, mode: '', raf: 0, t: 0 };
      s.lab = s.del.firstElementChild;
      states.set(r, s);
    }
    return s;
  };

  // ---------- Zeichnen: x = Weg nach links (positiv), beim Umwechseln nach rechts (negativ, side -1) ----------
  function paintAlt(s) {
    const x = Math.max(0, -s.x);
    s.main.style.transform = x ? `translate3d(${x.toFixed(2)}px,0,0)` : '';
    s.row.classList.toggle('sw-right', x > 0);
    const w = Math.max(0, x - gap - inset);
    s.alt.style.width = `${w.toFixed(2)}px`;
    s.alt.classList.toggle('armed', s.armed);
    // Symbol in der Mitte; springt die Pille auf, rueckt es zur Seite und der Text erscheint
    const k = clamp((w - 22) / 24, 0, 1), lab = s.alt.firstElementChild;
    lab.style.transform = `translate(${(w / 2 - 8.5 + (8.5 - s.altW / 2) * s.arm).toFixed(2)}px, -50%)`;
    lab.style.opacity = k.toFixed(2);
    lab.lastElementChild.style.opacity = s.arm.toFixed(2);
  }
  function paint(s) {
    if (s.side < 0) { paintAlt(s); return; }
    const x = Math.max(0, s.x);
    s.main.style.transform = x ? `translate3d(${(-x).toFixed(2)}px,0,0)` : '';
    s.row.classList.toggle('sw-on', x > 0);
    const w = clamp(x - gap - inset, 0, s.w - 2 * inset);
    s.del.style.width = `${w.toFixed(2)}px`;
    // Beschriftung mittig; loescht das Loslassen, rueckt sie an die linke Kante, der Zeile hinterher
    const mid = w / 2, left = Math.min(mid, s.half + 16);
    const k = clamp((w - 26) / (open - gap - inset - 26), 0, 1); // erst sichtbar, wenn die Pille Platz hat
    s.lab.style.transform = `translate(${(mid + (left - mid) * s.arm).toFixed(2)}px, -50%) translateX(-50%) scale(${(0.6 + 0.4 * k + 0.06 * s.arm).toFixed(3)})`;
    s.lab.style.opacity = k.toFixed(2);
  }

  function tick(s, now) {
    s.raf = 0;
    if (!s.row.isConnected) { if (s.end) s.end(); return; }
    const dt = Math.min(34, now - s.t) || 16;
    s.t = now;
    const goal = s.armed ? 1 : 0;
    s.arm += (goal - s.arm) * (1 - Math.exp(-dt / LAG_MS));
    if (Math.abs(goal - s.arm) < 0.01) s.arm = goal;
    let busy = s.arm !== goal;
    if (s.mode === 'drag') {
      s.lag *= Math.exp(-dt / LAG_MS);
      if (Math.abs(s.lag) < 0.3) s.lag = 0; else busy = true;
      s.x = s.to + s.lag;
    } else if (s.mode === 'spring') {
      // Gedaempfte Feder in kleinen Schritten; beim Schliessen ohne Ueberschwingen
      for (let left = dt; left > 0; left -= 4) {
        const h = Math.min(4, left) / 1000;
        s.v += (-s.k * (s.x - s.to) - s.c * s.v) * h;
        s.x += s.v * h;
      }
      if (s.end && s.x >= s.w) { const f = s.end; f(); return; }
      if (Math.abs(s.x - s.to) < 0.3 && Math.abs(s.v) < 12) { s.x = s.to; s.v = 0; s.mode = ''; } else busy = true;
    }
    paint(s);
    if (busy) wake(s);
  }
  function wake(s) {
    if (s.raf) return;
    if (!s.t || performance.now() - s.t > 60) s.t = performance.now() - 16;
    s.raf = requestAnimationFrame((now) => tick(s, now));
  }
  function measure(s) {
    s.w = s.row.offsetWidth;
    s.half = s.lab.offsetWidth / 2;
    if (s.alt) { s.altW = s.alt.firstElementChild.offsetWidth; s.altOpen = s.altW + 28 + gap + inset; }
  }
  function spring(s, to, { v = 0, k = 420, c = to ? 33 : 41 } = {}) {
    Object.assign(s, { to, v, k, c, lag: 0, mode: 'spring' });
    if (reduced.matches) { s.x = to; s.v = 0; s.mode = ''; s.arm = s.armed ? 1 : 0; paint(s); return; }
    wake(s);
  }

  // ---------- Oeffnen, schliessen, loeschen ----------
  /** Nach rechts losgelassen: zurueckfedern, dann umwechseln */
  function change(s, v) {
    const run = onAlt(s.row);
    s.armed = false;
    if (!run) { spring(s, 0, { v }); return; }
    const commit = () => { if (leaving.delete(s)) { s.end = null; run(); } };
    leaving.add(s);
    s.commit = commit;
    spring(s, 0, { v });
    if (reduced.matches) { commit(); return; }
    setTimeout(commit, 230); // die Zeile liegt dann fast; im Hintergrund laufen keine Bilder
  }
  const shut = (r, v) => { r.classList.remove('open'); if (openRow === r) openRow = null; const s = stateOf(r); s.armed = false; if (s.x) spring(s, 0, { v }); };
  const close = () => { if (openRow) shut(openRow, 0); };

  function remove(r, v = 0) {
    const s = stateOf(r);
    if (leaving.has(s)) return;
    const run = onDelete && onDelete(r);
    if (!run) { shut(r, v); return; }
    if (openRow === r) openRow = null;
    measure(s);
    r.classList.add('sw-gone');
    s.armed = true;
    leaving.add(s);
    const commit = () => { if (leaving.delete(s)) run(); };
    s.commit = commit;
    let flown = false;
    s.end = () => {
      if (flown) return;
      flown = true;
      s.end = null;
      s.mode = '';
      if (!r.isConnected) { commit(); return; } // Liste inzwischen neu gezeichnet
      s.x = s.w + 40;
      s.arm = 1;
      paint(s);
      foldAway((fold && fold(r)) || r, commit);
    };
    if (reduced.matches) { commit(); return; }
    spring(s, s.w + 40, { v: Math.max(v, 900), k: 260, c: 30 });
    setTimeout(() => { if (s.end) s.end(); }, 600);
  }

  // ---------- Finger ----------
  /** Fingerweg -> Weg der Zeile */
  const pull = (s, d) => {
    if (s.side < 0) return d >= 0 ? 0 : s.armed ? -(s.altOpen + (-d - ALT_ARM) * 0.25) : d;
    if (d <= 0) return 0;
    if (s.armed) return s.w - (s.w - Math.min(d, s.w)) * 0.35;
    return d <= open ? d : open + (d - open) * SOFT;
  };

  const onDown = (e) => {
    swallow = false;
    tapClose = false;
    if (drag && !drag.s.row.isConnected) drag = null; // Liste mitten im Wischen neu gezeichnet
    if (drag || e.button > 0) return;
    if (document.querySelector('.guide')) return; // im Rundgang wird nur getippt
    const r = e.target.closest(rowSel);
    if (e.target.closest('.sw-del')) return;
    if (openRow) {
      // Ein Tipp neben die Pille schliesst nur; in Eingabefelder anderer Zeilen kommt er durch
      tapClose = !!r && (r === openRow || !e.target.closest('input, textarea'));
      if (r !== openRow) close();
    }
    if (!r || !root.contains(r) || r.classList.contains('sw-gone') || tabsEdge(e.clientX)) return;
    drag = { s: stateOf(r), x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, base: 0, v: 0, lx: 0, t: 0 };
  };
  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const s = drag.s;
    if (!drag.on) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dy) > SLOP && Math.abs(dy) >= Math.abs(dx)) { drag = null; return; }
      if (Math.abs(dx) < SLOP) return;
      if (dx > 0 && !s.x && (!s.alt || drag.x < LEFT_EDGE || leaving.has(s))) { drag = null; return; } // nach rechts gibt es nichts
      if (!s.x) s.side = dx > 0 ? -1 : 1; // eine Zeile in Bewegung bleibt auf ihrer Seite
      drag.on = true;
      drag.x = e.clientX; // von hier an ohne Sprung
      drag.base = Math.min(s.x, open);
      measure(s);
      s.mode = 'drag';
      s.v = 0;
      s.row.classList.add('swiping');
      try { s.row.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
      const a = document.activeElement;
      if (a && s.row.contains(a)) a.blur();
      drag.lx = e.clientX;
      drag.t = performance.now();
    }
    const d = drag.base + drag.x - e.clientX;
    const at = s.side < 0 ? ALT_ARM : Math.max(open + 60, s.w * ARM);
    const armed = (s.side < 0 ? -d : d) >= (s.armed ? at - (s.side < 0 ? BACK / 2 : BACK) : at);
    if (armed !== s.armed) {
      const was = pull(s, d);
      s.armed = armed;
      s.lag += was - pull(s, d); // gleitet in die neue Lage, statt zu springen
      if (reduced.matches) s.lag = 0;
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) { /* egal */ }
    }
    s.to = pull(s, d);
    const now = performance.now(), dt = now - drag.t;
    if (dt > 0) { drag.v = 0.7 * ((drag.lx - e.clientX) / dt) + 0.3 * drag.v; drag.lx = e.clientX; drag.t = now; }
    wake(s);
  };
  const onUp = (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const { s, on, t } = drag;
    const v = performance.now() - t > 80 ? 0 : drag.v; // vor dem Loslassen stehen geblieben
    drag = null;
    const r = s.row;
    if (!on) { if (r === openRow) close(); return; }
    r.classList.remove('swiping');
    swallow = true;
    setTimeout(() => { swallow = false; }, 60);
    const px = clamp(v, -3, 3) * 1000;
    if (s.side < 0) {
      if (s.armed && e.type !== 'pointercancel') change(s, px);
      else { s.armed = false; spring(s, 0, { v: px }); }
      return;
    }
    if (e.type === 'pointercancel') { s.armed = false; if (r === openRow) spring(s, open); else shut(r, 0); return; }
    if (s.armed) { remove(r, px); return; }
    if (v > FLICK || (v > -FLICK && s.x > open / 2)) {
      if (openRow && openRow !== r) close();
      r.classList.add('open');
      openRow = r;
      spring(s, open, { v: px * (s.x > open ? SOFT : 1) });
    } else shut(r, px);
  };
  // Nach einem Wisch keinen Klick ausloesen; der Tipp auf die Pille loescht
  const onClick = (e) => {
    const b = e.target.closest('.sw-del:not(.sw-alt)');
    const r = b && b.closest(rowSel);
    if (!swallow && !tapClose && !r) return;
    e.stopPropagation();
    e.preventDefault();
    if (r && !swallow) remove(r);
    swallow = false;
    tapClose = false;
  };
  const onDragStart = (e) => { if (e.target instanceof Element && e.target.closest(rowSel)) e.preventDefault(); }; // Karten, die Links sind

  const events = [['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['dragstart', onDragStart]];
  events.forEach(([type, fn]) => root.addEventListener(type, fn));
  root.addEventListener('click', onClick, true);
  return {
    close,
    /** Liste neu gezeichnet: nichts mehr offen */
    forget() { openRow = null; },
    destroy() {
      [...leaving].forEach((s) => s.commit()); // was schon hinausfliegt, ist geloescht
      events.forEach(([type, fn]) => root.removeEventListener(type, fn));
      root.removeEventListener('click', onClick, true);
    },
  };
}
