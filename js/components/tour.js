// Rundgang: Das Faultier fuehrt einmal durch die ganze App. Es sitzt auf einer Karte mit dem Text; die Stelle,
// um die es geht, bleibt hell, der Rest dunkelt ab. Gezeigt werden die echten Seiten (navigate, ohne
// Bewegung). Bedienen kann man die App waehrenddessen nicht: Sie ist inert, Scrollen und Zurueckwischen ruhen
// (router.js, canSwipe, kennt .guide).
//
// Beginnt nach der Einrichtung (views/onboarding.js), aus den Einstellungen und aus dem Testbereich. Wird die App
// mittendrin geschlossen, beginnt er beim naechsten Start von vorn (settings.onboarding = 'tour', app.js).
//
// Neuer Halt: Eintrag in STOPS. page: Hash der Seite, at: Selektor der Stelle (ohne: Karte in der Mitte),
// fixed: die Stelle haengt am Bildschirm und wird nicht hingescrollt, when: nur dann zeigen.

import * as db from '../db.js';
import { sloth } from './sloth.js';
import { closeAllSheets } from './sheet.js';
import { setupState, setSetupState, tracksWeight } from '../lib/setup.js';
import { sport } from '../lib/sport.js';
import { hasPlan } from '../lib/plan.js';
import { wu, fmtKg } from '../lib/format.js';
import { el, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate, currentHash } from '../router.js';

const FIGURE = 'bankdruecken-lh'; // Uebung, deren 3D-Animation gezeigt wird

/** Kleine Satztabelle: im Rundgang laeuft ja kein echtes Workout */
const setsDemo = () => `<div class="tour-sets" aria-hidden="true">
    <div class="ts-head"><span>Satz</span><span>Vorher</span><span>${wu()}</span><span>Wdh.</span><span></span></div>
    <div class="ts-row done"><span>1</span><span>${fmtKg(60)} × 8</span><b>${fmtKg(62.5)}</b><b>8</b><i>${icon('check')}</i></div>
    <div class="ts-row"><span>2</span><span>${fmtKg(60)} × 8</span><b class="ph">${fmtKg(60)}</b><b class="ph">8</b><i>${icon('check')}</i></div>
  </div>`;

const STOPS = [
  { page: '#/start', title: 'Komm mit, ich zeig dir alles', text: 'Der Rundgang dauert etwa zwei Minuten. Wir fangen auf Start an.' },
  { page: '#/start', at: '#home-goal .dg-card', title: 'Deine Serie',
    text: () => (hasPlan() ? 'Jedes geplante Workout füllt den Bogen. Ist er am Sonntag voll, wächst die Flamme um eine Woche.' : 'Gib deinen Workouts im Wochenplan feste Tage. Dann zählt die Flamme, wie viele Wochen in Folge du ihn schaffst.') },
  { page: '#/start', at: '#home-tiles', title: 'Die Woche auf einen Blick',
    text: () => (tracksWeight() ? 'Links trägst du dein Körpergewicht ein. Ein Tipp auf die Kachel zeigt Verlauf und Zielgewicht. Rechts steht, was du diese Woche geschafft hast.' : 'Hier steht, wie viele Workouts du diese Woche geschafft und wie viel du bewegt hast.') },
  { page: '#/start', at: '.sport-card', when: () => !!sport(), title: () => sport().name,
    text: 'Hier hältst du dein Training mit einem Tipp fest. Es zählt dann bei der Erholung deiner Muskeln mit.' },
  { page: '#/start', at: '#body-card', title: 'Deine Muskeln', text: '„Woche“ zeigt, was du trainiert hast. „Erholung“ zeigt, was wieder bereit ist. Tippe auf die Figur, um alles im Detail zu sehen.' },
  { page: '#/start', at: '.tab-play', fixed: true, title: 'Hier startet jedes Workout', text: 'Mit diesem Knopf geht es los, egal in welchem Menü du gerade bist.' },
  { page: '#/workout-auswahl', at: '.tpl-pick', title: 'Such dir ein Workout aus', text: 'Ein Tipp auf die Karte startet es. Über die drei Punkte passt du es an, mit dem Plus oben baust du ein eigenes.' },
  { page: '#/workout-auswahl', title: 'So läuft ein Workout', html: setsDemo, text: 'Trag Gewicht und Wiederholungen ein und hak den Satz ab. Grau siehst du die Werte vom letzten Mal. Unten läuft die Stoppuhr für deine Pause.' },
  { page: '#/wochenplan', at: '.plan-week', title: 'Dein Wochenplan', text: 'Tippe auf einen Tag, um Workouts hinzuzufügen oder zu verschieben. Du kommst über die Serie auf Start hierher.' },
  { page: '#/verlauf', at: '#cal', title: 'Verlauf', text: 'Jedes Workout landet hier im Kalender und darunter in der Liste. Du kannst es öffnen, nachbessern und als Bild teilen.' },
  { page: '#/statistik', at: '#view .grid-2', title: 'Statistik', text: 'Sieh nach, wie du dich über Wochen und Monate steigerst. Weiter unten zeigt die Muskelbalance, welche Muskeln zu kurz kommen.' },
  { page: '#/uebungen', at: '.search', title: 'Alle Übungen', text: () => `${db.state.exercises.length} Übungen warten hier. Such nach dem Namen oder filtere nach Muskeln. Fehlt eine, legst du sie mit dem Plus an.` },
  { page: `#/uebung/${FIGURE}`, at: '.exfig-stage', when: () => !!db.exercise(FIGURE), title: 'So geht die Übung', text: 'Die Figur macht dir jede Übung vor, mit Atmung und Tipps. Du kannst sie mit dem Finger drehen.' },
  { page: '#/einstellungen', at: '[data-export]', title: 'Sichere deine Daten', text: 'Alles liegt nur auf diesem Gerät. Exportiere hier ab und zu ein Backup. Auch Farben, Hauptsport und Einheit änderst du in den Einstellungen.' },
  { page: '#/start', last: true, title: 'Jetzt bist du dran', text: 'Mehr musst du nicht wissen. Tippst du mich irgendwo an, habe ich immer einen Spruch für dich.' },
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

  document.body.append(wrap);
  behind.forEach((n) => { n.inert = true; });

  // ---------- Lage ----------
  const safe = (name) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
  const topEdge = () => (document.querySelector('.statusbar-scrim')?.offsetHeight || 0) + 10;

  function place(force = false) {
    const vh = window.innerHeight, vw = document.documentElement.clientWidth;
    const h = card.offsetHeight;
    const bottom = vh - 14 - safe('--safe-bottom');
    const r = target && target.isConnected ? target.getBoundingClientRect() : null;
    const now = `${vh}|${vw}|${h}|${r ? [r.left, r.top, r.width, r.height].map(Math.round).join() : ''}`;
    if (!force && now === key) return;
    key = now;
    if (!r || !r.width) {
      // Ohne Stelle: alles dunkel, Karte in der Mitte
      wrap.classList.add('no-hole');
      card.style.top = `${Math.round(Math.max(topEdge() + SIT, (vh - h + SIT) / 2))}px`;
      return;
    }
    wrap.classList.remove('no-hole');
    let top;
    let y0 = Math.max(r.top - PAD, 4), y1 = r.bottom + PAD;
    if (y1 + SIT + GAP + h <= bottom) top = y1 + SIT + GAP;                            // darunter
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
  async function show(n) {
    const my = ++run;
    const stop = stops[n];
    i = n;
    wrap.classList.add('moving');
    if (currentHash() !== stop.page) await navigate(stop.page, { still: true });
    const node = stop.at ? await find(stop.at) : null;
    if (my !== run || !open) return;
    target = node;
    const first = n === 0, last = !!stop.last;
    const startLabel = hadWorkouts ? 'Fertig' : 'Erstes Workout starten';
    wrap.querySelector('.tour-sit').innerHTML = first || last ? sloth('lift', { quotes: 'motivate' }) : sloth('sit');
    wrap.classList.toggle('big', first || last);
    inner.innerHTML = `
      <h2 id="tour-title" tabindex="-1">${esc(val(stop.title))}</h2>
      ${stop.html ? stop.html() : ''}
      <p>${esc(val(stop.text))}</p>
      ${last ? `<div class="stack-sm"><button class="btn" type="button" data-t="${hadWorkouts ? 'end' : 'workout'}">${hadWorkouts ? '' : icon('play')}${startLabel}</button>
          ${hadWorkouts ? '' : '<button class="btn btn-text" type="button" data-t="end">Erst mal umschauen</button>'}</div>`
        : `<div class="tour-foot">
          <span class="tour-n" aria-label="Schritt ${n + 1} von ${stops.length}">${n + 1}/${stops.length}</span>
          ${first ? '<button class="btn btn-secondary btn-sm" type="button" data-t="end">Überspringen</button>' : `<button class="icon-btn" type="button" data-t="prev" aria-label="Zurück">${icon('chevronLeft')}</button>`}
          <button class="btn btn-sm" type="button" data-t="next">${first ? 'Los geht’s' : 'Weiter'}</button></div>
          ${first ? '' : `<button class="icon-btn plain sm tour-x" type="button" data-t="end" aria-label="Rundgang beenden">${icon('close')}</button>`}`}`;
    reveal(stop);
    place(true);
    wrap.classList.remove('moving');
    wrap.classList.add('on');
    inner.querySelector('h2').focus({ preventScroll: true });
  }

  // ---------- Bedienung ----------
  async function end(next = '#/start') {
    if (!open) return;
    open = null;
    run++;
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
  // Die Seite dahinter steht still
  wrap.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  wrap.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', onResize);
  // Seiten wachsen nach (Diagramme, 3D-Figur): Lage regelmaessig nachziehen
  const watch = setInterval(() => { if (!wrap.classList.contains('moving')) place(); }, 250);

  open = { end };
  show(0);
  return open;
}
