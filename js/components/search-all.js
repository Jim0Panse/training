// Suche ueber alles: auf Start nach unten ziehen oder auf die Lupe tippen. Findet Uebungen, Vorlagen, Workouts aus dem
// Verlauf (Name, Notiz, Datum) und Einstellungen. Rechtschreibung verzeiht sie wie die Uebungssuche (exercise-search.js).
//
// Beim Ziehen waechst die Lupe in der Luecke ueber der Begruessung, und um sie schliesst sich ein Ring. Ist er zu, nimmt die Lupe seine Farbe an:
// Loslassen oeffnet die Suche. Die Scheibe wird dann selbst zum Suchfeld (grow), und darunter klappt das Blatt auf.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet, still } from './sheet.js';
import { filterExercises, exerciseMeta, findIn } from '../lib/exercise-search.js';
import { SETTINGS_INDEX, openSettingsAt } from '../views/settings.js';
import { sessionWorkSets } from '../lib/stats.js';
import { fmtDateFull, fmtDateShort, fmtMonthYear } from '../lib/format.js';
import { el, esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';

const MAX = 6;

/** Tippfehler erst verzeihen, wenn es nirgends einen genauen Treffer gibt: „Bank“ soll nicht auch „Backup“ finden */
function sections(q, typos = false) {
  const names = (items) => (items || []).map((it) => (db.exercise(it.exerciseId) || {}).name).filter(Boolean).join(', ');
  const list = [
    { key: 'ex', title: $t('Übungen'), icon: 'dumbbell', rows: filterExercises({ q, typos }).map((ex) => ({ href: `#/uebung/${ex.id}`, title: ex.name, sub: exerciseMeta(ex) })) },
    { key: 'tpl', title: $t('Vorlagen'), icon: 'layers', rows: findIn(db.state.templates, q, (t) => t.name, typos).map((t) => ({ href: `#/workouts/${t.id}`, title: t.name, sub: names(t.items) })) },
    { key: 'done', title: $t('Workouts'), icon: 'calendar', rows: findIn([...db.doneSessions()].reverse(), q, (s) => { const d = new Date(s.startedAt); return `${s.name} ${s.note || ''} ${fmtDateFull(d)} ${fmtMonthYear(d)}`; }, typos)
      .map((s) => ({ href: `#/verlauf/${s.id}`, title: s.name, sub: `${fmtDateShort(new Date(s.startedAt))} ${new Date(s.startedAt).getFullYear()}\u2003${sessionWorkSets(s)} ${sessionWorkSets(s) === 1 ? $t('Satz##Anzahl') : $t('Sätze##Anzahl')}` })) },
    { key: 'set', title: $t('Einstellungen'), icon: 'gear', rows: findIn(SETTINGS_INDEX, q, (x) => `${x.title} ${x.words || ''}`, typos).map((x) => ({ href: x.href, at: x.at, title: x.title })) },
  ].filter((s) => s.rows.length);
  return list.length || typos ? list : sections(q, true);
}

/**
 * Aus der runden Scheibe (from: ihr Rechteck) wird das Suchfeld, danach oeffnet sich das Blatt von ihm aus nach unten.
 * Ring und Lupe (disc) verblassen gleich zu Beginn, sonst staenden sie kurz mitten im Blatt. Kein Farbton dazwischen: Eine
 * orange gefuellte Scheibe blitzte auf dem Weg als oranger Balken auf (vom Nutzer gestrichen).
 */
function grow(sheet, wrap, from, disc) {
  const ease = 'cubic-bezier(.3, .9, .25, 1)', back = wrap.querySelector('.sheet-backdrop');
  if (still()) {
    [back, sheet].forEach((n) => n.animate && n.animate([{ opacity: 0 }, { opacity: 1 }], 180));
    return;
  }
  const f = sheet.querySelector('.search').getBoundingClientRect(), s = sheet.getBoundingClientRect();
  const R = parseFloat(getComputedStyle(sheet.querySelector('.search .input')).borderTopLeftRadius) || 16, rad = from.width / 2;
  const fly = el(`<div class="ps-fly" aria-hidden="true" style="left:${f.left}px;top:${f.top}px;width:${f.width}px;height:${f.height}px"></div>`);
  disc.removeAttribute('style');
  fly.append(disc);
  const mid = (r) => [r.left + r.width / 2, r.top + r.height / 2];
  const [fx, fy] = mid(from), [cx, cy] = mid(f);
  wrap.append(fly);
  const o = { duration: 460, easing: ease };
  fly.animate([
    { transform: `translate(${fx - cx}px, ${fy - cy}px)`, clipPath: `inset(calc(50% - ${rad}px) calc(50% - ${rad}px) round ${rad}px)` },
    { transform: 'none', clipPath: `inset(0px 0px round ${R}px)` }], o);
  disc.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, easing: 'ease-out', fill: 'both' });
  back.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320 });
  // Das Blatt: erst nur so gross wie das Feld, dann nach allen Seiten auf, vor allem nach unten
  const open = { duration: 480, delay: 210, easing: ease, fill: 'backwards' };
  sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 130, delay: 210, fill: 'backwards' });
  sheet.animate([
    { clipPath: `inset(${f.top - s.top}px ${s.right - f.right}px calc(100% - ${f.bottom - s.top}px) ${f.left - s.left}px round ${R}px)` },
    { clipPath: 'inset(-40px -20px 0px -20px round 50px)' }], open);
  sheet.querySelector('[data-hits]').animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 320, easing: ease, fill: 'backwards' });
  fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: 330, fill: 'both' }).onfinish = () => fly.remove();
}

/** Das Feld kommt erst noch von unten herein, und iOS schoebe die Seite zu ihm hin: Bis es da ist, haelt ein unsichtbares
 *  den Fokus. Was man bis dahin tippt, wandert mit. */
function focusLater(s, inp) {
  const stand = el('<input class="focus-stand" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" aria-hidden="true">');
  s.wrap.append(stand);
  stand.focus({ preventScroll: true });
  setTimeout(() => {
    if (!s.closed && document.activeElement === stand) {
      inp.focus({ preventScroll: true });
      if (stand.value) { inp.value = stand.value; inp.dispatchEvent(new Event('input')); }
    }
    stand.remove();
  }, still() ? 60 : 620);
}

/** from: Rechteck der gezogenen Scheibe (disc), aus der das Suchfeld entsteht. Ohne (Tipp auf die Lupe) faehrt das Blatt von unten herein */
export function openSearchAll(from = null, disc = null) {
  const all = new Set(); // Abschnitte, die ganz gezeigt werden
  let q = '';
  const s = openSheet({
    label: $t('Suche'), full: true, underKb: true, cls: 'sa-sheet', enter: from && ((sheet, wrap) => grow(sheet, wrap, from, disc)),
    body: `<label class="search">${icon('search')}<input class="input" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${$t('Alles durchsuchen')}" aria-label="${$t('Alles durchsuchen')}">
        <button class="search-clear hidden" type="button" aria-label="${$t('Suche leeren')}">${icon('close')}</button></label>
      <div data-hits aria-live="polite"></div>`,
  });
  const inp = s.body.querySelector('input'), hits = s.body.querySelector('[data-hits]'), clear = s.body.querySelector('.search-clear');
  const draw = () => {
    clear.classList.toggle('hidden', !q);
    if (!q.trim()) { hits.innerHTML = `<p class="sa-hint">${$t('Übungen, Vorlagen, Workouts und Einstellungen. Workouts findest du auch über das Datum, z. B. „März“.')}</p>`; return; }
    const list = sections(q);
    hits.innerHTML = list.length ? list.map((x) => `<h3 class="section-title">${x.title} <span class="count">${x.rows.length}</span></h3><div class="list">
      ${x.rows.slice(0, all.has(x.key) ? 100 : MAX).map((r) => `<button class="row" type="button" data-go="${esc(r.href)}" ${r.at ? `data-at="${esc(r.at)}"` : ''}><span class="icon-disc sm">${icon(x.icon)}</span>
        <span class="grow"><span class="row-title ellipsis">${esc(r.title)}</span>${r.sub ? `<span class="row-sub ellipsis">${esc(r.sub)}</span>` : ''}</span>${icon('chevronRight', 'chev')}</button>`).join('')}
      ${!all.has(x.key) && x.rows.length > MAX ? `<button class="row pick-create" type="button" data-all="${x.key}">${icon('chevronDown')}<span class="grow">${$t('Mehr anzeigen')}</span></button>` : ''}</div>`).join('')
      : `<div class="empty"><strong>${$t('Nichts gefunden')}</strong></div>`;
  };
  inp.addEventListener('input', () => { q = inp.value; all.clear(); draw(); });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
  clear.addEventListener('click', () => { inp.value = q = ''; draw(); inp.focus(); });
  on(s.body, 'click', '[data-all]', (e, b) => { all.add(b.dataset.all); draw(); });
  on(s.body, 'click', '[data-go]', (e, b) => { s.close(); if (b.dataset.at) openSettingsAt(b.dataset.at); else navigate(b.dataset.go); });
  draw();
  // Der Fokus muss gleich aus der Geste kommen, sonst zeigt iOS keine Tastatur
  if (from) inp.focus({ preventScroll: true }); else focusLater(s, inp);
  return s;
}

const PULL = 200;     // so weit ueber den Anfang hinaus ziehen (Finger), dann ist der Ring zu
const SHOW = 60;      // vorher zeigt sich nichts: ein wenig zu weit gescrollt ist noch kein Ziehen
const HOLD_MS = 110;  // so lange muss der Finger dort bleiben, sonst reichte ein schneller Wisch nach oben
const FOLLOW_MS = 38; // so schnell folgt der Ring dem Finger: kurz genug, um an ihm zu kleben, lang genug, um Spruenge zu glaetten
const BACK_MS = 75;   // und so schnell laeuft er zurueck
const SIZE = 56, GAP = 6; // Scheibe und ihr Abstand nach oben und unten
const clamp1 = (x) => Math.max(0, Math.min(1, x));

/**
 * Auf Start ganz oben nach unten ziehen oeffnet die Suche. blocked(): gerade etwas anderes, z. B. Kacheln schieben.
 * Die Scheibe steht immer in der Luecke zwischen Statusleiste und head, die beim Ziehen entsteht, und waechst mit ihr:
 * So verdeckt sie nie etwas. Die Luecke oeffnet iOS selbst (dort wird scrollY negativ); wo es das nicht gibt, schiebt
 * die App den Inhalt. Der Finger darf zwischendurch zurueck und die Seite sogar scrollen: Gezaehlt wird immer ab der
 * Stelle, an der der Anfang der Seite wieder erreicht ist (zero).
 */
export function bindPullSearch(root, head, blocked = () => false) {
  const bounces = !!(window.CSS && CSS.supports('-webkit-touch-callout', 'none')); // iOS
  let g = null; // laufende Geste: { x, y, zero, on, over, since, ready }
  let disc = null, ring = null, top = 0, safe = 0, pos = 0, raf = 0, last = 0;

  const own = (px) => { if (!bounces) root.style.transform = px > 0.5 ? `translateY(${px.toFixed(2)}px)` : ''; };
  const clear = () => { cancelAnimationFrame(raf); raf = 0; if (disc) disc.remove(); disc = null; pos = 0; own(0); };
  const frame = (t) => {
    const goal = g ? g.over : 0, dt = last ? Math.min(50, t - last) : 16;
    last = t;
    pos += (goal - pos) * (1 - Math.exp(-dt / (g ? FOLLOW_MS : BACK_MS)));
    const pulled = bounces ? Math.max(0, -window.scrollY) : 800 * (1 - 1 / (pos * 0.55 / 800 + 1));
    own(pulled);
    const p = clamp1((pos - SHOW) / (PULL - SHOW)), room = top + pulled - safe - 2 * GAP;
    if (!g && (pos < 1 || (bounces && room < 12))) { clear(); return; }
    if (g) {
      if (g.over >= PULL) { g.since = g.since || t; if (t - g.since >= HOLD_MS) g.ready = true; } else { g.since = 0; if (g.over < PULL - 16) g.ready = false; }
    }
    disc.classList.toggle('ready', !!(g && g.ready));
    disc.style.transform = `translate3d(-50%, ${(GAP + room / 2 - SIZE / 2).toFixed(2)}px, 0) scale(${clamp1(room / SIZE).toFixed(4)})`;
    disc.style.opacity = (clamp1(p / 0.18) * clamp1((room - 12) / 20)).toFixed(3);
    ring.style.strokeDashoffset = (1 - clamp1((p - 0.1) / 0.9)).toFixed(4);
    raf = requestAnimationFrame(frame);
  };
  const show = () => {
    if (!disc) {
      disc = el(`<div class="pull-search" aria-hidden="true"><svg class="ps-ring" viewBox="0 0 56 56"><circle cx="28" cy="28" r="25.5"/><circle class="on" cx="28" cy="28" r="25.5" pathLength="1"/></svg>${icon('search')}</div>`);
      ring = disc.querySelector('.on');
      document.body.append(disc);
      safe = parseFloat(getComputedStyle(disc).top) || 0;
    }
    if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
  };

  const onStart = (e) => {
    g = null;
    if (e.touches.length !== 1 || window.scrollY > 1 || blocked() || document.querySelector('.sheet-wrap, .guide')) return;
    const t = e.touches[0];
    if (t.clientX < 24) return; // der linke Rand gehoert dem Zurueckwischen
    if (!disc) top = Math.min(...[...head.children].map((n) => n.getBoundingClientRect().top)) + window.scrollY;
    g = { x: t.clientX, y: t.clientY, zero: t.clientY, on: false, over: 0, since: 0, ready: false };
  };
  const onMove = (e) => {
    if (!g) return;
    if (e.touches.length !== 1 || blocked()) { g = null; return; }
    const t = e.touches[0], y = t.clientY;
    if (!g.on) {
      const dx = Math.abs(t.clientX - g.x), dy = Math.abs(y - g.y);
      if (Math.max(dx, dy) < 8) return;
      if (dx > dy) { g = null; return; }
      g.on = true;
    }
    if (window.scrollY > 0) g.zero = y + window.scrollY;
    g.over = Math.max(0, y - g.zero);
    if (g.over > 10) show();
  };
  const onEnd = (e) => {
    const go = disc && g && g.ready && g.over >= PULL - 16 && e.type === 'touchend';
    g = null;
    if (!go) return; // frame() laeuft weiter und raeumt auf
    const from = disc.getBoundingClientRect(), d = disc;
    clear();
    openSearchAll(from, d);
  };
  const events = [['touchstart', onStart], ['touchmove', onMove], ['touchend', onEnd], ['touchcancel', onEnd]];
  events.forEach(([t, f]) => root.addEventListener(t, f, { passive: true }));
  return () => { events.forEach(([t, f]) => root.removeEventListener(t, f)); g = null; clear(); };
}
