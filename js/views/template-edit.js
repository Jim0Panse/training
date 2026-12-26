// Workout-Vorlage anlegen / bearbeiten: Name, Hinweis, feste Wochentage (Wochenplan), Uebungen (Karte gedrueckt halten
// und ziehen zum Sortieren, wie im laufenden Workout: lib/hold-sort.js),
// pro Uebung Saetze, Wdh. von–bis (bei Zeituebungen die Zielzeit, bei Cardio Strecke und Zeit), Startgewicht, Notiz; Supersatz zwischen zwei Uebungen
// verbinden/loesen.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { actionSheet, confirmSheet } from '../components/sheet.js';
import { pickExercises } from '../components/exercise-picker.js';
import { groupInfo, toggleLink, normalizeGroups, takeItem, newTemplateItem, noteOf } from '../lib/workout.js';
import { undoBar } from '../components/undo.js';
import { holdSort, glide } from '../lib/hold-sort.js';
import { on, esc, uid, toast, clamp } from '../lib/dom.js';
import { parseNum, parseW, wInput, numToInput, wu } from '../lib/format.js';
import { isWeighted } from '../lib/stats.js';
import { icon } from '../lib/icons.js';
import { navigate, goBack } from '../router.js';
import { prefill } from './exercise-edit.js';
import { MOBILITY, MOBILITY_OPTIONS } from '../data/mobility.js';
import { planDays, altNewDays } from '../lib/plan.js';
import { dayChipsHTML, busyText } from '../components/plan-parts.js';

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
 * in jedem Workout mit dieser Uebung und auf ihrer Seite unter „Übungen“.
 */
async function notesToExercises(t, original) {
  const old = new Map((original.items || []).map((it) => [it.exerciseId, (it.note || '').trim()]));
  for (const it of t.items) {
    const note = (it.note || '').trim();
    const ex = db.exercise(it.exerciseId);
    if (!note || !ex || old.get(it.exerciseId) === note) continue;
    const cur = (ex.note || '').trim();
    if (cur.includes(note)) continue;
    await db.putExercise({ ...ex, note: (cur ? `${cur}\n${note}` : note).slice(0, 300) });
  }
}

export function render(root, params, { isBack } = {}) {
  root.classList.add('has-topbar');
  const isNew = params.id === 'neu';
  const existing = isNew ? null : db.template(params.id);
  if (!isNew && !existing) {
    root.innerHTML = `<header class="topbar"><button class="icon-btn" data-back="#/workout-auswahl" aria-label="${$t('Zurück')}">${icon('chevronLeft')}</button><h1 class="topbar-title">${$t('Workout')}</h1><span></span></header>
      <div class="empty"><strong>${$t('Workout nicht gefunden')}</strong></div>`;
    return;
  }
  if (!(isBack && draft && draft.key === params.id)) {
    const t = existing
      ? JSON.parse(JSON.stringify(existing))
      : { id: uid(), name: '', builtIn: false, order: Math.max(-1, ...db.state.templates.map((x) => x.order ?? 0)) + 1, note: '', cardNote: '', items: [] };
    t.note = noteOf(t);
    t.cardNote = '';
    t.days = planDays(t);
    t.warmup = t.warmup || '';
    t.mobility = MOBILITY[t.mobility] ? t.mobility : '';
    t.items.forEach((it) => { it.note = it.note || ''; });
    draft = { key: params.id, t, original: JSON.stringify(t), showErrors: false };
  }
  const D = draft;
  const t = D.t;
  // data-block = Index der Uebung (Kennung beim Umsortieren, lib/hold-sort.js)
  const itemHTML = (it, i, info) => {
    const ex = db.exercise(it.exerciseId);
    const g = info[i];
    const linked = info[i] && info[i + 1] && it.supersetGroup === t.items[i + 1].supersetGroup;
    const reps = !ex || REP_BASED.has(ex.tracking);
    return `<div class="tpl-item ${g ? 'in-ss' : ''} ${g && g.first ? 'ss-first' : ''} ${g && g.last ? 'ss-last' : ''}" data-idx="${i}" data-block="${i}">
      <div class="card tpl-card">
        <div class="tpl-top">
          <div class="grow">
            <div class="tpl-name">${g ? `<span class="ss-badge">${g.letter}${g.pos}</span>` : ''}${esc(ex ? ex.name : $t('Unbekannte Übung'))}</div>
            ${ex && ex.archived ? '<div class="row-sub">' + $t('Archiviert') + '</div>' : ''}
          </div>
          <button class="icon-btn plain sm" type="button" data-more="${i}" aria-label="${$t('Optionen')}">${icon('more')}</button>
          <span class="ex-grip" aria-hidden="true">${icon('grip')}</span>
        </div>
        <div class="tpl-fields">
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
          ${ex && isWeighted(ex) ? `<label class="tpl-field"><span class="field-label">${$t('Startgewicht')}</span>
            <span class="reps-range"><input class="input input-sm wide" data-start-kg data-i="${i}" type="text" inputmode="decimal" value="${it.startKg != null ? esc(wInput(it.startKg)) : ''}" placeholder="–" aria-label="${$t`Startgewicht in ${wu()}`}"><span>${wu()}</span></span></label>` : ''}
        </div>
        <input class="input input-sm tpl-note" data-note="${i}" type="text" value="${esc(it.note)}" placeholder="${$t('Notiz (optional)')}" aria-label="${$t('Notiz')}" enterkeyhint="done">
      </div>
      ${i < t.items.length - 1 ? `<div class="link-zone"><button type="button" class="ss-link ${linked ? 'on' : ''}" data-link="${i}">${icon(linked ? 'unlink' : 'link')}${linked ? $t('Supersatz lösen') : $t('Supersatz')}</button></div>` : ''}
    </div>`;
  };

  const draw = () => {
    const info = groupInfo(t.items);
    const nameErr = D.showErrors && !t.name.trim();
    const itemsErr = D.showErrors && !t.items.length;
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
          <textarea class="input" name="note" rows="2" maxlength="300" placeholder="${$t('z. B. Fokus: Beinpresse steigern')}">${esc(t.note || '')}</textarea>
          <span class="field-hint">${$t('Steht auf der Karte des Workouts und oben im Training.')}</span>
        </label>
        <div class="field">
          <span class="field-label">${$t('Feste Wochentage (optional)')}</span>
          ${dayChipsHTML(t.days, 'tday')}
          ${busyText(t.id) ? `<span class="field-hint">${esc(busyText(t.id))}</span>` : ''}
        </div>
        <label class="field">
          <span class="field-label">${$t('Aufwärmen (optional)')}</span>
          <input class="input" name="warmup" type="text" autocomplete="off" enterkeyhint="done" maxlength="160" value="${esc(t.warmup)}" placeholder="${$t('z. B. 3–5 min Crosstrainer')}">
        </label>
        <div class="field">
          <span class="field-label">${$t('Mobility-Routine')}</span>
          <div class="seg" role="group" aria-label="${$t('Mobility-Routine')}">${MOBILITY_OPTIONS.map(([k, l]) => `<button type="button" class="${t.mobility === k ? 'on' : ''}" data-mob="${k}">${l}</button>`).join('')}</div>
          ${MOBILITY[t.mobility] ? `<span class="field-hint">${MOBILITY[t.mobility].items.map((m) => esc(m.name)).join('\u2003')}</span>` : ''}
        </div>
      </div>
      <h2 class="section-title">${$t('Übungen')} <span class="count">${t.items.length || ''}</span></h2>
      ${t.items.length ? `<div class="tpl-list" id="tpl-list">${t.items.map((it, i) => itemHTML(it, i, info)).join('')}</div>` : `<div class="card empty ${itemsErr ? 'invalid' : ''}"><strong>${$t('Noch keine Übungen')}</strong>${$t('Füge Übungen hinzu; gedrückt halten und ziehen sortiert sie.')}</div>`}
      ${t.items.some((it) => { const ex = db.exercise(it.exerciseId); return ex && isWeighted(ex); }) ? `<p class="field-hint mt-12">${$t('Das Startgewicht gilt, solange du eine Übung noch nie gemacht hast. Danach zählt dein letztes Gewicht.')}</p>` : ''}
      <button class="btn btn-card mt-12" data-add>${$t`${icon('plus')}Übung hinzufügen`}</button>
      ${t.items.length > 1 ? '<p class="small muted center mt-12">' + $t('Übung gedrückt halten und ziehen zum Sortieren\u2003„Supersatz“ verbindet zwei Übungen') + '</p>' : ''}
      ${existing ? `<button class="btn btn-text danger mt-12" data-delete>${$t`${icon('trash')}Workout löschen`}</button>` : ''}
      <div class="sticky-actions"><button class="btn" data-save>${$t`${icon('check')}Speichern`}</button></div>`;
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
    const wu = root.querySelector('input[name="warmup"]');
    if (n) t.name = n.value;
    if (no) t.note = no.value;
    if (wu) t.warmup = wu.value;
  };
  const isDirty = () => { readTop(); return JSON.stringify(t) !== D.original; };

  async function addExercises() {
    readTop();
    const res = await pickExercises({ title: $t('Übungen hinzufügen'), multi: true });
    res.ids.forEach((id) => t.items.push(newTemplateItem(id)));
    if (res.create != null) {
      prefill.name = res.create;
      prefill.onSaved = (id) => { t.items.push(newTemplateItem(id)); };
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
        t.items[i] = { ...it, exerciseId: res.ids[0], warmup: undefined, startKg: null, repsMin: it.repsMin ?? fresh.repsMin, repsMax: it.repsMax ?? fresh.repsMax, seconds: fresh.seconds, km: null };
        draw();
      } else if (res.create != null) {
        prefill.name = res.create;
        prefill.onSaved = (id) => { t.items[i] = { ...it, exerciseId: id, warmup: undefined, startKg: null }; };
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
    t.name = t.name.trim().replace(/\s+/g, ' ');
    t.note = (t.note || '').trim();
    t.warmup = (t.warmup || '').trim().replace(/\s+/g, ' ');
    const before = db.template(t.id);
    await altNewDays(t.id, planDays(before), planDays(t));
    await db.putTemplate(t);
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
    goBack('#/workout-auswahl');
  }

  draw();
  const offs = [
    on(root, 'input', 'input[name="name"]', (e, n) => {
      t.name = n.value;
      if (D.showErrors && n.value.trim()) { n.classList.remove('invalid'); const p = n.parentElement.querySelector('.field-error'); if (p) p.remove(); }
    }),
    on(root, 'input', 'textarea[name="note"]', (e, n) => { t.note = n.value; }),
    on(root, 'input', 'input[name="warmup"]', (e, n) => { t.warmup = n.value; }),
    on(root, 'click', '[data-mob]', (e, b) => { readTop(); t.mobility = b.dataset.mob; draw(); }),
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
    on(root, 'input', '[data-start-kg]', (e, inp) => { const v = parseW(inp.value); t.items[Number(inp.dataset.i)].startKg = v != null && v >= 0 && v <= 1000 ? v : null; }),
    on(root, 'input', '[data-note]', (e, inp) => { t.items[Number(inp.dataset.note)].note = inp.value; }),
    on(root, 'keydown', 'input', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }),
    on(root, 'click', '[data-step]', (e, b) => {
      const i = Number(b.dataset.i);
      const it = t.items[i];
      it.sets = clamp((it.sets || 0) + Number(b.dataset.step), 1, 20);
      root.querySelector(`[data-sets="${i}"]`).textContent = it.sets;
    }),
    on(root, 'click', '[data-link]', (e, b) => { readTop(); toggleLink(t.items, Number(b.dataset.link)); draw(); }),
    on(root, 'click', '[data-more]', (e, b) => itemMenu(Number(b.dataset.more))),
    on(root, 'click', '[data-add]', () => addExercises()),
    on(root, 'click', '[data-save]', () => save()),
    on(root, 'click', '[data-delete]', async () => {
      const ok = await confirmSheet({ title: $t`„${existing.name}“ löschen?`, message: $t('Deine bisherigen Workouts bleiben im Verlauf erhalten.'), confirm: $t('Löschen'), danger: true });
      if (!ok) return;
      const old = db.template(existing.id) || existing;
      await db.deleteTemplate(existing.id);
      draft = null;
      goBack('#/workout-auswahl');
      undoBar($t`„${old.name}“ gelöscht`, () => db.putTemplate(old));
    }),
    on(root, 'click', '[data-cancel]', async () => {
      if (isDirty() && !(await confirmSheet({ title: $t('Änderungen verwerfen?'), confirm: $t('Verwerfen'), cancel: $t('Weiter bearbeiten'), danger: true }))) return;
      draft = null;
      goBack('#/workout-auswahl');
    }),
  ];
  return () => { offs.forEach((f) => f()); offHold(); root.classList.remove('reordering'); if (undo) undo.close(); };
}
