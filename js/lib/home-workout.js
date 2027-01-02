// Training fuer zuhause (in Erprobung, lib/trial.js homeOn): stellt ein Workout aus dem zusammen, was man zu Hause hat.
// Seite: views/home-workout.js (#/zuhause).
//
// what: 'statt' (t: ein Workout aus dem Studio ersetzen, mit denselben Muskeln), 'voll', eine Liste aus MUSCLE_GROUPS, 'ausdauer' oder 'dehnen'.
//
// Kraft: Jeder Muskel bekommt ein Ziel in effektiven Saetzen (Hauptmuskel 1, Nebenmuskel 0,5). Beim Ersetzen ist das sein Anteil am
// Studio-Workout, sonst WANT. Dann kommt immer das dazu, was dem Ziel am meisten hilft: eine Uebung mit zwei Saetzen oder ein Satz mehr, bis
// die Zeit voll ist. Welche Uebungen zu Hause gehen, sagt data/plans.js (homeMoves), es sind dieselben wie in den Startplaenen.
// - Mit wenig Zeit gibt es Supersaetze aus Uebungen fuer verschiedene Muskeln: gleich wirksam in weniger Zeit (Zhang et al. 2025).
// - Ab etwa 11 Saetzen je Muskel und Einheit kommt kaum etwas dazu (Remmert et al. 2025), darum PER_MUSCLE. Dann ist das Workout kuerzer als gewuenscht.
// - Mit leichten Gewichten waechst der Muskel genauso, solange der Satz schwer wird (Lopez et al. 2021): Das sagt der Hinweis im Workout.
// Ausdauer: ein Zirkel auf Zeit, auf Wunsch leise ohne Spruenge. Dehnen: einmal durch den ganzen Koerper.
//
// Das Workout traegt session.home ('kraft' | 'cardio' | 'dehnen'). Ersetzt es eines aus dem Plan, hat es dessen templateId und zaehlt damit im
// Wochenplan und fuer die Streak, aendert die Vorlage aber nie.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { toLang } from './i18n-data.js';
import { muscleSets, recovery } from './muscle-load.js';
import { substitutes } from './substitutes.js';
import { newSession, startWorkout } from './workout.js';
import { remainingMinutes } from './estimate.js';
import { planEntries, nameList } from './plan.js';
import { MUSCLE, MUSCLE_GROUPS, muscleName } from '../data/muscles.js';
import { MINUTES } from '../data/minutes.js';
import { homeMoves, homeAll, homeTarget, hintFor, splitPlace, EXTRA_IDS, WARMUP } from '../data/plans.js';

export const RANGE = { min: 10, max: 60 };
const WARM_FROM = 20;  // ab so vielen Minuten gibt es ein eigenes Aufwaermen
const PAIR_ALL = 40;   // bis hierher sind alle Uebungen Supersaetze, darueber nur noch die kleinen

// ---------- Was man zu Hause hat ----------
const KIT = EXTRA_IDS.homegym.filter((x) => !['laufband', 'rad', 'crosstrainer', 'rudergeraet'].includes(x));
const saved = () => db.state.settings.homeTrain || {};
/** Ohne eigene Angabe das, was man in der Einrichtung genannt hat */
function kitFromSetup() {
  const gear = [].concat(db.state.settings.gear || []), more = db.state.settings.gearMore || [];
  if (gear.includes('homegym')) return more;
  return [...(gear.includes('kurzhanteln') ? ['kh', ...more] : []), ...(gear.includes('koerper') ? more : []), ...more.filter((x) => x === 'band')];
}
/** Letzte Angaben -> { kit: [ids], minutes, quiet } */
export function homePrefs() {
  const { kit = kitFromSetup(), minutes = 30, quiet = false } = saved();
  return { kit: KIT.filter((x) => kit.includes(x)), minutes: Math.min(RANGE.max, Math.max(RANGE.min, minutes)), quiet };
}
export const saveHomePrefs = (patch) => db.saveSettings({ homeTrain: { ...saved(), ...patch } });

/** Wer in der Umfrage nichts gesagt hat, gilt nach 30 Workouts als geuebt */
const levelOf = () => db.state.settings.level || (db.doneSessions().length >= 30 ? 'geuebt' : 'neu');

// ---------- Kraft ----------
// Bewegungen aus data/plans.js in der Reihenfolge des Trainings, mit ihrer Art (n Grunduebung, i Isolation, r Rumpf)
const MOVES = Object.entries({
  knie: 'n', huefte: 'n', druck: 'n', rudern: 'n', zug: 'n', schulter: 'n', einbein: 'n', brust: 'i', po: 'i', beinbeuger: 'i', strecker: 'i', adduktoren: 'i',
  hinten: 'i', seite: 'i', bizeps: 'i', trizeps: 'i', waden: 'i', bauch: 'r', seitlich: 'r', ruecken: 'r',
});
const ORDER = Object.fromEntries(MOVES.map(([m], i) => [m, i]));
// Wie viel von der Zeit ein Muskel bekommt, je gewaehlter Gruppe (MUSCLE_GROUPS) und fuer den ganzen Koerper
const WANT = {
  brust: { brust: 1 },
  schulter: { schulter_seite: 1, schulter_hinten: 0.8, schulter_vorne: 0.7 },
  ruecken: { latissimus: 1, trapez: 0.7, unterer_ruecken: 0.4 },
  arme: { bizeps: 1, trizeps: 1 },
  bauch: { bauch_oben: 0.8, bauch_unten: 0.8, seitl_bauch: 0.8 },
  beine: { quadrizeps: 1, beinbeuger: 1, gesaess: 0.5, waden: 0.5, adduktoren: 0.2 },
  gesaess: { gesaess: 1, beinbeuger: 0.2 },
  voll: { quadrizeps: 1, brust: 1, latissimus: 1, gesaess: 0.8, beinbeuger: 0.8, trapez: 0.5, schulter_seite: 0.5, schulter_hinten: 0.4, bizeps: 0.4, trizeps: 0.4, schulter_vorne: 0.3, bauch_oben: 0.3, bauch_unten: 0.3, seitl_bauch: 0.3, unterer_ruecken: 0.2, waden: 0.2 },
};
const PER_MUSCLE = { neu: 8, geuebt: 10, profi: 11 }, PER_EXERCISE = { neu: 3, geuebt: 4, profi: 4 };
const OFF = 0.35;      // Abzug je Satz fuer einen Hauptmuskel, der gar nicht dran sein soll
const AGAIN = 0.8;     // dieselbe Bewegung noch einmal
const NEXT_BEST = 0.08; // je Platz weiter hinten in der Liste einer Bewegung
const TIRED_LESS = 0.7;
const MORE = 2;
const ASIDE = 0.3;      // was im Studio-Workout nur nebenbei arbeitet, tut das zu Hause auch: keine eigene Uebung dafuer
const SECOND = 0.6;     // ein Nebenmuskel zaehlt bei der Auswahl weniger als bei den Saetzen, sonst verdraengt eine Uebung fuer vieles die fuer das Wichtige

/** Ziele je Muskel -> { need: { muskel: anteil }, tired: [muskeln, die weniger bekommen], aside: [nur nebenbei] } */
function needOf(what, t) {
  const need = {}, tired = [], aside = [];
  if (what === 'statt') {
    const list = planEntries(t), main = new Set(list.filter(([e]) => e && e.category === 'kraft').flatMap(([e]) => e.primary));
    Object.assign(need, muscleSets(list));
    for (const m in need) if (!main.has(m)) { need[m] *= ASIDE; aside.push(m); }
  }
  else (what === 'voll' ? ['voll'] : what).forEach((g) => { for (const m in WANT[g]) need[m] = Math.max(need[m] || 0, WANT[g][m]); });
  delete need.unterarme; // arbeiten beim Ziehen ohnehin mit
  if (what === 'voll') {
    const rec = recovery();
    for (const m in need) {
      if (rec[m].status === 'tired' && MUSCLE[m].tier === 'std') tired.push(m);
      need[m] *= 1 - TIRED_LESS * rec[m].fatigue;
    }
  }
  return { need, tired, aside };
}

const usable = (id) => { const e = db.exercise(id); return e && !e.archived ? e : null; };

/** Uebungen mit Saetzen, die zusammen hoechstens budget Saetze haben. less: { id: Faktor } fuer zuletzt gezeigte */
function fill(need, budget, { moves, level, most, less, aside }) {
  const total = Object.values(need).reduce((a, b) => a + b, 0);
  let more = 1; // ist alles am Ziel und noch Zeit, darf es etwas mehr sein
  const goal = (m) => (need[m] / total) * budget * 2 * more; // ein Satz bringt ueber alle Muskeln etwa zwei effektive
  const vol = {}, items = [];
  const parts = (e) => [...e.primary.map((m) => [m, 1]), ...e.secondary.filter((m) => !e.primary.includes(m)).map((m) => [m, 0.5])];
  const worth = (v, g) => (v < g ? v - (v * v) / (2 * g) : g / 2 - 0.2 * (v - g)); // erst viel, am Ziel nichts mehr, darueber schadet es
  const gain = (e, n) => parts(e).reduce((sum, [m, c]) => {
    if (!(need[m] > 0)) return sum - (c === 1 ? OFF * n : 0);
    const v = vol[m] || 0;
    return sum + (worth(v + c * n, goal(m)) - worth(v, goal(m))) * (c === 1 ? 1 : SECOND) - (c === 1 && aside.includes(m) ? OFF * n : 0);
  }, 0) / n;
  const room = (e, n) => e.primary.every((m) => (vol[m] || 0) + n <= PER_MUSCLE[level]);
  const book = (e, n) => parts(e).forEach(([m, c]) => { vol[m] = (vol[m] || 0) + c * n; });
  for (let left = budget; left > 0;) {
    let best = null;
    const test = (score, n, run) => { if (score > 0.02 && (!best || score > best.score + 1e-9)) best = { score, n, run }; };
    if (items.length < most && left > 1) for (const [move, kind] of MOVES) {
      const again = items.some((it) => it.move === move) ? AGAIN : 1;
      (moves[move] || []).forEach((id, i) => {
        const e = usable(id);
        if (!e || items.some((it) => it.id === id) || !room(e, 2)) return;
        test(gain(e, 2) * 1.25 * again * (1 - NEXT_BEST * i) * (less[id] || 1), 2, () => items.push({ id, move, kind, sets: 2 }));
      });
    }
    for (const it of items) {
      const e = usable(it.id);
      if (it.sets < PER_EXERCISE[level] && room(e, 1)) test(gain(e, 1), 1, () => { it.sets += 1; });
    }
    if (!best && more < MORE) { more *= 1.2; continue; }
    if (!best) break;
    const before = new Map(items.map((it) => [it, it.sets]));
    best.run();
    items.forEach((it) => { const n = it.sets - (before.get(it) || 0); if (n) book(usable(it.id), n); });
    left -= best.n;
  }
  return items.sort((a, b) => ORDER[a.move] - ORDER[b.move]);
}

/** Supersaetze aus zwei Uebungen, die sich keinen Hauptmuskel teilen; die passendste ruckt neben ihre Partnerin */
function pairUp(items, all) {
  const rest = [...items], out = [];
  const can = (it) => all || it.kind !== 'n';
  const clash = (a, b) => { const x = usable(a.id), y = usable(b.id); return x.primary.some((m) => y.primary.includes(m)) ? 9 : x.primary.filter((m) => y.secondary.includes(m)).length + y.primary.filter((m) => x.secondary.includes(m)).length; };
  let g = 0;
  while (rest.length) {
    const a = rest.shift();
    const b = can(a) ? rest.filter((x) => can(x) && clash(a, x) < 9).sort((x, y) => clash(a, x) - clash(a, y) || Math.abs(a.sets - x.sets) - Math.abs(a.sets - y.sets))[0] : null;
    out.push(a);
    if (!b) continue;
    rest.splice(rest.indexOf(b), 1);
    a.group = b.group = 'ABCDEFGH'[g++];
    out.push(b);
  }
  return out;
}

/** Eintrag wie in einer Vorlage */
function entry({ id, move, kind, sets, group = null }, level) {
  const e = usable(id);
  return {
    exerciseId: id, sets, repsMin: null, repsMax: null, seconds: null, ...homeTarget(id, move, kind, level), km: null, supersetGroup: group, note: hintFor(id, 'homegym'), startKg: null,
    ...(e.equipment === 'langhantel' ? {} : { warmup: false }), move, kind, // mit wenig Gewicht reicht das Aufwaermen davor
  };
}

function strength({ what, t, minutes, kit, less }) {
  const level = levelOf(), a = { level, sex: db.state.settings.sex, extras: kit };
  const { need, tired, aside } = needOf(what, t);
  const moves = homeMoves(a);
  const time = minutes - (minutes < WARM_FROM ? 0 : MINUTES.warmupShort);
  const most = Math.max(2, Math.min(8, Math.round(minutes / 5)));
  let items = [], count = 0;
  // Wie viele Supersaetze zusammenfinden, zeigt sich erst am fertigen Workout: darum mehrere Fassungen, und die mit den meisten Saetzen zaehlt,
  // die in die Zeit passt. Eine Uebung weniger geht oft genau in Supersaetzen auf.
  for (let sets = Math.floor(time / MINUTES.superset); sets > count; sets--) for (const n of [most, most - 1]) {
    const list = pairUp(fill(need, sets, { moves, level, most: n, less, aside }), minutes <= PAIR_ALL).map((it) => entry(it, level)), sum = list.reduce((x, it) => x + it.sets, 0);
    if (sum > count && remainingMinutes(newSession({ id: null, name: '', items: list })) <= time + 0.5) { items = list; count = sum; }
  }
  // Was fehlt, weil es dafuer hier keine Uebung gibt
  const sum = Object.values(need).reduce((x, y) => x + y, 0), hits = (ids) => new Set([...ids].map(usable).filter(Boolean).flatMap((e) => e.primary));
  const can = hits(homeAll(a)), miss = Object.keys(need).filter((m) => need[m] / sum >= 0.04 && !can.has(m));
  const band = miss.length > 0 && !kit.includes('band') && (() => { const more = hits(homeAll({ ...a, extras: [...kit, 'band'] })); return miss.some((m) => more.has(m)); })();
  return { items, miss, band, tired };
}

// ---------- Ausdauer und Dehnen ----------
const CIRCUIT = {
  loud: ['hampelmann', 'mountain-climbers', 'kniehebelauf', 'schattenboxen', 'burpees', 'baerengang', 'anfersen'],
  quiet: ['schattenboxen', 'mountain-climbers', 'kniebeuge-ohne-gewicht', 'baerengang', 'beckenheben', 'inchworm', 'step-ups'],
};
const CIRCUIT_REPS = { burpees: [6, 10], inchworm: [5, 8] };
const STRETCHES = ['katze-kuh', 'hip-flexor-stretch', 'beinbeugerdehnung-stehend', 'wall-chest-stretch', 'figure-four-stretch', 'kindhaltung', 'drehung-liegend', 'quad-stretch', 'schulterdehnung-quer', 'open-book',
  'butterfly-stretch', 'wall-calf-stretch', 'kobra', 'nacken-seitlich', 'trizepsdehnung', 'taube', 'seitneigung', 'tiefe-hocke', 'vorbeuge-sitzend', 'happy-baby', 'worlds-greatest-stretch', 'knie-zur-brust'];
/** Die ersten n, zuletzt gezeigte nach hinten; danach wieder in der Reihenfolge der Liste */
const choose = (list, n, less) => list.filter(usable).map((id, i) => ({ id, i, s: i + (1 - (less[id] || 1)) * 30 })).sort((a, b) => a.s - b.s).slice(0, n).sort((a, b) => a.i - b.i).map((x) => x.id);
const plain = (id, sets, target, group = null) => ({ exerciseId: id, sets, repsMin: null, repsMax: null, seconds: null, km: null, ...target, supersetGroup: group, note: hintFor(id, 'homegym'), startKg: null, warmup: false });

function circuit({ minutes, quiet, less }) {
  const level = levelOf(), time = (minutes - (minutes < WARM_FROM ? 0 : MINUTES.warmupShort)) / MINUTES.interval;
  let best = null; // so viele Uebungen und Runden, dass die Zeit aufgeht, am liebsten um die fuenf
  for (let n = 3; n <= 6; n++) { const r = Math.min(5, Math.floor(time / n)), score = n * r - Math.abs(n - 5) * 0.5; if (r > 1 && (!best || score > best.score)) best = { n, r, score }; }
  const list = CIRCUIT[quiet ? 'quiet' : 'loud'].filter((id) => level !== 'neu' || id !== 'burpees');
  return { items: choose(list, best.n, less).map((id) => {
    const timed = usable(id).tracking === 'zeit', [repsMin, repsMax] = CIRCUIT_REPS[id] || [12, 20];
    return plain(id, best.r, timed ? { seconds: level === 'neu' ? 30 : 40 } : { repsMin, repsMax }, 'A');
  }) };
}
function stretching({ minutes, less }) {
  const sets = Math.floor(minutes / MINUTES.stretch), n = Math.min(12, Math.max(4, Math.floor(sets / 2)));
  return { items: choose(STRETCHES, n, less).map((id) => plain(id, Math.min(3, Math.floor(sets / n)), usable(id).tracking === 'zeit' ? { seconds: 30 } : { repsMin: 8, repsMax: 10 })) };
}

// ---------- Ergebnis ----------
export const isStrength = (what) => what !== 'ausdauer' && what !== 'dehnen';
/**
 * Training zusammenstellen. q: { what, t, minutes, kit, quiet, less }
 * -> { items, minutes: geschaetzte Dauer, short: deutlich kuerzer als gewuenscht, miss, band, tired } (die letzten drei nur bei Kraft)
 */
export function buildHome(q) {
  const less = q.less || {}, x = { ...q, less };
  const r = q.what === 'ausdauer' ? circuit(x) : q.what === 'dehnen' ? stretching(x) : strength(x);
  const min = homeMinutes(q, r.items);
  return { miss: [], tired: [], band: false, ...r, minutes: min, short: min < q.minutes - 7 };
}
const kindOf = (what) => (what === 'ausdauer' ? 'cardio' : what === 'dehnen' ? 'dehnen' : 'kraft');

/** Name im Verlauf: „Oberkörper A (zu Hause)“ */
function nameOf({ what, t }) {
  const base = what === 'statt' ? splitPlace(t.name)[0] : what === 'voll' ? $t('Ganzkörper') : what === 'ausdauer' ? $t('Ausdauer') : what === 'dehnen' ? $t('Dehnen')
    : what.length > 3 ? $t('Training##Kraft') : nameList(MUSCLE_GROUPS.filter((g) => what.includes(g.id)).map((g) => g.name));
  return `${base} ${$t('(zu\u00a0Hause)')}`;
}
const EASE_IN = 'Mach den ersten Satz jeder Übung langsam und locker, das wärmt dich auf.';
const HARD = 'Mach so viele Wiederholungen, dass am Ende höchstens noch zwei gehen würden. Dann wirken auch leichte Übungen.';
const QUIET_WARM = '3–5 min auf der Stelle gehen und die Arme kreisen, bis dir warm ist';

/** Wie eine Vorlage, aber ohne gespeichert zu werden */
function template(q, items) {
  const warm = q.minutes >= WARM_FROM && q.what !== 'dehnen';
  const note = [isStrength(q.what) ? HARD : '', !warm && q.what !== 'dehnen' ? EASE_IN : ''].filter(Boolean).join('\n');
  // Feste Texte stehen deutsch in SEED_TEXTS, die Hinweise zu den Uebungen auch
  return { ...toLang('templates', { id: '', name: '', note, warmup: !warm ? '' : q.what === 'ausdauer' && q.quiet ? QUIET_WARM : WARMUP.home, items }), id: q.what === 'statt' ? q.t.id : null, name: nameOf(q) };
}
const mark = (q) => (s) => {
  s.home = kindOf(q.what);
  s.light = true; // zaehlt nicht beim Vergleich der Kraft (lib/cycle.js, lib/coach.js): andere Gewichte als im Studio
};
/** Dauer, gerechnet wie im laufenden Workout */
export function homeMinutes(q, items) {
  const s = newSession(template(q, items));
  mark(q)(s);
  return remainingMinutes(s);
}
/** Eintraege in der Sprache der App (Hinweise) */
export const homeItems = (q, items) => template(q, items).items;
export const startHome = (q, items) => startWorkout(template(q, items), { replace: true, edit: mark(q) });

/**
 * Andere Uebung fuer einen Eintrag: die aehnlichste, die zu Hause geht und noch nicht dran war. seen: Set der schon gezeigten, es laeuft im Kreis.
 * -> neuer Eintrag oder null, wenn es keine gibt
 */
export function swapHome(q, items, i, seen) {
  const it = items[i], old = usable(it.exerciseId), used = new Set(items.map((x) => x.exerciseId)), level = levelOf();
  seen.add(it.exerciseId);
  const next = (list) => list.find((id) => !seen.has(id)) || list.find((id) => id !== it.exerciseId);
  if (!isStrength(q.what)) {
    const list = (q.what === 'dehnen' ? STRETCHES : CIRCUIT[q.quiet ? 'quiet' : 'loud'].filter((id) => level !== 'neu' || id !== 'burpees')).filter((id) => usable(id) && !used.has(id));
    const id = next(list);
    if (!id) return null;
    if (!list.some((x) => !seen.has(x))) seen.clear();
    const timed = usable(id).tracking === 'zeit', [repsMin, repsMax] = q.what === 'dehnen' ? [8, 10] : CIRCUIT_REPS[id] || [12, 20];
    return plain(id, it.sets, timed ? { seconds: q.what === 'dehnen' ? 30 : level === 'neu' ? 30 : 40 } : { repsMin, repsMax }, it.supersetGroup);
  }
  const all = homeAll({ level, extras: q.kit });
  // Verglichen wird mit der ersten Uebung an diesem Platz, sonst wandert der Muskel mit jedem Tausch weiter weg
  const first = usable([...seen][0]) || old;
  const list = [first.id, ...substitutes(first, { skip: used, busy: [] }).map((x) => x.ex.id)].filter((id) => all.has(id) && !used.has(id));
  const id = next(list);
  if (!id) return null;
  if (!list.some((x) => !seen.has(x))) { seen.clear(); seen.add(first.id); }
  return entry({ id, move: it.move, kind: it.kind, sets: it.sets, group: it.supersetGroup }, level);
}
export const missText = (r) => $t`Kommt zu kurz, weil dafür ein Gerät fehlt: ${nameList(r.miss.map(muscleName))}.`;
