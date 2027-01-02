// Uebungen-Tab: Suche, alle Filter hinter dem Symbol oben (components/exercise-filter.js), alphabetisch; Favoriten tragen einen Stern.
// Suche, Filter und „+“ bleiben beim Scrollen erreichbar: Die beiden Knoepfe kleben oben (.xd-acts), der
// Titel wandert hinaus, und die Suche rueckt an seine Stelle neben die Knoepfe. Beim Hochrollen macht sie
// ihnen Platz (.narrow), oben angekommen liegt unter der Reihe die Glasleiste (.docked). Gehalten wird
// alles von position: sticky, also vom Scrollen selbst; hier kommen nur die Zustaende dazu.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { noFilters, filterCount, filterSummary, filterBtnHTML, openFilters, hasFav, hasDone } from '../components/exercise-filter.js';
import { CATEGORIES } from '../data/exercises.js';
import { filterExercises, firstLetter, isNew, newMark } from '../lib/exercise-search.js';
import { on, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { prefill } from './exercise-edit.js';
import { adHTML, bindAds } from '../components/ad.js';

// Bleibt beim Zurueckkehren aus dem Detail erhalten
const ui = { q: '', ...noFilters() };
const resetFilters = () => Object.assign(ui, noFilters());

const rowHTML = (ex) => `<a class="row" href="#/uebung/${esc(ex.id)}">
    <span class="grow"><span class="row-title ellipsis">${esc(ex.name)}</span><span class="row-sub ellipsis">${esc(CATEGORIES[ex.category] || '')}</span></span>
    ${ex.fav ? `<span class="fav-mark" role="img" aria-label="${$t('Favorit')}">${icon('star')}</span>` : ''}${ex.archived ? '<span class="chip-sm">' + $t('Archiviert') + '</span>' : ''}${newMark(ex)}${icon('chevronRight', 'chev')}
  </a>`;

function listHTML() {
  const list = filterExercises(ui);
  const n = filterCount(ui), sum = filterSummary(ui);
  const reset = n ? `<button class="link-btn inline" type="button" data-reset>${$t('Filter löschen')}</button>` : '';
  if (!list.length) {
    return `<div class="empty"><strong>${$t('Keine Übung gefunden')}</strong>${ui.q ? $t('Lege sie einfach neu an.') : $t('Ändere die Filter oder lege eine neue Übung an.')}
      ${n && !ui.q ? `<div class="mt-8">${reset}</div>` : ''}
      <button class="btn btn-card mt-16" data-new>${icon('plus')}${ui.q ? $t`„${esc(ui.q)}“ anlegen` : $t('Neue Übung')}</button></div>`;
  }
  const count = `<p class="list-count">${list.length} ${list.length === 1 ? $t('Übung##Anzahl') : $t('Übungen##Anzahl')}${sum ? `\u2003${esc(sum)}${reset}` : ''}</p>`;
  // In Erprobung: Anzeige zum Filter „Widerstandsband“
  const ad = ui.equip.length === 1 && ui.equip[0] === 'band' ? adHTML('list', 'ad-list') : '';
  if (ui.q) return `${count}<div class="list">${list.map(rowHTML).join('')}</div>`;
  const groups = new Map();
  list.forEach((ex) => {
    const l = firstLetter(ex.name);
    if (!groups.has(l)) groups.set(l, []);
    groups.get(l).push(ex);
  });
  const fresh = n ? [] : list.filter(isNew); // zum Ausprobieren gesammelt obenan, im Alphabet stehen sie trotzdem
  const top = fresh.length ? `<div class="letter">${$t('Neu hinzugefügt')} (${fresh.length})</div><div class="list">${fresh.map(rowHTML).join('')}</div>` : '';
  return count + ad + top + [...groups].map(([l, items]) => `<div class="letter">${l}</div><div class="list">${items.map(rowHTML).join('')}</div>`).join('');
}

export function render(root) {
  if (!db.state.exercises.some((e) => e.archived)) ui.archived = false;
  if (!hasFav()) ui.fav = false;
  if (!hasDone()) ui.done = false;
  root.classList.add('xd-view');
  root.innerHTML = `
    <div class="xd-acts"><span class="contents" id="ex-filter">${filterBtnHTML(ui)}</span><a class="icon-btn" href="#/neue-uebung" aria-label="${$t('Neue Übung')}">${icon('plus')}</a></div>
    <header class="xd-head">
      <div class="xd-glass" aria-hidden="true"></div>
      <h1 class="title-xl xd-title">${$t('Übungen')}</h1>
      <label class="search">${icon('search')}
        <input class="input" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${$t('Übung suchen')}" value="${esc(ui.q)}" aria-label="${$t('Übung suchen')}">
        <button class="search-clear ${ui.q ? '' : 'hidden'}" type="button" aria-label="${$t('Suche leeren')}">${icon('close')}</button>
      </label>
    </header>
    <div id="ex-list">${listHTML()}</div>`;

  const input = root.querySelector('.search input');
  const clearBtn = root.querySelector('.search-clear');
  const listEl = root.querySelector('#ex-list');
  const filterEl = root.querySelector('#ex-filter');
  const refreshList = () => { listEl.innerHTML = listHTML(); };
  const refreshAll = () => { filterEl.innerHTML = filterBtnHTML(ui); refreshList(); };

  // Andocken. way: so weit rollt die Suche, bis sie neben den Knoepfen steht (die Hoehe des Titels)
  const way = parseFloat(getComputedStyle(root).getPropertyValue('--xd-way')) || 58;
  let narrow = false;
  const onScroll = () => {
    const y = 'peek' in root.dataset ? 0 : window.scrollY; // beim Wischen zwischen den Menues liegt die Seite noch daneben, ganz oben
    const p = Math.max(0, Math.min(1, y / way));
    narrow = y > (narrow ? 3 : 8); // etwas Spiel, damit sie auf der Kante nicht hin und her springt
    root.style.setProperty('--xd-p', p.toFixed(3));
    root.classList.toggle('narrow', narrow);
    root.classList.toggle('docked', y >= way - 1);
  };
  // Neue Treffer von oben zeigen; angedockt bleibt die Leiste dabei stehen
  const toTop = () => { if (window.scrollY > way) window.scrollTo(0, way); };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  // Erst nach dem Zeichnen bewegen: Beim Zurueckkehren steht die Leiste gleich fertig da
  root.addEventListener('shown', onScroll); // jetzt die gezeigte Seite (router.js)
  const ready = setTimeout(() => {
    onScroll();
    root.getBoundingClientRect(); // Zustand erst ohne Bewegung uebernehmen
    root.classList.add('xd-ready');
  }, 120);

  const offs = [
    on(root, 'input', '.search input', () => {
      ui.q = input.value;
      clearBtn.classList.toggle('hidden', !ui.q);
      refreshList();
      toTop();
    }),
    on(root, 'keydown', '.search input', (e) => { if (e.key === 'Enter') input.blur(); }),
    on(root, 'click', '.search-clear', () => {
      ui.q = ''; input.value = ''; clearBtn.classList.add('hidden'); refreshList(); toTop(); input.focus();
    }),

    on(root, 'click', '[data-filter]', () => openFilters(ui, () => { refreshAll(); toTop(); }, { archive: true })),
    on(root, 'click', '[data-reset]', () => { resetFilters(); refreshAll(); toTop(); }),
    on(root, 'click', '[data-new]', () => { prefill.name = ui.q.trim(); navigate('#/neue-uebung'); }),
    bindAds(root),
    db.subscribe(refreshAll),
  ];
  // Bei offener Tastatur steht die Seite still: iOS verschoebe beim Wischen nicht nur die Liste, sondern den ganzen
  // sichtbaren Ausschnitt; die Suche rutschte oben hinaus und die Tab-Leiste kaeme mit hoch. Das erste Wischen
  // schliesst darum nur die Tastatur, danach scrollt die Liste wie immer.
  let hold = null; // Beginn einer Beruehrung bei offener Tastatur: { x, y }
  const onStart = (e) => { hold = document.activeElement === input && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; };
  const onMove = (e) => {
    if (!hold) return;
    const dx = Math.abs(e.touches[0].clientX - hold.x), dy = Math.abs(e.touches[0].clientY - hold.y);
    if (e.target === input && dx > dy) return; // im Feld: Einfuegemarke und langer Text
    if (e.cancelable) e.preventDefault();
    if (dy > 8 && dy > dx) input.blur();
  };
  root.addEventListener('touchstart', onStart, { passive: true });
  root.addEventListener('touchmove', onMove, { passive: false });

  return () => {
    offs.forEach((f) => f());
    root.removeEventListener('touchstart', onStart);
    root.removeEventListener('touchmove', onMove);
    clearTimeout(ready);
    root.removeEventListener('shown', onScroll);
    window.removeEventListener('scroll', onScroll);
    root.style.removeProperty('--xd-p');
  };
}
