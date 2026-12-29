// Workout-Detail (aus dem Verlauf): alle Uebungen und Saetze, Einschaetzung, Notiz, Rekorde.
// Bearbeiten: Werte korrigieren, Saetze hinzufuegen/loeschen, Satzart wechseln, Uebungen
// hinzufuegen/entfernen, Name, Einschaetzung und Notiz. Loeschen mit Bestaetigung. Beide Knoepfe stehen in der Kopfleiste,
// davor „Teilen“ (Bild des Workouts, components/share-sheet.js). Ein freies Workout laesst sich als Vorlage speichern.
// Ohne ID (Route #/nachtragen) legt dieselbe Seite ein Workout nach: gleich im Bearbeiten, mit Datum, Beginn und Dauer
// (lib/late-workout.js).
// Statistiken und Rekorde werden immer live berechnet und passen sich danach automatisch an.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { confirmSheet, actionSheet } from '../components/sheet.js';
import { pickExercises } from '../components/exercise-picker.js';
import { openShareSheet } from '../components/share-sheet.js';
import { saveTemplateHTML, openSaveTemplate } from '../components/save-template.js';
import { feelHTML, feelNoteHTML, bindFeel } from '../components/feel.js';
import { sessionVolume, sessionWorkSets, sessionDuration, sessionRecords, setLabel, isPlyo } from '../lib/stats.js';
import { groupInfo, newSet, sessionItem, normalizeGroups, takeItem } from '../lib/workout.js';
import { takeLate, setTimes } from '../lib/late-workout.js';
import { undoBar } from '../components/undo.js';
import { dropSession } from './history.js';
import { fmtDuration, fmtVolume, fmtDateFull, fmtTimeOf, fmtTimeSpan, dateKey, fromKey } from '../lib/format.js';
import { on, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { trial } from '../lib/trial.js';
import { goBack, navigate } from '../router.js';
import { COLS, REQUIRED, fieldValue, fieldText, colLabel, parseField } from './active-workout.js';
import { recordValue } from './summary.js';

// ‑ = geschuetzter Bindestrich, damit „Satz-Volumen“ nicht am Zeilenende getrennt wird
// Bei Wiederholungen sagt es schon der Wert: „8 Wdh. bei 35 kg“
const SHORT_LABEL = { weight: $t('Gewicht##Rekord'), e1rm: 'e1RM', volume: $t('Satz‑Volumen'), seconds: $t('Zeit'), km: $t('Distanz') };
// Reihenfolge der Rekorde, der wichtigste zuerst
const TOP = ['weight', 'reps', 'km', 'seconds', 'e1rm', 'volume'];
const STUB = { id: '', name: $t('Gelöschte Übung'), tracking: 'gewicht_wdh', primary: [], secondary: [] };
const clone = (o) => JSON.parse(JSON.stringify(o));
const isWarm = (x) => x.type === 'warmup';
const hasValue = (x) => x.kg != null || x.reps != null || x.seconds != null || x.km != null;
const exOf = (it) => db.exercise(it.exerciseId) || STUB;

function setNo(sets, i) {
  return isWarm(sets[i]) ? $t('A##Aufwärmsatz') : String(sets.slice(0, i + 1).filter((x) => !isWarm(x)).length);
}

export function render(root, { id }) {
  root.classList.add('has-topbar');
  let draft = null;        // Arbeitskopie beim Bearbeiten
  let original = '';       // fuer „Änderungen verwerfen?“
  let errors = new Set();  // "item:satz:feld"

  const isNew = id == null;
  const session = () => db.session(id);
  if (isNew) {
    draft = takeLate();
    if (!draft) { navigate('#/verlauf', { replace: true }); return; }
    original = JSON.stringify(draft);
  }
  // Datum, Beginn und Dauer beim Nachtragen; erst beim Speichern geprueft
  const clock = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const when = isNew ? { date: dateKey(new Date(draft.startedAt)), time: clock(new Date(draft.startedAt)), min: String(Math.round(sessionDuration(draft) / 6e4)) } : null;
  const whenHTML = () => `<div class="card late-when">
      <label class="field"><span class="field-label">${$t('Datum')}</span><input class="input" type="date" data-when="date" max="${dateKey(new Date())}" value="${esc(when.date)}"></label>
      <div class="late-row"><label class="field"><span class="field-label">${$t('Beginn')}</span><input class="input" type="time" data-when="time" value="${esc(when.time)}"></label>
        <label class="field"><span class="field-label">${$t('Dauer')}</span><span class="input-unit"><input class="input" type="text" inputmode="numeric" data-when="min" maxlength="3" value="${esc(when.min)}"><span>min</span></span></label></div>
    </div>`;
  /** Zeiten uebernehmen -> Fehlertext oder '' */
  function applyWhen() {
    const min = parseInt(when.min, 10), start = new Date(`${when.date}T${when.time}`);
    if (!/^\d{4}-\d\d-\d\d$/.test(when.date) || !/^\d\d:\d\d/.test(when.time) || Number.isNaN(start.getTime())) return $t('Bitte Datum und Beginn angeben.');
    if (!(min > 0) || min > 600) return $t('Bitte eine Dauer zwischen 1 und 600 Minuten angeben.');
    if (start.getTime() + min * 6e4 > Date.now() + 6e4) return $t('Das Workout liegt noch in der Zukunft.');
    setTimes(draft, start, min);
    return '';
  }

  // ---------- Ansicht ----------
  function viewHTML(s) {
    const start = new Date(s.startedAt);
    const end = s.endedAt ? new Date(s.endedAt) : null;
    const { list: recs, bySet: byRecord } = sessionRecords(s);
    const recEx = [...new Set(recs.map((r) => r.exerciseId))];
    const groups = groupInfo(s.items);
    const vol = sessionVolume(s);
    return `
      ${topbar({ title: '', back: '#/verlauf', right: `${sessionWorkSets(s) ? `<button class="icon-btn" type="button" data-share aria-label="${$t('Workout teilen')}">${icon('share')}</button>` : ''}<button class="icon-btn" type="button" data-edit aria-label="${$t('Workout bearbeiten')}">${icon('pencil')}</button><button class="icon-btn danger" type="button" data-delete aria-label="${$t('Workout löschen')}">${icon('trash')}</button>` })}
      <header class="detail-head">
        <h1 class="title-lg">${esc(s.name)}</h1>
        <p class="subtitle">${esc(fmtDateFull(start))}\u2003${esc(end ? fmtTimeSpan(start, end) : fmtTimeOf(start))}</p>
      </header>
      <div class="stat-row">
        <div class="card stat-mini"><div class="v">${esc(fmtDuration(sessionDuration(s)))}</div><div class="l">${$t('Dauer')}</div></div>
        <div class="card stat-mini"><div class="v">${sessionWorkSets(s)}</div><div class="l">${$t('Arbeitssätze')}</div></div>
        <div class="card stat-mini"><div class="v">${vol > 0 ? esc(fmtVolume(vol)) : '–'}</div><div class="l">${$t('Volumen')}</div></div>
      </div>
      ${saveTemplateHTML(s)}
      ${recs.length ? `
        <h2 class="section-title">${$t('Rekorde')} <span class="count">${recEx.length}</span></h2>
        <div class="list">${recEx.map((exId) => {
          const ex = db.exercise(exId);
          let mine = recs.filter((r) => r.exerciseId === exId);
          // In Erprobung („onerec“) nur der wichtigste Rekord: Mehr Gewicht heisst fast immer auch neues e1RM und Volumen. Alle zeigt der Verlauf der Übung
          if (trial('onerec')) mine = mine.sort((a, b) => TOP.indexOf(a.type) - TOP.indexOf(b.type)).slice(0, 1);
          return `<a class="row rec-row" href="#/uebung/${esc(exId)}/diagramm"><span class="icon-disc gold">${icon('trophy')}</span>
            <span class="grow"><span class="row-title">${esc(ex ? ex.name : '–')}</span>
              <span class="row-sub">${mine.map((r) => esc([SHORT_LABEL[r.type], recordValue(r, ex)].filter(Boolean).join(' ').replaceAll(' ', '\u00a0'))).join('\u2003')}</span></span>${icon('chevronRight', 'chev')}</a>`;
        }).join('')}</div>` : ''}
      <h2 class="section-title">${$t('Übungen')} <span class="count">${s.items.length}</span></h2>
      <div class="list">
        ${s.items.map((it, ii) => {
          const ex = exOf(it);
          const g = groups[ii];
          // Eine Zeile je Uebung: Saetze nebeneinander, Aufwaermsaetze mit „A“, Rekorde mit Pokal
          const sets = it.sets.map((set) => {
            const pr = byRecord.has(set);
            return `<span class="sd-set ${isWarm(set) ? 'warm' : ''} ${pr ? 'pr' : ''}">${pr ? `${icon('trophy')}<span class="sr-only">${$t('Rekord:')} </span>` : ''}${isWarm(set) ? $t('A\u2009##Aufwärmsatz') : ''}${esc(setLabel(set, ex))}</span>`;
          }).join('');
          const inner = `<span class="grow">
              <span class="row-title">${g ? `<span class="ss-badge">${g.letter}${g.pos}</span>` : ''}${esc(ex.name)}</span>
              <span class="sd-sets">${sets}</span>
            </span>`;
          return ex.id
            ? `<a class="row sd-row" href="#/uebung/${esc(ex.id)}">${inner}${icon('chevronRight', 'chev')}</a>`
            : `<div class="row sd-row">${inner}</div>`;
        }).join('')}
      </div>
      ${feelNoteHTML(s.feel)}
      ${s.note ? `<h2 class="section-title">${$t('Notiz')}</h2><div class="card sd-note">${esc(s.note)}</div>` : ''}`;
  }

  // ---------- Bearbeiten ----------
  function editRow(it, ii, si, ex) {
    const set = it.sets[si];
    const cols = COLS[ex.tracking] || COLS.gewicht_wdh;
    return `<div class="set-row ed ${isWarm(set) ? 'warm' : ''}" data-ii="${ii}" data-si="${si}">
      <div class="set-main">
        <button class="set-no" type="button" data-type aria-label="${$t('Satzart wechseln (Arbeitssatz/Aufwärmsatz)')}">${setNo(it.sets, si)}</button>
        ${cols.map(([f, label]) => (f
          ? `<input class="set-in ${errors.has(`${ii}:${si}:${f}`) ? 'invalid' : ''}" data-f="${f}" type="text" inputmode="${f === 'reps' || f === 'seconds' ? 'numeric' : 'decimal'}" autocomplete="off" value="${esc(fieldText(fieldValue(set, f), f))}" placeholder="${esc(colLabel(label))}" aria-label="${esc(colLabel(label))}">`
          : '<span></span>')).join('')}
        <button class="set-check ed-del" type="button" data-del-set aria-label="${$t('Satz löschen')}">${icon('trash')}</button>
      </div>
    </div>`;
  }

  function editHTML() {
    const d = draft;
    const groups = groupInfo(d.items);
    return `
      <header class="topbar">
        <button class="icon-btn" type="button" data-cancel aria-label="${$t('Abbrechen')}">${icon('close')}</button>
        <h1 class="topbar-title">${isNew ? $t('Workout nachtragen') : $t('Workout bearbeiten')}</h1>
        <div class="topbar-right"></div>
      </header>
      <div class="field mt-8">
        <label class="field-label" for="sd-name">${$t('Name')}</label>
        <input class="input" id="sd-name" value="${esc(d.name)}" maxlength="60" autocomplete="off">
      </div>
      ${isNew ? `<div class="mt-12">${whenHTML()}</div>${d.items.length ? `<p class="field-hint mt-12">${$t('Vorausgefüllt mit deinen letzten Werten. Ändere, was anders war, und lösche, was du nicht gemacht hast.')}</p>` : ''}` : ''}
      <p class="field-hint mt-8">${$t('Satznummer antippen wechselt zwischen Arbeits- und Aufwärmsatz („A“).')}</p>
      <div class="stack mt-12">
        ${d.items.map((it, ii) => {
          const ex = exOf(it);
          const cols = COLS[ex.tracking] || COLS.gewicht_wdh;
          const g = groups[ii];
          return `<section class="card ex-card" data-ii="${ii}">
            <div class="ex-title">
              <div class="grow ex-name">${g ? `<span class="ss-badge">${g.letter}${g.pos}</span>` : ''}${esc(ex.name)}</div>
              <button class="icon-btn plain sm" type="button" data-item-menu aria-label="${$t('Optionen')}">${icon('more')}</button>
            </div>
            <div class="set-head"><span>${$t('Satz##Spalte')}</span>${cols.map(([f, l]) => `<span>${f ? esc(colLabel(l)) : ''}</span>`).join('')}<span></span></div>
            <div class="sets">${it.sets.map((_, si) => editRow(it, ii, si, ex)).join('')}</div>
            <button class="add-set" type="button" data-add-set>${$t`${icon('plus')}Satz`}</button>
          </section>`;
        }).join('')}
      </div>
      <button class="btn btn-card mt-12" type="button" data-add-ex>${$t`${icon('plus')}Übung hinzufügen`}</button>
      ${feelHTML(d.feel)}
      <div class="field mt-16">
        <label class="field-label" for="sd-note">${$t('Notiz')}</label>
        <textarea class="input" id="sd-note" rows="3" placeholder="${$t('z. B. wie es lief')}">${esc(d.note || '')}</textarea>
      </div>
      <div class="sticky-actions"><button class="btn" type="button" data-save>${$t`${icon('check')}Speichern`}</button></div>`;
  }

  function draw() {
    const s = isNew ? draft : session();
    if (!s && isNew) return; // gespeichert oder verworfen, die Seite geht gerade zu
    if (!s) {
      root.innerHTML = `${topbar({ title: $t('Workout'), back: '#/verlauf' })}<div class="empty"><strong>${$t('Workout nicht gefunden')}</strong>${$t('Vielleicht wurde es gelöscht.')}</div>`;
      return;
    }
    if (s.status === 'active' && !draft) { navigate('#/workout', { replace: true }); return; }
    root.classList.toggle('editing', !!draft);
    document.body.classList.toggle('no-tabbar', !!draft);
    root.innerHTML = draft ? editHTML() : viewHTML(s);
    if (!draft) closeUndo();
  }

  // Loeschen im Entwurf: „Rückgängig“ gilt, solange man ihn bearbeitet
  let undo = null;
  function closeUndo() { if (undo) undo.close(); undo = null; }
  function offerUndo(text, restore) {
    const d = draft;
    undo = undoBar(text, () => {
      if (!d || draft !== d) return false;
      restore();
      errors = new Set();
      draw();
      return true;
    });
  }
  /** Das ganze Workout loeschen; die Leiste bleibt auch im Verlauf stehen */
  async function deleteWorkout() {
    await dropSession(id);
    goBack('#/verlauf');
  }

  function startEdit() {
    const s = session();
    if (!s) return;
    draft = clone(s);
    original = JSON.stringify(draft);
    errors = new Set();
    draw();
    window.scrollTo(0, 0);
  }
  async function cancelEdit() {
    if (draft && (JSON.stringify(draft) !== original)) {
      const ok = await confirmSheet({ title: $t('Änderungen verwerfen?'), confirm: $t('Verwerfen'), cancel: $t('Weiter bearbeiten'), danger: true });
      if (!ok) return;
    }
    draft = null;
    if (isNew) { goBack('#/verlauf'); return; }
    draw();
  }

  async function saveEdit() {
    const d = draft;
    const wrong = isNew ? applyWhen() : '';
    if (wrong) { toast(wrong, 2600); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    errors = new Set();
    // Leere Saetze fallen weg, unvollstaendige werden markiert
    d.items.forEach((it, ii) => {
      const ex = exOf(it);
      const req = REQUIRED[ex.tracking] || [];
      it.sets.forEach((set, si) => {
        if (!hasValue(set)) return;
        if (isPlyo(ex) && req.includes('reps') && set.kg == null) set.kg = 0; // ohne Eintrag nur Koerpergewicht
        req.forEach((f) => { if (set[f] == null) errors.add(`${ii}:${si}:${f === 'seconds' && ex.tracking === 'distanz_zeit' ? 'min' : f}`); });
      });
    });
    if (errors.size) { draw(); toast($t('Bitte die markierten Felder ausfüllen')); return; }

    const doneAt = d.endedAt || d.startedAt;
    const items = d.items
      .map((it) => ({ ...it, sets: it.sets.filter(hasValue).map((x) => ({ ...x, done: true, doneAt: x.doneAt || doneAt })) }))
      .filter((it) => it.sets.length);
    if (!items.length && isNew) { toast($t('Trag mindestens einen Satz ein.')); return; }
    if (!items.length) {
      const ok = await confirmSheet({ title: $t('Keine Sätze mehr'), message: $t('Ein Workout ohne Sätze wird gelöscht. Stattdessen löschen?'), confirm: $t('Workout löschen'), cancel: $t('Zurück'), danger: true });
      if (!ok) return;
      draft = null;
      await deleteWorkout();
      return;
    }
    d.items = normalizeGroups(items);
    d.name = (d.name || '').trim() || $t('Workout');
    draft = null;
    await db.putSession(d);
    toast(isNew ? $t('Workout nachgetragen') : $t('Gespeichert'));
    if (isNew) navigate(`#/verlauf/${d.id}`, { replace: true });
  }

  const locate = (el) => {
    const row = el.closest('.set-row');
    if (!row || !draft) return {};
    const it = draft.items[Number(row.dataset.ii)];
    return { row, it, ii: Number(row.dataset.ii), si: Number(row.dataset.si), set: it ? it.sets[Number(row.dataset.si)] : null };
  };
  const itemOf = (el) => {
    const card = el.closest('[data-ii]');
    return card && draft ? { it: draft.items[Number(card.dataset.ii)], ii: Number(card.dataset.ii) } : {};
  };

  async function removeSession() {
    const s = session();
    if (!s) return;
    const ok = await confirmSheet({
      title: $t('Workout löschen?'),
      message: $t`„${s.name}“ vom ${fmtDateFull(new Date(s.startedAt))} wird gelöscht. Statistiken und Rekorde werden neu berechnet.`,
      confirm: $t('Löschen'),
      danger: true,
    });
    if (ok) await deleteWorkout();
  }

  draw();
  const offs = [
    on(root, 'click', '[data-share]', () => openShareSheet(session())),
    on(root, 'click', '[data-save-tpl]', () => openSaveTemplate(session())),
    on(root, 'click', '[data-edit]', startEdit),
    on(root, 'click', '[data-delete]', removeSession),
    on(root, 'click', '[data-cancel]', cancelEdit),
    on(root, 'click', '[data-save]', saveEdit),
    on(root, 'input', '#sd-name', (e, inp) => { if (draft) draft.name = inp.value; }),
    on(root, 'input', '[data-when]', (e, inp) => { when[inp.dataset.when] = inp.value; }),
    on(root, 'input', '#sd-note', (e, inp) => { if (draft) draft.note = inp.value; }),
    bindFeel(root, () => draft),
    on(root, 'input', '.set-in', (e, inp) => {
      const { set } = locate(inp);
      if (!set) return;
      const f = inp.dataset.f;
      const digits = inp.value.replace(/\D/g, '');
      const v = f === 'reps' || f === 'seconds' ? (digits ? parseInt(digits, 10) : null) : parseField(f, inp.value);
      if (f === 'min') set.seconds = v == null ? null : Math.round(v * 60);
      else set[f] = v;
      inp.classList.remove('invalid');
    }),
    on(root, 'change', '.set-in', (e, inp) => {
      const { set } = locate(inp);
      if (set) inp.value = fieldText(fieldValue(set, inp.dataset.f), inp.dataset.f);
    }),
    on(root, 'click', '[data-type]', (e, b) => {
      const { set } = locate(b);
      if (!set) return;
      set.type = isWarm(set) ? 'work' : 'warmup';
      draw();
    }),
    on(root, 'click', '[data-del-set]', (e, b) => {
      const { it, si } = locate(b);
      if (!it) return;
      const [set] = it.sets.splice(si, 1);
      errors = new Set();
      draw();
      offerUndo(isWarm(set) ? $t('Aufwärmsatz gelöscht') : $t('Satz gelöscht'), () => it.sets.splice(Math.min(si, it.sets.length), 0, set));
    }),
    on(root, 'click', '[data-add-set]', (e, b) => {
      const { it, ii } = itemOf(b);
      if (!it) return;
      const prev = it.sets[it.sets.length - 1];
      const set = newSet('work');
      if (prev) { set.kg = prev.kg; set.reps = prev.reps; set.seconds = prev.seconds; set.km = prev.km; }
      it.sets.push(set);
      draw();
      const inp = root.querySelector(`.set-row[data-ii="${ii}"][data-si="${it.sets.length - 1}"] .set-in`);
      if (inp) inp.focus();
    }),
    on(root, 'click', '[data-item-menu]', async (e, b) => {
      const { ii } = itemOf(b);
      if (ii == null) return;
      const r = await actionSheet({ title: exOf(draft.items[ii]).name, actions: [{ label: $t('Übung entfernen'), value: 'rm', icon: 'trash', danger: true }] });
      if (r === 'rm' && draft) {
        const { name } = exOf(draft.items[ii]);
        const putBack = takeItem(() => draft.items, ii);
        errors = new Set();
        draw();
        offerUndo($t`${name} entfernt`, putBack);
      }
    }),
    on(root, 'click', '[data-add-ex]', async () => {
      const { ids, create } = await pickExercises({ title: $t('Übung hinzufügen') });
      if (!draft) return;
      if (create != null) toast($t('Neue Übungen bitte im Tab „Übungen“ anlegen'));
      ids.forEach((exId) => draft.items.push(sessionItem(exId, {}, 1)));
      if (ids.length) {
        draw();
        const last = root.querySelector('.ex-card:last-of-type .set-in');
        if (last) last.scrollIntoView({ block: 'center' });
      }
    }),
    db.subscribe(() => { if (!draft) draw(); }),
  ];
  return () => {
    offs.forEach((f) => f());
    closeUndo();
    document.body.classList.remove('no-tabbar');
  };
}
