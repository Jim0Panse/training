// Bild zum Teilen nach dem Workout (Story-Format 1080 × 1920), in fuenf Designs, alle vor dem Himmel der
// App zur Uhrzeit des Workouts, mit der Hauptfarbe und mit dem Faultier, jedes hell und dunkel (LOOK). Oben steht immer die Marke:
//
//   workout  Was habe ich gemacht? Das bewegte Gewicht gross, darunter eine Karte mit allen Uebungen (Saetze und
//            bester Satz) und drei Kacheln. Das Faultier sitzt auf der Karte.
//   ring     Jeder Satz ein Strahl aus Punkten, das Faultier stemmt in der Mitte.
//   muskeln  Was war dran? Der Koerper von vorne und hinten als Punktraster, trainierte Muskeln gluehen;
//            dazwischen stemmt das Faultier mit.
//   bon      Das Workout als Kassenbon, mit einem Strich im Strichcode je Satz.
//   rekord   Nur mit einem Rekord: die Zahl als Lichtpunkte, das Faultier sitzt obendrauf.
//   stapel   Zurzeit nicht zur Auswahl (Wunsch des Nutzers) und nur hell: „Heute habe ich 1.130 Faultiere gestemmt“,
//            darunter liegt der Berg. Vergleich und Menge aus lib/compare.js, der Stapel aus lib/pile.js.
//            Zum Zurueckholen reicht ein Eintrag in DESIGNS.
//
// Das Bild ist ein SVG-String; renderShareImage() zeichnet ihn auf ein Canvas und macht ein PNG daraus.
// Alles passiert auf dem Geraet, es gibt keine Anfrage nach aussen. Was zaehlt, steht zwischen y 170 und 1780:
// Darueber und darunter legen Instagram und WhatsApp ihre eigenen Knoepfe, und in Chats
// zeigt die Vorschau nur die Mitte.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { slothArt, glutArt, logoSVG } from '../components/sloth.js';
import { figurePaths } from '../components/body-map.js';
import { MUSCLE_GROUPS } from '../data/muscles.js';
import { sessionVolume, sessionWorkSets, sessionDuration, sessionRecords, doneWorkSets, setLoad, setVolume, fmtSec } from './stats.js';
import { sessionMuscleSets } from './muscle-load.js';
import { fmtVolume, fmtInt, fmtPct, fmtNum, fmtKg, fmtW, wu, fmtDayMonth, fmtDateNum, fmtTime, dateKey, sameDay } from './format.js';
import { weighIn, thingFor, asThing } from './compare.js';
import { treeArt, starArt, trunkX } from './year-tree.js';
import { accent as appAccent, onColor, toRGB, toHex, mix } from './skin.js';
import { PILE_ART, pileFor, variantOf } from '../components/pile.js';
import { esc } from './dom.js';
import { listText } from './i18n.js';

const W = 1080, H = 1920;

const DESIGNS = [
  { id: 'workout', label: $t('Workout') },
  { id: 'ring', label: $t('Ring') },
  { id: 'muskeln', label: $t('Muskeln') },
  { id: 'bon', label: $t('Bon') },
  { id: 'rekord', label: $t('Rekord') },
];
/** Designs, die zu diesem Workout passen: ohne trainierte Muskeln (nur Cardio) bleibt die Figur leer, ohne Gewicht der Stapel, ohne Saetze Ring und Bon */
export const shareDesigns = (d) => DESIGNS.filter((x) => (x.id === 'ring' || x.id === 'bon' ? d.rows.length : x.id === 'muskeln' ? Object.keys(d.muscles).length : x.id === 'stapel' ? d.volume > 0 : x.id === 'rekord' ? d.best : true));

const FONT = "ui-rounded, 'SF Pro Rounded', -apple-system, BlinkMacSystemFont, system-ui, 'Segoe UI', Roboto, sans-serif";

// ---------- Daten ----------
/** Alles, was auf den Bildern steht – live aus der Session berechnet. thing = Vergleich fuer den Stapel (lib/compare.js) */
export function shareData(s, thing = thingFor(s)) {
  // Je Uebung eine Zeile; taucht eine Uebung zweimal auf, zaehlt sie zusammen
  const records = sessionRecords(s).list, recordIds = new Set(records.map((r) => r.exerciseId));
  const byEx = new Map();
  for (const it of s.items) {
    const ex = db.exercise(it.exerciseId);
    const sets = doneWorkSets(it);
    if (!ex || !sets.length) continue;
    const p = byEx.get(ex.id) || { ex, all: [] };
    p.all.push(...sets);
    byEx.set(ex.id, p);
  }
  const rows = [...byEx.values()].map(({ ex, all }) => ({ name: ex.name, sets: all.length, value: topValue(all, ex, s.startedAt), record: recordIds.has(ex.id), ...amounts(all, ex, s.startedAt) }));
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
    km: rows.reduce((n, p) => n + p.km, 0),
    records: recordIds.size,
    best: bestRecord(records, byEx),
    rows,
    muscles,
    groups: top,
    id: s.id,
    thing,
  };
}

/** Fuer Ring und Bon: Summen einer Uebung, schwerstes Gewicht als Text (top) und je Satz bewegte Last (kgs) und Mass fuer den Vergleich (loads) */
function amounts(sets, ex, date) {
  const sum = (k) => sets.reduce((n, x) => n + (x[k] || 0), 0), kgs = sets.map((x) => setLoad(x, ex, date)), kg = Math.max(...sets.map((x) => x.kg || 0));
  const loads = [kgs, ...['reps', 'km', 'seconds'].map((k) => sets.map((x) => x[k] || 0))].find((l) => l.some((v) => v > 0)) || kgs;
  return { km: sum('km'), reps: sum('reps'), sec: sum('seconds'), volume: sets.reduce((n, x) => n + setVolume(x, ex, date), 0), kgs, loads, top: kg > 0 ? `${ex.tracking === 'zusatzgewicht_wdh' ? '+' : ''}${fmtKg(kg)} ${wu()}` : '' };
}

/** Bester Satz einer Uebung in Stuecken: [['85','n'],['kg','u']], ohne Gewicht Wiederholungen, Zeit oder Strecke */
function topValue(sets, ex, date) {
  const top = sets.reduce((a, b) => (setLoad(b, ex, date) > setLoad(a, ex, date) ? b : a));
  const km = Math.max(...sets.map((x) => x.km || 0)), sec = Math.max(...sets.map((x) => x.seconds || 0)), reps = Math.max(...sets.map((x) => x.reps || 0));
  if (top.kg > 0) return [[`${ex.tracking === 'zusatzgewicht_wdh' ? '+' : ''}${fmtKg(top.kg)}`, 'n'], [wu(), 'u']];
  if (km > 0) return [[fmtNum(km, 2), 'n'], ['km', 'u']];
  if (reps > 0) return [[fmtInt(reps), 'n'], [$t('Wdh.'), 'u']];
  if (sec > 0) { const [n, u] = fmtSec(sec).split(' '); return [[n, 'n'], [u, 'u']]; }
  return [['–', 'u']];
}

/** Der Rekord fuers Bild: am liebsten hoechstes Gewicht, sonst das naechste, was man ohne Erklaerung versteht.
 *  num steht riesig da, unit darunter, plus ist der Zuwachs. Reine Volumen-Rekorde sagen Fremden nichts: null */
const RANK = ['weight', 'reps', 'seconds', 'km', 'e1rm'];
function bestRecord(list, byEx) {
  const [r] = list.filter((x) => RANK.includes(x.type) && byEx.has(x.exerciseId))
    .sort((a, b) => RANK.indexOf(a.type) - RANK.indexOf(b.type) || b.value / (b.prev || 1) - a.value / (a.prev || 1));
  if (!r) return null;
  const { ex, all } = byEx.get(r.exerciseId), up = r.prev > 0 ? r.value - r.prev : 0, base = { name: ex.name };
  const plus = (t) => (up > 0 ? `+${t}` : '');
  if (r.type === 'weight') {
    const reps = Math.max(0, ...all.filter((x) => x.kg === r.value).map((x) => x.reps || 0));
    return { ...base, num: fmtKg(r.value), unit: reps ? `${wu()} × ${reps}` : wu(), plus: plus(`${fmtKg(up)} ${wu()}`) };
  }
  if (r.type === 'reps') return { ...base, num: fmtInt(r.value), unit: r.kg > 0 ? $t`Wdh. bei ${fmtKg(r.kg)} ${wu()}` : $t('Wdh.'), plus: plus(fmtInt(up)) };
  if (r.type === 'seconds') { const [n, u] = fmtSec(r.value).split(' '); return { ...base, num: n, unit: u, plus: plus(fmtSec(up)) }; }
  if (r.type === 'km') return { ...base, num: fmtNum(r.value, 2), unit: 'km', plus: plus(`${fmtNum(up, 2)} km`) };
  return { ...base, num: fmtW(r.value, 0), unit: $t`${wu()} geschätztes Maximum`, plus: plus(`${fmtW(up, 1)} ${wu()}`) };
}

export const shareFileName = (s) => `training-workout-${dateKey(new Date(s.startedAt))}.png`;

/** Bildbeschreibung fuer die Vorschau */
export function shareAlt(d, design) {
  const list = (facts) => facts.map((f) => f.map(([t]) => t).join(' ')).join(', ');
  if (design === 'stapel') return `${stapelLines(d).join(' ')} ${list(stapelFacts(d))}`;
  if (design === 'muskeln') return $t`${muscleTitle(d)}: Körperfigur mit den trainierten Muskeln, ${list(muscleFacts(d))}`;
  if (design === 'ring') return $t`${d.name}: Ring aus Punkten mit einem Strahl je Satz, ${list([bigText(d), ...ringFacts(d)])}`;
  if (design === 'bon') return $t`Kassenbon: ${d.name}, ${d.rows.map((e) => `${e.name} ${bonValue(e)}${e.volume > 0 ? ` ${wu()}` : ''}`).join(', ')}, Summe ${bonSum(d)}`;
  if (design === 'rekord') return `${$t('Neuer Rekord')}: ${d.best.name}, ${d.best.num} ${d.best.unit}`;
  return `${d.name}: ${list([bigText(d), ...workoutTiles(d).map(([p, l]) => [...p, [l]])])}`;
}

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
// Die kleinen Angaben
const setsFact = (d) => [[fmtInt(d.sets), 'n'], [d.sets === 1 ? $t('Satz##Anzahl') : $t('Sätze##Anzahl'), 'u']];
const exFact = (d) => (d.rows.length ? [[[fmtInt(d.rows.length), 'n'], [d.rows.length === 1 ? $t('Übung##Anzahl') : $t('Übungen##Anzahl'), 'u']]] : []);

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

// ---------- Himmel ----------
// Hintergrund und Hauptfarbe sind die der App zur Uhrzeit des Workouts (js/sky.js): morgens trainiert, Morgenhimmel auf dem Bild
let SKY = null; // gilt, solange shareSVG() zeichnet
const accent = () => (SKY ? SKY.accent : appAccent());
/** Grund eines Bildes: { defs, bg }. Ist der Himmel ausgeschaltet, wie frueher die Glut: y = Mitte des Scheins, soft = weniger Farbe, o = Staerke im Dunkeln */
function ground(L, y, soft, o) {
  if (SKY) return skyGround(L.dark);
  if (L.dark) return { defs: NIGHT_DEFS(o), bg: night(y) };
  return soft ? { defs: SOFT_DEFS(), bg: softPaper(y) } : { defs: PAPER_DEFS(), bg: PAPER };
}
/** Derselbe Himmel wie hinter der App. Sterne nur da, wo keine Schrift steht: Neben ihr saehen sie wie Punkte aus */
function skyGround(dark) {
  const s = SKY, c = toHex(s.glow), n = (v) => Math.round(v);
  const rad = (id, o) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o.toFixed(3)}"/><stop offset=".54" stop-color="${c}" stop-opacity="${(o * 0.34).toFixed(3)}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  const at = (id, [x, y, w, h]) => spot(id, n((x * W) / 100), n((y * H) / 100), n(w * W * 0.0078), n(h * H * 0.0078));
  const stars = dark && s.night > 0.02 ? s.stars.filter(([x, y]) => y < 9.4 || y > 25 || (x > 55 && x < 67)).map(([x, y, r, o]) => `<circle cx="${(x * W) / 100}" cy="${(y * H) / 100}" r="${(r * 2.6).toFixed(1)}" fill="#E2E8FF" opacity="${(Math.min(1, o * 1.4) * s.night).toFixed(2)}"/>`).join('') : '';
  return {
    defs: `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${toHex(s.top)}"/><stop offset=".52" stop-color="${toHex(s.mid)}"/><stop offset="1" stop-color="${toHex(s.low)}"/></linearGradient>${rad('sun', s.k * (1 - s.night))}${rad('moon', s.k * s.night)}`,
    bg: `<rect width="${W}" height="${H}" fill="url(#sky)"/>${s.night < 0.98 ? at('sun', s.sun) : ''}${s.night > 0.02 ? at('moon', s.moon) : ''}${stars}`,
  };
}

// ---------- Gemeinsames ----------
const INK = '#15110E', MUTED = '#685F57', NIGHT = '#0E0C0A', LIGHT = '#F4EEE7', DIM = '#A39A91';
const CORE = [255, 236, 214]; // heller Kern der Glut
const NIGHT_RGB = [14, 12, 10];
const tone = (t, to = [255, 255, 255]) => toHex(mix(toRGB(accent()), to, t));
/** Weicher Lichtfleck; ohne Filter, damit iOS ihn auch im SVG-Bild sicher zeichnet */
const glow = (id, color, o) => `<radialGradient id="${id}"><stop offset="0" stop-color="${color}" stop-opacity="${o}"/><stop offset=".45" stop-color="${color}" stop-opacity="${(o * 0.42).toFixed(3)}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
const spot = (id, x, y, rx, ry = rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`;
const PAPER_DEFS = () => glow('g1', tone(0), 0.8) + glow('g2', tone(0.12), 0.6) + glow('g3', tone(0.38), 0.75);
const PAPER = `<rect width="${W}" height="${H}" fill="#EFE6DA"/>${spot('g1', 0, 0, 900)}${spot('g2', 1080, 800, 620, 640)}${spot('g3', 160, 1920, 900, 760)}`;
const NIGHT_DEFS = (o = 0.42) => glow('g1', tone(0), o) + glow('g2', tone(0.1), 0.26);
const night = (y = 760) => `<rect width="${W}" height="${H}" fill="${NIGHT}"/>${spot('g1', W / 2, y, 900, 860)}${spot('g2', 1000, 120, 700, 480)}`;
/** Kopfzeile aller Designs: links die Marke, rechts der Tag */
const header = (d, L, day = true) => brand(180, 'url(#icon-bg)', { x: 80, fill: L.ink, size: 76, fs: 46 })
  + (day ? text(W - 80, 234, fmtDayMonth(d.date), 40, { weight: 600, fill: L.mute, anchor: 'end' }) : '');
/** Hell und dunkel: Farben und Glasflaechen. on = Farbe der Schrift in der Hauptfarbe */
const LOOK = {
  hell: { ink: INK, mute: MUTED, on: () => tone(0.34, [21, 17, 14]), glass: [0.52, 0.75], shade: ['#5A2A0C', 0.16] },
  dunkel: { dark: true, ink: LIGHT, mute: DIM, on: () => tone(0.15), glass: [0.08, 0.15], shade: ['#000000', 0.26] },
};
/** Helles Papier mit weniger Farbe, wo selbst etwas glueht */
const softPaper = (y) => `<rect width="${W}" height="${H}" fill="#F3ECE2"/>${spot('g3', W / 2, y, 900, 860)}${spot('g1', 1000, 60, 640, 420)}`;
const SOFT_DEFS = () => glow('g1', tone(0.1), 0.62) + glow('g3', tone(0.5), 0.5);
const slothAt = (pose, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${glutArt(slothArt(pose), accent())}</g>`;
/** Stuecke [[Text, 'n'|'u'], …] nebeneinander, Zahl gross und Einheit klein */
const pieces = (parts, n, u, fill, mute, gap = 0.17) => parts.map(([t, k], i) => [t, k === 'n' ? n : u, { weight: k === 'n' ? 800 : 600, fill: k === 'n' ? fill : mute, gap: i ? Math.round(n * gap) : 0 }]);
const partsWidth = (ps) => ps.reduce((n, [t, s, o]) => n + o.gap + textWidth(t, s, o.weight), 0);
const heading = (str, y, max, min, fill, width = 920) => { const t = clip(str, width, min, 800); return text(76, y, t, fit(t, width, max, min, 800), { weight: 800, fill, anchor: 'start' }); };

// ---------- Design „Workout“ ----------
const MAX_ROWS = 7;
/** Kacheln unten: Dauer und Saetze, dazu Rekorde oder Uebungen; die Dauer nur, wenn sie nicht schon gross oben steht */
const workoutTiles = (d) => [
  ...(d.volume > 0 || d.km > 0 ? [[durationParts(d.ms), $t('Dauer')]] : [[[[fmtInt(d.rows.length), 'n']], d.rows.length === 1 ? $t('Übung##Anzahl') : $t('Übungen##Anzahl')]]),
  [[[fmtInt(d.sets), 'n']], d.sets === 1 ? $t('Satz##Anzahl') : $t('Sätze##Anzahl')],
  ...(d.records ? [[[[fmtInt(d.records), 'n']], d.records === 1 ? $t('Rekord##Anzahl') : $t('Rekorde##Anzahl'), true]]
    : d.volume > 0 || d.km > 0 ? [[[[fmtInt(d.rows.length), 'n']], d.rows.length === 1 ? $t('Übung##Anzahl') : $t('Übungen##Anzahl')]] : []),
];
const setsText = (n) => `${fmtInt(n)} ${n === 1 ? $t('Satz##Anzahl') : $t('Sätze##Anzahl')}`;

function workout(d, L) {
  const rows = d.rows.length > MAX_ROWS ? d.rows.slice(0, MAX_ROWS - 1) : d.rows, more = d.rows.length - rows.length;
  const lines = rows.length + (more ? 1 : 0);
  const X = 80, CW = W - 2 * X, pad = 42, tileH = 172, gap = 24, cap = 78; // cap: Zeile ueber der Liste, in sie haengen die Fuesse des Faultiers
  const rh = Math.min(124, 690 / Math.max(1, lines)), cardH = cap + lines * rh + 10;
  // Wenige Uebungen: Alles unter der Kopfzeile rueckt etwas zur Mitte
  const top = 772 + Math.min(150, Math.max(0, 1752 - (772 + cardH + gap + tileH)) / 2);
  const ns = Math.min(44, rh * 0.38), ss = Math.min(33, rh * 0.3), vs = Math.min(54, rh * 0.46), pillInk = onColor(accent());
  const list = text(X + pad, top + 58, $t('Bester Satz je Übung'), 32, { weight: 600, fill: L.mute, anchor: 'start' }) + rows.map((r, i) => {
    const y = top + cap + i * rh, mid = y + rh / 2;
    const val = pieces(r.value, vs, vs * 0.64, L.ink, L.mute), vw = partsWidth(val);
    const room = CW - 2 * pad - vw - 32, sub = setsText(r.sets), sw = textWidth(sub, ss, 600);
    const pt = $t('Rekord'), pw = textWidth(pt, ss * 0.86, 700) + ss * 0.95;
    return `<path d="M${X + pad} ${y}H${X + CW - pad}" stroke="${L.ink}" stroke-opacity=".12" stroke-width="2"/>
      ${text(X + pad, mid - ss * 0.18, clip(r.name, room, ns * 0.76), fit(r.name, room, ns, ns * 0.76), { fill: L.ink, anchor: 'start' })}
      ${text(X + pad, mid + ss * 1.12, sub, ss, { weight: 600, fill: L.mute, anchor: 'start' })}
      ${r.record ? `<rect x="${X + pad + sw + 18}" y="${mid + ss * 0.17}" width="${pw}" height="${ss * 1.28}" rx="${ss * 0.64}" fill="${accent()}"/>${text(X + pad + sw + 18 + pw / 2, mid + ss * 1.11, pt, ss * 0.86, { fill: pillInk })}` : ''}
      ${row(X + CW - pad - vw / 2, mid + vs * 0.35, val)}`;
  }).join('') + (more ? text(X + pad, top + cap + rows.length * rh + rh / 2 + ss * 0.35, more === 1 ? $t('und 1 weitere Übung') : $t`und ${more} weitere Übungen`, ss * 1.1, { weight: 600, fill: L.mute, anchor: 'start' }) : '');
  const glass = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#fff" fill-opacity="${L.glass[0]}" stroke="#fff" stroke-opacity="${L.glass[1]}" stroke-width="2.500"/>`;
  const tiles = workoutTiles(d), tw = (CW - gap * (tiles.length - 1)) / tiles.length, ty = top + cardH + gap;
  const tile = ([parts, label, hot], i) => {
    const x = X + i * (tw + gap); let n = 66, ps = pieces(parts, n, 38, L.ink, L.mute);
    while (partsWidth(ps) > tw - 40 && n > 40) { n -= 2; ps = pieces(parts, n, n * 0.58, L.ink, L.mute); }
    return (hot ? `<rect x="${x}" y="${ty}" width="${tw}" height="${tileH}" rx="44" fill="${accent()}"/>` : glass(x, ty, tw, tileH, 44))
      + row(x + tw / 2, ty + 88, hot ? ps.map(([t, s, o]) => [t, s, { ...o, fill: pillInk }]) : ps) + text(x + tw / 2, ty + 138, label[0].toUpperCase() + label.slice(1), 34, { weight: 600, fill: hot ? pillInk : L.mute });
  };
  const big = d.volume > 0 ? bigText(d).map(([t, k]) => (k === 'u' ? [$t`${t} bewegt`, k] : [t, k])) : bigText(d);
  let bs = 200, hero = pieces(big, bs, bs * 0.3, L.ink, L.mute, 0.1);
  while (partsWidth(hero) > 640 && bs > 90) { bs -= 4; hero = pieces(big, bs, bs * 0.3, L.ink, L.mute, 0.1); }
  const dy = top - 772, groups = listText(d.groups);
  const G = ground(L, 700, false, 0.6);
  return svg(G.defs, `${G.bg}${header(d, L)}
    ${heading(d.name, 408 + dy * 0.6, 128, 48, L.ink)}
    ${groups ? text(80, 480 + dy * 0.6, clip(groups, 920, 46, 600), 46, { weight: 600, fill: L.mute, anchor: 'start' }) : ''}
    ${row(74 + partsWidth(hero) / 2, top - 82, hero)}
    <ellipse cx="840" cy="${top + 4}" rx="130" ry="13" fill="${L.shade[0]}" opacity="${L.shade[1]}"/>
    ${glass(X, top, CW, cardH, 52)}${list}${tiles.map(tile).join('')}${slothAt('sit', 840, top - 2, 3.7)}`);
}

// ---------- Design „Muskeln“ ----------
/** Saetze in dieser Einheit -> Stufe 0–4, dieselben Grenzen wie in der Zusammenfassung */
const levelOf = (sets) => (!sets ? 0 : sets >= 6 ? 4 : sets >= 4 ? 3 : sets >= 2 ? 2 : 1);

/** Koerper als Punktraster wie in der App: trainierte Muskeln gluehen, je mehr Saetze desto heller und groesser die Punkte.
 *  Jeder Punkt wird einzeln gesetzt, statt mit <pattern>: das bleibt in jeder Groesse scharf. */
function glowBody(view, muscles, L) {
  const { outline, muscles: parts, seps } = figurePaths(view), P = 2.9;
  textWidth('0', 10); // legt ctx an
  const body = new Path2D(outline), shapes = parts.map((m) => ({ l: levelOf(muscles[m.id]), path: new Path2D(m.paths.join(' ')) }));
  const R = [0.55, 0.78, 0.98, 1.16, 1.3], F = L.dark ? [LIGHT, tone(0.6, NIGHT_RGB), tone(0.3, NIGHT_RGB), tone(0), tone(0.42, CORE)]
    : [INK, tone(0.45), tone(0.22), tone(0), tone(0.2, NIGHT_RGB)]; // hell: je staerker, desto dunkler
  const dots = F.map(() => ''), faint = [];
  for (let j = 0; j * P < 428; j++) for (let i = 0; i * P < 150; i++) {
    const x = 100 + (i - 25.5) * P, y = 8 + j * P;
    if (!ctx.isPointInPath(body, x, y)) continue;
    const s = shapes.find((o) => ctx.isPointInPath(o.path, x, y));
    const dot = (r) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`;
    if (s) dots[s.l] += dot(R[s.l]); else faint.push(dot(0.42));
  }
  const hot = parts.filter((m) => levelOf(muscles[m.id]) >= 2).flatMap((m) => m.paths.map((p) => {
    // Schein: Ellipse um den Muskel. Die Pfade kennen nur absolute Punkte, ihre Grenzen genuegen dafuer
    const n = p.match(/-?\d*\.?\d+/g).map(Number), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), l = levelOf(muscles[m.id]);
    return `<ellipse cx="${((x0 + x1) / 2).toFixed(1)}" cy="${((y0 + y1) / 2).toFixed(1)}" rx="${((x1 - x0) / 2 + 17).toFixed(1)}" ry="${((y1 - y0) / 2 + 17).toFixed(1)}" fill="url(#hot)" opacity="${[0, 0, 0.3, 0.55, 0.8][l]}"/>`;
  })).join('');
  const line = (l) => (l ? `stroke="${L.dark ? tone(0.35) : tone(0.3, NIGHT_RGB)}" stroke-opacity="${0.3 + l * 0.1}"` : `stroke="${L.ink}" stroke-opacity=".2"`);
  return `${hot}<path d="${outline}" fill="${L.dark ? NIGHT : '#FFFFFF'}" fill-opacity=".55" stroke="${L.ink}" stroke-opacity=".34" stroke-width=".8" stroke-linejoin="round"/>
    <g fill="${L.ink}" opacity=".16">${faint.join('')}</g>${dots.map((s, l) => (s ? `<g fill="${F[l]}"${l ? '' : ' opacity=".2"'}>${s}</g>` : '')).join('')}
    ${parts.map((m) => `<path d="${m.paths.join(' ')}" fill="none" ${line(levelOf(muscles[m.id]))} stroke-width=".55" stroke-linejoin="round"/>`).join('')}
    ${seps.map((p) => `<path d="${p}" fill="none" stroke="${L.ink}" stroke-opacity=".12" stroke-width=".5"/>`).join('')}`;
}
const muscleFacts = (d) => [...(d.volume > 0 ? [bigText(d)] : exFact(d)), setsFact(d), durationParts(d.ms)];

function muskeln(d, L) {
  const k = 2.62, top = 506, floor = top + 422 * k;
  const fig = (view, cx) => `${spot('floor', cx, floor, 150, 13)}<g transform="translate(${cx - 100 * k} ${top - 6 * k}) scale(${k})">${glowBody(view, d.muscles, L)}</g>`;
  const groups = listText(d.groups);
  const G = ground(L, 980, true, 0.36);
  return svg(`${G.defs}${glow('hot', tone(0.05), 0.95)}${glow('floor', L.shade[0], L.dark ? 0.8 : 0.36)}`, `${G.bg}${header(d, L)}
    ${heading(groups || d.name, 400, 118, 50, L.ink)}
    ${groups ? text(80, 470, clip(d.name, 920, 46, 600), 46, { weight: 600, fill: L.mute, anchor: 'start' }) : ''}
    ${fig('front', 256)}${fig('back', 824)}${spot('floor', W / 2, floor, 110, 12)}${slothAt('lift', W / 2, floor - 86 * 3.2, 3.2)}
    ${factsLine(1722, muscleFacts(d), L.ink, L.mute)}`);
}

/** Angaben in einer Zeile, linksbuendig ab x = 80 und immer in der Breite; hot = Farbe der letzten */
function factsLine(y, facts, fill, mute, hot = null) {
  let n = 60, ps;
  do { n -= 2; ps = facts.flatMap((f, fi) => pieces(f, n, n * 0.68, ...(hot && fi === facts.length - 1 ? [hot, hot] : [fill, mute])).map(([t, s, o], i) => [t, s, { ...o, gap: i ? n * 0.18 : fi ? n * 0.85 : 0 }])); } while (partsWidth(ps) > 920 && n > 34);
  return row(80 + partsWidth(ps) / 2, y, ps);
}

// ---------- Design „Rekord“ ----------
function rekord(d, L) {
  const r = d.best, P = 20, top = 800, bh = 540, left = 66;
  // Die Zahl gross auf ein Canvas zeichnen und je Rasterpunkt die Deckung ablesen
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c2 = cv.getContext('2d', { willReadFrequently: true });
  c2.font = `900 400px ${FONT}`;
  const m = c2.measureText(r.num), gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, gh = c2.measureText('8').actualBoundingBoxAscent;
  const bw = Math.min(W - 2 * left, gw * (bh / gh) * 1.12), sx = bw / gw;
  c2.save(); c2.translate(left, top + bh); c2.scale(sx, bh / gh); c2.fillText(r.num, m.actualBoundingBoxLeft, 0); c2.restore();
  const px = c2.getImageData(0, 0, W, H).data, at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : px[(y * W + x) * 4 + 3] / 255);
  let lit = '', dim = '', low = 0;
  // dunkel: nach oben immer heller, hell: nach oben immer satter
  const heat = (g) => (!L.dark ? (g <= 0.6 ? tone(0.42 * (1 - g / 0.6)) : tone(((g - 0.6) / 0.4) * 0.3, NIGHT_RGB)) : g <= 0.6 ? tone(0.35 * (1 - g / 0.6), NIGHT_RGB) : tone(((g - 0.6) / 0.4) * 0.72, CORE));
  for (let y = P / 2; y < H; y += P) for (let x = P / 2; x < W; x += P) {
    let c = 0;
    for (const a of [-5, 0, 5]) for (const b of [-5, 0, 5]) c += at(x + a, y + b) / 9;
    if (c > 0.3) { lit += `<circle cx="${x}" cy="${y}" r="${(3.8 + 5.4 * c).toFixed(1)}" fill="${heat(Math.max(0, Math.min(1, 1 - (y - top) / bh)))}"/>`; low = Math.max(low, y); }
    else { const o = Math.min(1, Math.max(0, (y - 560) / 240)) * Math.min(1, Math.max(0, (1560 - y) / 240)); if (o > 0.05) dim += `<circle cx="${x}" cy="${y}" r="1.800" opacity="${(o * 0.2).toFixed(2)}"/>`; }
  }
  // Das Faultier sitzt oben auf der letzten Ziffer: Mitte ihrer obersten Zeile
  const lastW = c2.measureText(r.num.slice(-1)).width * sx, seat = [];
  for (let x = Math.round(left + bw - lastW); x < left + bw; x++) if (at(x, top + 14) > 0.5) seat.push(x);
  const sitX = Math.max(150, Math.min(W - 150, seat.length ? (seat[0] + seat[seat.length - 1]) / 2 : left + bw - lastW / 2));
  const base = Math.max(low, top + bh) + 160, chip = r.plus, cw = chip ? textWidth(chip, 58, 800) + 64 : 0;
  const foot = d.records === 2 ? $t('und 1 weiterer Rekord') : d.records > 2 ? $t`und ${d.records - 1} weitere Rekorde` : '';
  const G = ground(L, 1000, true, 0.62);
  return svg(G.defs, `${G.bg}${header(d, L)}
    ${text(80, 378, $t('Neuer Rekord'), 56, { fill: L.on(), anchor: 'start' })}
    ${heading(r.name, 500, 118, 46, L.ink)}
    <g fill="${L.ink}">${dim}</g>${lit}${slothAt('sit', sitX, top - 2, 3.7)}
    ${text(80, base, r.unit, fit(r.unit, 880 - cw, 112, 50, 800), { weight: 800, fill: L.ink, anchor: 'start' })}
    ${chip ? `<rect x="${W - 80 - cw}" y="${base - 88}" width="${cw}" height="104" rx="52" fill="${accent()}"/>${text(W - 80 - cw / 2, base - 16, chip, 58, { weight: 800, fill: onColor(accent()) })}` : ''}
    ${text(80, base + 112, clip([d.name, foot].filter(Boolean).join('\u2003'), 920, 42, 600), 42, { weight: 600, fill: L.mute, anchor: 'start' })}`);
}

// ---------- Design „Ring“ ----------
/**
 * Jeder Satz ein Strahl aus Punkten, das Faultier stemmt in der Mitte. Alle Punkte sitzen auf einem Raster: rundum gleich
 * viele Spalten, und der Abstand der Reihen waechst wie der der Spalten. So sind die Zellen ueberall quadratisch und der Ring
 * wirkt in jeder Richtung gleich dicht. Zwischen Saetzen bleibt eine Spalte frei, zwischen Uebungen etwas mehr.
 * Laenge = Satz im Verhaeltnis zum schwersten derselben Uebung; der beste Satz einer Rekord-Uebung ragt heraus.
 */
function ringArt(d, cx, cy, r0, r1, L) {
  const n = d.rows.reduce((k, e) => k + e.loads.length, 0), m = d.rows.length, air = 2.5;
  const cols = Math.max(2, Math.round((104 - n - m) / n)), step = (2 * Math.PI) / (n * cols + (n - m) + m * air);
  const rows = Math.max(8, Math.round(Math.log(r1 / r0) / Math.log(1 + step))), k = (r1 / r0) ** (1 / (rows - 1));
  const mid = SKY ? SKY.mid : L.dark ? NIGHT_RGB : [243, 236, 226], dots = {};
  let a = -Math.PI / 2 + (step * (air + 1)) / 2, off = '';
  for (const e of d.rows) {
    const best = Math.max(...e.loads), top = e.record ? e.loads.lastIndexOf(best) : -1;
    e.loads.forEach((load, i) => {
      const extra = i === top ? 2 : 0; // so viele Reihen ragt der Rekord hinaus
      const len = Math.max(Math.ceil(rows * 0.55), Math.round(rows * (best ? 1 - 1.8 * (1 - load / best) : 1))) + extra;
      for (let j = 0; j < rows + extra; j++) {
        const r = r0 * k ** j, cell = r * step, u = Math.min(1, j / (rows - 1)), g = Math.round(u * 6) / 6; // aussen kraeftig, innen zart
        const fill = i !== top ? tone(0.5 * (1 - g), mid) : L.dark ? tone(0.45 + 0.35 * g, CORE) : toHex(mix(deep(), mid, 0.3 * (1 - g)));
        let s = '';
        for (let q = 0; q < cols; q++) s += `<circle cx="${(cx + r * Math.cos(a + q * step)).toFixed(1)}" cy="${(cy + r * Math.sin(a + q * step)).toFixed(1)}" r="${(cell * (j < len ? 0.25 + 0.13 * u : 0.13)).toFixed(1)}"/>`;
        if (j < len) dots[fill] = (dots[fill] || '') + s; else off += s;
      }
      a += (cols + (i === e.loads.length - 1 ? air : 1)) * step;
    });
  }
  return `<g fill="${L.ink}" opacity="${L.dark ? 0.3 : 0.26}">${off}</g>${Object.entries(dots).map(([f, s]) => `<g fill="${f}">${s}</g>`).join('')}`;
}
/** Rekord im Hellen: die Hauptfarbe, tiefer und satter */
const deep = () => window.tint.shade(toRGB(accent()), 0.8, -0.13, 1.1);
const ringFacts = (d) => [...(d.volume > 0 || d.km > 0 ? [durationParts(d.ms)] : []), setsFact(d), ...(d.records ? [[[fmtInt(d.records), 'n'], [d.records === 1 ? $t('Rekord##Anzahl') : $t('Rekorde##Anzahl'), 'u']]] : exFact(d))];

function ring(d, L) {
  const G = ground(L, 960, true, 0.36), cx = W / 2, cy = 960, groups = listText(d.groups), hot = L.dark ? tone(0.6, CORE) : toHex(deep());
  const big = d.volume > 0 ? bigText(d).map(([t, k]) => (k === 'u' ? [$t`${t} bewegt`, k] : [t, k])) : bigText(d);
  let bs = 190, hero = pieces(big, bs, bs * 0.3, L.ink, L.mute, 0.1);
  while (partsWidth(hero) > 920) { bs -= 4; hero = pieces(big, bs, bs * 0.3, L.ink, L.mute, 0.1); }
  return svg(G.defs, `${G.bg}${header(d, L)}
    ${heading(d.name, 388, 118, 50, L.ink)}
    ${groups ? text(80, 470, clip(groups, 920, 46, 600), 46, { weight: 600, fill: L.mute, anchor: 'start' }) : ''}
    ${ringArt(d, cx, cy, 226, 420, L)}
    <ellipse cx="${cx}" cy="${cy + 150}" rx="92" ry="9" fill="#000" opacity="${L.dark ? 0.3 : 0.13}"/>${slothAt('lift', cx, cy + 148 - 86 * 3.35, 3.35)}
    ${row(76 + partsWidth(hero) / 2, 1604, hero)}${factsLine(1712, ringFacts(d), L.ink, L.mute, d.records ? hot : null)}`);
}

// ---------- Design „Bon“ ----------
const MONO = "ui-monospace, 'SF Mono', Menlo, 'Cascadia Mono', Consolas, monospace";
const BON_ROWS = 7;
/** Rechts auf dem Bon steht das bewegte Gewicht, ohne Gewicht Strecke, Wiederholungen oder Zeit, jeweils zusammengezaehlt */
const bonValue = (e) => (e.volume > 0 ? fmtW(e.volume, 0) : e.km > 0 ? `${fmtNum(e.km, 2)} km` : e.reps > 0 ? `${fmtInt(e.reps)} ${$t('Wdh.')}` : e.sec > 0 ? fmtSec(e.sec) : '–');
const bonSum = (d) => (d.volume > 0 ? fmtVolume(d.volume) : d.km > 0 ? `${fmtNum(d.km, 1)} km` : setsText(d.sets));

/** Kassenbon: Uebungen als Posten, Strichcode mit einem Strich je Satz. Papier bleibt auch im Dunkeln hell */
function bon(d, L) {
  const G = ground(L, 960, true, 0.36), x0 = 130, x1 = 950, l = x0 + 56, r = x1 - 56, soft = '#6A6058', c = accent();
  const mw = (t, s, w = 500) => { textWidth('0', 10); ctx.font = `${w} ${s}px ${MONO}`; return ctx.measureText(t).width; }; // textWidth legt ctx an
  const m = (x, y, t, s, { w = 500, fill = INK, a = 'start' } = {}) => `<text x="${x}" y="${y}" font-family="${MONO}" font-size="${s}" font-weight="${w}" fill="${fill}" text-anchor="${a}" xml:space="preserve">${esc(t)}</text>`;
  const cut = (t, s, w, room) => { if (mw(t, s, w) <= room) return t; while (t.length > 1 && mw(`${t}…`, s, w) > room) t = t.slice(0, -1); return `${t.trimEnd()}…`; };
  /** Zwei Texte links und rechts; die Schrift wird kleiner, bis sie nebeneinander passen */
  const pair = (y, t1, s1, t2, s2, w) => { while (mw(t1, s1, w) + mw(t2, s2, w) + 24 > r - l && s2 > 20) { s2 -= 2; s1 = Math.min(s1, s2); } return m(l, y, t1, s1, { w }) + m(r, y, t2, s2, { w, a: 'end' }); };
  const list = d.rows.length > BON_ROWS ? d.rows.slice(0, BON_ROWS - 1) : d.rows, more = d.rows.length - list.length, lh = list.length > 6 || more ? 79 : 90;
  let y = 60, b = '';
  const line = () => { b += `<path d="M${l} ${y}H${r}" stroke="${INK}" stroke-width="3" stroke-dasharray="10 9" opacity=".5"/>`; };
  b += slothAt('lift', W / 2, y + 6, 1.95); y += 250;
  b += text(W / 2, y, 'SlothyCoach', 62, { weight: 800, fill: INK }); y += 52;
  b += m(W / 2, y, `${fmtDateNum(d.date)}  ${fmtTime(d.date)}`, 32, { a: 'middle' }); y += 40; line(); y += 46;
  b += m(l, y, cut(d.name, 28, 500, 560), 28, { fill: soft }) + (d.volume > 0 ? m(r, y, wu(), 28, { fill: soft, a: 'end' }) : ''); y += 56;
  for (const e of list) {
    const v = bonValue(e), sub = !e.top ? setsText(e.sets) : e.sets === 1 ? $t`1 Satz mit ${e.top}` : $t`${e.sets} Sätze bis ${e.top}`;
    const room = r - l - mw(v, 36, 700) - 30;
    let ns = 36; while (ns > 28 && mw(e.name, ns, 700) > room) ns--; // lange Namen erst kleiner, dann gekuerzt
    b += m(l, y, cut(e.name, ns, 700, room), ns, { w: 700 }) + m(r, y, v, 36, { w: 700, a: 'end' }) + m(l, y + 37, sub, 28, { fill: soft });
    if (e.record) { const t = $t('Rekord').toUpperCase(), w = mw(t, 25, 700) + 28, x = l + mw(sub, 28) + 22; b += `<rect x="${x}" y="${y + 9}" width="${w}" height="37" rx="8" fill="${c}"/>${m(x + w / 2, y + 36.5, t, 25, { w: 700, a: 'middle', fill: onColor(c) })}`; }
    y += lh;
  }
  if (more) { b += m(l, y, more === 1 ? $t('und 1 weitere Übung') : $t`und ${more} weitere Übungen`, 28, { fill: soft }); y += 50; }
  y -= 14; line(); y += 78;
  b += pair(y, $t('SUMME'), 50, bonSum(d), 68, 800); y += 56;
  for (const [a, v] of [[$t('Dauer'), durationParts(d.ms).map(([t]) => t).join(' ')], [$t('Bezahlt mit'), $t('Schweiß')], [$t('Rückgeld'), $t('Muskelkater')]]) { b += pair(y, a, 32, v, 32, 500); y += 44; }
  y += 6; line(); y += 34;
  // Strichcode: je Satz ein Strich, je schwerer desto breiter; nach jeder Uebung eine groessere Luecke
  const bars = d.rows.flatMap((e) => e.kgs.map((kg, i) => [kg, i === e.kgs.length - 1])), max = Math.max(1, ...bars.map(([kg]) => kg));
  const ws = bars.map(([kg]) => 7 + 24 * Math.sqrt(Math.max(0, kg) / max)), gs = bars.map(([, last], i) => (i === bars.length - 1 ? 0 : last ? 16 : 8)), sum = ws.reduce((n, w, i) => n + w + gs[i], 0);
  const k = Math.min(1.9, (r - l) / sum); let x = W / 2 - (sum * k) / 2;
  ws.forEach((w, i) => { b += `<rect x="${x.toFixed(1)}" y="${y}" width="${(w * k).toFixed(1)}" height="100" fill="${INK}"/>`; x += (w + gs[i]) * k; });
  y += 142; b += m(W / 2, y, $t('Umtausch ausgeschlossen'), 30, { a: 'middle' }); y += 44;
  const n = 26, z = (x1 - x0) / n / 2, zig = (dir, h) => `l${dir * z} ${h}l${dir * z} ${-h}`.repeat(n);
  // Das Licht kommt von der Sonne, nachts vom Mond rechts oben: ein Hauch Farbe aufs Papier, der Schatten faellt zur anderen Seite
  const from = SKY ? SKY.side * (1 - SKY.night) + 0.6 * SKY.night : 0, low = SKY ? (1 - Math.min(1, Math.max(0, SKY.alt) / 40)) * (1 - SKY.night) : 0;
  const lit = SKY ? toHex(mix([255, 253, 249], SKY.glow, 0.08 + 0.1 * low)) : '#FFFDF9', [ga, gb] = from >= 0 ? [1, 0] : [0, 1];
  let sh = ''; // weicher Schatten aus Schichten, denn Filter zeichnet iOS im Bild nicht zuverlaessig
  for (let i = 0; i < 18; i++) { const g = (L.dark ? 62 : 48) - i * 4; sh += `<rect x="${(x0 - g - from * 26).toFixed(1)}" y="${34 - g}" width="${x1 - x0 + 2 * g}" height="${y + 2 * g}" rx="${Math.max(4, g + 34)}"/>`; }
  return svg(`${G.defs}<linearGradient id="paper" x1="${ga}" y1="${low < 0.4 ? 0 : 0.35}" x2="${gb}" y2="1"><stop offset="0" stop-color="${lit}"/><stop offset=".55" stop-color="#FFFCF7"/><stop offset="1" stop-color="#F3EBE1"/></linearGradient>`,
    `${G.bg}<g transform="translate(0 ${((H - y) / 2).toFixed(0)}) rotate(-2.2 540 ${(y / 2).toFixed(0)})"><g fill="#000" fill-opacity="${L.dark ? 0.045 : 0.0165}">${sh}</g><path d="M${x0} 0${zig(1, 13)}V${y}${zig(-1, 15)}Z" fill="url(#paper)"/>${b}</g>`);
}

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
  const G = ground(LOOK.hell, 0, false);
  const ink = INK, muted = MUTED, c = accent(), art = PILE_ART[d.thing];
  const [a, num, b] = stapelLines(d);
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
    `${G.defs}${defs}`,
    `${G.bg}
    ${header(d, LOOK.hell, false)}
    ${text(76, 372, a, fit(a, 920, 72, 40), { fill: ink, anchor: 'start' })}
    ${text(66, 640, num, fit(num, 930, 330, 120, 800), { weight: 800, fill: ink, anchor: 'start' })}
    ${text(76, 752, b, fit(b, 930, 92, 50), { fill: ink, anchor: 'start' })}
    ${facts}${berg}`,
  );
}

// ---------- Jahresrueckblick (lib/year-review.js) ----------
// Links die Zahlen, rechts der Baum des Jahres (year-tree.js), das Faultier ist fast oben
const yearFacts = (r) => [[fmtInt(r.workouts), r.workouts === 1 ? $t('Workout##Anzahl') : $t('Workouts##Anzahl')], [fmtInt(r.hours), Math.round(r.hours) === 1 ? $t('Stunde##klein') : $t('Stunden##klein')]];
export const yearText = (r) => `${$t`Mein Jahr ${r.year}`}: ${yearFacts(r).map((f) => f.join(' ')).join(', ')}${r.gain ? `, ${r.gain.ex.name} ${fmtPct(r.gain.pct)}` : ''}`;
function yearSVG(r) {
  const ink = INK, muted = MUTED, c = accent();
  const left = { fill: ink, anchor: 'start' }, title = $t`Mein Jahr ${r.year}`;
  const tree = treeArt(r, toRGB(c), 76), k = 1.34, top = tree.top;
  const whale = asThing(r.volume, r.volume >= 142500 ? 'blauwal' : r.volume >= 4750 ? 'elefant' : 'faultier');
  const g = r.gain;
  const facts = [...yearFacts(r), ...(r.volume > 0 ? [[whale.num, $t`${whale.name} gestemmt`]] : []), ...(g ? [[fmtPct(g.pct), clip(g.ex.name, 480, 46, 600)]] : [])];
  const big = facts.map(([n, l], i) => { const y = 620 + i * 272; return `${text(76, y, n, fit(n, 440, 190, 90, 800), { ...left, weight: 800 })}${text(80, y + 66, l, fit(l, 470, 50, 34, 600), { ...left, fill: muted, weight: 600 })}`; }).join('');
  return svg(
    `${PAPER_DEFS()}`,
    `${PAPER}
    ${header(r, LOOK.hell, false)}
    ${text(76, 372, title, fit(title, 920, 92, 50), left)}
    <path d="M0 1920V1856Q420 1752 830 1750Q980 1750 1080 1782V1920Z" fill="#6B4F3B"/>
    <g transform="translate(830 1766) scale(${k})">${tree.art}
      <g transform="translate(${trunkX(top)} ${-top - 44})">${starArt(22)}</g>
      <g transform="translate(${trunkX(top - 74)} ${-top + 74}) scale(1.2)">${glutArt(slothArt('climb'), c)}</g></g>
    ${big}`,
  );
}

const DRAW = { workout, ring, muskeln, bon, rekord, stapel };
export function shareSVG(d, design, dark = false) {
  SKY = window.sky.at(d.date, dark);
  try { return DRAW[design](d, dark ? LOOK.dunkel : LOOK.hell); } finally { SKY = null; } // danach gilt wieder die Farbe der App (Jahresrueckblick)
}

// ---------- PNG ----------
/** Zeichnet das Design und liefert ein PNG (Blob) */
export const renderShareImage = (d, design, dark = false) => toPNG(shareSVG(d, design, dark));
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
