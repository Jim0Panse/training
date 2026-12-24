// Startplaene fuer neue Nutzer, gebaut aus den Antworten der Einrichtung (views/onboarding.js):
//   Tage pro Woche -> Aufteilung (SPLITS), Ziel -> Saetze, Wiederholungen und Schwerpunkt (GOAL),
//   Erfahrung und Ausstattung -> welche Uebung eine Bewegung bekommt (POOL).
// Diese Datei kennt weder Datenbank noch Sprache: buildPlan() liefert Vorlagen mit den deutschen Seed-Texten,
// uebersetzt werden sie wie alles andere in lib/i18n-data.js (Namen: SEED_TEXTS in i18n/en-exercises.js).
//
// Die Plaene erreichen nur neue Installationen und wer sie in der Einrichtung ausdruecklich dazulegt.
// Vorhandene Vorlagen fasst hier nichts an. Startgewichte gibt es nie, die kennt nur der Nutzer selbst.
//
// Nach jeder Aenderung im Browser pruefen: await (await import('/js/dev/plan-check.js')).checkPlans()
// rechnet alle Kombinationen durch die Bewertung des Wochenplans.

import { EXERCISES } from './exercises.js';

/** Vorlagen aus einem Startplan erkennt man an ihrer ID */
export const START_PREFIX = 'start-';
export const isStarter = (id) => typeof id === 'string' && id.startsWith(START_PREFIX);

export const LEVEL_IDS = ['neu', 'geuebt'];
export const GEAR_IDS = ['studio', 'kurzhanteln', 'koerper'];
/** Wer nichts beantwortet: einfacher Ganzkoerperplan fuers Fitnessstudio */
export const DEFAULT_ANSWERS = { goal: 'fit', level: 'neu', gear: 'studio', days: 3 };

const TRACKING = new Map(EXERCISES.map((e) => [e.id, e.tracking]));

// ---------- Aufteilung ----------
// Ein Platz: Art.Bewegung.Variante. Arten: h Hauptuebung, n Nebenuebung, i Isolation, r Rumpf, s Sprung oder Wurf.
// Die Variante waehlt aus der Liste in POOL; ist die Uebung im selben Workout schon da, kommt die naechste.
// Nach dem Schraegstrich stehen Plaetze, die nur bei „Muskeln aufbauen“ dazukommen.
const W = {
  vollA: 'h.knie.0 h.druck.0 h.rudern.0 n.huefte.0 i.seite.0 r.bauch.0 / i.bizeps.0 i.trizeps.0',
  vollB: 'h.huefte.1 h.zug.0 h.druck.1 n.einbein.0 i.hinten.0 r.seitlich.0 / i.seite.1 i.waden.0',
  vollC: 'h.knie.1 h.rudern.1 n.schulter.0 i.beinbeuger.0 i.hinten.1 i.waden.0 r.bauch.1 / i.bizeps.1 i.trizeps.1',
  oberA: 'h.druck.0 h.rudern.0 n.schulter.0 n.zug.0 i.seite.0 i.bizeps.0 i.trizeps.0 / i.hinten.0',
  oberB: 'h.zug.1 h.druck.1 n.rudern.1 i.hinten.1 i.seite.1 i.trizeps.1 i.bizeps.1 / i.brust.0',
  unterA: 'h.knie.0 h.huefte.0 n.einbein.0 i.beinbeuger.0 i.waden.0 r.bauch.0 r.ruecken.0 / i.strecker.0',
  unterB: 'h.huefte.1 h.knie.1 i.beinbeuger.1 i.adduktoren.0 i.waden.1 r.seitlich.0 / i.strecker.0',
  pushA: 'h.druck.0 n.schulter.0 i.seite.0 i.trizeps.0 r.bauch.0 / i.trizeps.1',
  pullA: 'h.zug.0 h.rudern.0 i.hinten.0 i.bizeps.0 r.ruecken.0 / i.bizeps.1',
  beinA: 'h.knie.0 h.huefte.0 i.beinbeuger.0 i.waden.0 r.seitlich.0 / i.strecker.0',
  pushB: 'h.druck.1 n.druck.2 i.seite.1 i.trizeps.1 r.bauch.1',
  pullB: 'h.rudern.1 h.zug.1 i.hinten.1 i.bizeps.1 r.ruecken.0',
  beinB: 'h.huefte.1 n.knie.1 n.einbein.1 i.beinbeuger.1 i.waden.1 r.seitlich.1',
};
const VOLL = ['Ganzkörper', 'full'], OBER = ['Oberkörper', 'upper'], UNTER = ['Unterkörper', 'lower'];
const PUSH = ['Push', 'upper'], PULL = ['Pull', 'upper'], BEIN = ['Beine', 'lower'];
const OUS = [['oberA', OBER, 'A'], ['unterA', UNTER, 'A'], ['oberB', OBER, 'B'], ['unterB', UNTER, 'B']];
// Tage pro Woche -> Workouts in der Reihenfolge der Tage
const SPLITS = {
  1: [['vollA', VOLL, '']],
  2: [['vollA', VOLL, 'A'], ['vollB', VOLL, 'B']],
  3: [['vollA', VOLL, 'A'], ['vollB', VOLL, 'B'], ['vollC', VOLL, 'C']],
  4: OUS,
  5: [['pushA', PUSH, ''], ['pullA', PULL, ''], ['beinA', BEIN, ''], ['oberB', OBER, ''], ['unterB', UNTER, '']],
  6: [['pushA', PUSH, 'A'], ['pullA', PULL, 'A'], ['beinA', BEIN, 'A'], ['pushB', PUSH, 'B'], ['pullB', PULL, 'B'], ['beinB', BEIN, 'B']],
};

// ---------- Uebungen ----------
// Bewegung -> Uebungen je Variante. neu / geuebt nach Erfahrung, alle: fuer beide; kraft geht beim Ziel
// „Staerker werden“ vor (Grunduebungen mit der Langhantel).
const POOL = {
  studio: {
    knie: { neu: ['beinpresse', 'goblet-squat', 'hack-squat'], geuebt: ['kniebeuge', 'beinpresse', 'hack-squat'], kraft: ['kniebeuge', 'beinpresse', 'frontkniebeuge'] },
    einbein: { neu: ['ausfallschritte-rueckwaerts', 'step-ups'], geuebt: ['bulgarian-split-squats', 'ausfallschritte-gehend'] },
    huefte: { neu: ['rdl-kh', 'hip-thrust-maschine'], geuebt: ['rdl', 'hip-thrust'], kraft: ['rdl', 'kreuzheben'] },
    beinbeuger: { alle: ['leg-curl', 'leg-curl-liegend'] },
    strecker: { alle: ['leg-extension'] },
    adduktoren: { alle: ['hip-adduction'] },
    waden: { alle: ['wadenheben-stehend', 'wadenheben-sitzend'] },
    druck: { neu: ['brustpresse', 'kh-bankdruecken', 'brustpresse-schraeg'], geuebt: ['bankdruecken-lh', 'schraegbank-kh', 'kh-bankdruecken'], kraft: ['bankdruecken-lh', 'schraegbank-lh', 'kh-bankdruecken'] },
    brust: { alle: ['butterfly', 'kabel-flys'] },
    schulter: { neu: ['schulterpresse', 'schulterdruecken-kh'], geuebt: ['schulterdruecken-kh', 'schulterdruecken-lh'], kraft: ['schulterdruecken-lh', 'schulterdruecken-kh'] },
    seite: { neu: ['seitheben-maschine', 'seitheben'], geuebt: ['seitheben', 'seitheben-kabel'] },
    hinten: { alle: ['reverse-butterfly', 'face-pulls'] },
    rudern: { neu: ['rudern-maschine', 'rudern-breit'], geuebt: ['langhantelrudern', 'rudern-breit'], kraft: ['langhantelrudern', 'rudern-breit'] },
    zug: { neu: ['latzug', 'latzug-eng'], geuebt: ['klimmzuege', 'latzug'] },
    bizeps: { alle: ['bizepscurls', 'hammercurls'] },
    trizeps: { alle: ['trizeps-pressdown-seil', 'overhead-trizeps'] },
    bauch: { neu: ['abdominal', 'dead-bug'], geuebt: ['crunches-kabel', 'knieheben-haengend'] },
    seitlich: { alle: ['pallof-press', 'kabelrotation'] },
    ruecken: { neu: ['hyperextensions'] }, // Geuebte heben schwer genug
    sprungU: { neu: ['box-jumps', 'strecksprung'], geuebt: ['box-jumps', 'skatersprung'] },
    sprungO: { neu: ['medball-brustpass', 'medball-slam'], geuebt: ['push-press-kh', 'medball-slam'] },
    sprungZ: { alle: ['medball-slam'] }, // am Zug-Tag: nichts, was die Brust vom Vortag braucht
    sprungW: { alle: ['pogo-jumps'] }, // zweiter Beintag der Woche: schont Gesaess und Oberschenkel
  },
  // Ohne Bank: gedrueckt wird am Boden, gerudert mit einer Hand auf Stuhl oder Sofa
  kurzhanteln: {
    knie: { neu: ['goblet-squat', 'ausfallschritte'], geuebt: ['goblet-squat', 'bulgarian-split-squats'] },
    einbein: { neu: ['ausfallschritte-rueckwaerts', 'step-ups'], geuebt: ['ausfallschritte-gehend', 'ausfallschritte-rueckwaerts'] },
    huefte: { neu: ['rdl-kh', 'beckenheben'], geuebt: ['rdl-kh', 'rdl-einbeinig'] },
    beinbeuger: { neu: ['beckenheben', 'rdl-kh'] },
    strecker: {},
    adduktoren: { alle: ['ausfallschritte-seitlich'] },
    waden: { alle: ['wadenheben-einbeinig'] },
    druck: { neu: ['bodendruecken-kh', 'liegestuetze-haende-erhoeht', 'liegestuetze-knie'], geuebt: ['bodendruecken-kh', 'liegestuetze', 'liegestuetze-fuesse-erhoeht'] },
    brust: { alle: ['liegestuetze', 'liegestuetze-eng'] },
    schulter: { alle: ['schulterdruecken-kh', 'arnold-press'] },
    seite: { alle: ['seitheben'] },
    hinten: { alle: ['seitheben-vorgebeugt'] },
    // Zug von oben geht ohne Kabel nicht. Steht das Rudern schon im Workout, kommen Shrugs dazu
    rudern: { alle: ['kh-rudern-einarmig', 'kh-rudern-einarmig', 'shrugs'] },
    zug: { alle: ['kh-rudern-einarmig', 'kh-rudern-einarmig', 'shrugs'] },
    bizeps: { alle: ['bizepscurls', 'hammercurls'] },
    trizeps: { alle: ['overhead-trizeps-kh', 'trizeps-kickback'] },
    bauch: { neu: ['crunches', 'dead-bug'], geuebt: ['beinheben-liegend', 'reverse-crunches'] },
    seitlich: { neu: ['fahrrad-crunches', 'russian-twists'], geuebt: ['russian-twists', 'fahrrad-crunches'] },
    ruecken: { neu: ['bird-dog'] },
    sprungU: { neu: ['strecksprung', 'skatersprung'], geuebt: ['squat-jumps-kh', 'skatersprung'] },
    sprungO: { neu: ['push-press-kh'], geuebt: ['push-press-kh', 'explosive-liegestuetze'] },
    sprungW: { alle: ['pogo-jumps'] },
  },
  // Nur der eigene Koerper und eine Klimmzugstange, ohne sie laesst sich der Ruecken kaum trainieren
  koerper: {
    knie: { neu: ['kniebeuge-ohne-gewicht', 'step-ups'], geuebt: ['step-ups', 'kniebeuge-ohne-gewicht'], kraft: ['step-ups', 'kniebeuge-ohne-gewicht'] },
    einbein: { neu: ['step-ups'], geuebt: ['pistol-squat', 'step-ups'] },
    huefte: { neu: ['beckenheben', 'beckenheben-einbeinig'], geuebt: ['beckenheben-einbeinig', 'nordic-curls'] },
    beinbeuger: { geuebt: ['nordic-curls'] },
    strecker: {}, adduktoren: {}, seite: {}, brust: {},
    waden: { alle: ['wadenheben-einbeinig'] },
    druck: { neu: ['liegestuetze-knie', 'liegestuetze-haende-erhoeht'], geuebt: ['liegestuetze', 'liegestuetze-fuesse-erhoeht', 'liegestuetze-eng'] },
    schulter: { alle: ['liegestuetze-pike'] },
    hinten: { alle: ['superman'] },
    rudern: { neu: ['klimmzuege-negativ'], geuebt: ['klimmzuege-untergriff', 'klimmzuege-neutral'] },
    zug: { neu: ['klimmzuege-negativ'], geuebt: ['klimmzuege', 'klimmzuege-neutral'] },
    bizeps: { geuebt: ['klimmzuege-untergriff'] },
    trizeps: { neu: ['bank-dips'], geuebt: ['liegestuetze-eng', 'bank-dips'] },
    bauch: { neu: ['crunches', 'dead-bug'], geuebt: ['beinheben-liegend', 'reverse-crunches'] },
    seitlich: { neu: ['fahrrad-crunches', 'russian-twists'], geuebt: ['russian-twists', 'fahrrad-crunches'] },
    sprungU: { neu: ['strecksprung', 'skatersprung'], geuebt: ['squat-jumps', 'skatersprung'] },
    sprungO: { geuebt: ['explosive-liegestuetze'] },
    sprungW: { alle: ['pogo-jumps'] },
  },
};

// ---------- Ziele ----------
// Je Art [Saetze Anfaenger, Saetze Geuebte, Wdh. von, bis]. ohne: Bewegungen, die wegfallen. kombi: Supersaetze.
const GOAL = {
  muskeln: { h: [3, 4, 8, 12], n: [3, 3, 8, 12], i: [2, 3, 10, 12], r: [2, 2, 10, 15] },
  kraft: { h: [3, 4, 4, 6], n: [2, 3, 6, 8], i: [2, 2, 8, 12], r: [2, 2, 8, 12], ohne: ['brust', 'strecker'] },
  abnehmen: { h: [2, 3, 8, 12], n: [2, 2, 10, 12], i: [2, 2, 12, 15], r: [2, 2, 12, 15], kombi: true, ohne: ['brust', 'strecker'] },
  fit: { h: [2, 3, 8, 12], n: [2, 2, 8, 12], i: [2, 2, 10, 15], r: [2, 2, 10, 15], ohne: ['brust', 'strecker'] },
  sport: { h: [3, 3, 6, 8], n: [2, 3, 8, 10], i: [2, 2, 10, 12], r: [2, 2, 10, 12], s: [3, 3, 3, 5], ohne: ['brust', 'strecker'], sprung: true },
};
// Uebungen, bei denen die Wiederholungen am Koerpergewicht haengen: [von, bis]
const REPS = {
  'klimmzuege-negativ': [3, 5], klimmzuege: [4, 8], 'klimmzuege-untergriff': [4, 8], 'klimmzuege-neutral': [4, 8],
  'nordic-curls': [3, 6], 'pistol-squat': [3, 6], 'liegestuetze-pike': [5, 10],
};
const WADEN = [10, 15]; // Waden vertragen bei jedem Ziel mehr Wiederholungen
const KRAFT_NEU = [5, 8]; // Anfaenger ueben schwere Grunduebungen erst mit etwas weniger Gewicht

const WARMUP = {
  studio: '5 min lockeres Cardio, bis du leicht schwitzt',
  home: '3–5 min Hampelmänner oder Laufen auf der Stelle, bis du leicht schwitzt',
};

function repsFor(id, kind, move, goal, level) {
  if (REPS[id]) return REPS[id];
  if (move === 'waden') return WADEN;
  const [, , lo, hi] = GOAL[goal][kind];
  // Ohne Gewicht wird nur ueber Wiederholungen gesteigert, da braucht der Bereich mehr Platz nach oben
  if (TRACKING.get(id) === 'wdh') return goal === 'kraft' ? [6, 12] : [8, 15];
  if (goal === 'kraft' && level === 'neu' && kind === 'h') return KRAFT_NEU;
  return [lo, hi];
}

function pick(pool, move, n, goal, level, used) {
  const p = pool[move];
  const list = p && ((goal === 'kraft' && p.kraft) || p[level] || p.alle);
  if (!list) return null;
  for (let i = 0; i < list.length; i++) {
    const id = list[(n + i) % list.length];
    if (!used.has(id)) return id;
  }
  return null; // alles schon im Workout: der Platz entfaellt
}

function buildItems(code, { goal, level, gear, days }) {
  const g = GOAL[goal];
  const [base, more] = W[code].split(' / ').map((s) => s.split(' '));
  let slots = [...base, ...(goal === 'muskeln' && more ? more : [])].map((s) => s.split('.'));
  if (g.ohne) slots = slots.filter(([, move]) => !g.ohne.includes(move));
  if (g.sprung) {
    // Schnelle Bewegungen zuerst, ausgeruht. Dafuer entfallen in den langen Workouts die Armuebungen
    const n = /^(voll|ober|unter)B$/.test(code) ? 1 : 0; // nicht bei Push: Slams ermueden den Ruecken fuer Pull
    const jump = /^pull/.test(code) ? 'sprungZ' : /^(vollC|beinB)/.test(code) ? 'sprungW' : /^(vollA|unter|bein)/.test(code) ? 'sprungU' : 'sprungO';
    if (/^(voll|ober)/.test(code)) slots = slots.filter(([, move]) => move !== 'bizeps' && move !== 'trizeps');
    if (code === 'vollB') slots = slots.filter(([, move]) => move !== 'einbein'); // die Beine springen schon an A und C
    if (code !== 'pullB') slots = [['s', jump, n], ...slots];
    if (/^ober/.test(code)) slots.push(['r', 'seitlich', 1 - n]);
  }
  slots = [...slots.filter(([kind]) => kind !== 'r'), ...slots.filter(([kind]) => kind === 'r')]; // Rumpf zuletzt
  // Ganzkoerper und lange Workouts: weniger Saetze je Uebung, sonst dauern sie weit ueber anderthalb Stunden
  const sets = (kind) => Math.min(
    g[kind][level === 'neu' ? 0 : 1],
    kind === 'h' && /^voll/.test(code) ? 3 : 9,
    kind === 'i' && slots.length > 6 ? 2 : 9,
    gear === 'koerper' && days > 4 ? 2 : 9, // wenige Uebungen, die oft wiederkommen: lieber kurz und haeufig
  );
  const used = new Set();
  const items = [];
  for (const [kind, move, n] of slots) {
    const id = pick(POOL[gear], move, Number(n), goal, level, used);
    if (!id) continue;
    used.add(id);
    const reps = repsFor(id, kind, move, goal, level);
    items.push({
      exerciseId: id, sets: sets(kind), repsMin: reps[0], repsMax: reps[1],
      supersetGroup: null, note: '', startKg: null,
    });
  }
  // Supersaetze: nach der ersten Uebung immer zwei zusammen, am Beintag erst nach den beiden schweren
  const from = /^(unter|bein)/.test(code) ? 2 : 1;
  if (g.kombi) for (let i = from; i + 1 < items.length; i += 2) items[i].supersetGroup = items[i + 1].supersetGroup = 'ABCDEF'[(i - from) / 2];
  return items;
}

/**
 * Startplan -> Vorlagen in der Reihenfolge der Tage, ohne Wochentage (die vergibt lib/setup.js).
 * tag: Zusatz fuer die IDs, wenn der Plan zu vorhandenen dazukommt. Bei mehr Tagen als Vorlagen (Koerpergewicht
 * ab 5 Tagen) geht es wieder von vorn los.
 */
export function buildPlan(answers = {}, tag = '') {
  const known = { goal: GOAL, gear: POOL, days: SPLITS };
  const a = { ...DEFAULT_ANSWERS };
  for (const k in known) if (answers[k] in known[k]) a[k] = answers[k];
  if (LEVEL_IDS.includes(answers.level)) a.level = answers.level;
  const split = a.gear === 'koerper' && a.days > 4 ? OUS : SPLITS[a.days];
  return split.map(([code, [name, mobility], letter], order) => ({
    id: `${START_PREFIX}${code}${tag}`, name: letter ? `${name} ${letter}` : name, builtIn: true, order,
    note: '', warmup: a.gear === 'studio' ? WARMUP.studio : WARMUP.home, mobility,
    items: buildItems(code, a),
  }));
}
