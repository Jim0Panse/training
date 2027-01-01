// Uebung anlegen / bearbeiten: Name, Muskeln per Figur (1x Haupt, 2x Neben, 3x weg) + Chips,
// Kategorie, Equipment, Erfassungsart (Vorschlag), Schalter fuer die Empfehlung von mehr Gewicht, Notiz.
// Ganz unten bei bestehenden Uebungen: Archivieren (schon trainiert) bzw. Loeschen.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { bodyMapHTML, applyClasses, turnFigure, legendSelect, musclesIn } from '../components/body-map.js';
import { openMusclePicker, pickMuscle, pickHint } from '../components/muscle-picker.js';
import { MUSCLES, MUSCLE, MUSCLE_GROUPS } from '../data/muscles.js';
import { CATEGORIES, EQUIPMENT, TRACKING, DEFAULT_INCREMENT, suggestTracking, trackingAllowed } from '../data/exercises.js';
import { confirmSheet } from '../components/sheet.js';
import { on, esc, uid, toast, fitText } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate, goBack, forgetPage } from '../router.js';
import { undoBar } from '../components/undo.js';
import { exerciseUseCount } from '../lib/stats.js';
import { findSameName } from '../lib/exercise-search.js';
import { normalizeGroups } from '../lib/workout.js';

/** Vorbelegung fuer „neue Uebung“ (z. B. Suchbegriff) und Rueckmeldung an die Uebungsauswahl */
export const prefill = { name: '', onSaved: null };

const NEEDS_PRIMARY = (cat) => cat === 'kraft' || cat === 'plyometrie';
const WEIGHTED = (t) => t === 'gewicht_wdh' || t === 'zusatzgewicht_wdh';
const ORDERED_MUSCLES = MUSCLE_GROUPS.flatMap((g) => g.muscles);

/** Uebung aus allen Workouts nehmen -> Funktion, die sie dort wieder einsetzt */
async function removeFromTemplates(exId) {
  const tpls = db.state.templates.filter((t) => t.items.some((it) => it.exerciseId === exId));
  for (const t of tpls) {
    await db.putTemplate({ ...t, items: normalizeGroups(t.items.filter((it) => it.exerciseId !== exId).map((it) => ({ ...it }))) });
  }
  return async () => { for (const t of tpls) if (db.template(t.id)) await db.putTemplate(t); };
}

let figView = 'front';

export function render(root, params) {
  root.classList.add('has-topbar');
  const existing = params.id ? db.exercise(params.id) : null;
  if (params.id && !existing) {
    root.innerHTML = `<header class="topbar"><button class="icon-btn" data-back="#/uebungen" aria-label="${$t('Zurück')}">${icon('chevronLeft')}</button><h1 class="topbar-title">${$t('Übung')}</h1><span></span></header>
      <div class="empty"><strong>${$t('Übung nicht gefunden')}</strong></div>`;
    return;
  }
  const onSaved = prefill.onSaved;
  const d = existing
    ? { ...existing, primary: [...existing.primary], secondary: [...existing.secondary] }
    : { name: prefill.name || '', primary: [], secondary: [], category: 'kraft', equipment: 'langhantel', tracking: 'gewicht_wdh', incrementKg: 2.5, note: '' };
  d.noHint = !!d.noHint;
  prefill.name = ''; prefill.onSaved = null;
  if (!trackingAllowed(d.category, d.tracking)) d.tracking = suggestTracking(d.category, d.equipment);
  let trackingTouched = !!existing && d.tracking !== suggestTracking(d.category, d.equipment);
  const incTouched = !!existing && d.incrementKg !== DEFAULT_INCREMENT[d.equipment]; // Stufen des Geraets, nur noch zum Runden des Aufwaermgewichts
  const original = JSON.stringify(d);
  let showErrors = false;
  let lastTap = '';
  let listOpen = false; // Muskelliste unter der Figur

  const state = (m) => (d.primary.includes(m) ? 'pri' : d.secondary.includes(m) ? 'sec' : '');
  const classes = () => Object.fromEntries(MUSCLES.map((m) => [m.id, state(m.id)]));
  const pick = (m) => {
    const r = pickMuscle(d, m);
    Object.assign(d, { primary: r.primary, secondary: r.secondary });
    return (lastTap = r.status);
  };
  const errors = () => ({
    name: !d.name.trim() ? $t('Bitte gib einen Namen ein.') : '',
    muscles: NEEDS_PRIMARY(d.category) && !d.primary.length ? $t('Wähle mindestens einen Hauptmuskel.') : '',
  });

  const chip = (attr, val, label, on) => `<button type="button" class="chip ${on ? 'on' : ''}" ${attr}="${val}">${esc(label)}</button>`;
  // Nur die Muskeln, die man in der gezeigten Ansicht sieht
  const muscleChips = () => ORDERED_MUSCLES.filter((m) => musclesIn(figView).has(m)).map((m) => {
    const s = state(m);
    return `<button type="button" class="chip m-chip ${s}" data-mchip="${m}" aria-pressed="${!!s}">${esc(MUSCLE[m].name)}${s ? `<small>${s === 'pri' ? $t('Haupt') : $t('Neben')}</small>` : ''}</button>`;
  }).join('');

  // Auch die der anderen Koerperseite, damit man die ganze Auswahl sieht, ohne aufzuklappen
  const chosen = () => [...d.primary, ...d.secondary].map((m) => esc(MUSCLE[m].name)).join(', ') || $t('Noch kein Muskel gewählt');

  const recHint = () => (d.noHint
    ? $t('Das Faultier sagt dir bei dieser Übung nicht, wann es Zeit für mehr Gewicht ist.')
    : $t('Sobald du die Zielwiederholungen schaffst, rät dir das Faultier zu mehr Gewicht.'));

  const removeHTML = () => {
    if (!existing || existing.archived) return '';
    const used = exerciseUseCount(existing.id) > 0;
    return `<button class="btn btn-text danger mt-12" type="button" data-remove>${icon(used ? 'layers' : 'trash')}${used ? $t('Übung archivieren') : $t('Übung löschen')}</button>`;
  };

  /** Den Namen traegt schon eine Uebung: oeffnen oder, wenn man gerade eine auswaehlt, gleich nehmen */
  const sameHTML = () => {
    const same = findSameName(d.name, existing ? existing.id : null);
    return same ? `<div class="info-note same-name">${icon('info')}<span class="grow">${$t`„${esc(same.name)}“ gibt es schon.`}</span><button class="link-btn" type="button" data-open-same="${esc(same.id)}">${onSaved ? $t('Diese nehmen') : $t('Öffnen')}</button></div>` : '';
  };

  const draw = () => {
    const err = showErrors ? errors() : {};
    root.innerHTML = `
      <header class="topbar">
        <button class="icon-btn" data-cancel aria-label="${$t('Abbrechen')}">${icon('chevronLeft')}</button>
        <h1 class="topbar-title">${existing ? $t('Übung bearbeiten') : $t('Neue Übung')}</h1><span></span>
      </header>
      <form class="stack form" novalidate>
        <label class="field">
          <span class="field-label">${$t('Name')}</span>
          <input class="input ${err.name ? 'invalid' : ''}" name="name" type="text" autocomplete="off" enterkeyhint="done" value="${esc(d.name)}" placeholder="${$t('z. B. Schrägbankdrücken')}" maxlength="80">
          ${err.name ? `<span class="field-error">${err.name}</span>` : ''}
        </label>
        <div data-same aria-live="polite">${sameHTML()}</div>

        <section class="card muscle-pick ${err.muscles ? 'invalid' : ''}">
          <div class="row-flex">
            <div class="grow"><div class="card-title">${$t('Muskeln')}</div><div class="card-sub">${pickHint()}</div></div>
            <button type="button" class="btn btn-secondary btn-sm mp-open" data-bigpick aria-label="${$t('Vollbild')}">${icon('expand')}</button>
          </div>
          <div class="seg sm mt-12" role="tablist" aria-label="${$t('Ansicht')}">
            <button type="button" data-view="front" class="${figView === 'front' ? 'on' : ''}">${$t('Vorne')}</button>
            <button type="button" data-view="back" class="${figView === 'back' ? 'on' : ''}">${$t('Hinten')}</button>
          </div>
          <div class="edit-fig mt-12">${bodyMapHTML({ classes: classes(), cls: 'tappable single', views: [figView], labels: false, hit: true })}</div>
          <p class="tap-status" aria-live="polite">${esc(lastTap)}</p>
          ${legendSelect()}
          <button class="m-fold" type="button" data-mfold aria-expanded="${listOpen}" aria-controls="m-list"><span class="grow"><span class="row-title">${$t('Muskelliste')}</span><span class="row-sub ellipsis" data-chosen>${chosen()}</span></span>${icon('chevronDown', 'chev')}</button>
          <div class="info-fold ${listOpen ? 'open' : ''}" id="m-list" ${listOpen ? '' : 'inert'}><div class="info-fold-in"><div class="chips m-chips">${muscleChips()}</div></div></div>
          ${err.muscles ? `<p class="field-error mt-8">${err.muscles}</p>` : ''}
        </section>

        <div class="field">
          <span class="field-label">${$t('Kategorie')}</span>
          <div class="chips">${Object.entries(CATEGORIES).map(([k, v]) => chip('data-cat', k, v, d.category === k)).join('')}</div>
        </div>
        <div class="field">
          <span class="field-label">${$t('Equipment')}</span>
          <div class="chips">${Object.entries(EQUIPMENT).map(([k, v]) => chip('data-eq', k, v, d.equipment === k)).join('')}</div>
        </div>
        <div class="field">
          <span class="field-label">${$t('Erfassung')}</span>
          <div class="chips">${Object.entries(TRACKING).filter(([k]) => trackingAllowed(d.category, k)).map(([k, v]) => chip('data-tr', k, v, d.tracking === k)).join('')}</div>
        </div>
        ${WEIGHTED(d.tracking) ? `
        <div class="field">
          <label class="field">
            <span class="field-label">${$t('Empfehlung')}</span>
            <span class="input inc-rec"><span data-rec-state>${d.noHint ? $t('Aus') : $t('An')}</span>
              <span class="switch"><input type="checkbox" name="rec" ${d.noHint ? '' : 'checked'}><span></span></span></span>
          </label>
          <span class="field-hint" data-rec-hint>${recHint()}</span>
        </div>` : ''}
        ${d.category === 'stretching' ? `
        <label class="field">
          <span class="field-label">${$t('Wirkung')}</span>
          <textarea class="input" name="effect" rows="3" placeholder="${$t('Was bewirkt die Übung?')}">${esc(d.effect || '')}</textarea>
        </label>` : ''}
        <label class="field">
          <span class="field-label">${$t('Notiz')}</span>
          <textarea class="input slim" name="note" rows="1" placeholder="${$t('z. B. Sitz Stufe 4')}">${esc(d.note)}</textarea>
        </label>
        <div class="info-note">${icon('info')}<span>${$t('Zielwiederholungen und geplante Sätze legst du im Workout fest.')}</span></div>
      </form>
      ${removeHTML()}
      <div class="sticky-actions"><button class="btn" data-save>${$t`${icon('check')}Speichern`}</button></div>`;
    fitText(root.querySelector('[name="note"]'));
  };

  const refreshMuscles = () => {
    applyClasses(root.querySelector('.edit-fig'), classes());
    root.querySelector('.m-chips').innerHTML = muscleChips();
    root.querySelector('[data-chosen]').innerHTML = chosen();
    root.querySelector('.tap-status').textContent = lastTap;
    if (showErrors) {
      const errMuscles = errors().muscles;
      const box = root.querySelector('.muscle-pick');
      box.classList.toggle('invalid', !!errMuscles);
      const p = box.querySelector('.field-error');
      if (p && !errMuscles) p.remove();
    }
  };
  const readInputs = () => {
    const f = root.querySelector('form');
    d.name = f.elements.name.value;
    d.note = f.elements.note.value;
    if (f.elements.effect && (d.effect || f.elements.effect.value)) d.effect = f.elements.effect.value;
  };
  /** Vorne/Hinten: nur die Figur und der Umschalter aendern sich, der Rest der Seite bleibt stehen */
  const showView = (v) => {
    figView = v;
    root.querySelectorAll('.seg [data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
    turnFigure(root.querySelector('.edit-fig'), v, classes());
  };
  const isDirty = () => { readInputs(); return JSON.stringify(d) !== original; };

  async function save() {
    readInputs();
    const err = errors();
    if (err.name || err.muscles) {
      showErrors = true;
      draw();
      const first = root.querySelector('.invalid');
      if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const ex = {
      ...(existing || { id: uid(), builtIn: false, archived: false }),
      name: d.name.trim().replace(/\s+/g, ' '),
      primary: d.primary,
      secondary: d.secondary.filter((m) => !d.primary.includes(m)),
      category: d.category,
      equipment: d.equipment,
      tracking: d.tracking,
      incrementKg: d.incrementKg,
      noHint: d.noHint,
      note: d.note.trim(),
    };
    if (d.effect != null) ex.effect = d.effect.trim();
    await db.putExercise(ex);
    toast(existing ? $t('Gespeichert') : $t('Übung angelegt'));
    if (onSaved) { onSaved(ex.id); goBack('#/uebungen'); return; }
    if (existing) goBack(`#/uebung/${ex.id}`);
    else navigate(`#/uebung/${ex.id}`, { replace: true });
  }

  /** Schon trainiert: archivieren (der Verlauf bleibt), sonst loeschen */
  async function remove() {
    const { id } = existing;
    const ex = db.exercise(id);
    const used = exerciseUseCount(id) > 0;
    const tpls = db.state.templates.filter((t) => t.items.some((it) => it.exerciseId === id));
    const notes = [
      used ? $t('Sie verschwindet aus der Auswahl, dein Verlauf bleibt vollständig erhalten.') : $t('Sie wurde noch nie trainiert und wird gelöscht.'),
      tpls.length ? tpls.length === 1 ? $t`Sie wird auch aus dem Workout „${tpls[0].name}“ entfernt.` : $t`Sie wird auch aus den Workouts „${tpls.map((t) => t.name).join($t('“, „'))}“ entfernt.` : '',
      used && isDirty() ? $t('Deine ungespeicherten Änderungen werden verworfen.') : '',
    ];
    const ok = await confirmSheet({ title: used ? $t('Übung archivieren?') : $t('Übung löschen?'), message: notes.filter(Boolean).join(' '), confirm: used ? $t('Archivieren') : $t('Löschen'), danger: true });
    if (!ok) return;
    const putBack = await removeFromTemplates(id);
    if (used) await db.putExercise({ ...ex, archived: true });
    else { await db.deleteExercise(id); forgetPage(`#/uebung/${id}`); } // ihre Detailseite gibt es nicht mehr
    goBack(used ? `#/uebung/${id}` : '#/uebungen');
    undoBar(used ? $t`${ex.name} archiviert` : $t`${ex.name} gelöscht`, async () => { await db.putExercise(ex); await putBack(); });
  }

  /** Vollbild; danach zeigt die Seite dieselbe Ansicht (vorne/hinten) wie zuletzt dort */
  const bigPick = async () => {
    const view = await openMusclePicker({ state, pick, view: figView });
    if (!root.isConnected) return;
    if (view !== figView) showView(view);
    refreshMuscles();
  };

  draw();
  const offs = [
    // Nur im Umschalter: Die Figur traegt selbst data-view (body-map.js)
    on(root, 'click', '.seg [data-view]', (e, b) => showView(b.dataset.view)),
    on(root, 'click', '[data-bigpick]', () => bigPick()),
    // Muskel antippen schaltet um, der Hintergrund der Figur oeffnet das Vollbild
    on(root, 'click', '.edit-fig', (e) => {
      const g = e.target.closest('[data-muscle]');
      if (!g) { bigPick(); return; }
      pick(g.dataset.muscle);
      refreshMuscles();
    }),
    on(root, 'click', '[data-mchip]', (e, b) => { pick(b.dataset.mchip); refreshMuscles(); }),
    on(root, 'click', '[data-mfold]', (e, b) => {
      const f = root.querySelector('#m-list');
      listOpen = !listOpen;
      b.setAttribute('aria-expanded', listOpen); f.classList.toggle('open', listOpen); f.inert = !listOpen;
    }),
    on(root, 'input', '[name="note"]', (e, f) => fitText(f)),
    on(root, 'click', '[data-cat]', (e, b) => {
      readInputs();
      d.category = b.dataset.cat;
      if (!trackingAllowed(d.category, d.tracking)) trackingTouched = false;
      if (!trackingTouched) d.tracking = suggestTracking(d.category, d.equipment);
      draw();
    }),
    on(root, 'click', '[data-eq]', (e, b) => {
      readInputs();
      d.equipment = b.dataset.eq;
      if (!trackingTouched) d.tracking = suggestTracking(d.category, d.equipment);
      if (!incTouched) d.incrementKg = DEFAULT_INCREMENT[d.equipment];
      draw();
    }),
    on(root, 'click', '[data-tr]', (e, b) => { readInputs(); d.tracking = b.dataset.tr; trackingTouched = true; draw(); }),
    on(root, 'change', 'input[name="rec"]', (e, inp) => {
      d.noHint = !inp.checked;
      root.querySelector('[data-rec-state]').textContent = d.noHint ? $t('Aus') : $t('An');
      root.querySelector('[data-rec-hint]').textContent = recHint();
    }),
    on(root, 'input', 'input[name="name"]', (e, inp) => {
      d.name = inp.value;
      root.querySelector('[data-same]').innerHTML = sameHTML();
      if (showErrors && root.querySelector('input[name="name"]').value.trim()) {
        root.querySelector('input[name="name"]').classList.remove('invalid');
        const p = root.querySelector('input[name="name"] + .field-error');
        if (p) p.remove();
      }
    }),
    on(root, 'click', '[data-open-same]', (e, b) => {
      const id = b.dataset.openSame;
      if (onSaved) { onSaved(id); goBack('#/uebungen'); } else navigate(`#/uebung/${id}`, { replace: true });
    }),
    on(root, 'submit', 'form', (e) => { e.preventDefault(); }),
    on(root, 'keydown', 'input', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }),
    on(root, 'click', '[data-save]', () => save()),
    on(root, 'click', '[data-remove]', remove),
    on(root, 'click', '[data-cancel]', async () => {
      if (isDirty() && !(await confirmSheet({ title: $t('Änderungen verwerfen?'), confirm: $t('Verwerfen'), cancel: $t('Weiter bearbeiten'), danger: true }))) return;
      goBack(existing ? `#/uebung/${existing.id}` : '#/uebungen');
    }),
  ];
  return () => offs.forEach((f) => f());
}
