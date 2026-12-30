// Hauptsport oder eine weitere Sportart (#/sport/:id): Sportart (Vorlage oder eigene, ueber „Anpassen“), feste Trainingszeiten, beanspruchte
// Muskeln, Belastung, ob er in der Muskelübersicht mitzaehlt, und die eingetragenen Trainings.
// Jede Aenderung gilt sofort (wie in den Einstellungen). Daten und Rechnungen: lib/sport.js.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { openSheet, confirmSheet, actionSheet } from '../components/sheet.js';
import { bodyMapHTML, applyClasses } from '../components/body-map.js';
import { openMusclePicker, pickMuscle, pickHint } from '../components/muscle-picker.js';
import { MUSCLES, MUSCLE, muscleName } from '../data/muscles.js';
import { SPORT_PRESETS } from '../data/sports.js';
import {
  sport, sports, sportId, sportById, sportOf, slotById, entryOn, makeMain, removeSport, sportLog, saveSport, addSlots, removeSlot, logSport, removeSportEntry, restoreSportEntry, doneEntries, quoteBetween,
  sportLoad, defaultMin, slotMin, toMin, fromMin, entryStart, entryEnd, WEEKDAYS, WEEKDAYS_SHORT, INTENSITY, DEFAULT_MIN,
  customSports, presetOf, sportIcon, sportKey, chooseSport, addCustomSport, removeCustomSport, SPORT_ICONS,
  updateSlot, slotOf, slotTitle, slotIntensity, slotMuscles, ownMuscles, intensityLabel, weekdayIdx, eventWords,
} from '../lib/sport.js';
import { fmtDateShort, fmtRelDay, fmtTimeSpan, fmtSpan, fmtNum, dateKey, fromKey, addDays, startOfMonth, startOfDay, startOfWeek } from '../lib/format.js';
import { eventsListHTML } from '../components/plan-parts.js';
import { openEventSheet } from '../components/event-sheet.js';
import { on, esc, toast } from '../lib/dom.js';
import { undoBar } from '../components/undo.js';
import { sportTimers } from './timer.js';
import { sportMove } from '../data/sport-moves.js';
import { icon } from '../lib/icons.js';
import { trial } from '../lib/trial.js';
import { navigate, goBack } from '../router.js';

const LOG_ROWS = 8;
let lastSlot = { start: '19:00', end: '21:00' }; // Vorschlag fuer die naechste Trainingszeit

/** Kennzahlen oben: diesen Monat, Quote der letzten 4 Wochen, zuletzt */
function statsHTML(sp) {
  const now = new Date();
  const month = doneEntries(startOfMonth(now).getTime(), Infinity, sp).length;
  const from = addDays(startOfDay(now), -27);
  const q = quoteBetween(from, addDays(startOfDay(now), 1), now, sp);
  const quote = q.planned ? `${Math.round((q.attended / q.planned) * 100)}<small>%</small>` : '–';
  const last = doneEntries(-Infinity, Infinity, sp).slice(-1)[0];
  return `<div class="stat-row">
    <div class="card stat-mini"><div class="v">${month}</div><div class="l">${$t('diesen Monat')}</div></div>
    <div class="card stat-mini"><div class="v">${quote}</div><div class="l">${$t('Quote 4 Wochen')}</div></div>
    <div class="card stat-mini"><div class="v sm">${last ? esc(fmtRelDay(fromKey(last.date), now)) : '–'}</div><div class="l">${$t('zuletzt##Sport')}</div></div>
  </div>`;
}

/** Zugeklappt: Belastung und Hauptmuskeln in einer Zeile */
const bodySub = (sp) => [intensityLabel(sp.intensity), (sp.primary || []).map(muscleName).join(', ') || $t('Noch keine Muskeln gewählt')].join('\u2003');

/** Zweite Zeile einer Einheit: Zeit, Ort, Schwerpunkt, eigene Belastung */
function slotSub(s, sp) {
  const parts = [fmtSpan(s.start, s.end).replace(' Uhr', '')]; // Wochentag steht schon im Kaestchen links
  if ((s.place || '').trim()) parts.push(s.place.trim());
  if ((s.focus || '').trim()) parts.push(s.focus.trim());
  parts.push(intensityLabel(slotIntensity(s, sp)));
  return parts.join('\u2003');
}

export function slotsHTML(sp, hint = true) {
  const list = sp.schedule || [];
  const rows = list.map((s) => `<button class="row slot-row" type="button" data-slot="${esc(s.id)}">
      <span class="slot-day">${esc(WEEKDAYS_SHORT[s.day])}</span>
      <span class="grow"><span class="row-title">${esc(slotTitle(s))}</span><span class="row-sub">${esc(slotSub(s, sp))}</span></span>
      ${icon('chevronRight', 'chev')}
    </button>`).join('');
  return `<div class="list">${rows}
      <button class="row add-row" type="button" data-slot-add>${icon('plus')}<span class="grow">${$t('Trainingszeit hinzufügen')}</span></button>
    </div>
    ${hint ? `<p class="field-hint set-hint">${list.length
      ? $t('Tippe eine Einheit an, um sie zu benennen und Ort, Schwerpunkt, Belastung und Muskeln einzutragen.')
      : $t('Mit festen Zeiten fragt dich die Startseite an Trainingstagen, ob du da warst. Ohne Zeiten trägst du Trainings unten unter „Eingetragen“ nach.')}</p>` : ''}`;
}

export function logHTML(sp, max = LOG_ROWS, more = false) {
  const list = sportLog().filter((e) => sportOf(e) === sp).slice(-max).reverse();
  const rows = list.map((e) => {
    const d = fromKey(e.date);
    const done = e.status === 'done';
    const unit = (slotOf(e, sp) || {}).name || '';
    return `<button class="row log-row ${done ? '' : 'skipped'}" type="button" data-log="${esc(e.id)}">
      <span class="log-dot ${done ? 'on' : ''}">${done ? icon('check') : ''}</span>
      <span class="grow"><span class="row-title">${esc(fmtDateShort(d))}${d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : ''}</span>
        <span class="row-sub">${done ? esc(fmtTimeSpan(entryStart(e), entryEnd(e))) : $t('nicht dabei')}${unit.trim() ? `\u2003${esc(unit.trim())}` : ''}</span></span>
      ${icon('more', 'chev')}
    </button>`;
  }).join('');
  return `<div class="list">
      <button class="row add-row" type="button" data-log-add>${icon('plus')}<span class="grow">${$t('Training nachtragen')}</span></button>
      ${rows || `<div class="row"><span class="grow row-sub">${$t('Noch nichts eingetragen.')}</span></div>`}
      ${more ? `<button class="row" type="button" data-log-all><span class="grow row-title">${$t('Weitere anzeigen')}</span>${icon('chevronDown', 'chev')}</button>` : ''}
    </div>`;
}

function loadText(sp) {
  const n = sportLoad(defaultMin(sp), sp);
  const own = (sp.schedule || []).some((s) => s.intensity || ownMuscles(s));
  return $t`Ein Training (${defaultMin(sp)} min) zählt für die Hauptmuskeln wie etwa ${fmtNum(n, 1)} Sätze, für Nebenmuskeln halb so viel – das bestimmt, wie lange sie sich erholen.${own ? $t(' Einheiten mit eigener Belastung oder eigenen Muskeln zählen mit diesen.') : ''}`;
}

const sameSet = (a = [], b = []) => a.length === b.length && a.every((x) => b.includes(x));
const ICON_NAME = { sp_eigene: $t('Allgemein'), ...Object.fromEntries(SPORT_PRESETS.map((p) => [p.icon, p.name])) };

/** Sportart-Karte: Bild, Name und „Anpassen“; die ganze Karte ist der Knopf */
function kindHTML(sp) {
  return `<span class="icon-disc sport">${icon(sportIcon(sp))}</span>
    <span class="grow"><span class="row-title">${esc(sp.name)}</span>${sp.customId ? `<span class="row-sub">${$t('Eigene Sportart')}</span>` : ''}</span>
    <span class="sport-edit">${$t('Anpassen')}</span>${icon('chevronRight', 'chev')}`;
}

/** Liste zum Waehlen: Vorlagen, eigene Sportarten, „Eigene Sportart hinzufügen“. Was schon eine andere Sportart ist, fehlt */
function chooserHTML(cur) {
  const taken = sports().map(sportKey).filter((k) => k && k !== cur);
  const row = (key, ic, name, del = '') => `<div class="row sk-row ${key === cur ? 'on' : ''}">
      <button class="sk-main" type="button" data-choose="${esc(key)}" aria-pressed="${key === cur}">
        <span class="icon-disc sport sm">${icon(ic)}</span><span class="grow row-title">${esc(name)}</span>${key === cur ? icon('check', 'sk-check') : ''}
      </button>${del}</div>`;
  const own = customSports().filter((c) => !taken.includes(`c:${c.id}`));
  return `<div class="list"><button class="row add-row" type="button" data-own-new>${icon('plus')}<span class="grow">${$t('Eigene Sportart hinzufügen')}</span></button></div>
    ${own.length ? `<p class="sk-label">${$t('Eigene')}</p><div class="list">${own.map((c) => row(`c:${c.id}`, c.icon || 'sp_eigene', c.name,
      `c:${c.id}` === cur ? '' : `<button class="icon-btn plain sm" type="button" data-own-del="${esc(c.id)}" aria-label="${$t`${esc(c.name)} löschen##Name`}">${icon('trash')}</button>`)).join('')}</div>` : ''}
    <p class="sk-label">${$t('Vorlagen')}</p>
    <div class="list">${SPORT_PRESETS.filter((p) => !taken.includes(`p:${p.id}`)).map((p) => row(`p:${p.id}`, p.icon, p.name)).join('')}</div>`;
}

/** Formular „Eigene Sportart“: Name und Bild */
function ownFormHTML(sel) {
  return `<div class="stack">
    <label class="field"><span class="field-label">${$t('Name')}</span>
      <input class="input" id="own-name" type="text" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="${$t('z. B. Squash')}"></label>
    <div class="field"><span class="field-label">${$t('Bild')}</span>
      <div class="icon-pick">${SPORT_ICONS.map((ic) => `<button type="button" class="ip ${ic === sel ? 'on' : ''}" data-ic="${ic}" aria-pressed="${ic === sel}" aria-label="${esc(ICON_NAME[ic] || '')}">${icon(ic)}</button>`).join('')}</div></div>
    <p class="field-hint">${$t('Muskeln und Belastung stellst du danach auf der Seite ein.')}</p>
    <button class="btn" type="button" data-own-save disabled>${$t('Hinzufügen')}</button>
    <button class="btn btn-secondary" type="button" data-own-back>${$t('Zurück')}</button>
  </div>`;
}

/** Blatt „Sportart“: waehlen oder eigene anlegen. id: Sportart, die wechselt, 'new': eine weitere */
function openChooser({ form = false, id = sportId(sport()) } = {}) {
  const now = () => (id === 'new' ? null : sportById(id));
  const keyNow = () => (now() ? sportKey(now()) : '');
  const s = openSheet({ title: $t('Sportart'), cls: 'sk-sheet', body: chooserHTML(keyNow()) });
  const head = s.el.querySelector('.sheet-head h2');
  let sel = 'sp_eigene';
  const showList = () => { head.textContent = $t('Sportart'); s.body.innerHTML = chooserHTML(keyNow()); };
  const showForm = () => {
    head.textContent = $t('Eigene Sportart');
    sel = 'sp_eigene';
    s.body.innerHTML = ownFormHTML(sel);
    s.body.scrollTop = 0;
    const inp = s.body.querySelector('#own-name');
    const btn = s.body.querySelector('[data-own-save]');
    inp.addEventListener('input', () => { btn.disabled = !inp.value.trim(); });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
    inp.focus();
  };
  if (form) showForm();
  s.body.addEventListener('click', async (e) => {
    const t = (sel2) => e.target.closest(sel2);
    if (t('[data-choose]')) {
      const key = t('[data-choose]').dataset.choose;
      if (key !== keyNow()) {
        // Geaenderte Muskeln einer Vorlage gehen beim Wechsel verloren (eigene Sportarten merken sie sich)
        const cur = now();
        const p = cur && presetOf(cur);
        if (p && (!sameSet(cur.primary, p.primary) || !sameSet(cur.secondary, p.secondary) || cur.intensity !== p.intensity)) {
          const ok = await confirmSheet({ title: $t('Sportart wechseln?'), message: $t`Deine angepassten Muskeln für ${p.name} werden durch die der neuen Sportart ersetzt. Trainingszeiten und Einträge bleiben.`, confirm: $t('Wechseln') });
          if (!ok) return;
        }
        const got = await chooseSport(key, id);
        s.close();
        if (id === 'new') { toast($t`${sportById(got).name} hinzugefügt`); navigate(`#/sport/${got}`); } else toast($t`${sportById(got).name} gewählt`);
        return;
      }
      s.close();
    } else if (t('[data-own-del]')) {
      const id = t('[data-own-del]').dataset.ownDel;
      const c = customSports().find((x) => x.id === id);
      if (!c) return;
      const ok = await confirmSheet({ title: $t`„${c.name}“ löschen?`, message: $t('Die eigene Sportart verschwindet aus der Liste. Eingetragene Trainings bleiben.'), confirm: $t('Löschen'), danger: true });
      if (!ok) return;
      const putBack = await removeCustomSport(id);
      if (!s.closed) showList();
      undoBar($t`„${c.name}“ gelöscht`, async () => { await putBack(); if (!s.closed && s.body.querySelector('[data-own-new]')) showList(); });
    } else if (t('[data-own-new]')) {
      showForm();
    } else if (t('[data-own-back]')) {
      showList();
    } else if (t('[data-ic]')) {
      sel = t('[data-ic]').dataset.ic;
      s.body.querySelectorAll('[data-ic]').forEach((b) => { b.classList.toggle('on', b.dataset.ic === sel); b.setAttribute('aria-pressed', b.dataset.ic === sel); });
    } else if (t('[data-own-save]')) {
      const name = s.body.querySelector('#own-name').value.trim().replace(/\s+/g, ' ');
      if (!name) return;
      const got = await addCustomSport({ name, icon: sel }, id);
      s.close();
      if (id === 'new') navigate(`#/sport/${got}`);
      toast($t`„${name}“ angelegt – wähle jetzt die Muskeln`);
    }
  });
}

/** In Erprobung („move“): Zeile zur zerlegten Bewegung der Sportart; eigene Sportarten haben keine */
export function moveHTML(sp) {
  const p = trial('move') && presetOf(sp), m = p && sportMove(p.id);
  return m ? `<a class="row" href="#/bewegung/${p.id}"><span class="icon-disc sm">${icon('motion')}</span>
    <span class="grow"><span class="row-title">${$t`${m.name}, zerlegt`}</span><span class="row-sub">${$t('Welche Muskeln arbeiten, welche Übungen helfen')}</span></span>${icon('chevronRight', 'chev')}</a>` : '';
}

/** Zeile zum Intervalltimer mit den eigenen Timern fuer den Sport */
export function timerHTML() {
  const list = sportTimers();
  return `<a class="row" href="#/timer/intervall" data-zoom="timer"><span class="icon-disc sm">${icon('timer')}</span>
    <span class="grow"><span class="row-title">${$t('Intervalltimer')}</span><span class="row-sub">${esc(list.length ? list.map((t) => t.name).join(', ') : $t('Leg dir eigene Timer für dein Training an'))}</span></span>${icon('chevronRight', 'chev')}</a>`;
}

function setupHTML() {
  return `<div class="card empty sport-setup">
      <span class="icon-disc sport">${icon('sp_eigene')}</span>
      <strong>${$t('Kein Hauptsport eingetragen')}</strong>
      ${$t('Trag deinen Sport ein, z. B. Badminton, Fußball oder Laufen. Dann hältst du jedes Training mit einem Tipp fest, und es zählt für deine Erholung.')}
    </div>
    <h2 class="section-title">${$t('Sportart wählen')}</h2>
    <div class="sk-inline">${chooserHTML('')}</div>`;
}

/** Die uebrigen Sportarten und „Sportart hinzufügen“ */
export function othersHTML(sp) {
  return `<div class="list">${sports().filter((x) => x !== sp).map((x) => `<a class="row" href="#/sport/${esc(sportId(x))}"><span class="icon-disc sport sm">${icon(sportIcon(x))}</span>
      <span class="grow"><span class="row-title">${esc(x.name)}</span></span>${icon('chevronRight', 'chev')}</a>`).join('')}
    <button class="row add-row" type="button" data-sport-more>${icon('plus')}<span class="grow">${$t('Sportart hinzufügen')}</span></button></div>`;
}

/** Zeiten, Termine und Eintraege antippen, hier und auf der neuen Seite (views/sport-hub.js). cur(): die Sportart, active(): gerade zustaendig? */
export function bindEntries(root, cur, active = () => true) {
  const at = (sel, fn) => on(root, 'click', sel, (e, b) => { if (active()) fn(b); });
  const offs = [
    at('[data-sport-more]', () => openChooser({ id: 'new' })),
    // Trainingszeiten
    at('[data-slot-add]', () => openSlotSheet({ sportId: sportId(cur()) })),
    at('[data-slot]', (b) => openUnitSheet(b.dataset.slot)),
    // Spiele und Turniere (Liste aus plan-parts.js); neue Termine meist am kommenden Samstag
    at('[data-event]', (b) => openEventSheet({ id: b.dataset.event })),
    at('[data-event-add]', () => {
      const today = startOfDay(new Date());
      let sat = addDays(startOfWeek(today), 5);
      if (sat < today) sat = addDays(sat, 7);
      openEventSheet({ sportId: sportId(cur()), date: dateKey(sat) });
    }),
    // Eintraege
    at('[data-log-add]', () => openLogSheet(cur())),
    at('[data-log]', async (b) => {
      const entry = sportLog().find((x) => x.id === b.dataset.log);
      if (!entry) return;
      const done = entry.status === 'done';
      const act = await actionSheet({
        title: fmtDateShort(fromKey(entry.date)),
        actions: [
          done ? { label: $t('Doch nicht dabei'), value: 'skip', icon: 'close' } : { label: $t('War doch dabei'), value: 'done', icon: 'check' },
          { label: $t('Eintrag löschen'), value: 'del', icon: 'trash', danger: true },
        ],
      });
      if (act === 'del') { await removeSportEntry(entry.id); undoBar($t('Eintrag gelöscht'), () => restoreSportEntry(entry)); }
      else if (act === 'skip' || act === 'done') await logSport({ ...entry, status: act === 'skip' ? 'skipped' : 'done' });
    }),
  ];
  return () => offs.forEach((f) => f());
}

/**
 * Ohne id der Hauptsport, sonst eine weitere Sportart (#/sport/:id). setup: nur, was man selten anfasst (Sportart, Muskeln, Belastung,
 * weitere Sportarten, Entfernen), als Seite hinter dem Zahnrad der neuen Hauptsport-Seite
 */
export function render(root, { id: own, setup = false } = {}) {
  root.classList.add('has-topbar');
  const cur = () => (own ? sportById(own) : sport());
  const isMain = () => cur() === sport();
  const save = (patch) => saveSport(patch, sportId(cur()));
  let lastTap = '';
  let bodyOpen = !!cur() && (setup || !(cur().primary || []).length); // einmal eingestellt, dann selten gebraucht: nur ohne Muskeln gleich offen

  const state = (m) => { const sp = cur(); return !sp ? '' : (sp.primary || []).includes(m) ? 'pri' : (sp.secondary || []).includes(m) ? 'sec' : ''; };
  const classes = () => Object.fromEntries(MUSCLES.map((m) => [m.id, state(m.id)]));
  // Wie im Uebungs-Editor, speichert sofort
  const pick = (m) => {
    const { primary, secondary, status } = pickMuscle(cur(), m);
    lastTap = status;
    save({ primary, secondary });
    return status;
  };

  const draw = () => {
    const sp = cur();
    if (!sp) {
      root.innerHTML = `${topbar({ title: own ? $t('Sportart') : $t('Hauptsport'), back: '#/start' })}${own ? `<div class="empty"><strong>${$t('Diese Sportart gibt es nicht mehr')}</strong></div>` : setupHTML()}`;
      return;
    }
    root.innerHTML = `
      ${setup ? `${topbar({ title: $t('Anpassen'), back: own ? `#/sport/${own}` : '#/sport' })}
      <button class="card card-tap sport-kind" type="button" id="sp-kind" data-sport-change>${kindHTML(sp)}</button>` : `${topbar({ title: isMain() ? $t('Hauptsport') : esc(sp.name), back: '#/start' })}
      <div id="sp-stats">${statsHTML(sp)}</div>

      <h2 class="section-title">${$t('Sportart')}</h2>
      <button class="card card-tap sport-kind" type="button" id="sp-kind" data-sport-change>${kindHTML(sp)}</button>
      <div class="list mt-12" id="sp-timer">${moveHTML(sp)}${timerHTML()}</div>

      <h2 class="section-title">${$t('Trainingszeiten')}<a class="link" href="#/wochenplan">${$t('Wochenplan')}</a></h2>
      <div id="sp-slots">${slotsHTML(sp)}</div>

      <h2 class="section-title">${esc(eventWords(sp).title)}</h2>
      <div id="sp-events">${eventsListHTML(new Date(), sp)}</div>
`}
      <div class="card rest-set mt-24">
        <button class="bs-top rest-head" type="button" data-body-fold aria-expanded="${bodyOpen}" aria-controls="body-fold"><span class="icon-disc sm">${icon('biceps')}</span>
          <span class="grow"><span class="row-title">${$t('Muskeln und Belastung')}</span><span class="row-sub" id="sp-body">${esc(bodySub(sp))}</span></span>${icon('chevronDown', 'chev')}</button>
      </div>
      <div class="info-fold ${bodyOpen ? 'open' : ''}" id="body-fold" ${bodyOpen ? '' : 'inert'}><div class="info-fold-in sp-body-in">
      <section class="card muscle-pick">
        <div class="row-flex">
          <div class="grow"><div class="card-title">${$t('Muskeln')}</div><div class="card-sub">${pickHint(true)}</div></div>
          <button type="button" class="btn btn-secondary btn-sm mp-open" data-bigpick aria-label="${$t('Vollbild')}">${icon('expand')}</button>
        </div>
        <div class="edit-fig sport-fig mt-12">${bodyMapHTML({ classes: classes(), cls: 'tappable', hit: true })}</div>
        <p class="tap-status" aria-live="polite">${esc(lastTap)}</p>
      </section>
      <div class="card set-card">
        <div class="seg sm" role="tablist" aria-label="${$t('Belastung')}">
          ${INTENSITY.map(([v, l]) => `<button type="button" data-intensity="${v}" class="${sp.intensity === v ? 'on' : ''}" role="tab" aria-selected="${sp.intensity === v}">${l}</button>`).join('')}
        </div>
        <p class="field-hint mt-8" id="sp-load">${esc(loadText(sp))}</p>
        <div class="set-line">
          <label class="grow" for="sp-week"><span class="row-title">${$t('In der Muskelübersicht mitzählen')}</span><span class="row-sub">${$t('Für die Erholung zählt es immer')}</span></label>
          <label class="switch"><input type="checkbox" id="sp-week" ${sp.countWeek ? 'checked' : ''}><span></span></label>
        </div>
      </div>
      </div></div>

      ${setup ? '' : `<h2 class="section-title">${$t('Eingetragen')}</h2>
      <div id="sp-log">${logHTML(sp)}</div>
`}
      <h2 class="section-title">${$t('Weitere Sportarten')}</h2>
      <div id="sp-more">${othersHTML(sp)}</div>

      ${isMain() ? '' : `<button class="btn btn-secondary mt-16" type="button" data-sport-main>${$t('Zum Hauptsport machen')}</button>`}
      <button class="btn btn-text danger mt-16" type="button" data-sport-remove>${icon('trash')}${isMain() ? $t('Hauptsport entfernen') : $t('Sportart entfernen')}</button>`;
  };

  // Nach dem Speichern: nur neu zeichnen, was sich geaendert haben kann. Die Figur wird
  // umgefaerbt statt neu gebaut (sonst bricht das Antippen ab).
  const refresh = () => {
    const sp = cur();
    if (!sp || !root.querySelector('#sp-kind')) { draw(); return; }
    root.querySelector('#sp-kind').innerHTML = kindHTML(sp);
    if (!setup) {
      root.querySelector('#sp-timer').innerHTML = moveHTML(sp) + timerHTML();
      root.querySelector('#sp-stats').innerHTML = statsHTML(sp);
      root.querySelector('#sp-slots').innerHTML = slotsHTML(sp);
      root.querySelector('#sp-events').innerHTML = eventsListHTML(new Date(), sp);
      root.querySelector('#sp-events').previousElementSibling.textContent = eventWords(sp).title;
      root.querySelector('#sp-log').innerHTML = logHTML(sp);
    }
    root.querySelector('#sp-more').innerHTML = othersHTML(sp);
    root.querySelector('#sp-load').textContent = loadText(sp);
    root.querySelector('#sp-body').textContent = bodySub(sp);
    root.querySelector('#sp-week').checked = !!sp.countWeek;
    applyClasses(root.querySelector('.edit-fig'), classes());
    root.querySelector('.tap-status').textContent = lastTap;
    root.querySelectorAll('[data-intensity]').forEach((b) => {
      const onNow = b.dataset.intensity === sp.intensity;
      if (b.classList.contains('on') !== onNow) { b.classList.toggle('on', onNow); b.setAttribute('aria-selected', onNow); }
    });
  };

  const bigPick = async (view = 'front') => { await openMusclePicker({ state, pick, view }); refresh(); };

  draw();

  const offs = [
    on(root, 'click', '[data-body-fold]', (e, b) => {
      bodyOpen = !bodyOpen;
      b.setAttribute('aria-expanded', bodyOpen);
      const fold = root.querySelector('#body-fold');
      fold.classList.toggle('open', bodyOpen);
      fold.inert = !bodyOpen;
    }),
    // Sportart
    on(root, 'click', '[data-sport-change]', () => openChooser({ id: sportId(cur()) })),
    on(root, 'click', '.sk-inline [data-choose]', (e, b) => chooseSport(b.dataset.choose)),
    on(root, 'click', '.sk-inline [data-own-new]', () => openChooser({ form: true })),
    on(root, 'click', '.sk-inline [data-own-del]', async (e, b) => {
      const c = customSports().find((x) => x.id === b.dataset.ownDel);
      if (c && await confirmSheet({ title: $t`„${c.name}“ löschen?`, confirm: $t('Löschen'), danger: true })) undoBar($t`„${c.name}“ gelöscht`, await removeCustomSport(c.id));
    }),
    on(root, 'click', '[data-sport-main]', async () => { const { name } = cur(); await makeMain(sportId(cur())); draw(); toast($t`${name} ist jetzt dein Hauptsport`); }),
    bindEntries(root, cur),
    // Muskeln: Muskel antippen schaltet um, der Hintergrund der Figur oeffnet das Vollbild
    on(root, 'click', '[data-bigpick]', () => bigPick()),
    on(root, 'click', '.edit-fig', (e) => {
      const g = e.target.closest('[data-muscle]');
      if (g) { pick(g.dataset.muscle); return; }
      // Vollbild mit der angetippten Seite (vorne links, hinten rechts)
      const figs = [...root.querySelectorAll('.edit-fig figure')];
      bigPick(figs.indexOf(e.target.closest('figure')) === 1 ? 'back' : 'front');
    }),
    // Belastung
    on(root, 'click', '[data-intensity]', (e, b) => save({ intensity: b.dataset.intensity })),
    on(root, 'change', '#sp-week', (e, inp) => save({ countWeek: inp.checked })),
    // Entfernen
    on(root, 'click', '[data-sport-remove]', async () => {
      const sp = cur();
      const ok = await confirmSheet({
        title: $t`${sp.name} entfernen?`,
        message: $t('Die Startseite fragt dann nicht mehr danach, und Trainings zählen nicht mehr für die Erholung. Eingetragene Trainings bleiben gespeichert.'),
        confirm: $t('Entfernen'), danger: true,
      });
      if (!ok) return;
      if (own) goBack('#/sport');
      const putBack = await removeSport(sportId(sp));
      if (!own) draw();
      undoBar($t`${sp.name || $t('Hauptsport')} entfernt`, putBack);
    }),
    db.subscribe(refresh),
  ];
  return () => offs.forEach((f) => f());
}

/**
 * Blatt „Trainingszeit hinzufügen“: Wochentage (mehrere moeglich), jeder mit eigener Uhrzeit. Der
 * zuerst gewaehlte Tag gibt die Uhrzeit vor; bei den weiteren steht sie nur grau als Vorschlag im Feld
 * und gilt, bis man dort eine eigene eintraegt. day: schon gewaehlter Tag (vom Wochenplan aus).
 */
export function openSlotSheet({ day = null, sportId: of = sportId(sport()) } = {}) {
  const order = [];  // gewaehlte Tage in der Reihenfolge des Antippens; order[0] gibt die Zeit vor
  const vals = {};   // Tag -> { start, end } ('' = Vorschlag des ersten Tags)
  const TIME = /^\d\d:\d\d$/;
  const lead = () => vals[order[0]];
  const s = openSheet({
    title: $t('Trainingszeit'),
    body: `<div class="stack">
      <div class="field">
        <span class="field-label">${$t('Wochentage')}</span>
        <div class="day-chips">${WEEKDAYS_SHORT.map((d, i) => `<button type="button" class="chip" data-day-pick="${i}" aria-pressed="false" aria-label="${WEEKDAYS[i]}">${d}</button>`).join('')}</div>
      </div>
      <div class="field">
        <span class="field-label">${$t('Uhrzeit')}</span>
        <div class="slot-edits" id="slot-rows"></div>
      </div>
      <p class="field-hint" id="slot-info"></p>
      <button class="btn" type="button" data-slot-save disabled>${$t('Hinzufügen')}</button>
    </div>`,
  });
  const rowsEl = s.body.querySelector('#slot-rows');
  const save = s.body.querySelector('[data-slot-save]');
  const info = s.body.querySelector('#slot-info');

  const field = (d, k, first) => {
    const v = vals[d][k];
    return `<label class="tfield ${first ? '' : 'sg'} ${v ? 'filled' : ''}"><input class="input" type="time" step="300" data-d="${d}" data-k="${k}" value="${esc(v)}"
      aria-label="${WEEKDAYS[d]} ${k === 'start' ? $t('von##Uhrzeit') : $t('bis##Uhrzeit')}">${first ? '' : `<span class="sugg" aria-hidden="true">${esc(lead()[k])}</span>`}</label>`;
  };
  const drawRows = () => {
    rowsEl.innerHTML = order.length
      ? order.map((d, i) => `<div class="slot-edit"><span class="slot-day">${WEEKDAYS_SHORT[d]}</span>${field(d, 'start', i === 0)}<span class="dash">–</span>${field(d, 'end', i === 0)}</div>`).join('')
      : '<p class="slot-none">' + $t('Wähle oben einen oder mehrere Tage.') + '</p>';
    update();
  };
  const update = () => {
    const l = order.length ? lead() : null;
    const ok = l && TIME.test(l.start) && TIME.test(l.end) && order.every((d) => ['start', 'end'].every((k) => !vals[d][k] || TIME.test(vals[d][k])));
    save.disabled = !ok;
    save.textContent = order.length > 1 ? $t`${order.length} Trainingszeiten hinzufügen` : $t('Hinzufügen');
    info.textContent = order.length > 1 ? $t`Die Uhrzeit von ${WEEKDAYS[order[0]]} gilt für die anderen Tage, bis du dort eine eigene einträgst.` : '';
    rowsEl.querySelectorAll('.sugg').forEach((sp) => { sp.textContent = l ? l[sp.previousElementSibling.dataset.k] : ''; });
  };

  s.body.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-day-pick]');
    if (b) {
      const d = Number(b.dataset.dayPick);
      const i = order.indexOf(d);
      if (i >= 0) {
        const old = lead();
        order.splice(i, 1);
        // Der erste Tag faellt weg: der naechste uebernimmt seine Zeit, wo er keine eigene hat
        if (i === 0 && order.length) { const n = vals[order[0]]; n.start = n.start || old.start; n.end = n.end || old.end; }
        delete vals[d];
      } else {
        order.push(d);
        vals[d] = order.length === 1 ? { ...lastSlot } : { start: '', end: '' };
      }
      b.classList.toggle('on', i < 0);
      b.setAttribute('aria-pressed', i < 0);
      drawRows();
      return;
    }
    if (e.target.closest('[data-slot-save]') && !save.disabled) {
      const l = lead();
      lastSlot = { ...l };
      const list = order.map((d) => ({ day: d, start: vals[d].start || l.start, end: vals[d].end || l.end }));
      await addSlots(list, of);
      s.close();
      toast(list.length > 1 ? $t('Trainingszeiten hinzugefügt') : $t('Trainingszeit hinzugefügt'));
    }
  });
  rowsEl.addEventListener('input', (e) => {
    const inp = e.target.closest('input[data-d]');
    if (!inp) return;
    delete inp.dataset.auto;
    vals[inp.dataset.d][inp.dataset.k] = inp.value;
    inp.parentElement.classList.toggle('filled', !!inp.value);
    update();
  });
  // Beim Antippen eines Vorschlags startet die Uhr bei ihm; wird nichts geaendert, bleibt es ein Vorschlag
  rowsEl.addEventListener('focusin', (e) => {
    const inp = e.target.closest('.sg input[data-d]');
    if (!inp || inp.value || !order.length) return;
    inp.value = lead()[inp.dataset.k];
    inp.dataset.auto = '1';
    inp.parentElement.classList.add('filled');
  });
  rowsEl.addEventListener('focusout', (e) => {
    const inp = e.target.closest('input[data-auto]');
    if (!inp) return;
    delete inp.dataset.auto;
    inp.value = '';
    inp.parentElement.classList.remove('filled');
  });
  if (day != null) {
    order.push(day);
    vals[day] = { ...lastSlot };
    const b = s.body.querySelector(`[data-day-pick="${day}"]`);
    b.classList.add('on');
    b.setAttribute('aria-pressed', true);
  }
  drawRows();
}

/**
 * Blatt „Trainingseinheit“: Name, Ort, Zeit, Schwerpunkt, Belastung und Muskeln einer festen
 * Trainingszeit; dazu Löschen. Belastung und Muskeln gelten fuer Erholung und Wochen-Saetze, ohne
 * eigene Wahl die des Sports. Gespeichert wird erst mit „Speichern“.
 */
export function openUnitSheet(id) {
  const found = slotById(id);
  if (!found) return;
  const { sp, slot } = found;
  let intensity = slot.intensity || null;          // null = wie der Sport
  let mus = ownMuscles(slot) ? { primary: [...slot.primary], secondary: [...slot.secondary] } : null; // null = wie der Sport
  const TIME = /^\d\d:\d\d$/;
  const txt = (idx, label, val, ph, max) => `<label class="field"><span class="field-label">${label}</span>
      <input class="input" id="${idx}" type="text" maxlength="${max}" autocomplete="off" enterkeyhint="done" placeholder="${esc(ph)}" value="${esc(val || '')}"></label>`;
  const segHTML = () => {
    const cur = intensity || sp.intensity || 'mittel';
    return INTENSITY.map(([v, l]) => `<button type="button" data-u-int="${v}" class="${cur === v ? 'on' : ''}" role="tab" aria-selected="${cur === v}">${l}</button>`).join('');
  };
  const intHint = () => (intensity ? '' : $t`Wie bei ${sp.name} eingestellt. Tipp eine Stufe an, wenn diese Einheit meist lockerer oder härter ist.`);
  const musHTML = () => {
    const m = mus || slotMuscles(null, sp);
    const names = (ids) => ids.filter((x) => MUSCLE[x]).map((x) => MUSCLE[x].name).join(', ');
    const sub = [m.primary.length ? $t`Haupt: ${names(m.primary)}` : '', m.secondary.length ? $t`Neben: ${names(m.secondary)}` : ''].filter(Boolean).join('\u2003') || $t('Keine gewählt');
    return `<button class="row" type="button" data-u-mus>
        <span class="grow"><span class="row-title">${mus ? $t('Eigene Auswahl') : $t`Wie ${esc(sp.name)}`}</span><span class="row-sub">${esc(sub)}</span></span>${icon('chevronRight', 'chev')}
      </button>
      ${mus ? `<button class="row add-row" type="button" data-u-mus-reset>${icon('repeat')}<span class="grow">${$t`Muskeln von ${esc(sp.name)} übernehmen`}</span></button>` : ''}`;
  };
  const s = openSheet({
    title: $t('Trainingseinheit'),
    body: `<div class="stack unit-form">
      ${txt('u-name', $t('Name'), slot.name, $t('z. B. Vereinstraining'), 40)}
      ${txt('u-place', $t('Ort'), slot.place, $t('z. B. Sporthalle Nord'), 60)}
      <div class="field"><span class="field-label">${esc(WEEKDAYS[slot.day])}</span>
        <div class="slot-edit"><label class="tfield filled"><input class="input" type="time" step="300" id="u-start" value="${esc(slot.start)}" aria-label="${$t('von##Uhrzeit')}"></label>
          <span class="dash">–</span><label class="tfield filled"><input class="input" type="time" step="300" id="u-end" value="${esc(slot.end)}" aria-label="${$t('bis##Uhrzeit')}"></label></div></div>
      ${txt('u-focus', $t('Schwerpunkt'), slot.focus, $t('z. B. Beinarbeit, Sprünge, Spielformen'), 80)}
      <div class="field"><span class="field-label">${$t('Belastung')}</span>
        <div class="seg sm" role="tablist" aria-label="${$t('Belastung')}" id="u-int">${segHTML()}</div>
        <p class="field-hint mt-8" id="u-int-hint" ${intensity ? 'hidden' : ''}>${esc(intHint())}</p></div>
      <div class="field"><span class="field-label">${$t('Beanspruchte Muskeln (zählt für die Erholung)')}</span>
        <div class="list" id="u-mus">${musHTML()}</div></div>
      <p class="field-hint" id="u-info"></p>
      <button class="btn" type="button" data-u-save>${$t`${icon('check')}Speichern`}</button>
      <button class="btn btn-text danger" type="button" data-u-del>${$t`${icon('trash')}Trainingszeit löschen`}</button>
    </div>`,
  });
  const $ = (q) => s.body.querySelector(q);
  s.body.querySelectorAll('input[type="text"]').forEach((inp) => inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); }));

  // Muskeln: wie auf der Seite, aber auf der Arbeitskopie
  const mState = (m) => (mus.primary.includes(m) ? 'pri' : mus.secondary.includes(m) ? 'sec' : '');
  const mPick = (m) => {
    const { status, ...r } = pickMuscle(mus, m);
    mus = r;
    return status;
  };

  s.body.addEventListener('click', async (e) => {
    const t = (q) => e.target.closest(q);
    if (t('[data-u-int]')) {
      intensity = t('[data-u-int]').dataset.uInt;
      s.body.querySelectorAll('[data-u-int]').forEach((b) => { const on2 = b.dataset.uInt === intensity; b.classList.toggle('on', on2); b.setAttribute('aria-selected', on2); });
      $('#u-int-hint').textContent = intHint();
      $('#u-int-hint').hidden = true;
    } else if (t('[data-u-mus]')) {
      if (!mus) { const d = slotMuscles(null, sp); mus = { primary: [...d.primary], secondary: [...d.secondary] }; }
      await openMusclePicker({ state: mState, pick: mPick });
      const d = slotMuscles(null, sp);
      if (sameSet(mus.primary, d.primary) && sameSet(mus.secondary, d.secondary)) mus = null;
      if (!s.closed) $('#u-mus').innerHTML = musHTML();
    } else if (t('[data-u-mus-reset]')) {
      mus = null;
      $('#u-mus').innerHTML = musHTML();
    } else if (t('[data-u-save]')) {
      const start = $('#u-start').value, end = $('#u-end').value;
      if (!TIME.test(start) || !TIME.test(end)) { $('#u-info').textContent = $t('Bitte Beginn und Ende angeben.'); return; }
      const clean = (q) => $(q).value.trim().replace(/\s+/g, ' ') || null;
      await updateSlot(id, {
        name: clean('#u-name'), place: clean('#u-place'), focus: clean('#u-focus'), start, end, intensity,
        primary: mus ? [...mus.primary] : null, secondary: mus ? [...mus.secondary] : null,
      });
      s.close();
      toast($t('Einheit gespeichert'));
    } else if (t('[data-u-del]')) {
      const ok = await confirmSheet({ title: $t('Trainingszeit löschen?'), message: $t`${(slot.name || '').trim() ? `${slot.name.trim()}, ` : ''}${WEEKDAYS[slot.day]} ${fmtSpan(slot.start, slot.end)}. Eingetragene Trainings bleiben gespeichert.`, confirm: $t('Löschen'), danger: true });
      if (!ok) return;
      const putBack = await removeSlot(id);
      s.close();
      undoBar($t('Trainingszeit gelöscht'), putBack);
    }
  });
}

/** Blatt „Training nachtragen“: Datum (first: Vorgabe), von, bis. Hat der Wochentag eine Einheit, gibt sie die Zeit vor. */
export function openLogSheet(sp, first = dateKey(new Date())) {
  const today = dateKey(new Date());
  const unitOn = (key) => (sp.schedule || []).find((x) => x.day === weekdayIdx(fromKey(key))) || null;
  const slot = unitOn(first) || (sp.schedule || [])[0];
  const start = slot ? slot.start : '18:00';
  const end = slot ? slot.end : fromMin(toMin(start) + DEFAULT_MIN);
  const s = openSheet({
    title: $t('Training nachtragen'),
    body: `<div class="stack">
      <label class="field"><span class="field-label">${$t('Datum')}</span><input class="input" type="date" id="log-date" max="${today}" value="${first}"></label>
      <div class="grid-2">
        <label class="field"><span class="field-label">${$t('Von')}</span><input class="input" type="time" id="log-from" value="${start}" step="300"></label>
        <label class="field"><span class="field-label">${$t('Bis')}</span><input class="input" type="time" id="log-to" value="${end}" step="300"></label>
      </div>
      <p class="field-hint" id="log-info"></p>
      <button class="btn" type="button" data-log-save>${$t`${icon('check')}Eintragen`}</button>
    </div>`,
  });
  const date = s.body.querySelector('#log-date');
  const from = s.body.querySelector('#log-from');
  const to = s.body.querySelector('#log-to');
  const info = s.body.querySelector('#log-info');
  let touched = false; // Zeit selbst geaendert: nicht mehr von der Einheit vorgeben lassen
  const update = () => {
    const ok = /^\d{4}-\d\d-\d\d$/.test(date.value);
    const u = ok ? unitOn(date.value) : null;
    if (u && !touched) { from.value = u.start; to.value = u.end; }
    const there = ok && entryOn(date.value, sp);
    info.textContent = [u && (u.name || '').trim() ? $t`Einheit: ${u.name.trim()}` : '', there ? $t('An diesem Tag gibt es schon einen Eintrag – er wird ersetzt.') : ''].filter(Boolean).join('\u2003');
  };
  date.addEventListener('input', update);
  [from, to].forEach((x) => x.addEventListener('input', () => { touched = true; }));
  s.body.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-log-save]')) return;
    if (!/^\d{4}-\d\d-\d\d$/.test(date.value) || date.value > today || !/^\d\d:\d\d$/.test(from.value) || !/^\d\d:\d\d$/.test(to.value)) {
      info.textContent = $t('Bitte Datum (nicht in der Zukunft) und Uhrzeiten angeben.');
      return;
    }
    await logSport({ date: date.value, start: from.value, min: slotMin({ start: from.value, end: to.value }), sportId: sportId(sp) });
    s.close();
    toast($t('Training eingetragen'));
  });
  update();
}
