// Bild zum Teilen nach dem Workout (Story-Format 1080 × 1920), in drei Designs:
//
//   stapel   Gewogen in Faultieren: „Heute habe ich 1.130 Faultiere gestemmt“, darunter liegt der Berg. Vergleich
//            und Menge aus lib/compare.js, der Stapel aus lib/pile.js. Schon im Design „Glut“, mit der Hauptfarbe.
//   hantel   Wie viel? Das App-Logo, beladen mit dem eigenen Workout: Das Faultier haengt an einer Hantel,
//            auf der jede Uebung eine Scheibe ist (innen die erste). Hoehe = schwerster Satz, Dicke = Zahl
//            der Saetze, Gold = neuer Rekord. So sieht jedes Workout anders aus. Dazu das Gesamtgewicht,
//            umgerechnet in Faultiere.
//   muskeln  Was? Die Koerperfigur von vorne und hinten mit den trainierten Muskeln, dazwischen stemmt
//            das Faultier mit.
//
// Das Bild ist ein SVG-String; renderShareImage() zeichnet ihn auf ein Canvas und macht ein PNG daraus.
// Alles passiert auf dem Geraet, es gibt keine Anfrage nach aussen. Was zaehlt, steht zwischen y 170 und 1780:
// Darueber und darunter legen Instagram und WhatsApp ihre eigenen Knoepfe, und in Chats
// zeigt die Vorschau nur die Mitte.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { slothArt, glutArt, logoSVG } from '../components/sloth.js';
import { figureArt } from '../components/body-map.js';
import { MUSCLE_GROUPS } from '../data/muscles.js';
import { sessionVolume, sessionWorkSets, sessionDuration, sessionRecords, doneWorkSets, setLoad } from './stats.js';
import { sessionMuscleSets } from './muscle-load.js';
import { fmtVolume, fmtInt, fmtPct, fmtNum, fmtDayMonth, fmtWeekday, dateKey, sameDay } from './format.js';
import { weighIn, thingFor, asThing } from './compare.js';
import { treeArt, starArt, trunkX } from './year-tree.js';
import { accent, toRGB, toHex, mix } from './skin.js';
import { PILE_ART, pileFor, variantOf } from '../components/pile.js';
import { esc } from './dom.js';
import { listText } from './i18n.js';

const W = 1080, H = 1920;

const DESIGNS = [
  { id: 'stapel', label: $t('Stapel') },
  { id: 'hantel', label: $t('Hantel') },
  { id: 'muskeln', label: $t('Muskeln') },
];
/** Designs, die zu diesem Workout passen: ohne trainierte Muskeln (nur Cardio) bleibt die Figur leer, ohne Gewicht der Stapel */
export const shareDesigns = (d) => DESIGNS.filter((x) => (x.id === 'muskeln' ? Object.keys(d.muscles).length : x.id === 'stapel' ? d.volume > 0 : true));

const SLOTH_KG = 5; // so viel wiegt ein Faultier ungefaehr

const FONT = "ui-rounded, 'SF Pro Rounded', -apple-system, BlinkMacSystemFont, system-ui, 'Segoe UI', Roboto, sans-serif";
const GOLD = '#FFC94D';

// ---------- Daten ----------
/** Alles, was auf den Bildern steht – live aus der Session berechnet. thing = Vergleich fuer den Stapel (lib/compare.js) */
export function shareData(s, thing = thingFor(s)) {
  // Je Uebung eine Scheibe; taucht eine Uebung zweimal auf, zaehlt sie zusammen
  const recordIds = new Set(sessionRecords(s).list.map((r) => r.exerciseId));
  const byEx = new Map();
  for (const it of s.items) {
    const ex = db.exercise(it.exerciseId);
    const sets = doneWorkSets(it);
    if (!ex || !sets.length) continue;
    const p = byEx.get(ex.id) || { sets: 0, load: 0, record: recordIds.has(ex.id) };
    p.sets += sets.length;
    p.load = Math.max(p.load, ...sets.map((x) => setLoad(x, ex, s.startedAt)));
    p.km = (p.km || 0) + sets.reduce((n, x) => n + (x.km || 0), 0);
    byEx.set(ex.id, p);
  }
  const plates = [...byEx.values()];
  // Wie in der Zusammenfassung nur Kraftsaetze; war alles Sprungtraining, zaehlt das
  let muscles = sessionMuscleSets(s);
  if (!Object.keys(muscles).length) muscles = sessionMuscleSets(s, { plyo: true });
  // Muskelgruppen, staerkste zuerst; Gruppen, die nur nebenbei mitgearbeitet haben, fallen weg
  const groups = MUSCLE_GROUPS
    .map((g) => ({ name: g.name, sets: Math.max(0, ...g.muscles.map((m) => muscles[m] || 0)) }))
    .filter((g) => g.sets > 0)
    .sort((a, b) => b.sets - a.sets);
  const top = groups.filter((g) => g.sets >= groups[0].sets * 0.4).slice(0, 3).map((g) => g.name);
  return {
    name: s.name,
    date: new Date(s.startedAt),
    ms: sessionDuration(s),
    sets: sessionWorkSets(s),
    volume: sessionVolume(s),
    km: plates.reduce((n, p) => n + p.km, 0),
    records: recordIds.size,
    plates,
    muscles,
    groups: top,
    id: s.id,
    thing,
  };
}

export const shareFileName = (s) => `training-workout-${dateKey(new Date(s.startedAt))}.png`;

/** Bildbeschreibung fuer die Vorschau */
export function shareAlt(d, design) {
  const list = (facts) => facts.map((f) => f.map(([t]) => t).join(' ')).join(', ');
  if (design === 'stapel') return `${stapelLines(d).join(' ')} ${list(stapelFacts(d))}`;
  if (design === 'muskeln') return $t`${muscleTitle(d)}: Körperfigur mit den trainierten Muskeln, ${list(muskelFacts(d))}`;
  return $t`${d.name}: Faultier an der beladenen Hantel, ${list([bigText(d), ...hantelFacts(d)])}`;
}

const dateText = (d) => `${fmtWeekday(d)}, ${fmtDayMonth(d)}`;
const muscleTitle = (d) => listText(d.groups) || d.name;

// ---------- Text ----------
// Ein Textstueck ist [text, Groesse, { weight, fill }]; mehrere stehen auf einer Grundlinie nebeneinander.
let ctx = null;
function textWidth(text, size, weight = 700) {
  ctx = ctx || document.createElement('canvas').getContext('2d');
  ctx.font = `${weight} ${size}px ${FONT}`;
  return ctx.measureText(text).width;
}
/** Groesste Schrift zwischen min und max, mit der der Text in die Breite passt */
function fit(text, width, max, min, weight = 700) {
  return Math.max(min, Math.min(max, Math.floor((max * width) / textWidth(text, max, weight))));
}
/** Zu lang, auch in der kleinsten Schrift: kuerzen */
function clip(text, width, size, weight = 700) {
  if (textWidth(text, size, weight) <= width) return text;
  let t = text;
  while (t.length > 1 && textWidth(`${t}…`, size, weight) > width) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}
const text = (x, y, str, size, { weight = 700, fill = '#fff', opacity = 1, anchor = 'middle' } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ''} text-anchor="${anchor}">${esc(str)}</text>`;

/** Textstuecke mittig nebeneinander: parts = [[text, size, { weight, fill, gap }], …] (gap: Abstand davor) */
function row(cx, y, parts) {
  const ws = parts.map(([t, size, o = {}]) => textWidth(t, size, o.weight));
  const total = ws.reduce((n, w, i) => n + w + ((parts[i][2] || {}).gap || 0), 0);
  let x = cx - total / 2;
  return parts.map(([t, size, o = {}], i) => {
    x += o.gap || 0;
    const out = text(x, y, t, size, { ...o, anchor: 'start' });
    x += ws[i];
    return out;
  }).join('');
}

/** Dauer in Stuecken: [['1','n'],['h','u'],['12','n'],['min','u']] */
function durationParts(ms) {
  const min = Math.max(1, Math.round(ms / 60000));
  const h = Math.floor(min / 60), m = min % 60;
  return [...(h ? [[String(h), 'n'], ['h', 'u']] : []), ...(m || !h ? [[String(m), 'n'], ['min', 'u']] : [])];
}
/** Die grosse Zahl: bewegtes Gewicht, sonst Strecke, sonst Dauer */
function bigText(d) {
  if (d.volume > 0) { const [v, u] = fmtVolume(d.volume).split(' '); return [[v, 'n'], [u, 'u']]; }
  if (d.km > 0) return [[fmtNum(d.km, 1), 'n'], ['km', 'u']];
  return durationParts(d.ms);
}
// Die kleinen Angaben darunter: Dauer, Saetze und je nach Design Rekorde oder Gewicht
const setsFact = (d) => [[fmtInt(d.sets), 'n'], [d.sets === 1 ? $t('Satz##Anzahl') : $t('Sätze##Anzahl'), 'u']];
const exFact = (d) => (d.plates.length ? [[[fmtInt(d.plates.length), 'n'], [d.plates.length === 1 ? $t('Übung##Anzahl') : $t('Übungen##Anzahl'), 'u']]] : []);
const hantelFacts = (d) => [
  ...(d.volume > 0 || d.km > 0 ? [durationParts(d.ms)] : []), // sonst steht die Dauer schon gross da
  setsFact(d),
  ...(d.records ? [[[fmtInt(d.records), 'n', GOLD], [d.records === 1 ? $t('Rekord##Anzahl') : $t('Rekorde##Anzahl'), 'u', GOLD]]] : exFact(d)),
];
const muskelFacts = (d) => [durationParts(d.ms), setsFact(d), ...(d.volume > 0 ? [bigText(d)] : exFact(d))];
function factsRow(y, facts, muted) {
  const parts = facts.flatMap((f, fi) => f.map(([t, kind, color], i) => [t, kind === 'n' ? 62 : 42, {
    weight: kind === 'n' ? 700 : 600,
    fill: color || (kind === 'n' ? '#fff' : muted),
    gap: i ? 11 : fi ? 58 : 0,
  }]));
  return row(W / 2, y, parts);
}

// ---------- Marke ----------
/** App-Icon und Name; ohne x mittig */
function brand(y, tile, { x: left = null, fill = '#fff', size = 112, fs = 70 } = {}) {
  const gap = size / 4;
  const w = size + gap + textWidth('SlothyCoach', fs, 700);
  const x = left ?? (W - w) / 2;
  const icon = logoSVG().replace(/^<svg [^>]*>/, '').replace('</svg>', '').replaceAll('id="bg"', 'id="icon-bg"').replaceAll('url(#bg)', tile);
  return `<clipPath id="tile"><rect width="512" height="512" rx="116"/></clipPath>
    <g transform="translate(${x} ${y}) scale(${size / 512})"><g clip-path="url(#tile)">${icon}</g></g>
    ${text(x + size + gap, y + size / 2 + fs * 0.35, 'SlothyCoach', fs, { anchor: 'start', fill })}`;
}

const svg = (defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${FONT}">
  <defs>${defs}</defs>${body}</svg>`;

// ---------- Design „Stapel“ ----------
/** Der Satz in drei Zeilen: [Anfang, Zahl, Rest] */
function stapelLines(d) {
  const { id, n, text: num } = weighIn(d.volume, d.thing);
  const one = n === 1;
  const today = sameDay(d.date, new Date());
  const rest = id === 'waschmaschine' ? (one ? $t('Waschmaschine gestemmt.') : $t('Waschmaschinen gestemmt.'))
    : id === 'kleinwagen' ? (one ? $t('Kleinwagen gestemmt.##eins') : $t('Kleinwagen gestemmt.'))
      : one ? $t('Faultier gestemmt.') : $t('Faultiere gestemmt.');
  return [today ? $t('Heute habe ich') : $t`Am ${fmtDayMonth(d.date)} habe ich`, num, rest];
}
const stapelFacts = (d) => [bigText(d), setsFact(d), durationParts(d.ms)];

function stapel(d) {
  const ink = '#15110E', muted = '#685F57', c = accent(), art = PILE_ART[d.thing];
  const [a, num, b] = stapelLines(d);
  const glow = (id, t, o) => { const h = toHex(mix(toRGB(c), [255, 255, 255], t)); return `<radialGradient id="${id}"><stop offset="0" stop-color="${h}" stop-opacity="${o}"/><stop offset=".45" stop-color="${h}" stop-opacity="${o * 0.42}"/><stop offset="1" stop-color="${h}" stop-opacity="0"/></radialGradient>`; };
  // Der Berg fuellt das Bild von unten; er darf hinter den Knoepfen von Instagram liegen, die Schrift nicht
  const top = 1000, p = pileFor(d.volume, d.thing, d.id, { w: W, h: H - top, fill: 1.06 }).settle();
  const [cx, cy] = p.center;
  const used = new Set(p.items.map((_, i) => variantOf(i, art)));
  const defs = [...used].map((v) => `<g id="pv${v}">${art.draw(v, c)}</g>`).join('');
  const berg = p.items.map((o, i) => `<use href="#pv${variantOf(i, art)}" transform="translate(${o.x.toFixed(1)} ${(top + o.y).toFixed(1)}) rotate(${(o.a * 180 / Math.PI).toFixed(1)}) scale(${p.k.toFixed(3)}) translate(${-cx} ${-cy})"/>`).join('');
  let x = 80;
  const facts = stapelFacts(d).map((f) => {
    const out = f.map(([t, kind], i) => { x += i ? 11 : 0; const s = kind === 'n' ? 58 : 40, w = kind === 'n' ? 700 : 600; const o = text(x, 856, t, s, { weight: w, fill: kind === 'n' ? ink : muted, anchor: 'start' }); x += textWidth(t, s, w); return o; }).join('');
    x += 50;
    return out;
  }).join('');
  return svg(
    `${glow('g1', 0, 0.8)}${glow('g2', 0.12, 0.6)}${glow('g3', 0.38, 0.75)}${defs}`,
    `<rect width="${W}" height="${H}" fill="#EFE6DA"/><ellipse cx="0" cy="0" rx="900" ry="900" fill="url(#g1)"/><ellipse cx="1080" cy="800" rx="620" ry="640" fill="url(#g2)"/><ellipse cx="160" cy="1920" rx="900" ry="760" fill="url(#g3)"/>
    ${brand(180, 'url(#icon-bg)', { x: 80, fill: ink, size: 76, fs: 46 })}
    ${text(76, 372, a, fit(a, 920, 72, 40), { fill: ink, anchor: 'start' })}
    ${text(66, 640, num, fit(num, 930, 330, 120, 800), { weight: 800, fill: ink, anchor: 'start' })}
    ${text(76, 752, b, fit(b, 930, 92, 50), { fill: ink, anchor: 'start' })}
    ${facts}${berg}`,
  );
}

// ---------- Design „Hantel“ ----------
function plateRects(plates, bar, inner, outer) {
  const maxLoad = Math.max(...plates.map((p) => p.load), 0);
  const room = outer - inner;
  let gap = 9;
  let ws = plates.map((p) => 24 + Math.min(p.sets, 6) * 13);
  const need = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1);
  // Viele Uebungen: schmaler, damit alle auf die Stange passen. Wenige: dicker, damit sie beladen aussieht
  const k = need > room ? room / need : Math.min(2, Math.max(1, (room * 0.7) / need));
  ws = ws.map((w) => w * k);
  if (k < 1) gap *= k;
  let x = inner, out = '';
  plates.forEach((p, i) => {
    // Wurzel: sonst waeren neben der Beinpresse alle anderen Scheiben gleich klein
    const h = 150 + 370 * (maxLoad > 0 ? Math.sqrt(p.load / maxLoad) : 0.5);
    const w = ws[i], r = Math.min(w / 2, 20);
    for (const left of [x, -x - w]) {
      out += `<rect x="${(W / 2 + left).toFixed(1)}" y="${(bar - h / 2).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${r.toFixed(1)}" fill="${p.record ? GOLD : '#fff'}"/>`;
    }
    x += w + gap;
  });
  return { out, end: x - gap };
}

function hantel(d) {
  const bar = 632, s = 5.5; // Hoehe der Stange, Groesse des Faultiers
  const { out, end } = plateRects(d.plates, bar, 172, 484);
  const half = end + 32;
  const thick = 42;
  const name = clip(d.name, 940, 60);
  const nameSize = fit(name, 940, 92, 60);
  const big = bigText(d);
  const bigSize = fit(big.map(([t]) => t).join(' '), 900, 230, 120);
  const line = d.volume > 0
    ? $t`gestemmt, so viel wie ${fmtInt(Math.max(1, d.volume / SLOTH_KG))} Faultiere`
    : $t('durchgezogen');
  return svg(
    `<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4692DC"/><stop offset="1" stop-color="#1F66B6"/></linearGradient>`,
    `<rect width="${W}" height="${H}" fill="url(#ground)"/>
    ${text(W / 2, 246, name, nameSize)}
    ${text(W / 2, 312, dateText(d.date), 42, { weight: 600, opacity: 0.85 })}
    <rect x="${W / 2 - half}" y="${bar - thick / 2}" width="${half * 2}" height="${thick}" rx="${thick / 2}" fill="#fff"/>
    ${out}
    <g transform="translate(${W / 2} ${bar - 2}) scale(${s})">${slothArt('hang', { band: '#154685' })}</g>
    ${row(W / 2, 1382, big.map(([t, k], i) => [t, k === 'n' ? bigSize : Math.round(bigSize * 0.46), { weight: k === 'n' ? 800 : 700, gap: i ? 26 : 0 }]))}
    ${text(W / 2, 1458, line, fit(line, 940, 46, 34, 600), { weight: 600, opacity: 0.92 })}
    ${factsRow(1586, hantelFacts(d), 'rgba(255,255,255,.88)')}
    ${brand(1662, 'url(#icon-bg)')}`,
  );
}

// ---------- Design „Muskeln“ ----------
const LEVELS = ['#2C4A73', '#3D78BE', '#58A6F7', '#A5D0FF'];
/** Saetze in dieser Einheit -> Stufe 0–4, dieselben Grenzen wie in der Zusammenfassung */
export const sessionLevel = (sets) => (!sets ? 0 : sets >= 6 ? 4 : sets >= 4 ? 3 : sets >= 2 ? 2 : 1);

function muskeln(d) {
  const paint = {
    skin: 'url(#skin)', line: '#33507A', crease: '#0A1B33', rim: 'rgba(255,255,255,.14)', dome: 'url(#dome)',
    muscle: (id) => { const l = sessionLevel(d.muscles[id]); return l ? LEVELS[l - 1] : '#243A5C'; },
  };
  const title = clip(muscleTitle(d), 960, 56);
  const sub = clip(d.groups.length ? `${d.name} ${dateText(d.date)}` : dateText(d.date), 960, 42, 600);
  const k = 2.42, top = 404; // Groesse und Scheitel der Figuren
  const fig = (view, cx) => `<g transform="translate(${cx - 100 * k} ${top - 11 * k}) scale(${k})"><ellipse cx="100" cy="428.6" rx="44" ry="4" fill="#000" opacity=".35"/>${figureArt(view, paint)}</g>`;
  return svg(
    `<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#13315C"/><stop offset="1" stop-color="#081B36"/></linearGradient>
    <radialGradient id="skin" cx=".5" cy=".28" r=".8"><stop offset="0" stop-color="#2A426A"/><stop offset="1" stop-color="#172C4E"/></radialGradient>
    <radialGradient id="dome" cx=".5" cy=".42" r=".66" fx=".5" fy=".18"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></radialGradient>`,
    `<rect width="${W}" height="${H}" fill="url(#ground)"/>
    ${text(W / 2, 246, title, fit(title, 960, 84, 56))}
    ${text(W / 2, 312, sub, 42, { weight: 600, fill: '#A9C3E6' })}
    ${fig('front', 270)}${fig('back', 810)}
    <g transform="translate(540 1082) scale(3.7)">${slothArt('lift')}</g>
    ${factsRow(1562, muskelFacts(d), '#A9C3E6')}
    ${brand(1662, 'url(#icon-bg)')}`,
  );
}

// ---------- Jahresrueckblick (lib/year-review.js) ----------
// Links die Zahlen, rechts der Baum des Jahres (year-tree.js), das Faultier ist fast oben
const yearFacts = (r) => [[fmtInt(r.workouts), r.workouts === 1 ? $t('Workout##Anzahl') : $t('Workouts##Anzahl')], [fmtInt(r.hours), Math.round(r.hours) === 1 ? $t('Stunde##klein') : $t('Stunden##klein')]];
export const yearText = (r) => `${$t`Mein Jahr ${r.year}`}: ${yearFacts(r).map((f) => f.join(' ')).join(', ')}${r.gain ? `, ${r.gain.ex.name} ${fmtPct(r.gain.pct)}` : ''}`;
function yearSVG(r) {
  const ink = '#15110E', muted = '#685F57', c = accent();
  const glow = (id, t, o) => { const h = toHex(mix(toRGB(c), [255, 255, 255], t)); return `<radialGradient id="${id}"><stop offset="0" stop-color="${h}" stop-opacity="${o}"/><stop offset=".45" stop-color="${h}" stop-opacity="${o * 0.42}"/><stop offset="1" stop-color="${h}" stop-opacity="0"/></radialGradient>`; };
  const left = { fill: ink, anchor: 'start' }, title = $t`Mein Jahr ${r.year}`;
  const tree = treeArt(r, toRGB(c), 76), k = 1.34, top = tree.top;
  const whale = asThing(r.volume, r.volume >= 142500 ? 'blauwal' : r.volume >= 4750 ? 'elefant' : 'faultier');
  const g = r.gain;
  const facts = [...yearFacts(r), ...(r.volume > 0 ? [[whale.num, $t`${whale.name} gestemmt`]] : []), ...(g ? [[fmtPct(g.pct), clip(g.ex.name, 480, 46, 600)]] : [])];
  const big = facts.map(([n, l], i) => { const y = 620 + i * 272; return `${text(76, y, n, fit(n, 440, 190, 90, 800), { ...left, weight: 800 })}${text(80, y + 66, l, fit(l, 470, 50, 34, 600), { ...left, fill: muted, weight: 600 })}`; }).join('');
  return svg(
    `${glow('g1', 0, 0.8)}${glow('g2', 0.12, 0.6)}${glow('g3', 0.38, 0.75)}`,
    `<rect width="${W}" height="${H}" fill="#EFE6DA"/><ellipse cx="0" cy="0" rx="900" ry="900" fill="url(#g1)"/><ellipse cx="1080" cy="800" rx="620" ry="640" fill="url(#g2)"/><ellipse cx="160" cy="1920" rx="900" ry="760" fill="url(#g3)"/>
    ${brand(180, 'url(#icon-bg)', { x: 80, fill: ink, size: 76, fs: 46 })}
    ${text(76, 372, title, fit(title, 920, 92, 50), left)}
    <path d="M0 1920V1856Q420 1752 830 1750Q980 1750 1080 1782V1920Z" fill="#6B4F3B"/>
    <g transform="translate(830 1766) scale(${k})">${tree.art}
      <g transform="translate(${trunkX(top)} ${-top - 44})">${starArt(22)}</g>
      <g transform="translate(${trunkX(top - 74)} ${-top + 74}) scale(1.2)">${glutArt(slothArt('climb'), c)}</g></g>
    ${big}`,
  );
}

const DRAW = { stapel, hantel, muskeln };
export const shareSVG = (d, design) => DRAW[design](d);

// ---------- PNG ----------
/** Zeichnet das Design und liefert ein PNG (Blob) */
export const renderShareImage = (d, design) => toPNG(shareSVG(d, design));
export const renderYearImage = (r) => toPNG(yearSVG(r));

async function toPNG(svgText) {
  const img = new Image(W, H);
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = () => reject(new Error($t('Das Bild ließ sich nicht zeichnen.')));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
  });
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.getContext('2d').drawImage(img, 0, 0, W, H);
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error($t('Das Bild ließ sich nicht speichern.')))), 'image/png');
  });
}
