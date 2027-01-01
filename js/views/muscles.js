// Seite „Muskeln“ mit drei Ansichten:
// - Woche: Saetze je Muskel, KW blaettern per Wischen oder Pfeil
// - Erholung: wer ist noch muede? Dazu das naechste Training im Hauptsport und ob die Muskeln, die es
//   beansprucht, bis dahin erholt sind
// - Balance: welche Muskeln kommen zu kurz (components/balance-section.js)
// Von Start aus (#/muskeln) oeffnet sie mit der dort gewaehlten Ansicht, aus der Statistik (#/muskelbalance)
// und vom Wochenplan (#/muskelbalance/plan) mit der Balance. Die Balance ist in Erprobung (balanceOn in lib/trial.js).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { bodyMapHTML, weekClasses, weekLevel, legendWeek, legendRecovery, recharge, growFigures } from '../components/body-map.js';
import { bodyModeSeg, getBodyMode, setBodyMode } from '../components/body-card.js';
import { balanceSection, bindBalance } from '../components/balance-section.js';
import { weekSets, recovery, recoveryClasses, RECOVERY_LABEL } from '../lib/muscle-load.js';
import { MUSCLES, MUSCLE, muscleName } from '../data/muscles.js';
import { isoWeek, startOfWeek, addDays, fmtDayMonthShort, fmtNum, fmtHours, fmtSpan } from '../lib/format.js';
import { showTip } from '../components/tip.js';
import { sport, sports, sportOf, nextSlot, dayLabel, sportLoad, defaultMin, sportIcon, slotMuscles, nextText } from '../lib/sport.js';
import { on, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import { pager } from '../lib/pager.js';
import { balanceOn, systemOn } from '../lib/trial.js';

const remembered = {}; // je Adresse { mode, week, range }: beim Zurueckkehren (z. B. vom Muskel-Detail) dasselbe zeigen
let lastRange = '4';   // Zeitraum der Balance, bleibt beim Hin- und Herwechseln erhalten
let showNote = false;  // Erklaerung der effektiven Saetze aufgeklappt

/** Erklaerung hinter dem i bei „Effektive Sätze“: was zaehlt, und ob der Hauptsport mitzaehlt */
function weekNote() {
  let t = $t('Hauptmuskel zählt 1 Satz, Nebenmuskel 0,5 – ohne Aufwärmsätze. Sprung- und Explosivsätze zählen nur für die Erholung.');
  sports().forEach((sp) => {
    if (sp.countWeek) t += $t` ${esc(sp.name)} zählt mit: je Training etwa ${esc(fmtNum(sportLoad(defaultMin(sp), sp), 1))} Sätze für die Hauptmuskeln.`;
    else t += $t` ${esc(sp.name)} zählt nur für die Erholung.`;
  });
  return `<div class="info-fold ${showNote ? 'open' : ''}" id="week-note" ${showNote ? '' : 'inert'}><div class="info-fold-in"><p class="field-hint">${t}</p></div></div>`;
}

/** Erholung: naechstes Training im Hauptsport und ob seine Hauptmuskeln bis dahin erholt sind */
function sportPlanHTML(rec) {
  if (!sport()) return '';
  const now = new Date();
  const n = nextSlot(now);
  const sp = n ? sportOf(n.slot) : sport();
  // Muskeln der naechsten Einheit (eigene oder die des Sports)
  const pri = slotMuscles(n ? n.slot : null, sp).primary.filter((id) => MUSCLE[id]);
  let when = $t('Noch keine Trainingszeit'), msg = $t('Trag deine Trainingszeiten ein, dann siehst du hier, ob deine Muskeln bis dahin erholt sind.');
  if (n) {
    const hrs = Math.max(0, (n.startAt - now) / 36e5);
    const late = pri.filter((id) => rec[id] && (rec[id].status === 'tired' || rec[id].status === 'almost') && rec[id].recoveredInH > hrs);
    const unit = (n.slot && (n.slot.name || '').trim()) || '';
    when = `${dayLabel(n.startAt, now)}, ${fmtSpan(n.start, n.end)}${unit ? `\u2003${unit}` : ''}`;
    msg = !pri.length ? $t('Wähle unter „Hauptsport“, welche Muskeln es beansprucht.')
      : late.length ? $t`Bis dahin noch nicht erholt: ${late.map(muscleName).join(', ')}.`
      : $t`${pri.map(muscleName).join(', ')}: bis dahin erholt.`;
  }
  return `<a class="card card-tap sport-plan mt-12" href="#/sport" data-zoom="sport">
      <span class="icon-disc sport">${icon(sportIcon(sp))}</span>
      <span class="grow"><span class="sp-k">${esc(sp.name)}\u2003${nextText(n ? n.slot.event : null)}</span>
        <span class="row-title">${esc(when)}</span><span class="row-sub">${esc(msg)}</span></span>${icon('chevronRight', 'chev')}
    </a>`;
}

export function render(root, params = {}, { isBack } = {}) {
  root.classList.add('has-topbar');
  const from = params.range ? (params.range === 'plan' ? 'plan' : 'balance') : 'start';
  const st = isBack && remembered[from] ? remembered[from] : {
    mode: from === 'start' ? getBodyMode() : 'balance',
    week: startOfWeek(new Date()),
    range: from === 'plan' ? 'plan' : lastRange,
  };
  remembered[from] = st;
  let { mode, week } = st;
  if (mode === 'balance' && !balanceOn()) mode = 'week';
  let bal = null; // gezeigte Auswertung der Balance
  const isCurrent = () => week.getTime() === startOfWeek(new Date()).getTime();

  let hideTip = null;

  const row = (m, cls, value, sub = '') => `<button class="row muscle-row" data-muscle="${m.id}">
      <span class="dot ${cls || ''}"></span>
      <span class="grow"><span class="row-title">${esc(m.name)}</span>${sub ? `<span class="row-sub" style="display:block">${sub}</span>` : ''}</span>
      <span class="row-value">${value}</span>${icon('chevronRight', 'chev')}</button>`;

  const head = () => `${topbar({ title: $t('Muskeln'), back: from === 'plan' ? '#/wochenplan' : from === 'balance' ? '#/statistik' : '#/start' })}
      ${bodyModeSeg(mode, { big: true, balance: balanceOn() && !systemOn() })}`;

  const draw = () => {
    Object.assign(st, { mode, week });
    if (mode === 'balance') {
      const { html, res } = balanceSection(st.range);
      bal = res;
      root.innerHTML = `${head()}${html}`;
      if (res.enough && !hideTip) hideTip = showTip('balance'); // nur einmal: Das Merken zeichnet die Seite neu
      return;
    }
    let classes, rows, rec;
    if (mode === 'week') {
      const sets = weekSets(week);
      classes = weekClasses(sets);
      rows = MUSCLES.map((m) => ({ m, v: sets[m.id] || 0 }))
        .sort((a, b) => b.v - a.v || a.m.name.localeCompare(b.m.name))
        .map(({ m, v }) => row(m, weekLevel(v), v ? `${fmtNum(v, 1)} ${v === 1 ? $t('Satz##Anzahl') : $t('Sätze##Anzahl')}` : '–'));
    } else {
      rec = recovery(new Date());
      classes = recoveryClasses(rec);
      rows = MUSCLES.map((m) => ({ m, r: rec[m.id] }))
        .sort((a, b) => b.r.fatigue - a.r.fatigue || a.m.name.localeCompare(b.m.name))
        .map(({ m, r }) => row(m, classes[m.id], RECOVERY_LABEL[r.status],
          (r.status === 'tired' || r.status === 'almost') ? $t`erholt in ca. ${fmtHours(r.recoveredInH)}` : ''));
    }
    const end = addDays(week, 6);
    root.innerHTML = `
      ${head()}
      ${mode === 'week' ? `
        <div class="week-nav mt-12">
          <button class="icon-btn" data-week="-1" aria-label="${$t('Vorherige Woche')}">${icon('chevronLeft')}</button>
          <div class="label"><strong>${isCurrent() ? $t`KW ${isoWeek(week).week}\u2003diese Woche` : $t`KW ${isoWeek(week).week}`}</strong>
            <span>${fmtDayMonthShort(week)} – ${fmtDayMonthShort(end)}</span></div>
          <button class="icon-btn" data-week="1" ${isCurrent() ? 'disabled' : ''} aria-label="${$t('Nächste Woche')}">${icon('chevronRight')}</button>
        </div>` : '<div class="mt-12"></div>'}
      <div class="card body-big${mode === 'week' ? ' pageable' : ''}" data-zoom-hero="muskeln">
        ${bodyMapHTML({ classes, cls: 'tappable', hit: true })}
        <div class="mt-12">${mode === 'week' ? legendWeek() : legendRecovery()}</div>
      </div>
      ${mode === 'recovery' ? `${sportPlanHTML(rec)}<div class="info-note mt-12">${icon('info')}<span>${$t('Richtwert typischer Erholungszeit: dein Körpergefühl geht vor.')}</span></div>` : ''}
      ${mode === 'week' ? `<h2 class="section-title">${$t('Effektive Sätze')}<button class="info-btn near ${showNote ? 'on' : ''}" type="button" data-week-note aria-expanded="${showNote}" aria-controls="week-note"
        aria-label="${$t`Erklärung zu ${$t('Effektive Sätze')}`}">${icon('info')}</button></h2>${weekNote()}` : `<h2 class="section-title">${$t('Status')}</h2>`}
      <div class="list muscle-list">${rows.join('')}</div>
      ${systemOn() ? `<div class="list wp-check mt-24"><a class="row" href="#/muskelbalance" data-zoom="balance"><span class="pbox" aria-hidden="true">${icon('scale')}</span><span class="grow"><span class="row-title">${$t('Muskelbalance')}</span><span class="row-sub">${$t('Was du verbessern kannst')}</span></span>${icon('chevronRight', 'chev')}</a></div>` : ''}`;
  };

  draw();
  if (!isBack && mode === 'recovery') recharge(root); // erholte Muskeln laden sich auf (nur beim Oeffnen)

  // Wochen blaettern: die Figur folgt dem Finger, Pfeile gleiten genauso
  const pg = pager(root, {
    el: () => (mode === 'week' ? root.querySelector('.body-big') : null),
    canGo: (dir) => dir < 0 || !isCurrent(),
    go: (dir) => { week = addDays(week, 7 * dir); draw(); },
    also: () => [root.querySelector('.week-nav .label'), root.querySelector('.muscle-list')],
  });

  const offs = [
    on(root, 'click', '[data-bodymode]', (e, b) => {
      mode = b.dataset.bodymode;
      if (mode !== 'balance') setBodyMode(mode); // Start kennt nur Woche und Erholung
      growFigures(root, draw);
      if (mode === 'recovery') recharge(root);
    }),
    ...bindBalance(root, {
      res: () => bal,
      setRange: (r) => { st.range = r; if (r !== 'plan') lastRange = r; draw(); },
      draw,
    }),
    on(root, 'click', '[data-week-note]', (e, b) => {
      showNote = !showNote;
      b.classList.toggle('on', showNote);
      b.setAttribute('aria-expanded', showNote);
      const fold = root.querySelector('#week-note');
      fold.classList.toggle('open', showNote);
      fold.inert = !showNote;
    }),
    on(root, 'click', '[data-week]', (e, b) => pg.slide(Number(b.dataset.week))),
    on(root, 'click', '[data-muscle]', (e, b) => navigate('#/muskel/' + b.dataset.muscle)),
    db.subscribe(draw),
  ];
  return () => { offs.forEach((f) => f()); pg.destroy(); if (hideTip) hideTip(); };
}
