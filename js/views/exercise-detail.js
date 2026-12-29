// Uebungs-Detail: Muskeln (Mini-Figur), Notiz, aehnliche Uebungen, Ziel, Rekorde, Verlauf (e1RM / Hoechstgewicht, Plyometrie nur Gewicht), alle Einheiten.
// Archivieren und Loeschen stehen auf der Seite „Bearbeiten“ (exercise-edit.js).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { bodyMapHTML } from '../components/body-map.js';
import { lineChart } from '../components/chart.js';
import { exerciseFigure } from '../components/exercise-figure.js';
import { sloth } from '../components/sloth.js';
import { muscleName } from '../data/muscles.js';
import { CATEGORIES, EQUIPMENT } from '../data/exercises.js';
import { exerciseSeries, exerciseRecords, exerciseTrend, setE1rm, setLoad, setLabel, fmtSec, isWeighted, isPlyo } from '../lib/stats.js';
import { fmtKg, fmtW, toW, wu, fmtNum, fmtInt, fmtDateShort, fmtDayMonthShort, fmtRelDay } from '../lib/format.js';
import { on, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { MOBILITY } from '../data/mobility.js';
import { canSeal, capsule, capsulesOf, targetText, goalText } from '../lib/capsules.js';
import { goalState } from '../lib/ex-goal.js';
import { editExerciseNote, addToTemplate, openSimilar, openGoalSheet, openRestSheet, restText } from '../components/exercise-actions.js';
import { rollSwap } from '../lib/roll.js';
import { swipeRows, delButton } from '../lib/swipe.js';
import { undoBar } from '../components/undo.js';
import { normalizeGroups } from '../lib/workout.js';
import { openSealSheet, openCapsuleSheet, capsuleRows, capsuleMenu } from '../components/capsule.js';

// So heissen die Uebungen in den Aufwaerm-Routinen; andere aka sind nur Suchbegriffe
const WARMUP_NAMES = new Set(Object.values(MOBILITY).flatMap((r) => r.items.map((i) => i.name)));

let chartMode = 'e1rm';
// Zwei Ansichten, sobald die Uebung einmal trainiert ist: 'how' Ausfuehrung oder 'mine' eigene Werte; bleibt von Uebung zu Uebung stehen
let side = 'how';

const dateLabel = (d) => (d.getFullYear() === new Date().getFullYear() ? fmtDateShort(d) : `${fmtDateShort(d)} ${d.getFullYear()}`);
/** In der Liste „Alle Einheiten“ reicht das Datum ohne Wochentag */
const listDate = (d) => (d.getFullYear() === new Date().getFullYear() ? fmtDayMonthShort(d) : `${fmtDayMonthShort(d)} ${d.getFullYear()}`);

function tile(label, value, unit, sub) {
  return `<div class="card stat-tile"><div class="card-sub">${esc(label)}</div>
    <div class="big-md">${value}${unit ? `<span class="unit">${unit}</span>` : ''}</div>
    <div class="tile-sub">${sub || '&nbsp;'}</div></div>`;
}

function recordTiles(ex, rec, series) {
  const s = rec.sets;
  const when = (key) => (s[key] ? fmtDayMonthShort(new Date(s[key].date)) : '');
  const sl = (key) => (s[key] ? setLabel(s[key].set, ex) : '');
  const last = series.length ? series[series.length - 1].date : null;
  const extra = [
    tile($t('Einheiten'), fmtInt(series.length), '', last ? $t`zuletzt ${fmtRelDay(last)}##Kachel` : ''),
  ];
  switch (ex.tracking) {
    case 'gewicht_wdh':
    case 'zusatzgewicht_wdh': {
      const add = ex.tracking === 'zusatzgewicht_wdh';
      return [
        tile(add && !isPlyo(ex) ? $t('Höchstes Zusatzgewicht') : $t('Höchstes Gewicht'), rec.weight != null ? (add ? '+' : '') + fmtKg(rec.weight) : '–', wu(), rec.weight != null ? `${sl('weight')}\u2003${when('weight')}` : ''),
        isPlyo(ex) ? '' : tile($t('Bestes e1RM'), rec.e1rm != null ? fmtW(rec.e1rm, 1) : '–', wu(), rec.e1rm != null ? $t`aus ${sl('e1rm')}` : ''),
        tile($t('Meiste Wdh.'), rec.reps != null ? fmtInt(rec.reps) : '–', '', rec.reps != null ? `${sl('reps')}\u2003${when('reps')}` : ''),
        tile($t('Bestes Satz-Volumen'), rec.volume != null ? fmtW(rec.volume, 0) : '–', wu(), rec.volume != null ? sl('volume') : ''),
        ...(isPlyo(ex) ? extra : []),
      ].join('');
    }
    case 'wdh':
      return [tile($t('Meiste Wdh.'), rec.reps != null ? fmtInt(rec.reps) : '–', '', when('reps')), ...extra].join('');
    case 'zeit':
      return [tile($t('Längste Zeit'), rec.seconds != null ? esc(fmtSec(rec.seconds)) : '–', '', when('seconds')), ...extra].join('');
    case 'distanz_zeit':
      return [
        tile($t('Längste Distanz'), rec.km != null ? fmtNum(rec.km, 2) : '–', 'km', when('km')),
        tile($t('Längste Zeit'), rec.seconds != null ? esc(fmtSec(rec.seconds)) : '–', '', when('seconds')),
      ].join('');
    default: return extra.join('');
  }
}

/** Zielgewicht (lib/ex-goal.js), darunter die Zeitkapseln: Nachrichten, die erst mit dem Gewicht aufgehen (components/capsule.js) */
function goalSection(ex) {
  if (!canSeal(ex)) return '';
  const rows = capsuleRows(ex.id), g = goalState(ex);
  const goal = g ? `<button class="card ex-goal ${g.by ? 'done' : ''}" type="button" data-goal>
      <span class="ex-goal-top"><strong>${esc(goalText(g, ex))}</strong><span>${g.by ? `${icon('check')}${$t`Geschafft am ${esc(fmtDayMonthShort(new Date(g.by.session.startedAt)))}`}` : g.left == null ? $t('Noch kein Satz') : $t`Noch ${fmtW(g.left, 1)} ${wu()}`}</span></span>
      <span class="ex-goal-bar" aria-hidden="true"><i style="width:${Math.round(g.pct * 100)}%"></i></span>
      ${g.by ? `<small>${$t('Tippe, um dir ein neues Ziel zu setzen.')}</small>` : ''}</button>`
    : ex.archived ? '' : `<button class="card cap-new" type="button" data-goal>
      <span class="icon-disc sm">${icon('trophy')}</span><span class="grow"><strong>${$t('Zielgewicht festlegen')}</strong>
      <small>${$t('Welches Gewicht möchtest du schaffen?')}</small></span>${icon('chevronRight', 'chev')}</button>`;
  return `<h2 class="section-title">${$t('Ziel')}</h2>
    <div class="stack-sm">${goal}
    ${rows ? `<div class="list">${rows}</div>` : ''}
    ${ex.archived ? '' : `<button class="card cap-new" type="button" data-seal-new>
      <span class="icon-disc sm">${icon('sealed')}</span><span class="grow"><strong>${rows ? $t('Noch eine Nachricht versiegeln') : $t('Nachricht versiegeln')}</strong>
      <small>${$t('Eine Zeitkapsel für den Tag, an dem du ein Gewicht schaffst.')}</small></span>${icon('chevronRight', 'chev')}</button>`}</div>`;
}
/** Hoehe eines Gewichts im Graphen, im e1RM-Graphen bei mehreren Wiederholungen auf Hoehe ihres e1RM */
function chartY(ex, spec, kg, reps, date) {
  const v = spec.mode !== 'e1rm' ? kg : reps > 1 ? setE1rm({ kg, reps }, ex, date) : setLoad({ kg }, ex, date);
  return v == null ? null : Math.round(toW(v) * 10) / 10;
}
/** Siegel im Graphen, auf Hoehe des Zielgewichts */
function sealMarks(ex, spec) {
  if (!canSeal(ex)) return [];
  const y = (...a) => chartY(ex, spec, ...a);
  return capsulesOf(ex.id).map((c) => {
    if (!c.openedAt) return { id: c.id, y: y(c.kg, c.reps, new Date().toISOString()), label: targetText(c, ex) };
    const s = db.session(c.sessionId);
    return s ? { id: c.id, x: new Date(s.startedAt), y: y(c.doneKg, c.doneReps, s.startedAt) } : null;
  }).filter((m) => m && m.y != null);
}

/** Werte fuer den Graphen je nach Erfassungsart */
function chartSpec(ex, series) {
  if (isWeighted(ex) && isPlyo(ex)) {
    return {
      pts: series.map((x) => ({ x: x.date, y: Math.round(toW(x.maxKg) * 10) / 10, note: $t`Bester Satz ${setLabel(x.bestSet, ex)}` })),
      unit: wu(), weight: true, fmt: (v) => fmtNum(v, 1), label: $t('Höchstes Gewicht'),
    };
  }
  if (isWeighted(ex)) {
    const hasE = series.some((x) => x.e1rm != null);
    const mode = chartMode === 'kg' || !hasE ? 'kg' : 'e1rm';
    const pts = series.filter((x) => (mode === 'e1rm' ? x.e1rm != null : x.maxKg != null)).map((x) => ({
      x: x.date,
      y: Math.round(toW(mode === 'e1rm' ? x.e1rm : x.maxKg) * 10) / 10,
      note: mode === 'e1rm' ? $t`Bester Satz ${setLabel(x.bestSet, ex)}` : x.session.name,
    }));
    return { mode, hasE, pts, unit: wu(), weight: true, fmt: (v) => fmtNum(v, 1), label: mode === 'e1rm' ? $t('Geschätztes Maximalgewicht (e1RM)') : (ex.tracking === 'zusatzgewicht_wdh' ? $t('Höchstes Zusatzgewicht') : $t('Höchstgewicht')) };
  }
  if (ex.tracking === 'wdh') return { pts: series.filter((x) => x.maxReps != null).map((x) => ({ x: x.date, y: x.maxReps })), unit: $t('Wdh.##Einheit'), fmt: (v) => fmtInt(v), label: $t('Meiste Wiederholungen') };
  if (ex.tracking === 'zeit') return { pts: series.filter((x) => x.maxSec != null).map((x) => ({ x: x.date, y: x.maxSec })), unit: '', fmt: (v) => fmtSec(v), label: $t('Längste Zeit') };
  return {
    pts: series.map((x) => ({ x: x.date, y: Math.max(0, ...x.sets.map((st) => st.km || 0)) })).filter((p) => p.y > 0),
    unit: 'km', fmt: (v) => fmtNum(v, 2), label: $t('Längste Distanz'),
  };
}

export function render(root, { id, focus }, { isBack } = {}) {
  root.classList.add('has-topbar');
  let chart = null;
  if (focus === 'chart' && !isBack) side = 'mine';
  const figure = exerciseFigure(id, { muscles: false }); // 3D-Muster, bleibt beim Neuzeichnen dasselbe Element

  const draw = (again) => { // again: Das Diagramm zeichnet sich noch einmal (andere Kurve)
    if (chart) { chart.destroy(); chart = null; }
    const ex = db.exercise(id);
    if (!ex) {
      root.innerHTML = `${topbar({ title: $t('Übung'), back: '#/uebungen' })}<div class="empty"><strong>${$t('Übung nicht gefunden')}</strong>${$t('Vielleicht wurde sie gelöscht.')}</div>`;
      return;
    }
    const series = exerciseSeries(id);
    const rec = exerciseRecords(id);
    const spec = chartSpec(ex, series);
    const lastPt = spec.pts[spec.pts.length - 1];
    const trend = spec.mode === 'e1rm' || isPlyo(ex) ? exerciseTrend(ex) : null;
    const classes = Object.fromEntries([...ex.primary.map((m) => [m, 'pri']), ...ex.secondary.filter((m) => !ex.primary.includes(m)).map((m) => [m, 'sec'])]);
    const two = series.length > 0, how = !two || side === 'how', mine = !two || side === 'mine';
    const names = (arr, cls) => (arr.length ? `<ul class="ex-dots ${cls}">${arr.map((m) => `<li>${esc(muscleName(m))}</li>`).join('')}</ul>` : '<div class="mt-2">–</div>');

    root.innerHTML = `
      ${topbar({ title: '', back: '#/uebungen', right: `<button class="icon-btn fav-btn ${ex.fav ? 'on' : ''}" type="button" data-fav aria-pressed="${!!ex.fav}" aria-label="${$t('Favorit')}">${icon('star')}</button><a class="topbar-action" href="#/uebung/${esc(id)}/bearbeiten">${$t`${icon('pencil')}Bearbeiten`}</a>` })}
      <header class="detail-head">
        <h1 class="title-lg">${esc(ex.name)}</h1>
        <div class="chips mt-8">
          <span class="chip-sm">${esc(CATEGORIES[ex.category] || '')}</span>
          <span class="chip-sm">${esc(EQUIPMENT[ex.equipment] || '')}</span>
          ${ex.archived ? '<span class="chip-sm chip-warn">' + $t('Archiviert') + '</span>' : ''}
        </div>
      </header>
      ${two ? `<div class="seg mb-12" role="tablist" aria-label="${$t('Ansicht')}">${[['how', $t('Ausführung')], ['mine', $t('Deine Werte')]].map(([k, l]) => `<button type="button" data-side="${k}" class="${side === k ? 'on' : ''}" role="tab" aria-selected="${side === k}">${l}</button>`).join('')}</div>` : ''}
      ${how ? `${figure ? '<div data-figure></div>' : ''}

      ${ex.effect ? `<section class="card ex-effect">
        <div class="field-label">${$t('Wirkung')}</div><p class="mt-2">${esc(ex.effect)}</p>
        ${WARMUP_NAMES.has(ex.aka) ? `<div class="field-label mt-12">${$t('Im Aufwärmen')}</div><p class="mt-2">${esc(ex.aka)}</p>` : ''}
      </section>` : ''}

      <section class="card ex-muscles ${ex.effect ? 'mt-12' : ''}">
        <div class="ex-fig">${bodyMapHTML({ classes, cls: 'small', labels: false })}</div>
        <div class="ex-muscle-text">
          <div class="field-label">${$t('Hauptmuskeln')}</div>${names(ex.primary, 'pri')}
          <div class="field-label mt-12">${$t('Nebenmuskeln')}</div>${names(ex.secondary.filter((m) => !ex.primary.includes(m)), 'sec')}
        </div>
      </section>
      ${ex.note ? `<button class="info-note ex-note-btn mt-12" type="button" data-note>${icon('note')}<span class="grow">${esc(ex.note)}</span>${icon('pencil', 'ex-note-edit')}</button>` : ''}
      <div class="btn-row mt-12 ex-acts">
        <button class="btn btn-card" type="button" data-similar>${icon('swap')}${$t('Ähnliche Übungen')}</button>
        ${ex.archived ? '' : `<button class="btn btn-card" type="button" data-to-tpl>${icon('plus')}${$t('Zu Vorlage')}</button>`}
      </div>

      ${ex.archived || ex.category === 'stretching' || ex.category === 'cardio' ? '' : `<div class="list mt-12"><button class="row tile-row" type="button" data-rest>${icon('timer')}<span class="grow row-title">${$t('Pausenzeit')}</span>
        <span class="row-value">${ex.restSec == null ? $t`Standard (${restText(ex)})` : esc(restText(ex))}</span>${icon('chevronRight', 'chev')}</button></div>`}` : ''}

      ${!mine ? '' : series.length ? `
        <h2 class="section-title">${$t('Rekorde')}</h2>
        <div class="grid-2">${recordTiles(ex, rec, series)}</div>

        <h2 class="section-title">${$t('Verlauf')}</h2>
        <section class="card">
          ${spec.mode ? `<div class="seg sm" role="tablist" aria-label="${$t('Graph')}">
              <button data-mode="e1rm" class="${spec.mode === 'e1rm' ? 'on' : ''}" ${spec.hasE ? '' : 'disabled'}>e1RM</button>
              <button data-mode="kg" class="${spec.mode === 'kg' ? 'on' : ''}">${ex.tracking === 'zusatzgewicht_wdh' ? $t('Zusatzgewicht') : $t('Höchstgewicht')}</button>
            </div>` : ''}
          <div class="chart-head ${spec.mode ? 'mt-12' : ''}">
            <div class="card-sub">${esc(spec.label)}</div>
            <div class="big-md mt-4"><span data-roll="ex-now">${lastPt ? esc(spec.fmt(lastPt.y)) : '–'}</span>${spec.unit ? `<span class="unit">${esc(spec.unit)}</span>` : ''}</div>
            <div class="chart-meta">${lastPt ? $t`Letzte Einheit\u2003${esc(dateLabel(lastPt.x))}` : ''}
              ${trend != null ? `<span class="trend ${trend.value >= 0 ? 'up' : 'down'}">${$t`${icon(trend.value >= 0 ? 'arrowUp' : 'arrowDown')}${esc(trend.text)} in 4 Wochen`}</span>` : ''}</div>
          </div>
          <div class="chart-host mt-12" id="ex-chart"></div>
        </section>
        ${goalSection(ex)}

        <h2 class="section-title">${$t('Alle Einheiten')} <span class="count">${series.length}</span></h2>
        <div class="list">${[...series].reverse().map((x) => {
          const right = isWeighted(ex) && !isPlyo(ex)
            ? (x.e1rm != null ? `<span class="row-value"><strong>${esc(fmtW(x.e1rm, 1))}</strong><small>e1RM</small></span>` : '')
            : `<span class="row-value"><strong>${esc(setLabel(x.bestSet, ex))}</strong><small>${$t('Bester Satz')}</small></span>`;
          return `<div class="sw-row" data-id="${esc(x.session.id)}">${delButton()}<a class="row unit-row" href="#/verlauf/${esc(x.session.id)}">
            <span class="grow"><span class="row-title">${esc(listDate(x.date))} <span class="row-tag">${esc(x.session.name)}</span></span>
              <span class="row-sub sets-line">${x.sets.map((st) => esc(setLabel(st, ex))).join('\u2003')}</span></span>
            ${right}${icon('chevronRight', 'chev')}</a></div>`;
        }).join('')}</div>
      ` : `<div class="card empty mt-12">${sloth('sleep', { cls: 'sloth-empty' })}<strong>${$t('Noch nicht trainiert')}</strong></div>${goalSection(ex)}`}

      ${ex.archived ? `<button class="btn btn-text mt-24" data-restore>${$t`${icon('repeat')}Wiederherstellen`}</button>` : ''}`;

    const slot = root.querySelector('[data-figure]');
    if (slot) slot.replaceWith(figure.node);

    const host = root.querySelector('#ex-chart');
    if (host) {
      chart = lineChart(host, {
        series: [{ label: spec.label, points: spec.pts }],
        unit: spec.unit, yFormat: (v, dec) => (spec.weight && dec != null ? fmtNum(v, dec, dec) : spec.fmt(v)), valueFormat: spec.fmt, height: 180,
        goal: ex.goal && canSeal(ex) && chartY(ex, spec, ex.goal.kg, ex.goal.reps, new Date().toISOString()) != null ? { y: chartY(ex, spec, ex.goal.kg, ex.goal.reps, new Date().toISOString()) } : null,
        marks: sealMarks(ex, spec), pickMark: (cid) => { const c = capsule(cid); if (c) openCapsuleSheet(c); },
        label: $t`${spec.label} über die Zeit`,
        animate: again === true ? true : undefined,
      });
    }
  };

  /** Diese Uebung aus einem Workout nehmen; war sie die einzige, verschwindet das Workout ganz */
  function dropUnit(sid) {
    const old = db.session(sid);
    if (!old) return null;
    return async () => {
      const items = old.items.filter((it) => it.exerciseId !== id);
      if (items.length) await db.putSession({ ...old, items: normalizeGroups(items.map((it) => ({ ...it }))) });
      else await db.deleteSession(sid);
      undoBar(items.length ? $t`Einheit vom ${listDate(new Date(old.startedAt))} gelöscht` : $t('Workout gelöscht'), () => db.putSession(old));
    };
  }

  draw();
  // Vom Rekord her: gleich zum Diagramm. Erst nachdem der Router oben angefangen hat
  const jump = focus === 'chart' && !isBack ? setTimeout(() => {
    const host = root.querySelector('#ex-chart');
    if (host) window.scrollTo(0, Math.max(0, window.scrollY + host.closest('.card').getBoundingClientRect().top - 130));
  }, 60) : 0;
  const swiper = swipeRows(root, { row: '.sw-row', main: '.unit-row', onDelete: (row) => dropUnit(row.dataset.id) });
  const offs = [
    on(root, 'click', '[data-fav]', () => { const ex = db.exercise(id); db.putExercise({ ...ex, fav: !ex.fav }); toast(ex.fav ? $t('Kein Favorit mehr') : $t('Zu deinen Favoriten hinzugefügt')); }),
    on(root, 'click', '[data-side]', (e, b) => { if (side === b.dataset.side) return; side = b.dataset.side; swiper.forget(); draw(); window.scrollTo(0, 0); }),
    on(root, 'click', '[data-note]', () => editExerciseNote(db.exercise(id))),
    on(root, 'click', '[data-similar]', () => openSimilar(db.exercise(id))),
    on(root, 'click', '[data-to-tpl]', () => addToTemplate(db.exercise(id))),
    on(root, 'click', '[data-rest]', () => openRestSheet(db.exercise(id))),
    on(root, 'click', '[data-goal]', () => openGoalSheet(db.exercise(id))),
    on(root, 'click', '[data-mode]', (e, b) => { if (b.disabled) return; chartMode = b.dataset.mode; rollSwap(root, () => draw(true)); }),
    on(root, 'click', '[data-seal-new]', () => openSealSheet(db.exercise(id))),
    on(root, 'click', '[data-capsule]', (e, b) => { const c = capsule(b.dataset.capsule); if (c) openCapsuleSheet(c); }),
    on(root, 'click', '[data-capsule-more]', (e, b) => { const c = capsule(b.dataset.capsuleMore); if (c) capsuleMenu(c); }),
    on(root, 'click', '[data-restore]', async () => {
      const ex = db.exercise(id);
      await db.putExercise({ ...ex, archived: false });
      toast($t('Wiederhergestellt'));
    }),
    db.subscribe(() => { if (db.exercise(id)) { swiper.forget(); draw(); } }),
  ];
  return () => { offs.forEach((f) => f()); clearTimeout(jump); swiper.destroy(); if (chart) chart.destroy(); if (figure) figure.destroy(); };
}
