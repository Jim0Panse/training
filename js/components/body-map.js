// Koerperfigur vorne + hinten als eigenes SVG. Jede Muskelregion ist eine <g data-muscle="…">
// mit linker und rechter Haelfte. Die Formen liegen in data/body-shapes.js, einmal maennlich und einmal
// weiblich; welcher Koerper erscheint, bestimmt settings.sex (Einstellungen › Geschlecht). Alle Ansichten
// zeichnen ihre Figuren hier, darum wechselt er ueberall zugleich.

import { $t } from '../lib/i18n.js';
import { MUSCLE, TARGETS } from '../data/muscles.js';
import { MALE, FEMALE } from '../data/body-shapes.js';
import { state } from '../db.js';
import { esc } from '../lib/dom.js';

const W = 200;

/** Spiegelt einen Pfad (nur absolute M/L/C/Q/S/T/Z-Befehle) an der Mittelachse. */
function mirrorD(d) {
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g);
  const out = [];
  let i = 0;
  for (const t of tokens) {
    if (/[A-Za-z]/.test(t)) { out.push(t); i = 0; continue; }
    let n = Number(t);
    if (i % 2 === 0) n = W - n;
    out.push(Math.round(n * 100) / 100);
    i++;
  }
  return out.join(' ');
}

/** Umriss: rechte Haelfte vom Scheitel bis zum Schritt, gespiegelt wieder hinauf (nur C-Kurven) */
function buildOutline(right) {
  const nums = right.match(/-?\d*\.?\d+/g).map(Number);
  const pts = [];
  for (let i = 0; i < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
  const left = pts.map(([x, y]) => [W - x, y]).reverse();
  const all = pts.concat(left.slice(1));
  let d = `M${all[0]}`;
  for (let i = 1; i < all.length; i += 3) d += ` C${all[i]} ${all[i + 1]} ${all[i + 2]}`;
  return d + ' Z';
}

function prepare(shapes) {
  const muscles = (list) => list.map((m) => ({ id: m.id, paths: m.d.flatMap((p) => [p, mirrorD(p)]) }));
  const seps = (list) => list.flatMap((p) => [p, mirrorD(p)]);
  return {
    outline: buildOutline(shapes.outline),
    front: { muscles: muscles(shapes.front), seps: seps(shapes.frontSeps) },
    back: { muscles: muscles(shapes.back), seps: seps(shapes.backSeps) },
  };
}
const BODIES = { m: prepare(MALE), w: prepare(FEMALE) };
const LABEL = { front: $t('Vorne'), back: $t('Hinten') };
/** Muskeln, die man in einer Ansicht ('front', 'back') sieht */
export const musclesIn = (view) => new Set(BODIES[bodySex()][view].muscles.map((m) => m.id));
/** Gewaehlter Koerper: 'm' (Vorgabe) oder 'w' */
export const bodySex = () => (state.settings.sex === 'w' ? 'w' : 'm');

// Verlaeufe fuer die Plastik (einmal pro Dokument, Farben kommen aus dem CSS):
// Haut hell in der Brustmitte, dunkler nach aussen; jeder Muskel als Woelbung mit Glanz oben
// und Schatten am Rand; weicher Bodenschatten unter den Fuessen.
let defsReady = false;
function ensureDefs() {
  if (defsReady || typeof document === 'undefined' || !document.body) return;
  defsReady = true;
  document.body.insertAdjacentHTML('beforeend', `<svg class="body-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
    <radialGradient id="bf-skin" cx=".5" cy=".28" r=".8"><stop offset="0" class="bf-skin-hi"/><stop offset="1" class="bf-skin-lo"/></radialGradient>
    <radialGradient id="bf-dome" cx=".5" cy=".42" r=".66" fx=".5" fy=".18">
      <stop offset="0" stop-color="#fff" class="bf-dome-hi"/>
      <stop offset=".5" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".8" stop-color="#000" class="bf-dome-mid"/>
      <stop offset="1" stop-color="#000" class="bf-dome-lo"/>
    </radialGradient>
    <radialGradient id="bf-floor"><stop offset="0" stop-color="#000" class="bf-floor-c"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    ${DOTS.map(([id, r, core]) => `<pattern id="gp-${id}" width="${PITCH}" height="${PITCH}" patternUnits="userSpaceOnUse">${id === 'skin' || id === '0' ? '' : `<rect class="gpc-${id} gp-base" width="${PITCH}" height="${PITCH}"/>`}<circle class="gpc gpc-${id}" cx="${PITCH / 2}" cy="${PITCH / 2}" r="${r}"/>${core ? `<circle class="gpc-core" cx="${PITCH / 2}" cy="${PITCH / 2}" r="${core}"/>` : ''}</pattern>`).join('')}
  </defs></svg>`);
}

// Test-Design „Glut“ (css/skin.css): Muskeln als Punktraster wie in der Vorlage, nur feiner (Raster 2,6 statt
// 4 Einheiten), damit jeder Muskel mit seiner Kontur erkennbar bleibt. Je Stufe ein Muster: mehr Saetze =
// groessere Punkte, darunter eine zarte Flaeche in derselben Farbe. Die Farben setzt das CSS (.gpc-…), so folgen sie Schema und Hauptfarbe.
const PITCH = 2.6;
const DOTS = [
  ['skin', 0.42], ['0', 0.5], ['l1', 0.62], ['l2', 0.78], ['l3', 0.94], ['l4', 1.08, 0.42],
  ['tired', 1.0], ['almost', 0.86], ['fresh', 0.72], ['full', 0.98], ['pri', 1.08, 0.42], ['sec', 0.78],
  ['b-low', 0.8], ['b-mid', 0.84], ['b-ok', 0.88], ['b-much', 0.98], ['b-high', 1.08],
];

/**
 * Ein SVG fuer eine Ansicht. classes: { muscleId: 'l1' | 'tired' | 'pri' … }
 * hit: unsichtbar vergroesserte Tippflaechen (liegen unter den Muskeln, schlucken also nur Tipps daneben).
 * sex: 'm' | 'w', sonst wie in den Einstellungen.
 */
export function figureSVG(view, classes = {}, { hit = false, sex = bodySex() } = {}) {
  ensureDefs();
  const { outline, [view]: v } = BODIES[sex];
  const paths = (m, cls = '') => m.paths.map((p) => `<path${cls ? ` class="${cls}"` : ''} d="${p}"/>`).join('');
  return `<svg class="body-fig" data-view="${view}" viewBox="26 6 148 426" role="img" aria-label="${$t`Körper ${LABEL[view]}`}">
    <ellipse class="floor" cx="100" cy="428.6" rx="38" ry="3.4"/>
    <path class="silhouette" d="${outline}"/>
    ${hit ? `<g class="hits">${v.muscles.map((m) => `<g class="hit" data-muscle="${m.id}">${paths(m)}</g>`).join('')}</g>` : ''}
    ${v.muscles.map((m) => `<g class="m ${classes[m.id] || ''}" data-muscle="${m.id}"><title>${esc(MUSCLE[m.id].name)}</title>${paths(m)}${paths(m, 'sh')}</g>`).join('')}
    <g class="seps">${v.seps.map((p) => `<path d="${p}"/>`).join('')}</g>
    <path class="rim" d="${outline}"/>
  </svg>`;
}

/** Die Formen einer Ansicht fuer Bilder ausserhalb der App (lib/share-image.js): { outline, muscles: [{ id, paths }], seps } */
export const figurePaths = (view, sex = bodySex()) => ({ outline: BODIES[sex].outline, ...BODIES[sex][view] });

/** Vorder- und Rueckansicht nebeneinander. */
export function bodyMapHTML({ classes = {}, labels = true, cls = '', views = ['front', 'back'], hit = false } = {}) {
  return `<div class="body-map ${cls}">${views.map((v) => `<figure>${figureSVG(v, classes, { hit })}${labels ? `<figcaption>${LABEL[v]}</figcaption>` : ''}</figure>`).join('')}</div>`;
}

/**
 * Alle Figuren in root gegen die des gewaehlten Koerpers tauschen, Farben und Tippflaechen bleiben.
 * Noetig fuer schon gezeichnete Seiten, die nicht neu gebaut werden: die Abzuege fuers Zurueckwischen.
 */
export function swapFigures(root) {
  root.querySelectorAll('svg.body-fig:not(.charge)').forEach((old) => {
    const classes = {};
    old.querySelectorAll('.m[data-muscle]').forEach((g) => { classes[g.dataset.muscle] = [...g.classList].filter((c) => c !== 'm').join(' '); });
    const t = document.createElement('template');
    t.innerHTML = figureSVG(old.dataset.view, classes, { hit: !!old.querySelector('.hits') });
    old.replaceWith(t.content.firstElementChild);
  });
}

const TURN_MS = 320, GROW_MS = 420, GROW = 1.03;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const scaleNow = (n) => (n && parseFloat(getComputedStyle(n).scale)) || 1;
/** Kurz minimal groesser und wieder zurueck, von der Groesse aus, die es gerade hat */
const grow = (n, from = 1) => { if (!still()) n.animate([{ scale: from, easing: 'ease-out' }, { scale: GROW, offset: 0.4, easing: 'ease-in-out' }, { scale: 1 }], { duration: GROW_MS }); };

/** Andere Ansicht derselben Figuren (Woche, Erholung, Balance): draw zeichnet neu, dann werden sie kurz minimal groesser */
export function growFigures(root, draw) {
  const from = scaleNow(root.querySelector('.body-map .body-fig'));
  draw();
  root.querySelectorAll('.body-map .body-fig').forEach((n) => grow(n, from));
}

/**
 * Umschalter Vorne/Hinten: Die Figur in box (eine einzelne) blendet weich in die andere Ansicht ueber. Die neue kommt
 * schnell, die alte geht spaet, so ueberlappen beide kurz und der Umriss bleibt stehen. Wer mittendrin zurueckschaltet,
 * bekommt dieselbe Figur zurueck, von dort aus, wo sie gerade war. Dabei wird sie kurz minimal groesser (grow).
 */
export function turnFigure(box, view, classes = {}) {
  const old = box.querySelector('.body-fig:not(.leaving)');
  if (!old || old.dataset.view === view) return;
  const now = (n) => Number(getComputedStyle(n).opacity);
  const from = now(old);
  let next = box.querySelector('.body-fig.leaving');
  let start = 0;
  if (next) { start = now(next); next.classList.remove('leaving'); applyClasses(next, classes); } else {
    const t = document.createElement('template');
    t.innerHTML = figureSVG(view, classes, { hit: !!old.querySelector('.hits') });
    next = t.content.firstElementChild;
    old.after(next);
  }
  [old, next].forEach((n) => n.getAnimations().forEach((a) => a.cancel()));
  if (still()) { old.remove(); return; }
  const both = old.parentElement, size = scaleNow(both);
  both.getAnimations().forEach((a) => a.cancel());
  grow(both, size);
  old.classList.add('leaving');
  next.animate([{ opacity: start }, { opacity: 1 }], { duration: TURN_MS, easing: 'cubic-bezier(.2, .7, .4, 1)' });
  old.animate([{ opacity: from }, { opacity: 0 }], { duration: TURN_MS, easing: 'cubic-bezier(.6, 0, .8, .3)' }).onfinish = () => { if (old.classList.contains('leaving')) old.remove(); };
}

const CHARGE_MS = 2500; // so lange wie die Bewegungen chg-… in css/app.css
/**
 * Erholung geoeffnet: Die erholten Muskeln (.fresh) laden sich wie ein Akku von den Fuessen bis zu den Schultern gruen
 * auf, die anderen bleiben, wie sie sind (Wunsch des Nutzers). Sind sie voll, hebt sich in der Legende „Erholt“ hervor: So ist ohne Text
 * klar, was Gruen heisst. Nur beim Oeffnen der Ansicht, nicht bei jedem Neuzeichnen. Das volle Gruen ist eine zweite
 * Figur (.charge) ueber der ersten, nur mit den erholten Muskeln; eine Maske im CSS gibt sie von unten her frei.
 */
export function recharge(root) {
  if (still()) return;
  root.querySelectorAll('.body-map').forEach((map) => {
    if (!map.querySelector('.m.fresh')) return;
    const legend = root.querySelector('.legend-scale'); // auf Start liegt sie nicht direkt neben der Figur
    const tops = [...map.querySelectorAll('.body-fig')].map((fig) => {
      const top = fig.cloneNode(false);
      top.classList.add('charge');
      ['role', 'aria-label'].forEach((a) => top.removeAttribute(a));
      top.setAttribute('aria-hidden', 'true');
      fig.querySelectorAll('.m.fresh').forEach((g) => { const c = g.cloneNode(true); c.removeAttribute('data-muscle'); c.querySelectorAll('title, .sh').forEach((n) => n.remove()); top.append(c); });
      fig.after(top);
      return top;
    });
    const both = [map, legend].filter(Boolean);
    both.forEach((n) => { n.dataset.once = 'charging'; n.classList.add('charging'); }); // im Abzug fuers Zurueckwischen nicht noch einmal (router.js)
    setTimeout(() => {
      tops.forEach((n) => n.remove());
      both.forEach((n) => { n.classList.remove('charging'); delete n.dataset.once; });
    }, CHARGE_MS);
  });
}
/** Faerbt eine bestehende Figur neu, ohne sie neu aufzubauen. */
export function applyClasses(root, classes = {}) {
  root.querySelectorAll('.m[data-muscle]').forEach((g) => {
    g.setAttribute('class', `m ${classes[g.dataset.muscle] || ''}`);
  });
}

// ---------- Farbstufen ----------
/** Woche: 0 / 1–5 / 6–10 / 11–15 / 16+ effektive Saetze */
export function weekLevel(sets) {
  if (!sets || sets <= 0) return '';
  if (sets < 6) return 'l1';
  if (sets < 11) return 'l2';
  if (sets < 16) return 'l3';
  return 'l4';
}
export function weekClasses(setsByMuscle) {
  const c = {};
  Object.entries(setsByMuscle || {}).forEach(([id, s]) => { c[id] = weekLevel(s); });
  return c;
}

/**
 * Legende als schmale Farbskala: ein Band aus gleich breiten Feldern, darunter je Feld die Beschriftung.
 * Fuer Stufen mit Reihenfolge (Saetze, Erholung, Balance); Haupt-/Nebenmuskel bleiben Chips.
 */
function scaleLegend(label, items) {
  return `<div class="legend legend-scale" role="group" aria-label="${label}" style="--n:${items.length}">
    ${items.map(([c], k) => `<i class="sw ${c} ${k === items.length - 1 ? 'end' : ''}" aria-hidden="true"></i>`).join('')}
    ${items.map(([, t, n]) => `<span>${t}${n ? `<small>${n}</small>` : ''}</span>`).join('')}
  </div>`;
}
export function legendWeek() {
  return scaleLegend($t('Legende: Sätze pro Woche'), [['', '0'], ['l1', '1–5'], ['l2', '6–10'], ['l3', '11–15'], ['l4', '16+']]);
}
export function legendRecovery() {
  return scaleLegend($t('Legende: Erholung'), [['fresh', $t('Erholt')], ['almost', $t('Fast erholt')], ['tired', $t('Ermüdet')]]);
}
/** Mit den Saetzen pro Woche der grossen Muskeln (TARGETS.std). Im Plan heisst Rot auch: zu wenig Erholung */
export function legendBalance() {
  const t = TARGETS.std;
  return scaleLegend($t('Legende: Muskelbalance, Sätze pro Woche'), [['b-low', $t('Wenig'), `0–${t.min - 1}`], ['b-mid', $t('Solide'), `${t.min}–${t.from - 1}`],
    ['b-ok', $t('Ziel'), `${t.from}–${t.to}`], ['b-much', $t('Viel'), `${t.to + 1}–${t.over - 1}`], ['b-high', $t('Überlastet'), `${t.over}+`]]);
}
export function legendSelect() {
  return `<div class="legend"><span class="pill"><i class="sw pri"></i>${$t('Hauptmuskel')}</span><span class="pill"><i class="sw sec"></i>${$t('Nebenmuskel')}</span></div>`;
}
