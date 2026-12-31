// Einrichtung (#/einrichtung): kurze Umfrage beim allerersten Start, eine Frage je Seite. Danach fuehrt das
// Faultier durch die App (components/tour.js).
//
// Antworten sammelt `a`; gespeichert wird erst am Ende (apply), und nur, was man beantwortet hat (touched).
// Uebersprungene Fragen lassen alles, wie es ist. Sofort gilt nur die Einheit. Auf der ersten Seite laesst sich statt der Umfrage ein Backup einspielen.
// Von dort geht es, mit oder ohne Fragen, nur ueber den Gesundheitshinweis weiter (components/health-note.js).
// Die Wochentage duerfen offen bleiben (a.fixed): Dann zaehlt fuer die Streak nur, wie oft man trainieren will
// (settings.weekGoal), und der Startplan bekommt keine festen Tage.
//
// Zum Schluss die Frage, ob daraus ein Trainingsplan entstehen soll (data/plans.js), mit der empfohlenen oder einer
// anderen Aufteilung und dem Schwerpunkt. Dann kommen ein kurzer Ladebildschirm und die Seite mit dem Plan und seinen
// Gruenden (planReasons). Er ersetzt den einfachen Plan aus dem Seed, ohne Plan faellt auch der weg.
//
// Mit params.make (#/neuer-plan, aus dem Wochenplan, noch im Testbereich) erstellt dieselbe Umfrage spaeter einen neuen Plan:
// nur die Fragen, die ihn bestimmen (MAKE), mit den bisherigen Antworten vorausgewaehlt. Am Ende sieht man den ganzen Plan
// durch, tippt auf Uebungen und passt Workouts im Editor an (lib/plan-draft.js). Bis „Plan übernehmen“ aendert sich nichts;
// dann fragt adopt(), was mit den bisherigen Workouts geschehen soll.
//
// „Worauf arbeitest du hin?“ (WHYS, settings.why) dient spaeter dem Motivieren und aendert nichts am Plan.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { sloth } from '../components/sloth.js';
import { figureSVG, bodySex } from '../components/body-map.js';
import { confirmSheet, actionSheet } from '../components/sheet.js';
import { undoBar } from '../components/undo.js';
import { openExercise } from '../components/exercise-sheet.js';
import { askHealth } from '../components/health-note.js';
import { startTour } from '../components/tour.js';
import { timeSliderHTML, bindTimeSlider } from '../components/time-slider.js';
import { ringHTML, setRing } from '../components/timer-ring.js';
import { GOALS, LEVELS, GEAR, EXTRAS, HOME_KIT, FOCUS, WHYS, OWN_WHY, whyOf, MAX_DAYS, setupState, suggestDays, suggestInterval, splitsOf, planBasis, planReasons, starterPlan, applyStarter, dropStarter, adoptPlan, restProblem, placeProblem } from '../lib/setup.js';
import { EXTRA_IDS } from '../data/plans.js';
import { targetText, groupInfo } from '../lib/workout.js';
import { planDraft, newDraft, resetDraft, dropDraft, onDraft } from '../lib/plan-draft.js';
import { notesToExercises } from './template-edit.js';
import { templateMinutes, fmtEstimate } from '../lib/estimate.js';
import { planDays } from '../lib/plan.js';
import { sport, sportKey, chooseSport, addCustomSport, addSlots, SPORT_ICONS, WEEKDAYS, WEEKDAYS_SHORT } from '../lib/sport.js';
import { SPORT_PRESETS } from '../data/sports.js';
import { isOn as cycleOn, isPending } from '../lib/cycle.js';
import { TEST } from '../channel.js';
import { sportOn } from '../lib/trial.js';
import { lang, setLangPref } from '../lib/i18n.js';
import { readBackupFile, summaryText } from '../lib/backup.js';
import { applyTheme } from '../lib/theme.js';
import { latest } from '../lib/bodyweight.js';
import { parseW, wInput, wu, weightUnit, roundKg, fmtW, fmtKg, dateKey, fromKey, fmtDateNum } from '../lib/format.js';
import { on, esc, uid, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { goBack, navigate, currentHash } from '../router.js';

const MIN_KG = 20, MAX_KG = 400; // wie im Blatt Koerpergewicht
const LOAD_MS = 3000;            // so lange baut das Faultier am Plan (gerechnet ist er sofort)
const DONE_MS = 1100;            // so lange steht danach der Haken
const MAKE = ['goals', 'sex', 'level', 'gear', 'days', 'time', 'plan']; // Fragen fuer einen neuen Plan

export function render(root, { make = false } = {}, { isBack = false } = {}) {
  // Die Einrichtung gibt es nur beim ersten Start; ein alter Verweis fuehrt nach Start
  if (!make && setupState() !== 'survey') { setTimeout(() => navigate('#/start', { replace: true })); return undefined; }
  root.classList.add('ob');
  if (make && !isBack) dropDraft();
  const st = db.state.settings;
  const oldDays = make ? [...new Set(db.state.templates.flatMap((t) => planDays(t)))].sort((x, y) => x - y).slice(0, MAX_DAYS) : [];
  const goal = make && !oldDays.length ? Math.min(Number(st.weekGoal) || 0, MAX_DAYS) : 0; // so oft pro Woche, ohne feste Tage
  // Beim ersten Start ist nur vorausgewaehlt, was ein Vorschlag ist (Tage, Dauer), sonst der jetzige Stand
  const a = {
    goals: make ? [...(st.goals || [])] : [],
    level: make ? st.level || '' : '',
    gear: make ? [].concat(st.gear || []) : [],
    extras: make ? [...(st.gearMore || [])] : [],
    why: { id: '', text: '', date: '' },
    plan: make ? 'yes' : '',  // 'yes' oder 'no'
    focus: 'alle', // Schwerpunkt des Plans; vorausgewaehlt ist immer „Ausgewogen“ (Wunsch des Nutzers)
    sex: make ? bodySex() : '',
    cycle: isPending(),
    days: oldDays.length ? oldDays : suggestDays(goal || 3),
    count: oldDays.length || goal || 3, // Workouts pro Woche, auch wenn die Tage noch offen sind
    fixed: !goal,
    minutes: (make && st.minutes) || 60,
    split: '', // Aufteilung des Startplans; leer: die empfohlene
    sport: '',
    ownName: '', ownIcon: 'sp_eigene', sportDays: [], from: '18:00', to: '19:30',
    track: null,
    kg: '',
    ...(planDraft() && make ? planDraft().a : {}), // zurueck aus dem Editor
  };
  const touched = new Set();
  let step = 0;
  let busy = false;

  const opt = (attr, value, on_, ic, title, sub = '', multi = false) => `<button class="row ob-opt ${on_ ? 'on' : ''}" type="button" data-${attr}="${esc(value)}" ${multi ? `aria-pressed="${on_}"` : `role="radio" aria-checked="${on_}"`}>
      ${ic ? `<span class="icon-disc sm">${icon(ic)}</span>` : ''}
      <span class="grow"><span class="row-title">${esc(title)}</span>${sub ? `<span class="row-sub">${esc(sub)}</span>` : ''}</span>
      <span class="ob-tick" aria-hidden="true">${on_ ? icon('check') : ''}</span></button>`;

  /** Antworten fuer den Startplan. Beim ersten Start zaehlen nur beantwortete Fragen */
  const planAnswers = () => {
    const picked = (id, v, none) => (make || touched.has(id) ? v : none);
    return { goals: picked('goals', a.goals, []), level: picked('level', a.level, ''), gear: picked('gear', a.gear, []), extras: picked('gear', a.extras, []), sex: picked('sex', a.sex, ''), focus: a.focus, minutes: picked('time', a.minutes, 0), split: a.split, days: a.fixed ? a.days : [], count: a.count };
  };
  /** Hinweise: Es sind zu wenige Tage fuer alles, womit man trainiert, oder sie liegen zu dicht */
  const planNotes = (answers) => [placeProblem(answers), restProblem(answers)].filter(Boolean)
    .map((text) => `<div class="info-note mt-12">${icon('info')}<span>${esc(text)}</span></div>`).join('');
  /** Die Aufteilungen zur Wahl, oben die empfohlene, darunter der Schwerpunkt */
  const choiceHTML = () => {
    const answers = planAnswers();
    const [best, ...more] = splitsOf(answers);
    const now = planBasis(answers);
    return `<h2 class="section-title">${$t('Welcher Split?')}</h2>
      <div class="list" role="radiogroup" aria-label="${$t('Aufteilung')}">${opt('split', '', now.split === best.id, '', $t('Empfehlung übernehmen'), `${best.name}. ${best.sub}`)}${more.map((s) => opt('split', s.id, s.id === now.split, '', s.name, s.sub)).join('')}</div>
      ${more.length ? '' : `<p class="field-hint set-hint">${$t('Zu deinen Tagen und deiner Ausstattung passt nur dieser Split gut.')}</p>`}
      ${planNotes(answers)}
      <h2 class="section-title">${$t('Schwerpunkt')}</h2>
      <div class="seg" role="tablist" aria-label="${$t('Schwerpunkt')}">${FOCUS.map((f) => `<button type="button" data-focus="${f.id}" class="${now.focus === f.id ? 'on' : ''}" role="tab" aria-selected="${now.focus === f.id}">${f.name}</button>`).join('')}</div>`;
  };
  /** Der fertige Plan: die Workouts, warum er so aussieht und worauf er beruht */
  const planHTML = () => {
    const answers = planAnswers();
    const D = make ? planDraft() : null, list = D ? D.list : starterPlan(answers);
    const own = !!(D && D.edited); // angepasst: Hinweise zu den Antworten passen dann nicht mehr
    return `<div class="stack-sm">
      ${workoutsHTML(list)}
      ${D ? `<a class="btn btn-card" href="#/neuer-plan/neu">${$t`${icon('plus')}Workout hinzufügen`}</a>` : ''}
      ${own ? `<button class="btn btn-text" type="button" data-reset>${$t`${icon('undo')}Anpassungen zurücknehmen`}</button>` : planNotes(answers)}
      ${list.length ? explainHTML(answers, list, own) : ''}</div>`;
  };
  const explainHTML = (answers, list, own) => {
    const short = !own && answers.minutes && Math.max(...list.map(templateMinutes)) < answers.minutes - 10;
    return `      <p class="field-hint set-hint">${$t('Gewichte gibt der Plan nicht vor. Fang leicht genug an, dass am Ende jedes Satzes noch etwa zwei Wiederholungen gehen würden.')}</p>
      ${short ? `<div class="info-note">${icon('info')}<span>${$t`Die Workouts sind kürzer als ${answers.minutes} Minuten: Noch mehr Sätze würden dir kaum etwas bringen.`}</span></div>` : ''}
      <h2 class="section-title">${$t('Warum er so aussieht')}</h2>
      <div class="list ob-fit">${planReasons(answers, list).map((r) => `<div class="row"><span class="icon-disc sm">${icon(r.icon)}</span><span class="grow"><span class="row-title">${esc(r.title)}</span><span class="row-sub">${esc(r.text)}</span></span></div>`).join('')}</div>
      ${whyHTML()}`;
  };
  const whyHTML = () => `<details class="card ob-wo ob-why">
      <summary><span class="grow row-title">${$t('Worauf der Plan beruht')}</span>${icon('chevronRight', 'chev')}</summary>
      <div><p>${$t('Für Muskelaufbau zählt vor allem, wie viele schwere Sätze ein Muskel pro Woche bekommt. Ab etwa 4 tut sich etwas, um die 10 sind ein gutes Ziel. Danach bringt jeder weitere Satz weniger.')}</p>
        <p>${$t('Ob Ganzkörper oder Split, macht bei gleich vielen Sätzen kaum einen Unterschied. Empfohlen ist, was jeden Muskel möglichst mehrmals pro Woche trifft.')}</p>
        <p>${$t('Maschinen und freie Gewichte bauen gleich gut Muskeln auf. Für den Anfang stehen vor allem Maschinen im Plan, weil die Bewegungen dort leichter zu lernen sind.')}</p>
        <p>${$t('Mach zwischen schweren Sätzen etwa zwei Minuten Pause, bei kleinen Muskeln reicht eine gute Minute.')}</p>
        <p>${$t('Beim Abnehmen kommt kaum Muskel dazu, schwere Sätze erhalten aber, was du hast. Mehr Ausdauer hilft beim Fettverlust, deutlich ab etwa 150 Minuten pro Woche.')}</p>
        <p>${$t('Frauen und Männer bauen im Verhältnis gleich gut Muskeln auf, darum sind Umfang und Wiederholungen gleich. Der Körper bestimmt nur einige Varianten im Oberkörper, denn dort ist der Kraftunterschied am größten.')}</p>
        <p class="bal-src">${$t('Quellen: ACSM 2026 (Med Sci Sports Exerc)\u2003Pelland et al. 2024 (SportRxiv)\u2003Remmert et al. 2025 (SportRxiv)\u2003Ramos-Campo et al. 2024 (J Strength Cond Res)\u2003Haugen et al. 2023 (BMC Sports Sci Med Rehabil)\u2003Singer et al. 2024 (Front Sports Act Living)\u2003Iversen et al. 2021 (Sports Med)\u2003Murphy & Koehler 2022 (Scand J Med Sci Sports)\u2003Roth et al. 2022 (Eur J Appl Physiol)\u2003Lafontant et al. 2025 (J Int Soc Sports Nutr)\u2003Jayedi et al. 2024 (JAMA Netw Open)\u2003Refalo et al. 2025 (PeerJ)\u2003Nuzzo 2023 (J Strength Cond Res)')}</p></div>
    </details>`;
  /** Je Workout ein Klappfeld; das erste ist offen */
  const workoutsHTML = (list) => list.map((t, i) => {
    const groups = groupInfo(t.items);
    const facts = [t.items.length === 1 ? $t('1 Übung') : $t`${t.items.length} Übungen`, fmtEstimate(templateMinutes(t))];
    const D = make ? planDraft() : null;
    return `<details class="card ob-wo" ${(D ? D.open === t.id : !i) ? 'open' : ''} data-wo="${esc(t.id)}">
      <summary>${t.days.length ? `<span class="ob-day">${t.days.map((d) => WEEKDAYS_SHORT[d]).join(', ')}</span>` : ''}
        <span class="grow"><span class="row-title">${esc(t.name)}</span><span class="row-sub">${facts.map((x) => `<span class="nowrap">${esc(x)}</span>`).join('\u2003')}</span></span>${icon('chevronRight', 'chev')}</summary>
      <ul>${t.items.map((it, k) => {
        const line = `<span class="grow">${groups[k] ? `<span class="ss-badge">${groups[k].letter}${groups[k].pos}</span>` : ''}${esc((db.exercise(it.exerciseId) || {}).name || $t('Unbekannte Übung'))}</span><span class="nowrap">${esc(targetText(it))}</span>`;
        return `<li>${D ? `<button class="ob-ex" type="button" data-ex="${esc(it.exerciseId)}">${line}</button>` : line}</li>`;
      }).join('')}</ul>${D ? `
      <div class="ob-adapt"><a class="btn btn-secondary btn-sm" href="#/neuer-plan/${esc(t.id)}" data-adapt="${esc(t.id)}">${$t`${icon('pencil')}Workout anpassen`}</a></div>` : ''}
    </details>`;
  }).join('');

  /** Was man zu seiner Ausstattung noch haben kann, jedes einmal */
  const extrasFor = () => [...new Set(a.gear.flatMap((g) => EXTRA_IDS[g] || []))];
  const hasHome = () => a.gear.includes('homegym');
  /** Davon das, was nicht schon beim Homegym steht */
  const more = () => extrasFor().filter((x) => !hasHome() || !EXTRA_IDS.homegym.includes(x));

  // ---------- Fragen ----------
  // ok: darf man weiter? (Ueberspringen geht immer)  save: Antwort am Ende speichern  sum: Zeile in der Uebersicht
  const QUESTIONS = [
    {
      id: 'goals', title: $t('Was möchtest du erreichen?'), sub: $t('Du kannst mehrere Ziele wählen.'),
      html: () => `<div class="list">${GOALS.map((g) => opt('goal', g.id, a.goals.includes(g.id), g.icon, g.name, a.goals[0] === g.id ? $t('Hauptziel') : '', true)).join('')}</div>`,
      ok: () => a.goals.length > 0,
      save: () => db.saveSettings({ goals: a.goals }),
      sum: () => ['trophy', $t('Ziele'), GOALS.filter((g) => a.goals.includes(g.id)).map((g) => g.name).join(', ')],
    },
    {
      id: 'why', title: $t('Worauf arbeitest du hin?'), sub: $t('Ein guter Grund hilft beim Dranbleiben. Auf deinen Plan hat er keinen Einfluss.'),
      html: () => {
        const w = whyOf(a.why.id);
        const own = a.why.id === OWN_WHY.id;
        const more = w ? `<div class="card ob-own ob-why-more"><input class="input" id="ob-why" type="text" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="${esc(w.ask)}" aria-label="${esc(w.ask)}" value="${esc(a.why.text)}">
            ${w.date ? `<label class="field"><span class="field-label">${esc(w.date)}</span><input class="input" type="date" id="ob-why-date" min="${dateKey()}" value="${esc(a.why.date)}"></label>` : ''}
            <p class="field-hint" id="ob-err" aria-live="polite">${own ? '' : w.date ? $t('Beides kannst du auch offen lassen.') : $t('Kannst du auch offen lassen.')}</p></div>` : '';
        return `<div class="ob-sports" role="radiogroup" aria-label="${$t('Worauf arbeitest du hin?')}">${WHYS.map((x) => `<button class="card ob-sport ${a.why.id === x.id ? 'on' : ''}" type="button" data-why="${x.id}" role="radio" aria-checked="${a.why.id === x.id}">${icon(x.icon)}<span>${esc(x.name)}</span></button>`).join('')}</div>
          <div class="list mt-12"><button class="row add-row ob-own-add ${own ? 'on' : ''}" type="button" data-why="${OWN_WHY.id}" aria-pressed="${own}">${icon('plus')}<span class="grow">${esc(OWN_WHY.name)}</span>${own ? `<span class="ob-tick" aria-hidden="true">${icon('check')}</span>` : ''}</button></div>
          ${more}`;
      },
      ok: () => !!a.why.id && (a.why.id !== OWN_WHY.id || !!a.why.text.trim()),
      check: () => (whyOf(a.why.id).date && a.why.date && a.why.date < dateKey() ? $t('Das Datum liegt schon in der Vergangenheit.') : ''),
      save: () => db.saveSettings({ why: { id: a.why.id, text: a.why.text.trim(), date: whyOf(a.why.id).date ? a.why.date : '' } }),
      sum: () => {
        const w = whyOf(a.why.id), text = a.why.text.trim();
        const name = a.why.id === OWN_WHY.id ? text : text ? `${w.name}: ${text}` : w.name;
        return [w.icon, $t('Darauf arbeitest du hin'), w.date && a.why.date ? `${name}, ${fmtDateNum(fromKey(a.why.date))}` : name];
      },
    },
    {
      id: 'sex', title: $t('Welcher Körper passt zu dir?'), sub: $t('Danach richten sich einige Übungen und die Figur in der App.'),
      html: () => `<div class="ob-sex" role="radiogroup" aria-label="${$t('Geschlecht')}">${[['m', $t('Männlich')], ['w', $t('Weiblich')]].map(([v, l]) =>
        `<button class="card ob-body ${a.sex === v ? 'on' : ''}" type="button" data-sex="${v}" role="radio" aria-checked="${a.sex === v}">${figureSVG('front', {}, { sex: v })}<span>${l}</span></button>`).join('')}</div>
        ${TEST && !make && a.sex === 'w' && !cycleOn() ? `<div class="list mt-12"><button class="row ob-opt ${a.cycle ? 'on' : ''}" type="button" data-cycle aria-pressed="${a.cycle}"><span class="icon-disc sm">${icon('drop')}</span>
          <span class="grow"><span class="row-title">${$t('Zyklus mitverfolgen')}</span><span class="row-sub">${$t('Mit Empfehlungen fürs Training. Einrichten geht danach auf Start.')}</span></span><span class="ob-tick" aria-hidden="true">${a.cycle ? icon('check') : ''}</span></button></div>` : ''}`,
      ok: () => !!a.sex,
      save: () => db.saveSettings({ sex: a.sex, ...(a.sex === 'w' && a.cycle && !cycleOn() ? { cycle: { ...(db.state.settings.cycle || {}), pending: true } } : {}) }),
      sum: () => ['body', $t('Körper'), a.sex === 'w' ? $t('Weiblich') : $t('Männlich')],
    },
    {
      id: 'level', title: $t('Wie viel Erfahrung hast du mit Krafttraining?'), sub: $t('Davon hängt ab, welche Übungen und wie viele Sätze ich dir vorschlage.'),
      html: () => `<div class="list" role="radiogroup" aria-label="${$t('Erfahrung')}">${LEVELS.map((x) => opt('level', x.id, a.level === x.id, x.icon, x.name, x.sub)).join('')}</div>`,
      ok: () => !!a.level,
      save: () => db.saveSettings({ level: a.level }),
      sum: null,
    },
    {
      id: 'gear', title: $t('Womit trainierst du?'), sub: $t('Du kannst mehreres wählen. Dann bekommst du für jedes davon eigene Workouts.'),
      html: () => `<div class="list" role="group" aria-label="${$t('Ausstattung')}">${GEAR.map((x) => opt('gear', x.id, a.gear.includes(x.id), x.icon, x.name, x.sub, true)).join('')}</div>
        ${hasHome() ? `<h2 class="section-title">${$t('Was steht in deinem Homegym?')}</h2><div class="card ob-kit">${HOME_KIT.map((g) => `<div role="group" aria-label="${g.name}"><h3>${g.name}</h3>
          <div class="chips">${g.ids.map((x) => `<button class="chip ${a.extras.includes(x) ? 'on' : ''}" type="button" data-extra="${x}" aria-pressed="${a.extras.includes(x)}">${esc(EXTRAS[x].name)}</button>`).join('')}</div></div>`).join('')}</div>` : ''}
        ${more().length ? `<h2 class="section-title">${$t('Hast du auch …')}</h2><div class="list">${more().map((x) => opt('extra', x, a.extras.includes(x), EXTRAS[x].icon, EXTRAS[x].name, '', true)).join('')}</div>` : ''}`,
      ok: () => a.gear.length > 0 && (!hasHome() || a.extras.some((x) => EXTRA_IDS.homegym.includes(x))),
      save: () => db.saveSettings({ gear: a.gear, gearMore: a.extras.filter((x) => extrasFor().includes(x)) }),
      sum: null,
    },
    {
      id: 'days', title: $t('Wie oft willst du pro Woche trainieren?'), sub: $t('Schaffst du alle Workouts einer Woche, wächst deine Streak. Nimm lieber etwas weniger, das du sicher schaffst.'),
      html: () => {
        return `<div class="ob-nums" role="radiogroup" aria-label="${$t('Workouts pro Woche')}">${[1, 2, 3, 4, 5, 6].map((n) => `<button class="chip ${a.count === n ? 'on' : ''}" type="button" data-num="${n}" role="radio" aria-checked="${a.count === n}" aria-label="${$t`${n}-mal pro Woche`}">${n}×</button>`).join('')}</div>
          <h2 class="section-title">${$t('An welchen Tagen?')}</h2>
          <div class="seg" role="tablist" aria-label="${$t('An welchen Tagen?')}">${[[1, $t('Feste Tage')], [0, $t('Weiß ich noch nicht')]].map(([v, l]) => `<button type="button" data-fixed="${v}" class="${a.fixed === !!v ? 'on' : ''}" role="tab" aria-selected="${a.fixed === !!v}">${l}</button>`).join('')}</div>
          ${a.fixed ? `<div class="day-chips mt-12">${WEEKDAYS_SHORT.map((l, i) => `<button class="chip ${a.days.includes(i) ? 'on' : ''}" type="button" data-day="${i}" aria-pressed="${a.days.includes(i)}" aria-label="${WEEKDAYS[i]}">${l}</button>`).join('')}</div>` : ''}
          ${a.level === 'neu' && a.count > 4 ? `<div class="info-note mt-12">${icon('info')}<span>${$t('Für den Anfang reichen zwei bis vier Workouts pro Woche.')}</span></div>` : ''}
          <p class="field-hint set-hint">${!a.fixed ? $t('Kein Problem: Trainier, wann es passt. Feste Tage kannst du später im Wochenplan eintragen.') : $t('Den Plan kannst du jederzeit im Wochenplan ändern.')}</p>`;
      },
      ok: () => (a.fixed ? a.days.length > 0 : a.count > 0),
      save: () => db.saveSettings({ weekGoal: a.count }), // die Tage legt applyStarter fest
      sum: () => ['calendar', $t('Training##Kraft'), a.fixed ? $t`${a.count}× pro Woche: ${a.days.map((d) => WEEKDAYS_SHORT[d]).join(', ')}` : $t`${a.count}-mal pro Woche`],
    },
    {
      id: 'time', title: $t('Wie lange soll ein Workout dauern?'), sub: $t('Mit Aufwärmen und Pausen. Danach richtet sich, wie viele Übungen und Sätze in deinen Plan kommen.'),
      html: () => timeSliderHTML(a.minutes),
      ok: () => a.minutes > 0,
      save: () => db.saveSettings({ minutes: a.minutes }),
      sum: () => ['timer', $t('Dauer eines Workouts'), $t`${a.minutes} Minuten`],
    },
    {
      id: 'sport', title: $t('Hast du einen Hauptsport?'), sub: $t('Er belastet deine Muskeln mit. Ich rechne ihn bei der Erholung ein.'),
      html: () => {
        const chosen = a.sport && a.sport !== 'none';
        return `<div class="list">${opt('sport', 'none', a.sport === 'none', 'close', $t('Nein, nur Krafttraining'))}</div>
          <div class="ob-sports mt-12" role="radiogroup" aria-label="${$t('Sportart')}">
            ${SPORT_PRESETS.map((p) => sportBtn(`p:${p.id}`, p.icon, p.name)).join('')}
          </div>
          <div class="list mt-12"><button class="row add-row ob-own-add ${a.sport === 'own' ? 'on' : ''}" type="button" data-sport-key="own" aria-pressed="${a.sport === 'own'}">${icon('plus')}<span class="grow">${$t('Eigenen Sport eintragen')}</span>${a.sport === 'own' ? `<span class="ob-tick" aria-hidden="true">${icon('check')}</span>` : ''}</button></div>
          ${a.sport === 'own' ? `<div class="card ob-own"><input class="input" id="ob-own" type="text" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="${$t('Name deiner Sportart')}" aria-label="${$t('Name deiner Sportart')}" value="${esc(a.ownName)}">
            <div class="icon-pick" role="radiogroup" aria-label="${$t('Bild')}">${SPORT_ICONS.map((ic) => `<button type="button" class="ip ${ic === a.ownIcon ? 'on' : ''}" data-own-ic="${ic}" role="radio" aria-checked="${ic === a.ownIcon}" aria-label="${esc((SPORT_PRESETS.find((p) => p.icon === ic) || {}).name || $t('Allgemein'))}">${icon(ic)}</button>`).join('')}</div>
            <p class="field-hint">${$t('Welche Muskeln sie fordert, trägst du später unter „Hauptsport“ ein.')}</p></div>` : ''}
          ${chosen ? `<h2 class="section-title">${$t('Feste Trainingstage?')}</h2>
            <div class="day-chips">${WEEKDAYS_SHORT.map((l, i) => `<button class="chip ${a.sportDays.includes(i) ? 'on' : ''}" type="button" data-sday="${i}" aria-pressed="${a.sportDays.includes(i)}" aria-label="${WEEKDAYS[i]}">${l}</button>`).join('')}</div>
            ${a.sportDays.length ? `<div class="slot-edit mt-12"><span class="tfield"><input class="input" type="time" id="ob-from" value="${a.from}" aria-label="${$t('Beginn')}"></span><span class="dash">–</span><span class="tfield"><input class="input" type="time" id="ob-to" value="${a.to}" aria-label="${$t('Ende')}"></span></div>` : ''}
            <p class="field-hint set-hint">${$t('Optional. An diesen Tagen frage ich dich auf Start, ob du da warst.')}</p>` : ''}`;
      },
      ok: () => !!a.sport && (a.sport !== 'own' || !!a.ownName.trim()),
      save: async () => {
        if (a.sport === 'none') { await db.saveSettings({ sport: null, sportMore: [] }); return; }
        if (a.sport === 'own') await addCustomSport({ name: a.ownName.trim(), icon: a.ownIcon });
        else if (!sport() || a.sport !== sportKey()) await chooseSport(a.sport);
        if (a.sportDays.length) await addSlots(a.sportDays.map((day) => ({ day, start: a.from, end: a.to })));
      },
      sum: () => {
        if (a.sport === 'none') return ['sport', $t('Hauptsport'), $t('Keiner')];
        const p = SPORT_PRESETS.find((x) => `p:${x.id}` === a.sport);
        const name = p ? p.name : a.sport === 'own' ? a.ownName.trim() : sport() ? sport().name : '';
        const days = [...a.sportDays].sort((x, y) => x - y).map((d) => WEEKDAYS_SHORT[d]).join(', ');
        return [p ? p.icon : a.sport === 'own' ? a.ownIcon : 'sp_eigene', $t('Hauptsport'), `${name}${days ? `: ${days}` : ''}`];
      },
    },
    {
      id: 'unit', title: $t('In welcher Einheit rechnest du Gewichte?'), sub: $t('Sie gilt für Hanteln, Maschinen und dein Körpergewicht.'),
      html: () => `<div class="list" role="radiogroup" aria-label="${$t('Gewichtseinheit')}">${[['kg', $t('Kilogramm (kg)')], ['lb', $t('Pfund (lbs)')]].map(([v, l]) => opt('unit', v, weightUnit() === v, 'dumbbell', l)).join('')}</div>`,
      ok: () => true,
      sum: null,
    },
    {
      id: 'weight', title: $t('Möchtest du dein Körpergewicht verfolgen?'), sub: $t('Dann bekommst du auf Start eine Kachel mit Verlauf, 7-Tage-Mittel und Zielgewicht.'),
      html: () => `<div class="list" role="radiogroup" aria-label="${$t('Körpergewicht')}">${opt('track', '1', a.track === true, 'scale', $t('Ja, gerne'), a.goals.includes('abnehmen') ? $t('Passt zu deinem Ziel') : '')}${opt('track', '0', a.track === false, 'close', $t('Nein, lieber nicht'))}</div>
        ${a.track ? `<h2 class="section-title">${$t('Dein Gewicht heute')}</h2>
          <div class="input-unit"><input class="input" id="ob-kg" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="${latest() ? esc(wInput(latest().kg)) : $t('Optional')}" value="${esc(a.kg)}" aria-label="${$t`Gewicht in ${wu()}`}"><span>${wu()}</span></div>
          <p class="bw-hint" id="ob-err" aria-live="polite"></p>` : ''}`,
      ok: () => a.track != null,
      check: () => {
        if (!a.track || !a.kg.trim()) return '';
        const v = parseW(a.kg);
        return v == null || v < MIN_KG || v > MAX_KG ? $t`Bitte ein Gewicht zwischen ${fmtW(MIN_KG, 0)} und ${fmtW(MAX_KG, 0)} ${wu()} eingeben` : '';
      },
      save: async () => {
        await db.saveSettings({ trackWeight: a.track });
        const v = a.track && a.kg.trim() ? parseW(a.kg) : null;
        if (v != null) await db.putBodyweight({ date: dateKey(), kg: roundKg(v) });
      },
      sum: () => {
        const v = a.track && a.kg.trim() ? parseW(a.kg) : null;
        return ['scale', $t('Körpergewicht'), !a.track ? $t('Nicht verfolgen') : v != null ? $t`Verfolgen, heute ${fmtKg(roundKg(v))} ${wu()}` : $t('Verfolgen')];
      },
    },
    {
      id: 'plan', must: true, title: make ? $t('Wie soll dein Plan aufgebaut sein?') : $t('Soll ich dir einen Trainingsplan erstellen?'),
      sub: make ? $t('Die Empfehlung passt zu deinen Antworten. Du kannst auch einen anderen Split nehmen.') : $t('Er richtet sich nach deinen Antworten. Du kannst später jede Übung tauschen, ergänzen oder löschen.'),
      html: () => (make ? choiceHTML() : `<div class="list" role="radiogroup" aria-label="${$t('Trainingsplan')}">
          ${opt('plan', 'yes', a.plan === 'yes', 'dumbbell', $t('Ja, erstell mir einen Plan'))}
          ${opt('plan', 'no', a.plan === 'no', 'pencil', $t('Nein, ich mache das selbst'), $t('Du beginnst ohne Workouts und legst eigene an'))}</div>
        ${a.plan === 'yes' ? choiceHTML() : ''}`),
      ok: () => !!a.plan,
      save: async () => { if (a.plan === 'yes') await db.saveSettings({ focus: planBasis(planAnswers()).focus }); },
      sum: () => ['dumbbell', $t('Trainingsplan'), a.plan === 'yes' ? splitsOf(planAnswers()).find((s) => s.id === planBasis(planAnswers()).split).name : $t('Du legst deine Workouts selbst an')],
    },
  ].filter((q) => (make ? MAKE.includes(q.id) : q.id !== 'sport' || sportOn()));
  const sportBtn = (key, ic, name) => `<button class="card ob-sport ${a.sport === key ? 'on' : ''}" type="button" data-sport-key="${esc(key)}" role="radio" aria-checked="${a.sport === key}">${icon(ic)}<span>${esc(name)}</span></button>`;
  // 0: Begruessung, 1 … n: Fragen, PLAN: der fertige Plan (faellt ohne Plan weg), LAST: Uebersicht
  const PLAN = QUESTIONS.length + 1, LAST = PLAN + 1;
  let loading = 0; // Zeitgeber des Ladebildschirms
  let built = '';  // Antworten, zu denen der Plan schon entstanden ist: Dann geht es ohne Ladebildschirm zu ihm
  if (make && planDraft()) ({ built } = planDraft()); // zurueck aus dem Editor: gleich wieder zur Durchsicht
  const planKey = () => JSON.stringify([planBasis(planAnswers()), a.fixed && a.days]);

  // ---------- Zeichnen ----------
  function welcomeHTML() {
    if (make) {
      return `<div class="ob-hero">
        ${sloth('lift', { cls: 'ob-sloth', quotes: 'motivate' })}
        <h1 class="title-xl">${$t('Dein neuer Trainingsplan')}</h1>
        <p class="ob-lead">${$t('Ein paar kurze Fragen, dann siehst du dir den ganzen Plan an und passt ihn an. Vorher ändert sich nichts.')}</p>
      </div>
      <div class="ob-foot">
        <button class="btn" type="button" data-next>${$t('Los geht’s')}</button>
        <button class="btn btn-text" type="button" data-leave>${$t('Abbrechen')}</button>
      </div>`;
    }
    return `<div class="seg ob-lang" role="group" aria-label="${$t('Sprache')}">${[['de', 'Deutsch'], ['en', 'English']].map(([v, l]) => `<button type="button" data-lang="${v}" class="${lang === v ? 'on' : ''}" aria-pressed="${lang === v}">${l}</button>`).join('')}</div><div class="ob-hero">
        ${sloth('lift', { cls: 'ob-sloth', quotes: 'motivate' })}
        <h1 class="title-xl">${$t('Schön, dass du da bist!')}</h1>
        <p class="ob-lead">${$t('Mit ein paar kurzen Fragen passe ich die App für dich an.')}</p>
      </div>
      <div class="stack-sm">
        <div class="info-note">${icon('lock')}<span>${$t('Deine Antworten bleiben auf diesem Gerät. Die App sendet nichts ins Internet.')}</span></div>
      </div>
      <div class="ob-foot">
        <button class="btn" type="button" data-next>${$t('Los geht’s')}</button>
        <div class="btn-row"><label class="btn btn-text" for="ob-import">${$t('Backup einspielen')}</label><button class="btn btn-text" type="button" data-leave>${$t('Ohne Fragen starten')}</button></div>
        <input class="file-input" type="file" id="ob-import" accept="application/json,.json">
      </div>`;
  }

  function questionHTML(q) {
    return `<header class="ob-head">
        <button class="icon-btn" type="button" data-prev aria-label="${$t('Vorherige Frage')}">${icon('chevronLeft')}</button>
        <div class="ob-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${QUESTIONS.length}" aria-valuenow="${step}" aria-label="${$t`Frage ${step} von ${QUESTIONS.length}`}"><i style="width:${(step / QUESTIONS.length) * 100}%"></i></div>
        ${q.must || make ? '<span class="ob-skip"></span>' : `<button class="ob-skip" type="button" data-skip>${$t('Überspringen')}</button>`}
      </header>
      <h1 class="ob-title" tabindex="-1">${esc(q.title)}</h1>
      ${q.sub ? `<p class="ob-sub">${esc(q.sub)}</p>` : '<div class="ob-sub"></div>'}
      <div class="ob-body-area" id="ob-q">${q.html()}</div>
      <div class="ob-foot"><button class="btn" type="button" data-next ${q.ok() ? '' : 'disabled'}>${$t('Weiter')}</button></div>`;
  }

  /** Der Plan entsteht: Ring und Zeilen laufen ab, ein Haken loest das Faultier ab, danach geht es von selbst weiter */
  function build() {
    const steps = [$t('Ich schaue mir deine Ziele an'), $t('Ich wähle die Übungen aus'), $t('Ich verteile die Sätze auf die Woche'), $t('Ich rechne die Zeiten durch')];
    root.innerHTML = `<div class="ob-page ob-in ob-build"><div class="ob-ring">${ringHTML()}${sloth('lift', { quotes: 'motivate' })}<span class="ob-ready" aria-hidden="true">${icon('check')}</span></div>
        <h1 class="ob-title" tabindex="-1">${$t('Dein Trainingsplan entsteht')}</h1><p class="ob-lead" role="status"></p></div>`;
    window.scrollTo(0, 0);
    root.querySelector('.ob-title').focus({ preventScroll: true });
    const line = root.querySelector('.ob-lead'), t0 = Date.now();
    let ready = 0; // seit wann der Haken steht
    const tick = () => {
      if (!ready) {
        const p = Math.min(1, (Date.now() - t0) / LOAD_MS);
        setRing(root, p, true);
        const text = p < 1 ? steps[Math.floor(p * steps.length)] : '';
        if (line.textContent !== text) line.textContent = text;
        if (p < 1) return;
        ready = Date.now();
        root.querySelector('.ob-build').classList.add('ready');
        root.querySelector('.ob-title').textContent = $t('Dein Trainingsplan ist fertig');
      }
      if (Date.now() - ready < DONE_MS) return;
      clearInterval(loading);
      loading = 0;
      built = planKey();
      if (make) newDraft(starterPlan(planAnswers(), `-${uid()}`), { a, built }); // eigene IDs: die bisherigen Workouts koennen bleiben
      step = PLAN;
      draw(1);
    };
    clearInterval(loading);
    loading = setInterval(tick, 40);
    tick();
  }

  function resultHTML() {
    const n = planBasis(planAnswers()).days;
    const split = splitsOf(planAnswers()).find((s) => s.id === planBasis(planAnswers()).split);
    return `<header class="ob-head"><button class="icon-btn" type="button" data-prev aria-label="${$t('Vorherige Frage')}">${icon('chevronLeft')}</button><span class="grow"></span></header>
      <h1 class="ob-title" tabindex="-1">${$t('Dein Trainingsplan')}</h1>
      <p class="ob-sub">${[esc(split.name), n === 1 ? $t('Einmal pro Woche') : $t`${n}-mal pro Woche`].map((x) => `<span class="nowrap">${x}</span>`).join('\u2003')}</p>
      <div class="ob-body-area">${planHTML()}</div>
      <div class="ob-foot"><button class="btn" type="button" data-next ${make && !planDraft().list.length ? 'disabled' : ''}>${$t('Plan übernehmen')}</button></div>`;
  }

  function doneHTML() {
    const rows = QUESTIONS.filter((q) => q.sum && touched.has(q.id)).map((q) => q.sum());
    return `<header class="ob-head"><button class="icon-btn" type="button" data-prev aria-label="${$t('Vorherige Frage')}">${icon('chevronLeft')}</button><span class="grow"></span></header>
      <div class="ob-hero sm">${sloth('sit', { cls: 'ob-sloth-sit' })}
        <h1 class="ob-title" tabindex="-1">${$t('Alles eingerichtet')}</h1>
        <p class="ob-lead">${$t('Du kannst alles später in den Einstellungen ändern. Soll ich dir jetzt zeigen, was wo ist?')}</p></div>
      ${rows.length ? `<div class="list">${rows.map(([ic, k, v]) => `<div class="row"><span class="icon-disc sm">${icon(ic)}</span><span class="grow"><span class="row-sub">${esc(k)}</span><span class="row-title">${esc(v)}</span></span></div>`).join('')}</div>` : ''}
      <div class="ob-foot"><button class="btn" type="button" data-finish="tour">${$t`${icon('play')}Rundgang starten`}</button>
        <button class="btn btn-text" type="button" data-finish="none">${$t('Ohne Rundgang loslegen')}</button></div>`;
  }

  /** dir: 1 weiter, -1 zurueck (die Seite kommt von dieser Seite herein) */
  function draw(dir = 0) {
    const q = QUESTIONS[step - 1];
    if (q && q.enter) q.enter();
    root.innerHTML = `<div class="ob-page ${dir > 0 ? 'ob-in' : dir < 0 ? 'ob-in-back' : ''}">${step === 0 ? welcomeHTML() : step === LAST ? doneHTML() : step === PLAN ? resultHTML() : questionHTML(q)}</div>`;
    window.scrollTo(0, 0);
    const h = dir && root.querySelector('.ob-title');
    if (h) h.focus({ preventScroll: true });
  }
  /** Nur die Antworten neu zeichnen; Kopf und Knopf bleiben stehen */
  function redraw() {
    const q = QUESTIONS[step - 1];
    if (!q) return;
    root.querySelector('#ob-q').innerHTML = q.html();
    refresh();
  }
  const refresh = () => {
    const q = QUESTIONS[step - 1];
    const b = root.querySelector('[data-next]');
    if (q && b) b.disabled = !q.ok();
  };

  // ---------- Fertig ----------
  async function apply() {
    for (const q of QUESTIONS) if (q.save && touched.has(q.id)) await q.save();
    // Ohne Fragen gestartet: der einfache Plan aus dem Seed bleibt. Sonst hat man die Frage nach dem Plan beantwortet
    if (a.plan === 'yes') await applyStarter(planAnswers(), a.fixed);
    if (a.plan === 'no') await dropStarter();
    // Nach der Pause fragt niemand, sie richtet sich nach dem Hauptziel (Einstellungen › Pause)
    if (touched.has('goals')) await db.saveSettings({ stopwatchIntervalSec: suggestInterval(a.goals), stopwatchAutoStart: true });
    // Frage nach dem Sport uebersprungen: nicht mit dem vorbelegten Badminton beginnen
    if (!touched.has('sport')) await db.saveSettings({ sport: null });
  }
  async function finish(tour) {
    if (busy) return;
    busy = true;
    try {
      await apply();
      await db.saveSettings({ onboarding: tour ? 'tour' : null });
      await navigate('#/start');
      if (tour) startTour();
    } catch (e) {
      console.error(e);
      toast($t('Speichern hat nicht geklappt'));
      busy = false;
    }
  }

  /** Neuer Plan: Was wird aus den bisherigen Workouts? Danach gilt er, bis „Rückgängig“ alles zurueckholt */
  async function adopt() {
    if (busy) return;
    const D = planDraft();
    let keep = true;
    if (db.state.templates.length) {
      const v = await actionSheet({ title: $t('Was soll mit deinen bisherigen Workouts passieren? Dein Verlauf bleibt in jedem Fall.'), actions: [
        { label: $t('Behalten, ohne feste Tage'), value: 'keep', icon: 'layers' },
        { label: $t('Löschen'), value: 'drop', icon: 'trash', danger: true },
      ] });
      if (!v) return;
      keep = v === 'keep';
    }
    busy = true;
    try {
      const settings = { goals: a.goals, sex: a.sex, level: a.level, gear: a.gear, gearMore: a.extras.filter((x) => extrasFor().includes(x)), weekGoal: a.count, minutes: a.minutes, focus: planBasis(planAnswers()).focus };
      const back = await adoptPlan(D.list, { keep, settings });
      const notes = [];
      for (const t of D.list) notes.push(...await notesToExercises(t, D.first.find((x) => x.id === t.id) || { items: [] }));
      dropDraft();
      await goBack('#/wochenplan');
      if (currentHash() !== '#/wochenplan') await navigate('#/wochenplan'); // aus der Suche geoeffnet
      undoBar($t('Neuer Trainingsplan übernommen'), async () => {
        await back();
        for (const ex of notes.reverse()) await db.putExercise(ex);
      }, { ms: 12000 });
    } catch (e) {
      console.error(e);
      toast($t('Speichern hat nicht geklappt'));
      busy = false;
    }
  }

  async function importFile(inp) {
    const file = inp.files && inp.files[0];
    inp.value = '';
    if (!file) return;
    try {
      const res = await readBackupFile(file);
      const ok = await confirmSheet({ title: $t('Backup einspielen?'), message: $t`Enthält ${summaryText(res.summary)}.`, confirm: $t('Einspielen') });
      if (!ok) return;
      const other = await db.replaceAll(res.data);
      await db.saveSettings({ lastBackupAt: (res.summary.exportedAt || new Date()).toISOString(), backupSnoozeUntil: null });
      applyTheme(db.state.settings.theme);
      navigate('#/start');
      if (other) { location.reload(); return; }
      toast($t('Backup importiert'));
      askHealth(); // aeltere Backups kennen den Hinweis noch nicht
    } catch (err) {
      await confirmSheet({ title: $t('Import nicht möglich'), message: err.message, confirm: 'OK', cancel: null });
    }
  }

  const go = async (dir) => {
    if (dir > 0 && step === PLAN - 1 && a.plan === 'yes' && built !== planKey()) {
      if (make && planDraft() && planDraft().edited && !(await confirmSheet({ title: $t('Plan neu erstellen?'), message: $t('Deine Antworten haben sich geändert. Was du am Plan angepasst hast, geht dabei verloren.'), confirm: $t('Neu erstellen') }))) return;
      build();
      return;
    }
    if (dir > 0 && make && step === PLAN) { adopt(); return; }
    step = Math.max(0, Math.min(LAST, step + dir));
    if (step === PLAN && a.plan !== 'yes') step += dir; // ohne Plan gibt es seine Seite nicht
    draw(dir);
  };
  const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]).sort((x, y) => x - y);

  if (make && planDraft()) step = PLAN;
  draw();
  const redrawPlan = () => { if (step !== PLAN || !root.isConnected) return; const y = window.scrollY; draw(); window.scrollTo(0, y); };
  const offs = [
    onDraft(redrawPlan),
    on(root, 'click', '[data-ex]', (e, b) => { const ex = db.exercise(b.dataset.ex); if (ex) openExercise(ex); }),
    on(root, 'click', '[data-wo] > summary', (e, s) => { if (planDraft()) planDraft().open = s.parentElement.open ? null : s.parentElement.dataset.wo; }),
    on(root, 'click', '[data-reset]', () => { resetDraft(); redrawPlan(); }),
    on(root, 'click', '[data-next]', async () => {
      if (step === 0 && !(await askHealth())) return;
      const q = QUESTIONS[step - 1];
      const err = q && q.check ? q.check() : '';
      if (err) {
        const hint = root.querySelector('#ob-err');
        hint.textContent = err; hint.classList.add('err');
        root.querySelector('#ob-kg, #ob-why-date').focus();
        return;
      }
      if (q) touched.add(q.id);
      go(1);
    }),
    on(root, 'click', '[data-lang]', async (e, b) => { // wie in den Einstellungen (settings.js)
      if (b.dataset.lang === lang) return;
      setLangPref(b.dataset.lang);
      await db.saveSettings({ lang: b.dataset.lang });
      location.reload();
    }),
    on(root, 'click', '[data-skip]', () => { touched.delete(QUESTIONS[step - 1].id); go(1); }),
    on(root, 'click', '[data-prev]', () => go(-1)),
    on(root, 'click', '[data-leave]', async () => { if (make) goBack('#/wochenplan'); else if (await askHealth()) finish(false); }),
    on(root, 'click', '[data-finish]', (e, b) => finish(b.dataset.finish === 'tour')),
    on(root, 'change', '#ob-import', (e, inp) => importFile(inp)),

    on(root, 'click', '[data-goal]', (e, b) => {
      const v = b.dataset.goal;
      a.goals = a.goals.includes(v) ? a.goals.filter((x) => x !== v) : [...a.goals, v];

      redraw();
    }),
    on(root, 'click', '[data-level]', (e, b) => { a.level = b.dataset.level; redraw(); }),
    on(root, 'click', '[data-gear]', (e, b) => {
      const g = b.dataset.gear;
      a.gear = a.gear.includes(g) ? a.gear.filter((x) => x !== g) : [...a.gear, g];
      redraw();
      // Ohne Geraete geht es nicht weiter: die Frage danach steht unter der Liste, auf kleinen iPhones ausserhalb des Bildes
      if (g === 'homegym' && hasHome()) root.querySelector('.ob-kit').scrollIntoView({ block: 'center', behavior: 'smooth' });
    }),
    on(root, 'click', '[data-extra]', (e, b) => { const x = b.dataset.extra; a.extras = a.extras.includes(x) ? a.extras.filter((y) => y !== x) : [...a.extras, x]; redraw(); }),
    on(root, 'click', '[data-why]', (e, b) => {
      const id = b.dataset.why;
      if (a.why.id !== id) a.why = { id, text: '', date: '' };
      redraw();
      const more = root.querySelector('.ob-why-more');
      if (id === OWN_WHY.id) root.querySelector('#ob-why').focus({ preventScroll: true });
      more.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }),
    on(root, 'input', '#ob-why', (e, inp) => { a.why.text = inp.value; refresh(); }),
    on(root, 'change', '#ob-why-date', (e, inp) => { a.why.date = inp.value; const h = root.querySelector('#ob-err'); if (h.classList.contains('err')) { h.textContent = ''; h.classList.remove('err'); } }),
    on(root, 'click', '[data-focus]', (e, b) => { a.focus = b.dataset.focus; redraw(); }),
    bindTimeSlider(root, (v) => { a.minutes = v; }),
    on(root, 'click', '[data-split]', (e, b) => { a.split = b.dataset.split; redraw(); }),
    on(root, 'click', '[data-plan]', (e, b) => { a.plan = b.dataset.plan; redraw(); }),
    on(root, 'click', '[data-sex]', (e, b) => { a.sex = b.dataset.sex; redraw(); }),
    on(root, 'click', '[data-cycle]', () => { a.cycle = !a.cycle; redraw(); }),
    on(root, 'click', '[data-num]', (e, b) => { a.count = Number(b.dataset.num); a.days = suggestDays(a.count); redraw(); }),
    on(root, 'click', '[data-fixed]', (e, b) => {
      a.fixed = b.dataset.fixed === '1';
      if (a.fixed && a.count) { if (a.days.length !== a.count) a.days = suggestDays(a.count); }
      redraw();
    }),
    on(root, 'click', '[data-day]', (e, b) => {
      const d = Number(b.dataset.day);
      if (!a.days.includes(d) && a.days.length >= MAX_DAYS) { toast($t('Ein Tag Pause muss sein')); return; }
      a.days = toggle(a.days, d);
      a.count = a.days.length;
      redraw();
    }),
    on(root, 'click', '[data-sport], [data-sport-key]', (e, b) => {
      a.sport = b.dataset.sport || b.dataset.sportKey;
      redraw();
      if (a.sport === 'own') root.querySelector('#ob-own').focus({ preventScroll: true });
    }),
    on(root, 'input', '#ob-own', (e, inp) => { a.ownName = inp.value; refresh(); }),
    on(root, 'click', '[data-own-ic]', (e, b) => {
      a.ownIcon = b.dataset.ownIc;
      root.querySelectorAll('[data-own-ic]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
    }),
    on(root, 'click', '[data-sday]', (e, b) => { a.sportDays = toggle(a.sportDays, Number(b.dataset.sday)); redraw(); }),
    on(root, 'change', '#ob-from', (e, inp) => { if (inp.value) a.from = inp.value; }),
    on(root, 'change', '#ob-to', (e, inp) => { if (inp.value) a.to = inp.value; }),
    on(root, 'click', '[data-track]', (e, b) => { a.track = b.dataset.track === '1'; redraw(); }),
    on(root, 'click', '[data-unit]', async (e, b) => {
      const v = parseW(a.kg); // schon Eingetipptes in der neuen Einheit zeigen
      await db.saveSettings({ unit: b.dataset.unit });
      if (v != null) a.kg = wInput(v);
      redraw();
    }),
    on(root, 'input', '#ob-kg', (e, inp) => { a.kg = inp.value; const h = root.querySelector('#ob-err'); h.textContent = ''; h.classList.remove('err'); }),
    on(root, 'keydown', '#ob-kg, #ob-own, #ob-why', (e, inp) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } }),

  ];
  return () => { clearInterval(loading); offs.forEach((f) => f()); };
}
