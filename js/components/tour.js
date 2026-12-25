// Rundgang: Das Faultier fuehrt einmal durch die ganze App. Es sitzt auf einer Karte mit dem Text; die Stelle,
// um die es geht, bleibt hell, der Rest dunkelt ab. Gezeigt werden die echten Seiten (navigate, ohne
// Bewegung). Scrollen und Zurueckwischen ruhen (router.js, canSwipe, kennt .guide), die App ist inert.
// An manchen Halten macht man selbst mit: Dann ist nur die Stelle bedienbar, um die es geht, alles andere bleibt
// gesperrt (guard). Pflicht ist das nie, „Weiter“ geht immer. Am Halt mit der Satztabelle uebt man auf der Karte,
// ein Workout entsteht dabei nicht.
//
// Beginnt nach der Einrichtung (views/onboarding.js), aus den Einstellungen und aus dem Testbereich. Wird die App
// mittendrin geschlossen, beginnt er beim naechsten Start von vorn (settings.onboarding = 'tour', app.js).
//
// Neuer Halt: Eintrag in STOPS. page: Hash der Seite, at: Selektor der Stelle (ohne: Karte in der Mitte),
// also: weitere Stellen, die mit hell werden (nur, wenn die erste dazugehoert),
// fixed: die Stelle haengt am Bildschirm und wird nicht hingescrollt, when: nur dann zeigen.
// low: Karte unten, hell ist alles von der Stelle bis zur Karte.
// Zum Mitmachen: task ist die Aufgabe, dazu eins oder mehrere von
//   tap: ein Tipp auf diese Stelle fuehrt zum naechsten Halt (die App selbst bekommt den Tipp nicht)
//   use: diese Stelle laesst sich wirklich bedienen
//   live(ctx): bei der Ankunft; ruft ctx.done(Lob), wenn die Aufgabe geschafft ist, und gibt das Aufraeumen zurueck

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { sloth } from './sloth.js';
import { closeAllSheets } from './sheet.js';
import { setupState, setSetupState, tracksWeight } from '../lib/setup.js';
import { sport } from '../lib/sport.js';
import { streak } from '../lib/streak.js';
import { getBodyMode, setBodyMode } from './body-card.js';
import { stopwatchBar } from './stopwatch.js';
import { exerciseFigure } from './exercise-figure.js';
import { wu, fmtKg, parseW, parseNum, stepKg, weightUnit, LB_KG } from '../lib/format.js';
import { el, esc, on, flash } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate, currentHash } from '../router.js';

const FIGURE = 'bankdruecken-lh'; // Uebung, deren 3D-Animation gezeigt wird, wenn man selbst keine antippt
let figure = FIGURE;

// ---------- Uebungssaetze: sehen aus und reagieren wie im Workout (active-workout.js), speichern aber nichts ----------
const LAST = { get kg() { return weightUnit() === 'lb' ? 135 * LB_KG : 60; }, reps: 8 };
const more = () => fmtKg(LAST.kg + stepKg());
const setRow = (n) => `<div class="set-row${n === 1 ? ' next' : ''}" data-n="${n}"><div class="set-main">
    <span class="set-no">${n}</span><span class="set-prev">${fmtKg(LAST.kg)} × ${LAST.reps}</span>
    <input class="set-in" data-f="kg" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" placeholder="${fmtKg(LAST.kg)}" aria-label="${$t`${wu()}, Satz ${n}`}">
    <input class="set-in" data-f="reps" type="text" inputmode="numeric" autocomplete="off" enterkeyhint="done" placeholder="${LAST.reps}" aria-label="${$t`Wiederholungen, Satz ${n}`}">
    <button class="set-check" type="button" data-check aria-label="${$t`Satz ${n} abhaken`}" aria-pressed="false">${icon('check')}<span class="pr-badge">${icon('trophy')}</span></button>
  </div></div>`;
const setsHTML = () => `<div class="tour-sets">
    <div class="set-head"><span>${$t('Satz##Spalte')}</span><span>${$t('Vorher')}</span><span>${wu()}</span><span>${$t('Wdh.##Spalte')}</span><span></span></div>
    <div class="sets">${setRow(1)}${setRow(2)}</div>
    <div class="sw-host"></div>
  </div>`;

function trySets({ box, task, done }) {
  const rest = { stopwatch: null }; // die Pause gehoert zu keinem Workout
  const bar = stopwatchBar(box.querySelector('.sw-host'), { session: rest, save: () => {} });
  const rows = [...box.querySelectorAll('.set-row')];
  const input = (row, f) => row.querySelector(`[data-f="${f}"]`);
  const isDone = (row) => row.classList.contains('done');
  /** Mehr Gewicht oder bei gleichem Gewicht mehr Wiederholungen als beim letzten Mal */
  const better = (row) => {
    const kg = parseW(input(row, 'kg').value), reps = parseNum(input(row, 'reps').value);
    return kg > LAST.kg + 0.05 || (Math.abs(kg - LAST.kg) <= 0.05 && reps > LAST.reps);
  };
  const update = () => {
    const open = rows.find((r) => !isDone(r));
    rows.forEach((r) => {
      r.classList.toggle('next', r === open);
      r.classList.toggle('pr', isDone(r) && better(r));
    });
    if (!open) {
      done(rows.some((r) => r.classList.contains('pr')) ? $t('Rekord! Der Pokal zeigt dir, dass du besser warst als je zuvor. Unten läuft schon deine Pause.') : $t('Beide Sätze sind geschafft. Unten läuft schon deine Pause.'));
    } else if (open === rows[1]) task($t`Stark! Jetzt schaffst du mehr: Trag ${more()} ${wu()} ein und hak den Satz ab.`);
    else task($t('Tippe beim ersten Satz auf den Haken.'));
  };
  const offs = [
    on(box, 'click', '[data-check]', (e, b) => {
      const row = b.closest('.set-row');
      const now = !isDone(row);
      if (now) { // leere Felder uebernehmen die Werte vom letzten Mal, wie im Workout
        ['kg', 'reps'].forEach((f) => { const n = input(row, f); if (!n.value.trim() || parseNum(n.value) == null) n.value = n.placeholder; });
        if (document.activeElement && box.contains(document.activeElement)) document.activeElement.blur();
        bar.restart();
      }
      row.classList.toggle('done', now);
      row.classList.toggle('just-done', now);
      b.setAttribute('aria-pressed', String(now));
      update();
    }),
    on(box, 'input', '.set-in', (e, n) => { if (isDone(n.closest('.set-row'))) update(); }),
    on(box, 'keydown', '.set-in', (e, n) => { if (e.key === 'Enter') n.blur(); }),
  ];
  return () => { offs.forEach((f) => f()); bar.destroy(); };
}

/** Umschalter auf der Muskelkarte: einmal zur anderen Ansicht wechseln. Danach steht wieder die alte da. */
const otherMode = () => (getBodyMode() === 'recovery' ? $t('Woche') : $t('Erholung'));
function tryBody({ target, done }) {
  const before = getBodyMode();
  const onClick = () => setTimeout(() => {
    if (getBodyMode() !== before) done(before === 'week' ? $t('Genau. So siehst du vor dem Training, was wieder bereit ist.') : $t('Genau. So siehst du, was du diese Woche trainiert hast.'));
  });
  target?.addEventListener('click', onClick);
  return () => { target?.removeEventListener('click', onClick); setBodyMode(before); };
}

/** Uebungsliste: Beim Weitergehen die Suche leeren, damit spaeter wieder alle Uebungen dastehen */
function trySearch({ target }) {
  figure = FIGURE;
  const input = target?.querySelector('input');
  return () => {
    if (!input || !input.value) return;
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
}

/** 3D-Figur: einmal ein Stueck gedreht */
function tryTurn({ target, done }) {
  let x = null;
  const down = (e) => { if (e.target.closest('canvas')) x = e.clientX; };
  const move = (e) => { if (x != null && Math.abs(e.clientX - x) > 40) { x = null; done($t('Schön gedreht. So siehst du jede Bewegung von allen Seiten.')); } };
  const up = () => { x = null; };
  target?.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  return () => { target?.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
}

const STOPS = [
  { page: '#/start', title: $t('Komm mit, ich zeig dir alles'), text: $t('Der Rundgang dauert etwa drei Minuten. Manches probierst du gleich selbst aus.') },
  { page: '#/start', at: '[data-tile="goal"] .dg-card', title: $t('Deine Serie'),
    text: () => (streak().on ? $t('Jedes geplante Workout füllt den Bogen. Ist er am Sonntag voll, wächst die Flamme um eine Woche.') : $t('Gib deinen Workouts im Wochenplan feste Tage. Dann zählt die Flamme, wie viele Wochen in Folge du ihn schaffst.')) },
  { page: '#/start', at: '[data-tile="bw"], [data-tile="week"]', also: '.home-tile.half', title: $t('Die Woche auf einen Blick'),
    text: () => (tracksWeight() ? $t('Hier trägst du dein Körpergewicht ein und siehst, was du diese Woche geschafft hast. Hältst du eine Kachel gedrückt, kannst du sie verschieben.') : $t('Hier steht, wie viele Workouts du diese Woche geschafft und wie viel du bewegt hast. Hältst du eine Kachel gedrückt, kannst du sie verschieben.')) },
  { page: '#/start', at: '.sport-card', when: () => !!sport(), title: () => sport().name,
    text: $t('Hier hältst du dein Training mit einem Tipp fest. Es zählt dann bei der Erholung deiner Muskeln mit.') },
  { page: '#/start', at: '#body-card', title: $t('Deine Muskeln'), text: $t('„Woche“ zeigt, was du trainiert hast. „Erholung“ zeigt, was wieder bereit ist.'),
    task: () => $t`Tippe oben auf „${otherMode()}“.`, use: '#body-card [data-bodymode]', live: tryBody },
  { page: '#/start', at: '.tab-play', fixed: true, title: $t('Hier startet jedes Workout'), text: $t('Mit diesem Knopf geht es los, egal in welchem Menü du gerade bist. Hältst du ihn gedrückt, startet das heutige Workout sofort.'),
    task: $t('Tippe auf den Knopf.'), tap: '.tab-play' },
  { page: '#/workout-auswahl', at: '.tpl-pick', title: $t('Such dir ein Workout aus'), text: $t('Über die drei Punkte passt du es an, mit dem Plus oben baust du ein eigenes.'),
    task: $t('Tippe auf die Karte. Wir üben nur, gespeichert wird nichts.'), tap: '.tpl-pick' },
  { page: '#/workout-auswahl', title: $t('So läuft ein Workout'), html: setsHTML, text: $t('Grau stehen dein Gewicht vom letzten Mal und die Wiederholungen, die du schaffen willst. Lässt du ein Feld leer, gelten sie.'),
    task: $t('Tippe beim ersten Satz auf den Haken.'), live: trySets },
  { page: '#/wochenplan', at: '.plan-week', title: $t('Dein Wochenplan'), text: $t('Tippe auf einen Tag, um Workouts hinzuzufügen oder zu verschieben. Du kommst über die Serie auf Start hierher.') },
  { page: '#/verlauf', at: '#cal', title: $t('Verlauf'), text: $t('Jedes Workout landet hier im Kalender und darunter in der Liste. Du kannst es öffnen, nachbessern und als Bild teilen.') },
  { page: '#/statistik', at: '#view .grid-2', title: $t('Statistik'), text: $t('Sieh nach, wie du dich über Wochen und Monate steigerst. Weiter unten zeigt die Muskelbalance, welche Muskeln zu kurz kommen.') },
  { page: '#/uebungen', at: '.search', title: $t('Alle Übungen'), text: () => $t`${db.state.exercises.length} Übungen warten hier. Fehlt eine, legst du sie mit dem Plus an.`, low: true,
    task: $t('Such eine Übung, zum Beispiel „Bank“, und tippe sie an.'), use: '.search', tap: '#ex-list a[href^="#/uebung/"]', live: trySearch,
    tapped: (a) => { const id = decodeURIComponent(a.getAttribute('href').split('/')[2]); if (exerciseFigure(id)) figure = id; } },
  { page: () => `#/uebung/${figure}`, at: '.exfig-stage', when: () => !!db.exercise(FIGURE), title: $t('So geht die Übung'), text: $t('Die Figur macht dir jede Übung vor, mit Atmung und Tipps.'),
    task: $t('Dreh die Figur mit dem Finger.'), use: '.exfig-stage canvas', live: tryTurn },
  { page: '#/einstellungen', at: '[data-export]', title: $t('Sichere deine Daten'), text: $t('Alles liegt nur auf diesem Gerät. Exportiere hier ab und zu ein Backup. Auch Farben, Hauptsport und Einheit änderst du in den Einstellungen.') },
  { page: '#/start', last: true, title: $t('Jetzt bist du dran'), text: $t('Mehr musst du nicht wissen. Tippst du mich irgendwo an, habe ich immer einen Spruch für dich.') },
];

const GAP = 12;    // Abstand zwischen heller Stelle, Faultier und Karte
const SIT = 58;    // so hoch ragt das sitzende Faultier ueber die Karte
const PAD = 6;     // Luft um die helle Stelle
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const val = (v) => (typeof v === 'function' ? v() : v);
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let open = null; // laufender Rundgang

export const tourOpen = () => !!open;

export function startTour() {
  if (open) return open;
  closeAllSheets();
  const stops = STOPS.filter((s) => !s.when || s.when());
  const hadWorkouts = db.doneSessions().length > 0;
  const wrap = el(`<div class="tour guide" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div class="tour-hole"></div>
      <section class="tour-card"><div class="tour-sit"></div><div class="tour-in" aria-live="polite"></div></section>
    </div>`);
  const hole = wrap.querySelector('.tour-hole');
  const card = wrap.querySelector('.tour-card');
  const inner = wrap.querySelector('.tour-in');
  const behind = [document.getElementById('view'), document.getElementById('tabbar'), document.querySelector('.tab-play')].filter(Boolean);
  let i = -1;
  let run = 0;        // Nummer des Halts, zu dem es gerade geht: ein schnellerer Tipp ueberholt
  let target = null;
  let key = '';
  let leave = null;   // raeumt den Halt zum Mitmachen auf
  let stop = null;    // Halt, der gerade steht

  document.body.append(wrap);
  behind.forEach((n) => { n.inert = true; });

  // ---------- Lage ----------
  const safe = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
  const topEdge = () => (document.querySelector('.statusbar-scrim')?.offsetHeight || 0) + 10;

  /** Lage der hellen Stelle, mit also: alle zusammen */
  function spot() {
    const r = target.getBoundingClientRect();
    const all = stop?.also ? [...document.querySelectorAll(stop.also)] : [];
    if (!all.includes(target)) return r;
    const b = all.map((n) => n.getBoundingClientRect());
    const left = Math.min(...b.map((x) => x.left)), top = Math.min(...b.map((x) => x.top)), right = Math.max(...b.map((x) => x.right)), bottom = Math.max(...b.map((x) => x.bottom));
    return { left, top, right, bottom, width: right - left, height: bottom - top };
  }

  function place(force = false) {
    const vh = window.innerHeight, vw = document.documentElement.clientWidth;
    const h = card.offsetHeight;
    // Mit offener Tastatur zaehlt nur der sichtbare Teil darueber
    const vv = window.visualViewport;
    const keys = vv && vh - vv.height > 120 ? vv : null;
    const bottom = keys ? keys.offsetTop + keys.height - 10 : vh - 14 - safe('--safe-bottom');
    const head = topEdge() + (keys ? keys.offsetTop : 0);
    const r = target && target.isConnected ? spot() : null;
    const now = `${vh}|${vw}|${h}|${Math.round(bottom)}|${Math.round(head)}|${r ? [r.left, r.top, r.width, r.height].map(Math.round).join() : ''}`;
    if (!force && now === key) return;
    key = now;
    if (!r || !r.width) {
      // Ohne Stelle: alles dunkel, Karte in der Mitte
      wrap.classList.add('no-hole');
      card.style.top = `${Math.round(Math.max(head + SIT, (head + bottom - h + SIT) / 2))}px`;
      return;
    }
    wrap.classList.remove('no-hole');
    let top;
    let y0 = Math.max(r.top - PAD, 4), y1 = r.bottom + PAD;
    if (stop?.low) { top = bottom - h; y1 = top - SIT - 4; }                            // hell bis zur Karte
    else if (y1 + SIT + GAP + h <= bottom) top = y1 + SIT + GAP;                            // darunter
    else if (y0 - GAP - h - SIT >= topEdge()) top = y0 - GAP - h;                      // darueber
    else { top = bottom - h; y1 = Math.min(y1, top - SIT - 4); }                       // zu hoch: unten anlegen, Stelle kuerzen
    card.style.top = `${Math.round(top)}px`;
    const x0 = Math.max(r.left - PAD, 4), x1 = Math.min(r.right + PAD, vw - 4);
    const radius = parseFloat(getComputedStyle(target).borderTopLeftRadius) || 16;
    Object.assign(hole.style, {
      left: `${x0}px`, top: `${y0}px`, width: `${x1 - x0}px`, height: `${Math.max(24, y1 - y0)}px`,
      borderRadius: getComputedStyle(target).borderTopLeftRadius === '50%' ? '50%' : `${radius + PAD}px`,
    });
  }

  /** Die Stelle so scrollen, dass sie und die Karte ins Bild passen */
  function reveal(stop) {
    if (stop.fixed || !target) return;
    const r = target.getBoundingClientRect();
    const free = window.innerHeight - 14 - card.offsetHeight - SIT - GAP - PAD; // Platz ueber der Karte
    const head = topEdge() + 62; // unter der Kopfleiste
    const y = r.height < free - head ? head + (free - head - r.height) / 2 : head;
    window.scrollTo(0, Math.max(0, window.scrollY + r.top - y));
  }

  async function find(sel) {
    for (let t = 0; t < 2000; t += 50) {
      const n = document.querySelector(sel);
      if (n && n.getBoundingClientRect().height > 0) return n;
      await wait(50);
    }
    return null; // Stelle gibt es nicht: Karte steht in der Mitte
  }

  // ---------- Ein Halt ----------
  /** Den Halt zum Mitmachen beenden: aufraeumen, App wieder sperren */
  function finish() {
    if (leave) leave();
    leave = null;
    wrap.classList.remove('live');
    behind.forEach((b) => { b.inert = true; });
  }

  async function show(n) {
    const my = ++run;
    finish();
    stop = stops[n];
    const s = stop;
    i = n;
    wrap.classList.add('moving');
    const page = val(s.page);
    if (currentHash() !== page) await navigate(page, { still: true });
    const node = stop.at ? await find(stop.at) : null;
    if (my !== run || !open) return;
    target = node;
    const first = n === 0, last = !!stop.last;
    const startLabel = hadWorkouts ? $t('Fertig') : $t('Erstes Workout starten');
    wrap.querySelector('.tour-sit').innerHTML = first || last ? sloth('lift', { quotes: 'motivate' }) : sloth('sit');
    wrap.classList.toggle('big', first || last);
    inner.innerHTML = `
      <h2 id="tour-title" tabindex="-1">${esc(val(stop.title))}</h2>
      ${stop.html ? stop.html() : ''}
      <p>${esc(val(stop.text))}</p>
      ${stop.task ? `<div class="tour-task" role="status"><span class="ob-tick"></span><span class="tt-text">${esc(val(stop.task))}</span></div>` : ''}
      ${last ? `<div class="stack-sm"><button class="btn" type="button" data-t="${hadWorkouts ? 'end' : 'workout'}">${hadWorkouts ? '' : icon('play')}${startLabel}</button>
          ${hadWorkouts ? '' : '<button class="btn btn-text" type="button" data-t="end">' + $t('Erst mal umschauen') + '</button>'}</div>`
        : `<div class="tour-foot">
          <span class="tour-n" aria-label="${$t`Schritt ${n + 1} von ${stops.length}`}">${n + 1}/${stops.length}</span>
          ${first ? '<button class="btn btn-secondary btn-sm" type="button" data-t="end">' + $t('Überspringen') + '</button>' : `<button class="icon-btn" type="button" data-t="prev" aria-label="${$t('Zurück')}">${icon('chevronLeft')}</button>`}
          <button class="btn btn-sm${stop.task ? ' btn-secondary' : ''}" type="button" data-t="next">${first ? $t('Los geht’s') : $t('Weiter')}</button></div>
          ${first ? '' : `<button class="icon-btn plain sm tour-x" type="button" data-t="end" aria-label="${$t('Rundgang beenden')}">${icon('close')}</button>`}`}`;
    if (s.use || s.tap) {
      wrap.classList.add('live');
      behind.forEach((b) => { b.inert = false; });
    }
    if (s.live) {
      const box = inner.querySelector('.tour-task');
      const text = (t) => { const m = box.querySelector('.tt-text'); if (m.textContent !== t) m.textContent = t; };
      const state = (ok, t) => {
        if (my !== run) return;
        const was = box.classList.contains('ok');
        text(t);
        box.classList.toggle('ok', ok);
        box.querySelector('.ob-tick').innerHTML = ok ? icon('check') : '';
        inner.querySelector('[data-t="next"]').classList.toggle('btn-secondary', !ok);
        if (ok && !was) flash(wrap.querySelector('.tour-sit'), 'yay', 700); // das Faultier huepft
      };
      leave = s.live({ box: inner, target, task: (t) => state(false, t), done: (t) => state(true, t) }) || null;
    }
    reveal(stop);
    place(true);
    wrap.classList.remove('moving');
    wrap.classList.add('on');
    inner.querySelector('h2').focus({ preventScroll: true });
  }

  // ---------- Bedienung ----------
  /** Beim Mitmachen: Nur die gemeinte Stelle nimmt Tipps an, der Rest der App nicht */
  function guard(e) {
    if (!wrap.classList.contains('live')) return;
    const t = e.target instanceof Element ? e.target : null;
    if (t && wrap.contains(t)) return;
    const moving = wrap.classList.contains('moving');
    const hit = !moving && t && stop.tap ? t.closest(stop.tap) : null;
    if (hit && e.type === 'click') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (stop.tapped) stop.tapped(hit);
      act('next');
      return;
    }
    if (hit || (!moving && t && stop.use && t.closest(stop.use))) return;
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
  }
  const hold = (e) => { if (e.cancelable) e.preventDefault(); }; // die Seite steht still
  const GUARDED = ['pointerdown', 'mousedown', 'touchstart', 'click'];
  const ACTIVE = { capture: true, passive: false };

  async function end(next = '#/start') {
    if (!open) return;
    open = null;
    run++;
    finish();
    GUARDED.forEach((t) => window.removeEventListener(t, guard, ACTIVE));
    window.removeEventListener('touchmove', hold, ACTIVE);
    window.removeEventListener('wheel', hold, ACTIVE);
    clearInterval(watch);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('keydown', onKey, true);
    behind.forEach((n) => { n.inert = false; });
    wrap.classList.remove('on');
    wrap.style.pointerEvents = 'none';
    setTimeout(() => wrap.remove(), reduced() ? 0 : 260);
    if (setupState() === 'tour') await setSetupState(null);
    if (currentHash() !== '#/start') await navigate('#/start');
    if (next !== '#/start') navigate(next);
  }
  const act = (what) => {
    if (what === 'next' && i < stops.length - 1) show(i + 1);
    else if (what === 'prev' && i > 0) show(i - 1);
    else if (what === 'workout') end('#/workout-auswahl');
    else if (what === 'end') end();
  };
  const onKey = (e) => {
    if (document.querySelector('.sheet-wrap')) return;
    if (e.key === 'Escape') act('end');
    else if (e.target instanceof Element && e.target.closest('input')) return; // Tippen, nicht blaettern
    else if (e.key === 'Enter' && stop.tap && !wrap.contains(e.target) && e.target.closest?.(stop.tap)) { stop.tapped?.(e.target.closest(stop.tap)); act('next'); }
    else if (e.key === 'ArrowRight' && !stops[i].last) act('next');
    else if (e.key === 'ArrowLeft') act('prev');
    else return;
    e.preventDefault();
  };
  const onResize = () => place(true);
  wrap.addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]');
    if (b) act(b.dataset.t);
  });
  GUARDED.forEach((t) => window.addEventListener(t, guard, ACTIVE));
  window.addEventListener('touchmove', hold, ACTIVE);
  window.addEventListener('wheel', hold, ACTIVE);
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', onResize);
  // Seiten wachsen nach (Diagramme, 3D-Figur): Lage regelmaessig nachziehen
  const watch = setInterval(() => { if (!wrap.classList.contains('moving')) place(); }, 250);

  open = { end };
  show(0);
  return open;
}
