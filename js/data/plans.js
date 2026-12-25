// Musterplaene, gebaut aus den Antworten der Einrichtung (views/onboarding.js):
//   Tage pro Woche und Aufteilung -> welche Workouts (SPLITS), Dauer -> wie viel hineinpasst,
//   Ziel -> Saetze und Wiederholungen (GOAL), Erfahrung und Ausstattung -> welche Uebungen (POOL).
// Diese Datei kennt weder Datenbank noch Sprache: buildPlan() liefert Vorlagen mit den deutschen Seed-Texten,
// uebersetzt werden sie wie alles andere in lib/i18n-data.js (Namen: SEED_TEXTS in i18n/en-exercises.js).
//
// Die Plaene erreichen nur neue Installationen und wer sie in der Einrichtung ausdruecklich dazulegt.
// Vorhandene Vorlagen fasst hier nichts an. Startgewichte gibt es nie, die kennt nur der Nutzer selbst.
//
// Fertige Listen fuer jede Kombination waeren nicht zu pflegen (es sind ueber 1000). Darum steht hier je Workout,
// was darin vorkommen kann, in der Reihenfolge des Trainings. fill() nimmt zuerst die Hauptuebungen und dann immer das,
// was den Muskeln mit dem groessten Bedarf in der Woche am meisten bringt, bis die Zeit voll ist oder kein Muskel mehr
// etwas braucht. Ein Plan darf also kuerzer sein als gewuenscht: Gestreckt wird nie.
//
// Worauf die Zahlen beruhen:
// - Die Wochensaetze je Muskel zaehlen am meisten, jeder weitere bringt weniger (Pelland et al. 2024). Unter 4 passiert wenig
//   (Iversen et al. 2021), etwa 10 sind ein gutes Ziel (ACSM 2026). Gezaehlt wird wie in lib/balance.js.
// - Ab etwa 11 Saetzen je Muskel und Einheit kommt kaum etwas dazu (Remmert et al. 2025): Grenze SESSION.
// - Bei gleich vielen Saetzen sind Ganzkoerper und Split gleich gut (Ramos-Campo et al. 2024). Empfohlen (jeweils die erste
//   Aufteilung) ist, was jeden Muskel moeglichst zweimal pro Woche trifft.
// - Maschinen und freie Gewichte bauen gleich viel Muskel auf (Haugen et al. 2023). Anfaenger beginnen deshalb an
//   Maschinen, dort ist die Bewegung schneller gelernt.
// - Mehrgelenkige Uebungen zuerst, sie sparen am meisten Zeit; Aufwaermsaetze nur dort (Iversen et al. 2021).
//
// Nach jeder Aenderung im Browser pruefen: (await import('/js/dev/plan-check.js')).checkPlans()
// rechnet alle Kombinationen durch die Bewertung des Wochenplans.

import { EXERCISES } from './exercises.js';
import { MUSCLE, muscleTarget } from './muscles.js';
import { MINUTES } from './minutes.js';

/** Vorlagen aus einem Musterplan erkennt man an ihrer ID */
export const START_PREFIX = 'start-';
export const isStarter = (id) => typeof id === 'string' && id.startsWith(START_PREFIX);

export const LEVEL_IDS = ['neu', 'geuebt'];
export const GEAR_IDS = ['studio', 'kurzhanteln', 'koerper'];
export const PLAN_RANGE = [20, 200];
/** Unter so vielen Minuten waermt man nur kurz auf, ohne Mobility */
const SHORT = 40;
/** Wer nichts beantwortet: einfacher Ganzkoerperplan fuers Fitnessstudio */
export const DEFAULT_ANSWERS = { goal: 'fit', level: 'neu', gear: 'studio', days: 3, minutes: 60 };

const EX = new Map(EXERCISES.map((e) => [e.id, e]));

// ---------- Workouts ----------
// Ein Platz: Art.Bewegung.Variante. Arten: h Hauptuebung (immer dabei), n Nebenuebung, i Isolation, r Rumpf.
// Die Variante waehlt aus der Liste in POOL; ist die Uebung im selben Workout schon da, kommt die naechste.
const W = {
  vollA: 'h.knie.0 h.druck.0 h.rudern.0 n.huefte.1 n.schulter.0 n.zug.0 i.beinbeuger.0 i.seite.0 i.hinten.0 i.bizeps.0 i.trizeps.0 i.waden.0 r.bauch.0 r.seitlich.0',
  vollB: 'h.huefte.0 h.zug.0 h.druck.1 n.einbein.0 n.rudern.1 i.strecker.0 i.seite.1 i.hinten.1 i.trizeps.1 i.bizeps.1 i.waden.1 r.ruecken.0 r.seitlich.0 r.bauch.1',
  vollC: 'h.knie.1 h.rudern.1 h.schulter.0 n.druck.2 n.zug.1 n.huefte.1 i.beinbeuger.1 i.brust.0 i.hinten.0 i.seite.0 i.bizeps.0 i.trizeps.0 i.waden.0 r.bauch.1 r.ruecken.0',
  vollD: 'h.huefte.1 h.druck.2 h.zug.1 n.knie.2 n.schulter.1 n.rudern.2 i.strecker.0 i.beinbeuger.0 i.seite.1 i.hinten.1 i.trizeps.1 i.bizeps.1 i.waden.1 r.seitlich.1 r.bauch.0',
  oberA: 'h.druck.0 h.rudern.0 n.schulter.0 n.zug.0 i.brust.0 i.seite.0 i.hinten.0 i.bizeps.0 i.trizeps.0 r.bauch.0',
  oberB: 'h.zug.1 h.druck.1 n.rudern.1 n.schulter.1 i.brust.1 i.hinten.1 i.seite.1 i.trizeps.1 i.bizeps.1 r.seitlich.0',
  oberC: 'h.druck.2 h.rudern.2 n.zug.0 n.schulter.0 i.brust.0 i.seite.0 i.hinten.0 i.bizeps.0 i.trizeps.0 r.bauch.1',
  unterA: 'h.knie.0 h.huefte.0 n.einbein.0 i.beinbeuger.0 i.strecker.0 i.adduktoren.0 i.waden.0 i.waden.1 r.ruecken.0 r.bauch.0 r.seitlich.0',
  unterB: 'h.huefte.1 h.knie.1 n.einbein.1 i.beinbeuger.1 i.strecker.0 i.adduktoren.0 i.waden.1 r.ruecken.0 r.seitlich.1 r.bauch.1',
  unterC: 'h.knie.2 h.beinbeuger.0 n.huefte.0 n.einbein.0 i.strecker.0 i.adduktoren.0 i.waden.0 r.bauch.0 r.seitlich.0',
  pushA: 'h.druck.0 h.schulter.0 n.druck.1 i.brust.0 i.seite.0 i.trizeps.0 i.trizeps.1 r.bauch.0 r.seitlich.0',
  pullA: 'h.zug.0 h.rudern.0 n.zug.1 n.rudern.1 i.hinten.0 i.bizeps.0 i.bizeps.1 r.ruecken.0',
  beinA: 'h.knie.0 h.huefte.0 n.einbein.0 i.beinbeuger.0 i.strecker.0 i.adduktoren.0 i.waden.0 i.waden.1 r.seitlich.0 r.bauch.1',
  pushB: 'h.druck.1 h.druck.2 n.schulter.1 i.brust.1 i.seite.1 i.trizeps.1 i.trizeps.0 r.bauch.1 r.seitlich.1',
  pullB: 'h.rudern.1 h.zug.1 n.rudern.2 i.hinten.1 i.bizeps.1 i.bizeps.0 r.ruecken.0',
  beinB: 'h.huefte.1 h.knie.1 n.einbein.1 i.beinbeuger.1 i.strecker.0 i.adduktoren.0 i.waden.1 r.seitlich.1 r.bauch.0',
  torsoA: 'h.druck.0 h.rudern.0 h.zug.0 n.schulter.0 i.brust.0 i.seite.0 i.hinten.0 r.bauch.0',
  torsoB: 'h.zug.1 h.druck.1 h.rudern.1 n.schulter.1 i.brust.1 i.hinten.1 i.seite.1 r.seitlich.0',
  gliedA: 'h.knie.0 h.huefte.0 i.beinbeuger.0 i.bizeps.0 i.trizeps.0 i.strecker.0 i.waden.0 i.bizeps.1 i.trizeps.1 r.ruecken.0',
  gliedB: 'h.huefte.1 h.knie.1 i.beinbeuger.1 i.trizeps.1 i.bizeps.1 i.strecker.0 i.waden.1 i.trizeps.0 i.bizeps.0 i.adduktoren.0',
  brueA: 'h.druck.0 h.zug.0 n.druck.1 n.rudern.0 i.brust.0 n.zug.2 r.bauch.0',
  brueB: 'h.rudern.1 h.druck.1 n.zug.1 n.druck.2 i.brust.1 n.rudern.2 r.seitlich.0',
  armA: 'h.schulter.0 i.seite.0 i.hinten.0 i.bizeps.0 i.trizeps.0 i.bizeps.1 i.trizeps.1',
  armB: 'h.schulter.1 i.hinten.1 i.seite.1 i.trizeps.1 i.bizeps.1 i.trizeps.0 i.bizeps.0',
  brust: 'h.druck.0 h.druck.1 n.druck.2 i.brust.0 i.brust.1 r.bauch.0',
  ruecken: 'h.zug.0 h.rudern.0 n.zug.1 n.rudern.1 n.rudern.2 r.ruecken.0',
  schulter: 'h.schulter.0 i.seite.0 i.hinten.0 i.seite.1 i.hinten.1 r.seitlich.0',
  arme: 'h.trizeps.2 h.bizeps.0 i.trizeps.0 i.bizeps.1 i.trizeps.1 i.bizeps.2 r.bauch.1',
};

// ---------- Aufteilungen ----------
const VOLL = ['Ganzkörper', 'full'], OBER = ['Oberkörper', 'upper'], UNTER = ['Unterkörper', 'lower'];
const PUSH = ['Push', 'upper'], PULL = ['Pull', 'upper'], BEIN = ['Beine', 'lower'];
const TORSO = ['Torso', 'upper'], GLIED = ['Arme und Beine', 'full'], BRUE = ['Brust und Rücken', 'upper'], ARM = ['Schultern und Arme', 'upper'];
const ab = (kind, codes) => codes.map((c, i) => [c, kind, codes.length > 1 ? 'ABCD'[i] : '']);
const mix = (...lists) => lists[0].flatMap((_, i) => lists.map((l) => l[i]));
const PPL = [...ab(PUSH, ['pushA']), ...ab(PULL, ['pullA']), ...ab(BEIN, ['beinA'])];
const OU = mix(ab(OBER, ['oberA', 'oberB']), ab(UNTER, ['unterA', 'unterB']));
const HOME = ['studio', 'kurzhanteln']; // ohne Geraete gibt es zu wenige Uebungen fuer die feineren Aufteilungen
const GYM = ['studio'];
// Tage pro Woche -> Aufteilungen, die beste zuerst. list: Workouts in der Reihenfolge der Tage; level: nur fuer Geuebte;
// not: nicht bei diesem Hauptziel.
// session: weniger Saetze je Muskel und Einheit, wenn er schon nach ein oder zwei Tagen wieder drankommt.
// Name und Beschreibung stehen in lib/setup.js (SPLIT_INFO)
const SPLITS = {
  1: [{ id: 'voll', list: ab(VOLL, ['vollA']) }],
  2: [{ id: 'voll', list: ab(VOLL, ['vollA', 'vollB']) }, { id: 'ou', gear: GYM, list: [...ab(OBER, ['oberA']), ...ab(UNTER, ['unterA'])] }],
  3: [
    { id: 'voll', list: ab(VOLL, ['vollA', 'vollB', 'vollC']) },
    { id: 'ouv', list: [...ab(OBER, ['oberA']), ...ab(UNTER, ['unterA']), ...ab(VOLL, ['vollC'])] },
    { id: 'ppl', gear: GYM, list: PPL },
  ],
  4: [
    { id: 'ou', list: OU },
    { id: 'voll', gear: GYM, not: 'sport', session: 5, list: ab(VOLL, ['vollA', 'vollB', 'vollC', 'vollD']) }, // mit Spruengen kaemen die Beine nicht zur Ruhe
    { id: 'torso', gear: GYM, level: 'geuebt', list: mix(ab(TORSO, ['torsoA', 'torsoB']), ab(GLIED, ['gliedA', 'gliedB'])) },
  ],
  5: [
    { id: 'pplou', gear: HOME, list: [...PPL, ...ab(OBER, ['oberB']), ...ab(UNTER, ['unterB'])] },
    { id: 'fuenfer', gear: GYM, level: 'geuebt', list: [['brust', ['Brust', 'upper'], ''], ['ruecken', ['Rücken', 'upper'], ''], ...ab(BEIN, ['beinA']), ['schulter', ['Schultern', 'upper'], ''], ['arme', ['Arme', 'upper'], '']] },
    { id: 'ou', gear: ['koerper'], list: OU },
  ],
  6: [
    { id: 'ppl2', gear: HOME, list: mix(ab(PUSH, ['pushA', 'pushB']), ab(PULL, ['pullA', 'pullB']), ab(BEIN, ['beinA', 'beinB'])) },
    { id: 'ou3', gear: HOME, session: 7, list: mix(ab(OBER, ['oberA', 'oberB', 'oberC']), ab(UNTER, ['unterA', 'unterB', 'unterC'])) },
    { id: 'arnold', gear: GYM, level: 'geuebt', list: mix(ab(BRUE, ['brueA', 'brueB']), ab(ARM, ['armA', 'armB']), ab(BEIN, ['beinA', 'beinB'])) },
    { id: 'ou', gear: ['koerper'], list: OU },
  ],
};

// ---------- Uebungen ----------
// Bewegung -> Uebungen je Variante. neu / geuebt nach Erfahrung, alle: fuer beide; kraft geht beim Ziel
// „Staerker werden“ vor (Grunduebungen mit der Langhantel, nur fuer Geuebte).
const POOL = {
  studio: {
    knie: { neu: ['beinpresse', 'hack-squat', 'goblet-squat'], geuebt: ['kniebeuge', 'beinpresse', 'hack-squat'], kraft: ['kniebeuge', 'frontkniebeuge', 'beinpresse'] },
    einbein: { neu: ['step-ups', 'beinpresse-einbeinig'], geuebt: ['bulgarian-split-squats', 'ausfallschritte-gehend'] },
    huefte: { neu: ['hip-thrust-maschine', 'rdl-kh'], geuebt: ['rdl', 'hip-thrust'], kraft: ['kreuzheben', 'rdl'] },
    beinbeuger: { alle: ['leg-curl', 'leg-curl-liegend'] },
    strecker: { alle: ['leg-extension'] },
    adduktoren: { alle: ['hip-adduction'] },
    waden: { alle: ['wadenheben-stehend', 'wadenheben-sitzend'] },
    druck: { neu: ['brustpresse', 'brustpresse-schraeg', 'kh-bankdruecken'], geuebt: ['bankdruecken-lh', 'schraegbank-kh', 'dips'], kraft: ['bankdruecken-lh', 'schraegbank-lh', 'kh-bankdruecken'] },
    brust: { neu: ['butterfly', 'kabel-flys'], geuebt: ['kabel-flys', 'butterfly'] },
    schulter: { neu: ['schulterpresse', 'schulterdruecken-multipresse'], geuebt: ['schulterdruecken-kh', 'schulterpresse'], kraft: ['schulterdruecken-lh', 'schulterdruecken-kh'] },
    seite: { neu: ['seitheben-maschine', 'seitheben-kabel'], geuebt: ['seitheben-kabel', 'seitheben'] },
    hinten: { alle: ['reverse-butterfly', 'face-pulls'] },
    rudern: { neu: ['rudern-maschine', 'rudern-breit', 'rudern-eng'], geuebt: ['langhantelrudern', 'rudern-breit', 'kh-rudern-einarmig'] },
    zug: { neu: ['latzug', 'latzug-eng', 'klimmzuege-unterstuetzt'], geuebt: ['klimmzuege', 'latzug', 'latzug-eng'] },
    bizeps: { neu: ['scottcurls-maschine', 'bizepscurls-kabel'], geuebt: ['schraegbank-curls', 'hammercurls', 'bizepscurls-kabel'] },
    trizeps: { neu: ['trizeps-pressdown-seil', 'trizepsmaschine'], geuebt: ['overhead-trizeps', 'trizeps-pressdown-seil', 'bankdruecken-eng'] },
    bauch: { neu: ['abdominal', 'dead-bug'], geuebt: ['crunches-kabel', 'knieheben-haengend'] },
    seitlich: { alle: ['pallof-press', 'kabelrotation'] },
    ruecken: { alle: ['hyperextensions'] },
    sprungU: { neu: ['box-jumps', 'strecksprung'], geuebt: ['box-jumps', 'skatersprung'] },
    sprungO: { neu: ['medball-brustpass'], geuebt: ['push-press-kh'] },
    sprungW: { alle: ['pogo-jumps'] }, // zweiter Beintag der Woche: schont Gesaess und Oberschenkel
  },
  // Ohne Bank: gedrueckt wird am Boden, gerudert mit einer Hand auf Stuhl oder Sofa
  kurzhanteln: {
    knie: { neu: ['goblet-squat', 'ausfallschritte'], geuebt: ['goblet-squat', 'bulgarian-split-squats'] },
    einbein: { neu: ['step-ups', 'ausfallschritte-rueckwaerts'], geuebt: ['ausfallschritte-gehend', 'ausfallschritte-rueckwaerts'] },
    huefte: { neu: ['rdl-kh', 'beckenheben'], geuebt: ['rdl-kh', 'rdl-einbeinig'] },
    beinbeuger: { neu: ['beckenheben', 'rdl-kh'], geuebt: ['rdl-einbeinig', 'rdl-kh'] },
    strecker: {},
    adduktoren: { alle: ['ausfallschritte-seitlich'] },
    waden: { alle: ['wadenheben-einbeinig'] },
    druck: { neu: ['bodendruecken-kh', 'liegestuetze-haende-erhoeht', 'liegestuetze-knie'], geuebt: ['bodendruecken-kh', 'liegestuetze', 'liegestuetze-fuesse-erhoeht'] },
    brust: { geuebt: ['liegestuetze-eng'] },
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
    ruecken: { neu: ['bird-dog'], geuebt: ['superman'] },
    sprungU: { neu: ['strecksprung', 'skatersprung'], geuebt: ['squat-jumps-kh', 'skatersprung'] },
    sprungO: { alle: ['push-press-kh'] },
    sprungW: { alle: ['pogo-jumps'] },
  },
  // Nur der eigene Koerper und eine Klimmzugstange, ohne sie laesst sich der Ruecken kaum trainieren
  koerper: {
    knie: { neu: ['kniebeuge-ohne-gewicht', 'step-ups'], geuebt: ['step-ups', 'kniebeuge-ohne-gewicht'] },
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
    ruecken: { neu: ['bird-dog'] },
    sprungU: { neu: ['strecksprung', 'skatersprung'], geuebt: ['squat-jumps', 'skatersprung'] },
    sprungO: { geuebt: ['explosive-liegestuetze'] },
    sprungW: { alle: ['pogo-jumps'] },
  },
};

// ---------- Ziele ----------
// Je Art der Bereich der Wiederholungen. kombi: Supersaetze, sprung: schnelle Bewegungen zu Beginn.
const GOAL = {
  muskeln: { h: [8, 12], n: [8, 12], i: [10, 15], r: [10, 15] },
  kraft: { h: [4, 6], n: [6, 8], i: [8, 12], r: [8, 12] },
  abnehmen: { h: [8, 12], n: [10, 12], i: [12, 15], r: [12, 15], kombi: true },
  fit: { h: [8, 12], n: [8, 12], i: [10, 15], r: [10, 15] },
  sport: { h: [6, 8], n: [8, 10], i: [10, 12], r: [10, 12], s: [3, 5], sprung: true },
};
// Uebungen, bei denen die Wiederholungen am Koerpergewicht haengen: [von, bis]
const REPS = {
  'klimmzuege-negativ': [3, 5], klimmzuege: [4, 8], 'klimmzuege-untergriff': [4, 8], 'klimmzuege-neutral': [4, 8],
  'klimmzuege-unterstuetzt': [6, 10], dips: [6, 10], 'nordic-curls': [3, 6], 'pistol-squat': [3, 6], 'liegestuetze-pike': [5, 10],
};
const WADEN = [10, 15]; // Waden vertragen bei jedem Ziel mehr Wiederholungen
const KRAFT_NEU = [6, 10]; // Anfaenger steigern sich erst mit etwas leichteren Gewichten

const WARMUP = {
  studio: '5 min lockeres Cardio, bis du leicht schwitzt',
  home: '3–5 min Hampelmänner oder Laufen auf der Stelle, bis du leicht schwitzt',
};

// ---------- Umfang ----------
// goal / limit: So viele effektive Saetze pro Woche soll bzw. darf ein Muskel bekommen (std / small wie TARGETS in
// muscles.js). session: Obergrenze je Muskel und Einheit. ex: Uebungen je Workout, max: Saetze je Art.
const LEVEL = {
  neu: { goal: { std: 12, small: 5 }, limit: { std: 15, small: 9 }, session: 8, ex: 8, max: { h: 3, n: 3, i: 3, r: 2, s: 3 } },
  geuebt: { goal: { std: 16, small: 7 }, limit: { std: 19, small: 11.5 }, session: 10, ex: 10, max: { h: 4, n: 3, i: 3, r: 3, s: 3 } },
};
// Wie wichtig ein Muskel bei der Auswahl ist; ohne Eintrag 1. Die kleinen arbeiten bei vielen Uebungen ohnehin mit
const WEIGHT = {
  schulter_vorne: 0.3, schulter_seite: 0.85, schulter_hinten: 0.7, bizeps: 0.7, trizeps: 0.7, unterarme: 0.05, trapez: 0.4, waden: 0.6,
  bauch_oben: 0.45, bauch_unten: 0.35, seitl_bauch: 0.4, unterer_ruecken: 0.45, adduktoren: 0.2,
};
const SLACK = 3; // um so viele Minuten darf ein Workout laenger werden als gewuenscht
const FIRST = { std: 4, small: 2 }; // die ersten Saetze der Woche bringen einem Muskel am meisten: Bis hierhin geht er vor

const CORE = new Set(['bauch_oben', 'bauch_unten', 'seitl_bauch']);
const isPlyo = (id) => EX.get(id).category === 'plyometrie';
/** Bekommt die Uebung im Workout einen Aufwaermsatz? (wie presetWarmup in lib/workout.js) */
const hasWarmup = (id) => {
  const e = EX.get(id);
  return e.category === 'kraft' && (e.tracking === 'gewicht_wdh' || e.tracking === 'zusatzgewicht_wdh') && !e.primary.every((m) => CORE.has(m));
};
const tier = (m) => MUSCLE[m].tier;

function pick(pool, move, n, goal, level, used) {
  const p = pool[move];
  const list = p && ((goal === 'kraft' && level === 'geuebt' && p.kraft) || p[level] || p.alle);
  if (!list) return null;
  for (let i = 0; i < list.length; i++) {
    const id = list[(n + i) % list.length];
    if (!used.has(id)) return id;
  }
  return null; // alles schon im Workout: der Platz entfaellt
}

/** Uebungen eines Workouts in der Reihenfolge des Trainings; warm: mit Aufwaermsatz (erste schwere Uebung je Muskel) */
function ordered(items) {
  const seen = new Set();
  return [...items].sort((a, b) => a.pos - b.pos).map((it) => {
    const mine = EX.get(it.id).primary;
    const warm = hasWarmup(it.id) && (it.kind === 'h' || (it.kind === 'n' && !mine.some((m) => seen.has(m))));
    mine.forEach((m) => seen.add(m));
    return { ...it, warm };
  });
}
const minutesOf = (items, short) => (short ? MINUTES.warmupShort : MINUTES.warmupBlock) + (items.some((it) => it.kind === 's') ? MINUTES.plyoBlock : 0)
  + ordered(items).reduce((a, it) => a + (it.kind === 's' ? 0 : it.sets * MINUTES.work + (it.warm ? MINUTES.warmup : 0)), 0);

/** Sprung oder Wurf zu Beginn (Ziel „Besser im Sport werden“), hoechstens dreimal pro Woche und nie am Zug-Tag */
function jumps(codes) {
  let legs = 0, count = 0;
  return codes.map((c) => {
    if (count >= 3) return null;
    const leg = /^(voll|unter|bein|glied)/.test(c);
    if (!leg && !/^(oberA|pushA|torsoA)$/.test(c)) return null;
    if (leg && legs === 2 && !/^voll/.test(c)) return null; // sonst kommt das Gesaess nicht zur Ruhe
    count++;
    return leg ? [['sprungU', 0], ['sprungW', 0], ['sprungU', 1]][legs++] : ['sprungO', 0];
  });
}

/** Fuellt alle Workouts der Woche zusammen, damit sich die Saetze je Muskel ausgleichen -> je Workout die Uebungen */
function fill({ list, session }, { goal, level, gear, days, minutes }) {
  const codes = list.map(([code]) => code);
  const L = { ...LEVEL[level], session: Math.min(session || 99, LEVEL[level].session) }, pool = POOL[gear];
  const jump = GOAL[goal].sprung && minutes >= SHORT ? jumps(codes) : []; // die Spruenge braeuchten sonst die halbe Zeit
  const vol = {}; // effektive Saetze pro Woche
  const plan = codes.map((code, d) => ({
    slots: W[code].split(' ').map((s, pos) => { const [kind, move, n] = s.split('.'); return { kind, move, n: Number(n), pos: kind === 'r' ? pos + 100 : pos }; }),
    items: [], used: new Set(), load: {},
    freq: d < days - codes.length ? 2 : 1, // mehr Tage als Workouts: Die ersten kommen zweimal dran
  }));
  const parts = (id) => { const e = EX.get(id); return isPlyo(id) ? [] : [...e.primary.map((m) => [m, 1]), ...e.secondary.filter((m) => !e.primary.includes(m)).map((m) => [m, 0.5])]; };
  const fits = (w, id, n) => parts(id).every(([m, c]) => (vol[m] || 0) + c * n * w.freq <= L.limit[tier(m)] && (w.load[m] || 0) + c * n <= L.session);
  const book = (w, id, n) => {
    parts(id).forEach(([m, c]) => { vol[m] = (vol[m] || 0) + c * n * w.freq; w.load[m] = (w.load[m] || 0) + c * n; });
    if (isPlyo(id)) EX.get(id).primary.forEach((m) => { w.load[m] = (w.load[m] || 0) + n / 2; }); // zaehlt nicht als Wochensatz, ermuedet aber
  };
  const add = (w, slot, id, n) => { w.items.push({ ...slot, id, sets: n }); w.used.add(id); book(w, id, n); };
  /** Nutzen von n weiteren Saetzen: hoch, wo in der Woche noch viel fehlt und heute noch wenig war */
  const worth = (w, id, n) => {
    if (!EX.get(id).primary.some((m) => (vol[m] || 0) < L.goal[tier(m)])) return 0;
    return parts(id).reduce((a, [m, c]) => {
      const need = Math.max(0, 1 - ((vol[m] || 0) + c * n * w.freq * 0.5) / L.goal[tier(m)]);
      const first = (vol[m] || 0) < FIRST[tier(m)] ? 2 : 1;
      return a + (WEIGHT[m] ?? 1) * c * n * need * first * (1 - 0.5 * (w.load[m] || 0) / L.session);
    }, 0);
  };
  const time = (w, extra) => minutesOf(extra ? [...w.items, extra] : w.items, minutes < SHORT);

  // 1. Sprung und Hauptuebungen
  const base = level === 'geuebt' && minutes > 45 ? 3 : 2;
  plan.forEach((w, d) => {
    const s = jump[d] && pick(pool, jump[d][0], jump[d][1], goal, level, w.used);
    if (s) add(w, { kind: 's', move: 'sprung', pos: -1 }, s, 3);
  });
  for (let k = 0; k < 3; k++) for (const w of plan) { // reihum, damit kein Workout den anderen die Saetze wegnimmt
    const slot = w.slots.filter((x) => x.kind === 'h')[k];
    const id = slot && pick(pool, slot.move, slot.n, goal, level, w.used);
    if (!id) continue;
    const n = [base, 2].find((x) => fits(w, id, x) && time(w, { ...slot, id, sets: x }) <= minutes + SLACK);
    if (n) add(w, slot, id, n);
  }
  // 2. Immer das Naechstbeste: eine weitere Uebung mit zwei Saetzen oder ein Satz mehr
  for (;;) {
    let best = null;
    const test = (w, id, n, extra, run) => {
      const cost = time(w, extra) + (extra ? 0 : MINUTES.work) - time(w);
      if (time(w) + cost > minutes + SLACK || !fits(w, id, n)) return;
      const score = (worth(w, id, n) / cost) * (extra ? 1.25 : 1); // Abwechslung vor noch einem Satz
      if (score > 1e-6 && (!best || score > best.score + 1e-9)) best = { score, run };
    };
    for (const w of plan) {
      if (w.items.length < L.ex) for (const slot of w.slots) {
        if (w.items.some((it) => it.pos === slot.pos)) continue;
        const id = pick(pool, slot.move, slot.n, goal, level, w.used);
        if (id) test(w, id, 2, { ...slot, id, sets: 2 }, () => add(w, slot, id, 2));
      }
      for (const it of w.items) {
        const heavy = goal === 'kraft' && level === 'geuebt' && it.kind === 'h' && /knie|huefte|druck/.test(it.move);
        const max = heavy ? 5 : L.max[it.kind];
        if (it.kind !== 's' && it.sets < max) test(w, it.id, 1, null, () => { it.sets++; book(w, it.id, 1); });
      }
    }
    if (!best) break;
    best.run();
  }
  return plan.map((w) => ordered(w.items));
}

function repsFor({ id, kind, move }, goal, level) {
  if (kind === 's') return GOAL.sport.s;
  if (REPS[id]) return REPS[id];
  if (move === 'waden') return WADEN;
  // Ohne Gewicht wird nur ueber Wiederholungen gesteigert, da braucht der Bereich mehr Platz nach oben
  if (EX.get(id).tracking === 'wdh') return goal === 'kraft' ? [6, 12] : [8, 15];
  if (goal === 'kraft' && level === 'neu' && kind === 'h') return KRAFT_NEU;
  return GOAL[goal][kind];
}

/** Supersaetze: nach den beiden ersten Uebungen immer zwei nebeneinander, die verschiedene Muskeln trainieren */
function pairUp(items) {
  let g = 0;
  for (let i = 2; i + 1 < items.length; i++) {
    const a = EX.get(items[i].exerciseId).primary, b = EX.get(items[i + 1].exerciseId).primary;
    if (a.some((m) => b.includes(m))) continue;
    items[i].supersetGroup = items[i + 1].supersetGroup = 'ABCDEF'[g++];
    i++;
  }
}

/** Aufteilungen, die zu den Antworten passen, die empfohlene zuerst -> [{ id, list }] */
export const splitsFor = ({ goal, days, level, gear }) => SPLITS[days].filter((s) => (!s.gear || s.gear.includes(gear)) && (!s.level || s.level === level) && s.not !== goal);

/** Antworten mit den Vorgaben auffuellen; Unbekanntes faellt weg */
export function cleanAnswers(answers = {}) {
  const known = { goal: Object.keys(GOAL), level: LEVEL_IDS, gear: GEAR_IDS, days: [1, 2, 3, 4, 5, 6] };
  const a = { ...DEFAULT_ANSWERS };
  for (const k in known) if (known[k].includes(answers[k])) a[k] = answers[k];
  if (answers.minutes > 0) a.minutes = Math.min(PLAN_RANGE[1], Math.max(PLAN_RANGE[0], Math.round(answers.minutes)));
  const splits = splitsFor(a);
  a.split = (splits.find((s) => s.id === answers.split) || splits[0]).id;
  return a;
}

/**
 * Musterplan -> Vorlagen in der Reihenfolge der Tage, ohne Wochentage (die vergibt lib/setup.js).
 * tag: Zusatz fuer die IDs, wenn der Plan zu vorhandenen dazukommt. Bei mehr Tagen als Vorlagen (Koerpergewicht
 * ab 5 Tagen) geht es wieder von vorn los.
 */
export function buildPlan(answers = {}, tag = '') {
  const a = cleanAnswers(answers);
  const split = splitsFor(a).find((s) => s.id === a.split);
  const filled = fill(split, a);
  return split.list.map(([code, [name, mobility], letter], order) => {
    const items = filled[order].map((it) => {
      const [repsMin, repsMax] = repsFor(it, a.goal, a.level);
      return {
        exerciseId: it.id, sets: it.sets, repsMin, repsMax, supersetGroup: null, note: '', startKg: null,
        ...(hasWarmup(it.id) && !it.warm ? { warmup: false } : {}), // lib/workout.js, sessionItem
      };
    });
    if (GOAL[a.goal].kombi) pairUp(items);
    return {
      id: `${START_PREFIX}${code}${tag}`, name: letter ? `${name} ${letter}` : name, builtIn: true, order,
      note: '', warmup: a.gear === 'studio' ? WARMUP.studio : WARMUP.home, mobility: a.minutes < SHORT ? '' : mobility, items,
    };
  });
}
