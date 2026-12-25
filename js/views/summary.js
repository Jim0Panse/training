// Zusammenfassung nach „Beenden“: soll belohnen und in zehn Sekunden gelesen sein.
// Dauer, Arbeitssaetze, Volumen (mit kleiner Marke „±x %“ gegenueber dem letzten Mal derselben Vorlage),
// neue Rekorde (nur wenn es welche gibt), Mini-Figur der trainierten Muskeln, Uebungen.
// Beim 10., 25., 50. und 100. Workout steht oben eine kleine Karte „Dein 50. Workout“.
// Beim allerersten legt sich vorher einmal die Feier darueber (components/first-workout.js); eine Karte oeffnet sie wieder.
// Direkt nach dem Beenden (markFresh) zaehlen die Kennzahlen hoch und die Rekorde blitzen golden auf.
// Der Pfeil oben links oeffnet das Workout wieder (lib/workout.js, reopenWorkout), solange kein anderes laeuft.
// Unter den Kennzahlen liegt das bewegte Gewicht als Stapel aus Faultieren (components/pile.js); frisch purzelt er hinein.
// Ging ein Gewicht mit Zeitkapsel (lib/capsules.js), oeffnet das Faultier zuerst den Umschlag; danach bleibt eine Karte.
// „Teilen“ macht daraus ein Bild (components/share-sheet.js).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { bodyMapHTML } from '../components/body-map.js';
import { sloth } from '../components/sloth.js';
import { pressSloth, readySloth } from '../components/sloth-motion.js';
import { openShareSheet } from '../components/share-sheet.js';
import { pileCardHTML, mountPile } from '../components/pile.js';
import { thingFor, thingsFor } from '../lib/compare.js';
import { cheerFirstWorkout, isFirstWorkout, shouldCheer } from '../components/first-workout.js';
import { sessionVolume, sessionWorkSets, sessionDuration, sessionRecords, setLabel, fmtSec, RECORD_LABEL, doneWorkSets } from '../lib/stats.js';
import { sessionMuscleSets } from '../lib/muscle-load.js';
import { canReopen, reopenWorkout, IDLE_MS } from '../lib/workout.js';
import { countUp } from '../lib/roll.js';
import { fmtDuration, fmtVolume, fmtInt, fmtKg, fmtW, fmtNum, wu, fmtPct, PCT, fmtDateShort, fmtTimeOf, fmtDayMonthShort } from '../lib/format.js';
import { esc, on, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { dueIn, openedIn, capsule, goalText } from '../lib/capsules.js';
import { playCapsule, playCapsules } from '../components/capsule.js';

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

// Meilensteine: Beim 10., 25., 50. und 100. Workout zeigt die Zusammenfassung eine eigene kleine Karte
const MILESTONES = [10, 25, 50, 100];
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

export function render(root, { id }) {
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
  if (prev) {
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

  const things = thingsFor(volume);
  let thing = thingFor(s, volume);
  const milestone = milestoneOf(s);
  const reopen = canReopen(s);
  const lastDone = s.autoEnded && s.endedAt ? fmtTimeOf(new Date(s.endedAt)) : '';
  root.innerHTML = `
    <header class="topbar">${reopen
      ? `<button class="icon-btn" type="button" data-reopen aria-label="${$t('Zurück ins Workout – es läuft weiter')}">${icon('chevronLeft')}</button>`
      : '<span></span>'}<h1 class="topbar-title">${$t('Zusammenfassung')}</h1><div class="topbar-right"></div></header>
    ${s.autoEnded ? `<div class="info-note sum-auto mb-12">${icon('clock')}<span><strong>${$t('Vergessen zu beenden?')}</strong> ${$t`Nach ${Math.round(IDLE_MS / 3600e3)} Stunden ohne Aktion hat das Workout beim letzten abgehakten Satz um ${esc(lastDone)} geendet.${reopen ? $t(' Mit dem Pfeil oben links geht es weiter.') : ''}`}</span></div>` : ''}
    <section class="sum-hero sum-in" style="--i:0">
      ${sloth('lift', { cls: 'sloth-hero' })}
      <h2 class="title-lg">${$t('Workout beendet')}</h2>
      <p class="subtitle">${esc(s.name)}\u2003${esc(fmtDateShort(start))}, ${esc(fmtTimeOf(start))}</p>
    </section>
    ${milestone ? `<section class="card milestone sum-in" style="--i:1"><span class="ms-num" aria-hidden="true">${milestone}</span><strong>${$t`Dein ${milestone}. Workout`}</strong></section>` : ''}
    ${isFirstWorkout(s) && sets ? `<button class="card milestone ms-first sum-in" style="--i:1" type="button" data-first><span class="ms-num" aria-hidden="true">1</span><span class="grow"><strong>${$t('Dein erstes Workout')}</strong><small>${$t('Was jetzt alles möglich ist')}</small></span>${icon('chevronRight', 'chev')}</button>` : ''}
    <div data-capsules class="sum-in" style="--i:1">${capsuleCards(s)}</div>
    <div class="stat-row sum-in" style="--i:1">
      <div class="card stat-mini"><div class="v" data-count="dur">${esc(fmtDuration(dur))}</div><div class="l">${$t('Dauer')}</div></div>
      <div class="card stat-mini"><div class="v" data-count="sets">${sets}</div><div class="l">${$t('Arbeitssätze')}</div>${setBadge}</div>
      <div class="card stat-mini"><div class="v" data-count="vol">${esc(fmtVolume(volume))}</div><div class="l">${$t('Volumen')}</div>${volBadge}</div>
    </div>
    ${volume > 0 ? `<section class="card pile sum-in" style="--i:2" data-pile>${pileCardHTML(s, volume, thing, { change: things.length > 1 })}</section>` : ''}

    ${recs.length ? `<h2 class="section-title sum-in" style="--i:2">${$t('Neue Rekorde')} <span class="count">${recs.length}</span></h2>
    <div class="list sum-in" style="--i:2">${recs.map((r, i) => {
      const ex = db.exercise(r.exerciseId);
      return `<div class="row rec-row" style="--r:${i}"><span class="icon-disc gold">${icon('trophy')}</span>
        <span class="grow"><span class="row-title">${esc(ex ? ex.name : '–')}</span><span class="row-sub">${esc(RECORD_LABEL[r.type] || '')}</span></span>
        <span class="row-value"><strong>${esc(recordValue(r, ex))}</strong><small>${esc(recordPrev(r, ex))}</small></span></div>`;
    }).join('')}</div>` : ''}

    <h2 class="section-title sum-in" style="--i:3">${$t('Trainierte Muskeln')}</h2>
    <div class="card sum-in" style="--i:3">${bodyMapHTML({ classes, cls: 'small' })}</div>

    <h2 class="section-title sum-in" style="--i:4">${$t('Übungen')}</h2>
    <div class="list sum-in" style="--i:4">${s.items.map((it) => {
      const ex = db.exercise(it.exerciseId);
      const done = it.sets.filter((x) => x.done);
      const work = doneWorkSets(it).length;
      return `<div class="row"><span class="grow"><span class="row-title">${esc(ex ? ex.name : '–')}</span>
        <span class="row-sub sets-line">${done.map((x) => `${x.type === 'warmup' ? $t('A: ##Aufwärmsatz') : ''}${esc(ex ? setLabel(x, ex) : '')}`).join('\u2003')}</span></span>
        <span class="row-value">${work} ${work === 1 ? $t('Satz##Anzahl') : $t('Sätze##Anzahl')}</span></div>`;
    }).join('')}</div>
    ${s.note ? `<div class="info-note mt-12">${icon('note')}<span>${esc(s.note)}</span></div>` : ''}
    <div class="sticky-actions btn-row">
      ${sets ? `<button class="btn btn-card" type="button" data-share>${$t`${icon('share')}Teilen`}</button>` : ''}
      <button class="btn" type="button" data-done>${$t`${icon('check')}Fertig`}</button>
    </div>`;

  // Stapel: frisch purzelt er hinein, sobald die Kennzahlen gezaehlt haben; sonst liegt er schon da
  const pileCard = root.querySelector('[data-pile]');
  const heap = pileCard && mountPile(pileCard, s, volume);
  let heapWait = 0;
  if (heap && !isFresh) heap.show(thing, false);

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
    countUp($('dur'), dur, (v) => fmtDuration(v), opt);
    countUp($('sets'), sets, (v) => String(Math.round(v)), opt);
    countUp($('vol'), volume, (v) => fmtVolume(Math.round(v)), opt);
    if (heap) heapWait = setTimeout(() => heap.show(thing, true), 700);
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
    on(root, 'click', '[data-share]', () => openShareSheet(s, { thing })),
    on(root, 'click', '[data-pile-next]', () => { clearTimeout(heapWait); thing = things[(things.indexOf(thing) + 1) % things.length]; heap.show(thing, true); }),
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
    clearTimeout(heapWait);
    clearTimeout(heroWait);
    if (heap) heap.stop();
    root.classList.remove('sum-fresh');
  };
}
