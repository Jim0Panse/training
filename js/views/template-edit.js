// Workout-Vorlage anlegen / bearbeiten: Name, Notiz, feste Wochentage (Wochenplan), eine Karte fuers Aufwaermen und die Mobility
// (components/warm-list.js; dazu auf Wunsch eine fertige Routine, lib/routines.js, bearbeitet in views/routine-edit.js), Uebungen (Karte gedrueckt
// halten und ziehen zum Sortieren, wie im laufenden Workout: lib/hold-sort.js).
// Pro Uebung Saetze, Wdh. von–bis (bei Zeituebungen die Zielzeit, bei Cardio Strecke und Zeit), Gewicht, Notiz; Supersatz zwischen zwei
// Uebungen verbinden/loesen. Die Uebungen sind schmale Zeilen; ein Tipp klappt eine zum Bearbeiten auf (D.open), die vorige zu.
// Als Gewicht steht dort das vom letzten Mal; wer es aendert, bekommt es beim naechsten Mal vorgeschlagen (startKg mit startAt,
// plannedKg in lib/stats.js). Vor dem ersten Mal ist es das Startgewicht.
//
// Mit params.plan (#/neuer-plan/:id) bearbeitet man ein Workout aus dem Entwurf eines neuen Trainingsplans: Dann kommt es aus
// lib/plan-draft.js und geht dorthin zurueck, in der Datenbank aendert sich noch nichts.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { actionSheet, confirmSheet } from '../components/sheet.js';
import { pickExercises } from '../components/exercise-picker.js';
import { groupInfo, toggleLink, normalizeGroups, takeItem, newTemplateItem, noteOf, targetText } from '../lib/workout.js';
import { undoBar } from '../components/undo.js';
import { holdSort, glide } from '../lib/hold-sort.js';
import { el, on, esc, uid, toast, clamp, fitText } from '../lib/dom.js';
import { parseNum, parseW, wInput, numToInput, wu, fmtKg } from '../lib/format.js';
import { isWeighted, lastKg, plannedKg } from '../lib/stats.js';
import { routines, routine, present, editable, tidy } from '../lib/routines.js';
import { warmListHTML, bindWarmList } from '../components/warm-list.js';
import { routineDone } from './routine-edit.js';
import { icon } from '../lib/icons.js';
import { navigate, goBack } from '../router.js';
import { prefill } from './exercise-edit.js';
import { planDays, altNewDays } from '../lib/plan.js';
import { dayChipsHTML } from '../components/plan-parts.js';
import { draftStore } from '../lib/plan-draft.js';

// Entwurf bleibt erhalten, waehrend man zwischendurch eine neue Uebung anlegt
let draft = null;

const REP_BASED = new Set(['gewicht_wdh', 'zusatzgewicht_wdh', 'wdh']);

const intOrNull = (v) => {
  const s = String(v ?? '').replace(/\D/g, '');
  return s ? Math.min(999, parseInt(s, 10)) : null;
};

/**
 * Notiz zu einer Uebung gilt fuer die Uebung selbst: Neu geschriebene oder geaenderte Notizen der Vorlage
 * landen auch in der Notiz der Uebung (leer: uebernehmen, sonst in einer neuen Zeile anhaengen). So steht sie
 * in jedem Workout mit dieser Uebung und auf ihrer Seite unter „Übungen“. -> die Uebungen, wie sie davor waren
 */
export async function notesToExercises(t, original) {
  const was = [];
  const old = new Map((original.items || []).map((it) => [it.exerciseId, (it.note || '').trim()]));
  for (const it of t.items) {
    const note = (it.note || '').trim();
    const ex = db.exercise(it.exerciseId);
    if (!note || !ex || old.get(it.exerciseId) === note) continue;
    const cur = (ex.note || '').trim();
    if (cur.includes(note)) continue;
    was.push(ex);
    await db.putExercise({ ...ex, note: (cur ? `${cur}\n${note}` : note).slice(0, 300) });
  }
  return was;
}

const clean = (t) => ({ ...t, warmupItems: tidy(t.warmupItems), mobilityItems: tidy(t.mobilityItems) });

export function render(root, params, { isBack } = {}) {
  root.classList.add('has-topbar');
  const isNew = params.id === 'neu';
  const store = params.plan ? draftStore : null, home = store ? '#/neuer-plan' : '#/workout-auswahl';
  const key = store ? `plan:${params.id}` : params.id;
  const existing = isNew ? null : store ? store.get(params.id) : db.template(params.id);
  if (!isNew && !existing) {
    root.innerHTML = `<header class="topbar"><button class="icon-btn" data-back="${home}" aria-label="${$t('Zurück')}">${icon('chevronLeft')}</button><h1 class="topbar-title">${$t('Workout')}</h1><span></span></header>
      <div class="empty"><strong>${$t('Workout nicht gefunden')}</strong></div>`;
    return;
  }
  if (!(isBack && draft && draft.key === key)) {
    const t = existing
      ? JSON.parse(JSON.stringify(existing))
      : { id: uid(), name: '', builtIn: false, order: store ? store.size() : Math.max(-1, ...db.state.templates.map((x) => x.order ?? 0)) + 1, note: '', cardNote: '', items: [] };
    t.note = noteOf(t);
    t.cardNote = '';
    t.days = planDays(t);
    // Der freie Text von frueher (und aus den Startplaenen) wird ein Eintrag mit eigenem Namen
    t.warmupItems = editable([{ name: t.warmup || '' }, ...(t.warmupItems || [])]);
    t.warmup = '';
    t.mobilityItems = editable(t.mobilityItems);
    t.mobility = routine(t.mobility) ? t.mobility : '';
    t.items.forEach((it) => { it.note = it.note || ''; });
    draft = { key, t, original: JSON.stringify(clean(t)), showErrors: false, open: null };
  }
  const D = draft;
  const t = D.t;
  /** Zugeklappt: Vorgabe, Gewicht (das eingetragene, sonst das letzte) und Notiz in einer Zeile */
  const kgText = (it, ex) => {
    if (!ex || !isWeighted(ex)) return '';
    const last = lastKg(ex.id), kg = plannedKg(ex.id, it) ?? last;
    if (last != null) return kg > 0 ? `${fmtKg(kg)} ${wu()}` : '';
    return kg != null ? $t`ab ${fmtKg(kg)} ${wu()}` : '';
  };
  const sumHTML = (it, ex) => [targetText(it), kgText(it, ex), (it.note || '').trim()].filter(Boolean).map(esc).join('\u2003');
  // data-block = Index der Uebung (Kennung beim Umsortieren, lib/hold-sort.js)
  const itemHTML = (it, i, info) => {
    const ex = db.exercise(it.exerciseId);
    const g = info[i];
    const linked = info[i] && info[i + 1] && it.supersetGroup === t.items[i + 1].supersetGroup;
    const reps = !ex || REP_BASED.has(ex.tracking);
    const open = it === D.open;
    const weighted = open && ex && isWeighted(ex), last = weighted ? lastKg(ex.id) : null, fresh = weighted && last == null;
    const kg = weighted ? plannedKg(ex.id, it) ?? last : null;
    const name = `${g ? `<span class="ss-badge">${g.letter}${g.pos}</span>` : ''}${esc(ex ? ex.name : $t('Unbekannte Übung'))}`;
    return `<div class="tpl-item ${open ? 'open' : ''} ${g ? 'in-ss' : ''} ${g && g.first ? 'ss-first' : ''} ${g && g.last ? 'ss-last' : ''}" data-idx="${i}" data-block="${i}">
      <div class="card tpl-card">
        <div class="tpl-top">
          <button class="tpl-main" type="button" data-fold="${i}" data-press-card aria-expanded="${open}">
            <span class="grow"><span class="tpl-name">${name}</span>
              ${ex && ex.archived ? '<span class="row-sub">' + $t('Archiviert') + '</span>' : ''}${open ? '' : `<span class="tpl-sum">${sumHTML(it, ex)}</span>`}</span>
            ${icon('chevronDown', 'chev')}
          </button>
          <button class="icon-btn plain sm" type="button" data-more="${i}" aria-label="${$t('Optionen')}">${icon('more')}</button>
          <span class="ex-grip" aria-hidden="true">${icon('grip')}</span>
        </div>
        ${!open ? '' : `<div class="tpl-fields">
          <div class="tpl-field"><span class="field-label">${$t('Sätze##Spalte')}</span>
            <div class="stepper">
              <button type="button" data-step="-1" data-i="${i}" aria-label="${$t('Ein Satz weniger')}">${icon('minus')}</button>
              <output data-sets="${i}">${it.sets}</output>
              <button type="button" data-step="1" data-i="${i}" aria-label="${$t('Ein Satz mehr')}">${icon('plus')}</button>
            </div></div>
          ${reps ? `<div class="tpl-field"><span class="field-label">${$t('Wdh. von – bis')}</span>
            <div class="reps-range">
              <input class="input input-sm" data-reps="repsMin" data-i="${i}" type="text" inputmode="numeric" pattern="[0-9]*" value="${it.repsMin ?? ''}" placeholder="–" aria-label="${$t('Wiederholungen von')}">
              <span>–</span>
              <input class="input input-sm" data-reps="repsMax" data-i="${i}" type="text" inputmode="numeric" pattern="[0-9]*" value="${it.repsMax ?? ''}" placeholder="–" aria-label="${$t('Wiederholungen bis')}">
            </div></div>` : ''}
          ${ex && ex.tracking === 'zeit' ? `<label class="tpl-field"><span class="field-label">${$t('Zielzeit')}</span>
            <span class="reps-range"><input class="input input-sm" data-secs data-i="${i}" type="text" inputmode="numeric" pattern="[0-9]*" value="${it.seconds ?? ''}" placeholder="–" aria-label="${$t('Zielzeit in Sekunden')}"><span>${$t('Sek.')}</span></span></label>` : ''}
          ${ex && ex.tracking === 'distanz_zeit' ? `<label class="tpl-field"><span class="field-label">${$t('Strecke')}</span>
            <span class="reps-range"><input class="input input-sm" data-km data-i="${i}" type="text" inputmode="decimal" value="${it.km != null ? numToInput(it.km) : ''}" placeholder="–" aria-label="${$t('Strecke in Kilometern')}"><span>km</span></span></label>
            <label class="tpl-field"><span class="field-label">${$t('Zielzeit')}</span>
            <span class="reps-range"><input class="input input-sm" data-min data-i="${i}" type="text" inputmode="decimal" value="${it.seconds > 0 ? numToInput(Math.round(it.seconds / 6) / 10) : ''}" placeholder="–" aria-label="${$t('Zielzeit in Minuten')}"><span>min</span></span></label>` : ''}
          ${weighted ? `<label class="tpl-field"><span class="field-label">${fresh ? $t('Startgewicht') : $t('Gewicht')}</span>
            <span class="reps-range"><input class="input input-sm wide" data-start-kg data-i="${i}" type="text" inputmode="decimal" value="${kg != null ? esc(wInput(kg)) : ''}" placeholder="–" aria-label="${fresh ? $t`Startgewicht in ${wu()}` : $t`Gewicht in ${wu()}`}"><span>${wu()}</span></span></label>` : ''}
        </div>
        <input class="input input-sm tpl-note-in" data-note="${i}" type="text" value="${esc(it.note)}" placeholder="${$t('Notiz (optional)')}" aria-label="${$t('Notiz')}" enterkeyhint="done">
        ${fresh ? `<p class="field-hint mt-8">${$t('Das Startgewicht gilt, solange du eine Übung noch nie gemacht hast. Danach zählt dein letztes Gewicht.')}</p>` : ''}`}
      </div>
      ${i < t.items.length - 1 ? `<div class="link-zone"><button type="button" class="ss-link ${linked ? 'on' : ''}" data-link="${i}">${icon(linked ? 'unlink' : 'link')}${linked ? $t('Supersatz lösen') : $t('Supersatz')}</button></div>` : ''}
    </div>`;
  };

  /** Gewaehlte Routine als feste Zeile ueber den eigenen Mobility-Eintraegen */
  const routineHTML = (r) => `<button class="card warm-item warm-routine" type="button" data-mob-menu>
      <span class="warm-top"><span class="warm-name">${esc(r.name)}</span><span class="wu-tag">${$t('Routine')}</span><span class="icon-btn plain sm" aria-hidden="true">${icon('more')}</span></span>
      <span class="warm-sub">${present(r.items).map((m) => esc(m.label)).join(', ') || $t('Noch keine Übungen')}</span>
    </button>`;

  const draw = () => {
    const info = groupInfo(t.items);
    const nameErr = D.showErrors && !t.name.trim();
    const rt = routine(t.mobility);
    root.innerHTML = `
      <header class="topbar">
        <button class="icon-btn" data-cancel aria-label="${$t('Abbrechen')}">${icon('chevronLeft')}</button>
        <h1 class="topbar-title">${isNew ? $t('Neues Workout') : $t('Workout bearbeiten')}</h1><span></span>
      </header>
      <div class="stack">
        <label class="field">
          <span class="field-label">${$t('Name')}</span>
          <input class="input ${nameErr ? 'invalid' : ''}" name="name" type="text" autocomplete="off" enterkeyhint="done" maxlength="60" value="${esc(t.name)}" placeholder="${$t('z. B. Oberkörper A')}">
          ${nameErr ? '<span class="field-error">' + $t('Bitte gib einen Namen ein.') + '</span>' : ''}
        </label>
        <label class="field">
          <span class="field-label">${$t('Notiz (optional)')}</span>
          <textarea class="input slim" name="note" rows="1" maxlength="300" placeholder="${$t('z. B. Fokus: Beinpresse steigern')}">${esc(t.note || '')}</textarea>
        </label>
        <div class="field">
          <span class="field-label">${$t('Feste Wochentage (optional)')}</span>
          ${dayChipsHTML(t.days, 'tday')}
        </div>
        <div class="field">
          <span class="field-label">${$t('Aufwärm- und Mobility-Routine (optional)')}</span>
          <div class="card warm-card">
            <h3>${$t('Aufwärmen')}</h3>
            ${warmListHTML('warmup', t.warmupItems, { notes: true })}
            <h3>${$t('Mobility')}</h3>
            ${warmListHTML('mobility', t.mobilityItems, { top: rt ? routineHTML(rt) : '' })}
            ${rt ? '' : `<button class="link-btn" type="button" data-mob-pick>${icon('list')}${$t('Fertige Routine wählen')}</button>`}
          </div>
        </div>
      </div>
      <h2 class="section-title">${$t('Übungen')} <span class="count">${t.items.length || ''}</span></h2>
      ${t.items.length ? `<div class="tpl-list" id="tpl-list">${t.items.map((it, i) => itemHTML(it, i, info)).join('')}</div>` : ''}
      <button class="btn btn-card ${t.items.length ? 'mt-12' : ''}" data-add>${$t`${icon('plus')}Übung hinzufügen`}</button>
      ${existing ? `<button class="btn btn-text danger mt-12" data-delete>${$t`${icon('trash')}Workout löschen`}</button>` : ''}
      <div class="sticky-actions"><button class="btn" data-save>${$t`${icon('check')}Speichern`}</button></div>`;
    fitText(root.querySelector('textarea[name="note"]'));
  };

  // Uebung irgendwo auf der Karte gedrueckt halten (ausser in den Feldern) -> Karten werden etwas kompakter
  // (ohne Notiz und Supersatz-Knoepfe), die angehobene folgt dem Finger, die anderen gleiten an ihren Platz,
  // am Rand scrollt die Seite mit. Beim Ablegen bleibt die Karte, wo sie losgelassen wurde.
  const offHold = holdSort(root, {
    scroller: () => document.scrollingElement,
    list: () => root.querySelector('#tpl-list'),
    card: '.tpl-item',
    handle: '.tpl-card',
    bounds: () => {
      const h = root.querySelector('.topbar'), a = root.querySelector('.sticky-actions');
      return { top: h ? h.getBoundingClientRect().bottom : 0, bottom: a ? a.getBoundingClientRect().top + 14 : window.innerHeight };
    },
    onLift: () => {
      const a = document.activeElement;
      if (a && a.matches && a.matches('input, textarea')) a.blur();
      readTop();
      root.classList.add('reordering');
    },
    onDrop: (order, el, changed) => {
      const tops = new Map([...root.querySelectorAll('#tpl-list > .tpl-item')].map((c) => [c.dataset.block, c.getBoundingClientRect().top]));
      root.classList.remove('reordering');
      if (changed) t.items = order.map((k) => t.items[Number(k)]);
      draw();
      // Neue Karte k zeigt die Uebung, die vorher an Stelle order[k] stand
      const els = [...root.querySelectorAll('#tpl-list > .tpl-item')];
      const moved = els[order.indexOf(el.dataset.block)];
      if (moved && tops.has(el.dataset.block)) window.scrollBy(0, moved.getBoundingClientRect().top - tops.get(el.dataset.block));
      glide(new Map(els.map((c, k) => [c, tops.get(order[k])]).filter(([, top]) => top != null)));
    },
  });

  const readTop = () => {
    const n = root.querySelector('input[name="name"]');
    const no = root.querySelector('textarea[name="note"]');
    if (n) t.name = n.value;
    if (no) t.note = no.value;
  };
  /**
   * Eine Karte neu fuellen. Sie selbst bleibt stehen, damit Druecken und Farbkreis (components/press.js) zu Ende laufen;
   * der Kreis waechst dabei auf die neue Groesse, sonst faerbte sich nur ein Teil.
   */
  const refill = (i, info) => {
    const item = root.querySelectorAll('#tpl-list > .tpl-item')[i], next = el(itemHTML(t.items[i], i, info));
    if (!item) return;
    const card = item.querySelector('.tpl-card'), inks = card.querySelectorAll(':scope > .ink');
    item.classList.toggle('open', next.classList.contains('open'));
    card.replaceChildren(...next.querySelector('.tpl-card').childNodes, ...inks);
    inks.forEach((k) => k.style.setProperty('--d', `${2 * Math.ceil(Math.hypot(card.offsetWidth, card.offsetHeight))}px`));
  };
  /** Uebung auf- oder zuklappen; die angetippte bleibt dabei unter dem Finger, die anderen gleiten */
  const fold = (i, keys) => {
    readTop();
    const cards = () => [...root.querySelectorAll('#tpl-list > .tpl-item')];
    const tops = cards().map((c) => c.getBoundingClientRect().top);
    const was = t.items.indexOf(D.open), info = groupInfo(t.items);
    D.open = was === i ? null : t.items[i];
    if (was >= 0 && was !== i) refill(was, info);
    refill(i, info);
    window.scrollBy(0, cards()[i].getBoundingClientRect().top - tops[i]);
    glide(new Map(cards().map((c, k) => [c, tops[k]])));
    if (keys) root.querySelector(`[data-fold="${i}"]`).focus({ preventScroll: true });
    // Reicht die offene Karte hinter „Speichern“, rueckt sie nach
    const c = cards()[i].firstElementChild.getBoundingClientRect(), save = root.querySelector('.sticky-actions .btn').getBoundingClientRect().top;
    if (D.open && c.bottom > save - 12) window.scrollBy({ top: Math.min(c.bottom - save + 12, c.top - 120), behavior: 'smooth' });
  };
  const isDirty = () => { readTop(); return JSON.stringify(clean(t)) !== D.original; };

  async function pickRoutine() {
    readTop();
    const v = await actionSheet({
      title: $t('Fertige Routine'),
      actions: [...routines().map((r) => ({ label: r.name, value: r.id })), { label: $t('Neue Routine'), value: 'neu', icon: 'plus' }],
    });
    if (v === 'neu') { routineDone.onSaved = (id) => { t.mobility = id; }; navigate('#/routine/neu'); } else if (v) { t.mobility = v; draw(); }
  }
  async function routineMenu() {
    readTop();
    const r = routine(t.mobility);
    const v = await actionSheet({
      title: r.name,
      actions: [
        { label: $t('Routine bearbeiten'), value: 'edit', icon: 'pencil' },
        { label: $t('Andere Routine wählen'), value: 'pick', icon: 'swap' },
        { label: $t('Entfernen'), value: 'remove', icon: 'trash', danger: true },
      ],
    });
    if (v === 'edit') navigate(`#/routine/${r.id}`);
    if (v === 'pick') pickRoutine();
    if (v === 'remove') {
      t.mobility = '';
      draw();
      undo = undoBar($t`${r.name} entfernt`, () => { readTop(); t.mobility = r.id; draw(); });
    }
  }

  async function addExercises() {
    readTop();
    const res = await pickExercises({ title: $t('Übungen hinzufügen'), multi: true });
    res.ids.forEach((id) => t.items.push(newTemplateItem(id)));
    if (res.ids.length === 1) D.open = t.items[t.items.length - 1]; // eine einzelne neue Uebung ist gleich offen
    if (res.create != null) {
      prefill.name = res.create;
      prefill.onSaved = (id) => { t.items.push(D.open = newTemplateItem(id)); };
      navigate('#/neue-uebung');
      return;
    }
    if (res.ids.length) {
      draw();
      const last = root.querySelector('.tpl-item:last-child');
      if (last) last.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  let undo = null; // „Rückgängig“ im Entwurf, gilt nur auf dieser Seite
  async function itemMenu(i) {
    readTop();
    const it = t.items[i];
    const ex = db.exercise(it.exerciseId);
    const v = await actionSheet({
      title: ex ? ex.name : '',
      actions: [
        { label: $t('Übung tauschen'), value: 'swap', icon: 'swap' },
        { label: $t('Entfernen'), value: 'remove', icon: 'trash', danger: true },
      ],
    });
    if (v === 'swap') {
      const res = await pickExercises({ title: $t('Übung tauschen'), multi: false });
      if (res.ids[0]) {
        const fresh = newTemplateItem(res.ids[0]);
        D.open = t.items[i] = { ...it, exerciseId: res.ids[0], warmup: undefined, startKg: null, repsMin: it.repsMin ?? fresh.repsMin, repsMax: it.repsMax ?? fresh.repsMax, seconds: fresh.seconds, km: null };
        draw();
      } else if (res.create != null) {
        prefill.name = res.create;
        prefill.onSaved = (id) => { D.open = t.items[i] = { ...it, exerciseId: id, warmup: undefined, startKg: null }; };
        navigate('#/neue-uebung');
      }
    }
    if (v === 'remove') {
      const putBack = takeItem(() => t.items, i);
      draw();
      undo = undoBar($t`${ex ? ex.name : $t('Übung')} entfernt`, () => { readTop(); putBack(); draw(); });
    }
  }

  async function save() {
    readTop();
    if (!t.name.trim() || !t.items.length) {
      D.showErrors = true;
      draw();
      if (!t.name.trim()) root.querySelector('input[name="name"]').focus();
      else toast($t('Füge mindestens eine Übung hinzu'));
      return;
    }
    t.items.forEach((it) => {
      if (it.repsMin != null && it.repsMax == null) it.repsMax = it.repsMin;
      if (it.repsMax != null && it.repsMin == null) it.repsMin = it.repsMax;
      if (it.repsMin != null && it.repsMax != null && it.repsMin > it.repsMax) [it.repsMin, it.repsMax] = [it.repsMax, it.repsMin];
    });
    normalizeGroups(t.items);
    if (!routine(t.mobility)) t.mobility = ''; // zwischendurch geloescht
    t.name = t.name.trim().replace(/\s+/g, ' ');
    t.note = (t.note || '').trim();
    if (store) { store.put(clean(t)); draft = null; goBack(home); return; }
    const before = db.template(t.id);
    await altNewDays(t.id, planDays(before), planDays(t));
    await db.putTemplate(clean(t));
    await notesToExercises(t, JSON.parse(D.original));
    // Umbenannt: bisherige Workouts aus dieser Vorlage zeigen im Verlauf den neuen Namen
    // (nur die, deren Name nicht von Hand geaendert wurde)
    if (before && before.name !== t.name) {
      const renamed = db.state.sessions
        .filter((s) => s.templateId === t.id && s.name === before.name)
        .map((s) => ({ ...s, name: t.name }));
      if (renamed.length) await db.bulkPut({ sessions: renamed });
    }
    draft = null;
    toast($t('Gespeichert'));
    goBack(home);
  }

  let seen = db.state.settings.routines;
  const bottom = () => { const a = root.querySelector('.sticky-actions'); return a ? a.getBoundingClientRect().top + 14 : window.innerHeight; };
  draw();
  const offs = [
    db.subscribe(() => { if (seen !== db.state.settings.routines) { seen = db.state.settings.routines; readTop(); draw(); } }), // geloeschte Routine kommt mit „Rückgängig“ wieder
    on(root, 'input', 'input[name="name"]', (e, n) => {
      t.name = n.value;
      if (D.showErrors && n.value.trim()) { n.classList.remove('invalid'); const p = n.parentElement.querySelector('.field-error'); if (p) p.remove(); }
    }),
    on(root, 'input', 'textarea[name="note"]', (e, n) => { t.note = n.value; fitText(n); }),
    bindWarmList(root, 'warmup', { items: () => t.warmupItems, draw, before: readTop, first: ['cardio'], title: $t('Aufwärmen'), bottom }),
    bindWarmList(root, 'mobility', { items: () => t.mobilityItems, draw, before: readTop, first: ['stretching'], title: $t('Mobility'), bottom }),
    on(root, 'click', '[data-mob-pick]', pickRoutine),
    on(root, 'click', '[data-mob-menu]', routineMenu),
    on(root, 'click', '[data-tday]', (e, b) => {
      const d = Number(b.dataset.tday);
      t.days = planDays({ days: t.days.includes(d) ? t.days.filter((x) => x !== d) : [...t.days, d] });
      b.classList.toggle('on', t.days.includes(d));
      b.setAttribute('aria-pressed', t.days.includes(d));
    }),
    on(root, 'input', '[data-reps]', (e, inp) => {
      const clean = inp.value.replace(/\D/g, '').slice(0, 3);
      if (clean !== inp.value) inp.value = clean;
      t.items[Number(inp.dataset.i)][inp.dataset.reps] = intOrNull(clean);
    }),
    on(root, 'change', '[data-reps]', (e, inp) => {
      const it = t.items[Number(inp.dataset.i)];
      if (it.repsMin != null && it.repsMax != null && it.repsMin > it.repsMax) {
        [it.repsMin, it.repsMax] = [it.repsMax, it.repsMin];
        const wrap = inp.closest('.reps-range');
        wrap.querySelector('[data-reps="repsMin"]').value = it.repsMin;
        wrap.querySelector('[data-reps="repsMax"]').value = it.repsMax;
      }
    }),
    on(root, 'input', '[data-secs]', (e, inp) => {
      const clean = inp.value.replace(/\D/g, '').slice(0, 4);
      if (clean !== inp.value) inp.value = clean;
      t.items[Number(inp.dataset.i)].seconds = parseInt(clean, 10) || null;
    }),
    on(root, 'input', '[data-km]', (e, inp) => { const v = parseNum(inp.value); t.items[Number(inp.dataset.i)].km = v > 0 && v < 1000 ? v : null; }),
    on(root, 'input', '[data-min]', (e, inp) => { const v = parseNum(inp.value); t.items[Number(inp.dataset.i)].seconds = v > 0 && v < 1440 ? Math.round(v * 60) : null; }),
    on(root, 'input', '[data-start-kg]', (e, inp) => {
      const it = t.items[Number(inp.dataset.i)], v = parseW(inp.value), last = lastKg(it.exerciseId);
      // Leer oder wie beim letzten Mal: nichts Eigenes, es zaehlt weiter das letzte Gewicht
      const own = v != null && v >= 0 && v <= 1000 && !(last != null && v === parseW(wInput(last)));
      it.startKg = own ? v : null;
      if (own) it.startAt = new Date().toISOString(); else delete it.startAt;
    }),
    on(root, 'change', '[data-start-kg]', (e, inp) => {
      const it = t.items[Number(inp.dataset.i)], last = lastKg(it.exerciseId);
      if (it.startKg == null && last != null) inp.value = wInput(last);
    }),
    on(root, 'input', '[data-note]', (e, inp) => { t.items[Number(inp.dataset.note)].note = inp.value; }),
    on(root, 'keydown', 'input', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }),
    on(root, 'click', '[data-step]', (e, b) => {
      const i = Number(b.dataset.i);
      const it = t.items[i];
      it.sets = clamp((it.sets || 0) + Number(b.dataset.step), 1, 20);
      root.querySelector(`[data-sets="${i}"]`).textContent = it.sets;
    }),
    on(root, 'click', '[data-link]', (e, b) => { readTop(); toggleLink(t.items, Number(b.dataset.link)); draw(); }),
    on(root, 'click', '[data-fold]', (e, b) => fold(Number(b.dataset.fold), e.detail === 0)),
    on(root, 'click', '[data-more]', (e, b) => itemMenu(Number(b.dataset.more))),
    on(root, 'click', '[data-add]', () => addExercises()),
    on(root, 'click', '[data-save]', () => save()),
    on(root, 'click', '[data-delete]', async () => {
      const ok = await confirmSheet({ title: $t`„${existing.name}“ löschen?`, message: store ? $t('Es kommt dann nicht in deinen neuen Plan.') : $t('Deine bisherigen Workouts bleiben im Verlauf erhalten.'), confirm: $t('Löschen'), danger: true });
      if (!ok) return;
      if (store) {
        const back = store.remove(existing.id);
        draft = null;
        goBack(home);
        undoBar($t`„${existing.name}“ gelöscht`, back);
        return;
      }
      const old = db.template(existing.id) || existing;
      await db.deleteTemplate(existing.id);
      draft = null;
      goBack(home);
      undoBar($t`„${old.name}“ gelöscht`, () => db.putTemplate(old));
    }),
    on(root, 'click', '[data-cancel]', async () => {
      if (isDirty() && !(await confirmSheet({ title: $t('Änderungen verwerfen?'), confirm: $t('Verwerfen'), cancel: $t('Weiter bearbeiten'), danger: true }))) return;
      draft = null;
      goBack(home);
    }),
  ];
  return () => { offs.forEach((f) => f()); offHold(); root.classList.remove('reordering'); if (undo) undo.close(); };
}
