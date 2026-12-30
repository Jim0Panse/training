// Einrichtung (#/einrichtung): kurze Umfrage beim allerersten Start, eine Frage je Seite. Danach fuehrt das
// Faultier durch die App (components/tour.js). Aus den Einstellungen laesst sie sich wiederholen, dann sind
// die bisherigen Antworten vorausgewaehlt.
//
// Antworten sammelt `a`; gespeichert wird erst am Ende (apply), und nur, was man beantwortet hat (touched).
// Uebersprungene Fragen lassen alles, wie es ist. Sofort gelten nur Einheit, Modus und Hauptfarbe, weil man
// sie gleich sehen soll. Auf der ersten Seite laesst sich statt der Umfrage ein Backup einspielen.
// Die Wochentage duerfen offen bleiben (a.fixed): Dann zaehlt fuer die Streak nur, wie oft man trainieren will
// (settings.weekGoal), und der Startplan bekommt keine festen Tage.
//
// Aus Ziel, Erfahrung, Ausstattung, Tagen und Dauer entsteht der Startplan (data/plans.js), oft mit mehreren
// Aufteilungen zur Wahl. Beim ersten Start ersetzt er den einfachen Plan aus dem Seed. Beim Wiederholen bleiben die
// eigenen Workouts, er kommt nur auf Wunsch dazu.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { sloth } from '../components/sloth.js';
import { figureSVG, bodySex } from '../components/body-map.js';
import { confirmSheet } from '../components/sheet.js';
import { startTour } from '../components/tour.js';
import { timeSliderHTML, bindTimeSlider } from '../components/time-slider.js';
import { GOALS, LEVELS, GEAR, MAX_DAYS, setupState, suggestDays, suggestInterval, distribute, savePlanDays, splitsOf, starterPlan, applyStarter, addStarter, tracksWeight } from '../lib/setup.js';
import { targetText, groupInfo } from '../lib/workout.js';
import { templateMinutes, fmtEstimate } from '../lib/estimate.js';
import { planDays, slotName } from '../lib/plan.js';
import { sport, sportKey, chooseSport, addCustomSport, addSlots, SPORT_ICONS, WEEKDAYS, WEEKDAYS_SHORT } from '../lib/sport.js';
import { SPORT_PRESETS } from '../data/sports.js';
import { isOn as cycleOn, isPending } from '../lib/cycle.js';
import { TEST } from '../channel.js';
import { sportOn } from '../lib/trial.js';
import { lang, setLangPref } from '../lib/i18n.js';
import { readBackupFile, summaryText } from '../lib/backup.js';
import { applyTheme } from '../lib/theme.js';
import { chosenAccent, ACCENTS } from '../lib/skin.js';
import { saveAccent } from '../lib/look.js';
import { latest } from '../lib/bodyweight.js';
import { parseW, wInput, wu, weightUnit, roundKg, fmtW, fmtKg, dateKey } from '../lib/format.js';
import { on, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { goBack, navigate } from '../router.js';
import { THEMES } from './appearance.js';

const MIN_KG = 20, MAX_KG = 400; // wie im Blatt Koerpergewicht


export function render(root) {
  root.classList.add('ob');
  const fresh = setupState() === 'survey';
  const st = db.state.settings;
  const oldDays = [...new Set(db.state.templates.flatMap((t) => planDays(t)))].sort((x, y) => x - y);
  const hadSlots = !fresh && !!(sport() && (sport().schedule || []).length);
  // Beim ersten Start ist nur vorausgewaehlt, was ein Vorschlag ist (Tage, Dauer), sonst der jetzige Stand
  const a = {
    goals: fresh ? [] : [...(st.goals || [])],
    level: fresh ? '' : st.level || '',
    gear: fresh ? '' : st.gear || '',
    plan: fresh ? 'new' : 'keep', // beim Wiederholen: 'keep' oder 'add' (Startplan dazulegen)
    sex: fresh ? '' : bodySex(),
    cycle: isPending(),
    days: fresh ? suggestDays(3) : oldDays,
    count: fresh ? 3 : oldDays.length || Number(st.weekGoal) || 0, // Workouts pro Woche, auch wenn die Tage noch offen sind
    fixed: fresh || oldDays.length > 0 || !st.weekGoal,
    minutes: fresh ? 60 : st.minutes || 60,
    split: '', // Aufteilung des Startplans; leer: die empfohlene
    sport: fresh ? '' : sport() ? sportKey() : 'none',
    ownName: '', ownIcon: 'sp_eigene', sportDays: [], from: '18:00', to: '19:30',
    track: fresh ? null : tracksWeight(),
    kg: '',
  };
  const touched = new Set();
  let step = 0;
  let busy = false;

  const opt = (attr, value, on_, ic, title, sub = '', multi = false) => `<button class="row ob-opt ${on_ ? 'on' : ''}" type="button" data-${attr}="${esc(value)}" ${multi ? `aria-pressed="${on_}"` : `role="radio" aria-checked="${on_}"`}>
      ${ic ? `<span class="icon-disc sm">${icon(ic)}</span>` : ''}
      <span class="grow"><span class="row-title">${esc(title)}</span>${sub ? `<span class="row-sub">${esc(sub)}</span>` : ''}</span>
      <span class="ob-tick" aria-hidden="true">${on_ ? icon('check') : ''}</span></button>`;

  /** Antworten fuer den Startplan. Beim ersten Start zaehlen nur beantwortete Fragen, sonst auch die gespeicherten */
  const planAnswers = () => {
    const picked = (id, v, none) => (!fresh || touched.has(id) ? v : none);
    return { goals: picked('goals', a.goals, []), level: picked('level', a.level, ''), gear: picked('gear', a.gear, ''), minutes: picked('time', a.minutes, 0), split: a.split, days: a.fixed ? a.days : [], count: a.count };
  };
  /** Der Startplan zu den Antworten: die Aufteilungen zur Wahl, darunter die Workouts und worauf er beruht */
  const planHTML = () => {
    const answers = planAnswers();
    const splits = splitsOf(answers);
    const now = (splits.find((s) => s.id === a.split) || splits[0]).id;
    const list = starterPlan(answers);
    const short = answers.minutes && Math.max(...list.map(templateMinutes)) < answers.minutes - 10;
    return `${splits.length > 1 ? `<div class="list" role="radiogroup" aria-label="${$t('Aufteilung')}">${splits.map((s, i) => opt('split', s.id, s.id === now, '', s.name, i ? s.sub : $t`Empfohlen. ${s.sub}`)).join('')}</div>` : ''}
      ${short ? `<div class="info-note">${icon('info')}<span>${$t`Die Workouts sind kürzer als ${answers.minutes} Minuten: Noch mehr Sätze würden dir kaum etwas bringen.`}</span></div>` : ''}
      ${workoutsHTML(list)}${whyHTML()}`;
  };
  const whyHTML = () => `<details class="card ob-wo ob-why">
      <summary><span class="grow row-title">${$t('Worauf der Plan beruht')}</span>${icon('chevronRight', 'chev')}</summary>
      <div><p>${$t('Für Muskelaufbau zählt vor allem, wie viele schwere Sätze ein Muskel pro Woche bekommt. Ab etwa 4 tut sich etwas, um die 10 sind ein gutes Ziel. Danach bringt jeder weitere Satz weniger.')}</p>
        <p>${$t('Ob Ganzkörper oder Split, macht bei gleich vielen Sätzen kaum einen Unterschied. Empfohlen ist, was jeden Muskel möglichst mehrmals pro Woche trifft.')}</p>
        <p>${$t('Maschinen und freie Gewichte bauen gleich gut Muskeln auf. Für den Anfang stehen vor allem Maschinen im Plan, weil die Bewegungen dort leichter zu lernen sind.')}</p>
        <p>${$t('Mach zwischen schweren Sätzen etwa zwei Minuten Pause, bei kleinen Muskeln reicht eine gute Minute.')}</p>
        <p class="bal-src">${$t('Quellen: ACSM 2026 (Med Sci Sports Exerc)\u2003Pelland et al. 2024 (SportRxiv)\u2003Remmert et al. 2025 (SportRxiv)\u2003Ramos-Campo et al. 2024 (J Strength Cond Res)\u2003Haugen et al. 2023 (BMC Sports Sci Med Rehabil)\u2003Singer et al. 2024 (Front Sports Act Living)\u2003Iversen et al. 2021 (Sports Med)')}</p></div>
    </details>`;
  /** Je Workout ein Klappfeld; das erste ist offen */
  const workoutsHTML = (list) => list.map((t, i) => {
    const groups = groupInfo(t.items);
    const facts = [t.items.length === 1 ? $t('1 Übung') : $t`${t.items.length} Übungen`, fmtEstimate(templateMinutes(t))];
    return `<details class="card ob-wo" ${i ? '' : 'open'}>
      <summary>${fresh && t.days.length ? `<span class="ob-day">${t.days.map((d) => WEEKDAYS_SHORT[d]).join(', ')}</span>` : ''}
        <span class="grow"><span class="row-title">${esc(t.name)}</span><span class="row-sub">${facts.map((x) => `<span class="nowrap">${esc(x)}</span>`).join('\u2003')}</span></span>${icon('chevronRight', 'chev')}</summary>
      <ul>${t.items.map((it, k) => `<li><span class="grow">${groups[k] ? `<span class="ss-badge">${groups[k].letter}${groups[k].pos}</span>` : ''}${esc(db.exercise(it.exerciseId).name)}</span><span class="nowrap">${esc(targetText(it))}</span></li>`).join('')}</ul>
    </details>`;
  }).join('');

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
      id: 'level', title: $t('Wie viel Erfahrung hast du mit Krafttraining?'), sub: $t('Davon hängt ab, welche Übungen und wie viele Sätze ich dir vorschlage.'),
      html: () => `<div class="list" role="radiogroup" aria-label="${$t('Erfahrung')}">${LEVELS.map((x) => opt('level', x.id, a.level === x.id, x.icon, x.name, x.sub)).join('')}</div>`,
      ok: () => !!a.level,
      save: () => db.saveSettings({ level: a.level }),
      sum: null,
    },
    {
      id: 'gear', title: $t('Womit trainierst du?'), sub: $t('Du bekommst nur Übungen, die du dort auch machen kannst.'),
      html: () => `<div class="list" role="radiogroup" aria-label="${$t('Ausstattung')}">${GEAR.map((x) => opt('gear', x.id, a.gear === x.id, x.icon, x.name, x.sub)).join('')}</div>`,
      ok: () => !!a.gear,
      save: () => db.saveSettings({ gear: a.gear }),
      sum: null,
    },
    {
      id: 'days', title: $t('Wie oft willst du pro Woche trainieren?'), sub: $t('Schaffst du alle Workouts einer Woche, wächst deine Streak. Nimm lieber etwas weniger, das du sicher schaffst.'),
      html: () => {
        const slots = fresh || !a.fixed ? [] : distribute(a.days); // beim ersten Start zeigt die uebernaechste Seite den ganzen Plan
        return `<div class="ob-nums" role="radiogroup" aria-label="${$t('Workouts pro Woche')}">${[1, 2, 3, 4, 5, 6].map((n) => `<button class="chip ${a.count === n ? 'on' : ''}" type="button" data-num="${n}" role="radio" aria-checked="${a.count === n}" aria-label="${$t`${n}-mal pro Woche`}">${n}×</button>`).join('')}</div>
          <h2 class="section-title">${$t('An welchen Tagen?')}</h2>
          <div class="seg" role="tablist" aria-label="${$t('An welchen Tagen?')}">${[[1, $t('Feste Tage')], [0, $t('Weiß ich noch nicht')]].map(([v, l]) => `<button type="button" data-fixed="${v}" class="${a.fixed === !!v ? 'on' : ''}" role="tab" aria-selected="${a.fixed === !!v}">${l}</button>`).join('')}</div>
          ${a.fixed ? `<div class="day-chips mt-12">${WEEKDAYS_SHORT.map((l, i) => `<button class="chip ${a.days.includes(i) ? 'on' : ''}" type="button" data-day="${i}" aria-pressed="${a.days.includes(i)}" aria-label="${WEEKDAYS[i]}">${l}</button>`).join('')}</div>` : ''}
          ${slots.length ? `<div class="list mt-12">${slots.map((s) => `<div class="row ob-plan"><span class="ob-day">${WEEKDAYS_SHORT[s.day]}</span><span class="grow row-title">${esc(slotName(s.ts))}</span>${s.ts.length > 1 ? '<span class="row-value">' + $t('im Wechsel') + '</span>' : ''}</div>`).join('')}</div>` : ''}
          ${a.level === 'neu' && a.count > 4 ? `<div class="info-note mt-12">${icon('info')}<span>${$t('Für den Anfang reichen zwei bis vier Workouts pro Woche.')}</span></div>` : ''}
          <p class="field-hint set-hint">${!a.fixed ? (oldDays.length && !fresh ? $t('Deine Workouts verlieren dann ihre festen Tage. Für deine Streak zählt nur noch, wie oft du trainierst.') : $t('Kein Problem: Trainier, wann es passt. Feste Tage kannst du später im Wochenplan eintragen.'))
            : !fresh && oldDays.length ? $t('Änderst du hier etwas, verteile ich deinen Wochenplan neu.') : $t('Den Plan kannst du jederzeit im Wochenplan ändern.')}</p>`;
      },
      ok: () => (a.fixed ? a.days.length > 0 : a.count > 0),
      save: async () => {
        await db.saveSettings({ weekGoal: a.count });
        const days = a.fixed ? a.days : [];
        if (!fresh && days.join() !== oldDays.join()) await savePlanDays(days); // beim ersten Start: applyStarter
      },
      sum: () => ['calendar', $t('Training##Kraft'), a.fixed ? $t`${a.count}× pro Woche: ${a.days.map((d) => WEEKDAYS_SHORT[d]).join(', ')}` : $t`${a.count}-mal pro Woche`],
    },
    {
      id: 'time', title: $t('Wie lange soll ein Workout dauern?'), sub: $t('Mit Aufwärmen und Pausen. Danach richtet sich, wie viele Übungen und Sätze in deinen Plan kommen.'),
      html: () => timeSliderHTML(a.minutes),
      ok: () => a.minutes > 0,
      save: () => db.saveSettings({ minutes: a.minutes }),
      sum: () => ['timer', $t('Dauer eines Workouts'), $t`${a.minutes} Minuten`],
    },
    fresh ? {
      id: 'plan', title: $t('Das ist dein Startplan'), sub: $t('Du kannst später jede Übung tauschen, ergänzen oder löschen.'),
      html: () => `<div class="stack-sm">${planHTML()}</div>
        <p class="field-hint set-hint">${$t('Gewichte gibt der Plan nicht vor. Fang leicht genug an, dass am Ende jedes Satzes noch etwa zwei Wiederholungen gehen würden.')}</p>`,
      ok: () => true,
      sum: () => ['dumbbell', $t('Startplan'), starterPlan(planAnswers()).map((t) => t.name).join(', ')],
    } : {
      id: 'plan', title: $t('Möchtest du einen neuen Startplan?'), sub: $t('Er richtet sich nach deinen Antworten. Deine Workouts bleiben in jedem Fall erhalten.'),
      html: () => `<div class="list" role="radiogroup" aria-label="${$t('Startplan')}">
          ${opt('plan', 'keep', a.plan === 'keep', 'check', $t('Nein, alles bleibt wie es ist'))}
          ${opt('plan', 'add', a.plan === 'add', 'plus', $t('Ja, dazulegen'), $t('Als zusätzliche Workouts, noch ohne feste Tage'))}</div>
        ${a.plan === 'add' ? `<div class="stack-sm mt-12">${planHTML()}</div>` : ''}`,
      ok: () => true,
      save: () => (a.plan === 'add' ? addStarter(planAnswers()) : null),
      sum: () => ['dumbbell', $t('Startplan'), a.plan === 'add' ? $t('Kommt zu deinen Workouts dazu') : $t('Keine Änderung')],
    },
    {
      id: 'sex', title: $t('Welcher Körper passt zu dir?'), sub: '',
      html: () => `<div class="ob-sex" role="radiogroup" aria-label="${$t('Geschlecht')}">${[['m', $t('Männlich')], ['w', $t('Weiblich')]].map(([v, l]) =>
        `<button class="card ob-body ${a.sex === v ? 'on' : ''}" type="button" data-sex="${v}" role="radio" aria-checked="${a.sex === v}">${figureSVG('front', {}, { sex: v })}<span>${l}</span></button>`).join('')}</div>
        ${TEST && a.sex === 'w' && !cycleOn() ? `<div class="list mt-12"><button class="row ob-opt ${a.cycle ? 'on' : ''}" type="button" data-cycle aria-pressed="${a.cycle}"><span class="icon-disc sm">${icon('drop')}</span>
          <span class="grow"><span class="row-title">${$t('Zyklus mitverfolgen')}</span><span class="row-sub">${$t('Mit Empfehlungen fürs Training. Einrichten geht danach auf Start.')}</span></span><span class="ob-tick" aria-hidden="true">${a.cycle ? icon('check') : ''}</span></button></div>` : ''}`,
      ok: () => !!a.sex,
      save: () => db.saveSettings({ sex: a.sex, ...(a.sex === 'w' && a.cycle && !cycleOn() ? { cycle: { ...(db.state.settings.cycle || {}), pending: true } } : {}) }),
      sum: () => ['body', $t('Körper'), a.sex === 'w' ? $t('Weiblich') : $t('Männlich')],
    },
    {
      id: 'sport', title: $t('Hast du einen Hauptsport?'), sub: $t('Er belastet deine Muskeln mit. Ich rechne ihn bei der Erholung ein.'),
      html: () => {
        const own = !fresh && a.sport.startsWith('c:') && sport() ? sport().name : '';
        const chosen = a.sport && a.sport !== 'none';
        return `<div class="list">${opt('sport', 'none', a.sport === 'none', 'close', $t('Nein, nur Krafttraining'))}</div>
          <div class="ob-sports mt-12" role="radiogroup" aria-label="${$t('Sportart')}">
            ${SPORT_PRESETS.map((p) => sportBtn(`p:${p.id}`, p.icon, p.name)).join('')}
            ${own ? sportBtn(a.sport, sport().icon || 'sp_eigene', own) : ''}
          </div>
          <div class="list mt-12"><button class="row add-row ob-own-add ${a.sport === 'own' ? 'on' : ''}" type="button" data-sport-key="own" aria-pressed="${a.sport === 'own'}">${icon('plus')}<span class="grow">${$t('Eigenen Sport eintragen')}</span>${a.sport === 'own' ? `<span class="ob-tick" aria-hidden="true">${icon('check')}</span>` : ''}</button></div>
          ${a.sport === 'own' ? `<div class="card ob-own"><input class="input" id="ob-own" type="text" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="${$t('Name deiner Sportart')}" aria-label="${$t('Name deiner Sportart')}" value="${esc(a.ownName)}">
            <div class="icon-pick" role="radiogroup" aria-label="${$t('Bild')}">${SPORT_ICONS.map((ic) => `<button type="button" class="ip ${ic === a.ownIcon ? 'on' : ''}" data-own-ic="${ic}" role="radio" aria-checked="${ic === a.ownIcon}" aria-label="${esc((SPORT_PRESETS.find((p) => p.icon === ic) || {}).name || $t('Allgemein'))}">${icon(ic)}</button>`).join('')}</div>
            <p class="field-hint">${$t('Welche Muskeln sie fordert, trägst du später unter „Hauptsport“ ein.')}</p></div>` : ''}
          ${chosen && !hadSlots ? `<h2 class="section-title">${$t('Feste Trainingstage?')}</h2>
            <div class="day-chips">${WEEKDAYS_SHORT.map((l, i) => `<button class="chip ${a.sportDays.includes(i) ? 'on' : ''}" type="button" data-sday="${i}" aria-pressed="${a.sportDays.includes(i)}" aria-label="${WEEKDAYS[i]}">${l}</button>`).join('')}</div>
            ${a.sportDays.length ? `<div class="slot-edit mt-12"><span class="tfield"><input class="input" type="time" id="ob-from" value="${a.from}" aria-label="${$t('Beginn')}"></span><span class="dash">–</span><span class="tfield"><input class="input" type="time" id="ob-to" value="${a.to}" aria-label="${$t('Ende')}"></span></div>` : ''}
            <p class="field-hint set-hint">${$t('Optional. An diesen Tagen frage ich dich auf Start, ob du da warst.')}</p>` : ''}`;
      },
      ok: () => !!a.sport && (a.sport !== 'own' || !!a.ownName.trim()),
      save: async () => {
        if (a.sport === 'none') { await db.saveSettings({ sport: null, sportMore: [] }); return; }
        if (a.sport === 'own') await addCustomSport({ name: a.ownName.trim(), icon: a.ownIcon });
        else if (!sport() || a.sport !== sportKey()) await chooseSport(a.sport);
        if (!hadSlots && a.sportDays.length) await addSlots(a.sportDays.map((day) => ({ day, start: a.from, end: a.to })));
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
      id: 'weight', title: $t('Möchtest du dein Gewicht verfolgen?'), sub: $t('Dann bekommst du auf Start eine Kachel mit Verlauf, 7-Tage-Mittel und Zielgewicht.'),
      html: () => `<div class="list" role="radiogroup" aria-label="${$t('Körpergewicht')}">${opt('track', '1', a.track === true, 'scale', $t('Ja, gerne'), a.goals.includes('abnehmen') ? $t('Passt zu deinem Ziel') : '')}${opt('track', '0', a.track === false, 'close', $t('Nein, lieber nicht'))}</div>

        ${a.track ? `<h2 class="section-title">${$t('Dein Gewicht heute')}</h2>
          <div class="input-unit"><input class="input" id="ob-kg" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="${latest() ? esc(wInput(latest().kg)) : $t('Optional')}" value="${esc(a.kg)}" aria-label="${$t`Gewicht in ${wu()}`}"><span>${wu()}</span></div>
          <p class="bw-hint" id="ob-kg-hint" aria-live="polite"></p>` : ''}`,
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
      id: 'look', title: $t('Wie soll die App aussehen?'), sub: $t('Tippe einfach durch, du siehst es sofort.'),
      html: () => `<div class="seg" role="tablist" aria-label="${$t('Hell oder dunkel')}">${THEMES.map(([v, l]) => `<button type="button" data-look="${v}" class="${db.state.settings.theme === v ? 'on' : ''}" role="tab" aria-selected="${db.state.settings.theme === v}">${l}</button>`).join('')}</div>
        <h2 class="section-title">${$t('Hauptfarbe')}</h2>
        <div class="card set-card"><div class="accent-row ob-accents" role="radiogroup" aria-label="${$t('Hauptfarbe')}">${ACCENTS.map(([c, l]) => `<button type="button" class="accent-sw ${c === chosenAccent() ? 'on' : ''}" data-ob-accent="${c}" role="radio" aria-checked="${c === chosenAccent()}" aria-label="${l}" style="--sw:${c}"></button>`).join('')}</div></div>
        <div class="ob-preview">${sloth('lift', { quotes: 'motivate' })}</div>`,
      ok: () => true,
      sum: null,
    },
  ].filter((q) => q.id !== 'sport' || sportOn());
  const sportBtn = (key, ic, name) => `<button class="card ob-sport ${a.sport === key ? 'on' : ''}" type="button" data-sport-key="${esc(key)}" role="radio" aria-checked="${a.sport === key}">${icon(ic)}<span>${esc(name)}</span></button>`;
  const LAST = QUESTIONS.length + 1; // 0: Begruessung, 1 … n: Fragen, LAST: Uebersicht

  // ---------- Zeichnen ----------
  function welcomeHTML() {
    return `${fresh ? `<div class="seg ob-lang" role="group" aria-label="${$t('Sprache')}">${[['de', 'Deutsch'], ['en', 'English']].map(([v, l]) => `<button type="button" data-lang="${v}" class="${lang === v ? 'on' : ''}" aria-pressed="${lang === v}">${l}</button>`).join('')}</div>` : ''}<div class="ob-hero">
        ${sloth('lift', { cls: 'ob-sloth', quotes: 'motivate' })}
        <h1 class="title-xl">${fresh ? $t('Schön, dass du da bist!') : $t('Alles neu einstellen?')}</h1>
        <p class="ob-lead">${fresh ? $t('Mit ein paar kurzen Fragen passe ich die App für dich an.') : $t('Deine bisherigen Antworten sind schon ausgewählt. Ändere, was nicht mehr passt.')}</p>
      </div>
      <div class="stack-sm">

        ${fresh ? `<div class="info-note">${icon('lock')}<span>${$t('Deine Antworten bleiben auf diesem Gerät. Die App sendet nichts ins Internet.')}</span></div>` : ''}
      </div>
      <div class="ob-foot">
        <button class="btn" type="button" data-next>${$t('Los geht’s')}</button>
        ${fresh ? `<div class="btn-row"><label class="btn btn-text" for="ob-import">${$t('Backup einspielen')}</label><button class="btn btn-text" type="button" data-leave>${$t('Ohne Fragen starten')}</button></div>
        <input class="file-input" type="file" id="ob-import" accept="application/json,.json">` : '<button class="btn btn-text" type="button" data-leave>' + $t('Abbrechen') + '</button>'}
      </div>`;
  }

  function questionHTML(q) {
    return `<header class="ob-head">
        <button class="icon-btn" type="button" data-prev aria-label="${$t('Vorherige Frage')}">${icon('chevronLeft')}</button>
        <div class="ob-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${QUESTIONS.length}" aria-valuenow="${step}" aria-label="${$t`Frage ${step} von ${QUESTIONS.length}`}"><i style="width:${(step / QUESTIONS.length) * 100}%"></i></div>
        <button class="ob-skip" type="button" data-skip>${$t('Überspringen')}</button>
      </header>
      <h1 class="ob-title" tabindex="-1">${esc(q.title)}</h1>
      ${q.sub ? `<p class="ob-sub">${esc(q.sub)}</p>` : '<div class="ob-sub"></div>'}
      <div class="ob-body-area" id="ob-q">${q.html()}</div>
      <div class="ob-foot"><button class="btn" type="button" data-next ${q.ok() ? '' : 'disabled'}>${$t('Weiter')}</button></div>`;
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
    root.innerHTML = `<div class="ob-page ${dir > 0 ? 'ob-in' : dir < 0 ? 'ob-in-back' : ''}">${step === 0 ? welcomeHTML() : step === LAST ? doneHTML() : questionHTML(q)}</div>`;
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
    if (!fresh) return;
    // Alles uebersprungen: der einfache Plan aus dem Seed bleibt. Tage nur, wenn man sie gewaehlt oder gesehen hat
    if (['goals', 'level', 'gear', 'days', 'time', 'plan'].some((id) => touched.has(id))) {
      await applyStarter(planAnswers(), a.fixed && (touched.has('days') || touched.has('plan')));
    }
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
    } catch (err) {
      await confirmSheet({ title: $t('Import nicht möglich'), message: err.message, confirm: 'OK', cancel: null });
    }
  }

  const go = (dir) => { step = Math.max(0, Math.min(LAST, step + dir)); draw(dir); };
  const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]).sort((x, y) => x - y);

  draw();
  const offs = [
    on(root, 'click', '[data-next]', () => {
      const q = QUESTIONS[step - 1];
      const err = q && q.check ? q.check() : '';
      if (err) {
        const hint = root.querySelector('#ob-kg-hint');
        hint.textContent = err; hint.classList.add('err');
        root.querySelector('#ob-kg').focus();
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
    on(root, 'click', '[data-leave]', () => { if (fresh) finish(false); else goBack('#/einstellungen'); }),
    on(root, 'click', '[data-finish]', (e, b) => finish(b.dataset.finish === 'tour')),
    on(root, 'change', '#ob-import', (e, inp) => importFile(inp)),

    on(root, 'click', '[data-goal]', (e, b) => {
      const v = b.dataset.goal;
      a.goals = a.goals.includes(v) ? a.goals.filter((x) => x !== v) : [...a.goals, v];

      redraw();
    }),
    on(root, 'click', '[data-level]', (e, b) => { a.level = b.dataset.level; redraw(); }),
    on(root, 'click', '[data-gear]', (e, b) => { a.gear = b.dataset.gear; redraw(); }),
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
    on(root, 'input', '#ob-kg', (e, inp) => { a.kg = inp.value; const h = root.querySelector('#ob-kg-hint'); h.textContent = ''; h.classList.remove('err'); }),
    on(root, 'keydown', '#ob-kg, #ob-own', (e, inp) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } }),

    on(root, 'click', '[data-look]', async (e, b) => { applyTheme(b.dataset.look); await db.saveSettings({ theme: b.dataset.look }); redraw(); }),
    on(root, 'click', '[data-ob-accent]', (e, b) => { saveAccent(b.dataset.obAccent); redraw(); }),
  ];
  return () => offs.forEach((f) => f());
}
