// Der neue Hauptsport (Teil von „Plan, Sport und Balance“, lib/trial.js): Was hat dein Sport vom Krafttraining?
//   1. Das naechste Training und ob man bis dahin erholt ist, am Tag selbst mit den zwei Antworten
//   2. „Kraft fuer …“: die Bausteine, die dem Sport am meisten bringen, was davon im Plan steht und wie die Kraft waechst
//   3. Was am meisten hilft, mit einem Plus, das es sofort ins passende Workout uebernimmt
//   4. Was der Sport einseitig belastet und was dagegen hilft
//   5. Zeiten, Termine, Eintraege. Sportart, Muskeln und Belastung liegen hinter dem Zahnrad (views/sport.js mit setup)
// Ohne Sportart steht hier dieselbe Auswahl wie bisher.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { bodyMapHTML } from '../components/body-map.js';
import { sportAsk } from '../components/today-card.js';
import { eventsListHTML } from '../components/plan-parts.js';
import { bindSportCard } from '../components/sport-card.js';
import { adviceRows, bindAdvice, blockRow, blockBar, openBlock } from '../components/coach-parts.js';
import { openEventSheet } from '../components/event-sheet.js';
import { openDay } from '../components/day-sheet.js';
import { sportReady, regionText } from '../lib/week.js';
import { planMix, coverage, blockOf, advice, needsOf, sideClasses } from '../lib/coach.js';

import { BLOCKS } from '../data/athletic.js';
import { sport, sports, sportId, sportById, sportOf, sportIcon, sportLog, nextSlot, dayLabel, doneEntries, quoteBetween, eventWords } from '../lib/sport.js';
import { dateKey, fromKey, addDays, startOfDay, startOfMonth, startOfWeek, fmtSpan } from '../lib/format.js';
import { on, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as page from './sport.js';

let showTips = false, showLog = false;
const FIRST_LOG = 3;

/** Das naechste Training: Frage von heute oder Termin mit der Erholung bis dahin */
function nextHTML(sp, now) {
  const ask = sportAsk(sp, now);
  if (ask) return `<section class="card td-tile hub-next">${ask.html}</section>`;
  const n = nextSlot(now, sp);
  if (!n) return `<section class="card hub-empty"><p>${$t('Mit festen Zeiten plant die App dein Krafttraining um deinen Sport herum und sagt dir, ob du bis dahin erholt bist.')}</p>
      <button class="btn" type="button" data-slot-add>${$t('Trainingszeiten eintragen')}</button></section>`;
  const r = sportReady(sp, now), bad = r && r.tired.length, from = bad && r.from && r.from.kind === 'gym' ? r.from.name : '';
  const text = !r ? '' : !bad ? $t('Bis dahin bist du erholt') : from ? $t`${regionText(r.tired)} noch müde von „${from}“` : $t`${regionText(r.tired)} noch müde`;
  return `<section class="card td-tile hub-next"><div class="td-row"><span class="pbox ${n.slot.event ? 'event' : 'sport'}" aria-hidden="true">${icon(n.slot.event ? 'trophy' : sportIcon(sp))}</span>
      <button class="grow" type="button" data-day="${n.date}"><strong>${esc(dayLabel(n.startAt, now))}, ${esc(fmtSpan(n.start, n.end))}</strong>
        <small>${text ? `<span class="${bad ? 'td-tired' : 'td-fresh'}">${esc(text)}</span>` : ''}</small></button>${icon('chevronRight', 'chev')}</div></section>`;
}

/** „Kraft fuer …“: Stand in einer Zeile, darunter die Bausteine */
function blocksHTML(sp, cov) {
  if (!cov.length) return `<h2 class="section-title">${$t`Kraft für ${esc(sp.name)}`}</h2><div class="card hub-empty"><p>${$t('Wähle aus, welche Muskeln dein Sport fordert. Dann siehst du hier, welches Krafttraining dazu passt.')}</p><a class="btn" href="${setupHref(sp)}">${$t('Muskeln wählen')}</a></div>`;
  const ok = cov.filter((c) => c.status === 'ok').length;
  return `<h2 class="section-title">${$t`Kraft für ${esc(sp.name)}`}</h2>
    <div class="list hub-blocks"><div class="hub-sum">${blockBar(cov)}<span>${ok === cov.length ? $t('Alles in deinem Plan') : $t`${ok} von ${cov.length} in deinem Plan`}</span></div>
      ${cov.map(blockRow).join('')}</div>`;
}

/** Was der Sport einseitig fordert, mit den Bausteinen dagegen */
function sideHTML(sp, source) {
  const { side } = needsOf(sp);
  if (!side) return '';
  return `<h2 class="section-title">${$t('Einseitig belastet')}</h2>
    <section class="card hub-side"><div class="ex-fig">${bodyMapHTML({ classes: sideClasses(side), cls: 'small', labels: false })}</div>
      <div class="grow"><p>${esc(side.text)}</p>
        <p class="hub-k">${$t('Das gleicht es aus')}</p>
        <div class="hub-chips">${side.against.map((id) => { const ok = blockOf(sp, id, source).status === 'ok'; return `<button class="hub-chip ${ok ? 'ok' : ''}" type="button" data-block-id="${id}">${icon(ok ? 'check' : 'plus')}${esc(BLOCKS[id].name)}</button>`; }).join('')}</div>
        ${side.one ? `<p class="hub-fine">${$t('Mach bei Übungen mit einem Arm oder Bein zuerst die schwächere Seite, dann mit der anderen gleich viele.')}</p>` : ''}</div></section>`;
}

const TIPS = [
  ['calendar', $t('Beine früh genug'), $t('Nach einem schweren Beintraining sind Sprünge und Sprints zwei bis drei Tage lang schwächer. Der Wochenplan warnt dich, wenn es knapp wird.')],
  ['clock', $t('Beides an einem Tag'), $t('Lass möglichst drei Stunden dazwischen. Dann leidet die Explosivkraft nicht.')],
  ['dumbbell', $t('In der Saison reicht weniger'), $t('Schon ein schwerer Satz je Übung und Woche hält deine Kraft über Monate.')],
  ['trophy', $t('Vor dem Turnier'), $t('Gleiches Gewicht, etwa halb so viele Sätze: So kommst du frisch an und bleibst stark.')],
];
const tipsHTML = (sp) => `<section class="card bal-info mt-24"><button class="bal-info-head" type="button" data-tips aria-expanded="${showTips}" aria-controls="hub-tips">${icon('info')}<span class="grow">${$t`So passen Kraft und ${esc(sp.name)} zusammen`}</span>${icon('chevronDown', 'chev')}</button>
    <div class="info-fold ${showTips ? 'open' : ''}" id="hub-tips" ${showTips ? '' : 'inert'}><div class="info-fold-in"><ul class="hub-tips">${TIPS.map(([ic, t, x]) => `<li>${icon(ic)}<span><strong>${t}</strong>${x}</span></li>`).join('')}</ul></div></div></section>`;

/** Eingetragenes: Stand in einer Zeile, die letzten drei, alle auf Wunsch */
function logHTML(sp, now) {
  const month = doneEntries(startOfMonth(now).getTime(), Infinity, sp).length, q = quoteBetween(addDays(startOfDay(now), -27), addDays(startOfDay(now), 1), now, sp);
  const n = sportLog().filter((e) => sportOf(e) === sp).length;
  return `<h2 class="section-title">${$t('Eingetragen')}<span class="hub-quote">${$t`${month}× diesen Monat`}${q.planned ? `\u2003${$t`${Math.round((q.attended / q.planned) * 100)} % dabei`}` : ''}</span></h2>
    ${page.logHTML(sp, showLog ? 24 : FIRST_LOG, n > FIRST_LOG && !showLog)}`;
}

const setupHref = (sp) => (sp === sport() ? '#/sport/anpassen' : `#/sport/${sportId(sp)}/anpassen`);

export function render(root, params = {}, o = {}) {
  root.classList.add('has-topbar');
  const own = params.id, cur = () => (own ? sportById(own) : sport());
  let off = null, list = [], cov = [];

  // Noch keine Sportart: die Auswahl der bisherigen Seite; sobald eine gewaehlt ist, uebernimmt diese Seite
  const setup = () => { const old = page.render(root, params, o); off = () => { old(); off = null; }; };

  const draw = () => {
    const sp = cur(), now = new Date();
    if (!sp) { if (!off) setup(); return; }
    if (off) off();
    const source = planMix().length ? 'plan' : 'done';
    cov = coverage(sp, source, now);
    list = advice('plan', { max: 6, now }).filter((a) => a.tags.some((t) => t.kind === 'sport' && t.sp === sp)).slice(0, 2);
    root.innerHTML = `
      ${topbar({ title: sp.name, back: '#/start', right: `<a class="icon-btn" href="${setupHref(sp)}" aria-label="${$t`${esc(sp.name)} anpassen`}">${icon('gear')}</a>` })}
      ${nextHTML(sp, now)}
      ${blocksHTML(sp, cov)}
      ${list.length ? `<p class="sk-label hub-l">${$t('Das bringt jetzt am meisten')}</p>${adviceRows(list)}` : ''}
      ${sideHTML(sp, source)}
      ${tipsHTML(sp)}
      <h2 class="section-title">${$t('Trainingszeiten')}<a class="link" href="#/wochenplan" data-zoom="wochenplan">${$t('Wochenplan')}</a></h2>
      ${page.slotsHTML(sp, false)}
      <h2 class="section-title">${esc(eventWords(sp).title)}</h2>
      ${eventsListHTML(now, sp)}
      ${logHTML(sp, now)}
      <div class="list mt-24">${page.moveHTML(sp)}${page.timerHTML()}</div>
      ${sports().length > 1 ? `<h2 class="section-title">${$t('Weitere Sportarten')}</h2>${page.othersHTML(sp)}` : ''}`;
  };
  const redraw = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
  draw();

  const offs = [
    bindSportCard(root),
    bindAdvice(root, () => list),
    page.bindEntries(root, cur, () => !off),
    on(root, 'click', '[data-day]', (e, b) => openDay(fromKey(b.dataset.day))),
    on(root, 'click', '[data-block]', (e, b) => openBlock(cur(), cov[Number(b.dataset.block)].id)),
    on(root, 'click', '[data-block-id]', (e, b) => openBlock(cur(), b.dataset.blockId)),
    on(root, 'click', '[data-log-all]', () => { showLog = true; redraw(); }),
    on(root, 'click', '[data-tips]', (e, b) => {
      showTips = !showTips;
      const f = root.querySelector('#hub-tips');
      b.setAttribute('aria-expanded', showTips); f.classList.toggle('open', showTips); f.inert = !showTips;
    }),
    db.subscribe(redraw),
  ];
  return () => { if (off) off(); offs.forEach((f) => f()); showLog = false; };
}
