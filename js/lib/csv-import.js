// Workouts aus anderen Apps uebernehmen: CSV-Export von Strong und Hevy.
//
// readWorkouts(text) liest die Datei -> { app, unit, workouts, names }. Die Spalten werden an ihrem Namen erkannt, weil
// beide Apps sie mehrfach geaendert haben; unit ist 'kg', 'lb' oder null (Strong nennt sie nicht immer, dann fragt das Blatt).
// matcher() findet zu einem englischen Namen die Uebung der App; was es nicht gibt, legt importWorkouts() neu an.
// Die Workouts kommen zu den vorhandenen dazu. Eines, das zur selben Minute begann, gilt als schon uebernommen.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { parseCSV } from './csv.js';
import { findSameName, normalize } from './exercise-search.js';
import { seedName } from './i18n-data.js';
import { OTHER_NAMES } from '../data/exercise-names.js';
import { DEFAULT_INCREMENT } from '../data/exercises.js';
import { newSet } from './workout.js';
import { LB_KG } from './format.js';
import { uid } from './dom.js';

// ---------- Lesen ----------
const MONTHS = { jan: 0, feb: 1, mar: 2, mrz: 2, maerz: 2, apr: 3, may: 4, mai: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, okt: 9, nov: 10, dec: 11, dez: 11 };
/** „2024-03-28 17:29:05“, „28 Mar 2024, 17:29“ oder „Mar 28, 2024, 5:29 PM“ (Ortszeit) -> Date oder null */
export function readDate(text) {
  const t = String(text || '').trim();
  let m = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d?):(\d\d)(?::(\d\d))?)?/.exec(t);
  if (m) {
    if (/(Z|[+-]\d\d:?\d\d)$/.test(t) && m[4]) { const z = new Date(t.replace(' ', 'T').replace(/ (?=[+-]\d)/, '')); if (!Number.isNaN(+z)) return z; }
    return new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 12), +(m[5] || 0), +(m[6] || 0));
  }
  const clock = /(\d\d?):(\d\d)(?::\d\d)?\s*([ap])?\.?m?/i.exec(t);
  const day = t.slice(0, clock ? clock.index : t.length);
  m = /(\d\d?)\.?\s+(\p{L}+)\.?,?\s+(\d{4})/u.exec(day);
  const us = m ? null : /(\p{L}+)\.?\s+(\d\d?),?\s+(\d{4})/u.exec(day);
  const name = normalize((m ? m[2] : us && us[1]) || '');
  const mon = MONTHS[name] ?? MONTHS[name.slice(0, 3)];
  if (mon == null) return null;
  let h = clock ? +clock[1] : 12;
  if (clock && clock[3]) h = (h % 12) + (clock[3].toLowerCase() === 'p' ? 12 : 0);
  return new Date(+(m || us)[3], mon, +(m ? m[1] : us[2]), h, clock ? +clock[2] : 0);
}
/** „1h 5m“, „62m“, „45s“, „01:02:00“ oder Sekunden -> Minuten */
function readMinutes(text) {
  const t = String(text || '').trim();
  if (/^\d+(\.\d+)?$/.test(t)) return t / 60;
  const c = /^(\d+):(\d\d)(?::(\d\d))?$/.exec(t);
  if (c) return c[3] != null ? c[1] * 60 + +c[2] + c[3] / 60 : +c[1] + c[2] / 60;
  const part = (u) => Number((new RegExp(`(\\d+)\\s*${u}`, 'i').exec(t) || [])[1] || 0);
  return part('h') * 60 + part('m') + part('s') / 60;
}
const num = (t) => {
  const s = String(t ?? '').trim();
  const v = Number(/^-?\d+,\d+$/.test(s) ? s.replace(',', '.') : s.replace(/,/g, ''));
  return s && Number.isFinite(v) ? v : null;
};
/** 0 heisst in beiden Apps „nicht eingetragen“ */
const pos = (v) => (v > 0 ? v : null);

/** Wirft Error mit verstaendlicher Meldung, wenn die Datei nicht passt */
export function readWorkouts(text) {
  const rows = parseCSV(text), head = (rows[0] || []).map((h) => normalize(h).trim());
  const at = (...names) => { for (const n of names) { const i = head.findIndex((h) => (n instanceof RegExp ? n.test(h) : h === n)); if (i >= 0) return i; } return -1; };
  const hevy = at('exercise_title') >= 0 && at('start_time') >= 0;
  const strong = !hevy && at('exercise name') >= 0 && at('date') >= 0 && at('set order') >= 0;
  if (!hevy && !strong) throw new Error($t('Das ist kein CSV-Export von Strong oder Hevy. Falls die App auf Deutsch steht, stell sie zum Exportieren auf Englisch.'));
  const kgCol = at(/^weight.*kg/), lbCol = at(/^weight.*lb/), unitCol = at('weight unit');
  const col = {
    date: at('start_time', 'date'), end: at('end_time'), name: at('title', 'workout name'), dur: hevy ? -1 : at(/^(workout )?duration/),
    ex: at('exercise_title', 'exercise name'), order: at('set_type', 'set order'), group: at('superset_id'), reps: at('reps'),
    kg: kgCol >= 0 ? kgCol : lbCol >= 0 ? lbCol : at(/^weight$/), dist: at(/^distance(?! unit)/), distUnit: at('distance unit'), sec: at('duration_seconds', 'seconds'),
    note: at('description', 'workout notes'), exNote: at('exercise_notes', 'notes'),
  };
  const distHead = head[col.dist] || '';
  const km = (v, u) => (v == null ? null : /mile|^mi$/.test(u) ? v * 1.609344 : /meter|^m$/.test(u) ? v / 1000 : v);
  let unit = kgCol >= 0 ? 'kg' : lbCol >= 0 ? 'lb' : null;
  const get = (r, i) => (i >= 0 ? String(r[i] ?? '').trim() : '');
  const byStart = new Map(), names = new Map();
  let bad = 0;
  for (const r of rows.slice(1)) {
    const exName = get(r, col.ex), order = get(r, col.order).toLowerCase();
    if (!exName || /rest timer|^note/.test(order)) continue;
    const start = readDate(get(r, col.date));
    if (!start) { bad += 1; continue; }
    if (!unit && unitCol >= 0 && get(r, unitCol)) unit = /lb/i.test(get(r, unitCol)) ? 'lb' : 'kg';
    const key = `${+start}|${get(r, col.name)}`;
    let w = byStart.get(key);
    if (!w) {
      const end = readDate(get(r, col.end)), min = end ? (end - start) / 6e4 : readMinutes(get(r, col.dur));
      byStart.set(key, w = { start, min: Math.min(Math.max(min || 0, 0), 12 * 60), name: get(r, col.name), note: get(r, col.note), items: [] });
    }
    const group = get(r, col.group) || null;
    let it = w.items[w.items.length - 1];
    if (!it || it.name !== exName) w.items.push(it = { name: exName, group, note: get(r, col.exNote), sets: [] });
    const set = {
      warm: order === 'warmup' || order === 'w', weight: pos(num(get(r, col.kg))), reps: pos(num(get(r, col.reps))), seconds: pos(num(get(r, col.sec))),
      km: pos(km(num(get(r, col.dist)), get(r, col.distUnit).toLowerCase() || distHead)),
    };
    if (!set.reps && !set.seconds && !set.km) continue; // geplant, aber nicht gemacht
    it.sets.push(set);
    const n = names.get(exName) || names.set(exName, { sets: 0, weight: 0, reps: 0, seconds: 0, km: 0 }).get(exName);
    n.sets += 1;
    ['weight', 'reps', 'seconds', 'km'].forEach((k) => { if (set[k]) n[k] += 1; });
  }
  const workouts = [...byStart.values()].map((w) => ({ ...w, items: w.items.filter((it) => it.sets.length) })).filter((w) => w.items.length).sort((a, b) => a.start - b.start);
  if (!workouts.length) throw new Error(bad ? $t('Das Datum in der Datei ließ sich nicht lesen. Stell die andere App zum Exportieren auf Englisch.') : $t('In der Datei stehen keine erledigten Sätze.'));
  const miles = !hevy && !/meter|\bkm\b|mile/.test(distHead) && col.distUnit < 0; // Strecke ohne Einheit: Wer in lbs trainiert, laeuft in Meilen
  return { app: hevy ? 'Hevy' : 'Strong', unit, workouts, names, miles };
}

// ---------- Uebungen zuordnen ----------
const GEAR = { barbell: 'langhantel', dumbbell: 'kurzhantel', machine: 'maschine', cable: 'kabel', bodyweight: 'koerpergewicht', weighted: 'koerpergewicht', plyometrics: 'koerpergewicht' };
const MORE = { kettlebell: 'kettlebell', band: 'band', banded: 'band', landmine: 'landmine' }; // bleiben Teil des Namens, zaehlen aber beim Anlegen als Equipment
const SAME = { bicep: 'biceps', tricep: 'triceps', db: 'dumbbell', bb: 'barbell', pulldowns: 'pulldown', delts: 'delt', crossovers: 'crossover' };
const SKIP = new Set(['flat', 'the', 'a', 'conventional', 'style']);
/** „Bench Press (Barbell)“ -> { key: 'bench press', gear: 'langhantel' }: Woerter ohne Reihenfolge, Geraet getrennt */
function parse(name) {
  let gear = null;
  const text = normalize(name).replace(/[’']/g, '').replace(/push[\s-]?(up|down)/g, 'push$1').replace(/pull[\s-]?(up|down|over)/g, 'pull$1').replace(/chin[\s-]?up/g, 'chinup').replace(/sit[\s-]?up/g, 'situp').replace(/step[\s-]?up/g, 'stepup');
  const smith = /smith/.test(text);
  const words = text.split(/[^a-z0-9]+/).filter(Boolean).map((w) => SAME[w] || (w.length > 3 && /[^su]s$/.test(w) && w !== 'biceps' && w !== 'triceps' ? w.replace(/(ch|sh|x)es$/, '$1').replace(/s$/, '') : w));
  const rest = words.filter((w) => {
    if (SKIP.has(w)) return false;
    if (GEAR[w] && !(smith && w === 'machine')) { gear = gear || GEAR[w]; return false; }
    return !(smith && w === 'machine');
  });
  return { key: [...new Set(rest)].sort().join(' '), gear: smith ? 'maschine' : gear };
}
// Namen von Strong und Hevy, die hier anders heissen (ohne Klammer am Ende: gilt fuer jedes Geraet)
const ALIAS = {
  'Squat (Barbell)': 'kniebeuge', 'Squat (Bodyweight)': 'kniebeuge-ohne-gewicht', 'Front Squat (Barbell)': 'frontkniebeuge', 'Goblet Squat (Kettlebell)': 'goblet-squat', 'Goblet Squat (Dumbbell)': 'goblet-squat',
  'Bicep Curl (Barbell)': 'langhantel-curls', 'Bicep Curl (Cable)': 'bizepscurls-kabel', 'EZ Bar Biceps Curl': 'sz-curls', 'Preacher Curl (Barbell)': 'scottcurls-sz', 'Preacher Curl (Machine)': 'scottcurls-maschine', 'Hammer Curl (Cable)': 'hammercurls-seil',
  'Incline Curl (Dumbbell)': 'schraegbank-curls', 'Seated Incline Curl (Dumbbell)': 'schraegbank-curls', 'Reverse Curl (Barbell)': 'reverse-curls',
  'Seated Row (Cable)': 'rudern-eng', 'Seated Cable Row - V Grip (Cable)': 'rudern-eng', 'Seated Cable Row - Bar Grip': 'rudern-eng', 'Seated Wide-Grip Row (Cable)': 'rudern-breit', 'Seated Cable Row - Bar Wide Grip': 'rudern-breit', 'Seated Row (Machine)': 'rudern-maschine', 'Iso-Lateral Row (Machine)': 'rudern-maschine',
  'Bent Over One Arm Row (Dumbbell)': 'kh-rudern-einarmig', 'Dumbbell Row': 'kh-rudern-einarmig', 'Chest Supported Incline Row (Dumbbell)': 'rudern-brustgestuetzt', 'Bent Over Row - Underhand (Barbell)': 'langhantelrudern-untergriff',
  'Lat Pulldown (Machine)': 'latzug', 'Lat Pulldown - Wide Grip (Cable)': 'latzug', 'Lat Pulldown - Close Grip (Cable)': 'latzug-eng', 'Lat Pulldown - Underhand (Cable)': 'latzug-untergriff', 'Reverse Grip Lat Pulldown (Cable)': 'latzug-untergriff', 'Straight Arm Lat Pulldown (Cable)': 'ueberzug-kabel',
  'Pull Up (Weighted)': 'klimmzuege', 'Pull Up (Assisted)': 'klimmzuege-unterstuetzt', 'Chin Up (Weighted)': 'klimmzuege-untergriff', 'Chest Dip (Weighted)': 'dips', 'Chest Dip (Assisted)': 'dips-unterstuetzt', 'Triceps Dip (Weighted)': 'dips-trizeps', 'Triceps Dip (Assisted)': 'dips-unterstuetzt',
  'Triceps Pushdown (Cable - Straight Bar)': 'trizeps-pressdown', 'Triceps Rope Pushdown': 'trizeps-pressdown-seil', 'Triceps Extension (Cable)': 'overhead-trizeps', 'Overhead Triceps Extension (Cable)': 'overhead-trizeps', 'Triceps Extension (Dumbbell)': 'overhead-trizeps-kh', 'Triceps Extension (Barbell)': 'sz-stirndruecken', 'Triceps Extension (Machine)': 'trizepsmaschine', 'Skullcrusher (Barbell)': 'sz-stirndruecken', 'Skullcrusher (Dumbbell)': null,
  'Strict Military Press (Barbell)': 'schulterdruecken-lh', 'Overhead Press (Machine)': 'schulterpresse', 'Seated Shoulder Press (Machine)': 'schulterpresse', 'Shoulder Press (Machine Plates)': 'schulterpresse', 'Seated Overhead Press (Barbell)': 'schulterdruecken-lh', 'Seated Overhead Press (Dumbbell)': 'schulterdruecken-kh', 'Overhead Press (Smith Machine)': 'schulterdruecken-multipresse',
  'Reverse Fly (Dumbbell)': 'seitheben-vorgebeugt', 'Rear Delt Reverse Fly (Dumbbell)': 'seitheben-vorgebeugt', 'Reverse Fly (Machine)': 'reverse-butterfly', 'Rear Delt Reverse Fly (Machine)': 'reverse-butterfly', 'Face Pull (Cable)': 'face-pulls',
  'Chest Fly (Machine)': 'butterfly', 'Butterfly (Pec Deck)': 'butterfly', 'Pec Deck (Machine)': 'butterfly', 'Cable Fly Crossovers': 'kabel-flys', 'Cable Crossover': 'kabel-flys', 'Chest Fly (Cable)': 'kabel-flys', 'Low Cable Fly Crossovers': 'kabel-flys-unten-oben', 'Incline Chest Press (Machine)': 'brustpresse-schraeg', 'Iso-Lateral Chest Press (Machine)': 'brustpresse',
  'Romanian Deadlift (Barbell)': 'rdl', 'Deadlift (Trap bar)': 'kreuzheben-trapbar', 'Straight Leg Deadlift': 'rdl', 'Good Morning (Barbell)': 'good-mornings',
  'Seated Leg Curl (Machine)': 'leg-curl', 'Lying Leg Curl (Machine)': 'leg-curl-liegend', 'Leg Curl (Machine)': 'leg-curl', 'Hip Abductor (Machine)': 'hip-abduction', 'Hip Abduction (Machine)': 'hip-abduction', 'Hip Adductor (Machine)': 'hip-adduction', 'Hip Adduction (Machine)': 'hip-adduction',
  'Hack Squat (Machine)': 'hack-squat', 'Hack Squat': 'hack-squat', 'Leg Press Horizontal (Machine)': 'beinpresse', 'Bulgarian Split Squat': 'bulgarian-split-squats', 'Bulgarian Split Squat (Dumbbell)': 'bulgarian-split-squats', 'Lunge (Dumbbell)': 'ausfallschritte', 'Lunge (Bodyweight)': 'ausfallschritte',
  'Calf Press on Leg Press': 'wadenheben-presse', 'Calf Press (Machine)': 'wadenheben-presse', 'Calf Extension (Machine)': 'calf-raise', 'Standing Calf Raise (Dumbbell)': 'wadenheben-stehend', 'Standing Calf Raise (Machine)': 'wadenheben-stehend', 'Seated Calf Raise (Plate Loaded)': 'wadenheben-sitzend',
  'Hip Thrust (Barbell)': 'hip-thrust', 'Hip Thrust (Machine)': 'hip-thrust-maschine', 'Glute Kickback (Cable)': 'kickback-kabel', 'Back Extension': 'hyperextensions', 'Back Extension (Hyperextension)': 'hyperextensions', 'Back Extension (Weighted Hyperextension)': 'hyperextensions',
  'Shrug (Barbell)': 'shrugs-lh', 'Shrug (Dumbbell)': 'shrugs', 'Kettlebell Swing': 'kettlebell-swings', 'Crunch': 'crunches', 'Crunch (Machine)': 'abdominal', 'Ab Wheel': 'bauchroller', 'Plank': 'plank', 'Russian Twist (Weighted)': 'russian-twists', 'Hanging Knee Raise': 'knieheben-haengend',
  'Running': 'laufen', 'Running (Treadmill)': 'laufband', 'Treadmill': 'laufband', 'Cycling': 'radfahren', 'Cycling (Indoor)': 'indoor-cycling', 'Spinning': 'indoor-cycling', 'Rowing (Machine)': 'rudergeraet', 'Elliptical Machine': 'crosstrainer', 'Elliptical Trainer': 'crosstrainer', 'Walking': 'gehen', 'Stair Machine': 'treppensteiger', 'Swimming': 'kraulschwimmen', 'Jump Rope': 'seilspringen',
};
const full = (name) => { const p = parse(name); return `${p.key}|${p.gear || ''}`; };

/** Liefert name -> Uebung der App oder null. Laedt dafuer die englischen Namen */
export async function matcher() {
  const { EX_NAMES } = await import('../i18n/en-exercises.js');
  const alias = new Map(Object.entries(ALIAS).map(([n, id]) => [full(n), id]));
  const known = new Map(); // key -> [Uebung]
  for (const ex of db.state.exercises) {
    if (ex.archived || ex.category === 'stretching') continue;
    const names = [ex.name, ...(ex.builtIn ? [EX_NAMES[ex.id], seedName(ex.id)] : []), ...(ex.aka || '').split(','), ...(OTHER_NAMES[ex.id] || '').split(',')];
    for (const n of names) {
      const p = n && parse(n);
      if (!p || !p.key) continue;
      const list = known.get(p.key) || known.set(p.key, []).get(p.key);
      if (!list.includes(ex)) list.push(ex);
    }
  }
  return (name) => {
    const same = findSameName(name);
    if (same) return same;
    const p = parse(name), a = alias.get(full(name));
    if (a !== undefined) return (a && db.exercise(a)) || null;
    const list = known.get(p.key) || [], fit = p.gear ? list.filter((ex) => ex.equipment === p.gear) : list;
    return fit.length === 1 ? fit[0] : null; // mehrere moeglich: lieber fragen als raten
  };
}

/** Neue Uebung aus dem, was in der Datei steht. Muskeln kennt der Export nicht, die traegt man spaeter ein */
function newExercise(name, n) {
  const g = parse(name).gear || MORE[Object.keys(MORE).find((w) => new RegExp(`\\b${w}\\b`).test(normalize(name)))] || (n.weight ? 'sonstiges' : 'koerpergewicht');
  const cardio = n.km > 0;
  const tracking = cardio ? 'distanz_zeit' : n.weight ? 'gewicht_wdh' : n.reps ? 'wdh' : 'zeit';
  const equipment = cardio ? 'sonstiges' : g;
  return { id: uid(), builtIn: false, archived: false, name, primary: [], secondary: [], category: cardio ? 'cardio' : 'kraft', equipment, tracking, incrementKg: DEFAULT_INCREMENT[equipment] ?? 2.5, note: '' };
}

// ---------- Uebernehmen ----------
const minute = (d) => Math.floor(new Date(d) / 6e4);
/** Workouts, die es hier noch nicht gibt */
export const freshOnes = (data) => { const seen = new Set(db.state.sessions.map((s) => minute(s.startedAt))); return data.workouts.filter((w) => !seen.has(minute(w.start))); };

/** map: Map Name -> Uebungs-ID, ohne Eintrag wird die Uebung angelegt. -> { sessions, exercises, undo } */
export async function importWorkouts(data, map, unit) {
  const list = freshOnes(data), kg = (v) => (v == null ? null : Math.round(v * (unit === 'lb' ? LB_KG : 1) * 1000) / 1000);
  const made = new Map(), now = new Date().toISOString();
  const idOf = (name) => {
    if (map.get(name)) return map.get(name);
    if (!made.has(name)) made.set(name, newExercise(name, data.names.get(name)));
    return made.get(name).id;
  };
  const sessions = list.map((w) => {
    const end = new Date(+w.start + (w.min || 60) * 6e4);
    const letters = new Map(), count = {};
    w.items.forEach((it) => { if (it.group) count[it.group] = (count[it.group] || 0) + 1; });
    const letter = (g) => { if (!g || count[g] < 2) return null; if (!letters.has(g)) letters.set(g, String.fromCharCode(65 + letters.size % 26)); return letters.get(g); };
    return {
      id: uid(), templateId: null, name: w.name || $t('Freies Workout'), startedAt: w.start.toISOString(), endedAt: end.toISOString(), status: 'done',
      note: w.note || '', warmup: null, stopwatch: null, addedAt: now, importedFrom: data.app.toLowerCase(),
      items: w.items.map((it) => ({
        id: uid(), exerciseId: idOf(it.name), supersetGroup: letter(it.group), note: it.note || '',
        target: { sets: null, repsMin: null, repsMax: null, seconds: null, km: null, startKg: null },
        sets: it.sets.map((x) => ({ ...newSet(x.warm ? 'warmup' : 'work'), kg: kg(x.weight), reps: x.reps && Math.round(x.reps), seconds: x.seconds && Math.round(x.seconds), km: x.km && Math.round(x.km * (data.miles && unit === 'lb' ? 1.609344 : 1) * 1000) / 1000, done: true, doneAt: end.toISOString() })),
      })),
    };
  });
  const exercises = [...made.values()];
  for (const ex of exercises) await db.putExercise(ex);
  await db.bulkPut({ sessions });
  return {
    sessions, exercises,
    undo: async () => {
      await db.bulkDelete({ sessions: sessions.map((s) => s.id) });
      const used = new Set(db.state.sessions.flatMap((s) => s.items.map((it) => it.exerciseId)).concat(db.state.templates.flatMap((t) => t.items.map((it) => it.exerciseId))));
      for (const ex of exercises) if (!used.has(ex.id)) await db.deleteExercise(ex.id);
    },
  };
}
