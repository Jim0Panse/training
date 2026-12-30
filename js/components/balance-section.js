// Muskelbalance, der Abschnitt „Balance“ der Seite „Muskeln“ (views/muscles.js): Welche Muskeln kommen zu
// kurz – und wie gleicht man das aus?
// Figur nach Status, Vorschlaege passend zu den genutzten Workouts, Verhaeltnisse (Druck/Zug …),
// alle Muskeln mit Richtwert, Haeufigkeit und Kraftverlauf, dazu die Berechnung mit Quellen.
// Zeitraum, Lesehilfe und der Schalter fuer den Hauptsport liegen mit in der Kachel der Figur.
// Dritter Zeitraum „Wochenplan“: dieselbe Analyse fuer die geplante Woche
// (lib/plan.js), dazu die Einheiten mit zu wenig Erholung.

import { $t } from '../lib/i18n.js';
import { bodyMapHTML, legendBalance } from './body-map.js';
import { analyzeBalance, byNeed, ratioText, waitText, STATUS_LABEL, PAIR_LABEL } from '../lib/balance.js';
import { analyzePlan, planStatus } from '../lib/plan.js';
import { conflictsHTML, adviceHTML, takeMove } from './plan-parts.js';
import { sports, sportId, countBySport, sportInBalance, saveSport } from '../lib/sport.js';
import { MUSCLES, TARGETS } from '../data/muscles.js';
import { fmtNum, fmtPct, fmtDayMonthShort } from '../lib/format.js';
import { on, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';
import * as db from '../db.js';
import { newTemplateItem } from '../lib/workout.js';
import { undoBar } from './undo.js';
import { trial } from '../lib/trial.js';

const RANGES = [['4', $t('4 Wochen')], ['12', $t('12 Wochen')], ['plan', $t('Wochenplan')]];
let showInfo = false;
let showAll = false;   // „Alle Muskeln“ ganz zeigen, sonst nur die mit dem groessten Handlungsbedarf (in Erprobung, „few“)
const FIRST = 6;
// Uebernommene Vorschlaege: Der Rueckblick zaehlt nur erledigte Saetze und schluege dasselbe gleich nochmal vor. Darum
// bleibt die Karte, wie sie war, mit Haken (nicht im Wochenplan, dort rechnet die App sofort neu). Muskel -> { s, done }
const taken = new Map();
let showHowto = false; // Lesehilfe hinter dem i, bleibt offen, solange die App laeuft

const trendHTML = (v) => `<span class="trend ${Math.round(v * 100) > 0 ? 'up' : 'down'}">${esc(fmtPct(v))}</span>`;
const setsWord = (n) => (n === 1 ? $t('Satz') : $t('Sätze'));

export const unitsText = (res) => countBySport(res.units || []).map((t) => `\u2003${t}`).join('');

export function periodText(res) {
  if (res.plan) return res.enough ? $t`Geplante Woche\u2003${res.workouts} ${res.workouts === 1 ? $t('Workout##klein') : $t('Workouts##klein')}${unitsText(res)}` : $t('Noch nichts geplant');
  if (!res.first) return $t('Noch keine Workouts');
  const now = new Date();
  const year = res.from.getFullYear() !== now.getFullYear() ? ` ${res.from.getFullYear()}` : '';
  return $t`${fmtDayMonthShort(res.from)}${year} – heute\u2003${res.sessions} ${res.sessions === 1 ? $t('Workout##klein') : $t('Workouts##klein')}${unitsText(res)}`;
}

// ---------- Hinweise ----------
function notesHTML(res) {
  return res.notes.map((n) => {
    if (n.type === 'pause') {
      return `<div class="info-note">${icon('info')}<span>${$t`Im Zeitraum lag eine Trainingspause von ${n.days} Tagen. Die Wochenwerte fallen dadurch niedriger aus – die Verhältnisse bleiben aussagekräftig.`}</span></div>`;
    }
    return `<div class="info-note">${icon('info')}<span><strong>${$t('Insgesamt eher wenig Volumen:')}</strong> ${$t`${n.below} von ${MUSCLES.length} Muskeln liegen unter dem Zielbereich.`}</span></div>`;
  }).join('');
}

// ---------- Vorschlaege ----------
/** In Erprobung („take“) uebernimmt das Plus den Vorschlag, sonst oeffnet die ganze Zeile das Workout */
function actionHTML(a, m, i, done) {
  if (!trial('take')) {
    return `<button class="bal-act" type="button" data-tpl="${esc(a.tpl.id)}">
      <span class="bal-act-ic">${icon('plus')}</span>
      <span class="grow"><span class="bal-act-ex">${esc(a.ex.name)}</span><span class="bal-act-tpl">${esc(a.tpl.name)}</span></span>
      <span class="bal-act-sets">${a.isNew ? $t`neu\u2003${a.to} Sätze` : $t`${a.from} → ${a.to} Sätze`}</span>
      ${icon('chevronRight', 'chev')}
    </button>`;
  }
  return `<div class="bal-act"><button class="bal-act-open" type="button" data-tpl="${esc(a.tpl.id)}">
      <span class="grow"><span class="bal-act-ex">${esc(a.ex.name)}</span><span class="bal-act-tpl">${esc(a.tpl.name)}</span></span>
      <span class="bal-act-sets">${a.isNew ? $t`neu\u2003${a.to} Sätze` : $t`${a.from} → ${a.to} Sätze`}</span></button>
      ${done ? `<span class="bal-act-done" role="img" aria-label="${$t('Übernommen')}">${icon('check')}</span>`
        : `<button class="icon-btn sm bal-take" type="button" data-take="${m}:${i}" aria-label="${$t`${esc(a.ex.name)} in „${esc(a.tpl.name)}“ übernehmen`}">${icon('plus')}</button>`}
    </div>`;
}

function suggestionHTML(now, plan) {
  const t0 = trial('take') && !plan && taken.get(now.muscle.id), s = t0 ? t0.s : now;
  const m = s.muscle, t = m.target;
  const why = m.status === 'low'
    ? $t`Unter dem Minimum von ${t.min} Sätzen pro Woche`
    : $t`Unter dem Zielbereich von ${t.from}–${t.to} Sätzen pro Woche`;
  const acts = s.actions.map((a, i) => actionHTML(a, m.id, i, t0 && t0.done.has(i))).join('');
  const gen = s.generic ? `<div class="bal-act static">
      ${trial('take') ? '' : `<span class="bal-act-ic">${icon('plus')}</span>`}
      <span class="grow"><span class="bal-act-ex">${esc(s.generic.ex.name)}</span><span class="bal-act-tpl">${$t`${s.generic.times}× pro Woche`}</span></span>
      <span class="bal-act-sets">${$t`je ${s.generic.sets} Sätze`}</span>
    </div>` : '';
  const has = acts || gen;
  return `<section class="card bal-sugg">
    <div class="bal-sugg-head">
      <i class="bdot b-${m.status}"></i>
      <span class="grow"><span class="card-title">${esc(m.name)}</span><span class="bal-sugg-why">${why}${m.trend ? $t`\u2003Kraft ${trendHTML(m.trend.value)}` : ''}</span></span>
      ${has ? `<span class="bal-sugg-num"><b>${fmtNum(m.perWeek, 1)} → ${fmtNum(s.after, 1)}</b><small>${$t('Sätze pro Woche')}</small></span>` : ''}
    </div>
    ${has ? `<div class="bal-acts">${acts}${gen}</div>` : '<p class="bal-sugg-foot">' + $t('Lege eine Übung mit diesem Muskel als Hauptmuskel an.') + '</p>'}
    ${has && s.after < t.from - 0.5 ? `<p class="bal-sugg-foot">${$t`Erster Schritt – danach weiter steigern, bis ${t.from} Sätze pro Woche erreicht sind.`}</p>` : ''}
  </section>`;
}

/** Vorschlag ins Workout uebernehmen, mit „Rückgängig“ */
async function take(res, m, i) {
  const now = res.suggestions.find((x) => x.muscle.id === m), t0 = !res.plan && taken.get(m), s = t0 ? t0.s : now;
  const a = s && s.actions[i], old = a && db.template(a.tpl.id);
  if (!old) return;
  const it = old.items.find((x) => x.exerciseId === a.ex.id);
  const items = it ? old.items.map((x) => (x === it ? { ...x, sets: a.to } : x)) : [...old.items, { ...newTemplateItem(a.ex.id), sets: a.to }];
  const rec = t0 || { s, done: new Set() };
  rec.done.add(i);
  if (!res.plan) taken.set(m, rec);
  await db.putTemplate({ ...old, items });
  undoBar($t`${old.name} geändert`, () => {
    rec.done.delete(i);
    if (!rec.done.size) taken.delete(m);
    return db.template(old.id) ? db.putTemplate(old) : false;
  });
}

function suggestionsHTML(res) {
  const cards = res.suggestions.map((s) => suggestionHTML(s, res.plan));
  const high = res.muscles.filter((m) => m.status === 'high').sort((a, b) => b.perWeek - a.perWeek);
  if (high.length) {
    cards.push(`<div class="info-note">${icon('clock')}<span><strong>${$t('Hier kannst du Zeit sparen:')}</strong> ${$t`${high.map((m) => $t`${esc(m.name)} (${fmtNum(m.perWeek, 1)} Sätze)`).join(', ')}. Bei so vielen Sätzen pro Woche bringt jeder weitere nur noch wenig und die Erholung fällt schwerer – die Zeit ist bei schwächeren Muskeln besser angelegt.`}</span></div>`);
  }
  if (!cards.length) {
    const text = res.conflicts && res.conflicts.length ? $t('Kein weiterer Muskel kommt zu kurz.') : $t('Alle Muskeln liegen im oder knapp am Zielbereich.');
    return `<div class="card empty small"><strong>${$t('Nichts Größeres auszugleichen')}</strong>${text}</div>`;
  }
  return `<div class="stack">${cards.join('')}</div>
    ${res.suggestions.some((s) => s.actions.length) ? `<p class="st-foot">${!trial('take') ? (res.plan ? $t('Tippe auf einen Vorschlag, um das Workout zu bearbeiten. Die Wirkung pro Woche ergibt sich daraus, wie oft das Workout im Plan steht.') : $t('Tippe auf einen Vorschlag, um das Workout zu bearbeiten. Die Wirkung pro Woche ergibt sich daraus, wie oft du das Workout zuletzt gemacht hast.')) : res.plan ? $t('Das Plus übernimmt den Vorschlag, ein Tipp daneben öffnet das Workout. Wie viel es pro Woche bringt, hängt davon ab, wie oft das Workout im Plan steht.') : $t('Das Plus übernimmt den Vorschlag, ein Tipp daneben öffnet das Workout. Wie viel es pro Woche bringt, hängt davon ab, wie oft du das Workout zuletzt gemacht hast.')}</p>` : ''}`;
}

// ---------- Verhaeltnisse ----------
function pairHint(p) {
  if (p.level !== 'mild' && p.level !== 'strong') return '';
  const ex = p.weak === 'a' ? p.hintA : p.hint;
  if (p.id === 'pushpull') return `${$t`Ca. ${p.need} Zugsätze pro Woche mehr`}${ex ? ` – ${ex}` : ''}.`;
  const weakName = p.weak === 'a' ? p.a : p.b;
  return `${$t`${weakName}: ca. ${p.need} ${setsWord(p.need)} pro Woche mehr`}${ex ? ` – ${ex}` : ''}.`;
}

function plyoNote(p) {
  const { push, pull } = p.plyo || {};
  if (!push && !pull) return '';
  const what = push && pull ? $t`${fmtNum(push, 1)} explosive Druck- und ${fmtNum(pull, 1)} Zugsätze`
    : push ? $t`${fmtNum(push, 1)} explosive Drucksätze` : $t`${fmtNum(pull, 1)} explosive Zugsätze`;
  return `<p class="bal-pair-note">${push ? $t`Nicht mitgezählt: ${what} pro Woche – sie beanspruchen die Schulter zusätzlich.` : $t`Nicht mitgezählt: ${what} pro Woche.`}</p>`;
}

function pairHTML(p) {
  const tot = p.av + p.bv;
  const hint = pairHint(p);
  return `<div class="bal-pair">
    <div class="bal-pair-head"><span class="bal-pair-name">${esc(p.title)}</span><span class="bal-pair-ratio">${esc(ratioText(p))}</span></div>
    <div class="bal-split" aria-hidden="true">${tot ? `<i class="a" style="flex-grow:${p.av}"></i><i class="b" style="flex-grow:${p.bv}"></i>` : '<i class="none"></i>'}</div>
    <div class="bal-pair-vals"><span><i class="bkey a"></i>${esc(p.a)} ${fmtNum(p.av, 1)}</span><span>${fmtNum(p.bv, 1)} ${esc(p.b)}<i class="bkey b"></i></span></div>
    <p class="bal-pair-verdict"><i class="bdot p-${p.level}"></i><span><strong>${PAIR_LABEL[p.level]}</strong>${hint ? `\u2003${esc(hint)}` : ''}</span></p>
    ${plyoNote(p)}
  </div>`;
}

// ---------- Alle Muskeln ----------
export function rowHTML(m, scale) {
  const t = m.target;
  const pct = (v) => Math.min(100, (v / scale) * 100);
  const st = planStatus(m); // ausserhalb des Plans gleich m.status
  const bits = [
    `<span class="bal-st"><i class="bdot b-${st}"></i>${m.tight ? $t('Zu wenig Erholung') : STATUS_LABEL[m.status]}</span>`,
    m.freq >= 0.05 ? $t`${fmtNum(m.freq, 1)}× pro Woche` : $t('nicht trainiert'),
    m.trend ? $t`Kraft ${trendHTML(m.trend.value)}` : '',
  ].filter(Boolean);
  return `<button class="row bal-row" type="button" data-muscle="${m.id}">
    <span class="grow">
      <span class="bal-row-top"><span class="row-title">${esc(m.name)}</span><span class="bal-val"><b>${fmtNum(m.perWeek, 1)}</b> / ${t.from}–${t.to}</span></span>
      <span class="bal-bar" aria-hidden="true"><i class="band" style="left:${pct(t.from).toFixed(1)}%;width:${(pct(t.to) - pct(t.from)).toFixed(1)}%"></i><i class="fill b-${st}" style="width:${pct(m.perWeek).toFixed(1)}%"></i><i class="min" style="left:${pct(t.min).toFixed(1)}%"></i></span>
      <span class="bal-sub">${bits.map((b) => `<span>${b}</span>`).join('')}</span>
    </span>${icon('chevronRight', 'chev')}
  </button>`;
}

function musclesHTML(res) {
  const ms = res.muscles.slice().sort(byNeed);
  const scale = Math.max(24, Math.ceil(Math.max(...ms.map((m) => m.perWeek)) / 4) * 4);
  const full = showAll || !trial('few'), some = full ? ms : ms.slice(0, FIRST);
  return `<div class="list">${some.map((m) => rowHTML(m, scale)).join('')}${full ? '' : `<button class="row add-row" type="button" data-bal-all><span class="grow">${$t`Alle ${ms.length} Muskeln anzeigen`}</span></button>`}</div>
    <p class="st-foot">${res.plan ? $t('Geplante effektive Sätze pro Woche gegenüber dem Zielbereich (grün hinterlegt), Strich = Minimum. Sortiert nach Handlungsbedarf.') : $t('Ø effektive Sätze pro Woche gegenüber dem Zielbereich (grün hinterlegt), Strich = Minimum. Sortiert nach Handlungsbedarf. Kraft: e1RM-Trend der Hauptübungen.')}</p>`;
}

// ---------- Erklaerung ----------
function infoHTML() {
  return `<section class="card bal-info">
    <button class="bal-info-head" type="button" data-info aria-expanded="${showInfo}">${icon('info')}<span class="grow">${$t('So wird gerechnet')}</span>${icon(showInfo ? 'chevronUp' : 'chevronDown', 'chev')}</button>
    ${showInfo ? `<div class="bal-info-body">
      <p><strong>${$t('Gezählt')}</strong>${$t(' werden erledigte Arbeitssätze aus Kraftübungen: Hauptmuskel 1 Satz, Nebenmuskel ½ Satz. Diese Zählweise passt laut einer großen Meta-Analyse am besten zu den gemessenen Muskelzuwächsen. Aufwärmsätze, Sprung- und Explosivübungen, Cardio und Mobilität zählen nicht – die Richtwerte stammen aus Studien mit Kraftsätzen nahe am Muskelversagen.')}</p>
      <p><strong>${$t('Richtwerte pro Woche:')}</strong> ${$t('Unter 4 Sätzen ist kaum Muskelaufbau zu erwarten. Mit 4–9 baust du schon solide auf, 10–15 sind das Ziel. Mehr Sätze bringen noch etwas mehr, aber jeder einzelne immer weniger: 16–19 sind viel, ab 20 zeigt die App „Überlastet“. Das ist eine Faustregel, keine gemessene Grenze; manche vertragen mehr. Vordere Schulter, Unterarme, unterer Rücken, Adduktoren und die einzelnen Bauchbereiche arbeiten bei vielen Übungen mit. Für sie gilt: solide ab 2, Ziel 4–8, überlastet ab 12.')}</p>
      <p><strong>${$t('Hauptsport:')}</strong> ${$t('Schaltest du ihn oben ein, zählt jedes Training je nach Dauer und Belastung wie einige Sätze für die Muskeln, die du beim Hauptsport gewählt hast. Bei 4 und 12 Wochen zählen die eingetragenen Trainings, im Wochenplan die festen Trainingszeiten. Das ist nur grob mit Kraftsätzen vergleichbar.')}</p>
      <p><strong>${$t('Verhältnisse:')}</strong> ${$t('Freizeit-Kraftsportler trainieren oft mehr Druck als Zug und vernachlässigen die hintere Schulter; Studien finden bei ihnen häufiger muskuläre Ungleichgewichte an der Schulter. Empfehlung: mindestens so viel Zug wie Druck. Druck/Zug und Ober-/Unterkörper zählen die Sätze nach den Hauptmuskeln der Übung, die übrigen Paare die effektiven Sätze.')}</p>
      <p><strong>${$t('Zeitraum:')}</strong> ${$t('rollierend 4 oder 12 Wochen, damit bei Split-Plänen alle Workouts drin sind – eine einzelne Woche wäre verzerrt. Kraft: bestes e1RM der letzten 4 Wochen gegenüber dem Vergleichszeitraum, gemittelt über die Hauptübungen.')}</p>
      <p><strong>${$t('Wochenplan:')}</strong> ${$t('Dieselbe Rechnung mit den geplanten statt den erledigten Sätzen. Wechseln sich Workouts an einem Tag ab, zählt ihr Schnitt. Dazu prüft die App, welche Muskeln von den Einheiten davor noch müde sind: Je mehr Sätze, desto länger die Erholung, je nach Muskel etwa 1½ bis 4 Tage. Als Beginn eines Workouts gilt deine übliche Uhrzeit.')}</p>
      <p><strong>${$t('Vorschläge:')}</strong> ${$t('höchstens 6 Sätze mehr pro Woche und Muskel als erster Schritt, verteilt auf zwei Workouts. Mehr als etwa 11 Sätze pro Muskel und Training bringen kaum zusätzlich.')}</p>
      <p><strong>${$t('Grenzen:')}</strong> ${$t('Die Werte sind Richtwerte für Muskelaufbau, für reine Kraft reichen oft weniger Sätze. Wie nah am Muskelversagen du trainierst, kann die App nicht messen, ebenso wenig Schlaf, Stress oder Muskelkater. Alles hier ist eine Empfehlung; dein Körpergefühl geht vor.')}</p>
      <p class="bal-src">${$t('Quellen: Schoenfeld, Ogborn &amp; Krieger 2017 (J Sports Sci)\u2003Iversen et al. 2021 (Sports Med)\u2003Pelland et al. 2024 (SportRxiv)\u2003Remmert et al. 2025 (SportRxiv)\u2003Kolber et al. 2009 (J Strength Cond Res)')}</p>
    </div>` : ''}
  </section>`;
}

export function emptyHTML(res) {
  if (res.plan) {
    return `<div class="empty bal-empty">${icon('calendar')}<strong>${$t('Noch kein Wochenplan')}</strong>${$t('Gib deinen Workouts feste Wochentage, dann siehst du hier, ob der Plan Muskeln vernachlässigt oder überlastet.')}
      <a class="btn btn-secondary mt-16" href="#/wochenplan">${$t('Wochenplan öffnen')}</a></div>`;
  }
  const title = !res.first ? $t('Noch keine Workouts') : !res.sessions ? $t('Kein Training im Zeitraum') : $t('Noch zu wenig Daten');
  return `<div class="empty bal-empty"><strong>${title}</strong>${esc(waitText(res))}
    ${res.sessions ? '<span class="bal-empty-sub">' + $t('Bei einem Plan mit mehreren Workouts im Wechsel wäre eine kürzere Zeitspanne nicht aussagekräftig.') + '</span>' : ''}</div>`;
}

// ---------- Kachel mit der Figur ----------
/** Lesehilfe unter der Farbskala, klappt ueber das i neben der Figur auf (wie in den Einstellungen) */
function howtoHTML(res) {
  const { std, small } = TARGETS;
  return `<div class="info-fold ${showHowto ? 'open' : ''}" id="bal-howto" ${showHowto ? '' : 'inert'}><div class="info-fold-in"><p class="bal-howto">${res.plan ? $t('Die Farbe zeigt, wie viele Sätze ein Muskel pro Woche laut Plan bekommt.') : $t('Die Farbe zeigt, wie viele Sätze ein Muskel pro Woche im Schnitt bekommen hat.')} <strong>${$t`${std.from}–${std.to} sind ideal`}</strong>${$t`, bei oft mitarbeitenden Muskeln wie Bauch oder Unterarmen reichen ${small.from}–${small.to}.`}</p></div></div>`;
}

/** Schalter je Sportart: Zaehlt sie in allen drei Zeitraeumen mit? */
function sportHTML() {
  return sports().map((sp, i) => `<div class="set-line">
      <label class="grow" for="bal-sport-${i}"><span class="row-title">${$t`${esc(sp.name)} mitzählen`}</span></label>
      <label class="switch"><input type="checkbox" id="bal-sport-${i}" data-bal-sport="${esc(sportId(sp))}" ${sportInBalance(sp) ? 'checked' : ''}><span></span></label>
    </div>`).join('');
}

function figureHTML(res, range) {
  const classes = Object.fromEntries(res.muscles.map((m) => [m.id, `b-${planStatus(m)}`]));
  return `<section class="card body-card bal-fig mt-12">
      <div class="seg sm bal-range" role="tablist" aria-label="${$t('Zeitraum')}">
        ${RANGES.map(([k, l]) => `<button type="button" data-range="${k}" class="${k === range ? 'on' : ''}" role="tab" aria-selected="${k === range}">${l}</button>`).join('')}
      </div>
      ${res.enough ? `<p class="bal-period">${esc(periodText(res))}</p>
      <div class="bal-map">${bodyMapHTML({ classes, cls: 'tappable', hit: true })}
        <button class="info-btn ${showHowto ? 'on' : ''}" type="button" data-howto aria-expanded="${showHowto}" aria-controls="bal-howto" aria-label="${$t('Was zeigen die Farben?')}">${icon('info')}</button></div>
      <div class="mt-12">${legendBalance()}</div>
      ${howtoHTML(res)}
      ${sportHTML()}` : emptyHTML(res)}
    </section>`;
}

function contentHTML(res) {
  const conf = res.plan ? conflictsHTML(res, 5) : '';
  return `
    ${res.plan ? `<div class="mt-12">${adviceHTML()}</div>` : ''}
    ${res.notes.length ? `<div class="stack mt-12">${notesHTML(res)}</div>` : ''}
    ${conf ? `<h2 class="section-title">${$t('Zu wenig Erholung')}</h2>${conf}` : ''}
    <h2 class="section-title">${$t('Vorschläge')}</h2>
    ${suggestionsHTML(res)}
    <h2 class="section-title">${$t('Verhältnisse')}</h2>
    <section class="card bal-pairs">${res.pairs.map(pairHTML).join('')}</section>
    <h2 class="section-title">${$t('Alle Muskeln')}</h2>
    ${musclesHTML(res)}`;
}

// ---------- Abschnitt ----------
/** range: '4' | '12' | 'plan' -> { html, res } */
export function balanceSection(range) {
  const res = range === 'plan' ? analyzePlan() : analyzeBalance({ weeks: Number(range) });
  const html = `
      ${figureHTML(res, range)}
      ${res.enough ? contentHTML(res) : ''}
      <div class="mt-24">${infoHTML()}</div>`;
  return { html, res };
}

/** Klicks im Abschnitt. res(): die gezeigte Auswertung, setRange(range): Zeitraum wechseln, draw(): neu zeichnen */
export function bindBalance(root, { res, setRange, draw }) {
  return [
    on(root, 'click', '[data-range]', (e, b) => { if (!b.classList.contains('on')) setRange(b.dataset.range); }),
    on(root, 'change', '[data-bal-sport]', (e, inp) => saveSport({ countBalance: inp.checked }, inp.dataset.balSport)),
    on(root, 'click', '[data-plan-move]', () => takeMove(res() && res().move)),
    on(root, 'click', '[data-info]', () => {
      showInfo = !showInfo;
      const y = window.scrollY;
      draw();
      window.scrollTo(0, y);
    }),
    on(root, 'click', '[data-howto]', (e, b) => {
      showHowto = !showHowto;
      b.classList.toggle('on', showHowto);
      b.setAttribute('aria-expanded', showHowto);
      const fold = root.querySelector('#bal-howto');
      fold.classList.toggle('open', showHowto);
      fold.inert = !showHowto;
    }),
    on(root, 'click', '[data-take]', (e, b) => { const [m, i] = b.dataset.take.split(':'); b.disabled = true; take(res(), m, Number(i)); }),
    on(root, 'click', '[data-bal-all]', () => { showAll = true; const y = window.scrollY; draw(); window.scrollTo(0, y); }),
    on(root, 'click', '[data-tpl]', (e, b) => navigate('#/vorlage/' + b.dataset.tpl)),
  ];
}
