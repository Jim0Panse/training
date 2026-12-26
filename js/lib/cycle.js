// Zyklus: Perioden und Tagesform eintragen, die naechste Periode schaetzen, Empfehlungen fuers Training.
//
// Worauf das beruht (Quellen stehen auf der Seite „Zyklus“ und in CLAUDE.md):
// - Muskeln und Kraft wachsen gleich gut, egal in welcher Phase man trainiert. Darum richtet sich keine Empfehlung nach
//   dem Kalender, sondern nach dem, was man heute eintraegt, und nach den eigenen Daten.
// - Der Eisprung laesst sich aus Kalendertagen nicht bestimmen. Phasen sind eine Schaetzung und heissen auch so;
//   fruchtbare Tage zeigt die App nirgends.
// - Die Zykluslaenge schwankt bei jeder Frau um einige Tage. Darum gibt es immer eine Spanne, nie einen einzelnen Tag.
//
// Gespeichert wird in den Einstellungen, damit es im Backup mitfaehrt:
//   settings.cycle        null = nie eingerichtet, { pending: true } = in der Umfrage gewuenscht, sonst
//                         { on, mode, len, bleed, tile, hide: { hinweis: tag } }
//   settings.cyclePeriods [{ id, start, end | null (laeuft noch), skip?: zaehlt nicht mit, ok?: lange Pause stimmt }]
//   settings.cycleLog     je Tag ein Eintrag { date, energy 1–4, pain 0–3, flow 1–3, sym: [ids], note }
// Alles andere wird live berechnet. Tage sind ueberall „YYYY-MM-DD“.

import { $t, listText, isEn } from './i18n.js';
import * as db from '../db.js';
import { exerciseSeries, isWeighted, isPlyo } from './stats.js';
import { TEST } from '../channel.js';
import { dateKey, fromKey, addDays, dayDiff } from './format.js';
import { uid } from './dom.js';

export const plus = (k, n) => dateKey(addDays(fromKey(k), n));
/** Tage von a nach b */
export const gap = (a, b) => dayDiff(fromKey(a), fromKey(b));
const today = (now = new Date()) => dateKey(now);
const sum = (a) => a.reduce((x, y) => x + y, 0);
const mean = (a) => (a.length ? sum(a) / a.length : null);
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// ---------- Einstellungen ----------
/** natur: ohne Hormone (auch Kupferspirale)  hormon: Pille, Hormonspirale …  frei: nur eintragen, keine Vorhersage */
export const MODES = [
  { id: 'natur', name: $t('Ohne Hormone'), sub: $t('Auch mit Kondom oder Kupferspirale. Mit Vorhersage und geschätzten Phasen') },
  { id: 'hormon', name: $t('Mit Hormonen'), sub: $t('Pille, Ring, Pflaster, Implantat, Spritze oder Hormonspirale. Ohne Phasen, denn die gibt es dann nicht') },
  { id: 'frei', name: $t('Unregelmäßig oder im Umbruch'), sub: $t('Zum Beispiel nach einer Geburt oder in den Wechseljahren. Nur eintragen, keine Vorhersage') },
];
export const DEFAULTS = { on: true, mode: 'natur', len: 29, bleed: 5, tile: true, hide: {} };
export const LEN = [21, 45], BLEED = [2, 10]; // Grenzen der Regler

export const cfg = () => ({ ...DEFAULTS, ...(db.state.settings.cycle || {}) });
/** Eingerichtet und an? */
export const isOn = () => { const c = db.state.settings.cycle; return TEST && !!c && !c.pending && c.on !== false; };
/** In der Umfrage gewuenscht, aber noch nicht eingerichtet */
export const isPending = () => TEST && !!(db.state.settings.cycle && db.state.settings.cycle.pending);
export const saveCfg = (patch) => { const { pending, ...c } = { ...cfg(), ...patch }; return db.saveSettings({ cycle: c }); };

/** Alles, was zum Zyklus gespeichert ist; restore() stellt genau diesen Stand wieder her (fuer „Rückgängig“) */
function snapshot() {
  const { cyclePeriods, cycleLog } = db.state.settings;
  return () => db.saveSettings({ cyclePeriods, cycleLog });
}
export async function deleteAll() {
  const { cycle, cyclePeriods, cycleLog } = db.state.settings;
  await db.saveSettings({ cycle: null, cyclePeriods: [], cycleLog: [] });
  return () => db.saveSettings({ cycle, cyclePeriods, cycleLog });
}
export const hasData = () => (db.state.settings.cyclePeriods || []).length > 0 || (db.state.settings.cycleLog || []).length > 0;

// ---------- Perioden ----------
const stored = () => [...(db.state.settings.cyclePeriods || [])].sort((a, b) => (a.start < b.start ? -1 : 1));
const STALE = 14; // so viele Tage ohne eingetragenes Ende, dann wurde es vergessen
/** Alle Perioden, aelteste zuerst. Ein vergessenes Ende liegt nach der ueblichen Dauer, sonst liefe die Periode ewig weiter */
export function periods(t = today()) {
  const list = stored();
  return list.map((p, i) => {
    const nx = list[i + 1];
    if (p.end || (!nx && gap(p.start, t) < STALE)) return p;
    const end = plus(p.start, usualBleed() - 1);
    return { ...p, end: nx && end >= nx.start ? plus(nx.start, -1) : end };
  });
}
const savePeriods = (list) => db.saveSettings({ cyclePeriods: [...list].sort((a, b) => (a.start < b.start ? -1 : 1)) });
/** Die laufende Periode (ohne Ende) oder null */
export const openPeriod = () => { const p = periods().pop(); return p && !p.end ? p : null; };
const endOf = (p, t = today()) => p.end || (p.start > t ? p.start : t);
/** Periode, zu der ein Tag gehoert */
export const periodOn = (key, t = today()) => periods().find((p) => p.start <= key && key <= endOf(p, t)) || null;

const JOIN = 2; // so viele Tage ohne Blutung duerfen dazwischenliegen, damit es dieselbe Periode bleibt

/**
 * Periode beginnt am Tag key. Liegt er direkt vor oder nach einer eingetragenen, waechst diese; sonst entsteht eine
 * neue. Beginnt sie so weit zurueck, dass sie schon vorbei sein muesste, endet sie nach der ueblichen Dauer.
 * -> { restore, period, guessed: Ende geschaetzt }
 */
export async function startPeriod(key, t = today()) {
  const restore = snapshot();
  let list = periods();
  const typical = usualBleed();
  const same = list.find((p) => p.start <= key && key <= endOf(p, t));
  if (same) return { restore, period: same, guessed: false };
  const before = list.filter((p) => p.start < key).pop(), after = list.find((p) => p.start > key);
  if (after && gap(key, after.start) <= JOIN + 1) {
    list = list.map((p) => (p === after ? { ...p, start: key } : p));
    await savePeriods(list);
    return { restore, period: list.find((p) => p.id === after.id), guessed: false };
  }
  if (before && before.end && gap(before.end, key) <= JOIN + 1) {
    list = list.map((p) => (p === before ? { ...p, end: key === t ? null : key } : p));
    await savePeriods(list);
    return { restore, period: list.find((p) => p.id === before.id), guessed: false };
  }
  let end = plus(key, typical - 1);
  if (end >= t && !after) end = null; // koennte noch laufen
  else if (after && end >= after.start) end = plus(after.start, -1);
  const period = { id: uid(), start: key, end };
  await savePeriods([...list, period]);
  return { restore, period, guessed: end !== null };
}

/** Letzter Tag der laufenden Periode */
export async function endPeriod(key) {
  const restore = snapshot(), p = openPeriod();
  if (p) await savePeriods(periods().map((x) => (x.id === p.id ? { ...x, end: key < p.start ? p.start : key } : x)));
  return { restore };
}

export async function deletePeriod(id) {
  const restore = snapshot();
  await savePeriods(periods().filter((p) => p.id !== id));
  return restore;
}
export const setPeriod = (id, patch) => savePeriods(periods().map((p) => (p.id === id ? { ...p, ...patch } : p)));

/** Schalter „Periode“ an einem Tag. Aus: am Anfang wird sie kuerzer, sonst endet sie am Tag davor. -> restore */
export async function setPeriodDay(key, on, t = today()) {
  if (on) return (await startPeriod(key, t)).restore;
  const restore = snapshot(), p = periodOn(key, t);
  if (!p) return restore;
  const list = periods().filter((x) => x.id !== p.id);
  const end = endOf(p, t);
  if (key === p.start) { if (key < end) list.push({ ...p, start: plus(key, 1) }); } else list.push({ ...p, end: plus(key, -1) });
  // Die Staerke der Blutung gehoert zur Periode
  const rest = [...list].filter((x) => x.id === p.id)[0];
  const log = (db.state.settings.cycleLog || []).map((e) => (e.flow && e.date >= p.start && e.date <= end && !(rest && rest.start <= e.date && e.date <= endOf(rest, t)) ? { ...e, flow: null } : e)).filter(filled);
  await db.saveSettings({ cyclePeriods: list.sort((a, b) => (a.start < b.start ? -1 : 1)), cycleLog: log });
  return restore;
}

// ---------- Tagesform ----------
export const ENERGY = [null, $t('Schlapp'), $t('Müde'), $t('Gut##Tagesform'), $t('Stark##Tagesform')];
export const PAIN = [$t('Keine##Schmerzen'), $t('Leicht##Schmerzen'), $t('Mittel##Schmerzen'), $t('Stark##Schmerzen')];
export const FLOW = [null, $t('Leicht##Blutung'), $t('Mittel##Blutung'), $t('Stark##Blutung')];
/** Beschwerden zum Antippen; tip: was das fuers Training heisst, noun: Name in Auswertungen, wenn er anders lautet */
export const SYMPTOMS = [
  { id: 'krampf', name: $t('Krämpfe'), tip: $t('Lockere Bewegung kann Regelschmerzen lindern. Wärm dich länger auf und lass Übungen weg, die auf den Bauch drücken.') },
  { id: 'ruecken', name: $t('Rückenschmerzen'), tip: $t('Nimm statt Kreuzheben oder freiem Rudern eine Übung, bei der dein Rücken gestützt ist.') },
  { id: 'kopf', name: $t('Kopfschmerzen'), tip: $t('Trink genug und atme bei jeder Wiederholung aus, statt die Luft anzuhalten. Wird es schlimmer, hör auf.') },
  { id: 'brust', name: $t('Empfindliche Brust'), tip: $t('Ein fester Sport-BH hilft. Sprünge und Übungen in Bauchlage kannst du heute tauschen.') },
  { id: 'schlaf', name: $t('Schlecht geschlafen'), noun: $t('Schlechter Schlaf'), tip: $t('Entscheide erst nach den Aufwärmsätzen, wie schwer es heute wird.') },
  { id: 'blaeh', name: $t('Blähbauch'), tip: '' },
  { id: 'uebel', name: $t('Übelkeit'), tip: $t('Lass Intervalle und lange, schwere Sätze heute weg.') },
  { id: 'laune', name: $t('Gereizt'), noun: $t('Gereiztheit'), tip: '' },
  { id: 'hunger', name: $t('Heißhunger'), tip: '' },
];
const SYM = new Map(SYMPTOMS.map((s) => [s.id, s]));
export const symName = (id) => (SYM.get(id) || {}).name || id;

const filled = (e) => e.energy != null || e.pain != null || !!e.flow || (e.sym || []).length > 0 || !!(e.note || '').trim();
export const entry = (key) => (db.state.settings.cycleLog || []).find((e) => e.date === key) || null;
/** Eintrag eines Tages aendern; ein leerer Eintrag verschwindet */
export function saveEntry(key, patch) {
  const list = (db.state.settings.cycleLog || []).filter((e) => e.date !== key);
  const e = { energy: null, pain: null, flow: null, sym: [], note: '', ...(entry(key) || {}), ...patch, date: key };
  if (filled(e)) list.push(e);
  return db.saveSettings({ cycleLog: list.sort((a, b) => (a.date < b.date ? -1 : 1)) });
}

// ---------- Zyklen ----------
const SHORT = 15, LONG = 90; // ausserhalb davon ist es kein Zyklus, sondern eine Luecke

/**
 * Alle Zyklen, aelteste zuerst: { id, start, end, len (null = laeuft), bleed, skip, gapLike, counts }
 * gapLike: etwa doppelt so lang wie die anderen, da fehlt wohl eine Periode. Zaehlt erst mit, wenn man es bestaetigt.
 */
export function cycles() {
  const ps = periods();
  const raw = ps.map((p, i) => ({ id: p.id, start: p.start, end: p.end, len: ps[i + 1] ? gap(p.start, ps[i + 1].start) : null, bleed: p.end ? gap(p.start, p.end) + 1 : null, skip: !!p.skip, ok: !!p.ok }));
  const lens = raw.filter((c) => c.len >= SHORT && c.len <= LONG && !c.skip).map((c) => c.len);
  const usual = lens.length >= 2 ? median(lens) : cfg().len;
  return raw.map((c) => {
    const gapLike = c.len != null && !c.skip && !c.ok && c.len > 45 && c.len > usual * 1.65;
    return { ...c, gapLike, counts: c.len != null && !c.skip && !gapLike && c.len >= SHORT && c.len <= LONG };
  });
}
const counted = () => cycles().filter((c) => c.counts);
/** Uebliche Dauer der Blutung in Tagen (letzte sechs, sonst die Angabe) */
export function usualBleed() {
  const list = stored().filter((p) => p.end && !p.skip).slice(-6).map((p) => gap(p.start, p.end) + 1);
  return list.length ? Math.max(1, Math.round(mean(list))) : cfg().bleed;
}
/** Kennzahlen der letzten sechs Zyklen, die mitzaehlen -> { n, len, min, max, bleed } */
export function averages() {
  const lens = counted().slice(-6).map((c) => c.len);
  return { n: lens.length, len: lens.length ? Math.round(mean(lens)) : null, min: Math.min(...lens), max: Math.max(...lens), bleed: periods().some((p) => p.end) ? usualBleed() : null };
}

/** Tag des Zyklus (1 = erster Tag der Periode), null vor dem ersten Eintrag */
export function cycleDay(key = today()) {
  const p = periods().filter((x) => x.start <= key).pop();
  return p ? gap(p.start, key) + 1 : null;
}

const SD = 2.6;    // so viele Tage schwankt die Laenge bei einer Frau im Mittel (Bull u. a. 2019)
const ABSENT = 90; // ab hier schaetzt die App nichts mehr

/**
 * Naechste Periode -> { len, bleed, next, from, to, spread, n, late: Tage nach der Spanne } oder null.
 * Grundlage sind die letzten zwoelf Zyklen; bei den ersten beiden zaehlt die Angabe aus der Einrichtung mit. Die Spanne
 * folgt der eigenen Schwankung und wird mit mehr Zyklen enger.
 */
export function forecast(t = today()) {
  const c = cfg();
  const last = periods().filter((p) => p.start <= t).pop();
  if (!isOn() || c.mode === 'frei' || !last || gap(last.start, t) > ABSENT) return null;
  let lens = counted().slice(-12).map((x) => x.len);
  const n = lens.length;
  if (c.mode === 'hormon' && n < 2) return null; // Abbruchblutung: nur, was sich im eigenen Verlauf zeigt
  if (n >= 5) { const s = [...lens].sort((a, b) => a - b); lens = s.slice(1, -1); } // einzelne Ausreisser nicht mitteln
  const w = n >= 3 ? 0 : 1;
  const len = Math.round((sum(lens) + w * c.len) / (lens.length + w));
  const sd = Math.sqrt((4 * SD ** 2 + sum(counted().slice(-12).map((x) => (x.len - len) ** 2))) / (4 + n));
  const spread = Math.max(2, Math.min(10, Math.round(1.3 * sd) + (n < 3 ? 1 : 0)));
  const next = plus(last.start, len), to = plus(next, spread);
  let from = plus(next, -spread);
  const free = plus(last.start, usualBleed() + 7);
  if (from < free) from = free;
  return { len, bleed: usualBleed(), next, from, to, spread, n, late: t > to ? gap(to, t) : 0 };
}

/** Erwartete Blutung an einem kommenden Tag: 2 wahrscheinlich, 1 moeglich, 0 nicht. Drei Zyklen voraus */
export function expectedOn(key, f = forecast(), t = today()) {
  if (!f || key <= t || periodOn(key, t)) return 0;
  let best = 0;
  for (let k = 0; k < 3; k++) {
    const mid = plus(f.next, k * f.len), s = Math.min(10, Math.round(f.spread * Math.sqrt(k + 1)));
    const a = k ? plus(mid, -s) : f.from;
    if (key >= mid && key < plus(mid, f.bleed)) return 2;
    if (key >= a && key < plus(mid, s + f.bleed)) best = 1;
  }
  return best;
}

// ---------- Phasen (geschaetzt) ----------
export const PHASES = {
  periode: { name: $t('Periode'), text: $t('Krämpfe und Müdigkeit sind an den ersten Tagen am häufigsten. Trainieren darfst du trotzdem alles, was sich gut anfühlt.') },
  erste: { name: $t('Erste Hälfte'), text: $t('Die Tage nach der Periode (Follikelphase). Viele fühlen sich jetzt fit.') },
  mitte: { name: $t('Mitte des Zyklus'), text: $t('Um diese Zeit ist meist der Eisprung. An welchem Tag genau, kann keine Kalender-App wissen.') },
  zweite: { name: $t('Zweite Hälfte'), text: $t('Die Tage nach dem Eisprung (Lutealphase). Dein Ruhepuls kann zwei bis drei Schläge höher liegen, das ist normal.') },
  davor: { name: $t('Vor der Periode'), text: $t('In diesen Tagen kommen Beschwerden wie Müdigkeit oder schlechte Laune häufiger vor.') },
  offen: { name: $t('Später als geschätzt'), text: $t('Ein paar Tage Unterschied sind normal, auch Stress, Reisen oder Krankheit verschieben den Zyklus.') },
};
/** Phase an einem Tag bis heute. Bei vergangenen Zyklen zaehlt der echte Beginn der naechsten Periode */
export function phaseOn(key, f = forecast()) {
  if (periodOn(key)) return 'periode';
  if (cfg().mode !== 'natur') return null;
  const ps = periods();
  const i = ps.filter((p) => p.start <= key).length - 1;
  if (i < 0) return null;
  let next = ps[i + 1] && ps[i + 1].start;
  if (next) { const len = gap(ps[i].start, next); if (len < SHORT || len > 60) return null; } else {
    if (!f) return null;
    if (key > f.to) return 'offen';
    next = f.next;
  }
  const left = gap(key, next);
  return left <= 5 ? 'davor' : left <= 10 ? 'zweite' : left <= 15 ? 'mitte' : 'erste';
}

// ---------- Empfehlung fuer heute ----------
const HEAVY = ['uebel', 'schlaf', 'kopf'];
/**
 * Empfehlung nach der Tagesform -> { level: 'offen'|'voll'|'plan'|'leicht'|'ruhe', title, text, tips }.
 * Der Kalender allein aendert nie etwas am Training.
 */
export function advice(now = new Date()) {
  const e = entry(today(now)) || {};
  const sym = e.sym || [];
  const tips = sym.map((id) => SYM.get(id)).filter((s) => s && s.tip).map((s) => ({ id: s.id, name: s.name, text: s.tip }));
  if (e.pain >= 2 && !sym.includes('krampf')) tips.unshift({ id: 'schmerz', name: $t('Schmerzen'), text: $t('Lass jede Übung weg, die den Schmerz stärker macht.') });
  if (e.flow === 3) tips.push({ id: 'flow', name: $t('Starke Blutung'), text: $t('Bist du deswegen oft müde, lass beim Arzt deinen Eisenwert prüfen.') });
  if (e.energy == null && e.pain == null && !sym.length) {
    return { level: 'offen', title: $t('Trainier nach Plan'), text: $t('Dein Zyklus allein ist kein Grund, etwas am Plan zu ändern. Trag ein, wie es dir geht, dann passt sich der Vorschlag an.'), tips };
  }
  const load = (e.energy === 1 ? 2 : e.energy === 2 ? 1 : 0) + (e.pain === 3 ? 4 : e.pain === 2 ? 2 : 0) + (sym.some((s) => HEAVY.includes(s)) ? 1 : 0) + (sym.length >= 4 ? 1 : 0);
  if (load >= 4) return { level: 'ruhe', title: $t('Heute lieber locker'), text: $t('Ein Spaziergang oder etwas Mobilität reicht. Dein Workout kannst du an einem anderen Tag dieser Woche machen, für deine Streak zählt das genauso.'), tips };
  if (load >= 2) return { level: 'leicht', title: $t('Heute etwas leichter'), text: $t('Mach etwa ein Drittel weniger Sätze und hör auf, wenn noch zwei bis drei Wiederholungen gehen würden. Die Sätze kannst du an besseren Tagen nachholen.'), tips };
  if (e.energy === 4 && !e.pain) return { level: 'voll', title: $t('Guter Tag für mehr'), text: $t('Du fühlst dich stark. Nimm dir bei deiner ersten Übung etwas mehr Gewicht oder eine Wiederholung mehr vor.'), tips };
  return { level: 'plan', title: $t('Trainier nach Plan'), text: $t('Nichts spricht dagegen. Entscheide nach den Aufwärmsätzen, ob heute dein volles Gewicht passt.'), tips };
}

// „Leichter trainieren“: gilt fuer heute und steht nur auf diesem Geraet. startWorkout() liest es.
const LIGHT_KEY = db.localKey('training-light');
export const lightDay = () => { try { return isOn() && localStorage.getItem(LIGHT_KEY) === today(); } catch (e) { return false; } };
export const setLightDay = (on) => { try { if (on) localStorage.setItem(LIGHT_KEY, today()); else localStorage.removeItem(LIGHT_KEY); } catch (e) { /* egal */ } };

// ---------- Eigenes Muster ----------
const bucketOn = (key) => {
  if (periodOn(key)) return 'periode';
  const ps = periods(), i = ps.filter((p) => p.start <= key).length - 1;
  if (i < 0 || !ps[i + 1]) return null; // ob es „kurz davor“ war, weiss man erst, wenn die naechste da ist
  if (gap(ps[i].start, ps[i + 1].start) > 60) return null;
  return gap(key, ps[i + 1].start) <= 5 ? 'davor' : 'sonst';
};
const MIN_GROUP = 4, MIN_REST = 6; // so viele Workouts braucht ein Vergleich

/**
 * Eigene Kraft waehrend und vor der Periode im Vergleich zu den uebrigen Tagen. Jede Uebung wird mit ihrem Stand in den
 * Einheiten davor und danach verglichen, damit der Fortschritt nicht mitzaehlt.
 * -> { need: fehlende Workouts, rows: [{ id, pct, n, clear }] }; clear: groesser als die uebliche Streuung
 */
export function strengthPattern() {
  const first = (periods()[0] || {}).start;
  const groups = { periode: [], davor: [], sonst: [] };
  if (!first) return { need: MIN_GROUP, rows: [] };
  const list = db.doneSessions().filter((s) => dateKey(new Date(s.startedAt)) >= first);
  const devs = new Map(list.map((s) => [s.id, []]));
  const ids = new Set(list.flatMap((s) => s.items.map((it) => it.exerciseId)));
  ids.forEach((id) => {
    const ex = db.exercise(id);
    if (!ex || ex.category !== 'kraft' || !isWeighted(ex) || isPlyo(ex)) return;
    const pts = exerciseSeries(id).filter((x) => x.e1rm != null);
    pts.forEach((x, i) => {
      const k = Math.min(3, i, pts.length - 1 - i);
      if (k < 2 || !devs.has(x.session.id)) return;
      const near = [...pts.slice(i - k, i), ...pts.slice(i + 1, i + k + 1)].map((y) => y.e1rm);
      devs.get(x.session.id).push(x.e1rm / median(near) - 1);
    });
  });
  list.forEach((s) => {
    const d = devs.get(s.id), b = d.length && !s.light ? bucketOn(dateKey(new Date(s.startedAt))) : null;
    if (b) groups[b].push(mean(d));
  });
  const { sonst } = groups;
  const vari = (a) => { const m = mean(a); return sum(a.map((v) => (v - m) ** 2)) / Math.max(1, a.length - 1); };
  const rows = ['periode', 'davor'].filter((g) => groups[g].length >= MIN_GROUP && sonst.length >= MIN_REST).map((g) => {
    const pct = mean(groups[g]) - mean(sonst);
    const se = Math.sqrt(vari(groups[g]) / groups[g].length + vari(sonst) / sonst.length);
    return { id: g, pct, n: groups[g].length, clear: Math.abs(pct) >= 0.02 && Math.abs(pct) >= 2 * se };
  });
  return { need: Math.max(MIN_GROUP - groups.periode.length, MIN_REST - sonst.length, 0), rows };
}

/**
 * Beschwerden, die immer wieder kommen -> [{ id, name, hits, of, when }], haeufigste zuerst.
 * hits von `of` Zyklen (nur solche mit Eintraegen); when: { a, b } Tage des Zyklus, { before } Tage vor der Periode, null = verteilt
 */
export function symptomPattern() {
  const cs = cycles();
  const log = (db.state.settings.cycleLog || []).filter((e) => e.energy != null || e.pain != null || (e.sym || []).length);
  // Tage kurz vor der Periode gehoeren zu ihr, nicht zum alten Zyklus
  const place = (key) => {
    const i = cs.filter((c) => c.start <= key).length - 1;
    const nx = cs[i + 1];
    if (nx && gap(key, nx.start) <= 7 && !(i >= 0 && gap(cs[i].start, key) < 7)) return { c: nx.id, at: -gap(key, nx.start) };
    return i < 0 ? null : { c: cs[i].id, at: gap(cs[i].start, key) + 1 };
  };
  const seen = new Set(), by = new Map();
  const add = (id, p) => { if (!by.has(id)) by.set(id, []); by.get(id).push(p); };
  log.forEach((e) => {
    const p = place(e.date);
    if (!p) return;
    seen.add(p.c);
    (e.sym || []).forEach((s) => add(s, p));
    if (e.energy === 1) add('schlapp', p);
    if (e.pain >= 2) add('schmerz', p);
  });
  if (by.has('krampf')) by.delete('schmerz'); // meist dasselbe
  const names = { schlapp: $t('Erschöpfung'), schmerz: $t('Schmerzen') };
  return [...by].map(([id, ps]) => {
    const hits = new Set(ps.map((p) => p.c)).size;
    const at = ps.map((p) => p.at).sort((a, b) => a - b);
    const q = (x) => at[Math.min(at.length - 1, Math.round(x * (at.length - 1)))];
    const a = q(0.15), b = q(0.85);
    const when = b < 0 ? { before: [-b, -a] } : a > 0 && b - a <= 5 ? { a, b } : a < 0 && b <= 5 ? { around: true } : null;
    return { id, name: names[id] || (SYM.get(id) || {}).noun || symName(id), hits, of: seen.size, when };
  }).filter((x) => x.of >= 2 && x.hits >= 2 && x.hits / x.of >= 0.5).sort((x, y) => y.hits - x.hits).slice(0, 4);
}
/** „meist an Tag 1 bis 2“ */
export function whenText(w) {
  if (!w) return $t('über den Zyklus verteilt');
  if (w.around) return $t('meist rund um den Beginn der Periode');
  if (w.before) return w.before[0] === w.before[1] ? (w.before[0] === 1 ? $t('meist am Tag vor der Periode') : $t`meist ${w.before[0]} Tage vor der Periode`) : $t`meist ${w.before[0]} bis ${w.before[1]} Tage vor der Periode`;
  return w.a === w.b ? $t`meist an Tag ${w.a}` : $t`meist an Tag ${w.a} bis ${w.b}`;
}

/** Vorschau, wenn die Periode in den naechsten sieben Tagen beginnen kann und Beschwerden dann ueblich sind -> { names, f } */
export function outlook(t = today()) {
  const f = forecast(t);
  if (!f || periodOn(t) || f.late || gap(t, f.from) > 7) return null;
  const list = symptomPattern().filter((p) => p.when && (p.when.around || p.when.before || p.when.a <= 3));
  return list.length ? { f, names: listText(list.slice(0, 2).map((p) => (isEn ? p.name.toLowerCase() : p.name))), hits: list[0].hits, of: list[0].of } : null;
}

// ---------- Hinweise, etwas abklaeren zu lassen ----------
// Grenzen nach FIGO (im MSD Manual), AAFP und der Leitlinie der Endocrine Society; Schmerzen nach IQWiG.
const HIDE_DAYS = 60;
export function warnings(t = today()) {
  const c = cfg(), out = [];
  if (!isOn()) return out;
  const ps = periods(), last = ps[ps.length - 1];
  const all = cycles().filter((x) => x.len != null && !x.skip && !x.gapLike);
  const l3 = all.slice(-3), many = (f) => l3.length >= 2 && l3.filter(f).length >= 2;
  const natural = c.mode === 'natur';
  if (natural && last && gap(last.start, t) > ABSENT) {
    out.push({ id: 'aus', title: $t('Seit über drei Monaten keine Periode'), text: $t('Hast du nur vergessen, sie einzutragen? Sonst lass das abklären. Es kann eine Schwangerschaft sein, aber auch ein Zeichen, dass du für dein Training zu wenig isst.') });
  }
  if (natural && many((x) => x.len > 38)) out.push({ id: 'lang', title: $t('Deine Zyklen sind eher lang'), text: $t('Mehrere Zyklen waren länger als 38 Tage. Bleibt das so, sprich in der Frauenarztpraxis darüber.') });
  if (natural && many((x) => x.len < 24)) out.push({ id: 'kurz', title: $t('Deine Zyklen sind eher kurz'), text: $t('Mehrere Zyklen waren kürzer als 24 Tage. Bleibt das so, sprich in der Frauenarztpraxis darüber.') });
  const l6 = all.slice(-6).map((x) => x.len);
  if (natural && l6.length >= 4 && Math.max(...l6) - Math.min(...l6) > 9) out.push({ id: 'schwankt', title: $t('Deine Zyklen schwanken stark'), text: $t`Sie waren zuletzt zwischen ${Math.min(...l6)} und ${Math.max(...l6)} Tage lang. Bleibt das so, lass es abklären.` });
  const open = openPeriod();
  const p3 = ps.filter((p) => !p.skip).slice(-3);
  if ((open && gap(open.start, t) + 1 > 8) || p3.filter((p) => p.end && gap(p.start, p.end) + 1 > 8).length >= 2) {
    out.push({ id: 'dauer', title: $t('Deine Blutung dauert lange'), text: $t('Mehr als acht Tage sind ein Grund, es abklären zu lassen. Ist sie schon vorbei? Dann trag das Ende ein.') });
  }
  const log = db.state.settings.cycleLog || [];
  const inP = (p, f) => log.filter((e) => e.date >= plus(p.start, -2) && e.date <= endOf(p, t) && f(e)).length;
  if (p3.filter((p) => inP(p, (e) => e.flow === 3) >= 3).length >= 2) {
    out.push({ id: 'stark', title: $t('Oft starke Blutung'), text: $t('Ist eine Binde oder ein Tampon nach weniger als drei Stunden voll oder kommen große Klumpen, lass es abklären.') });
  }
  if (p3.filter((p) => inP(p, (e) => e.pain === 3) >= 1).length >= 2) {
    out.push({ id: 'schmerz', title: $t('Immer wieder starke Schmerzen'), text: $t('Starke Regelschmerzen musst du nicht einfach aushalten. Dahinter kann zum Beispiel eine Endometriose stecken. Lass das abklären.') });
  }
  return out.filter((w) => !(c.hide[w.id] && gap(c.hide[w.id], t) < HIDE_DAYS));
}
export const hideWarning = (id) => saveCfg({ hide: { ...cfg().hide, [id]: today() } });
