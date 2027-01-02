// Training fuer zuhause (#/zuhause, #/zuhause/:id, in Erprobung): Zeit, Ziel und Geraete waehlen, darunter steht gleich das fertige
// Workout (lib/home-workout.js). Eine Uebung laesst sich ansehen oder gegen eine andere tauschen, „Neu mischen“ stellt alles anders zusammen.
// Erreichbar aus „Workout starten“ und aus dem Menue eines Workouts, dann mit id: genau dieses ersetzen.
// Ersetzt es ein Workout aus dem Plan, zaehlt es dort. Zeit, Geraete und „Leise“ merkt sich settings.homeTrain.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { timeSliderHTML, bindTimeSlider } from '../components/time-slider.js';
import { bodyMapHTML } from '../components/body-map.js';
import { openExercise } from '../components/exercise-sheet.js';
import { buildHome, homeItems, homeMinutes, startHome, swapHome, missText, isStrength, homePrefs, saveHomePrefs, RANGE } from '../lib/home-workout.js';
import { HOME_KIT, EXTRAS } from '../lib/setup.js';
import { groupInfo, targetText } from '../lib/workout.js';
import { muscleSets } from '../lib/muscle-load.js';
import { planEntries, planDays, todayPlan, weekPlan, nameList } from '../lib/plan.js';
import { weekdayIdx } from '../lib/sport.js';
import { fmtEstimate } from '../lib/estimate.js';
import { MUSCLE_GROUPS, muscleName } from '../data/muscles.js';
import { on, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';

const SLIDER = {
  id: 'home', ...RANGE, step: 5, bar: 2.5, unit: 'min', cls: 'card',
  name: $t('So viel Zeit habe ich'), label: (v) => $t`${v} Minuten`,
  text: (v) => (v < 20 ? $t('Kurz, ohne eigenes Aufwärmen') : v <= 40 ? $t('Zwei Übungen im Wechsel, das spart Zeit') : $t('Mehr Sätze, und die großen Übungen in Ruhe')),
};
const OWN = [['voll', $t('Ganzkörper')], ...MUSCLE_GROUPS.map((g) => [g.id, g.name]), ['ausdauer', $t('Ausdauer')], ['dehnen', $t('Dehnen')]];
const KITS = HOME_KIT.slice(0, 2); // Gewichte und Kraftgeraete

/** Workouts, die sich ersetzen lassen: alle mit Kraftuebungen, ausser denen, die selbst aus einem Training fuer zuhause entstanden sind */
function replaceable() {
  const own = new Set(db.state.sessions.map((s) => s.savedAs).filter(Boolean));
  return db.state.templates.filter((t) => !own.has(t.id) && Object.keys(muscleSets(planEntries(t))).length);
}
/** Das Workout, um das es wohl geht: das von heute, sonst ein diese Woche verpasstes */
function dueNow() {
  const today = weekdayIdx(new Date());
  return todayPlan().open || (weekPlan().slots.find((s) => !s.done && !s.skip && s.day < today) || {}).t || null;
}

export function render(root, { id } = {}) {
  root.classList.add('has-topbar', 'hm-view');
  const list = replaceable(), due = dueNow();
  const st = {
    ...homePrefs(), mode: list.length && (id || due) ? 'statt' : 'eigen',
    t: list.find((t) => t.id === id) || list.find((t) => due && t.id === due.id) || list[0] || null,
    own: 'voll', // 'voll' | 'ausdauer' | 'dehnen' | [Gruppen]
    open: false, // Geraete aufgeklappt
  };
  if (!db.state.settings.homeTrain && !st.kit.length) st.open = true; // beim ersten Mal gleich fragen
  let less = {}, res = null, seen = [], busy = false;

  const what = () => (st.mode === 'statt' ? 'statt' : st.own);
  const query = () => ({ what: what(), t: st.t, minutes: st.minutes, kit: st.kit, quiet: st.quiet, less });
  const build = () => { res = buildHome(query()); seen = res.items.map(() => new Set()); };

  // ---------- Auswahl ----------
  const chip = (attr, v, label, isOn, multi) => `<button class="chip ${isOn ? 'on' : ''}" type="button" data-${attr}="${esc(v)}" ${multi ? `aria-pressed="${isOn}"` : `role="radio" aria-checked="${isOn}"`}>${esc(label)}</button>`;
  const whatHTML = () => (st.mode === 'statt'
    ? `<div class="chips" role="radiogroup" aria-label="${$t('Welches Workout ersetzen?')}">${list.map((t) => chip('tpl', t.id, t.name, t === st.t)).join('')}</div>
      <p class="field-hint mt-8">${planDays(st.t).length ? $t('Dieselben Muskeln wie im Studio. Im Wochenplan gilt es danach als erledigt.') : $t('Dieselben Muskeln wie im Studio.')}</p>`
    : `<div class="chips" role="group" aria-label="${$t('Was möchtest du trainieren?')}">${OWN.map(([v, l]) => chip('own', v, l, Array.isArray(st.own) ? st.own.includes(v) : st.own === v, true)).join('')}</div>`);
  const kitText = () => (st.kit.length ? nameList(KITS.flatMap((g) => g.ids).filter((x) => st.kit.includes(x)).map((x) => EXTRAS[x].name)) : $t('Ohne Geräte, nur mit deinem Körper'));
  const kitHTML = () => `<div class="list hm-kit">
      <button class="row" type="button" data-kit-open aria-expanded="${st.open}" aria-controls="hm-kit"><span class="icon-disc sm">${icon('home')}</span>
        <span class="grow"><span class="row-title">${$t('Was hast du zu Hause?')}</span><span class="row-sub" data-kit-text>${esc(kitText())}</span></span>${icon('chevronDown', 'chev')}</button>
      <div class="info-fold ${st.open ? 'open' : ''}" id="hm-kit" ${st.open ? '' : 'inert'}><div class="info-fold-in"><div class="ob-kit">${KITS.map((g) => `<div role="group" aria-label="${g.name}"><h3>${g.name}</h3>
        <div class="chips">${g.ids.map((x) => chip('kit', x, EXTRAS[x].name, st.kit.includes(x), true)).join('')}</div></div>`).join('')}</div></div></div>
    </div>`;
  const quietHTML = () => `<div class="list"><div class="row"><span class="icon-disc sm">${icon('mute')}</span><label class="grow" for="hm-quiet"><span class="row-title">${$t('Leise')}</span><span class="row-sub">${$t('Ohne Springen und Laufen, für die Nachbarn')}</span></label>
      <label class="switch"><input type="checkbox" id="hm-quiet" ${st.quiet ? 'checked' : ''}><span></span></label></div></div>`;
  const moreHTML = () => (isStrength(what()) ? kitHTML() : what() === 'ausdauer' ? quietHTML() : '');

  // ---------- Das Workout ----------
  const note = (ic, text) => `<div class="info-note mt-12">${icon(ic)}<span>${text}</span></div>`;
  function planHTML() {
    const q = query(), items = homeItems(q, res.items), groups = groupInfo(items), sets = items.reduce((n, it) => n + it.sets, 0);
    if (!items.length) return `<h2 class="section-title">${$t('Dein Training')}</h2><div class="card empty"><strong>${$t('Dafür gibt es ohne Geräte keine Übung')}</strong>${$t('Wähle andere Muskeln oder gib an, was du zu Hause hast.')}</div>`;
    const load = muscleSets(items.map((it) => [db.exercise(it.exerciseId), it.sets]));
    const pri = new Set(items.flatMap((it) => db.exercise(it.exerciseId).primary));
    const classes = Object.fromEntries(Object.keys(load).map((m) => [m, pri.has(m) ? 'pri' : 'sec']));
    const top = Object.keys(load).filter((m) => pri.has(m)).sort((a, b) => load[b] - load[a]).map(muscleName);
    const rounds = what() === 'ausdauer' && items[0].sets;
    return `<div class="section-title"><h2 class="grow">${$t('Dein Training')}</h2><button class="link hm-mix" type="button" data-mix>${icon('repeat')}${$t('Neu mischen')}</button></div>
      ${isStrength(what()) ? `<section class="card ex-muscles hm-sum"><div class="ex-fig">${bodyMapHTML({ classes, cls: 'small', labels: false })}</div>
        <div class="ex-muscle-text"><strong class="hm-time">${fmtEstimate(res.minutes)}</strong><span>${$t`${items.length} Übungen, ${sets} Sätze`}</span><small>${esc(nameList(top, 5))}</small></div></section>`
      : `<section class="card hm-sum"><strong class="hm-time">${fmtEstimate(res.minutes)}</strong><span>${rounds ? $t`${items.length} Übungen, ${rounds} Runden` : $t`${items.length} Übungen, ${sets} Sätze`}</span>
        <small>${rounds ? $t('Alle Übungen nacheinander, dann kurz Pause und von vorn.') : $t('Ruhig atmen und nur so weit dehnen, dass es nicht wehtut.')}</small></section>`}
      <div class="list mt-12">${items.map((it, i) => { const ex = db.exercise(it.exerciseId), g = groups[i]; return `<div class="row co-row">
          <button class="stretch-link" type="button" data-show="${i}" aria-label="${$t`${esc(ex.name)} ansehen`}"></button>
          <span class="grow"><span class="row-title">${g ? `<span class="ss-badge">${g.letter}${g.pos}</span>` : ''}${esc(ex.name)}</span><span class="row-sub">${esc(targetText(it))}</span>${it.note ? `<span class="row-sub tpl-ex-note">${esc(it.note)}</span>` : ''}</span>
          <button class="icon-btn plain hm-swap" type="button" data-swap="${i}" aria-label="${$t`${esc(ex.name)} tauschen`}">${icon('swap')}</button></div>`; }).join('')}</div>
      ${res.miss.length ? note('info', `${esc(missText(res))}${res.band ? ` ${$t('Ein Widerstandsband reicht schon.')}` : ''}`) : ''}
      ${res.tired.length ? note('info', $t`Heute weniger dran, weil noch müde: ${esc(nameList(res.tired.map(muscleName)))}.`) : ''}
      ${res.short ? note('info', isStrength(what()) ? $t('Kürzer als gewünscht: Noch mehr Sätze für dieselben Muskeln würden dir heute kaum etwas bringen.') : $t('Kürzer als gewünscht: Länger muss es nicht sein.')) : ''}`;
  }
  const footHTML = () => `<div class="sticky-actions">${db.activeSession()
    ? `<p class="field-hint mb-12">${$t('Es läuft bereits ein Workout')}</p><button class="btn" type="button" data-resume>${$t('Fortsetzen')}</button>`
    : `<button class="btn" type="button" data-go ${res.items.length ? '' : 'disabled'}>${$t`${icon('play')}Starten`}</button>`}</div>`;

  const $ = (s) => root.querySelector(s);
  /** Nur den unteren Teil neu zeichnen, die Auswahl bleibt unter dem Finger stehen */
  const show = () => { $('#hm-plan').innerHTML = planHTML(); const go = $('[data-go]'); if (go) go.disabled = !res.items.length; };
  const renew = () => { less = {}; build(); show(); };
  const drawWhat = () => { $('#hm-what').innerHTML = whatHTML(); $('#hm-more').innerHTML = moreHTML(); };

  build();
  root.innerHTML = `${topbar({ title: $t('Training für zuhause'), back: '#/workout-auswahl' })}
    ${timeSliderHTML(st.minutes, SLIDER)}
    <h2 class="section-title">${$t('Was möchtest du trainieren?')}</h2>
    ${list.length ? `<div class="seg mb-12" role="tablist" aria-label="${$t('Was möchtest du trainieren?')}">${[['statt', $t('Statt Studio')], ['eigen', $t('Eigene Wahl')]].map(([v, l]) => `<button type="button" data-mode="${v}" class="${st.mode === v ? 'on' : ''}" role="tab" aria-selected="${st.mode === v}">${l}</button>`).join('')}</div>` : ''}
    <div id="hm-what">${whatHTML()}</div>
    <div id="hm-more" class="mt-16">${moreHTML()}</div>
    <div id="hm-plan">${planHTML()}</div>
    ${footHTML()}`;

  const pickOwn = (v) => {
    if (['voll', 'ausdauer', 'dehnen'].includes(v)) { st.own = v; return; }
    const now = Array.isArray(st.own) ? st.own : [];
    const next = now.includes(v) ? now.filter((x) => x !== v) : [...now, v];
    st.own = next.length ? next : 'voll';
  };
  const offs = [
    bindTimeSlider(root, (v) => { st.minutes = v; renew(); }, SLIDER),
    on(root, 'click', '[data-mode]', (e, b) => {
      st.mode = b.dataset.mode;
      root.querySelectorAll('[data-mode]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      drawWhat(); renew();
    }),
    on(root, 'click', '[data-tpl]', (e, b) => { st.t = list.find((t) => t.id === b.dataset.tpl); drawWhat(); renew(); }),
    on(root, 'click', '[data-own]', (e, b) => { pickOwn(b.dataset.own); drawWhat(); renew(); }),
    on(root, 'click', '[data-kit-open]', (e, b) => {
      st.open = !st.open;
      const f = $('#hm-kit');
      f.classList.toggle('open', st.open);
      f.inert = !st.open;
      b.setAttribute('aria-expanded', st.open);
    }),
    on(root, 'click', '[data-kit]', (e, b) => {
      const x = b.dataset.kit, isOn = !st.kit.includes(x);
      st.kit = isOn ? [...st.kit, x] : st.kit.filter((y) => y !== x);
      b.classList.toggle('on', isOn);
      b.setAttribute('aria-pressed', isOn);
      $('[data-kit-text]').textContent = kitText();
      renew();
    }),
    on(root, 'change', '#hm-quiet', (e, inp) => { st.quiet = inp.checked; renew(); }),
    on(root, 'click', '[data-mix]', () => {
      // Was gerade dasteht, kommt erst wieder, wenn es nichts Besseres gibt
      const was = res.items.map((it) => it.exerciseId), key = (l) => [...l].sort().join();
      for (const f of [0.6, 0.3]) {
        for (const k in less) less[k] = Math.min(1, less[k] + 0.2);
        was.forEach((x) => { less[x] = f; });
        build();
        if (key(res.items.map((it) => it.exerciseId)) !== key(was)) break;
      }
      if (key(res.items.map((it) => it.exerciseId)) === key(was)) toast($t('Mehr Auswahl gibt es damit nicht'));
      show();
    }),
    on(root, 'click', '[data-swap]', (e, b) => {
      const i = Number(b.dataset.swap), next = swapHome(query(), res.items, i, seen[i]);
      if (!next) { toast($t('Dafür gibt es hier keine andere Übung')); return; }
      res.items[i] = next;
      res.minutes = homeMinutes(query(), res.items);
      show();
      const again = $(`[data-swap="${i}"]`);
      if (again) again.focus({ preventScroll: true });
    }),
    on(root, 'click', '[data-show]', (e, b) => openExercise(db.exercise(res.items[Number(b.dataset.show)].exerciseId))),
    on(root, 'click', '[data-resume]', () => navigate('#/workout', { replace: true })),
    on(root, 'click', '[data-go]', async () => {
      if (busy || !res.items.length) return;
      busy = true;
      try {
        await saveHomePrefs({ kit: st.kit, minutes: st.minutes, quiet: st.quiet });
        await startHome(query(), res.items);
      } finally { busy = false; }
    }),
  ];
  return () => offs.forEach((f) => f());
}
