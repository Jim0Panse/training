// Zusammenfassung nach „Beenden“: soll belohnen und in zehn Sekunden gelesen sein.
// Dauer, Arbeitssaetze und Volumen nebeneinander; das Volumen mit der Marke „±x %“ gegenueber dem letzten Mal derselben
// Vorlage und umgerechnet in Faultiere, Kleinwagen oder Blauwale, jedes Mal in etwas anderes (components/volume-card.js),
// neue Rekorde (nur wenn es welche gibt), Mini-Figur der trainierten Muskeln, Uebungen.
// Beim 10., 25., 50. und 100. Workout leuchtet oben eine goldene Karte „Dein 50. Workout“.
// Beim allerersten legt sich vorher einmal die Feier darueber (components/first-workout.js); eine Karte oeffnet sie wieder.
// Direkt nach dem Beenden (markFresh) zaehlen die Kennzahlen hoch und die Rekorde blitzen golden auf.
// Der Pfeil oben links oeffnet das Workout wieder (lib/workout.js, reopenWorkout), solange kein anderes laeuft.
// Ging ein Gewicht mit Zeitkapsel (lib/capsules.js), oeffnet das Faultier zuerst den Umschlag; danach bleibt eine Karte.
// Rekorde und Uebungen fuehren zur Seite der Uebung, Rekorde gleich zu ihrem Diagramm.
// Ein freies Workout laesst sich hier als Vorlage speichern (components/save-template.js).
// „Teilen“ macht daraus ein Bild (components/share-sheet.js).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { bodyMapHTML } from '../components/body-map.js';
import { sloth } from '../components/sloth.js';
import { pressSloth, readySloth } from '../components/sloth-motion.js';
import { openShareSheet } from '../components/share-sheet.js';
import { volumeCardHTML, volumeAsHTML } from '../components/volume-card.js';
import { asIndex } from '../lib/compare.js';
import { cheerFirstWorkout, isFirstWorkout, shouldCheer } from '../components/first-workout.js';
import { sessionVolume, sessionWorkSets, sessionDuration, sessionRecords, setLabel, fmtSec, RECORD_LABEL, doneWorkSets } from '../lib/stats.js';
import { sessionMuscleSets } from '../lib/muscle-load.js';
import { canReopen, reopenWorkout } from '../lib/workout.js';
import { countUp } from '../lib/roll.js';
import { fmtDuration, fmtVolume, fmtInt, fmtKg, fmtW, fmtNum, wu, fmtPct, PCT, fmtDateShort, fmtTimeOf, fmtDayMonthShort } from '../lib/format.js';
import { trial, rowArrow } from '../lib/trial.js';
import { recordsShortHTML, weekLineHTML, nextTimeHTML } from '../components/summary-short.js';
import { esc, on, toast, flash } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { dueIn, openedIn, capsule, goalText } from '../lib/capsules.js';
import { goalsReachedIn } from '../lib/ex-goal.js';
import { playCapsule, playCapsules } from '../components/capsule.js';
import { saveTemplateHTML, openSaveTemplate } from '../components/save-template.js';

/** Rekordwert lesbar: „82,5 kg“, „10 Wdh. bei 80 kg“, „1:30 min“ … */
export function recordValue(r, ex) {
  switch (r.type) {
    case 'weight': return `${ex && ex.tracking === 'zusatzgewicht_wdh' ? '+' : ''}${fmtKg(r.value)} ${wu()}`;
    case 'e1rm': return `${fmtW(r.value, 1)} ${wu()}`;
    case 'volume': return `${fmtW(r.value, 0)} ${wu()}`;
    case 'reps': return r.kg != null && r.kg > 0 ? $t`${fmtInt(r.value)} Wdh. bei ${fmtKg(r.kg)} ${wu()}` : $t`${fmtInt(r.value)} Wdh.`;
    case 'seconds': return fmtSec(r.value);
    case 'km': return `${fmtNum(r.value, 2)} km`;
    default: return fmtNum(r.value, 1);
  }
}
export function recordPrev(r, ex) {
  if (r.prev == null) return '';
  const prev = { ...r, value: r.prev };
  if (r.type === 'reps') return $t`vorher ${fmtInt(r.prev)} Wdh.`;
  return $t`vorher ${recordValue(prev, ex)}`;
}

/** Einstufung fuer die Mini-Figur (Saetze in einer Einheit) */
function sessionLevel(sets) {
  if (!sets) return '';
  if (sets >= 6) return 'l4';
  if (sets >= 4) return 'l3';
  if (sets >= 2) return 'l2';
  return 'l1';
}

// Meilensteine: Beim 10., 25., 50. und 100. Workout zeigt die Zusammenfassung eine eigene, leuchtende Karte
const MILESTONES = [10, 25, 50, 100];
/** Dauer fuer die schmale Kachel: bricht nur zwischen Stunden und Minuten um */
const durTile = (ms) => fmtDuration(ms).replace(/(\d) /g, '$1\u00a0');

/** Das wievielte abgeschlossene Workout ist s? (0, wenn es kein Meilenstein ist) */
function milestoneOf(s) {
  if (s.status !== 'done') return 0;
  const n = db.doneSessions().filter((x) => x.startedAt <= s.startedAt).length;
  return MILESTONES.includes(n) ? n : 0;
}

// Frisch beendet: Diese Zusammenfassung zeigt sich einmal mit Bewegung (Hochzaehlen, Rekorde blitzen)
let fresh = null;
export function markFresh(id) { fresh = id; }

/** Kleine Marke unter einer Kennzahl: Veraenderung zum letzten Mal */
function badge(d, text, label) {
  const tone = d > 0 ? 'up' : d < 0 ? 'down' : '';
  return `<span class="sum-badge ${tone}" aria-label="${esc(label)}">${icon(d > 0 ? 'arrowUp' : d < 0 ? 'arrowDown' : 'minus')}${esc(text)}</span>`;
}

/** Karten der Zeitkapseln: geoeffnete zum Nachlesen, noch wartende zum Oeffnen */
function capsuleCards(s) {
  const card = (c, ready) => `<button class="card milestone ms-first cap-card" type="button" data-cap-read="${esc(c.id)}"><span class="icon-disc sm">${icon(ready ? 'sealed' : 'envelope')}</span>
    <span class="grow"><strong>${ready ? $t('Ein Umschlag wartet auf dich') : $t('Deine Zeitkapsel')}</strong><small>${$t`Für ${esc(goalText(c, db.exercise(c.exerciseId)))}`}</small></span>${icon('chevronRight', 'chev')}</button>`;
  return [...dueIn(s).map((c) => card(c, true)), ...openedIn(s).map((c) => card(c, false))].join('');
}

// Aufgeklappte Uebungen: Wer von einer Uebung zurueckkommt, findet sie wieder offen
let openList = null;
const allLabel = (open) => (open ? $t('Übungen ausblenden') : $t('Alle Übungen anzeigen'));

export function render(root, { id }, { isBack } = {}) {
  root.classList.add('has-topbar');
  const s = db.session(id);
  if (!s) {
    root.innerHTML = `<header class="topbar"><span></span><h1 class="topbar-title">${$t('Zusammenfassung')}</h1><span></span></header>
      <div class="empty"><strong>${$t('Workout nicht gefunden')}</strong></div><a class="btn mt-16" href="#/start">${$t('Zur Startseite')}</a>`;
    return;
  }
  const isFresh = fresh === s.id;
  fresh = null;
  const volume = sessionVolume(s);
  const sets = sessionWorkSets(s);
  const dur = sessionDuration(s);
  const recs = sessionRecords(s).list;
  const prev = s.templateId
    ? [...db.state.sessions].reverse().find((x) => x.status === 'done' && x.id !== s.id && x.templateId === s.templateId && x.startedAt < s.startedAt)
    : null;
  const prevVol = prev ? sessionVolume(prev) : 0;
  const muscles = sessionMuscleSets(s);
  const classes = Object.fromEntries(Object.entries(muscles).map(([m, n]) => [m, sessionLevel(n)]));
  const start = new Date(s.startedAt);

  // Vergleich mit dem letzten Mal als kleine Marke: Volumen, ohne Volumen die Arbeitssaetze
  let volBadge = '', setBadge = '';
  if (prev && !s.short) { // gekuerzt (lib/shorten.js): „45 % weniger“ waere nur ein Tadel
    const when = fmtDayMonthShort(new Date(prev.startedAt));
    if (prevVol > 0 && volume > 0) {
      const d = volume / prevVol - 1;
      const r = Math.round(d * 100);
      volBadge = badge(r, r ? fmtPct(d).replace(/^[+−-]/, '') : `±0${PCT}`,
        r === 0 ? $t`Gleich viel Volumen wie beim letzten Mal (${when}: ${fmtVolume(prevVol)})` : r > 0 ? $t`${Math.abs(r)} % mehr Volumen als beim letzten Mal (${when}: ${fmtVolume(prevVol)})` : $t`${Math.abs(r)} % weniger Volumen als beim letzten Mal (${when}: ${fmtVolume(prevVol)})`);
    } else {
      const d = sets - sessionWorkSets(prev);
      setBadge = badge(d, d ? String(Math.abs(d)) : '±0', d === 0 ? $t`Gleich viele Arbeitssätze wie beim letzten Mal (${when})` : d > 0 ? $t`${Math.abs(d)} mehr Arbeitssätze als beim letzten Mal (${when})` : $t`${Math.abs(d)} weniger Arbeitssätze als beim letzten Mal (${when})`);
    }
  }

  const milestone = milestoneOf(s);
  if (!isBack) openList = null;
  const listOpen = openList === s.id;
  let asAt = asIndex(s); // welcher Vergleich gerade unter dem Volumen steht
  const reopen = canReopen(s);
  const short = trial('summary'); // in Erprobung: weniger Zeilen, dafuer Woche und naechstes Mal
  const lastDone = s.autoEnded && s.endedAt ? fmtTimeOf(new Date(s.endedAt)) : '';
  root.innerHTML = `
    <header class="topbar">${reopen
      ? `<button class="icon-btn" type="button" data-reopen aria-label="${$t('Zurück ins Workout – es läuft weiter')}">${icon('chevronLeft')}</button>`
      : '<span></span>'}<h1 class="topbar-title">${$t('Zusammenfassung')}</h1><div class="topbar-right"></div></header>
    ${s.autoEnded ? `<div class="info-note sum-auto mb-12">${icon('clock')}<span><strong>${$t('Vergessen zu beenden?')}</strong> ${s.autoEnded === 60 ? $t`Nach einer Stunde ohne Aktion hat das Workout beim letzten abgehakten Satz um ${esc(lastDone)} geendet.${reopen ? $t(' Mit dem Pfeil oben links geht es weiter.') : ''}` : $t`Nach ${s.autoEnded > 60 ? s.autoEnded / 60 : 2} Stunden ohne Aktion hat das Workout beim letzten abgehakten Satz um ${esc(lastDone)} geendet.${reopen ? $t(' Mit dem Pfeil oben links geht es weiter.') : ''}`}</span></div>` : ''}
    <section class="sum-hero sum-in" style="--i:0">
      ${sloth('lift', { cls: 'sloth-hero' })}
      <h2 class="title-lg">${$t('Workout beendet')}</h2>
      <p class="subtitle"><span data-name>${esc(s.name)}</span>\u2003${esc(fmtDateShort(start))}, ${esc(fmtTimeOf(start))}</p>
    </section>
    ${milestone ? `<div class="ms-wrap sum-in" style="--i:1"><section class="card ms-glow"><span class="ms-num" aria-hidden="true">${milestone}</span><span class="grow"><strong>${$t`Dein ${milestone}. Workout`}</strong><small>${$t('Ein Meilenstein. Stark, dass du dranbleibst!')}</small></span></section></div>` : ''}
    ${isFirstWorkout(s) && sets ? `<button class="card milestone ms-first sum-in" style="--i:1" type="button" data-first><span class="ms-num" aria-hidden="true">1</span><span class="grow"><strong>${$t('Dein erstes Workout')}</strong><small>${$t('Was jetzt alles möglich ist')}</small></span>${icon('chevronRight', 'chev')}</button>` : ''}
    ${goalsReachedIn(s).map((ex) => `<a class="card milestone ms-first sum-in" style="--i:1" href="#/uebung/${esc(ex.id)}/diagramm"><span class="icon-disc gold">${icon('trophy')}</span><span class="grow"><strong>${$t('Ziel geschafft')}</strong><small>${esc(ex.name)}\u2003${esc(goalText(ex.goal, ex).replaceAll(" ", "\u00a0"))}</small></span>${icon('chevronRight', 'chev')}</a>`).join('')}
    <div data-capsules class="sum-in" style="--i:1">${capsuleCards(s)}</div>
    <div class="sum-facts ${volume > 0 ? 'three' : ''} sum-in" style="--i:1">
      <div class="card"><span class="l">${$t('Dauer')}</span><span class="v" data-count="dur">${esc(durTile(dur))}</span></div>
      <div class="card"><span class="l">${$t('Arbeitssätze')}</span><span class="v" data-count="sets">${sets}</span>${setBadge}</div>
      ${volume > 0 ? `<button class="card" type="button" data-vol>${volumeCardHTML(volume, volBadge, asAt)}<span class="sr-only">${$t('Tippen für einen anderen Vergleich')}</span></button>` : ''}
    </div>

    ${short ? weekLineHTML(s) + recordsShortHTML(recs, { value: recordValue, prev: recordPrev, label: RECORD_LABEL }) + nextTimeHTML(s) : recs.length ? `<h2 class="section-title sum-in" style="--i:2">${$t('Neue Rekorde')} <span class="count">${recs.length}</span></h2>
    <div class="list sum-in" style="--i:2">${recs.map((r, i) => {
      const ex = db.exercise(r.exerciseId);
      return `<a class="row rec-row" href="#/uebung/${esc(r.exerciseId)}/diagramm" style="--r:${i}"><span class="icon-disc gold">${icon('trophy')}</span>
        <span class="grow"><span class="row-title">${esc(ex ? ex.name : '–')}</span><span class="row-sub">${esc(RECORD_LABEL[r.type] || '')}</span></span>
        <span class="row-value"><strong>${esc(recordValue(r, ex))}</strong><small>${esc(recordPrev(r, ex))}</small></span>${icon('chevronRight', 'chev')}</a>`;
    }).join('')}</div>` : ''}

    <h2 class="section-title sum-in" style="--i:3">${$t('Trainierte Muskeln')}</h2>
    <div class="card sum-in" style="--i:3">${bodyMapHTML({ classes, cls: 'small' })}</div>

    <div class="list sum-ex sum-in" style="--i:4">
      <button class="row" type="button" data-sum-all aria-expanded="${listOpen}" aria-controls="sum-list"><span class="grow row-title" data-sum-label>${allLabel(listOpen)}</span><span class="row-value">${s.items.length}</span>${icon('chevronDown', 'chev')}</button>
      <div class="info-fold ${listOpen ? 'open' : ''}" id="sum-list" ${listOpen ? '' : 'inert'}><div class="info-fold-in">${s.items.map((it) => {
      const ex = db.exercise(it.exerciseId);
      const done = it.sets.filter((x) => x.done);
      const work = doneWorkSets(it).length;
      const tag = ex ? 'a' : 'div';
      return `<${tag} class="row" ${ex ? `href="#/uebung/${esc(ex.id)}"` : ''}><span class="grow"><span class="row-title">${esc(ex ? ex.name : '–')}</span>
        <span class="row-sub sets-line">${done.map((x) => `${x.type === 'warmup' ? $t('A: ##Aufwärmsatz') : ''}${esc(ex ? setLabel(x, ex) : '')}`).join('\u2003')}</span></span>
        <span class="row-value">${work} ${work === 1 ? $t('Satz##Anzahl') : $t('Sätze##Anzahl')}</span>${ex ? rowArrow() : ''}</${tag}>`;
    }).join('')}</div></div></div>
    ${s.note ? `<div class="info-note mt-12">${icon('note')}<span>${esc(s.note)}</span></div>` : ''}
    <div data-tpl class="sum-in" style="--i:4">${saveTemplateHTML(s)}</div>
    <div class="sticky-actions btn-row">
      ${sets ? `<button class="btn btn-card" type="button" data-share>${$t`${icon('share')}Teilen`}</button>` : ''}
      <button class="btn" type="button" data-done>${$t`${icon('check')}Fertig`}</button>
    </div>`;

  // Das Faultier drueckt die Hantel hoch, die Sterne spritzen weg; frisch beendet erst nach den Feiern
  const hero = root.querySelector('.sloth-hero');
  readySloth(hero);
  let heroWait = isFresh ? 0 : setTimeout(() => pressSloth(hero), 350);

  // Frisch beendet: Abschnitte steigen nacheinander auf, Kennzahlen zaehlen hoch, danach blitzen die Rekorde
  const playFresh = () => {
    root.classList.add('sum-fresh');
    heroWait = setTimeout(() => pressSloth(hero), 450);
    const $ = (k) => root.querySelector(`[data-count="${k}"]`);
    const opt = { duration: 900, delay: 180 };
    countUp($('dur'), dur, durTile, opt);
    countUp($('sets'), sets, (v) => String(Math.round(v)), opt);
    countUp($('vol'), volume, (v) => fmtVolume(Math.round(v)), opt);
    setTimeout(() => root.querySelectorAll('.rec-row').forEach((r) => r.classList.add('rec-flash')), 950);
  };
  // Zuerst die Feier des ersten Workouts und faellige Zeitkapseln, danach laeuft die Bewegung der Zusammenfassung
  const due = isFresh ? dueIn(s) : [];
  if (isFresh) {
    (async () => {
      if (shouldCheer(s)) await cheerFirstWorkout(s);
      if (due.length && root.querySelector('[data-capsules]')) await playCapsules(due);
      if (root.querySelector('[data-capsules]')) playFresh();
    })();
  }

  let reopening = false;
  const offs = [
    on(root, 'click', '[data-done]', () => navigate('#/start', { replace: true })),
    on(root, 'click', '[data-share]', () => openShareSheet(s)),
    on(root, 'click', '[data-sum-all]', (e, b) => {
      const list = root.querySelector('#sum-list'), open = list.classList.toggle('open');
      list.inert = !open;
      openList = open ? s.id : null;
      b.setAttribute('aria-expanded', String(open));
      b.querySelector('[data-sum-label]').textContent = allLabel(open);
      // Das Feld steht ganz unten: mitrollen, bis die Uebungen zu sehen sind
      if (open) setTimeout(() => {
        const box = b.parentElement.getBoundingClientRect(), bar = root.querySelector('.sticky-actions').getBoundingClientRect();
        const by = Math.min(box.bottom + 12 - bar.top, box.top - 84);
        if (by > 0) window.scrollBy({ top: by, behavior: 'smooth' });
      }, 310);
    }),
    on(root, 'click', '[data-vol]', (e, b) => {
      const box = b.querySelector('[data-vol-as]');
      box.innerHTML = volumeAsHTML(volume, ++asAt);
      flash(box, 'next', 320);
    }),
    on(root, 'click', '[data-save-tpl]', async () => {
      if (!(await openSaveTemplate(s)) || !root.querySelector('[data-tpl]')) return;
      root.querySelector('[data-tpl]').innerHTML = '';
      root.querySelector('[data-name]').textContent = s.name;
    }),
    on(root, 'click', '[data-first]', () => cheerFirstWorkout(s)),
    on(root, 'click', '[data-cap-read]', (e, b) => { const c = capsule(b.dataset.capRead); if (c) playCapsule(c); }),
    db.subscribe((store) => { const box = store === 'capsules' && root.querySelector('[data-capsules]'); if (box) box.innerHTML = capsuleCards(s); }),
    on(root, 'click', '[data-reopen]', async () => {
      if (reopening) return;
      reopening = true;
      if (await reopenWorkout(s)) navigate('#/workout', { replace: true, back: true });
      else { reopening = false; toast($t('Es läuft schon ein anderes Workout')); }
    }),
  ];
  return () => {
    offs.forEach((f) => f());
    clearTimeout(heroWait);
    root.classList.remove('sum-fresh');
  };
}
