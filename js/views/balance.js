// Die neue Muskelbalance (Teil von „Plan, Sport und Balance“, lib/trial.js). Zwei Fragen, dieselbe Seite:
//   „Training“: Was habe ich wirklich gemacht, und waechst dabei alles mit? (letzte 4 Wochen Saetze, bis zu 12 Wochen Kraft)
//   „Plan“:     Was bringt mein Wochenplan, wenn ich ihn so durchziehe?
// Reihenfolge der Seite: Urteil mit Figur, was man verbessern kann (ein Tipp auf das Plus genuegt), Gegenspieler, Kraftwerte, Sport, dann
// zum Aufklappen alle Muskeln und die Rechnung mit Quellen. Gerechnet und begruendet wird in lib/coach.js.

import { $t, listText } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { bodyMapHTML, legendBalance } from '../components/body-map.js';
import { rowHTML, emptyHTML, periodText } from '../components/balance-section.js';
import { adviceRows, bindAdvice, blockBar, growHTML } from '../components/coach-parts.js';
import { sportHref } from '../components/sport-card.js';
import { balanceCheck, advice, coverage, needsOf, GROW_WEEKS } from '../lib/coach.js';
import { byNeed, PAIR_LABEL } from '../lib/balance.js';
import { analyzePlan, planStatus } from '../lib/plan.js';
import { sports, sportId, sportIcon, sportInBalance, saveSport } from '../lib/sport.js';
import { fmtNum, toW, wu } from '../lib/format.js';
import { on, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';

const MODES = [['done', $t('Training##Balance')], ['plan', $t('Wochenplan')]];
const open = { all: false, info: false };
let remembered = 'done';

const fold = (id, sym, title, body) => `<section class="card bal-info mt-12"><button class="bal-info-head" type="button" data-fold="${id}" aria-expanded="${open[id]}" aria-controls="eq-${id}">${icon(sym)}<span class="grow">${title}</span>${icon('chevronDown', 'chev')}</button>
    <div class="info-fold ${open[id] ? 'open' : ''}" id="eq-${id}" ${open[id] ? '' : 'inert'}><div class="info-fold-in">${body}</div></div></section>`;

// ---------- Urteil und Figur ----------
const DOT = { ok: 'ok', mild: 'mild', strong: 'strong' };
function headHTML(c, mode) {
  const seg = `<div class="seg sm bal-range" role="tablist" aria-label="${$t('Ansicht')}">${MODES.map(([k, l]) => `<button type="button" data-mode="${k}" class="${k === mode ? 'on' : ''}" role="tab" aria-selected="${k === mode}">${l}</button>`).join('')}</div>`;
  if (!c.enough) return `<section class="card body-card bal-fig">${seg}${emptyHTML(c.res)}</section>`;
  const classes = Object.fromEntries(c.muscles.map((m) => [m.id, `b-${planStatus(m)}`]));
  return `<section class="card body-card bal-fig">${seg}
      <div class="eq-verdict"><strong><i class="bdot p-${DOT[c.verdict.level]}"></i>${esc(c.verdict.title)}</strong><span>${esc(periodText(c.res))}</span></div>
      ${bodyMapHTML({ classes, cls: 'tappable', hit: true })}
      <div class="mt-12">${legendBalance()}</div>
      ${sports().map((sp, i) => `<div class="set-line"><label class="grow" for="eq-sport-${i}"><span class="row-title">${$t`${esc(sp.name)} mitzählen`}</span></label>
        <label class="switch"><input type="checkbox" id="eq-sport-${i}" data-count="${esc(sportId(sp))}" ${sportInBalance(sp) ? 'checked' : ''}><span></span></label></div>`).join('')}
    </section>`;
}

// ---------- Was kann ich verbessern? ----------
/** Beobachtungen, gegen die keine zusaetzliche Uebung hilft -> [{ m, sym, title, text }] */
function notes(c, mode) {
  const out = c.notes.slice(0, 2).map(({ m, kind, g }) => (kind === 'over'
    ? { m, sym: 'arrowDown', title: $t`${m.name}: weniger wäre mehr`, text: $t`${fmtNum(m.perWeek, 0)} Sätze pro Woche, und die Kraft geht zurück. Streich ein paar Sätze oder mach eine leichte Woche.` }
    : { m, sym: 'repeat', title: $t`${m.name}: kein Fortschritt`, text: $t`Genug Sätze, aber seit ${g.weeks} Wochen gleich stark. Probier eine andere Übung oder andere Wiederholungen.` }));
  const high = c.muscles.filter((m) => m.status === 'high' && !out.some((o) => o.m === m)).sort((a, b) => b.perWeek - a.perWeek);
  if (high.length) {
    const names = listText(high.slice(0, 3).map((m) => m.name));
    out.push({ m: high[0], sym: 'clock', title: $t`${names}: sehr viele Sätze`,
      text: `${$t('So viele Sätze bringen kaum noch etwas. Hier kannst du kürzen und Zeit sparen.')}${sports().some(sportInBalance) ? ` ${$t('Dein Sport zählt dabei mit.')}` : ''}` });
  }
  if (mode !== 'done') return out;
  // Im Plan genug, gemacht zu wenig: Es fehlt nicht am Plan
  const plan = analyzePlan();
  if (!plan.enough) return out;
  const fine = new Set(plan.muscles.filter((m) => ['ok', 'much', 'high'].includes(m.status)).map((m) => m.id));
  const missed = c.muscles.filter((m) => ['low', 'mid'].includes(m.status) && fine.has(m.id)).sort(byNeed);
  if (missed.length) out.unshift({ sym: 'calendar', title: $t('Der Plan passt, das Training fehlte'), text: $t`${listText(missed.slice(0, 3).map((m) => m.name))}: Im Plan steht genug. Zuletzt sind Workouts ausgefallen.`, href: '#/wochenplan' });
  return out;
}
function improveHTML(list, obs) {
  if (!list.length && !obs.length) return `<h2 class="section-title">${$t('Das kannst du verbessern')}</h2><div class="card empty small"><strong>${$t('Gerade nichts')}</strong>${$t('Weiter so. Schau in ein paar Wochen wieder vorbei.')}</div>`;
  const rows = obs.map((o) => { const inner = `<span class="pbox warn" aria-hidden="true">${icon(o.sym)}</span><span class="grow"><span class="row-title">${esc(o.title)}</span><span class="row-sub">${esc(o.text)}</span></span>${icon('chevronRight', 'chev')}`;
    return o.m ? `<button class="row" type="button" data-muscle="${o.m.id}">${inner}</button>` : `<a class="row" href="${o.href}">${inner}</a>`; }).join('');
  return `<h2 class="section-title">${$t('Das kannst du verbessern')}</h2>
    ${list.length ? adviceRows(list) : ''}${rows ? `<div class="list wp-check ${list.length ? 'mt-12' : ''}">${rows}</div>` : ''}`;
}

// ---------- Gegenspieler ----------
function pairHTML(p) {
  const side = (name, v, g) => `${esc(name)} ${fmtNum(v, 1)}${g ? ` ${growHTML(g)}` : ''}`;
  return `<div class="bal-pair">
      <div class="eq-name"><i class="bdot p-${p.level}"></i>${esc(p.title)}<span class="sr-only">${PAIR_LABEL[p.level]}</span></div>
      <div class="bal-split" aria-hidden="true"><i class="a" style="flex-grow:${p.av}"></i><i class="b" style="flex-grow:${p.bv}"></i></div>
      <div class="bal-pair-vals"><span><i class="bkey a"></i><span>${side(p.a, p.av, p.ga)}</span></span><span><span>${side(p.b, p.bv, p.gb)}</span><i class="bkey b"></i></span></div>
      <p class="eq-text">${p.level === 'ok' ? PAIR_LABEL.ok : esc(p.text)}</p>
    </div>`;
}
const pairsHTML = (c, mode) => (c.pairs.length ? `<h2 class="section-title">${$t('Im Gleichgewicht?')}</h2>
    <section class="card bal-pairs">${c.pairs.map(pairHTML).join('')}</section>
    <p class="st-foot">${mode === 'plan' ? $t('Sätze pro Woche auf beiden Seiten.') : $t`Sätze pro Woche auf beiden Seiten, dahinter, wie sich die Kraft in den letzten ${GROW_WEEKS} Wochen entwickelt hat.`}</p>` : '');

// ---------- Kraftwerte ----------
/** Balken mit dem ueblichen Bereich in der Mitte; der Punkt ist man selbst */
function ratioHTML(r) {
  const lo = r.from * 0.6, hi = r.to * 1.4, pct = (v) => Math.min(98, Math.max(2, ((v - lo) / (hi - lo)) * 100)).toFixed(1);
  const weak = r.weak && r[r.weak], other = weak === r.a ? r.b : r.a, kg = (v) => `${fmtNum(toW(v), 0)} ${wu()}`;
  return `<div class="bal-pair"><div class="eq-name"><i class="bdot p-${weak ? 'mild' : 'ok'}"></i>${$t`${r.a.name} und ${r.b.name}`}</div>
      <div class="eq-band" aria-hidden="true"><i style="left:${pct(r.from)}%;right:${(100 - pct(r.to)).toFixed(1)}%"></i><b style="left:${pct(r.value)}%"></b></div>
      <div class="bal-pair-vals"><span>${esc(r.a.name)} ${kg(r.a.kg)}</span><span>${esc(r.b.name)} ${kg(r.b.kg)}</span></div>
      <p class="eq-text">${weak ? $t`${weak.name} ist im Verhältnis zu ${other.name} schwächer als üblich.` : $t('Passt gut zusammen')}</p></div>`;
}
function ratiosHTML(c) {
  if (!c.ratios.length) return '';
  const sex = db.state.settings.sex;
  return `<h2 class="section-title">${$t('Passen deine Kraftwerte zusammen?')}</h2>
    <section class="card bal-pairs">${c.ratios.map(ratioHTML).join('')}</section>
    <p class="st-foot">${sex === 'w' ? $t('Geschätztes Maximum (e1RM). Grün ist der übliche Bereich bei Frauen, die Kraftsport machen.') : sex === 'm' ? $t('Geschätztes Maximum (e1RM). Grün ist der übliche Bereich bei Männern, die Kraftsport machen.') : $t('Geschätztes Maximum (e1RM). Grün ist der übliche Bereich bei Leuten, die Kraftsport machen.')}</p>`;
}

// ---------- Sport ----------
function sportHTML(mode, now) {
  const list = sports().map((sp) => ({ sp, cov: coverage(sp, mode, now), side: needsOf(sp).side })).filter((x) => x.cov.length);
  if (!list.length) return '';
  return `<h2 class="section-title">${$t('Passt es zu deinem Sport?')}</h2><div class="stack">${list.map(({ sp, cov, side }) => {
    const ok = cov.filter((c) => c.status === 'ok').length;
    return `<a class="card card-tap eq-sport" href="${sportHref(sp)}" data-zoom="sport"><span class="pbox sport" aria-hidden="true">${icon(sportIcon(sp))}</span>
        <span class="grow"><strong>${$t`Kraft für ${esc(sp.name)}`}</strong><span class="hub-sum">${blockBar(cov)}<span>${$t`${ok} von ${cov.length}`}</span></span>${side ? `<small>${esc(side.text)}</small>` : ''}</span>${icon('chevronRight', 'chev')}</a>`;
  }).join('')}</div>`;
}

// ---------- Zum Aufklappen ----------
function allHTML(c) {
  const ms = [...c.muscles].sort(byNeed), scale = Math.max(24, Math.ceil(Math.max(...ms.map((m) => m.perWeek)) / 4) * 4);
  return fold('all', 'body', $t('Alle Muskeln'), `<div class="eq-rows">${ms.map((m) => rowHTML(m, scale)).join('')}</div>`);
}
const P = (t, x) => `<p><strong>${t}</strong> ${x}</p>`;
const infoHTML = () => fold('info', 'info', $t('So wird gerechnet'), `<div class="bal-info-body">
      ${P($t('Sätze:'), $t('Ein Arbeitssatz zählt für den Hauptmuskel ganz, für Nebenmuskeln halb. 10 bis 15 pro Woche sind das Ziel, bei kleinen Muskeln 8 bis 11. Das gilt für Männer und Frauen gleich: Im Verhältnis bauen beide gleich gut Muskeln auf.'))}
      ${P($t('Gegenspieler:'), $t('Muskeln, die ein Gelenk von zwei Seiten halten, sollten ähnlich viel Training bekommen. Deutlich wird es erst, wenn eine Seite weniger Sätze bekommt und auch ihre Kraft nicht nachkommt.'))}
      ${P($t('Entwicklung:'), $t('Verglichen wird, wie schnell die Übungen beider Seiten stärker werden, jede mit sich selbst. Schwankungen unter 5 % zählen nicht, so ungenau ist jeder Krafttest.'))}
      ${P($t('Kraftwerte:'), $t('Die Bereiche stammen aus über 800.000 Wettkampfversuchen im Kraftdreikampf, getrennt nach Männern und Frauen. Frauen haben im Oberkörper im Verhältnis weniger Kraft, das ist kein Ungleichgewicht. Bankdrücken und Klimmzug werden nur bei Männern verglichen, für Frauen fehlen verlässliche Zahlen.'))}
      ${P($t('Sport:'), $t('Die Bausteine folgen Studien zu Leistung und Verletzungen in deiner Sportart. In Sportarten mit vielen Sprüngen und Drehungen steht bei Frauen die Kontrolle auf einem Bein vorn, weil sie sich dort öfter am Kreuzband verletzen.'))}
      ${P($t('Grenzen:'), $t('Rechts und links kann die App nicht unterscheiden, und sie sagt keine Verletzungen voraus. Alles hier ist eine Empfehlung, dein Körpergefühl geht vor.'))}
      <p class="bal-src">${[$t('Quellen: Pelland et al. 2024 (Sätze)'), $t('Roberts et al. 2020, Refalo et al. 2025 (Männer und Frauen)'), $t('Grgic et al. 2020 (Genauigkeit)'), $t('van den Hoek et al. 2024, Nuzzo 2023, Baker &amp; Newton 2004 (Kraftwerte)'), $t('Lauersen et al. 2018, Webster &amp; Hewett 2018, van Dyk et al. 2019 (Verletzungen)')].join('<br>')}</p>
    </div>`);

// ---------- Seite ----------
export function render(root, params = {}, { isBack } = {}) {
  root.classList.add('has-topbar');
  let mode = isBack ? remembered : params.range === 'plan' ? 'plan' : 'done', list = [];
  const draw = () => {
    remembered = mode;
    const now = new Date(), c = balanceCheck(mode, now);
    list = c.enough ? advice(mode, { max: 3, now, check: c }) : [];
    root.innerHTML = `
      ${topbar({ title: $t('Muskelbalance'), back: params.range === 'plan' ? '#/wochenplan' : '#/statistik' })}
      ${headHTML(c, mode)}
      ${c.enough ? `${improveHTML(list, notes(c, mode))}${pairsHTML(c, mode)}${ratiosHTML(c)}${sportHTML(mode, now)}<div class="mt-24">${allHTML(c)}${infoHTML()}</div>` : `<div class="mt-24">${infoHTML()}</div>`}`;
  };
  const redraw = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
  draw();
  const offs = [
    bindAdvice(root, () => list),
    on(root, 'click', '[data-mode]', (e, b) => { if (b.dataset.mode !== mode) { mode = b.dataset.mode; draw(); } }),
    on(root, 'click', '[data-muscle]', (e, b) => navigate('#/muskel/' + b.dataset.muscle)),
    on(root, 'change', '[data-count]', (e, inp) => saveSport({ countBalance: inp.checked }, inp.dataset.count)),
    on(root, 'click', '[data-fold]', (e, b) => {
      const id = b.dataset.fold, f = root.querySelector(`#eq-${id}`);
      open[id] = !open[id];
      b.setAttribute('aria-expanded', open[id]); f.classList.toggle('open', open[id]); f.inert = !open[id];
    }),
    db.subscribe(redraw),
  ];
  return () => offs.forEach((f) => f());
}
