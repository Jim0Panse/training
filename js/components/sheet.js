// Bottom-Sheets: fahren von unten hoch, schliessen per Wischen nach unten oder Tipp daneben.

import { $t } from '../lib/i18n.js';
import { el, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

let kbBound = false;
function bindKeyboard() {
  // iOS: Tastatur verkleinert nur den sichtbaren Bereich -> Sheet darueber schieben
  if (kbBound || !window.visualViewport) return;
  kbBound = true;
  const vv = window.visualViewport;
  const upd = () => {
    const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    document.documentElement.style.setProperty('--kb', (kb > 80 ? Math.round(kb) : 0) + 'px');
  };
  vv.addEventListener('resize', upd);
  vv.addEventListener('scroll', upd);
}

const open = [];
export const sheetOpen = () => open.length > 0;
export function closeAllSheets() { [...open].forEach((s) => s.close()); }

/**
 * openSheet({ title, body, full, cls, headRight, onClose, label, enter, underKb }) -> { el, body, close(result) }
 * body: HTML-String oder Element. label: Name fuer Vorleser, wenn es keinen Titel gibt.
 * underKb: Das Blatt bleibt hinter der Tastatur stehen, statt darueber zu enden; beim Herunterziehen geht sie sofort zu
 * enter(sheet, wrap): Das Blatt steht sofort an seinem Platz und faehrt nicht hoch; enter bewegt es selbst herein
 */
export function openSheet({ title = '', body = '', full = false, cls = '', headRight = '', onClose, label = title, enter = null, underKb = false } = {}) {
  bindKeyboard();
  const host = document.getElementById('sheets');
  const wrap = el(`<div class="sheet-wrap">
    <div class="sheet-backdrop"></div>
    <section class="sheet ${full ? 'full' : ''} ${underKb ? 'under-kb' : ''} ${cls}" role="dialog" aria-modal="true"${label ? ` aria-label="${esc(label)}"` : ''}>
      <div class="sheet-grab" aria-hidden="true"><span></span></div>
      ${title ? `<header class="sheet-head"><h2>${esc(title)}</h2>${headRight}</header>` : ''}
      <div class="sheet-body"></div>
    </section>
  </div>`);
  const sheet = wrap.querySelector('.sheet');
  const bodyEl = wrap.querySelector('.sheet-body');
  if (typeof body === 'string') bodyEl.innerHTML = body; else if (body) bodyEl.append(body);
  host.append(wrap);
  document.body.classList.add('sheet-open');
  // Hochfahren mit leichtem Nachfedern: etwas ueber das Ziel hinaus, dann zurueck. Der Ueberstand ist in px
  // fest, damit hohe und niedrige Blaetter gleich federn; unten haengt das Blatt dafuer ueber den Rand.
  let rise = null;
  if (enter) {
    sheet.classList.add('rising');
    wrap.classList.add('open');
    enter(sheet, wrap);
    void sheet.offsetWidth;
    sheet.classList.remove('rising');
  } else requestAnimationFrame(() => requestAnimationFrame(() => {
    wrap.classList.add('open');
    if (closed || still()) return;
    sheet.classList.add('rising');
    rise = sheet.animate([
      { transform: 'translateY(100%)', easing: 'cubic-bezier(.22, .8, .32, 1)' },
      { transform: 'translateY(-5px)', offset: 0.6, easing: 'cubic-bezier(.4, 0, .4, 1)' },
      { transform: 'translateY(0)' },
    ], { duration: 560 });
    const done = () => { rise = null; sheet.classList.remove('rising'); };
    rise.onfinish = done;
    rise.oncancel = done;
  }));
  // Laufendes Hochfahren an der aktuellen Stelle anhalten (Ziehen oder Schliessen uebernimmt von dort)
  const stopRise = () => {
    if (!rise) return;
    try { rise.commitStyles(); } catch (e) { /* egal */ }
    rise.cancel();
  };

  let closed = false;
  const api = {
    el: sheet, body: bodyEl, wrap,
    get closed() { return closed; },
    close(result) {
      if (closed) return;
      closed = true;
      stopRise();
      // Die Tastatur geht gleichzeitig zu: Das Blatt behaelt dabei Platz und Hoehe, sonst springt es mitten im Hinausfahren
      wrap.style.setProperty('--kb', getComputedStyle(document.documentElement).getPropertyValue('--kb'));
      dropFocus(sheet);
      void sheet.offsetWidth;
      wrap.classList.remove('open');
      wrap.querySelector('.sheet-backdrop').style.opacity = '';
      sheet.style.transform = '';
      const i = open.indexOf(api);
      if (i >= 0) open.splice(i, 1);
      setTimeout(() => {
        wrap.remove();
        if (!open.length) document.body.classList.remove('sheet-open');
        if (onClose) onClose(result);
      }, 300);
    },
  };
  wrap.querySelector('.sheet-backdrop').addEventListener('click', () => api.close());
  keepInside(wrap);
  enableDrag(sheet, bodyEl, () => api.close(), stopRise, wrap.querySelector('.sheet-backdrop'), underKb);
  open.push(api);
  return api;
}

function dropFocus(sheet) {
  if (document.activeElement && sheet.parentElement.contains(document.activeElement)) document.activeElement.blur();
}

/**
 * Die Seite dahinter steht still: Gibt es unter dem Finger nichts zu scrollen, reicht iOS das Wischen sonst an sie
 * weiter (overscroll-behavior gilt nur, wo es etwas zu scrollen gibt), und bei offener Tastatur rutscht alles nach oben.
 */
function keepInside(wrap) {
  let from = null, held = false;
  const scrolls = (n) => {
    for (; n && n !== wrap; n = n.parentElement) {
      if (n.scrollHeight - n.clientHeight > 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return true;
    }
    return false;
  };
  wrap.addEventListener('touchstart', (e) => {
    held = false;
    from = e.touches.length !== 1 || e.target.closest('input[type="range"]') || scrolls(e.target) ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  wrap.addEventListener('touchmove', (e) => {
    if (!from) return;
    if (!held) {
      const dx = Math.abs(e.touches[0].clientX - from.x), dy = Math.abs(e.touches[0].clientY - from.y);
      if (Math.max(dx, dy) < 3) return; // noch ein Tipp
      if (dx > dy) { from = null; return; }
      held = true;
    }
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
}

export const still = () => !Element.prototype.animate || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
// Gummiband: Nach oben gezogen gibt das Blatt immer weniger nach, hoechstens RUBBER px
const RUBBER = 36;
const rubber = (d) => RUBBER * (1 - 1 / (1 + d / (RUBBER * 2.2)));

/**
 * Ziehen: Nach unten folgt das Blatt dem Finger, nach oben gibt es mit Widerstand nach (Gummiband).
 * Der Hintergrund hellt beim Herunterziehen mit auf. Losgelassen faellt es zu (weit genug oder schnell)
 * oder federt an seinen Platz zurueck.
 */
function enableDrag(sheet, bodyEl, close, stopRise, backdrop, underKb) {
  let startY = 0, dy = 0, dragging = false, lastY = 0, lastT = 0, vel = 0, base = 0;
  let settleT = null;
  const start = (y) => {
    // Lief das Hochfahren oder Zurueckfedern noch, beginnt das Ziehen an der Stelle, an der das Blatt gerade steht
    const t = getComputedStyle(sheet).transform;
    try { base = t && t !== 'none' ? new DOMMatrix(t).m42 : 0; } catch (e) { base = 0; }
    stopRise();
    clearTimeout(settleT);
    sheet.classList.remove('settling');
    base = Math.max(0, base);
    startY = y - base; dy = base; lastY = y; lastT = performance.now(); vel = 0; dragging = true;
    sheet.classList.add('dragging');
    sheet.style.transform = `translateY(${base}px)`;
  };
  const move = (y) => {
    if (!dragging) return;
    const raw = y - startY;
    dy = raw >= 0 ? raw : -rubber(-raw);
    const now = performance.now();
    vel = (y - lastY) / Math.max(1, now - lastT);
    lastY = y; lastT = now;
    if (underKb && dy > 8) dropFocus(sheet);
    sheet.style.transform = `translateY(${dy}px)`;
    backdrop.style.opacity = String(Math.max(0.25, 1 - Math.max(0, dy) / Math.max(1, sheet.offsetHeight)));
  };
  const end = () => {
    if (!dragging) return;
    dragging = false;
    sheet.classList.remove('dragging');
    if (dy > 110 || (vel > 0.55 && dy > 20)) { close(); return; }
    // Zurueckfedern: mit etwas Schwung ueber den Platz hinaus und zurueck
    sheet.classList.add('settling');
    sheet.style.transform = '';
    backdrop.style.opacity = '';
    settleT = setTimeout(() => sheet.classList.remove('settling'), 560);
  };

  // Griff und Kopfzeile: immer ziehbar
  sheet.querySelectorAll('.sheet-grab, .sheet-head').forEach((h) => {
    let pid = null;
    h.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a, input, select, textarea')) return;
      pid = e.pointerId;
      try { h.setPointerCapture(pid); } catch (err) { /* egal */ }
      start(e.clientY);
    });
    h.addEventListener('pointermove', (e) => { if (e.pointerId === pid) move(e.clientY); });
    const up = (e) => { if (e.pointerId === pid) { pid = null; end(); } };
    h.addEventListener('pointerup', up);
    h.addEventListener('pointercancel', up);
  });

  // Inhalt: nur wenn ganz oben und nach unten gezogen wird
  let ty = null, bodyDrag = false;
  bodyEl.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || e.target.closest(underKb ? '.no-sheet-drag' : '.no-sheet-drag, input, textarea, select')) { ty = null; return; }
    ty = e.touches[0].clientY;
    bodyDrag = false;
  }, { passive: true });
  bodyEl.addEventListener('touchmove', (e) => {
    if (ty == null) return;
    const y = e.touches[0].clientY;
    if (!bodyDrag) {
      if (bodyEl.scrollTop <= 0 && y - ty > 6) { bodyDrag = true; start(ty); }
      else if (y - ty < -2 || bodyEl.scrollTop > 0) { ty = null; return; }
    }
    if (bodyDrag) { e.preventDefault(); move(y); }
  }, { passive: false });
  const tEnd = () => { if (bodyDrag) end(); ty = null; bodyDrag = false; };
  bodyEl.addEventListener('touchend', tEnd);
  bodyEl.addEventListener('touchcancel', tEnd);
}

/**
 * Bestaetigung: resolves true/false. cancel: null -> nur ein Knopf (Hinweis).
 * tone: 'good' -> gruener Knopf. alt: { label, value, icon } -> weiterer Knopf darunter, resolves value
 */
export function confirmSheet({ title, message = '', confirm = 'OK', cancel = $t('Abbrechen'), danger = false, tone = '', alt = null }) {
  return new Promise((resolve) => {
    const s = openSheet({
      body: `<div class="confirm">
        <h2>${esc(title)}</h2>
        ${message ? `<p>${esc(message)}</p>` : ''}
        <div class="stack-sm">
          <button class="btn ${danger ? 'btn-danger' : tone === 'good' ? 'btn-good' : ''}" data-r="1">${esc(confirm)}</button>
          ${alt ? `<button class="btn btn-secondary" data-r="alt">${alt.icon ? icon(alt.icon) : ''}${esc(alt.label)}</button>` : ''}
          ${cancel ? `<button class="btn btn-secondary" data-r="0">${esc(cancel)}</button>` : ''}
        </div></div>`,
      onClose: (r) => resolve(r === undefined ? false : r),
    });
    s.body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-r]');
      if (b) s.close(b.dataset.r === 'alt' ? alt.value : b.dataset.r === '1');
    });
  });
}

/** Auswahlmenue: actions [{label, value, icon, danger}] -> resolves value | null */
export function actionSheet({ title = '', actions }) {
  return new Promise((resolve) => {
    const s = openSheet({
      body: `${title ? `<p class="action-title">${esc(title)}</p>` : ''}
        <div class="list action-list">
          ${actions.map((a, i) => `<button class="row ${a.danger ? 'danger' : ''}" data-i="${i}">${a.icon ? icon(a.icon) : ''}<span>${esc(a.label)}</span></button>`).join('')}
        </div>
        <button class="btn btn-secondary mt-12" data-i="-1">${$t('Abbrechen')}</button>`,
      onClose: (r) => resolve(r === undefined ? null : r),
    });
    s.body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const i = Number(b.dataset.i);
      s.close(i >= 0 ? actions[i].value : null);
    });
  });
}
