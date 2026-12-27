// Kacheln der Startseite umsortieren: Kachel gedrueckt halten, dann schrumpfen alle zu flachen Zeilen mit ihrem
// Namen. So passt die ganze Seite auf den Bildschirm, und die angehobene Kachel folgt dem Finger, waehrend die
// anderen ausweichen. Danach bleibt alles flach (edit): Man kann gleich weiter sortieren, und unter dem Raster steht (more,
// von der Ansicht), was ausgeblendet ist. „Fertig“, ganz unten ueber der Tab-Leiste, oder ein Tipp daneben laesst die
// Kacheln wieder aufwachsen. Haelt man eine Kachel, erscheint ueber „Fertig“ ein Feld zum Ausblenden: Man zieht die Kachel darauf, oder man laesst sie los, ohne
// sie zu bewegen, dann bleibt das Feld stehen und laesst sich antippen.
//
// Das Raster hat zwei Spalten. Breite Kacheln fuellen eine Zeile, zwei halbe (data-half) hintereinander teilen sich
// eine, eine einzelne halbe wird breit (layoutTiles). Waehrend des Ziehens ordnet nur CSS order um: Bewegte man das
// gedrueckte Element im DOM, braeche iOS die Beruehrung ab. Touch und Maus wie in lib/hold-sort.js.

import { glide } from './hold-sort.js';

const HOLD_MS = 420;
const SLOP = 8;
const LEAD = 110;
const STILL = 10;     // px: weniger bewegt heisst „nur gehalten“
const SKIP = '.seg, input, textarea, select';
const EASE = 'cubic-bezier(.22, .8, .24, 1)';

/** Zeilen bilden: [[id], [id, id], …] */
function rowsOf(ids, isHalf) {
  const rows = [];
  for (let i = 0; i < ids.length; i++) {
    if (isHalf(ids[i]) && i + 1 < ids.length && isHalf(ids[i + 1])) rows.push([ids[i], ids[++i]]);
    else rows.push([ids[i]]);
  }
  return rows;
}

/** Klasse half fuer Kacheln, die sich eine Zeile teilen; ids in der Reihenfolge der Anzeige */
export function layoutTiles(grid, ids = [...grid.children].map((c) => c.dataset.tile)) {
  const by = new Map([...grid.children].map((c) => [c.dataset.tile, c]));
  rowsOf(ids, (id) => by.get(id).hasAttribute('data-half')).forEach((row) => row.forEach((id) => by.get(id).classList.toggle('half', row.length > 1)));
}

/**
 * tileSort(grid, { … }) -> { off, edit, finish, change }. Kinder von grid: Kacheln mit data-tile (Kennung) und einer .tile-name.
 * more: Element unter dem Raster, das zum Umsortieren gehoert. field(id): Inhalt des Feldes zum Ausblenden. done: Text von „Fertig“.
 * onEdit(): es geht los. onLift(): eine Kachel ist angehoben. onHide(id): Kachel aus dem Raster nehmen.
 * onDrop(ids, changed): neue Reihenfolge, die Ansicht stellt das DOM um. onDone(): fertig, alles neu zeichnen.
 * edit() beginnt ohne Kachel in der Hand, finish() beendet, change(fn) laesst nach einer Aenderung alles an seinen Platz gleiten.
 */
export function tileSort(grid, { more, field, done, onEdit, onLift, onHide, onDrop, onDone }) {
  let press = null; // { x, y, el, kind, timer }
  let drag = null;  // { el, kind, ids, start, x, y, dx, dy }
  let busy = false;
  let edit = false; // alles flach, bis „Fertig“
  let last = null;  // zuletzt bewegte Kachel: Sie bleibt beim Aufwachsen, wo sie ist
  let away = null;  // Feld zum Ausblenden: { el }
  let ready = null; // Knopf „Fertig“: { el }
  let swallow = 0;
  const tiles = () => [...grid.children];
  const idOf = (el) => el.dataset.tile;
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const cancel = () => { if (press) { clearTimeout(press.timer); press.el.classList.remove('hold-pending'); press = null; } };

  /** Schwebender Knopf ueber der Tab-Leiste: gleitet herein und mit sinkOut wieder hinaus */
  function floatIn(cls, html, onTap) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `tile-float ${cls}`;
    b.innerHTML = html;
    b.addEventListener('click', onTap);
    document.body.append(b);
    void b.offsetWidth; // Ausgangslage festhalten, damit es hereingleitet
    b.classList.add('show');
    return { el: b };
  }
  function sinkOut(f) {
    if (!f) return;
    f.el.classList.remove('show');
    setTimeout(() => f.el.remove(), 260);
  }
  function showField(id) {
    closeField();
    away = floatIn('tile-away', field(id), () => { closeField(); hide(id); });
  }
  function closeField() { sinkOut(away); away = null; }
  function closeReady() { sinkOut(ready); ready = null; }
  const hide = (id) => change(() => onHide(id));

  // ---------- Bearbeiten: alles bleibt flach ----------
  const tops = () => new Map([...tiles(), more].filter((c) => c.offsetHeight).map((c) => [c, c.getBoundingClientRect().top]));
  const fadeIn = (n) => { if (!reduced() && n.offsetHeight) n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); };
  /** Alles an seinen Platz gleiten lassen. Die schwebenden Knoepfe sollen nichts verdecken: Dafuer scrollt die Seite hoch, aber nie die Kacheln aus dem Bild */
  function settle(before) {
    const f = away || ready;
    if (!f) { glide(before); return; }
    const end = more.lastElementChild || grid;
    const over = Math.min(end.getBoundingClientRect().bottom + 14 - f.el.offsetTop, grid.getBoundingClientRect().top - 70); // vor dem Gleiten messen
    glide(before);
    if (over > 0) window.scrollBy({ top: over, behavior: reduced() ? 'auto' : 'smooth' });
  }
  function change(fn) {
    const before = tops();
    fn();
    layoutTiles(grid);
    settle(before);
    tiles().forEach((c) => { if (!before.has(c)) fadeIn(c); });
  }
  function begin() {
    if (edit) return;
    edit = true;
    grid.classList.add('sorting');
    onEdit();
    fadeIn(more);
    ready = floatIn('tile-done', done, () => finish());
  }
  /** Kacheln wachsen wieder auf; now: ohne Bewegung, weil die Seite gleich wechselt */
  function finish(now = false) {
    if (!edit) return;
    cancel();
    closeField();
    closeReady();
    if (drag) { drag.el.classList.remove('lifted', 'leaving'); drag.el.style.transform = ''; drag = null; }
    edit = false;
    const el = last && last.isConnected ? last : null, top0 = el && el.getBoundingClientRect().top, before = tops();
    last = null;
    tiles().forEach((c) => { c.style.order = ''; c.style.width = ''; });
    grid.classList.remove('sorting');
    grid.style.transform = '';
    onDone();
    layoutTiles(grid);
    if (now) return;
    if (el && el.isConnected) window.scrollBy(0, el.getBoundingClientRect().top - top0);
    glide(before);
    tiles().forEach((c) => [...c.children].forEach(fadeIn));
  }

  function start(x, y, target, kind) {
    if (press || drag || busy || !(target instanceof Element) || document.querySelector('.guide, .sheet-wrap')) return;
    const el = target.closest('.home-tile');
    if (!el || target.closest(SKIP)) return;
    press = { x, y, el, kind, timer: edit ? null : setTimeout(lift, HOLD_MS) };
    if (edit) { lift(); return; } // ist schon alles flach, folgt die Kachel sofort
    setTimeout(() => { if (press && press.el === el) el.classList.add('hold-pending'); }, 200);
  }

  /** Lage einer Kachel in Fensterkoordinaten, ohne laufende Bewegung */
  const place = (el) => {
    const g = grid.getBoundingClientRect(), inside = el.offsetParent === grid; // verschoben (transform) ist das Raster ihr Bezug
    return { left: g.left + el.offsetLeft - (inside ? 0 : grid.offsetLeft), top: g.top + el.offsetTop - (inside ? 0 : grid.offsetTop), width: el.offsetWidth, height: el.offsetHeight };
  };

  function lift() {
    const p = press;
    cancel();
    if (!p.el.isConnected) return;
    const fresh = !edit, before = tops();
    onLift();
    begin();
    last = p.el;
    showField(idOf(p.el));
    // Das flache Raster rueckt nach unten, bis die gehaltene Zeile unter dem Finger liegt, hoechstens bis zum
    // Feld zum Ausblenden. Passt es nicht ganz ins Bild, scrollt die Seite.
    const low = away.el.offsetTop - 14;
    const g = grid.getBoundingClientRect(), high = 70;
    if (g.bottom > low) window.scrollBy(0, Math.min(g.bottom - low, g.top - high));
    else if (g.top < high) window.scrollBy(0, g.top - high);
    p.el.classList.add('lifted');
    let s = place(p.el);
    const down = Math.max(0, Math.min(p.y - s.top - s.height / 2, low - grid.getBoundingClientRect().bottom));
    if (down && fresh) { grid.style.transform = `translateY(${down}px)`; s = place(p.el); }
    drag = {
      el: p.el, kind: p.kind, ids: tiles().map(idOf), x: p.x, y: p.y,
      half: p.el.classList.contains('half'), w: s.width,
      grab: Math.min(s.width - 24, Math.max(24, p.x - s.left)),
      // Was dann noch bis zum Finger fehlt, holt die Kachel auf den ersten LEAD px Weg auf. So wechselt sie nie
      // den Platz, nur weil man sie angehoben hat
      y0: p.y, off: p.y - s.top - s.height / 2, way: 0,
    };
    drag.from = drag.ids.join('|');
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) { /* egal */ }
    follow();
    glide(before);
  }

  /** Lage der gezogenen Kachel, wenn sie an Stelle i steht */
  function slotAt(ids) {
    const by = new Map(tiles().map((c) => [idOf(c), c]));
    const rows = rowsOf(ids, (id) => by.get(id).hasAttribute('data-half'));
    const me = idOf(drag.el), n = rows.findIndex((r) => r.includes(me)), pair = rows[n].length > 1;
    const g = grid.getBoundingClientRect(), gap = parseFloat(getComputedStyle(grid).rowGap) || 0, h = drag.el.offsetHeight;
    const w = pair ? (g.width - gap) / 2 : g.width;
    return { left: g.left + (pair && rows[n][1] === me ? w + gap : 0), top: g.top + n * (h + gap), width: w, height: h, rows: rows.length };
  }
  const far = (r, x, y) => Math.hypot(Math.max(r.left - x, 0, x - r.left - r.width), Math.max(r.top - y, 0, y - r.top - r.height));

  function arrange(ids) {
    const d = drag;
    const old = new Map(tiles().filter((c) => c !== d.el).map((c) => [c, c.getBoundingClientRect()]));
    d.ids = ids;
    tiles().forEach((c) => { c.style.order = ids.indexOf(idOf(c)); });
    layoutTiles(grid, ids);
    if (reduced()) return;
    old.forEach((r, c) => {
      c.getAnimations().forEach((a) => { if (a.id === 'tile') a.cancel(); });
      const n = place(c), dx = r.left - n.left, dy = r.top - n.top;
      if (Math.abs(dx) + Math.abs(dy) > 1 || Math.abs(r.width - n.width) > 1) {
        const a = c.animate([{ translate: `${dx}px ${dy}px`, width: `${r.width}px` }, { translate: '0 0', width: `${n.width}px` }], { duration: 260, easing: EASE });
        a.id = 'tile';
      }
    });
  }

  function follow() {
    const d = drag;
    const g = grid.getBoundingClientRect();
    d.way = Math.max(d.way, Math.abs(d.y - d.y0));
    const fy = d.y - d.off * Math.max(0, 1 - d.way / LEAD);
    const x = Math.max(g.left, Math.min(g.right - 1, d.x)), y = Math.max(g.top, Math.min(g.bottom - 1, fy));
    // Platz suchen: der jetzige bleibt, solange der Finger darin steht; sonst der naechste, bei Gleichstand der, bei
    // dem halbe Kacheln zusammenbleiben
    const f = away.el.getBoundingClientRect();
    d.hide = d.y > f.top - 8 && d.x > f.left - 20 && d.x < f.right + 20;
    away.el.classList.toggle('hot', d.hide);
    d.el.classList.toggle('leaving', d.hide);
    if (!d.hide && far(slotAt(d.ids), x, y) > 0) {
      const me = idOf(d.el), rest = d.ids.filter((i) => i !== me), cur = d.ids.indexOf(me);
      let best = null;
      for (let i = 0; i <= rest.length; i++) {
        const ids = [...rest.slice(0, i), me, ...rest.slice(i)], s = slotAt(ids);
        const cost = Math.round(far(s, x, y)) * 1000 + s.rows * 20 + Math.abs(i - cur);
        if (!best || cost < best.cost) best = { ids, cost };
      }
      if (best.ids.join('|') !== d.ids.join('|')) arrange(best.ids);
    }
    // Halbe Kacheln behalten ihre Breite und folgen dem Finger ueberallhin, breite nur nach oben und unten
    d.el.style.width = d.half ? `${d.w}px` : '';
    const p = place(d.el);
    const left = d.half ? Math.max(g.left - 12, Math.min(g.right - d.w + 12, d.x - d.grab)) : p.left;
    const top = Math.max(g.top - 14, Math.min(g.bottom - p.height + 14, fy - p.height / 2));
    d.el.style.transform = `translate(${left - p.left}px, ${top - p.top}px)`;
  }

  function drop() {
    const d = drag;
    drag = null;
    busy = true;
    if (d.hide || d.way >= STILL) closeField();
    if (d.hide) d.ids = d.from.split('|'); // auf dem Weg zum Feld Umsortiertes gilt nicht
    swallow = Date.now() + 400;
    d.el.style.transition = `transform 180ms ${EASE}`;
    d.el.style.transform = '';
    setTimeout(() => {
      busy = false;
      d.el.style.transition = '';
      const before = tops();
      tiles().forEach((c) => { c.style.order = ''; c.style.width = ''; });
      d.el.classList.remove('lifted', 'leaving');
      grid.style.transform = '';
      if (!grid.isConnected) return;
      if (d.hide) onHide(idOf(d.el));
      onDrop(d.ids, d.ids.join('|') !== d.from);
      layoutTiles(grid);
      settle(before);
    }, 190);
  }

  const onDown = (e) => { if (e.pointerType !== 'touch' && e.button === 0) start(e.clientX, e.clientY, e.target, 'mouse'); };
  const step = (x, y, kind) => {
    if (drag && drag.kind === kind) { drag.x = x; drag.y = y; follow(); } else if (press && press.kind === kind && Math.hypot(x - press.x, y - press.y) > SLOP) cancel();
  };
  const end = (kind) => { if (drag && drag.kind === kind) drop(); else if (press && press.kind === kind) cancel(); };
  const onMove = (e) => { if (e.pointerType !== 'touch') step(e.clientX, e.clientY, 'mouse'); };
  const onUp = (e) => { if (e.pointerType !== 'touch') end('mouse'); };
  const onTStart = (e) => { if (e.touches.length !== 1) { cancel(); return; } start(e.touches[0].clientX, e.touches[0].clientY, e.target, 'touch'); };
  const onTMove = (e) => {
    if (!e.touches[0]) return;
    if (drag && e.cancelable) e.preventDefault();
    step(e.touches[0].clientX, e.touches[0].clientY, 'touch');
  };
  const onTEnd = (e) => { if (drag && e.cancelable) e.preventDefault(); end('touch'); };
  const onScroll = () => { if (press) cancel(); };
  const noMenu = (e) => { if (press || drag) e.preventDefault(); };
  const noDrag = (e) => e.preventDefault(); // Kacheln sind Links: der Browser zoege sonst die Adresse
  const onClick = (e) => {
    const late = Date.now() < swallow;
    swallow = 0;
    if (more.contains(e.target) || e.target.closest('.tile-float, .undo-bar')) return; // auch gleich nach dem Loslassen
    if (late) { e.preventDefault(); e.stopPropagation(); return; }
    if (!edit || drag || busy || grid.contains(e.target)) return;
    finish(!!e.target.closest('a, button')); // daneben getippt; ein Knopf tut zusaetzlich, was er soll
  };

  const onPress = (e) => { if (away && !drag && !away.el.contains(e.target)) closeField(); }; // woanders hin getippt

  const own = [['pointerdown', onDown], ['touchstart', onTStart, { passive: true }], ['touchmove', onTMove, { passive: false }], ['touchend', onTEnd, { passive: false }], ['touchcancel', onTEnd, { passive: false }], ['contextmenu', noMenu], ['dragstart', noDrag]];
  const win = [['pointerdown', onPress, true], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['scroll', onScroll, true], ['click', onClick, true]];
  own.forEach(([t, f, o]) => grid.addEventListener(t, f, o));
  win.forEach(([t, f, o]) => window.addEventListener(t, f, o));
  const off = () => {
    cancel();
    closeField();
    closeReady();
    drag = null;
    own.forEach(([t, f, o]) => grid.removeEventListener(t, f, o));
    win.forEach(([t, f, o]) => window.removeEventListener(t, f, o));
  };
  return { off, edit: () => { const before = tops(); begin(); settle(before); }, finish, change };
}
