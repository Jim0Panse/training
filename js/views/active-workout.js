// Laufendes Workout (wichtigster Screen): Aufwaermen (Cardio + Mobility-Routine zum Abhaken), Satz-Tabelle mit
// Vorwerten als Platzhalter (Gewicht vom letzten Mal, Wiederholungen aus dem Ziel),
// Steigerungshinweis, Aufwaermsaetze (bei Kraftuebungen mit Gewicht voreingestellt: Gewicht vom letzten
// Aufwaermen, sonst halbes Arbeitsgewicht; Wdh. wie das Ziel; Hinweis zum Anpassen nach einer Steigerung),
// gesteigertes Gewicht mit mehr als 6 Wdh. gilt fuer alle Arbeitssaetze, Supersaetze (abwechselnd),
// Notizen, Pausen-Stoppuhr, Wake Lock.
// Satznummer antippen: Satzart wechseln oder Satz loeschen (alternativ nach links wischen).
// Uebungskarte irgendwo gedrueckt halten: Karten werden etwas kompakter, die angehobene laesst sich direkt verschieben.
// Nach einer fertigen Uebung rueckt die naechste offene sanft nach oben (bringNextUp).
// Der naechste offene Satz ist zart blau hinterlegt (nextSet).
// Der allerletzte offene Satz traegt die kleine Marke „Letzter Satz“ (finalSet).
// Uebungen auf Zeit (Planks): Zielzeit ins Feld, der Play-Knopf laesst sie herunterlaufen (components/hold-timer.js) und
// hakt den Satz danach ab. Ohne Play traegt der Haken die Zeit direkt ein.
// Im Supersatz beginnt die Pause erst, wenn alle Uebungen der Runde abgehakt sind (startRest).
// Ein Tipp auf den Namen einer Uebung zeigt, wie sie geht (components/exercise-sheet.js).
// Neben dem Namen fuehrt „Workouts“ zu allen Vorlagen (templates.js), um die anderen nachzuschlagen.
// Fertige Uebungen klappen zu einer gruen getoenten Zeile zusammen; Antippen klappt sie wieder auf.
// „Übung tauschen“ im Menue einer Uebung schlaegt Ersatz vor und zeigt ihn erst (components/swap-sheet.js, exchange).
// Geloeschte Saetze und Uebungen holt die Leiste unten zurueck (components/undo.js).
// Eigener Scrollbereich, damit Stoppuhr und „Beenden“ auf iOS fest unten bleiben.
// Jede Eingabe wird entprellt (300 ms) gespeichert, zusaetzlich beim Verlassen/Sperren.
// Oben in der Leiste: Dauer bisher und voraussichtliche Restzeit (lib/estimate.js); um „Beenden“ ein
// gruener Rahmen als Fortschritt nach der Restzeit.
// „Beenden“ fragt nur nach, solange Saetze offen sind, und bietet dann auch „Pausieren“ an: Die Uhr steht,
// bis man das Workout wieder oeffnet. Einen Knopf „Weiter trainieren“ gibt es nicht: Wegwischen oder daneben tippen.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet, confirmSheet, actionSheet } from '../components/sheet.js';
import { undoBar } from '../components/undo.js';
import { showTip } from '../components/tip.js';
import { editExerciseNote, openRestSheet, restText } from '../components/exercise-actions.js';
import { pickExercises } from '../components/exercise-picker.js';
import { pickSwap } from '../components/swap-sheet.js';
import { openExercise } from '../components/exercise-sheet.js';
import { holdTimer } from '../components/hold-timer.js';
import { stopwatchBar, unlockAudio } from '../components/stopwatch.js';
import { lastPerformance, progressionHint, sessionRecords, sessionDuration, setLabel, isPlyo } from '../lib/stats.js';
import { sessionItem, newSet, groupInfo, normalizeGroups, takeItem, presetWarmup, pauseWorkout, resumeWorkout, closeSession } from '../lib/workout.js';
import { markFresh } from './summary.js';
import { fmtClock, fmtKg, parseNum, numToInput, wu, wInput, parseW, stepKg, roundKg } from '../lib/format.js';
import { remainingMinutes, totalMinutes } from '../lib/estimate.js';
import { on, esc, debounce, toast } from '../lib/dom.js';
import { trial } from '../lib/trial.js';
import { swipeRows, delButton, altHint, foldAway } from '../lib/swipe.js';
import { rollTo } from '../lib/roll.js';
import { holdSort, glide } from '../lib/hold-sort.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { prefill } from './exercise-edit.js';

// Spalten je Erfassungsart: [Feld, Beschriftung]
export const COLS = {
  gewicht_wdh: [['kg', 'kg'], ['reps', $t('Wdh.##Spalte')]],
  zusatzgewicht_wdh: [['kg', '+kg'], ['reps', $t('Wdh.##Spalte')]],
  wdh: [[null, ''], ['reps', $t('Wdh.##Spalte')]],
  zeit: [[null, ''], ['seconds', $t('Sek.')]],
  distanz_zeit: [['km', 'km'], ['min', $t('Min.')]],
};
export const REQUIRED = {
  gewicht_wdh: ['kg', 'reps'],
  zusatzgewicht_wdh: ['reps'],
  wdh: ['reps'],
  zeit: ['seconds'],
  distanz_zeit: [],
};
const STUB = { id: '', name: $t('Gelöschte Übung'), tracking: 'gewicht_wdh', note: '', primary: [], secondary: [] };
const isWarm = (x) => x.type === 'warmup';
const hasValue = (x) => x && (x.kg != null || x.reps != null || x.seconds != null || x.km != null);

export function fieldValue(set, f) {
  if (!set) return null;
  if (f === 'min') return set.seconds != null ? Math.round((set.seconds / 60) * 100) / 100 : null;
  return set[f] ?? null;
}
export const fieldText = (v, f) => (v == null ? '' : f === 'kg' ? wInput(v) : (f === 'km' || f === 'min' ? numToInput(v) : String(v)));
/** Spaltenbeschriftung in der gewaehlten Gewichtseinheit („kg“ -> „lbs“) */
export const colLabel = (l) => l.replace('kg', wu());
/** Eingabe eines Felds lesen: Gewicht in der Anzeigeeinheit -> kg */
export const parseField = (f, text) => (f === 'kg' ? parseW(text) : parseNum(text));

const REP_BASED = ['gewicht_wdh', 'zusatzgewicht_wdh', 'wdh'];
const WARM_CATS = ['kraft', 'plyometrie'];

// Gesteigertes Gewicht gilt als geschafft, wenn damit mehr als 6 Wiederholungen gelungen sind
const RAISE_REPS = 7;
const WEIGHTED = ['gewicht_wdh', 'zusatzgewicht_wdh'];

/** Hoechstes Gewicht unter Arbeitssaetzen mit mehr als 6 Wdh. (null, wenn keiner) */
function earnedKg(sets) {
  let kg = null;
  sets.forEach((x) => { if (!isWarm(x) && x.kg != null && (x.reps ?? 0) >= RAISE_REPS && (kg == null || x.kg > kg)) kg = x.kg; });
  return kg;
}

/** Vorwert: letztes Mal (gleicher Index derselben Satzart) -> vorheriger Satz heute -> letzter Satz letztes Mal -> Plan */
function previousValues(item, idx, last) {
  const warm = isWarm(item.sets[idx]);
  const k = item.sets.slice(0, idx).filter((x) => isWarm(x) === warm).length;
  const arr = last ? (warm ? last.warmup : last.work) : [];
  let v = arr[k] || null;
  if (!v) {
    for (let j = idx - 1; j >= 0 && !v; j--) {
      const p = item.sets[j];
      if (isWarm(p) === warm && hasValue(p)) v = p;
    }
  }
  if (!v && !warm && last && last.work.length) v = last.work[last.work.length - 1];
  if (!v && !warm) v = { kg: item.target?.startKg ?? null, reps: null, seconds: null, km: null };
  if (warm || !v) return v;
  // Mit mehr Gewicht mehr als 6 Wdh. geschafft (letztes Mal oder heute): gilt fuer alle Arbeitssaetze
  const ex = db.exercise(item.exerciseId);
  if (!ex || !WEIGHTED.includes(ex.tracking)) return v;
  const done = item.sets.filter((x, j) => j !== idx && x.done);
  const up = Math.max(earnedKg(last ? last.work : []) ?? -Infinity, earnedKg(done) ?? -Infinity);
  return Number.isFinite(up) && (v.kg == null || up > v.kg) ? { ...v, kg: up } : v;
}

/** Ziel-Wiederholungen aus der Vorlage: obere Grenze des Bereichs (dort setzt auch der Steigerungshinweis an) */
function targetReps(item) {
  const ex = db.exercise(item.exerciseId);
  const t = item.target || {};
  if (!ex || !REP_BASED.includes(ex.tracking)) return null;
  return t.repsMax ?? t.repsMin ?? null;
}

/** Gewicht des ersten Arbeitssatzes: eingetragen, sonst sein Vorschlag (letztes Mal / Plan) */
function workKg(item, last) {
  const w = item.sets.findIndex((x) => !isWarm(x));
  return w >= 0
    ? (item.sets[w].kg ?? previousValues(item, w, last)?.kg ?? null)
    : (last && last.work[0] ? last.work[0].kg : item.target?.startKg ?? null);
}

/** Halbes Arbeitsgewicht, abgerundet auf den Steigerungsschritt (null ohne Arbeitsgewicht) */
function halfKg(ex, ref) {
  if (!(ref > 0)) return null;
  const step = stepKg(ex.incrementKg || 2.5);
  return roundKg(Math.max(step, Math.floor((ref * 0.5) / step + 1e-9) * step));
}

/**
 * Aufwaermsatz: Gewicht wie beim letzten Aufwaermen (die Geraete-Stufen gehen selten genau auf), gibt es
 * keins, das halbe Arbeitsgewicht; mit Zusatzgewicht (Klimmzuege, Dips) ohne Zusatzgewicht.
 * Wiederholungen: das Ziel der Arbeitssaetze.
 */
function warmSuggestion(item, idx, last) {
  const ex = db.exercise(item.exerciseId);
  const prev = previousValues(item, idx, last);
  const reps = targetReps(item);
  if (!ex || !WEIGHTED.includes(ex.tracking)) return prev && reps != null ? { ...prev, reps } : prev;
  const kg = prev && prev.kg != null ? prev.kg
    : ex.tracking === 'zusatzgewicht_wdh' ? 0 : halfKg(ex, workKg(item, last));
  if (kg == null && !prev) return null;
  return { kg, reps: reps ?? prev?.reps ?? 10, seconds: null, km: null };
}

/**
 * Empfehlung, das Aufwaermgewicht anzupassen: Das Arbeitsgewicht liegt heute hoeher als zu Beginn des
 * letzten Workouts (dort gesteigert, oder heute mehr eingetragen), das Aufwaermgewicht kommt aber noch
 * von damals. -> vorgeschlagenes Gewicht (halbes Arbeitsgewicht) oder null (auch, wenn die Empfehlung fuer die
 * Uebung ausgeschaltet ist)
 */
function warmAdjust(item, last) {
  const ex = db.exercise(item.exerciseId);
  if (!ex || ex.noHint || ex.tracking !== 'gewicht_wdh' || !last || !last.warmup.length || !last.work.length) return null;
  if (item.sets.some((x) => !isWarm(x) && x.done)) return null; // Arbeitssaetze laufen schon
  const ref = workKg(item, last);
  if (!(ref > (last.work[0].kg ?? Infinity))) return null;
  const kg = halfKg(ex, ref);
  if (kg == null || !(kg > (last.warmup[0].kg ?? 0))) return null;
  // Nur solange ein offener Aufwaermsatz darunter liegt
  const open = item.sets.map((x, i) => [x, i]).filter(([x]) => isWarm(x) && !x.done);
  if (!open.some(([x, i]) => (x.kg ?? warmSuggestion(item, i, last)?.kg ?? 0) < kg)) return null;
  return kg;
}

/** Platzhalter je Satz; Plyometrie ohne Vorwert: 0 kg (nur Koerpergewicht), das uebernimmt auch der Haken */
function placeholderFor(item, idx, last) {
  const ph = suggestionFor(item, idx, last);
  const ex = db.exercise(item.exerciseId);
  if (!isPlyo(ex) || !WEIGHTED.includes(ex.tracking)) return ph;
  return { reps: null, seconds: null, km: null, ...ph, kg: ph?.kg ?? 0 };
}

/**
 * Vorschlag je Satz. Gewicht passt sich an (letztes Mal / vorheriger Satz / gesteigertes Gewicht),
 * Wiederholungen und Haltezeiten zeigen immer das Ziel aus der Vorlage, Wiederholungen auch beim Aufwaermsatz.
 */
function suggestionFor(item, idx, last) {
  if (isWarm(item.sets[idx])) return warmSuggestion(item, idx, last);
  const prev = previousValues(item, idx, last);
  const reps = targetReps(item);
  if (reps != null) return { ...(prev || { kg: null, seconds: null, km: null }), reps };
  const secs = item.target?.seconds;
  const tracking = db.exercise(item.exerciseId)?.tracking;
  if (secs > 0 && tracking === 'zeit') return { kg: null, reps: null, km: null, ...prev, seconds: secs };
  const km = item.target?.km;
  if (tracking === 'distanz_zeit' && (km > 0 || secs > 0)) return { kg: null, reps: null, km: km > 0 ? km : null, seconds: secs > 0 ? secs : null };
  return prev;
}

// Scrollposition je Workout (eigener Scrollbereich, s. u.)
const scrollMemory = new Map();

let wakeLock = null;
async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator && document.visibilityState === 'visible' && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    }
  } catch (e) { wakeLock = null; }
}
function releaseWakeLock() { try { if (wakeLock) wakeLock.release(); } catch (e) { /* egal */ } wakeLock = null; }

export function render(root, params, { isBack = false } = {}) {
  const s = db.activeSession();
  if (!s) {
    root.classList.add('has-topbar');
    root.innerHTML = `<header class="topbar"><button class="icon-btn" data-back="#/start" aria-label="${$t('Zurück')}">${icon('chevronLeft')}</button><h1 class="topbar-title">${$t('Workout')}</h1><span></span></header>
      <div class="card empty mt-12"><strong>${$t('Kein laufendes Workout')}</strong>${$t('Starte ein Workout aus deinen Vorlagen oder frei.')}
        <a class="btn mt-16" href="#/workout-auswahl">${$t`${icon('play')}Workout starten`}</a></div>`;
    return;
  }
  root.classList.add('wk-view');
  if (s.pausedAt && !isBack) resumeWorkout(s); // Oeffnen heisst weitermachen, nur kurz nachsehen (Uebung, Timer) nicht

  // Fertige Uebungen klappen zu einer Zeile zusammen (siehe „Einklappen“ unten)
  const unfolded = new Set(); // fertige Bloecke, die man wieder aufgeklappt hat (data-block)
  const foldTimers = new Map();
  let typedAt = 0; // zuletzt in ein Eingabefeld gesprungen oder getippt (Einklappen wartet auf Korrekturen)

  let finished = false;
  let gone = false; // Ansicht verlassen: spaete Rueckmeldungen (Sheets) zeichnen nicht mehr in fremde Seiten
  let sw = null;
  const exOf = (it) => db.exercise(it.exerciseId) || STUB;
  const persist = debounce(() => { if (!finished) db.putSession(s, { silent: true }); }, 300);
  // Jede Aenderung am Workout laeuft ueber save(): entprellt speichern und die Restzeit gleich nachziehen
  // activeAt: letzte Aktion im Workout (fuer „Vergessen zu beenden?“, lib/workout.js)
  const save = Object.assign(() => { s.activeAt = new Date().toISOString(); persist(); updateLeft(); updateRing(); }, { flush: () => persist.flush() });
  const offFlush = db.onFlush(() => save.flush());
  const itemById = (id) => s.items.find((it) => it.id === id);
  const locate = (el) => {
    const row = el.closest('.set-row');
    if (!row) return {};
    const item = itemById(row.dataset.item);
    const idx = Number(row.dataset.idx);
    return { row, item, idx, set: item ? item.sets[idx] : null };
  };

  // ---------- Darstellung ----------
  let ctx = null;
  function buildCtx() {
    const c = { last: new Map(), hints: new Map(), prs: new Set() };
    s.items.forEach((it) => {
      c.last.set(it.id, lastPerformance(it.exerciseId, s.id));
      const h = progressionHint(it.exerciseId, it.target ? it.target.repsMax : null, s.id);
      if (h) c.hints.set(it.id, h);
    });
    sessionRecords(s).bySet.forEach((v, set) => c.prs.add(set));
    c.next = nextSet();
    c.final = finalSet();
    return c;
  }

  /** Offen = nicht abgehakt; offene Aufwaermsaetze zaehlen nicht mehr, sobald ein Arbeitssatz der Uebung geschafft ist */
  const isOpen = (it, x) => !x.done && !(isWarm(x) && it.sets.some((y) => !isWarm(y) && y.done));
  /**
   * Der allerletzte offene Satz des Workouts bekommt die Marke „Letzter Satz“ (motiviert mehr als jede Zahl).
   * Erst, wenn schon etwas abgehakt ist; sonst null.
   */
  function finalSet() {
    let last = null, open = 0, any = false;
    s.items.forEach((it) => it.sets.forEach((x) => { if (x.done) any = true; else if (isOpen(it, x)) { open += 1; last = x; } }));
    return any && open === 1 ? last : null;
  }
  const finalTag = () => `<span class="last-tag">${$t`${icon('flame')}Letzter Satz`}</span>`;

  /**
   * Der Satz, der als Naechstes dran ist: der erste offene nach dem zuletzt abgehakten, erst im selben
   * Block (Supersatz: abwechselnd), dann in den folgenden, zuletzt von vorn. Noch nichts abgehakt: der erste.
   * Offene Aufwaermsaetze zaehlen nicht mehr, sobald ein Arbeitssatz der Uebung geschafft ist.
   */
  function nextSet() {
    const rows = blocks().map((b) => blockRows(b).map(([it, i]) => [it, it.sets[i]]));
    const open = ([it, x]) => isOpen(it, x);
    let b = 0, r = -1, at = '';
    rows.forEach((list, bi) => list.forEach(([, x], ri) => { if (x.done && (x.doneAt || '') >= at) { at = x.doneAt || ''; b = bi; r = ri; } }));
    const order = rows.length ? [...rows[b].slice(r + 1), ...rows[b].slice(0, r + 1), ...rows.slice(b + 1).flat(), ...rows.slice(0, b).flat()] : [];
    const hit = order.find(open);
    return hit ? hit[1] : null;
  }
  function refreshNext() {
    const next = nextSet();
    const fin = finalSet();
    root.querySelectorAll('.set-row').forEach((row) => {
      const item = itemById(row.dataset.item);
      const on = !!next && !!item && item.sets[Number(row.dataset.idx)] === next;
      row.classList.toggle('next', on);
      if (on) row.setAttribute('aria-current', 'step'); else row.removeAttribute('aria-current');
      const isFinal = !!fin && !!item && item.sets[Number(row.dataset.idx)] === fin;
      if (row.classList.contains('final') !== isFinal) {
        row.classList.toggle('final', isFinal);
        const prev = row.querySelector('.set-prev');
        if (isFinal) prev.insertAdjacentHTML('afterbegin', finalTag()); else prev.querySelector('.last-tag')?.remove();
      }
    });
  }

  const setHeader = (tracking) => {
    const cols = COLS[tracking] || COLS.gewicht_wdh;
    return `<div class="set-head"><span>${$t('Satz##Spalte')}</span><span>${$t('Vorher')}</span>${cols.map(([f, l]) => `<span>${f ? colLabel(l) : ''}</span>`).join('')}<button class="set-all" type="button" data-check-all aria-label="${$t('Alle Sätze abhaken')}">${icon('check')}</button></div>`;
  };

  /** Spalte „Vorher“: derselbe Satz (gleicher Index derselben Satzart) beim letzten Mal */
  function prevText(item, idx, ex) {
    const last = ctx.last.get(item.id);
    if (!last) return '–';
    const warm = isWarm(item.sets[idx]);
    const k = item.sets.slice(0, idx).filter((x) => isWarm(x) === warm).length;
    const p = (warm ? last.warmup : last.work)[k];
    return p ? setLabel(p, ex) : '–';
  }

  function rowHTML(item, idx, ex, badge) {
    const set = item.sets[idx];
    const warm = isWarm(set);
    const no = warm ? $t('A##Aufwärmsatz') : String(item.sets.slice(0, idx + 1).filter((x) => !isWarm(x)).length);
    const ph = placeholderFor(item, idx, ctx.last.get(item.id));
    const cols = COLS[ex.tracking] || COLS.gewicht_wdh;
    const inputs = cols.filter(([f]) => f).length;
    let n = 0;
    const cell = ([f, label]) => {
      if (!f) return ex.tracking === 'zeit' ? `<button class="set-play" type="button" data-hold aria-label="${$t('Zeit ablaufen lassen')}"><i>${icon('play')}</i></button>` : '<span></span>';
      n += 1;
      const phv = fieldText(fieldValue(ph, f), f);
      const mode = f === 'reps' || f === 'seconds' ? 'numeric' : 'decimal';
      return `<input class="set-in" data-f="${f}" type="text" inputmode="${mode}" autocomplete="off" enterkeyhint="${n < inputs ? 'next' : 'done'}"
        value="${esc(fieldText(fieldValue(set, f), f))}" placeholder="${esc(phv || colLabel(label))}" aria-label="${esc(colLabel(label))}">`;
    };
    return `<div class="set-row sw-row ${set.done ? 'done' : ''} ${warm ? 'warm' : ''} ${ctx.prs.has(set) ? 'pr' : ''} ${ctx.next === set ? 'next' : ''} ${ctx.final === set ? 'final' : ''}" ${ctx.next === set ? 'aria-current="step" ' : ''}data-item="${item.id}" data-idx="${idx}">
      ${delButton()}${altHint(warm ? 'dumbbell' : 'flame', warm ? $t('Arbeitssatz') : $t('Aufwärmsatz'))}
      <div class="set-main">
        <button class="set-no" type="button" data-type aria-label="${$t('Satz-Optionen: Satzart wechseln oder löschen')}">${badge ? `<small>${badge}</small>` : ''}${no}</button>
        <span class="set-prev">${ctx.final === set ? finalTag() : ''}${esc(prevText(item, idx, ex))}</span>
        ${cols.map(cell).join('')}
        <button class="set-check" type="button" data-check aria-label="${$t('Satz abhaken')}">${icon('check')}<span class="pr-badge" title="${$t('Rekord')}">${icon('trophy')}</span></button>
      </div>
    </div>`;
  }

  // Kopf: nur Name und Knoepfe. Das Ziel zeigen Zahl der Zeilen und Platzhalter, das letzte Mal die Spalte
  // „Vorher“; Hinweise aus der Vorlage stehen in der Notiz der Uebung (db.js, notesToExercises).
  function exHead(item, ex, badge) {
    const hint = ctx.hints.get(item.id);
    const applied = hint && item.sets.filter((x) => !isWarm(x) && !x.done).every((x) => x.kg === hint.kg) && item.sets.some((x) => !isWarm(x) && !x.done);
    return `<div class="ex-head" data-item="${item.id}">
      <div class="ex-title">
        <div class="grow">
          <h3 class="ex-name">${ex.id ? `<button class="ex-open" type="button" data-ex-open aria-label="${$t`So geht ${esc(ex.name)}`}">` : ''}${badge ? `<span class="ss-badge">${badge}</span>` : ''}${esc(ex.name)}${ex.id ? `${icon('info')}</button>` : ''}</h3>
        </div>
        ${badge ? '' : foldBtnHTML()}
        <button class="icon-btn plain sm" type="button" data-ex-menu aria-label="${$t`Optionen für ${esc(ex.name)}`}">${icon('more')}</button>
        ${badge ? '' : `<span class="ex-grip" aria-hidden="true">${icon('grip')}</span>`}
      </div>
      <p class="ex-sum" data-item="${item.id}">${sumHTML(item)}</p>
      ${ex.id && ex.note ? `<button class="ex-note" type="button" data-ex-note aria-label="${$t`Notiz ändern: ${esc(ex.note)}`}">${icon('note')}<span>${esc(ex.note)}</span></button>` : ''}
      ${hint ? `<button class="chip chip-accent prog-chip ${applied ? 'applied' : ''}" type="button" data-prog="${hint.kg}">${icon(applied ? 'check' : 'arrowUp')}${applied ? $t`${esc(fmtKg(hint.kg))} ${wu()} eingetragen` : $t`${esc(fmtKg(hint.kg))} ${wu()} versuchen`}</button>` : ''}
      <div class="warm-slot" data-item="${item.id}">${warmHintHTML(item)}</div>
    </div>`;
  }

  /** Empfehlung unter dem Kopf: Aufwaermgewicht ans gestiegene Arbeitsgewicht anpassen */
  function warmHintHTML(item) {
    const kg = warmAdjust(item, ctx.last.get(item.id));
    if (kg == null) return '';
    return `<button class="chip warm-chip" type="button" data-warm-adj="${kg}">${icon('flame')}<span>${$t`Mehr Gewicht – aufwärmen mit ${esc(fmtKg(kg))} ${wu()}?`}</span></button>`;
  }
  function refreshWarmHint(item) {
    const slot = root.querySelector(`.warm-slot[data-item="${item.id}"]`);
    if (!slot) return;
    const html = warmHintHTML(item);
    if (slot.innerHTML !== html) slot.innerHTML = html;
  }

  // Unter jeder Uebung: Aufwaermsatz (wird vor den Arbeitssaetzen eingefuegt) und Arbeitssatz
  function addRowHTML(items) {
    const ids = items.map((it) => it.id).join(',');
    const warm = items.some((it) => WARM_CATS.includes(exOf(it).category));
    return `<div class="add-row">
      ${warm ? `<button class="add-set add-warm" type="button" data-add-warm="${ids}">${$t`${icon('plus')}Aufwärmsatz`}</button>` : ''}
      <button class="add-set" type="button" data-add-set="${ids}">${icon('plus')}${items.length > 1 ? $t('Satz für alle') : $t('Satz##Spalte')}</button>
    </div>`;
  }

  // ---------- Einklappen: fertige Uebungen klappen zu einer Zeile zusammen ----------
  // Fertig = alle Arbeitssaetze abgehakt (offene Aufwaermsaetze fallen beim Beenden ohnehin weg)
  const itemDone = (it) => it.sets.some((x) => !isWarm(x)) && it.sets.every((x) => isWarm(x) || x.done);
  const blockDone = (block) => block.every(itemDone);
  const foldBtnHTML = () => `<button class="icon-btn plain sm ex-fold-btn" type="button" data-fold-toggle aria-label="${$t('Einklappen')}">${icon('chevronUp')}</button>`;
  function sumHTML(it) {
    const ex = exOf(it);
    const work = it.sets.filter((x) => !isWarm(x) && x.done);
    return `${icon('check')}<span>${work.map((x) => esc(setLabel(x, ex))).join('\u2003')}</span>`;
  }
  const foldClass = (block) => {
    const done = blockDone(block);
    // Wieder offen (z. B. Satz dazu): Sind dann alle fertig, klappt sie erneut von selbst zu
    if (!done) unfolded.delete(block[0].id);
    return `${done ? 'complete' : ''} ${done && !unfolded.has(block[0].id) ? 'folded' : ''}`;
  };
  const cardOf = (id) => root.querySelector(`.ex-card[data-block="${id}"]`);
  const blockOf = (item) => blocks().find((b) => b.includes(item));

  /** Karte auf- oder zuklappen, die Hoehe gleitet mit */
  function setFolded(card, on) {
    if (on) card.querySelectorAll('.ex-sum').forEach((el) => { const it = itemById(el.dataset.item); if (it) el.innerHTML = sumHTML(it); });
    const h0 = card.offsetHeight;
    card.classList.toggle('folded', on);
    const h1 = card.offsetHeight;
    if (!h0 || h0 === h1 || !card.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    card.style.overflow = 'hidden';
    const a = card.animate([{ height: `${h0}px` }, { height: `${h1}px` }], { duration: 280, easing: 'cubic-bezier(.22, .8, .24, 1)' });
    const end = () => { card.style.overflow = ''; };
    a.onfinish = end;
    a.oncancel = end;
  }

  /** Nach dem Abhaken: Ist der Block jetzt fertig, kurz den gruenen Haken zeigen, dann zuklappen */
  function syncFold(item, justDone) {
    const block = blockOf(item);
    const card = block && cardOf(block[0].id);
    if (!card) return;
    const id = block[0].id;
    const done = blockDone(block);
    card.classList.toggle('complete', done);
    clearTimeout(foldTimers.get(id));
    if (!done) { unfolded.delete(id); return; }
    if (!justDone) return;
    const doneAt = performance.now();
    const later = () => foldTimers.set(id, setTimeout(() => {
      const c = cardOf(id);
      const b = blocks().find((x) => x[0].id === id);
      if (!c || !b || !blockDone(b) || unfolded.has(id) || c.classList.contains('folded')) return;
      // Erst nach dem Haken wieder in ein Feld der Karte gegangen (Korrektur): warten, bis es verlassen
      // ist. Was schon vorher den Fokus hatte, haelt nicht auf: das Feld, in dem man eben die
      // Wiederholungen eingetragen hat (Tastatur geht zu), oder im Browser der angeklickte Haken.
      const a = document.activeElement;
      if (a && a !== document.body && c.contains(a)) {
        if (a.matches('input, textarea') && typedAt > doneAt) { later(); return; }
        a.blur();
      }
      setFolded(c, true);
      setTimeout(() => bringNextUp(doneAt), 320); // nach dem Zuklappen (280 ms)
    }, 800));
    later();
  }

  // ---------- Naechste Uebung rueckt nach oben ----------
  // Nach einer fertigen Uebung gleitet die naechste offene sanft unter die Kopfleiste, aber nur nach
  // unten, nur wenn sie noch in der unteren Haelfte steht und nur, wenn man seit dem Abhaken nichts
  // angefasst hat (sonst zieht die Seite unter dem Finger weg).
  let touchedAt = 0;
  const onTouched = () => { touchedAt = performance.now(); };
  function bringNextUp(doneAt) {
    if (gone || finished || touchedAt > doneAt || root.classList.contains('reordering')) return;
    const a = document.activeElement;
    if (a && a.matches && a.matches('input, textarea')) return;
    const next = nextSet();
    const it = next && s.items.find((x) => x.sets.includes(next));
    const block = it && blockOf(it);
    const card = block && cardOf(block[0].id);
    const sc = scroller(), head = root.querySelector('.wk-head');
    if (!card || !sc || !head) return;
    // Zuklappen noch nicht fertig (Animation haengt): Ziel nach der endgueltigen Hoehe berechnen
    root.querySelectorAll('.ex-card').forEach((c) => { if (c.getAnimations) c.getAnimations().forEach((a) => a.finish()); });
    const top = head.getBoundingClientRect().bottom;
    const y = card.getBoundingClientRect().top;
    if (y - top < (window.innerHeight - top) * 0.4) return; // steht schon weit genug oben
    sc.scrollTo({ top: sc.scrollTop + y - top - 10, behavior: still() ? 'auto' : 'smooth' });
  }

  /** Satzzeilen eines Blocks von oben nach unten: [[Uebung, Satz-Index]]; im Supersatz abwechselnd */
  function blockRows(block) {
    const rows = [];
    const max = Math.max(...block.map((it) => it.sets.length));
    for (let r = 0; r < max; r++) block.forEach((it) => { if (it.sets[r]) rows.push([it, r]); });
    return rows;
  }

  // data-block = erste Uebung des Blocks (Kennung beim Umsortieren per Gedrueckthalten)
  function blockHTML(block) {
    if (block.length === 1) {
      const item = block[0], ex = exOf(item);
      return `<section class="card ex-card ${foldClass(block)}" data-block="${item.id}">
        ${exHead(item, ex, '')}
        ${item.sets.length ? setHeader(ex.tracking) : ''}
        <div class="sets">${item.sets.map((x, i) => rowHTML(item, i, ex, '')).join('')}</div>
        ${addRowHTML(block)}
      </section>`;
    }
    const letter = block[0].supersetGroup;
    const rows = blockRows(block).map(([it, r]) => rowHTML(it, r, exOf(it), `${letter}${block.indexOf(it) + 1}`));
    const tr = exOf(block[0]).tracking;
    const same = block.every((it) => exOf(it).tracking === tr);
    return `<section class="card ex-card ss-card ${foldClass(block)}" data-block="${block[0].id}">
      <div class="ss-title">${$t`${icon('link')}Supersatz ${letter}\u2003abwechselnd${foldBtnHTML()}`}<span class="ex-grip" aria-hidden="true">${icon('grip')}</span></div>
      ${block.map((it, k) => exHead(it, exOf(it), `${letter}${k + 1}`)).join('<div class="ss-sep"></div>')}
      ${same && rows.length ? setHeader(tr) : ''}
      <div class="sets">${rows.join('')}</div>
      ${addRowHTML(block)}
    </section>`;
  }

  function blocks() {
    const info = groupInfo(s.items);
    const out = [];
    s.items.forEach((it, i) => {
      if (info[i] && !info[i].first) out[out.length - 1].push(it);
      else out.push([it]);
    });
    return out;
  }

  // ---------- Aufwaermen ----------
  // Cardio-Hinweis + Mobility-Routine aus der Vorlage zum Abhaken; klappt zu, sobald alles erledigt ist
  const wuReq = (w) => w.rows.filter((r) => !r.optional);
  const wuDone = (w) => wuReq(w).every((r) => r.done);
  const wuSub = (w) => (wuDone(w) ? $t('Erledigt') : $t`${wuReq(w).filter((r) => r.done).length} von ${wuReq(w).length}`);
  let wuTimer = null;
  // Alles Noetige erledigt: kurz zeigen, dann zuklappen
  function closeWarmupSoon() {
    const w = s.warmup;
    wuTimer = setTimeout(() => { if (wuDone(w) && w.open) { w.open = false; syncWarmup(); save(); } }, 650);
  }

  function warmupHTML() {
    const w = s.warmup;
    if (!w || !w.rows || !w.rows.length) return '';
    const all = wuDone(w);
    const firstMob = w.rows.findIndex((r) => r.kind === 'mobility');
    const rows = w.rows.map((r, i) => `
      ${i === 0 && r.kind === 'cardio' ? '<div class="wu-label">' + $t('Cardio') + '</div>' : ''}
      ${i === firstMob ? `<div class="wu-label"><span>${esc(w.title || $t('Mobility'))}</span>${w.note ? `<span class="wu-tag">${esc(w.note)}</span>` : ''}</div>` : ''}
      <button class="wu-row ${r.done ? 'done' : ''}" type="button" data-wu-row="${i}" aria-pressed="${r.done ? 'true' : 'false'}">
        <span class="wu-check">${icon('check')}</span>
        <span class="wu-name">${esc(r.name)}</span>
        ${r.optional ? '<span class="wu-tag">' + $t('optional') + '</span>' : ''}
      </button>`).join('');
    return `<section class="card wu-card ${w.open ? 'open' : ''} ${all ? 'complete' : ''}">
      <button class="wu-head" type="button" data-wu-toggle aria-expanded="${w.open ? 'true' : 'false'}">
        <span class="icon-disc sm wu-disc">${icon(all ? 'check' : 'flame')}</span>
        <span class="wu-text grow"><span class="wu-title">${$t('Aufwärmen')}</span><span class="wu-sub">${wuSub(w)}</span></span>
        <span class="wu-chev">${icon('chevronDown')}</span>
      </button>
      <button class="wu-all" type="button" data-wu-all>${$t('Alle abhaken')}</button>
      <div class="wu-body"><div class="wu-inner"><div class="wu-list">${rows}</div></div></div>
    </section>`;
  }

  // Kopf und Zustand der Karte nachziehen, ohne sie neu aufzubauen (Auf-/Zuklappen bleibt animiert)
  function syncWarmup() {
    const w = s.warmup;
    const card = root.querySelector('.wu-card');
    if (!w || !card) return;
    const all = wuDone(w);
    card.classList.toggle('open', !!w.open);
    card.classList.toggle('complete', all);
    card.querySelector('[data-wu-toggle]').setAttribute('aria-expanded', w.open ? 'true' : 'false');
    card.querySelector('.wu-disc').innerHTML = icon(all ? 'check' : 'flame');
    card.querySelector('.wu-sub').textContent = wuSub(w);
  }

  const elapsed = () => fmtClock(sessionDuration(s));
  // Restzeit neben der Dauer: sinkt mit jedem abgehakten Satz und jeder Aufwaerm-Zeile; leer, wenn alles
  // erledigt ist. Kurz, damit die Pille auch auf schmalen iPhones zwischen die Knoepfe passt.
  function leftText() {
    const m = remainingMinutes(s);
    if (!(m > 0)) return '';
    const r = Math.max(1, Math.round(m));
    return r < 60 ? $t`noch ${r} min` : $t`noch ${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')} h`;
  }
  // Ein Tipp auf die Pille haelt die Uhr an, der naechste laesst sie weiterlaufen; das Workout bleibt offen
  const pillHTML = () => `<span class="wk-clock">${icon(s.pausedAt ? 'play' : 'pause')}<span id="wk-clock" role="timer" aria-label="${$t('Dauer')}">${elapsed()}</span></span>
    ${s.pausedAt ? `<span class="wk-left">${$t('Pausiert')}</span>` : `<span class="wk-left" id="wk-left" aria-label="${$t('Voraussichtliche Restdauer')}">${leftText()}</span>`}`;
  function drawPill() {
    const b = root.querySelector('.wk-pill');
    if (!b) return;
    b.classList.toggle('paused', !!s.pausedAt);
    b.setAttribute('aria-label', s.pausedAt ? $t('Workout fortsetzen') : $t('Workout pausieren'));
    b.innerHTML = pillHTML();
  }
  function togglePause(on = !s.pausedAt) {
    if (finished || on === !!s.pausedAt) return;
    if (on) { if (sw) sw.stop(); pauseWorkout(s); } else resumeWorkout(s);
    drawPill();
  }
  // Restzeit rollt wie ein Zaehlwerk auf den neuen Wert (lib/roll.js)
  function updateLeft() {
    const el = root.querySelector('#wk-left');
    if (el) rollTo(el, leftText(), el.querySelector('.sr-only')?.textContent ?? el.textContent);
  }

  // Fortschritt als gruener Rahmen um „Beenden“, nach der voraussichtlichen Restzeit (lib/estimate.js):
  // Jede erledigte Minute schliesst ihn ein Stueck weiter (oben in der Mitte beginnend, im Uhrzeigersinn),
  // also auch das Aufwaermen und Aufwaermsaetze. Geschlossen, wenn nichts mehr offen ist.
  function progressFrac() {
    const all = totalMinutes(s);
    return all > 0 ? Math.min(1, Math.max(0, 1 - remainingMinutes(s) / all)) : 0;
  }
  let ringLen = 0;
  function layoutRing() {
    const b = root.querySelector('.wk-finish');
    const svg = b && b.querySelector('.wk-ring');
    if (!svg) return;
    const w = b.offsetWidth, h = b.offsetHeight;
    if (!w || !h) { ringLen = 0; return; }
    const i = 1.25; // halbe Strichstaerke: Rahmen liegt innen auf der Kante
    const r = (h - 2 * i) / 2;
    const d = `M${w / 2} ${i}H${w - i - r}A${r} ${r} 0 0 1 ${w - i - r} ${h - i}H${i + r}A${r} ${r} 0 0 1 ${i + r} ${i}Z`;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.querySelectorAll('path').forEach((p) => p.setAttribute('d', d));
    ringLen = 2 * Math.max(0, w - 2 * i - 2 * r) + 2 * Math.PI * r;
    const p = svg.querySelector('.wk-ring-prog');
    p.style.transition = 'none';
    p.style.strokeDasharray = `${ringLen} ${ringLen}`;
    p.style.strokeDashoffset = String(ringLen * (1 - progressFrac()));
    p.getBoundingClientRect();
    p.style.transition = '';
  }
  function updateRing() {
    const p = root.querySelector('.wk-ring-prog');
    if (!p) return;
    if (!ringLen) { layoutRing(); return; }
    p.style.strokeDashoffset = String(ringLen * (1 - progressFrac()));
  }
  // Eigener Scrollbereich statt Seiten-Scroll: Auf iOS verrutschen fest positionierte Elemente
  // (die Stoppuhr unten), wenn die Seite selbst scrollt und die Tastatur auf- und zugeht.
  const scroller = () => root.querySelector('.wk-scroll');
  function draw() {
    if (sw) { sw.destroy(); sw = null; }
    ctx = buildCtx();
    const top = scroller() ? scroller().scrollTop : null;
    root.innerHTML = `
      <div class="wk-scroll"><div class="wk-inner">
      <header class="wk-head">
        <button class="icon-btn" data-back="#/start" aria-label="${$t('Zur Startseite – das Workout läuft weiter')}">${icon('chevronLeft')}</button>
        <button class="wk-pill" type="button" data-pause>${pillHTML()}</button>
        <button class="wk-finish" type="button" data-finish><svg class="wk-ring" aria-hidden="true"><path class="wk-ring-track"/><path class="wk-ring-prog"/></svg>${$t('Beenden')}</button>
      </header>
      <div class="wk-title"><h1 class="wk-name">${esc(s.name)}</h1><a class="wk-lib" href="#/workouts" aria-label="${$t('Deine Workouts ansehen')}">${icon('layers')}<span>${$t('Workouts')}</span></a></div>
      ${warmupHTML()}
      ${s.templateNote ? `<div class="info-note mb-12">${icon('info')}<span>${esc(s.templateNote)}</span></div>` : ''}
      ${s.items.length
        ? `<div class="stack">${blocks().map(blockHTML).join('')}</div>`
        : '<div class="card empty"><strong>' + $t('Freies Workout') + '</strong>' + $t('Füge deine erste Übung hinzu.') + '</div>'}
      <button class="btn btn-card mt-12" type="button" data-add-ex>${$t`${icon('plus')}Übung hinzufügen`}</button>
      <a class="btn btn-text mt-4" href="#/timer">${$t`${icon('timer')}Intervalltimer`}</a>
      <label class="field mt-16">
        <span class="field-label">${$t('Notiz zum Workout')}</span>
        <textarea class="input" data-session-note rows="2" placeholder="${$t('Wie lief’s? (optional)')}">${esc(s.note || '')}</textarea>
      </label>
      </div></div>
      <div class="sw-dock" id="sw-dock">
        <div class="sw-host" id="sw-host"></div>
      </div>`;
    if (top != null) scroller().scrollTop = top;
    drawPill();
    sw = stopwatchBar(root.querySelector('#sw-host'), { session: s, save });
    layoutRing();
  }

  function refreshRow(item, idx) {
    const row = root.querySelector(`.set-row[data-item="${item.id}"][data-idx="${idx}"]`);
    if (!row) return;
    const set = item.sets[idx];
    row.classList.toggle('done', !!set.done);
    row.querySelectorAll('.set-in').forEach((inp) => { inp.value = fieldText(fieldValue(set, inp.dataset.f), inp.dataset.f); });
  }
  function refreshPRs() {
    const prs = sessionRecords(s).bySet;
    root.querySelectorAll('.set-row').forEach((row) => {
      const item = itemById(row.dataset.item);
      const set = item && item.sets[Number(row.dataset.idx)];
      row.classList.toggle('pr', !!set && prs.has(set));
    });
  }
  const refreshPRsSoon = debounce(refreshPRs, 400);
  // Platzhalter der anderen Saetze haengen evtl. von diesem Satz ab (Vorwerte ohne Verlauf, gesteigertes
  // Gewicht mit mehr als 6 Wdh., Aufwaermsatz = halbes Gewicht des ersten Arbeitssatzes)
  function refreshPlaceholders(item, idx) {
    item.sets.forEach((x, j) => {
      if (j === idx) return;
      const ph = placeholderFor(item, j, ctx.last.get(item.id));
      const r = root.querySelector(`.set-row[data-item="${item.id}"][data-idx="${j}"]`);
      if (!r) return;
      r.querySelectorAll('.set-in').forEach((el) => {
        const t = fieldText(fieldValue(ph, el.dataset.f), el.dataset.f);
        el.placeholder = t || (COLS[exOf(item).tracking] || COLS.gewicht_wdh).find(([f]) => f === el.dataset.f)?.[1] || '';
      });
    });
  }

  // ---------- Loeschen mit „Rückgängig“ ----------
  let undo = null;
  const offerUndo = (text, restore, after) => {
    undo = undoBar(text, () => {
      if (finished || gone) return false;
      restore();
      swiper.forget();
      save();
      draw();
      if (after) after();
      return true;
    });
  };

  // ---------- Saetze wachsen auf und klappen zu ----------
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || !Element.prototype.animate;
  const rowOf = (item, set) => root.querySelector(`.set-row[data-item="${item.id}"][data-idx="${item.sets.indexOf(set)}"]`);
  const EASE = 'cubic-bezier(.22, .8, .24, 1)';
  /** Neue Satzzeilen fahren von 0 auf ihre Hoehe auf */
  function growSets(pairs) {
    if (still()) return;
    pairs.forEach(([item, set]) => {
      const row = rowOf(item, set);
      if (!row) return;
      const h = row.offsetHeight;
      row.animate([{ height: '0px', opacity: 0 }, { height: `${h}px`, opacity: 1 }], { duration: 280, easing: EASE });
      row.querySelector('.set-main').animate([{ transform: 'translateY(-12px)' }, { transform: 'none' }], { duration: 280, easing: EASE });
    });
  }
  /** Satz aus dem Workout nehmen, mit „Rückgängig“ */
  function dropSet(item, set) {
    const k = item.sets.indexOf(set);
    if (k < 0 || finished) return;
    const nr = item.sets.slice(0, k + 1).filter((x) => !isWarm(x)).length;
    item.sets.splice(k, 1);
    swiper.forget();
    save();
    draw();
    offerUndo(isWarm(set) ? $t('Aufwärmsatz gelöscht') : $t`Satz ${nr} gelöscht`,
      () => item.sets.splice(Math.min(k, item.sets.length), 0, set),
      () => growSets([[item, set]]));
  }
  /** Loeschen aus dem Menue des Satzes: Die Zeile klappt zu (beim Wischen macht das lib/swipe.js) */
  function removeSet(item, idx) {
    const set = item.sets[idx];
    if (set) foldAway(rowOf(item, set), () => { if (!gone) dropSet(item, set); });
  }

  // ---------- Aktionen ----------
  /** Der Haken zieht sich als Linie (CSS .just-done), statt sofort dazustehen */
  function drawCheck(el) {
    if (!el) return;
    el.classList.remove('just-done');
    void el.offsetWidth;
    el.classList.add('just-done');
    setTimeout(() => el.classList.remove('just-done'), 450);
  }
  function check(item, idx) {
    const set = item.sets[idx];
    const ex = exOf(item);
    if (set.done) {
      set.done = false;
      set.doneAt = null;
    } else {
      const ph = placeholderFor(item, idx, ctx.last.get(item.id)) || {};
      (COLS[ex.tracking] || COLS.gewicht_wdh).forEach(([f]) => {
        if (!f) return;
        const key = f === 'min' ? 'seconds' : f;
        if (set[key] == null && ph[key] != null) set[key] = ph[key];
      });
      const missing = (REQUIRED[ex.tracking] || []).find((f) => set[f] == null)
        || (ex.tracking === 'distanz_zeit' && set.km == null && set.seconds == null ? 'km' : null);
      if (missing) {
        refreshRow(item, idx);
        const inp = root.querySelector(`.set-row[data-item="${item.id}"][data-idx="${idx}"] .set-in[data-f="${missing === 'seconds' && ex.tracking === 'distanz_zeit' ? 'min' : missing}"]`);
        if (inp) inp.focus();
        toast(missing === 'kg' ? $t('Bitte Gewicht eintragen') : missing === 'reps' ? $t('Bitte Wiederholungen eintragen') : $t('Bitte Wert eintragen'));
        return false;
      }
      set.done = true;
      set.doneAt = new Date().toISOString();
      togglePause(false); // weiter trainiert, ohne die Uhr wieder anzutippen
      unlockAudio();
      startRest(item, idx);
    }
    refreshRow(item, idx);
    if (set.done) drawCheck(root.querySelector(`.set-row[data-item="${item.id}"][data-idx="${idx}"]`));
    refreshNext();
    refreshPRs();
    save();
    syncFold(item, set.done);
    refreshPlaceholders(item, idx);
    refreshWarmHint(item);
    return true;
  }

  /**
   * Pause nach einem Haken. Im Supersatz erst, wenn die ganze Runde (dieselbe Satz-Zeile aller Uebungen) abgehakt ist;
   * bis dahin ruht auch eine Pause, die noch von der Runde davor laeuft, sonst klingelte sie mitten in den Satz.
   */
  let restDue = false; // die ruhende Pause war von Hand gestartet und geht nach der Runde weiter
  let hideTip = () => {};
  function startRest(item, idx) {
    if (!sw) return;
    const want = db.state.settings.stopwatchAutoStart || sw.running() || restDue;
    restDue = false;
    if (!want) return;
    const block = blockOf(item) || [item];
    if (block.some((it) => it.sets[idx] && isOpen(it, it.sets[idx]))) { restDue = true; sw.stop(); } else { sw.restart(restFor(block)); hideTip(); hideTip = showTip('rest'); }
  }

  /** Eigene Pausenzeit (exercise.restSec), im Supersatz die laengste; null = wie in den Einstellungen */
  function restFor(block) {
    const own = block.map((it) => exOf(it).restSec);
    if (own.every((x) => x == null)) return null;
    return Math.max(...own.map((x) => x ?? (Number(db.state.settings.stopwatchIntervalSec) || 0)));
  }

  /** Play-Knopf einer Zeituebung: die eingetragene (sonst vorgeschlagene) Zeit laeuft ab, danach ist der Satz abgehakt */
  let hold = null;
  function startHold(item, idx, row) {
    const set = item.sets[idx], ex = exOf(item);
    if (hold || !set || set.done) return;
    const seconds = set.seconds ?? placeholderFor(item, idx, ctx.last.get(item.id))?.seconds;
    if (!(seconds > 0)) {
      row.querySelector('.set-in')?.focus();
      toast($t('Trag zuerst deine Zielzeit ein'));
      return;
    }
    const a = document.activeElement;
    if (a && a.matches && a.matches('input, textarea')) a.blur();
    const rest = sw && sw.stop(); // die Pause ist vorbei; nach dem Abbrechen laeuft sie weiter
    if (rest) restDue = true;
    const nr = item.sets.slice(0, idx + 1).filter((x) => !isWarm(x)).length;
    hold = holdTimer({
      name: ex.name,
      sub: isWarm(set) ? $t('Aufwärmsatz') : $t`Satz ${nr} von ${item.sets.filter((x) => !isWarm(x)).length}`,
      seconds,
      onEnd: (sec) => {
        hold = null;
        if (gone || finished) return;
        if (sec == null) { if (rest && sw) { sw.resume(rest); restDue = false; } return; }
        const k = item.sets.indexOf(set);
        if (k < 0 || set.done) return;
        set.seconds = sec;
        // Frueher aufgehoert: das selbst eingetippte Ziel bleibt fuer die naechsten Saetze stehen
        if (sec < seconds && !item.target?.seconds) item.target = { ...(item.target || {}), seconds };
        check(item, k);
        if (sec < seconds) toast($t`${sec} s eingetragen`);
      },
    });
  }

  /**
   * Knopf ueber der Haken-Spalte: alle offenen Saetze eines Blocks nacheinander abhaken, von oben nach unten
   * (im Supersatz abwechselnd), jeder mit seiner eigenen Haken-Animation. Fehlt irgendwo ein Wert, endet es dort
   * mit demselben Hinweis wie beim einzelnen Haken. Sind schon alle abgehakt, nimmt der Knopf alle zurueck.
   */
  let allTimer = 0;
  function checkAll(block) {
    if (allTimer) return; // laeuft schon
    const rows = blockRows(block).map(([it, r]) => [it, it.sets[r]]);
    const open = rows.filter(([, set]) => !set.done);
    if (!open.length) {
      rows.forEach(([it, set]) => { const i = it.sets.indexOf(set); if (i >= 0 && set.done) check(it, i); });
      return;
    }
    let k = 0;
    const step = () => {
      allTimer = 0;
      while (k < open.length) {
        const [it, set] = open[k++];
        const i = it.sets.indexOf(set); // Saetze koennen inzwischen geloescht oder umsortiert sein
        if (gone || i < 0 || set.done) continue;
        if (check(it, i) === false) return;
        if (k < open.length) allTimer = setTimeout(step, 170);
        return;
      }
    };
    step();
  }

  function itemFor(exerciseId) {
    const tpl = s.templateId ? db.template(s.templateId) : null;
    const tItem = tpl ? tpl.items.find((x) => x.exerciseId === exerciseId) : null;
    const last = lastPerformance(exerciseId, s.id);
    const count = (tItem && tItem.sets) || (last && last.work.length) || 3;
    return sessionItem(exerciseId, tItem ? { ...tItem, supersetGroup: null } : {}, count, { warmup: true });
  }

  async function addExercises() {
    save.flush();
    const res = await pickExercises({ title: $t('Übung hinzufügen'), multi: true });
    res.ids.forEach((id) => s.items.push(itemFor(id)));
    if (res.create != null) {
      prefill.name = res.create;
      prefill.onSaved = (id) => { s.items.push(itemFor(id)); db.putSession(s, { silent: true }); };
      await db.putSession(s, { silent: true });
      navigate('#/neue-uebung');
      return;
    }
    if (res.ids.length) {
      save();
      draw();
      const cards = root.querySelectorAll('.ex-card');
      if (cards.length) cards[cards.length - 1].scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function doSwap(item, id) {
    // Satzzahl bleibt; Aufwaermsaetze passend zur neuen Uebung (Kraft mit Gewicht: mindestens einer)
    const ex = db.exercise(id);
    const warm = item.sets.filter(isWarm).length;
    const work = Math.max(1, item.sets.length - warm);
    const w = presetWarmup(ex) ? Math.max(1, warm) : (ex && WARM_CATS.includes(ex.category) ? warm : 0);
    if (undo) undo.close(); // ein geloeschter Satz der alten Uebung passt nicht mehr
    item.exerciseId = id;
    item.sets = [...Array.from({ length: w }, () => newSet('warmup')), ...Array.from({ length: work }, () => newSet())];
    item.note = '';
    item.target = { ...(item.target || {}), startKg: null };
    delete item.insteadOf;
    delete item.splitFrom;
  }

  // ---------- Uebung tauschen ----------
  // insteadOf ({ id, target }) merkt sich die geplante Uebung fuer den Weg zurueck. Sind schon Arbeitssaetze
  // abgehakt, bleiben sie bei ihrer Uebung stehen und die neue uebernimmt nur die offenen (splitFrom = ID des
  // Eintrags mit dem Rest). So ein geteilter Tausch gilt nur heute, sonst fragt das Beenden nach der Vorlage.
  /** Tauscht, ohne zu speichern -> Funktion, die es zuruecknimmt */
  function exchange(item, id) {
    const plan = item.insteadOf || { id: item.exerciseId, target: item.target };
    if (item.sets.some((x) => !isWarm(x) && x.done)) {
      const before = item.sets;
      const rest = before.filter((x) => !isWarm(x) && !x.done).length;
      const extra = sessionItem(id, { ...item.target, startKg: null, supersetGroup: item.supersetGroup }, Math.max(1, rest));
      extra.insteadOf = plan;
      extra.splitFrom = item.id;
      if (undo) undo.close();
      item.sets = before.filter((x) => x.done);
      s.items.splice(s.items.indexOf(item) + 1, 0, extra);
      return () => {
        item.sets = before;
        s.items = s.items.filter((it) => it !== extra);
      };
    }
    const before = { ...item };
    doSwap(item, id);
    // Schon warm von der geplanten Uebung, oder der Ersatz braucht es nicht (z. B. Planks)
    if (before.splitFrom || !presetWarmup(db.exercise(id))) item.sets = item.sets.filter((x) => !isWarm(x));
    if (id === plan.id) item.target = plan.target; // das geplante Geraet ist wieder frei
    else {
      item.insteadOf = plan;
      if (before.splitFrom) item.splitFrom = before.splitFrom;
    }
    return () => {
      delete item.insteadOf;
      delete item.splitFrom;
      Object.assign(item, before);
    };
  }
  async function swap(item) {
    const current = exOf(item);
    const planned = item.insteadOf && db.exercise(item.insteadOf.id);
    const res = await pickSwap({
      ex: planned || current,
      current,
      // Zurueck zur geplanten Uebung, ausser ihre ersten Saetze stehen noch im Workout
      back: !!planned && !s.items.some((it) => it.exerciseId === planned.id),
      skip: new Set(s.items.map((it) => it.exerciseId)),
      keep: item.sets.some((x) => !isWarm(x) && x.done),
    });
    if (!res || gone || finished || !s.items.includes(item)) return;
    if (res.create != null) {
      prefill.name = res.create;
      prefill.onSaved = (id) => { exchange(item, id); db.putSession(s, { silent: true }); };
      save.flush();
      navigate('#/neue-uebung');
      return;
    }
    const restore = exchange(item, res.id);
    swiper.forget();
    save();
    draw();
    offerUndo($t('Übung getauscht'), restore);
  }

  // Satznummer antippen: Satzart wechseln oder Satz loeschen
  async function setMenu(item, set) {
    const warm = isWarm(set);
    const nr = item.sets.filter((x) => !isWarm(x)).indexOf(set) + 1;
    const v = await actionSheet({
      title: `${exOf(item).name}\u2003${warm ? $t('Aufwärmsatz') : $t`Satz ${nr}`}`,
      actions: [
        warm ? { label: $t('Zum Arbeitssatz machen'), value: 'work', icon: 'swap' } : { label: $t('Zum Aufwärmsatz machen'), value: 'warmup', icon: 'swap' },
        { label: $t('Satz löschen'), value: 'del', icon: 'trash', danger: true },
      ],
    });
    const k = item.sets.indexOf(set);
    if (!v || k < 0) return;
    if (v === 'del') { removeSet(item, k); return; }
    setType(set, v);
  }
  function setType(set, v) {
    set.type = v;
    swiper.forget();
    save();
    draw();
    toast(v === 'warmup' ? $t('Aufwärmsatz – zählt nicht für die Statistik') : $t('Arbeitssatz'));
  }

  async function itemMenu(item) {
    // Verschieben geht per Gedrueckthalten, Saetze loescht man per Wischen oder ueber die Satznummer
    const ex = exOf(item);
    const v = await actionSheet({
      title: ex.name,
      actions: [
        ...(itemDone(item) ? [] : [{ label: $t('Übung tauschen'), value: 'swap', icon: 'swap' }]),
        ...(laterSpot(item) >= 0 ? [{ label: $t('Gerät besetzt: später machen'), value: 'later', icon: 'clock' }] : []),
        ...(ex.id && !ex.note ? [{ label: $t('Notiz hinzufügen'), value: 'note', icon: 'note' }] : []),
        ...(ex.id ? [{ label: ex.restSec != null ? $t`Pausenzeit: ${restText(ex)}` : $t('Eigene Pausenzeit'), value: 'rest', icon: 'timer' }] : []),
        ...(ex.id ? [{ label: $t('Verlauf ansehen'), value: 'history', icon: 'chart' }] : []),
        { label: $t('Übung entfernen'), value: 'remove', icon: 'trash', danger: true },
      ],
    });
    if (v === 'swap') return swap(item);
    if (v === 'later') doLater(item);
    if (v === 'note') editNote(ex);
    if (v === 'rest') openRestSheet(ex);
    if (v === 'history') { save.flush(); navigate(`#/uebung/${ex.id}`); }
    if (v === 'remove') {
      if (item.sets.some((x) => x.done)) {
        const ok = await confirmSheet({ title: $t('Übung entfernen?'), message: $t('Abgehakte Sätze dieser Übung gehen verloren.'), confirm: $t('Entfernen'), danger: true });
        if (!ok) return;
      }
      const putBack = takeItem(() => s.items, s.items.indexOf(item));
      swiper.forget();
      save();
      draw();
      offerUndo($t`${ex.name} entfernt`, putBack);
    }
  }

  /**
   * „Gerät besetzt“ (in Erprobung, lib/trial.js „busy“): Die Uebung (im Supersatz die ganze Gruppe) rueckt hinter die naechste
   * offene, denn bis dahin ist das Geraet meist frei. Nur, solange noch kein Arbeitssatz abgehakt ist.
   * -> Stelle des naechsten offenen Blocks oder -1
   */
  function laterSpot(item) {
    if (!trial('busy')) return -1;
    const list = blocks(), i = list.findIndex((b) => b.includes(item));
    if (list[i].some((it) => it.sets.some((x) => x.done && !isWarm(x)))) return -1;
    return list.findIndex((b, j) => j > i && b.some((it) => !itemDone(it)));
  }
  function doLater(item) {
    const list = blocks(), i = list.findIndex((b) => b.includes(item)), to = laterSpot(item);
    if (to < 0) return;
    const was = [...s.items], wasMoved = s.moved, next = list[to][0];
    const [b] = list.splice(i, 1);
    list.splice(to, 0, b);
    s.items = list.flat();
    s.moved = true; // fragt am Ende nicht, ob die Vorlage diese Reihenfolge bekommen soll
    swiper.forget();
    save();
    draw();
    const card = cardOf(next.id), head = root.querySelector('.wk-head');
    if (card) scroller().scrollBy({ top: card.getBoundingClientRect().top - head.getBoundingClientRect().bottom - 10, behavior: still() ? 'auto' : 'smooth' });
    offerUndo($t`Kommt nach ${exOf(next).name}`, () => { s.items = was; s.moved = wasMoved; });
  }

  const redraw = () => { if (!finished && !gone) draw(); };
  const editNote = (ex) => editExerciseNote(ex, { onSaved: redraw, onUndo: (bar) => { undo = bar; } });

  // Mitten in den Saetzen gewechselt: Die angefangene Uebung zaehlt, ihr Ersatz fuer den Rest nicht
  const plannedItems = () => s.items.filter((it) => !it.splitFrom || !itemById(it.splitFrom));
  function templateChanged(tpl) {
    if (s.short) return false; // nur heute gekuerzt (lib/shorten.js)
    const ids = (l) => { const x = l.map((it) => it.exerciseId); return (s.moved ? x.sort() : x).join('|'); };
    return ids(tpl.items) !== ids(plannedItems());
  }
  function applyToTemplate(tpl) {
    const pool = tpl.items.map((x) => ({ ...x }));
    const items = plannedItems().map((it) => {
      const k = pool.findIndex((p) => p.exerciseId === it.exerciseId);
      if (k >= 0) return pool.splice(k, 1)[0];
      const t = it.target || {};
      return {
        exerciseId: it.exerciseId,
        sets: t.sets || Math.max(1, it.sets.filter((x) => !isWarm(x)).length) || 3,
        repsMin: t.repsMin ?? null, repsMax: t.repsMax ?? null, seconds: t.seconds ?? null, km: t.km ?? null,
        supersetGroup: it.supersetGroup, note: it.note || '', startKg: null,
      };
    });
    return { ...tpl, items: normalizeGroups(items) };
  }


  async function finish() {
    if (finished) return; // zweiter Tipp, waehrend schon gespeichert wird
    save.flush();

    const doneCount = s.items.reduce((n, it) => n + it.sets.filter((x) => x.done).length, 0);
    if (!doneCount) {
      const ok = await confirmSheet({ title: $t('Workout verwerfen?'), message: $t('Du hast noch keinen Satz abgehakt. Das Workout wird nicht gespeichert.'), confirm: $t('Verwerfen'), cancel: null, danger: true });
      if (!ok) return;
      finished = true;
      await db.deleteSession(s.id);
      navigate('#/start', { replace: true });
      undoBar($t('Workout verworfen'), async () => {
        if (db.activeSession()) { toast($t('Es läuft schon ein anderes Workout')); return false; }
        await db.putSession(s);
        return true;
      });
      return;
    }
    // Offene Aufwaermsaetze fallen still weg – sie zaehlen ohnehin nicht
    const openIn = (it) => it.sets.filter((x) => !x.done && !isWarm(x)).length;
    const open = s.items.reduce((n, it) => n + openIn(it), 0);
    const names = s.items.filter(openIn).map((it) => (db.exercise(it.exerciseId) || {}).name).filter(Boolean);
    const list = names.length > 4 ? $t`Offen: ${names.slice(0, 3).join(', ')} und ${names.length - 3} weitere.` : $t`Offen: ${names.join(', ')}.`;
    // Alles abgehakt: ohne Nachfrage fertig
    const ok = !open || await confirmSheet({
      title: $t('Workout beenden?'),
      message: `${open === 1 ? $t('1 offener Satz wird verworfen.') : $t`${open} offene Sätze werden verworfen.`}${trial('open') ? ` ${list}` : ''}`,
      confirm: $t('Beenden'), cancel: null, tone: 'good', // Abbrechen: wegwischen oder daneben tippen
    });
    if (!ok) return;
    const tpl = s.templateId ? db.template(s.templateId) : null;
    if (tpl && templateChanged(tpl)) {
      const take = await confirmSheet({
        title: $t('Änderungen in Vorlage übernehmen?'),
        message: $t`Du hast Übungen hinzugefügt, entfernt, getauscht oder umsortiert. Soll „${tpl.name}“ künftig so aussehen?`,
        confirm: $t('Übernehmen##Vorlage'), cancel: $t('Nur dieses Mal'),
      });
      if (take) await db.putTemplate(applyToTemplate(tpl));
    }
    finished = true;
    closeSession(s);
    await db.putSession(s);
    await collapseIntoSummary();
    markFresh(s.id); // die Zusammenfassung zaehlt ihre Kennzahlen hoch
    navigate(`#/zusammenfassung/${s.id}`, { replace: true });
  }

  /**
   * Uebergang zur Zusammenfassung: Die Uebungen klappen zu ihren Zeilen zusammen und fallen dann nach
   * oben ineinander, waehrend Kopf und Stoppuhr ausblenden. Danach blendet die Zusammenfassung auf.
   */
  function collapseIntoSummary() {
    if (still()) return Promise.resolve();
    const sc = scroller();
    const cards = [...root.querySelectorAll('.ex-card')];
    // Nur Uebungen mit abgehakten Saetzen klappen zu (die anderen sind schon weggefallen und blenden nur aus)
    const open = cards.filter((c) => !c.classList.contains('folded') && itemById(c.dataset.block));
    root.classList.add('wk-closing');
    open.forEach((c) => setFolded(c, true));
    const dock = root.querySelector('.sw-dock');
    if (dock) dock.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(140%)', opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    return new Promise((resolve) => setTimeout(() => {
      // Alle Karten rutschen auf die oberste sichtbare zu und werden dabei kleiner und blasser
      const head = root.querySelector('.wk-head');
      const topY = Math.max(head ? head.getBoundingClientRect().bottom + 12 : 0, cards.length ? cards[0].getBoundingClientRect().top : 0);
      const all = [...root.querySelectorAll('.wk-inner > :not(.wk-head)')];
      let longest = 0;
      all.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) { el.style.opacity = '0'; return; }
        const dy = Math.min(0, topY - r.top) * 0.85;
        const delay = Math.min(i, 8) * 35;
        longest = Math.max(longest, delay + 340);
        el.animate([
          { transform: 'none', opacity: 1 },
          { transform: `translateY(${dy}px) scale(.94)`, opacity: 0 },
        ], { duration: 340, delay, easing: 'cubic-bezier(.5, 0, .75, .2)', fill: 'forwards' });
      });
      if (sc) sc.style.overflow = 'hidden';
      setTimeout(resolve, longest);
    }, open.length ? 300 : 0)); // erst zuklappen lassen (280 ms, setFolded)
  }

  // Waehrend der Eingabe die Stoppuhr-Leiste ausblenden (Tastatur)
  const onFocusIn = (e) => {
    if (!e.target.matches('input, textarea')) return;
    typedAt = performance.now();
    document.body.classList.add('typing');
  };
  const onFocusOut = () => setTimeout(() => {
    const a = document.activeElement;
    if (!a || !a.matches || !a.matches('input, textarea')) {
      document.body.classList.remove('typing');
      // Tastatur zu: iOS laesst die Seite manchmal verschoben stehen -> zuruecksetzen (die Seite selbst scrollt hier nie)
      if (window.scrollY) window.scrollTo(0, 0);
    }
  }, 50);

  // ---------- Start ----------
  draw();
  if (isBack && scrollMemory.has(s.id)) scroller().scrollTop = scrollMemory.get(s.id);
  requestWakeLock();
  const clock = setInterval(() => { const c = root.querySelector('#wk-clock'); if (c) c.textContent = elapsed(); }, 1000);
  const onVis = () => {
    if (document.visibilityState === 'visible') {
      requestWakeLock();
      const c = root.querySelector('#wk-clock');
      if (c) c.textContent = elapsed();
    } else save.flush();
  };
  document.addEventListener('visibilitychange', onVis);
  // Satz nach links wischen -> „Löschen“, nach rechts -> Aufwaermsatz oder wieder Arbeitssatz
  const swiper = swipeRows(root, {
    row: '.set-row', main: '.set-main', inset: 8,
    onDelete: (row) => {
      const item = itemById(row.dataset.item), set = item && item.sets[Number(row.dataset.idx)];
      return set ? () => dropSet(item, set) : null;
    },
    onAlt: (row) => {
      const item = itemById(row.dataset.item), set = item && item.sets[Number(row.dataset.idx)];
      return set ? () => { if (item.sets.includes(set)) setType(set, isWarm(set) ? 'work' : 'warmup'); } : null;
    },
  });
  root.addEventListener('focusin', onFocusIn);
  root.addEventListener('focusout', onFocusOut);
  root.addEventListener('pointerdown', onTouched, true);
  root.addEventListener('wheel', onTouched, { passive: true });
  window.addEventListener('resize', layoutRing);

  // Uebungskarte irgendwo gedrueckt halten -> alle Karten etwas kompakter (ohne Knoepfe, Notizen und
  // Empfehlungen), die angehobene Karte folgt dem Finger. Beim Ablegen bleibt die gedrueckte Stelle (Satzzeile,
  // sonst die Karte) unter dem Finger, und alle Karten gleiten an ihre volle Groesse zurueck.
  function reorder(order, movedId, changed, target) {
    const before = new Map([...root.querySelectorAll('.ex-card')].map((c) => [c.dataset.block, c.getBoundingClientRect().top]));
    const row = target && target.closest ? target.closest('.set-row') : null;
    const anchorSel = row ? `.set-row[data-item="${row.dataset.item}"][data-idx="${row.dataset.idx}"]` : `.ex-card[data-block="${movedId}"]`;
    const anchorEl = root.querySelector(anchorSel);
    const anchorTop = anchorEl ? anchorEl.getBoundingClientRect().top : null;
    root.classList.remove('reordering');
    if (changed) {
      const byFirst = new Map(blocks().map((b) => [b[0].id, b]));
      const next = order.map((id) => byFirst.get(id)).filter(Boolean);
      if (next.length === byFirst.size) { s.items = normalizeGroups(next.flat()); save(); }
    }
    swiper.forget();
    draw();
    const sc = scroller();
    const anchor = root.querySelector(anchorSel);
    if (anchor && anchorTop != null) sc.scrollTop += anchor.getBoundingClientRect().top - anchorTop;
    glide(new Map([...root.querySelectorAll('.ex-card')].filter((c) => before.has(c.dataset.block)).map((c) => [c, before.get(c.dataset.block)])));
  }
  const offHold = holdSort(root, {
    scroller,
    list: () => root.querySelector('.stack'),
    card: '.ex-card',
    handle: '.ex-card',
    bounds: () => {
      const h = root.querySelector('.wk-head'), d = root.querySelector('.sw-dock');
      return { top: h ? h.getBoundingClientRect().bottom : 0, bottom: d ? d.getBoundingClientRect().top : window.innerHeight };
    },
    onLift: () => {
      const a = document.activeElement;
      if (a && a.matches && a.matches('input, textarea')) a.blur();
      swiper.close();
      save.flush();
      root.classList.add('reordering');
    },
    onDrop: (order, el, changed, target) => reorder(order, el.dataset.block, changed, target),
  });

  const offs = [
    on(root, 'input', '.set-in', (e, inp) => {
      typedAt = performance.now();
      const { item, set, idx } = locate(inp);
      if (!set) return;
      const f = inp.dataset.f;
      const v = f === 'reps' || f === 'seconds' ? (inp.value.replace(/\D/g, '') ? parseInt(inp.value.replace(/\D/g, ''), 10) : null) : parseField(f, inp.value);
      if (f === 'min') set.seconds = v == null ? null : Math.round(v * 60);
      else set[f] = v;
      save();
      if (set.done) refreshPRsSoon();
      refreshPlaceholders(item, idx);
      refreshWarmHint(item);
    }),
    on(root, 'change', '.set-in', (e, inp) => {
      const { item, set } = locate(inp);
      // Gewicht eines abgehakten Plyometrie-Satzes geleert: 0
      if (set && set.done && inp.dataset.f === 'kg' && set.kg == null && isPlyo(exOf(item))) { set.kg = 0; save(); }
      if (set) inp.value = fieldText(fieldValue(set, inp.dataset.f), inp.dataset.f);
    }),
    on(root, 'keydown', '.set-in', (e, inp) => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const next = inp.parentElement.querySelectorAll('.set-in');
      const i = [...next].indexOf(inp);
      if (i >= 0 && next[i + 1]) next[i + 1].focus(); else inp.blur();
    }),
    on(root, 'click', '[data-check]', (e, b) => { const { item, idx } = locate(b); if (item) check(item, idx); }),
    on(root, 'click', '[data-hold]', (e, b) => { const { item, idx, row } = locate(b); if (item) startHold(item, idx, row); }),
    // Vor dem Aufklappen angemeldet: Auf einer eingeklappten Karte klappt der Tipp auf den Namen sie nur auf
    on(root, 'click', '[data-ex-open]', (e, b) => {
      const it = b.closest('.ex-card.folded') ? null : itemById(b.closest('[data-item]').dataset.item);
      const ex = it && db.exercise(it.exerciseId);
      if (ex) openExercise(ex);
    }),
    on(root, 'click', '[data-check-all]', (e, b) => {
      const card = b.closest('.ex-card');
      const block = card && blocks().find((bl) => bl[0].id === card.dataset.block);
      if (block) checkAll(block);
    }),
    // Einklappen: eingeklappte Karte antippen klappt sie auf, der Pfeil einer fertigen Karte wieder zu
    on(root, 'click', '.ex-card', (e, card) => {
      if (e.target.closest('[data-fold-toggle]')) { unfolded.delete(card.dataset.block); setFolded(card, true); return; }
      if (card.classList.contains('folded') && !e.target.closest('[data-ex-menu]')) { unfolded.add(card.dataset.block); setFolded(card, false); }
    }),
    on(root, 'click', '[data-type]', (e, b) => { const { item, set } = locate(b); if (set) setMenu(item, set); }),
    on(root, 'click', '[data-add-set]', (e, b) => {
      const added = [];
      b.dataset.addSet.split(',').forEach((id) => {
        const it = itemById(id);
        if (!it) return;
        const x = newSet('work');
        it.sets.push(x);
        added.push([it, x]);
      });
      save();
      draw();
      growSets(added);
    }),
    on(root, 'click', '[data-add-warm]', (e, b) => {
      const added = [];
      b.dataset.addWarm.split(',').forEach((id) => {
        const it = itemById(id);
        if (!it) return;
        const k = it.sets.findIndex((x) => !isWarm(x)); // vor den ersten Arbeitssatz
        const x = newSet('warmup');
        it.sets.splice(k < 0 ? it.sets.length : k, 0, x);
        added.push([it, x]);
      });
      swiper.forget();
      save();
      draw();
      growSets(added);
      toast($t('Aufwärmsatz – zählt nicht für die Statistik'));
    }),
    on(root, 'click', '[data-prog]', (e, b) => {
      const item = itemById(b.closest('[data-item]').dataset.item);
      const kg = Number(b.dataset.prog);
      item.sets.forEach((x) => { if (!x.done && !isWarm(x)) x.kg = kg; });
      save();
      draw();
    }),
    on(root, 'click', '[data-warm-adj]', (e, b) => {
      const item = itemById(b.closest('[data-item]').dataset.item);
      const kg = Number(b.dataset.warmAdj);
      if (!item) return;
      item.sets.forEach((x) => { if (!x.done && isWarm(x)) x.kg = kg; });
      save();
      draw();
      toast($t`Aufwärmsatz: ${fmtKg(kg)} ${wu()}`);
    }),
    on(root, 'click', '[data-ex-menu]', (e, b) => { const it = itemById(b.closest('[data-item]').dataset.item); if (it) itemMenu(it); }),
    on(root, 'click', '[data-ex-note]', (e, b) => { const it = itemById(b.closest('[data-item]').dataset.item); if (it && db.exercise(it.exerciseId)) editNote(db.exercise(it.exerciseId)); }),
    on(root, 'click', '[data-wu-toggle]', () => {
      const w = s.warmup;
      if (!w) return;
      clearTimeout(wuTimer);
      w.open = !w.open;
      syncWarmup();
      save();
    }),
    on(root, 'click', '[data-wu-row]', (e, b) => {
      const w = s.warmup;
      const r = w && w.rows[Number(b.dataset.wuRow)];
      if (!r) return;
      const was = wuDone(w);
      r.done = !r.done;
      b.classList.toggle('done', r.done);
      if (r.done) drawCheck(b);
      b.setAttribute('aria-pressed', r.done ? 'true' : 'false');
      syncWarmup();
      save();
      clearTimeout(wuTimer);
      if (!was && wuDone(w)) closeWarmupSoon();
    }),
    on(root, 'click', '[data-wu-all]', () => {
      const w = s.warmup;
      if (!w || wuDone(w)) return;
      w.rows.forEach((r) => { r.done = true; });
      root.querySelectorAll('[data-wu-row]').forEach((b) => { b.classList.add('done'); b.setAttribute('aria-pressed', 'true'); });
      syncWarmup();
      save();
      clearTimeout(wuTimer);
      closeWarmupSoon();
    }),
    on(root, 'click', '[data-add-ex]', () => addExercises()),
    on(root, 'click', '[data-finish]', () => finish()),
    on(root, 'click', '[data-pause]', () => togglePause()),
    on(root, 'input', '[data-session-note]', (e, ta) => { s.note = ta.value; save(); }),
  ];

  return () => {
    swiper.destroy(); // zuerst: Ein Satz, der gerade hinausfliegt, wird noch geloescht
    gone = true;
    hideTip();
    if (hold) hold.close();
    if (scroller()) scrollMemory.set(s.id, scroller().scrollTop);
    offs.forEach((f) => f());
    offHold();
    if (undo) undo.close(); // gilt nur hier; „Workout verworfen“ bleibt stehen
    clearTimeout(wuTimer);
    foldTimers.forEach((t) => clearTimeout(t));
    clearTimeout(allTimer);
    root.classList.remove('reordering');
    save.flush();
    offFlush();
    clearInterval(clock);
    if (sw) sw.destroy();
    releaseWakeLock();
    document.body.classList.remove('typing');
    document.removeEventListener('visibilitychange', onVis);
    root.removeEventListener('focusin', onFocusIn);
    root.removeEventListener('focusout', onFocusOut);
    root.removeEventListener('pointerdown', onTouched, true);
    root.removeEventListener('wheel', onTouched);
    window.removeEventListener('resize', layoutRing);
  };
}
