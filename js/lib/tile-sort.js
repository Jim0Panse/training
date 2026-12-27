// Kacheln der Startseite umsortieren: Kachel gedrueckt halten, dann schrumpfen alle zu flachen Zeilen mit ihrem
// Namen. So passt die ganze Seite auf den Bildschirm, und die angehobene Kachel folgt dem Finger, waehrend die
// anderen ausweichen. Beim Loslassen wachsen alle an ihrem neuen Platz wieder auf.
// Ueber der Tab-Leiste erscheint dabei ein Feld zum Ausblenden: Man zieht die Kachel darauf, oder man laesst sie los, ohne
// sie zu bewegen, dann bleibt das Feld kurz stehen und laesst sich antippen.
//
// Das Raster hat zwei Spalten. Breite Kacheln fuellen eine Zeile, zwei halbe (data-half) hintereinander teilen sich
// eine, eine einzelne halbe wird breit (layoutTiles). Waehrend des Ziehens ordnet nur CSS order um: Bewegte man das
// gedrueckte Element im DOM, braeche iOS die Beruehrung ab. Touch und Maus wie in lib/hold-sort.js.

import { glide } from './hold-sort.js';

const HOLD_MS = 420;
const SLOP = 8;
const LEAD = 110;
const STILL = 10;     // px: weniger bewegt heisst „nur gehalten“
const FIELD_MS = 6000; // so lange bleibt das Feld danach stehen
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
 * tileSort(grid, { onLift, onDrop, field, onHide }) -> off(). Kinder von grid: Kacheln mit data-tile (Kennung) und einer .tile-name.
 * onDrop(ids, changed): neue Reihenfolge; ruft die Ansicht zum Umstellen des DOM auf, danach gleitet alles.
 * field(id): Inhalt des Feldes zum Ausblenden. onHide(id): Kachel aus dem Raster nehmen, danach gleitet der Rest nach.
 */
export function tileSort(grid, { onLift, onDrop, field, onHide }) {
  let press = null; // { x, y, el, kind, timer }
  let drag = null;  // { el, kind, ids, start, x, y, dx, dy }
  let busy = false;
  let away = null;  // Feld zum Ausblenden: { el, timer }
  let swallow = 0;
  const tiles = () => [...grid.children];
  const idOf = (el) => el.dataset.tile;
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const cancel = () => { if (press) { clearTimeout(press.timer); press.el.classList.remove('hold-pending'); press = null; } };

  function showField(id) {
    closeField();
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tile-away';
    b.innerHTML = field(id);
    b.addEventListener('click', () => { closeField(); hide(id); });
    document.body.append(b);
    void b.offsetWidth; // Ausgangslage festhalten, damit es hereingleitet
    b.classList.add('show');
    away = { el: b, timer: null };
  }
  function closeField() {
    if (!away) return;
    const { el, timer } = away;
    away = null;
    clearTimeout(timer);
    el.classList.remove('show');
    setTimeout(() => el.remove(), 260);
  }
  function hide(id) {
    const before = new Map(tiles().map((c) => [c, c.getBoundingClientRect().top]));
    onHide(id);
    layoutTiles(grid);
    glide(before);
  }

  function start(x, y, target, kind) {
    if (press || drag || busy || !(target instanceof Element) || document.querySelector('.guide, .sheet-wrap')) return;
    const el = target.closest('.home-tile');
    if (!el || target.closest(SKIP)) return;
    press = { x, y, el, kind, timer: setTimeout(lift, HOLD_MS) };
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
    if (onLift) onLift();
    showField(idOf(p.el));
    const before = new Map(tiles().map((c) => [c, c.getBoundingClientRect().top]));
    grid.classList.add('sorting');
    // Das flache Raster rueckt nach unten, bis die gehaltene Zeile unter dem Finger liegt, hoechstens bis zum
    // Feld ueber der Tab-Leiste. Passt es nicht ganz ins Bild, scrollt die Seite.
    const low = away.el.offsetTop - 14;
    const g = grid.getBoundingClientRect(), high = 70;
    if (g.bottom > low) window.scrollBy(0, Math.min(g.bottom - low, g.top - high));
    else if (g.top < high) window.scrollBy(0, g.top - high);
    p.el.classList.add('lifted');
    let s = place(p.el);
    const down = Math.max(0, Math.min(p.y - s.top - s.height / 2, low - grid.getBoundingClientRect().bottom));
    if (down) { grid.style.transform = `translateY(${down}px)`; s = place(p.el); }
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
    if (!d.hide && d.way < STILL) away.timer = setTimeout(closeField, FIELD_MS); else closeField();
    if (d.hide) d.ids = d.from.split('|'); // auf dem Weg zum Feld Umsortiertes gilt nicht
    swallow = Date.now() + 400;
    d.el.style.transition = `transform 180ms ${EASE}`;
    d.el.style.transform = '';
    setTimeout(() => {
      busy = false;
      d.el.style.transition = '';
      const top0 = d.el.getBoundingClientRect().top;
      const before = new Map(tiles().map((c) => [c, c.getBoundingClientRect().top]));
      tiles().forEach((c) => { c.style.order = ''; c.style.width = ''; });
      d.el.classList.remove('lifted', 'leaving');
      grid.classList.remove('sorting');
      grid.style.transform = '';
      if (!grid.isConnected) return;
      if (d.hide) onHide(idOf(d.el));
      onDrop(d.ids, d.ids.join('|') !== d.from);
      layoutTiles(grid);
      if (d.el.isConnected) window.scrollBy(0, d.el.getBoundingClientRect().top - top0); // die abgelegte Kachel bleibt, wo sie ist
      glide(before);
      if (!reduced()) tiles().forEach((c) => [...c.children].forEach((n) => { if (n.offsetHeight) n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' }); }));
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
  const onClick = (e) => { if (Date.now() < swallow) { e.preventDefault(); e.stopPropagation(); } swallow = 0; };

  const onPress = (e) => { if (away && !drag && !away.el.contains(e.target)) closeField(); }; // woanders hin getippt

  const own = [['pointerdown', onDown], ['touchstart', onTStart, { passive: true }], ['touchmove', onTMove, { passive: false }], ['touchend', onTEnd, { passive: false }], ['touchcancel', onTEnd, { passive: false }], ['contextmenu', noMenu], ['dragstart', noDrag]];
  const win = [['pointerdown', onPress, true], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['scroll', onScroll, true], ['click', onClick, true]];
  own.forEach(([t, f, o]) => grid.addEventListener(t, f, o));
  win.forEach(([t, f, o]) => window.addEventListener(t, f, o));
  return () => {
    cancel();
    closeField();
    drag = null;
    own.forEach(([t, f, o]) => grid.removeEventListener(t, f, o));
    win.forEach(([t, f, o]) => window.removeEventListener(t, f, o));
  };
}
