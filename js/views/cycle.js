// Seite „Zyklus“ (#/zyklus): Stand als Ring, Tagesform von heute, Empfehlung fuers Training, Kalender, bisherige Zyklen,
// das eigene Muster und was die Forschung dazu sagt. Gerechnet wird in lib/cycle.js, eingetragen ueber components/cycle-sheet.js.
// Beim ersten Mal steht hier die Einrichtung. #/zyklus/einstellungen aendert sie spaeter (renderSettings).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { sloth } from '../components/sloth.js';
import { cycleRing, ringState, cycleLines } from '../components/cycle-ring.js';
import { cycleCalendarHTML } from '../components/cycle-calendar.js';
import { energyHTML, painHTML, bindCycleInputs, openCycleDay, periodButton, askStart } from '../components/cycle-sheet.js';
import { timeSliderHTML, bindTimeSlider } from '../components/time-slider.js';
import { actionSheet, confirmSheet } from '../components/sheet.js';
import { undoBar } from '../components/undo.js';
import { shareReport } from '../lib/cycle-report.js';
import * as cy from '../lib/cycle.js';
import { todayPlan } from '../lib/plan.js';
import { rollSwap } from '../lib/roll.js';
import { dateKey, fromKey, addMonths, startOfMonth, fmtRange, fmtDayMonthShort, fmtSigned, PCT } from '../lib/format.js';
import { on, esc, toast, debounce } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';

const HOME = '#/start';
const days = (n) => (n === 1 ? $t('1 Tag') : $t`${n} Tage`);

// ---------- Einrichtung und Einstellungen ----------
const LEN = { min: cy.LEN[0], max: cy.LEN[1], step: 1, bar: 1, unit: $t('Tage'), cls: 'sm', name: $t('Zykluslänge'), label: days,
  text: (v) => (v < 24 ? $t('Eher kurz') : v > 38 ? $t('Eher lang') : $t('Im üblichen Bereich von 24 bis 38 Tagen')) };
const BLEED = { min: cy.BLEED[0], max: cy.BLEED[1], step: 1, bar: 1, unit: $t('Tage'), cls: 'sm', name: $t('Dauer der Blutung'), label: days,
  text: (v) => (v > 8 ? $t('Mehr als acht Tage solltest du abklären lassen') : $t('Im üblichen Bereich bis 8 Tage')) };

const modeHTML = (v) => `<div class="list" role="radiogroup" aria-label="${$t('Verhütung und Zyklus')}">${cy.MODES.map((m) => `<button class="row ob-opt ${v === m.id ? 'on' : ''}" type="button" data-cy-mode="${m.id}" role="radio" aria-checked="${v === m.id}">
    <span class="grow"><span class="row-title">${m.name}</span><span class="row-sub">${m.sub}</span></span><span class="ob-tick" aria-hidden="true">${v === m.id ? icon('check') : ''}</span></button>`).join('')}</div>`;
const lengthsHTML = (c) => (c.mode === 'frei' ? '' : `<h2 class="section-title">${$t('Wie lang ist dein Zyklus meistens?')}</h2>
    <div class="card" id="cy-len">${timeSliderHTML(c.len, LEN)}</div>
    <p class="field-hint set-hint">${$t('Vom ersten Tag einer Periode bis zum Tag vor der nächsten. Nur für den Anfang: Ab drei Zyklen rechnet die App mit deinen eigenen.')}</p>`)
  + `<h2 class="section-title">${$t('Wie lange dauert deine Blutung meistens?')}</h2>
    <div class="card" id="cy-bleed">${timeSliderHTML(c.bleed, BLEED)}</div>`;
const privacyHTML = () => `<div class="info-note">${icon('lock')}<span><strong>${$t('Nur für dich.')}</strong> ${$t('Deine Einträge bleiben auf diesem Gerät. Sie stehen außerdem in deinem Backup, gib die Datei also nicht weiter.')}</span></div>
    <div class="info-note">${icon('info')}<span><strong>${$t('Nicht zum Verhüten.')}</strong> ${$t('Die App weiß nicht, wann dein Eisprung ist, und ersetzt keinen ärztlichen Rat.')}</span></div>`;

/** Die Regler haengen an ihrer Karte, nicht an der Seite: Zwei an einer Wurzel kaemen sich in die Quere */
const bindLengths = (root, set) => {
  const a = root.querySelector('#cy-len'), b = root.querySelector('#cy-bleed');
  if (a) bindTimeSlider(a, (v) => set({ len: v }), LEN);
  if (b) bindTimeSlider(b, (v) => set({ bleed: v }), BLEED);
};

function renderSetup(root, done) {
  const c = { ...cy.cfg(), start: '' };
  const again = cy.hasData();
  const draw = () => {
    root.innerHTML = `${topbar({ title: $t('Zyklus'), back: HOME })}
      <section class="cy-intro">${sloth('sit', { cls: 'cy-sloth-big' })}
        <h2>${$t('Trainieren mit deinem Zyklus')}</h2>
        <p>${$t('Trag deine Periode ein und wie es dir geht. Du siehst, wann die nächste ungefähr kommt, und bekommst einen Vorschlag, wie schwer du heute trainieren kannst.')}</p></section>
      <h2 class="section-title">${$t('Nimmst du Hormone zur Verhütung?')}</h2>
      ${modeHTML(c.mode)}
      ${again ? '' : `<h2 class="section-title">${$t('Wann hat deine letzte Periode begonnen?')}</h2>
      <input class="input" type="date" id="cy-first" max="${dateKey()}" value="${c.start}" aria-label="${$t('Erster Tag der letzten Periode')}">
      <p class="field-hint set-hint">${$t('Weißt du es nicht mehr? Lass das Feld leer und trag die nächste ein.')}</p>`}
      ${lengthsHTML(c)}
      <div class="stack-sm mt-24">${privacyHTML()}</div>
      <button class="btn mt-16" type="button" data-cy-go>${$t('Los geht’s')}</button>`;
    bindLengths(root, (p) => Object.assign(c, p));
  };
  draw();
  const offs = [
    on(root, 'click', '[data-cy-mode]', (e, b) => { c.mode = b.dataset.cyMode; const y = window.scrollY; draw(); window.scrollTo(0, y); }),
    on(root, 'change', '#cy-first', (e, inp) => { c.start = inp.value; }),
    on(root, 'click', '[data-cy-go]', async () => {
      const { start, ...cfg } = c;
      if (start && start > dateKey()) { toast($t('Bitte einen Tag wählen, der passt')); return; }
      await cy.saveCfg({ ...cfg, on: true });
      if (start) await cy.startPeriod(start);
      window.scrollTo(0, 0);
      done();
    }),
  ];
  return () => offs.forEach((f) => f());
}

export function renderSettings(root) {
  root.classList.add('has-topbar');
  if (!cy.isOn()) { setTimeout(() => navigate('#/zyklus', { replace: true })); return undefined; }
  let quiet = false;
  const save = debounce(async (p) => { quiet = true; await cy.saveCfg(p); quiet = false; }, 250);
  const pend = {};
  const draw = () => {
    if (quiet) return;
    const c = cy.cfg();
    const y = window.scrollY;
    root.innerHTML = `${topbar({ title: $t('Zyklus einstellen'), back: '#/zyklus' })}
      <h2 class="section-title">${$t('Verhütung und Zyklus')}</h2>
      ${modeHTML(c.mode)}
      ${lengthsHTML(c)}
      <h2 class="section-title">${$t('Startseite')}</h2>
      <div class="card cy-toggle"><label class="grow" for="cy-tile"><span class="row-title">${$t('Auf Start anzeigen')}</span><span class="row-sub">${$t('Kachel mit Zyklustag und Tagesform')}</span></label>
        <label class="switch"><input type="checkbox" id="cy-tile" ${c.tile ? 'checked' : ''}><span></span></label></div>
      <h2 class="section-title">${$t('Daten')}</h2>
      <div class="list"><button class="row" type="button" data-cy-report><span class="icon-disc sm">${icon('share')}</span><span class="grow"><span class="row-title">${$t('Bericht für die Arztpraxis')}</span><span class="row-sub">${$t('Eine Seite als PDF, ohne deine Notizen')}</span></span>${icon('chevronRight', 'chev')}</button>
        <button class="row" type="button" data-cy-off><span class="icon-disc sm">${icon('pause')}</span><span class="grow"><span class="row-title">${$t('Zyklus ausschalten')}</span><span class="row-sub">${$t('Deine Einträge bleiben erhalten')}</span></span></button></div>
      <button class="btn btn-text danger mt-8" type="button" data-cy-wipe>${icon('trash')}${$t('Zyklusdaten löschen')}</button>
      <div class="stack-sm mt-16">${privacyHTML()}</div>`;
    window.scrollTo(0, y);
    bindLengths(root, (p) => { Object.assign(pend, p); save({ ...pend }); });
  };
  draw();
  const offs = [
    db.subscribe(draw),
    on(root, 'click', '[data-cy-mode]', (e, b) => { save.cancel(); cy.saveCfg({ ...pend, mode: b.dataset.cyMode }); }),
    on(root, 'change', '#cy-tile', async (e, inp) => { quiet = true; await cy.saveCfg({ tile: inp.checked }); quiet = false; }),
    on(root, 'click', '[data-cy-report]', report),
    on(root, 'click', '[data-cy-off]', async () => {
      const before = db.state.settings.cycle;
      offs.shift()(); // nicht noch einmal zeichnen, die Seite geht gleich
      await cy.saveCfg({ on: false });
      navigate(HOME);
      undoBar($t('Zyklus ausgeschaltet'), () => db.saveSettings({ cycle: before }));
    }),
    on(root, 'click', '[data-cy-wipe]', async () => {
      const ok = await confirmSheet({ title: $t('Zyklusdaten löschen?'), message: $t('Alle Perioden und Einträge zur Tagesform werden gelöscht. Deine Workouts bleiben.'), confirm: $t('Löschen'), danger: true });
      if (!ok) return;
      offs.shift()();
      const restore = await cy.deleteAll();
      navigate(HOME);
      undoBar($t('Zyklusdaten gelöscht'), restore);
    }),
  ];
  return () => { save.flush({ ...pend }); offs.forEach((f) => f()); };
}

async function report() {
  const r = await shareReport();
  if (!r.cancelled) toast(r.shared ? $t('Bericht geteilt') : $t`Bericht gespeichert: ${r.name}`);
}

// ---------- Seite ----------
function heroHTML(st) {
  if (!st.day) {
    return `<section class="card cy-hero">${sloth('sit', { cls: 'cy-sloth-big' })}
      <div class="cy-head">${$t('Wann hat deine letzte Periode begonnen?')}</div>
      <p class="cy-sub">${$t('Ab dem ersten Eintrag zählt die App deinen Zyklus mit.')}</p>
      <button class="btn mt-16" type="button" data-cy-start>${icon('drop')}${$t('Periode eintragen')}</button></section>`;
  }
  const l = cycleLines(st);
  const ph = st.phase ? cy.PHASES[st.phase] : null;
  const mid = `<span class="cy-mid"><small>${$t('Tag##Zyklus')}</small><strong class="num"><span data-roll="cy-day">${st.day}</span></strong><span>${ph ? ph.name : $t('seit der letzten Periode')}</span></span>`;
  return `<section class="card cy-hero">
      ${st.f ? `<div class="cy-stage">${cycleRing(st)}${mid}</div>` : `<div class="cy-stage plain">${mid}</div>`}
      ${l.head ? `<div class="cy-head">${l.head}</div>` : ''}${l.sub ? `<p class="cy-sub">${l.sub}</p>` : ''}
      ${periodButton('btn mt-16')}
    </section>
    ${ph && st.phase !== 'offen' ? `<p class="field-hint set-hint">${st.phase === 'periode' ? '' : `${$t('Geschätzt aus deinen Zyklen.')} `}${ph.text}</p>` : ''}`;
}

const LV = { offen: ['sit', 'motivate'], voll: ['lift', 'motivate'], plan: ['sit', 'motivate'], leicht: ['sit', 'motivate'], ruhe: ['sleep', 'motivate'] };
function adviceHTML() {
  const a = cy.advice(), { open } = todayPlan(), light = a.level === 'leicht' || a.level === 'ruhe';
  const active = db.activeSession();
  return `<section class="card cy-advice lv-${a.level}">
      <div class="cy-adv-top"><div class="grow"><h3>${a.title}</h3><p>${a.text}</p></div>${sloth(LV[a.level][0], { cls: `cy-sloth is-${LV[a.level][0]}`, quotes: LV[a.level][1] })}</div>
      ${open ? `<p class="cy-planned">${icon('dumbbell')}<span>${$t`Heute im Plan: ${esc(open.name)}`}</span></p>` : ''}
      ${a.tips.length ? `<ul class="cy-tips">${a.tips.slice(0, 4).map((x) => `<li><strong>${x.name}</strong>${x.text}</li>`).join('')}</ul>` : ''}
      ${light && !active ? `<button class="btn btn-secondary mt-12" type="button" data-cy-light>${icon('dumbbell')}${$t('Leichter trainieren')}</button>` : ''}
    </section>`;
}

function outlookHTML() {
  const o = cy.outlook();
  if (!o) return '';
  return `<div class="info-note mt-12">${icon('calendar')}<span><strong>${$t('Bald kommt deine Periode.')}</strong> ${$t`In ${o.hits} von ${o.of} Zyklen hattest du dann Beschwerden (${o.names}). Wenn es passt, leg dein schwerstes Workout davor.`} <a class="cy-link" href="#/wochenplan">${$t('Zum Wochenplan')}</a></span></div>`;
}

const warnHTML = () => cy.warnings().map((w) => `<div class="card cy-warn"><span class="pbox warn" aria-hidden="true">${icon('warn')}</span>
    <div class="grow"><strong>${w.title}</strong><p>${w.text}</p></div>
    <button class="icon-btn plain sm" type="button" data-cy-hide="${w.id}" aria-label="${$t('Hinweis ausblenden')}">${icon('close')}</button></div>`).join('');

const SHOW = 6;
function cyclesHTML(all) {
  const list = cy.cycles().reverse();
  if (!list.length) return '';
  const t = dateKey(), a = cy.averages();
  const lenOf = (c) => c.len || cy.gap(c.start, t) + 1;
  const max = Math.max(35, ...list.map((c) => Math.min(60, lenOf(c))));
  const fact = (l, v) => `<span class="bs-fact"><small>${l}</small><strong>${v}</strong></span>`;
  const shown = all ? list : list.slice(0, SHOW);
  return `<h2 class="section-title">${$t('Deine Zyklen')}</h2>
    <div class="list">
      ${a.n ? `<div class="bs-facts cy-facts">${fact($t('Zyklus im Schnitt'), days(a.len))}${fact($t('Spanne##Zyklus'), a.min === a.max ? days(a.min) : $t`${a.min}–${a.max} Tage`)}${fact($t('Blutung'), a.bleed ? days(a.bleed) : '–')}</div>` : ''}
      ${shown.map((c) => {
        const len = lenOf(c), bleed = c.bleed || Math.min(len, cy.gap(c.start, t) + 1);
        const w = (d) => `${(Math.min(d, max) / max * 100).toFixed(1)}%`;
        const note = c.gapLike ? $t('Fehlt hier eine Periode?') : c.skip ? $t('Zählt nicht mit') : '';
        return `<button class="row cy-row ${c.counts || c.len == null ? '' : 'off'}" type="button" data-cy-cycle="${esc(c.id)}">
          <span class="grow"><span class="cy-row-top"><span class="row-title">${c.len ? fmtRange(fromKey(c.start), fromKey(cy.plus(c.start, c.len - 1))) : $t`Seit ${fmtDayMonthShort(fromKey(c.start))}`}</span><span class="row-value">${c.len ? days(c.len) : $t`Tag ${len}`}</span></span>
            <span class="cy-bar" aria-hidden="true"><i style="width:${w(len)}"><b style="width:${(bleed / len * 100).toFixed(1)}%"></b></i></span>
            ${note ? `<span class="row-sub ${c.gapLike ? 'cy-ask' : ''}">${note}</span>` : ''}</span></button>`;
      }).join('')}
      ${list.length > SHOW && !all ? `<button class="row add-row" type="button" data-cy-all>${icon('chevronDown')}<span class="grow">${$t('Alle anzeigen')}</span></button>` : ''}
      <button class="row add-row" type="button" data-cy-start>${icon('plus')}<span class="grow">${$t('Frühere Periode eintragen')}</span></button>
    </div>`;
}

function patternHTML() {
  if (!cy.periods().length) return '';
  const sym = cy.symptomPattern(), st = cy.strengthPattern();
  const names = { periode: $t('Während der Periode'), davor: $t('Kurz vor der Periode') };
  const rows = st.rows.map((r) => `<div class="row"><span class="grow"><span class="row-title">${names[r.id]}</span><span class="row-sub">${r.clear
      ? (r.pct < 0 ? $t`Du bist dann meist etwas schwächer (${r.n} Workouts)` : $t`Du bist dann meist etwas stärker (${r.n} Workouts)`)
      : $t`Kein klarer Unterschied (${r.n} Workouts)`}</span></span><span class="row-value"><strong>${r.clear ? `${fmtSigned(r.pct * 100, 0)}${PCT}` : '≈'}</strong></span></div>`).join('');
  return `<h2 class="section-title">${$t('Dein Muster')}</h2>
    ${sym.length ? `<div class="list mb-12">${sym.map((s) => `<div class="row"><span class="grow"><span class="row-title">${s.name}</span><span class="row-sub">${$t`In ${s.hits} von ${s.of} Zyklen, ${cy.whenText(s.when)}`}</span></span>
        <span class="cy-hits" aria-hidden="true">${Array.from({ length: Math.min(6, s.of) }, (_, i) => `<i class="${i < Math.round(s.hits / s.of * Math.min(6, s.of)) ? 'f' : ''}"></i>`).join('')}</span></div>`).join('')}</div>`
      : `<div class="card empty cy-empty">${$t('Wiederkehrende Beschwerden erscheinen hier, wenn du sie in mindestens zwei Zyklen eingetragen hast.')}</div>`}
    <h3 class="sk-label">${$t('Deine Kraft im Vergleich zu den übrigen Tagen')}</h3>
    ${rows ? `<div class="list">${rows}</div><p class="field-hint set-hint">${$t('Aus deinem geschätzten Maximalgewicht (e1RM). Dein Fortschritt ist herausgerechnet.')}</p>`
      : `<div class="card empty cy-empty">${st.need > 0 ? (st.need === 1 ? $t('Dafür fehlt noch etwa 1 Workout mit Gewichten.') : $t`Dafür fehlen noch etwa ${st.need} Workouts mit Gewichten.`) : $t('Dafür fehlen noch Workouts während oder kurz vor der Periode.')}</div>`}`;
}

const whyHTML = () => `<details class="card ob-wo ob-why mt-24">
    <summary><span class="grow row-title">${$t('Was die Forschung sagt')}</span>${icon('chevronRight', 'chev')}</summary>
    <div><p>${$t('Muskeln und Kraft wachsen in jeder Phase gleich gut. Eine Studie von 2026 hat viele Sätze in der ersten Hälfte, viele in der zweiten und eine gleichmäßige Verteilung verglichen: kein Unterschied. Darum ändert die App deinen Plan nicht nach dem Kalender.')}</p>
      <p>${$t('Daraus folgt auch: Wer Sätze von schlechten auf gute Tage verschiebt, verliert nichts, solange die Summe stimmt.')}</p>
      <p>${$t('An den ersten Tagen der Periode ist die Leistung im Schnitt nur winzig niedriger. Beschwerden sind dagegen häufig und bei jeder Frau anders, deshalb zählt hier, was du einträgst.')}</p>
      <p>${$t('Mit der Pille wachsen Muskeln und Kraft genauso. Phasen wie Follikel- oder Lutealphase gibt es dann nicht.')}</p>
      <p>${$t('Die Länge schwankt bei derselben Frau im Mittel um zwei bis drei Tage. Deshalb steht hier eine Spanne und kein genauer Tag.')}</p>
      <p>${$t('Die Studie von 2026 lief mit jungen Frauen, die untrainiert oder in der Freizeit aktiv waren. Für sehr Erfahrene gibt es kaum Daten.')}</p>
      <p class="bal-src">${$t('Quellen: D’Souza et al. 2026 (Med Sci Sports Exerc)\u2003McNulty et al. 2020 (Sports Med)\u2003Colenso-Semple et al. 2023 (Front Sports Act Living)\u2003Nolan et al. 2023 (Sports Med)\u2003Bull et al. 2019 (npj Digit Med)\u2003Bruinvels et al. 2021 (Br J Sports Med)\u2003Cochrane 2019 zu Regelschmerzen\u2003Grenzwerte: MSD Manual, AAFP 2026, Endocrine Society 2017')}</p></div>
  </details>`;

function renderMain(root) {
  let month = startOfMonth(new Date());
  let all = false;
  const html = () => {
    const st = ringState(), t = dateKey(), e = cy.entry(t) || {};
    const sym = (e.sym || []).map(cy.symName);
    return `${topbar({ title: $t('Zyklus'), back: HOME, right: `<a class="icon-btn" href="#/zyklus/einstellungen" aria-label="${$t('Zyklus einstellen')}">${icon('gear')}</a>` })}
      ${heroHTML(st)}
      <div class="stack cy-warns">${warnHTML()}</div>

      <h2 class="section-title">${$t('Wie geht es dir heute?')}</h2>
      <section class="card cy-today">
        <p class="sk-label">${$t('Energie')}</p>${energyHTML(t, e.energy)}
        <p class="sk-label">${$t('Schmerzen')}</p>${painHTML(t, e.pain)}
        <button class="cy-more" type="button" data-cy-open="${t}">${icon(sym.length ? 'pencil' : 'plus')}<span class="grow">${sym.length ? esc(sym.join(', ')) : $t('Beschwerden eintragen')}</span>${icon('chevronRight', 'chev')}</button>
      </section>

      <h2 class="section-title">${$t('Dein Training heute')}</h2>
      ${adviceHTML()}
      ${outlookHTML()}

      <h2 class="section-title">${$t('Kalender')}</h2>
      <section class="card cy-cal">${cycleCalendarHTML(month)}</section>
      <p class="field-hint set-hint">${$t('Tippe auf einen Tag, um etwas einzutragen oder zu ändern.')}</p>

      ${cyclesHTML(all)}
      ${patternHTML()}
      ${whyHTML()}
      <button class="btn btn-secondary mt-16" type="button" data-cy-report>${icon('share')}${$t('Bericht für die Arztpraxis')}</button>
      <p class="field-hint center mt-12">${$t('Die Schätzung eignet sich nicht zum Verhüten und ersetzt keinen ärztlichen Rat.')}</p>`;
  };
  const draw = () => {
    const y = window.scrollY, open = root.querySelector('.ob-why')?.open;
    rollSwap(root, () => { root.innerHTML = html(); });
    if (open) root.querySelector('.ob-why').open = true;
    window.scrollTo(0, y);
  };
  root.innerHTML = html();

  /** Menue zu einem Zyklus aus der Liste */
  async function menu(id) {
    const c = cy.cycles().find((x) => x.id === id);
    if (!c) return;
    const v = await actionSheet({
      title: c.len ? `${fmtRange(fromKey(c.start), fromKey(cy.plus(c.start, c.len - 1)))}\u2003${days(c.len)}` : $t`Seit ${fmtDayMonthShort(fromKey(c.start))}`,
      actions: [
        ...(c.gapLike ? [{ label: $t('Fehlende Periode eintragen'), value: 'add', icon: 'plus' }, { label: $t('Stimmt so, mitzählen'), value: 'ok', icon: 'check' }] : []),
        { label: $t('Tage im Kalender zeigen'), value: 'show', icon: 'calendar' },
        ...(c.len != null && !c.gapLike ? [{ label: c.skip ? $t('Wieder mitzählen') : $t('Nicht mitzählen (z. B. krank)'), value: 'skip', icon: c.skip ? 'check' : 'close' }] : []),
        { label: $t('Periode löschen'), value: 'del', icon: 'trash', danger: true },
      ],
    });
    if (v === 'add') askStart();
    if (v === 'ok') cy.setPeriod(id, { ok: true });
    if (v === 'skip') cy.setPeriod(id, { skip: !c.skip });
    if (v === 'show') {
      month = startOfMonth(fromKey(c.start));
      draw();
      root.querySelector('.cy-cal').scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    if (v === 'del') undoBar($t('Periode gelöscht'), await cy.deletePeriod(id));
  }

  const offs = [
    db.subscribe(() => { if (cy.isOn()) draw(); }),
    bindCycleInputs(root),
    on(root, 'click', '[data-cy-open]', (e, b) => openCycleDay(b.dataset.cyOpen)),
    on(root, 'click', '[data-cy-month]', (e, b) => {
      month = startOfMonth(addMonths(month, Number(b.dataset.cyMonth)));
      root.querySelector('.cy-cal').innerHTML = cycleCalendarHTML(month);
    }),
    on(root, 'click', '[data-cy-all]', () => { all = true; draw(); }),
    on(root, 'click', '[data-cy-cycle]', (e, b) => menu(b.dataset.cyCycle)),
    on(root, 'click', '[data-cy-hide]', (e, b) => cy.hideWarning(b.dataset.cyHide)),
    on(root, 'click', '[data-cy-light]', () => { cy.setLightDay(true); navigate('#/workout-auswahl'); }),
    on(root, 'click', '[data-cy-report]', report),
  ];
  return () => offs.forEach((f) => f());
}

export function render(root) {
  root.classList.add('has-topbar');
  let off = null, gone = false, main = false;
  const show = () => { if (off) off(); main = cy.isOn(); off = gone ? null : main ? renderMain(root) : renderSetup(root, show); };
  show();
  const offDb = db.subscribe(() => { if (cy.isOn() !== main) show(); }); // z. B. „Rückgängig“ nach dem Ausschalten
  return () => { gone = true; offDb(); if (off) off(); };
}
