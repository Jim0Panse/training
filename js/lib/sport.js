// Hauptsport (z. B. Badminton) und weitere Sportarten: feste Trainingszeiten, eingetragene Trainings und ihre Belastung fuer
// Erholung und Wochen-Saetze.
//
// Alles liegt in den Einstellungen und kommt so ohne Extra-Aufwand ins Backup:
// - settings.sport: { name, icon, preset | customId, primary, secondary, intensity, countWeek, countBalance, schedule }
//   oder null (kein Sport). preset: id einer Vorlage (data/sports.js), customId: eine eigene Sportart.
//   schedule: Trainingseinheiten [{ id, day (0 = Montag … 6 = Sonntag), start: 'HH:MM', end: 'HH:MM',
//   from: 'YYYY-MM-DD', name, place, focus, intensity, primary, secondary }]
//   from: seit wann die Zeit gilt (fuer die Quote; fehlt bei der Vorgabe = schon immer).
//   Seit 1.14 (alle optional): name („Vereinstraining“), place (Ort), focus (Schwerpunkt als Text),
//   intensity (eigene Belastung, sonst die des Sports), primary/secondary (eigene Muskeln, sonst die des
//   Sports). Belastung und Muskeln der Einheit gehen in Erholung und Wochen-Saetze ein.
// - settings.sportMore: weitere Sportarten (seit 1.72), jede gebaut wie settings.sport, dazu id. Eintraege, Termine und
//   Einheiten einer weiteren Sportart tragen ihre sportId; fehlt sie, gehoeren sie zum Hauptsport ('main').
//   sports() liefert alle, der Hauptsport steht vorn. Wird er entfernt, rueckt der naechste nach und behaelt seine id.
// - settings.sportLog: [{ id, date: 'YYYY-MM-DD', start: 'HH:MM', min, status: 'done' | 'skipped', slotId, effort }]
//   effort: wie anstrengend es wirklich war ('locker' | 'mittel' | 'intensiv'), gefragt im neuen Wochenplan (systemOn in
//   lib/trial.js). Dann bestimmt es die Belastung statt der Einstellung der Einheit.
//   Hoechstens ein Eintrag je Tag und Sportart. 'skipped' merkt sich ein „Nein“, damit die Frage nicht wiederkommt.
//   slotId: die Einheit, zu der der Eintrag gehoert (fehlt sie, gilt die Einheit am selben Wochentag).
// - settings.sportEvents: Spiele und Turniere [{ id, kind: 'spiel' | 'turnier', name, place, date: 'YYYY-MM-DD',
//   days (1-3), start, end, week }]. week: die Woche gilt als Turnierwoche (lib/plan.js). An ihren Tagen
//   ersetzen sie die festen Trainingszeiten ihrer Sportart (slotsOn), auch fuer Start-Karte und Erholung.
// - settings.sportCustom: eigene Sportarten [{ id, name, icon, primary, secondary, intensity }], damit
//   ihre Muskeln beim Wechsel zu einer anderen Sportart nicht verloren gehen.
//
// Belastung: Ein Training zaehlt wie Saetze einer Uebung, Hauptmuskeln voll, Nebenmuskeln halb. Wie
// viele, haengt von Belastung und Dauer ab (sportLoad). Fuer die Erholung zaehlt es immer, ab dem
// Trainingsende; fuer die Wochen-Saetze nur, wenn countWeek an ist.
// In der Muskelbalance (4 Wochen, 12 Wochen, Wochenplan) entscheidet countBalance (sportInBalance).

import { $t } from './i18n.js';
import * as db from '../db.js';
import { dateKey, fromKey, addDays, startOfDay, dayDiff, fmtSpan } from './format.js';
import { uid, clamp } from './dom.js';
import { SPORT_PRESETS, sportFromPreset } from '../data/sports.js';
import { sportOn, systemOn } from './trial.js';

export const WEEKDAYS = [$t('Montag'), $t('Dienstag'), $t('Mittwoch'), $t('Donnerstag'), $t('Freitag'), $t('Samstag'), $t('Sonntag')];
export const WEEKDAYS_SHORT = [$t('Mo'), $t('Di'), $t('Mi'), $t('Do'), $t('Fr'), $t('Sa'), $t('So')];
export const INTENSITY = [['locker', $t('Locker')], ['mittel', $t('Mittel')], ['intensiv', $t('Intensiv')]];
const BASE = { locker: 2, mittel: 3, intensiv: 4 }; // gleichwertige Saetze fuer Hauptmuskeln bei 90 min
export const DEFAULT_MIN = 90;
const ASK_DAYS = 2; // so viele Tage zurueck fragt die Start-Karte nach einem verpassten Eintrag

/** Der Hauptsport. Der ganze Bereich ist in Erprobung (lib/trial.js): Ausgeschaltet gibt es keine Sportart, damit auch keine Eintraege und Termine */
export const sport = () => (sportOn() ? db.state.settings.sport || null : null);
const moreSports = () => (Array.isArray(db.state.settings.sportMore) ? db.state.settings.sportMore : []);
/** Alle Sportarten, der Hauptsport zuerst */
export const sports = () => (sport() ? [sport(), ...moreSports()] : []);
export const sportId = (sp) => (sp && sp.id) || 'main';
export const sportById = (id) => sports().find((sp) => sportId(sp) === id) || null;
/** Sportart eines Eintrags, Termins oder einer Einheit (null, wenn es sie nicht mehr gibt); ohne Angabe der Hauptsport */
export const sportOf = (x) => (x ? sportById(x.sportId || 'main') : sport());
const tagged = (x, sp) => (sportId(sp) === 'main' ? x : { ...x, sportId: sportId(sp) });
/** Name fuer mehrere zusammen: der einzige oder „Sport“ */
export const sportLabel = (list = sports()) => (list.length === 1 ? list[0].name : $t('Sport'));
/** „2× Badminton  1× Laufen“ aus Eintraegen oder Einheiten -> [text] */
export function countBySport(list) {
  return sports().map((sp) => [sp, list.filter((x) => sportOf(x) === sp).length]).filter(([, n]) => n).map(([sp, n]) => `${n}× ${sp.name}`);
}
export const sportLog = () => (Array.isArray(db.state.settings.sportLog) ? db.state.settings.sportLog : []);
export const customSports = () => (Array.isArray(db.state.settings.sportCustom) ? db.state.settings.sportCustom : []);

/** Vorlage, aus der der Sport stammt (auch fuer Staende vor 1.13.1 ohne preset: ueber den Namen) */
export function presetOf(sp = sport()) {
  if (!sp || sp.customId) return null;
  return SPORT_PRESETS.find((p) => p.id === sp.preset) || SPORT_PRESETS.find((p) => p.name.toLowerCase() === String(sp.name || '').trim().toLowerCase()) || null;
}

/** Bild des Sports (icons.js): eigenes, das der Vorlage oder ein allgemeines */
export function sportIcon(sp = sport()) {
  if (sp && sp.icon) return sp.icon;
  const p = presetOf(sp);
  return p ? p.icon : 'sp_eigene';
}

/** Bilder zur Auswahl fuer eigene Sportarten */
export const SPORT_ICONS = ['sp_eigene', ...SPORT_PRESETS.map((p) => p.icon)];

// ---------- Zeiten ----------
const pad = (n) => String(n).padStart(2, '0');
export const toMin = (hhmm) => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
export const fromMin = (min) => { const v = ((Math.round(min) % 1440) + 1440) % 1440; return `${pad(Math.floor(v / 60))}:${pad(v % 60)}`; };
/** Dauer einer Trainingszeit in Minuten (ueber Mitternacht hinaus moeglich) */
export const slotMin = (s) => { const d = toMin(s.end) - toMin(s.start); return d > 0 ? d : d + 1440; };
export const weekdayIdx = (d) => (d.getDay() + 6) % 7; // Montag = 0
const at = (date, hhmm) => { const d = startOfDay(date); d.setMinutes(toMin(hhmm)); return d; };

/** Dauer, die ein Eintrag ohne passende Trainingszeit bekommt: die der ersten Trainingszeit, sonst 90 min */
export function defaultMin(sp = sport()) {
  const s = sp && sp.schedule && sp.schedule[0];
  return s ? slotMin(s) : DEFAULT_MIN;
}

/** Beginn und Ende eines eingetragenen Trainings */
export const entryStart = (e) => at(fromKey(e.date), e.start || '18:00');
export const entryEnd = (e) => new Date(entryStart(e).getTime() + (e.min || DEFAULT_MIN) * 60000);

// ---------- Trainingseinheiten ----------
/** Hat die Einheit eigene Muskeln? */
export const ownMuscles = (s) => !!s && Array.isArray(s.primary) && Array.isArray(s.secondary);
/** Belastung einer Einheit: eigene, sonst die des Sports */
export const slotIntensity = (s, sp = sportOf(s)) => (s && BASE[s.intensity] ? s.intensity : (sp && sp.intensity) || 'mittel');
/** Muskeln einer Einheit: eigene, sonst die des Sports -> { primary, secondary } */
export function slotMuscles(s, sp = sportOf(s)) {
  if (ownMuscles(s)) return { primary: s.primary, secondary: s.secondary };
  return { primary: (sp && sp.primary) || [], secondary: (sp && sp.secondary) || [] };
}
export const intensityLabel = (v) => (INTENSITY.find(([k]) => k === v) || INTENSITY[1])[1];

// ---------- Spiele und Turniere ----------
// Zwei Arten: 'spiel' (ein Abend) und 'turnier' (ganzer Tag, bis 3 Tage, macht die Woche zur Turnierwoche).
// Wie die grosse Art heisst, haengt vom Sport ab (data/sports.js, events): Turnier, Wettkampf oder Rennen.
// Laeufer und Schwimmer kennen keine Spiele, dort gibt es nur die grosse Art.
const BIG = {
  turnier: { one: $t('Turnier'), many: $t('Turniere'), week: $t('Turnierwoche'), weeks: $t('Turnierwochen') },
  wettkampf: { one: $t('Wettkampf'), many: $t('Wettkämpfe'), week: $t('Wettkampfwoche'), weeks: $t('Wettkampfwochen'), m: true },
  rennen: { one: $t('Rennen'), many: $t('Rennen##Mehrzahl'), week: $t('Rennwoche'), weeks: $t('Rennwochen') },
};
/**
 * Bezeichnungen der Termine fuer den Sport: title (Abschnitt im Wochenplan), add (Knopf), kinds (Arten zur
 * Wahl), first (Vorgabe fuer neue Termine), big (Name der grossen Art), week/weeks (Turnierwoche).
 * Eigene Sportarten: Spiele und Turniere. Ohne sp fuer alle Sportarten zusammen.
 */
export function eventWords(sp = null) {
  const terms = [...new Set((sp ? [sp] : sports()).map((x) => (presetOf(x) || {}).events || null))];
  const term = terms.length === 1 ? terms[0] : null;
  const big = BIG[term] || BIG.turnier;
  const games = !term || term === 'spiel' || term === 'turnier'; // gibt es Spiele?
  const title = term === 'spiel' ? $t('Spiele') : term ? big.many : $t('Spiele und Turniere');
  const one = term === 'spiel' ? $t('Spiel') : term ? big.one : $t('Spiel oder Turnier');
  return {
    title, one, add: $t`${one} eintragen`, big: big.one, bigM: !!big.m, week: big.week, weeks: big.weeks,
    kinds: games ? ['spiel', 'turnier'] : ['turnier'],
    first: term === 'spiel' ? 'spiel' : 'turnier',
  };
}
export const EVENT_KIND = { spiel: $t('Spiel'), turnier: $t('Turnier') };
/** „Spiel“ oder die grosse Art des Sports („Turnier“, „Wettkampf“, „Rennen“) */
export const eventKind = (e) => (e && e.kind === 'spiel' ? EVENT_KIND.spiel : eventWords(sportOf(e)).big);
/** „nächstes Training“, „nächstes Spiel“, „nächster Wettkampf“ (e: Termin oder null fuer ein Training) */
export const nextText = (e) => (e && e.kind !== 'spiel' && eventWords(sportOf(e)).bigM ? $t`nächster ${eventKind(e)}` : $t`nächstes ${e ? eventKind(e) : $t('Training##Sport')}`);
/** Alles Gespeicherte, auch ohne Sportart und bei ausgeschaltetem Hauptsport */
export const savedEvents = () => (Array.isArray(db.state.settings.sportEvents) ? db.state.settings.sportEvents : []);
/** Termine (einer oder aller Sportarten), der frueheste zuerst; ohne ihre Sportart keine (sie bleiben aber gespeichert) */
export function sportEvents(sp = null) {
  return savedEvents().filter((e) => { const x = sportOf(e); return x && (!sp || x === sp); }).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : toMin(a.start) - toMin(b.start)));
}
export const eventTitle = (e) => (e.name || '').trim() || eventKind(e);
/** Letzter Tag eines Termins (dateKey) */
export const eventEnd = (e) => dateKey(addDays(fromKey(e.date), (e.days || 1) - 1));
export const eventsOn = (key, sp = null) => sportEvents(sp).filter((e) => e.date <= key && key <= eventEnd(e));
/** Termin in der Form einer Trainingseinheit: zaehlt als intensives Training mit den Muskeln des Sports */
export const eventSlot = (e, key) => ({
  id: `ev:${e.id}`, event: e, first: key === e.date, day: weekdayIdx(fromKey(key)), start: e.start, end: e.end,
  name: eventTitle(e), place: e.place || '', intensity: 'intensiv', ...(e.sportId ? { sportId: e.sportId } : {}),
});

/** Termin anlegen (ohne id) oder aendern */
export async function saveEvent(ev) {
  const e = { ...ev, id: ev.id || uid() };
  await db.saveSettings({ sportEvents: [...savedEvents().filter((x) => x.id !== e.id), e] });
  return e;
}
export async function removeEvent(id) {
  await db.saveSettings({ sportEvents: savedEvents().filter((x) => x.id !== id) });
}

/** Einheit eines Eintrags: ueber slotId, sonst Spiel oder Turnier des Tags, sonst die am selben Wochentag mit der naechstgelegenen Startzeit */
export function slotOf(e, sp = sportOf(e)) {
  if (!sp || !e || !Array.isArray(sp.schedule)) return null;
  if (e.slotId) { const s = sp.schedule.find((x) => x.id === e.slotId); if (s) return tagged(s, sp); }
  const evs = eventsOn(e.date, sp);
  if (evs.length) return eventSlot(evs.find((x) => `ev:${x.id}` === e.slotId) || evs[0], e.date);
  const day = weekdayIdx(fromKey(e.date));
  const t = toMin(e.start || '18:00');
  let best = null;
  sp.schedule.forEach((s) => {
    if (s.day === day && (!best || Math.abs(toMin(s.start) - t) < Math.abs(toMin(best.start) - t))) best = s;
  });
  return best && tagged(best, sp);
}

// ---------- Belastung ----------
/** Gleichwertige Saetze fuer die Hauptmuskeln eines Trainings (Nebenmuskeln die Haelfte) */
export function sportLoad(min, sp = sport(), intensity = null) {
  if (!sp) return 0;
  return Math.round((BASE[intensity || sp.intensity] || BASE.mittel) * clamp(min / 90, 0.5, 1.6) * 10) / 10;
}

/** Saetze pro Muskel fuer ein erledigtes Training: Belastung und Muskeln seiner Einheit */
export function entryMuscleSets(e, sp = sportOf(e)) {
  if (!sp || !e || e.status !== 'done') return {};
  return unitMuscleSets(slotOf(e, sp), e.min || DEFAULT_MIN, sp, systemOn() ? e.effort : null);
}

/** Saetze pro Muskel fuer eine Einheit dieser Dauer (slot null = wie der Sport), auch fuer den Wochenplan */
export function unitMuscleSets(slot, min, sp = sportOf(slot), effort = null) {
  const out = {};
  const n = sportLoad(min, sp, effort || slotIntensity(slot, sp));
  const { primary, secondary } = slotMuscles(slot, sp);
  primary.forEach((m) => { out[m] = (out[m] || 0) + n; });
  secondary.forEach((m) => { if (!primary.includes(m)) out[m] = (out[m] || 0) + n * 0.5; });
  return out;
}

/** Erledigte Trainings (einer oder aller Sportarten), deren Tag im Zeitraum [from, to) liegt (Zeitstempel in ms) */
export function doneEntries(from = -Infinity, to = Infinity, sp = null) {
  return sportLog().filter((e) => {
    if (e.status !== 'done') return false;
    const own = sportOf(e);
    if (!own || (sp && own !== sp)) return false;
    const t = fromKey(e.date).getTime();
    return t >= from && t < to;
  });
}

/** Saetze pro Muskel aus allen Sportarten im Zeitraum, je Sportart nur, wenn sie in den Wochen-Saetzen mitzaehlen soll */
export function sportSetsBetween(from, to) {
  const out = {};
  doneEntries(from, to).filter((e) => sportOf(e).countWeek).forEach((e) => {
    const m = entryMuscleSets(e);
    for (const k in m) out[k] = (out[k] || 0) + m[k];
  });
  return out;
}

/** Zaehlt die Sportart in der Muskelbalance mit? Solange dort nichts gewaehlt ist, wie bei den Wochen-Saetzen */
export function sportInBalance(sp = sport()) {
  return !!sp && !!(sp.countBalance ?? sp.countWeek);
}

/** Fuer die Erholung: [{ load: { muskel: saetze }, t: Trainingsende in ms }] im Zeitraum (since, until] */
export function sportLoads(since, until) {
  return doneEntries().map((e) => ({ load: entryMuscleSets(e), t: entryEnd(e).getTime() }))
    .filter((x) => x.t > since && x.t <= until);
}

/** Tage mit erledigtem Training, fuer die Kalender: Map dateKey -> Namen der Sportarten */
export function sportDays() {
  const map = new Map();
  doneEntries().forEach((e) => map.set(e.date, [...(map.get(e.date) || []), sportOf(e).name]));
  return map;
}
/** Tage mit Turnier, Wettkampf oder Rennen, fuer die Kalender: Map dateKey -> Termin. Abgesagte („nicht dabei“) fehlen */
export function cupDays() {
  const map = new Map();
  sportEvents().filter((e) => e.kind !== 'spiel').forEach((e) => {
    for (let i = 0; i < (e.days || 1); i++) {
      const key = dateKey(addDays(fromKey(e.date), i)), log = entryOn(key, sportOf(e));
      if (!map.has(key) && !(log && log.status === 'skipped')) map.set(key, e);
    }
  });
  return map;
}

// ---------- Trainingszeiten ----------
export const entryOn = (key, sp = sport()) => sportLog().find((e) => e.date === key && (e.sportId || 'main') === sportId(sp)) || null;

/**
 * Trainingszeiten an diesem Tag, nach Beginn sortiert; eine Zeit gilt erst ab dem Tag, an dem sie eingetragen
 * wurde. Ein Spiel oder Turnier ersetzt sie. Ohne sp von allen Sportarten.
 */
export function slotsOn(date, sp = null) {
  if (!sp) return sports().flatMap((x) => slotsOn(date, x)).sort((a, b) => toMin(a.start) - toMin(b.start));
  if (!Array.isArray(sp.schedule)) return [];
  const i = weekdayIdx(date);
  const key = dateKey(date);
  const evs = eventsOn(key, sp);
  if (evs.length) return evs.map((e) => eventSlot(e, key));
  return sp.schedule.filter((s) => s.day === i && (!s.from || s.from <= key)).map((s) => tagged(s, sp)).sort((a, b) => toMin(a.start) - toMin(b.start));
}

/** Konkreter Termin einer Trainingszeit an einem Tag */
export function occurrence(date, s) {
  const start = at(date, s.start);
  const min = slotMin(s);
  return { date: dateKey(date), start: s.start, end: s.end, min, startAt: start, endAt: new Date(start.getTime() + min * 60000), slot: s };
}

/** Termin kurz: „19:00–21:00 Uhr  Halle Nord“ (Ort, wenn eingetragen; Geviert-Leerzeichen dazwischen) */
export function occText(o) {
  const place = o.slot && (o.slot.place || '').trim();
  return `${fmtSpan(o.start, o.end)}${place ? `\u2003${place}` : ''}`;
}
/** Name einer Einheit, sonst der Wochentag */
export const slotTitle = (s) => ((s && (s.name || '').trim()) || WEEKDAYS[s ? s.day : 0]);

/** Naechster Termin, der noch nicht vorbei ist (heute oder in den naechsten 7 Tagen); Tage mit Eintrag sind erledigt. Ohne sp von allen Sportarten */
export function nextSlot(now = new Date(), sp = null) {
  for (let i = 0; i <= 7; i++) {
    const d = addDays(startOfDay(now), i);
    const o = slotsOn(d, sp).filter((s) => !entryOn(dateKey(d), sportOf(s))).map((s) => occurrence(d, s)).find((x) => x.endAt > now);
    if (o) return o;
  }
  return null;
}

/** Juengster vergangener Termin ohne Eintrag (bis ASK_DAYS zurueck) – danach fragt die Start-Karte */
export function dueSlot(now = new Date(), sp = sport()) {
  for (let i = 0; i <= ASK_DAYS; i++) {
    const d = addDays(startOfDay(now), -i);
    if (entryOn(dateKey(d), sp)) continue;
    const past = slotsOn(d, sp).map((s) => occurrence(d, s)).filter((x) => x.endAt <= now);
    if (past.length) return past[past.length - 1];
  }
  return null;
}

/** Letztes erledigtes Training */
export function lastDone(sp = null) {
  const list = doneEntries(-Infinity, Infinity, sp);
  return list.length ? list[list.length - 1] : null;
}

/**
 * Quote im Zeitraum [from, to): Tage mit einem Termin, der schon begonnen hat (slotsOn: erst ab dem Tag, an dem
 * die Zeit eingetragen wurde), und wie viele davon mit erledigtem Training. Extra-Trainings an anderen
 * Tagen zaehlen hier nicht, so bleibt die Quote hoechstens 100 %.
 */
export function quoteBetween(from, to, now = new Date(), sp = sport()) {
  let planned = 0, attended = 0;
  for (let d = startOfDay(from); d < to; d = addDays(d, 1)) {
    const key = dateKey(d);
    const due = slotsOn(d, sp).some((s) => occurrence(d, s).startAt <= now);
    if (!due) continue;
    planned += 1;
    const e = entryOn(key, sp);
    if (e && e.status === 'done') attended += 1;
  }
  return { planned, attended };
}

/**
 * Was zeigt die Start-Karte?
 * - done:  heute eingetragen (Rueckgaengig moeglich)
 * - ask:   ein Termin ist vorbei, aber nicht beantwortet -> „Ja, war da“ / „Nein“. Kommt vor „today“:
 *          Die Frage verfaellt nach ASK_DAYS, der heutige Termin wartet einen Tipp lang.
 * - today: heute ist Training und noch nicht vorbei -> „Ich gehe hin“ / „Heute nicht“
 * - idle:  sonst -> „War heute da“ / „Gehe jetzt hin“, dazu der naechste Termin
 */
export function cardState(now = new Date(), sp = sport()) {
  if (!sp) return null;
  const today = dateKey(now);
  const te = entryOn(today, sp);
  if (te && te.status === 'done') return { kind: 'done', entry: te };
  const due = dueSlot(now, sp);
  if (due) return { kind: 'ask', occ: due };
  if (!te) {
    const o = slotsOn(now, sp).map((s) => occurrence(now, s)).find((x) => x.endAt > now);
    if (o) return { kind: 'today', occ: o };
  }
  return { kind: 'idle', next: nextSlot(now, sp), last: lastDone(sp) };
}

// ---------- Schreiben ----------
const byTime = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : toMin(a.start) - toMin(b.start));

const sameUnit = (a, b) => a.date === b.date && (a.sportId || 'main') === (b.sportId || 'main');
/** Training eintragen bzw. ersetzen (ein Eintrag je Tag und Sportart) */
export async function logSport({ date, start, min, status = 'done', slotId = null, sportId: of = 'main' }) {
  const list = sportLog().filter((e) => !sameUnit(e, { date, sportId: of }));
  const e = { id: uid(), date, start: start || '18:00', min: Math.max(5, Math.round(min || DEFAULT_MIN)), status };
  if (slotId) e.slotId = slotId;
  if (of && of !== 'main') e.sportId = of;
  list.push(e);
  await db.saveSettings({ sportLog: list.sort(byTime) });
}

export async function removeSportEntry(id) {
  await db.saveSettings({ sportLog: sportLog().filter((e) => e.id !== id) });
}

/** Wie anstrengend war es? null nimmt die Angabe zurueck */
export async function rateSport(id, effort) {
  await db.saveSettings({ sportLog: sportLog().map((e) => { if (e.id !== id) return e; const { effort: old, ...rest } = e; return effort ? { ...rest, effort } : rest; }) });
}

/** Geloeschten Eintrag unveraendert zurueckholen (ersetzt einen neueren desselben Tags) */
export async function restoreSportEntry(entry) {
  await db.saveSettings({ sportLog: [...sportLog().filter((e) => !sameUnit(e, entry)), entry].sort(byTime) });
}

/** Eine Sportart aendern; ohne id den Hauptsport */
export async function saveSport(patch, id = sportId(sport())) {
  if (!sport() || id === sportId(sport())) await db.saveSettings({ sport: { ...(sport() || {}), ...patch } });
  else await db.saveSettings({ sportMore: moreSports().map((sp) => (sp.id === id ? { ...sp, ...patch } : sp)) });
}

/** Sportart entfernen; nach dem Hauptsport rueckt die naechste nach -> Funktion, die alles zurueckholt */
export async function removeSport(id) {
  const old = { sport: sport(), sportMore: moreSports() };
  const [first = null, ...rest] = sports().filter((sp) => sportId(sp) !== id);
  await db.saveSettings({ sport: first, sportMore: rest });
  return () => db.saveSettings(old);
}

/** Eine weitere Sportart zum Hauptsport machen; der bisherige bleibt als weitere */
export async function makeMain(id) {
  const next = sportById(id);
  if (!next) return;
  const rest = sports().filter((sp) => sp !== next).map((sp) => ({ ...sp, id: sportId(sp) }));
  await db.saveSettings({ sport: next, sportMore: rest });
}

/** Trainingszeiten hinzufuegen: [{ day, start, end }], jeder Tag mit eigener Uhrzeit */
export async function addSlots(list, id = sportId(sport())) {
  const sp = sportById(id);
  const from = dateKey(new Date());
  const schedule = [...(sp.schedule || []), ...list.map(({ day, start, end }) => ({ id: uid(), day, start, end, from }))]
    .sort((a, b) => a.day - b.day || toMin(a.start) - toMin(b.start));
  await saveSport({ schedule }, id);
}

// ---------- Sportart wechseln ----------
/** Schluessel der gerade gewaehlten Sportart: 'p:<vorlage>', 'c:<eigene>' oder '' */
export function sportKey(sp = sport()) {
  if (!sp) return '';
  if (sp.customId) return `c:${sp.customId}`;
  const p = presetOf(sp);
  return p ? `p:${p.id}` : '';
}

/** Ist der aktuelle Sport eine eigene Sportart, merkt sie sich ihre Muskeln und Belastung */
function keepCustom(list, sp) {
  if (!sp || !sp.customId) return list;
  return list.map((c) => (c.id === sp.customId
    ? { ...c, name: sp.name, icon: sp.icon, primary: [...(sp.primary || [])], secondary: [...(sp.secondary || [])], intensity: sp.intensity }
    : c));
}

/**
 * Zu einer anderen Sportart wechseln ('p:<vorlage>' oder 'c:<eigene>'). Name, Bild, Muskeln und
 * Belastung kommen von ihr; Trainingszeiten, Mitzaehlen und Eintraege bleiben. id: welche Sportart wechselt
 * (sonst der Hauptsport), 'new': eine weitere kommt dazu -> ihre id.
 */
export async function chooseSport(key, id = sportId(sport())) {
  const sp = id === 'new' ? null : sportById(id);
  let custom = keepCustom(customSports(), sp);
  // Ein frei benannter Sport ohne Vorlage (aus 1.13.0) bleibt als eigene Sportart erhalten
  if (sp && !sp.customId && !presetOf(sp) && (sp.name || '').trim()) {
    custom = [...custom, { id: uid(), name: sp.name.trim(), icon: sp.icon || 'sp_eigene', primary: [...(sp.primary || [])], secondary: [...(sp.secondary || [])], intensity: sp.intensity || 'mittel' }];
  }
  let base = null;
  if (key.startsWith('p:')) {
    const p = SPORT_PRESETS.find((x) => x.id === key.slice(2));
    if (p) { const f = sportFromPreset(p); base = { name: f.name, icon: f.icon, preset: f.preset, customId: null, primary: f.primary, secondary: f.secondary, intensity: f.intensity }; }
  } else if (key.startsWith('c:')) {
    const c = custom.find((x) => x.id === key.slice(2));
    if (c) base = { name: c.name, icon: c.icon || 'sp_eigene', preset: null, customId: c.id, primary: [...c.primary], secondary: [...c.secondary], intensity: c.intensity || 'mittel' };
  }
  if (!base) return null;
  const keep = sp ? { countWeek: sp.countWeek, countBalance: sp.countBalance, schedule: sp.schedule || [] } : { countWeek: true, schedule: [] };
  const next = { ...(sp && sp.id ? { id: sp.id } : {}), ...keep, ...base };
  if (id === 'new' && sport()) {
    next.id = uid();
    await db.saveSettings({ sportMore: [...moreSports(), next], sportCustom: custom });
  } else if (!sp || sp === sport()) await db.saveSettings({ sport: next, sportCustom: custom });
  else await db.saveSettings({ sportMore: moreSports().map((x) => (x === sp ? next : x)), sportCustom: custom });
  return sportId(next);
}

/** Eigene Sportart anlegen und gleich waehlen; Muskeln waehlt man danach auf der Seite */
export async function addCustomSport({ name, icon = 'sp_eigene' }, id = sportId(sport())) {
  const c = { id: uid(), name, icon, primary: [], secondary: [], intensity: 'mittel' };
  await db.saveSettings({ sportCustom: [...keepCustom(customSports(), sportById(id)), c] });
  return chooseSport(`c:${c.id}`, id);
}

/** Eigene Sportart loeschen (nicht die gerade gewaehlte) -> Funktion, die sie zurueckholt */
export async function removeCustomSport(id) {
  const i = customSports().findIndex((c) => c.id === id);
  const old = customSports()[i];
  await db.saveSettings({ sportCustom: customSports().filter((c) => c.id !== id) });
  return async () => {
    const list = [...customSports()];
    if (old) list.splice(Math.min(i, list.length), 0, old);
    await db.saveSettings({ sportCustom: list });
  };
}

const slotOwner = (id) => sports().find((sp) => (sp.schedule || []).some((s) => s.id === id)) || null;
const bySlot = (a, b) => a.day - b.day || toMin(a.start) - toMin(b.start);
/** Trainingszeit mit dieser id samt ihrer Sportart -> { slot, sp } oder null */
export const slotById = (id) => { const sp = slotOwner(id); return sp && { sp, slot: sp.schedule.find((s) => s.id === id) }; };

/** Trainingszeit loeschen -> Funktion, die sie zurueckholt (false, wenn es ihre Sportart nicht mehr gibt) */
export async function removeSlot(id) {
  const found = slotById(id);
  if (!found) return () => false;
  const own = sportId(found.sp);
  await saveSport({ schedule: found.sp.schedule.filter((s) => s.id !== id) }, own);
  return async () => {
    const sp = sportById(own);
    if (!sp) return false;
    await saveSport({ schedule: [...(sp.schedule || []), found.slot].sort(bySlot) }, own);
    return true;
  };
}

/** Einheit aendern (Name, Ort, Schwerpunkt, Zeit, Belastung, Muskeln); null-Werte entfernen das Feld */
export async function updateSlot(id, patch) {
  const sp = slotOwner(id);
  if (!sp) return;
  const schedule = sp.schedule.map((s) => {
    if (s.id !== id) return s;
    const n = { ...s, ...patch };
    Object.keys(n).forEach((k) => { if (n[k] == null || n[k] === '') delete n[k]; });
    return n;
  }).sort(bySlot);
  await saveSport({ schedule }, sportId(sp));
}

/** Startzeit fuer „Gehe jetzt hin“ und „War heute da“: auf 5 Minuten gerundet */
export function nowStart(now = new Date(), minus = 0) {
  const m = now.getHours() * 60 + now.getMinutes() - minus;
  return fromMin(Math.max(0, Math.round(m / 5) * 5));
}

/** Tag eines Termins kurz: „Heute“, „Morgen“, „Gestern“ oder der Wochentag */
export function dayLabel(date, now = new Date()) {
  const n = dayDiff(now, date);
  if (n === 0) return $t('Heute##Tag');
  if (n === 1) return $t('Morgen##Tag');
  if (n === -1) return $t('Gestern##Tag');
  return WEEKDAYS[weekdayIdx(date)];
}
