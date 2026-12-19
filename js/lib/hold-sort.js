// Gedrueckt halten und ziehen: Karten einer Liste umsortieren (laufendes Workout, Workout bearbeiten).
// Langer Druck ohne zu scrollen hebt die Karte an, danach folgt sie dem Finger, die Nachbarn
// weichen animiert aus und am Rand scrollt die Liste mit. Loslassen -> onDrop.
// Touch laeuft ueber Touch-Events: Nur ein vorab registrierter, nicht passiver touchmove-Listener
// kann auf iOS das Scrollen unterbinden, sobald die Karte angehoben ist. Maus ueber Pointer-Events.
//
// holdSort(root, opts) -> off()
//   scroller()  Scrollbereich        list()  Element, dessen direkte Kinder die Karten sind
//   card        Selektor der Karten (data-block = Kennung)
//   handle      Flaechen, die man gedrueckt halten kann. Knoepfe zaehlen mit (ein Tipp loest sie weiter
//               aus, nach dem Anheben wird der Klick geschluckt); Eingabefelder nicht, dort gehoert
//               langes Druecken iOS (Lupe, Cursor setzen).
//   bounds()    sichtbarer Bereich { top, bottom } in Bildschirm-Koordinaten (zum Mitscrollen)
//   onLift(el)  direkt vor dem Anheben (z. B. kompakte Darstellung einschalten). Alle Karten gleiten
//               danach von ihrer alten an ihre neue Lage, die angehobene bleibt unter dem Finger.
//   onDrop(ids, el, changed, target)  nach dem Ablegen; ids = neue Reihenfolge, target = gedrueckte Stelle

const HOLD_MS = 420;  // so lange gedrueckt halten
const SLOP = 8;       // px Bewegung vorher = Scrollen, kein Halten
const EDGE = 80;      // px Randzone fuers Mitscrollen
const MAX_SPEED = 12; // px je Bild am aeusseren Rand der Zone (darueber hinaus bis gut doppelt so schnell)
const SKIP = 'a, input, textarea, select, [contenteditable]';
const EASE = 'cubic-bezier(.22, .8, .24, 1)';

/**
 * FLIP mit der eigenen translate-Eigenschaft: Elemente gleiten von ihrer alten Oberkante (before:
 * Map el -> top in Bildschirm-Koordinaten) an die jetzige. translate addiert sich zu transform,
 * mit dem die Karten beim Ziehen verschoben werden, und stoert es deshalb nicht.
 */
export function glide(before, { duration = 280 } = {}) {
  if (!Element.prototype.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  before.forEach((top, el) => {
    if (!el.isConnected) return;
    const dy = top - el.getBoundingClientRect().top;
    if (Math.abs(dy) > 1) el.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration, easing: EASE });
  });
}

export function holdSort(root, { scroller, list, card, handle, bounds, onLift, onDrop }) {
  let press = null;  // wartet auf langen Druck: { x, y, el, kind, timer, soft }
  let drag = null;   // angehoben: { el, kind, y, grab, ids0, raf }
  let busy = false;  // Ablegen laeuft noch
  let dead = false;
  let swallow = 0;   // Klick direkt nach dem Ablegen schlucken

  const ids = () => [...list().children].map((c) => c.dataset.block);
  // Oberkante in Listen-Koordinaten (unabhaengig davon, ob die Liste positioniert ist)
  const topOf = (el, ls) => el.offsetTop - (el.offsetParent === ls ? 0 : ls.offsetTop);

  function startPress(x, y, target, kind) {
    if (press || drag || busy || !(target instanceof Element)) return;
    const h = target.closest(handle);
    if (!h || !root.contains(h) || target.closest(SKIP)) return;
    const el = h.closest(card);
    const ls = list();
    if (!el || !ls || el.parentElement !== ls || ls.children.length < 2) return;
    press = {
      x, y, el, kind, target,
      timer: setTimeout(lift, HOLD_MS),
      // Erst nach einem normalen Tipp zeigen, dass gleich etwas passiert (sonst zuckt jede Karte beim Abhaken)
      soft: setTimeout(() => { if (press) press.el.classList.add('hold-pending'); }, 200),
    };
  }

  function cancelPress() {
    if (!press) return;
    clearTimeout(press.timer);
    clearTimeout(press.soft);
    press.el.classList.remove('hold-pending');
    press = null;
  }

  function lift() {
    const p = press;
    press = null;
    clearTimeout(p.soft);
    p.el.classList.remove('hold-pending');
    if (!p.el.isConnected) return;
    const ids0 = ids();
    const kids = [...list().children];
    const before = new Map(kids.map((c) => [c, c.getBoundingClientRect().top]));
    const r0 = p.el.getBoundingClientRect();
    const t0 = p.target.getBoundingClientRect();
    if (onLift) onLift(p.el);
    // Was gedrueckt wurde, bleibt nach dem Verkleinern unter dem Finger. Ist es verschwunden (Knopf, Notiz):
    // dieselbe Stelle anteilig zur Hoehe. Was das Scrollen nicht schafft, gleicht update() aus.
    const r = p.el.getBoundingClientRect();
    const t1 = p.target.isConnected ? p.target.getBoundingClientRect() : null;
    const grab = t1 && t1.height
      ? Math.min(r.height, Math.max(0, t1.top - r.top + (p.y - t0.top)))
      : r.height * (r0.height ? Math.min(1, Math.max(0, (p.y - r0.top) / r0.height)) : 0.5);
    scroller().scrollTop += r.top - (p.y - grab);
    p.el.classList.add('lifted');
    drag = { el: p.el, kind: p.kind, y: p.y, grab, ids0, raf: 0, acc: 0, target: p.target };
    try {
      if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(10);
    } catch (e) { /* egal */ }
    update();
    glide(before);
    drag.raf = requestAnimationFrame(tick);
  }

  // Nachbar animiert an seinen neuen Platz gleiten lassen (FLIP)
  function slide(el, ls, mutate) {
    const tf = getComputedStyle(el).transform;
    const shown = tf && tf !== 'none' ? new DOMMatrixReadOnly(tf).m42 : 0;
    const before = topOf(el, ls) + shown;
    mutate();
    el.style.transition = 'none';
    el.style.transform = `translateY(${before - topOf(el, ls)}px)`;
    el.getBoundingClientRect();
    el.style.transition = `transform 240ms ${EASE}`;
    el.style.transform = '';
  }

  function update() {
    const d = drag;
    if (!d) return;
    const ls = list();
    if (!ls || !d.el.isConnected) { abort(); return; }
    // Gewuenschte Oberkante, begrenzt auf die Liste: ueber dem ersten und unter dem letzten Platz
    // (z. B. unter „Übung hinzufügen“) gibt es nichts, wohin die Karte koennte
    const max = Math.max(0, ls.offsetHeight - d.el.offsetHeight);
    const want = Math.max(0, Math.min(max, d.y - d.grab - ls.getBoundingClientRect().top));
    const bottom = want + d.el.offsetHeight;
    // Platztausch nach den Kanten: Unterkante ueber die Mitte der naechsten Karte -> tauschen, Oberkante
    // ueber die Mitte der vorigen -> tauschen. So erreicht auch eine hohe Karte den ersten und letzten
    // Platz, und es pendelt nicht. Die angehobene Karte selbst bleibt im DOM stehen, nur die Nachbarn
    // wandern (sonst bricht iOS die laufende Beruehrung ab).
    for (let guard = 0; guard < 60; guard++) {
      const prev = d.el.previousElementSibling, next = d.el.nextElementSibling;
      if (prev && want < topOf(prev, ls) + prev.offsetHeight / 2) slide(prev, ls, () => ls.insertBefore(prev, d.el.nextSibling));
      else if (next && bottom > topOf(next, ls) + next.offsetHeight / 2) slide(next, ls, () => ls.insertBefore(next, d.el));
      else break;
    }
    d.el.style.transform = `translateY(${want - topOf(d.el, ls)}px)`;
  }

  // Am oberen/unteren Rand mitscrollen: je tiefer der Finger in der Randzone (oder darueber hinaus),
  // desto schneller, sanft ansteigend. Nur so weit, wie die Liste reicht: Ist ihr Ende (bzw. Anfang)
  // zu sehen, bleibt die Seite stehen.
  function tick() {
    const d = drag;
    if (!d) return;
    const sc = scroller();
    const b = bounds ? bounds() : sc.getBoundingClientRect();
    const lr = list().getBoundingClientRect();
    let depth = 0;
    if (d.y < b.top + EDGE && lr.top < b.top + 8) depth = d.y - (b.top + EDGE);
    else if (d.y > b.bottom - EDGE && lr.bottom > b.bottom - EDGE) depth = d.y - (b.bottom - EDGE);
    if (depth) {
      const k = Math.min(1.5, Math.abs(depth) / EDGE);
      d.acc += Math.sign(depth) * MAX_SPEED * k * k;
      const step = Math.trunc(d.acc);
      if (step) {
        d.acc -= step;
        const before = sc.scrollTop;
        sc.scrollTop = before + step;
        if (sc.scrollTop !== before) update();
      }
    } else d.acc = 0;
    d.raf = requestAnimationFrame(tick);
  }

  function drop() {
    const d = drag;
    if (!d) return;
    drag = null;
    cancelAnimationFrame(d.raf);
    swallow = Date.now() + 400;
    busy = true;
    const el = d.el;
    el.style.transition = `transform 180ms ${EASE}`;
    el.style.transform = '';
    el.classList.remove('lifted');
    const now = ids();
    const changed = now.join('|') !== d.ids0.join('|');
    setTimeout(() => {
      busy = false;
      if (!dead && onDrop) onDrop(now, el, changed, d.target);
    }, 190);
  }

  function abort() {
    const d = drag;
    drag = null;
    if (d) cancelAnimationFrame(d.raf);
  }

  const onPointerDown = (e) => { if (e.pointerType !== 'touch' && e.button === 0) startPress(e.clientX, e.clientY, e.target, 'mouse'); };
  const onPointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    if (drag && drag.kind === 'mouse') { drag.y = e.clientY; update(); }
    else if (press && press.kind === 'mouse' && Math.hypot(e.clientX - press.x, e.clientY - press.y) > SLOP) cancelPress();
  };
  const onPointerUp = (e) => {
    if (e.pointerType === 'touch') return;
    if (drag && drag.kind === 'mouse') drop();
    else if (press && press.kind === 'mouse') cancelPress();
  };
  const onTouchStart = (e) => {
    if (e.touches.length !== 1) { cancelPress(); return; }
    const t = e.touches[0];
    startPress(t.clientX, t.clientY, e.target, 'touch');
  };
  const onTouchMove = (e) => {
    const t = e.touches[0];
    if (!t) return;
    if (drag && drag.kind === 'touch') {
      if (e.cancelable) e.preventDefault();
      drag.y = t.clientY;
      update();
    } else if (press && press.kind === 'touch' && Math.hypot(t.clientX - press.x, t.clientY - press.y) > SLOP) cancelPress();
  };
  const onTouchEnd = (e) => {
    if (drag && drag.kind === 'touch') { if (e.cancelable) e.preventDefault(); drop(); }
    else if (press && press.kind === 'touch') cancelPress();
  };
  const onScroll = () => { if (press) cancelPress(); };
  const onMenu = (e) => { if (press || drag) e.preventDefault(); };
  const onClick = (e) => {
    if (swallow && Date.now() < swallow) { e.preventDefault(); e.stopPropagation(); }
    swallow = 0;
  };

  root.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  root.addEventListener('touchstart', onTouchStart, { passive: true });
  root.addEventListener('touchmove', onTouchMove, { passive: false });
  root.addEventListener('touchend', onTouchEnd, { passive: false });
  root.addEventListener('touchcancel', onTouchEnd, { passive: false });
  window.addEventListener('scroll', onScroll, true); // auch Seiten-Scroll (Workout bearbeiten)
  root.addEventListener('contextmenu', onMenu);
  window.addEventListener('click', onClick, true);

  return () => {
    dead = true;
    cancelPress();
    abort();
    root.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    root.removeEventListener('touchstart', onTouchStart);
    root.removeEventListener('touchmove', onTouchMove);
    root.removeEventListener('touchend', onTouchEnd);
    root.removeEventListener('touchcancel', onTouchEnd);
    window.removeEventListener('scroll', onScroll, true);
    root.removeEventListener('contextmenu', onMenu);
    window.removeEventListener('click', onClick, true);
  };
}
