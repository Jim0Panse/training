// Hauptsport: Sportart (frei oder aus Vorlagen), feste Trainingszeiten, beanspruchte Muskeln,
// Belastung, ob er in der Muskelübersicht mitzaehlt, und die eingetragenen Trainings.
// Jede Aenderung gilt sofort (wie in den Einstellungen). Daten und Rechnungen: lib/sport.js.

import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { openSheet, confirmSheet, actionSheet } from '../components/sheet.js';
import { bodyMapHTML, applyClasses, legendSelect } from '../components/body-map.js';
import { openMusclePicker } from '../components/muscle-picker.js';
import { MUSCLES, MUSCLE, MUSCLE_GROUPS } from '../data/muscles.js';
import { SPORT_PRESETS, sportFromPreset } from '../data/sports.js';
import {
  sport, sportLog, saveSport, addSlots, removeSlot, logSport, removeSportEntry, doneEntries, quoteBetween,
  sportLoad, defaultMin, slotMin, toMin, fromMin, entryStart, entryEnd, WEEKDAYS, WEEKDAYS_SHORT, INTENSITY, DEFAULT_MIN,
} from '../lib/sport.js';
import { fmtDateShort, fmtRelDay, fmtTime, fmtNum, dateKey, fromKey, addDays, startOfMonth, startOfDay } from '../lib/format.js';
import { on, esc, toast, debounce } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const ORDERED = MUSCLE_GROUPS.flatMap((g) => g.muscles);
const LOG_ROWS = 8;
let figView = 'front';
let lastSlot = { start: '19:00', end: '21:00' }; // Vorschlag fuer die naechste Trainingszeit

const sameSet = (a = [], b = []) => a.length === b.length && a.every((x) => b.includes(x));

/** Kennzahlen oben: diesen Monat, Quote der letzten 4 Wochen, zuletzt */
function statsHTML() {
  const now = new Date();
  const month = doneEntries(startOfMonth(now).getTime(), Infinity).length;
  const from = addDays(startOfDay(now), -27);
  const q = quoteBetween(from, addDays(startOfDay(now), 1), now);
  const quote = q.planned ? `${Math.round((q.attended / q.planned) * 100)}<small>%</small>` : '–';
  const last = doneEntries().slice(-1)[0];
  return `<div class="stat-row">
    <div class="card stat-mini"><div class="v">${month}</div><div class="l">diesen Monat</div></div>
    <div class="card stat-mini"><div class="v">${quote}</div><div class="l">Quote 4 Wochen</div></div>
    <div class="card stat-mini"><div class="v sm">${last ? esc(fmtRelDay(fromKey(last.date), now)) : '–'}</div><div class="l">zuletzt</div></div>
  </div>`;
}

function slotsHTML(sp) {
  const list = sp.schedule || [];
  const rows = list.map((s) => `<div class="row slot-row">
      <span class="slot-day">${esc(WEEKDAYS_SHORT[s.day])}</span>
      <span class="grow"><span class="row-title">${esc(WEEKDAYS[s.day])}</span></span>
      <span class="row-value">${esc(s.start)}–${esc(s.end)}</span>
      <button class="icon-btn plain sm" type="button" data-slot-del="${esc(s.id)}" aria-label="${esc(WEEKDAYS[s.day])} ${esc(s.start)} entfernen">${icon('trash')}</button>
    </div>`).join('');
  return `<div class="list">${rows}
      <button class="row add-row" type="button" data-slot-add>${icon('plus')}<span class="grow">Trainingszeit hinzufügen</span></button>
    </div>
    <p class="field-hint set-hint">${list.length
      ? 'Nach jedem Termin fragt die Startseite, ob du da warst. Vorher kannst du „Ich gehe hin“ tippen.'
      : 'Mit festen Zeiten fragt dich die Startseite nach jedem Training, ob du da warst. Ohne Zeiten trägst du es dort mit „War heute da“ ein.'}</p>`;
}

function logHTML(sp) {
  const list = sportLog().slice(-LOG_ROWS).reverse();
  const rows = list.map((e) => {
    const d = fromKey(e.date);
    const done = e.status === 'done';
    return `<button class="row log-row ${done ? '' : 'skipped'}" type="button" data-log="${esc(e.id)}">
      <span class="log-dot ${done ? 'on' : ''}">${done ? icon('check') : ''}</span>
      <span class="grow"><span class="row-title">${esc(fmtDateShort(d))}${d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : ''}</span>
        <span class="row-sub">${done ? `${esc(fmtTime(entryStart(e)))}–${esc(fmtTime(entryEnd(e)))} Uhr` : 'nicht dabei'}</span></span>
      ${icon('more', 'chev')}
    </button>`;
  }).join('');
  return `<div class="list">${rows || `<div class="row"><span class="grow row-sub">Noch nichts eingetragen.</span></div>`}
      <button class="row add-row" type="button" data-log-add>${icon('plus')}<span class="grow">Training nachtragen</span></button>
    </div>`;
}

function loadText(sp) {
  const n = sportLoad(defaultMin(sp), sp);
  return `Ein Training (${defaultMin(sp)} min) zählt für die Hauptmuskeln wie etwa ${fmtNum(n, 1)} Sätze, für Nebenmuskeln halb so viel – das bestimmt, wie lange sie sich erholen.`;
}

function setupHTML() {
  return `<div class="card empty sport-setup">
      <span class="icon-disc sport">${icon('sport')}</span>
      <strong>Kein Hauptsport eingetragen</strong>
      Trag deinen Sport ein, z. B. Badminton, Fußball oder Laufen. Dann hältst du jedes Training mit einem Tipp fest, und es zählt für deine Erholung.
    </div>
    <h2 class="section-title">Sport wählen</h2>
    <div class="chips">${SPORT_PRESETS.map((p, i) => `<button type="button" class="chip" data-setup="${i}">${esc(p.name)}</button>`).join('')}
      <button type="button" class="chip" data-setup="own">${icon('plus')}Eigener Sport</button></div>`;
}

export function render(root) {
  root.classList.add('has-topbar');
  let lastTap = '';

  const state = (m) => { const sp = sport(); return !sp ? '' : (sp.primary || []).includes(m) ? 'pri' : (sp.secondary || []).includes(m) ? 'sec' : ''; };
  const classes = () => Object.fromEntries(MUSCLES.map((m) => [m.id, state(m.id)]));
  // Wie im Uebungs-Editor: 1× Haupt, 2× Neben, 3× entfernen. Speichert sofort.
  const cycle = (m) => {
    const sp = sport();
    const s = state(m);
    let primary = (sp.primary || []).filter((x) => x !== m);
    let secondary = (sp.secondary || []).filter((x) => x !== m);
    if (s === '') primary = [...primary, m];
    else if (s === 'pri') secondary = [...secondary, m];
    saveSport({ primary, secondary });
    const now = s === '' ? 'pri' : s === 'pri' ? 'sec' : '';
    lastTap = `${MUSCLE[m].name}: ${now === 'pri' ? 'Hauptmuskel' : now === 'sec' ? 'Nebenmuskel' : 'entfernt'}`;
    return lastTap;
  };
  const muscleChips = () => ORDERED.map((m) => {
    const s = state(m);
    return `<button type="button" class="chip m-chip ${s}" data-mchip="${m}" aria-pressed="${!!s}">${esc(MUSCLE[m].name)}${s ? `<small>${s === 'pri' ? 'Haupt' : 'Neben'}</small>` : ''}</button>`;
  }).join('');

  const draw = () => {
    const sp = sport();
    if (!sp) {
      root.innerHTML = `${topbar({ title: 'Hauptsport', back: '#/start' })}${setupHTML()}`;
      return;
    }
    const preset = SPORT_PRESETS.find((p) => p.name.toLowerCase() === (sp.name || '').trim().toLowerCase());
    root.innerHTML = `
      ${topbar({ title: 'Hauptsport', back: '#/start' })}
      <div id="sp-stats">${statsHTML()}</div>

      <h2 class="section-title">Sportart</h2>
      <div class="card set-card">
        <label class="field">
          <span class="field-label">Name</span>
          <input class="input" id="sp-name" type="text" autocomplete="off" enterkeyhint="done" maxlength="40" value="${esc(sp.name)}" placeholder="z. B. Badminton">
        </label>
        <div class="set-label mt-12">Vorlage übernehmen</div>
        <div class="chips-scroll mt-8">${SPORT_PRESETS.map((p, i) => `<button type="button" class="chip ${preset === p ? 'on' : ''}" data-preset="${i}">${esc(p.name)}</button>`).join('')}</div>
      </div>
      <p class="field-hint set-hint">Eine Vorlage setzt typische Muskeln und Belastung. Danach kannst du alles anpassen.</p>

      <h2 class="section-title">Trainingszeiten</h2>
      <div id="sp-slots">${slotsHTML(sp)}</div>

      <h2 class="section-title">Beanspruchte Muskeln</h2>
      <section class="card muscle-pick">
        <div class="row-flex">
          <div class="grow"><div class="card-title">Muskeln</div><div class="card-sub">1× tippen Haupt\u20032× Neben\u20033× entfernen</div></div>
          <button type="button" class="btn btn-secondary btn-sm mp-open" data-bigpick>${icon('expand')}Vollbild</button>
        </div>
        <div class="seg sm mt-12" role="tablist" aria-label="Ansicht">
          <button type="button" data-view="front" class="${figView === 'front' ? 'on' : ''}">Vorne</button>
          <button type="button" data-view="back" class="${figView === 'back' ? 'on' : ''}">Hinten</button>
        </div>
        <div class="edit-fig mt-12">${bodyMapHTML({ classes: classes(), cls: 'tappable single', views: [figView], labels: false, hit: true })}</div>
        <p class="tap-status" aria-live="polite">${esc(lastTap)}</p>
        ${legendSelect()}
        <div class="chips m-chips mt-12">${muscleChips()}</div>
      </section>

      <h2 class="section-title">Belastung</h2>
      <div class="card set-card">
        <div class="seg sm" role="tablist" aria-label="Belastung">
          ${INTENSITY.map(([v, l]) => `<button type="button" data-intensity="${v}" class="${sp.intensity === v ? 'on' : ''}" role="tab" aria-selected="${sp.intensity === v}">${l}</button>`).join('')}
        </div>
        <p class="field-hint mt-8" id="sp-load">${esc(loadText(sp))}</p>
        <div class="set-line">
          <label class="grow" for="sp-week"><span class="row-title">In der Muskelübersicht mitzählen</span><span class="row-sub">bei den Sätzen pro Woche. Für die Erholung zählt es immer.</span></label>
          <label class="switch"><input type="checkbox" id="sp-week" ${sp.countWeek ? 'checked' : ''}><span></span></label>
        </div>
      </div>

      <h2 class="section-title">Eingetragen</h2>
      <div id="sp-log">${logHTML(sp)}</div>

      <button class="btn btn-text danger mt-16" type="button" data-sport-remove>${icon('trash')}Hauptsport entfernen</button>`;
  };

  // Nach dem Speichern: nur neu zeichnen, was sich geaendert haben kann. Das Namensfeld bleibt,
  // solange man darin tippt; Figur und Chips werden umgefaerbt statt neu gebaut.
  const refresh = () => {
    const sp = sport();
    const name = root.querySelector('#sp-name');
    if (!sp || !name) { draw(); return; }
    if (document.activeElement !== name && name.value !== sp.name) name.value = sp.name;
    root.querySelector('#sp-stats').innerHTML = statsHTML();
    root.querySelector('#sp-slots').innerHTML = slotsHTML(sp);
    root.querySelector('#sp-log').innerHTML = logHTML(sp);
    root.querySelector('#sp-load').textContent = loadText(sp);
    root.querySelector('#sp-week').checked = !!sp.countWeek;
    applyClasses(root.querySelector('.edit-fig'), classes());
    root.querySelector('.m-chips').innerHTML = muscleChips();
    root.querySelector('.tap-status').textContent = lastTap;
    const preset = SPORT_PRESETS.find((p) => p.name.toLowerCase() === (sp.name || '').trim().toLowerCase());
    root.querySelectorAll('[data-preset]').forEach((b) => b.classList.toggle('on', SPORT_PRESETS[b.dataset.preset] === preset));
    root.querySelectorAll('[data-intensity]').forEach((b) => {
      const onNow = b.dataset.intensity === sp.intensity;
      if (b.classList.contains('on') !== onNow) { b.classList.toggle('on', onNow); b.setAttribute('aria-selected', onNow); }
    });
  };

  const saveName = async () => {
    const inp = root.querySelector('#sp-name');
    if (!inp || !sport()) return;
    const v = inp.value.trim().replace(/\s+/g, ' ');
    if (v && v !== sport().name) await saveSport({ name: v });
  };
  const saveNameSoon = debounce(saveName, 500);

  draw();

  const offs = [
    // Einrichten
    on(root, 'click', '[data-setup]', async (e, b) => {
      const k = b.dataset.setup;
      const base = k === 'own'
        ? { name: 'Mein Sport', primary: [], secondary: [], intensity: 'mittel', countWeek: true, schedule: [] }
        : sportFromPreset(SPORT_PRESETS[Number(k)]);
      await db.saveSettings({ sport: base });
      if (k === 'own') { const inp = root.querySelector('#sp-name'); if (inp) { inp.focus(); inp.select(); } }
    }),
    // Sportart
    on(root, 'input', '#sp-name', () => saveNameSoon()),
    on(root, 'change', '#sp-name', () => saveName()),
    on(root, 'keydown', '#sp-name', (e, inp) => { if (e.key === 'Enter') inp.blur(); }),
    on(root, 'click', '[data-preset]', async (e, b) => {
      const p = SPORT_PRESETS[Number(b.dataset.preset)];
      const sp = sport();
      const changes = !sameSet(sp.primary, p.primary) || !sameSet(sp.secondary, p.secondary) || sp.intensity !== p.intensity;
      if (changes && (sp.primary || []).length) {
        const ok = await confirmSheet({ title: `Vorlage „${p.name}“ übernehmen?`, message: 'Name, Muskeln und Belastung werden ersetzt. Trainingszeiten und Einträge bleiben.', confirm: 'Übernehmen' });
        if (!ok) return;
      }
      const f = sportFromPreset(p);
      await saveSport({ name: f.name, primary: f.primary, secondary: f.secondary, intensity: f.intensity });
      toast(`Vorlage „${p.name}“ übernommen`);
    }),
    // Trainingszeiten
    on(root, 'click', '[data-slot-add]', () => openSlotSheet()),
    on(root, 'click', '[data-slot-del]', async (e, b) => {
      await removeSlot(b.dataset.slotDel);
      toast('Trainingszeit entfernt');
    }),
    // Muskeln
    on(root, 'click', '[data-view]', (e, b) => { figView = b.dataset.view; draw(); }),
    on(root, 'click', '[data-bigpick]', async () => { await openMusclePicker({ state, cycle, view: figView }); refresh(); }),
    on(root, 'click', '.edit-fig [data-muscle]', (e, g) => cycle(g.dataset.muscle)),
    on(root, 'click', '[data-mchip]', (e, b) => cycle(b.dataset.mchip)),
    // Belastung
    on(root, 'click', '[data-intensity]', (e, b) => saveSport({ intensity: b.dataset.intensity })),
    on(root, 'change', '#sp-week', (e, inp) => saveSport({ countWeek: inp.checked })),
    // Eintraege
    on(root, 'click', '[data-log-add]', () => openLogSheet()),
    on(root, 'click', '[data-log]', async (e, b) => {
      const entry = sportLog().find((x) => x.id === b.dataset.log);
      if (!entry) return;
      const done = entry.status === 'done';
      const act = await actionSheet({
        title: fmtDateShort(fromKey(entry.date)),
        actions: [
          done ? { label: 'Doch nicht dabei', value: 'skip', icon: 'close' } : { label: 'War doch dabei', value: 'done', icon: 'check' },
          { label: 'Eintrag löschen', value: 'del', icon: 'trash', danger: true },
        ],
      });
      if (act === 'del') { await removeSportEntry(entry.id); toast('Eintrag gelöscht'); }
      else if (act === 'skip' || act === 'done') await logSport({ ...entry, status: act === 'skip' ? 'skipped' : 'done' });
    }),
    // Entfernen
    on(root, 'click', '[data-sport-remove]', async () => {
      const ok = await confirmSheet({
        title: 'Hauptsport entfernen?',
        message: 'Die Startseite zeigt dann keine Sport-Karte mehr, und Trainings zählen nicht mehr für die Erholung. Eingetragene Trainings bleiben gespeichert.',
        confirm: 'Entfernen', danger: true,
      });
      if (ok) await saveSport(null);
    }),
    db.subscribe(refresh),
  ];
  return () => { offs.forEach((f) => f()); saveName(); };
}

/** Blatt „Trainingszeit hinzufügen“: Wochentage (mehrere moeglich), von, bis */
function openSlotSheet() {
  const days = new Set();
  const s = openSheet({
    title: 'Trainingszeit',
    body: `<div class="stack">
      <div class="field">
        <span class="field-label">Wochentage</span>
        <div class="day-chips">${WEEKDAYS_SHORT.map((d, i) => `<button type="button" class="chip" data-day-pick="${i}" aria-pressed="false" aria-label="${WEEKDAYS[i]}">${d}</button>`).join('')}</div>
      </div>
      <div class="grid-2">
        <label class="field"><span class="field-label">Von</span><input class="input" type="time" id="slot-from" value="${lastSlot.start}" step="300"></label>
        <label class="field"><span class="field-label">Bis</span><input class="input" type="time" id="slot-to" value="${lastSlot.end}" step="300"></label>
      </div>
      <p class="field-hint" id="slot-info"></p>
      <button class="btn" type="button" data-slot-save disabled>Hinzufügen</button>
    </div>`,
  });
  const from = s.body.querySelector('#slot-from');
  const to = s.body.querySelector('#slot-to');
  const save = s.body.querySelector('[data-slot-save]');
  const info = s.body.querySelector('#slot-info');
  const update = () => {
    const ok = days.size && /^\d\d:\d\d$/.test(from.value) && /^\d\d:\d\d$/.test(to.value);
    save.disabled = !ok;
    save.textContent = days.size > 1 ? `${days.size} Trainingszeiten hinzufügen` : 'Hinzufügen';
    const min = ok || (from.value && to.value) ? slotMin({ start: from.value, end: to.value }) : 0;
    info.textContent = min ? `Dauer ${Math.floor(min / 60) ? `${Math.floor(min / 60)} h ` : ''}${min % 60 ? `${min % 60} min` : ''}`.trim() : '';
  };
  s.body.addEventListener('click', async (e) => {
    const d = e.target.closest('[data-day-pick]');
    if (d) {
      const i = Number(d.dataset.dayPick);
      if (days.has(i)) days.delete(i); else days.add(i);
      d.classList.toggle('on', days.has(i));
      d.setAttribute('aria-pressed', days.has(i));
      update();
      return;
    }
    if (e.target.closest('[data-slot-save]') && !save.disabled) {
      lastSlot = { start: from.value, end: to.value };
      await addSlots([...days].sort(), from.value, to.value);
      s.close();
      toast(days.size > 1 ? 'Trainingszeiten hinzugefügt' : 'Trainingszeit hinzugefügt');
    }
  });
  from.addEventListener('input', update);
  to.addEventListener('input', update);
  update();
}

/** Blatt „Training nachtragen“: Datum, von, bis */
function openLogSheet() {
  const sp = sport();
  const today = dateKey(new Date());
  const slot = (sp.schedule || [])[0];
  const start = slot ? slot.start : '18:00';
  const end = slot ? slot.end : fromMin(toMin(start) + DEFAULT_MIN);
  const s = openSheet({
    title: 'Training nachtragen',
    body: `<div class="stack">
      <label class="field"><span class="field-label">Datum</span><input class="input" type="date" id="log-date" max="${today}" value="${today}"></label>
      <div class="grid-2">
        <label class="field"><span class="field-label">Von</span><input class="input" type="time" id="log-from" value="${start}" step="300"></label>
        <label class="field"><span class="field-label">Bis</span><input class="input" type="time" id="log-to" value="${end}" step="300"></label>
      </div>
      <p class="field-hint" id="log-info"></p>
      <button class="btn" type="button" data-log-save>${icon('check')}Eintragen</button>
    </div>`,
  });
  const date = s.body.querySelector('#log-date');
  const from = s.body.querySelector('#log-from');
  const to = s.body.querySelector('#log-to');
  const info = s.body.querySelector('#log-info');
  const update = () => {
    const there = sportLog().find((e) => e.date === date.value);
    info.textContent = there ? 'An diesem Tag gibt es schon einen Eintrag – er wird ersetzt.' : '';
  };
  date.addEventListener('input', update);
  s.body.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-log-save]')) return;
    if (!/^\d{4}-\d\d-\d\d$/.test(date.value) || date.value > today || !/^\d\d:\d\d$/.test(from.value) || !/^\d\d:\d\d$/.test(to.value)) {
      info.textContent = 'Bitte Datum (nicht in der Zukunft) und Uhrzeiten angeben.';
      return;
    }
    await logSport({ date: date.value, start: from.value, min: slotMin({ start: from.value, end: to.value }) });
    s.close();
    toast('Training eingetragen');
  });
  update();
}
