// Suche ueber alles: auf Start nach unten ziehen oder auf die Lupe tippen. Findet Uebungen, Vorlagen, Workouts aus dem
// Verlauf (Name, Notiz, Datum) und Einstellungen. Rechtschreibung verzeiht sie wie die Uebungssuche (exercise-search.js).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet } from './sheet.js';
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

export function openSearchAll() {
  const all = new Set(); // Abschnitte, die ganz gezeigt werden
  let q = '';
  const s = openSheet({
    title: $t('Suche'), full: true, cls: 'sa-sheet',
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

const PULL = 84; // so weit ziehen (Finger), dann oeffnet Loslassen die Suche
/** Auf Start ganz oben nach unten ziehen oeffnet die Suche. blocked(): gerade etwas anderes, z. B. Kacheln schieben */
export function bindPullSearch(root, blocked = () => false) {
  let start = null, pill = null, far = 0;
  const drop = () => { if (pill) { const p = pill; pill = null; p.classList.add('back'); p.style.transform = ''; p.style.opacity = '0'; setTimeout(() => p.remove(), 220); } start = null; far = 0; };
  const onStart = (e) => {
    drop();
    if (e.touches.length !== 1 || window.scrollY > 0 || blocked() || document.querySelector('.sheet-wrap, .guide')) return;
    const t = e.touches[0];
    if (t.clientX < 24) return; // der linke Rand gehoert dem Zurueckwischen
    start = { x: t.clientX, y: t.clientY };
  };
  const onMove = (e) => {
    if (!start) return;
    const t = e.touches[0], dy = t.clientY - start.y, dx = Math.abs(t.clientX - start.x);
    if (e.touches.length !== 1 || blocked() || window.scrollY > 0 || (!pill && (dy < -6 || dx > Math.max(12, dy)))) { drop(); return; }
    if (dy < 14) { if (!pill) return; } else if (!pill) { pill = el(`<div class="pull-search" aria-hidden="true">${icon('search')}</div>`); document.body.append(pill); }
    far = dy;
    const p = Math.max(0, Math.min(1, dy / PULL));
    pill.style.transform = `translate(-50%, ${Math.round(p * 64)}px) scale(${0.6 + p * 0.4})`;
    pill.style.opacity = String(p);
    pill.classList.toggle('ready', dy >= PULL);
  };
  const onEnd = (e) => { const go = pill && far >= PULL && e.type === 'touchend'; drop(); if (go) openSearchAll(); };
  const own = [['touchstart', onStart], ['touchmove', onMove], ['touchend', onEnd], ['touchcancel', onEnd]];
  own.forEach(([t, f]) => root.addEventListener(t, f, { passive: true }));
  return () => { own.forEach(([t, f]) => root.removeEventListener(t, f)); drop(); };
}
