// Suche ueber alles: auf Start nach unten ziehen oder auf die Lupe tippen. Findet Uebungen, Vorlagen, Workouts aus dem
// Verlauf (Name, Notiz, Datum) und Einstellungen. Rechtschreibung verzeiht sie wie die Uebungssuche (exercise-search.js).
//
// Beim Ziehen kommt die Lupe von oben herein, und um sie schliesst sich ein Ring. Ist er zu, fuellt sich die Scheibe:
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

/** Aus der runden Lupe (from: ihr Rechteck) wird das Suchfeld, danach oeffnet sich das Blatt von ihm aus nach unten */
function grow(sheet, wrap, from) {
  const ease = 'cubic-bezier(.3, .9, .25, 1)', back = wrap.querySelector('.sheet-backdrop');
  if (still() || !from) {
    [back, sheet].forEach((n) => n.animate && n.animate([{ opacity: 0 }, { opacity: 1 }], 180));
    return;
  }
  const f = sheet.querySelector('.search').getBoundingClientRect(), g = sheet.querySelector('.search > svg').getBoundingClientRect(), s = sheet.getBoundingClientRect();
  const R = parseFloat(getComputedStyle(sheet.querySelector('.search .input')).borderTopLeftRadius) || 16, rad = from.width / 2;
  const fly = el(`<div class="ps-fly" aria-hidden="true" style="left:${f.left}px;top:${f.top}px;width:${f.width}px;height:${f.height}px"><i></i>${icon('search')}</div>`);
  const lens = fly.querySelector('svg'), mid = (r) => [r.left + r.width / 2, r.top + r.height / 2];
  const [fx, fy] = mid(from), [cx, cy] = mid(f), [gx, gy] = mid(g);
  Object.assign(lens.style, { left: `${gx - f.left}px`, top: `${gy - f.top}px` });
  wrap.append(fly);
  const o = { duration: 460, easing: ease };
  fly.animate([
    { transform: `translate(${fx - cx}px, ${fy - cy}px)`, clipPath: `inset(calc(50% - ${rad}px) calc(50% - ${rad}px) round ${rad}px)` },
    { transform: 'none', clipPath: `inset(0px 0px round ${R}px)` }], o);
  lens.animate([{ transform: `translate(-50%, -50%) translate(${cx - gx}px, ${cy - gy}px) scale(1.15)` }, { transform: 'translate(-50%, -50%)' }], o);
  fly.querySelector('i').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 60, easing: 'ease-out', fill: 'both' });
  back.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320 });
  // Das Blatt: erst nur so gross wie das Feld, dann nach allen Seiten auf, vor allem nach unten
  const open = { duration: 480, delay: 210, easing: ease, fill: 'backwards' };
  sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 130, delay: 210, fill: 'backwards' });
  sheet.animate([
    { clipPath: `inset(${f.top - s.top}px ${s.right - f.right}px calc(100% - ${f.bottom - s.top}px) ${f.left - s.left}px round ${R}px)` },
    { clipPath: 'inset(-40px -20px 0px -20px round 50px)' }], open);
  sheet.querySelector('[data-hits]').animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 320, easing: ease, fill: 'backwards' });
  fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, delay: 460, fill: 'both' }).onfinish = () => fly.remove();
}

/** from: Rechteck des Knopfs oder der gezogenen Lupe, aus der das Suchfeld entsteht */
export function openSearchAll(from = null) {
  const all = new Set(); // Abschnitte, die ganz gezeigt werden
  let q = '';
  const s = openSheet({
    label: $t('Suche'), full: true, cls: 'sa-sheet', enter: (sheet, wrap) => grow(sheet, wrap, from),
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
  inp.focus({ preventScroll: true }); // gleich aus der Geste heraus, sonst zeigt iOS keine Tastatur
  return s;
}

const PULL = 140;     // so weit ziehen (Finger), dann ist der Ring zu und Loslassen oeffnet die Suche
const FOLLOW_MS = 38; // so schnell folgt die Lupe dem Finger: kurz genug, um an ihm zu kleben, lang genug, um Spruenge zu glaetten
const BACK_MS = 75;   // und so schnell laeuft sie zurueck
const clamp1 = (x) => Math.max(0, Math.min(1, x));

/** Auf Start ganz oben nach unten ziehen oeffnet die Suche. blocked(): gerade etwas anderes, z. B. Kacheln schieben */
export function bindPullSearch(root, blocked = () => false) {
  let start = null, far = 0;
  let disc = null, ring = null, now = 0, goal = 0, tau = FOLLOW_MS, raf = 0, last = 0;

  const paint = () => {
    const p = Math.min(1, now), more = Math.max(0, now - 1); // ueber das Ziel hinaus nur noch gebremst
    disc.style.transform = `translate3d(-50%, ${(p * 122 + 26 * Math.tanh(more * 1.4)).toFixed(2)}px, 0) scale(${(0.72 + p * 0.28).toFixed(4)})`;
    disc.style.opacity = clamp1(now / 0.22).toFixed(3);
    ring.style.strokeDashoffset = (1 - clamp1((now - 0.16) / 0.84)).toFixed(4);
  };
  const clear = () => { cancelAnimationFrame(raf); raf = 0; if (disc) disc.remove(); disc = null; now = goal = 0; };
  const frame = (t) => {
    const dt = last ? Math.min(50, t - last) : 16;
    last = t;
    now += (goal - now) * (1 - Math.exp(-dt / tau));
    if (!start && goal === 0 && now < 0.012) { clear(); return; }
    paint();
    raf = Math.abs(goal - now) < 0.0004 ? 0 : requestAnimationFrame(frame);
  };
  const run = (to, ms) => { goal = to; tau = ms; if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  const drop = () => { start = null; far = 0; if (disc) { disc.classList.remove('ready'); run(0, BACK_MS); } };

  const onStart = (e) => {
    drop();
    if (e.touches.length !== 1 || window.scrollY > 0 || blocked() || document.querySelector('.sheet-wrap, .guide')) return;
    const t = e.touches[0];
    if (t.clientX < 24) return; // der linke Rand gehoert dem Zurueckwischen
    start = { x: t.clientX, y: t.clientY, on: false };
  };
  const onMove = (e) => {
    if (!start) return;
    const t = e.touches[0], dy = t.clientY - start.y, dx = Math.abs(t.clientX - start.x);
    if (e.touches.length !== 1 || blocked() || window.scrollY > 0 || (!start.on && (dy < -6 || dx > Math.max(12, dy)))) { drop(); return; }
    if (!start.on) {
      if (dy < 10) return;
      start.on = true;
      if (!disc) {
        disc = el(`<div class="pull-search" aria-hidden="true"><svg class="ps-ring" viewBox="0 0 56 56"><circle cx="28" cy="28" r="25.5"/><circle class="on" cx="28" cy="28" r="25.5" pathLength="1"/></svg><i></i>${icon('search')}</div>`);
        ring = disc.querySelector('.on');
        document.body.append(disc);
      }
    }
    far = dy;
    disc.classList.toggle('ready', dy >= PULL);
    run(Math.max(0, dy - 10) / (PULL - 10), FOLLOW_MS);
  };
  const onEnd = (e) => {
    const go = disc && start && start.on && far >= PULL && e.type === 'touchend';
    if (!go) { drop(); return; }
    const from = disc.getBoundingClientRect();
    start = null; far = 0;
    clear();
    openSearchAll(from);
  };
  const own = [['touchstart', onStart], ['touchmove', onMove], ['touchend', onEnd], ['touchcancel', onEnd]];
  own.forEach(([t, f]) => root.addEventListener(t, f, { passive: true }));
  return () => { own.forEach(([t, f]) => root.removeEventListener(t, f)); start = null; clear(); };
}
