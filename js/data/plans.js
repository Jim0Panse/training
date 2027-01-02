// Musterplaene, gebaut aus den Antworten der Einrichtung (views/onboarding.js):
//   Tage pro Woche und Aufteilung -> welche Workouts (SPLITS), Dauer -> wie viel hineinpasst,
//   Ziele -> Umfang, Wiederholungen, Supersaetze, Ausdauer, Spruenge (GOAL, profile), Erfahrung und Ausstattung -> welche
//   Uebungen (POOL, EXTRA) und wie viele Saetze (LEVEL), Koerper -> Schwerpunkt (FOCUS) und leichtere Varianten (EASY).
// Diese Datei kennt weder Datenbank noch Sprache: buildPlan() liefert Vorlagen mit den deutschen Seed-Texten,
// uebersetzt werden sie wie alles andere in lib/i18n-data.js (Namen: SEED_TEXTS in i18n/en-exercises.js).
//
// Die Plaene erreichen nur neue Installationen und wer sie in der Einrichtung ausdruecklich dazulegt.
// Vorhandene Vorlagen fasst hier nichts an. Startgewichte gibt es nie, die kennt nur der Nutzer selbst.
//
// Man kann mehreres zum Trainieren haben, z. B. Studio und Kurzhanteln: Dann gehoert jedes Workout zu genau einem davon
// (assign), und sein Name sagt, zu welchem (PLACE). Die Saetze der Woche zaehlt fill() trotzdem ueber alle zusammen.
//
// Im Homegym haengt alles davon ab, was dort steht: HOMEGYM nennt je Bewegung alles, was infrage kommt, NEEDS die Geraete dafuer.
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
// Was die Ziele unterscheidet:
// - Muskeln aufbauen: moeglichst viele wirksame Saetze. Die Last ist fast egal, solange der Satz schwer wird (Lopez et al. 2021).
// - Staerker werden: schwere Saetze mit wenigen Wiederholungen (Currier et al. 2023), darum Langhantel und mehr Saetze je Hauptuebung.
// - Abnehmen: Im Kaloriendefizit kommt kaum Muskel dazu, die Kraft waechst trotzdem (Murphy & Koehler 2022). Gleich schwere Gewichte
//   und etwa 10 Saetze je Muskel halten die Muskeln (Roth et al. 2022), mehr kostet nur Erholung. Die gesparte Zeit (Supersaetze,
//   Zhang et al. 2025) geht in Ausdauer: Fett verliert man damit besser als mit Krafttraining allein (Lafontant et al. 2025),
//   deutlich ab etwa 150 Minuten pro Woche (Jayedi et al. 2024).
// - Beides zugleich ('rekomp'): geht vor allem am Anfang und nach Pausen (Barakat et al. 2020). Fast der Umfang wie beim Aufbau, die
//   grossen Uebungen mit voller Pause, Supersaetze nur bei den kleinen, wenig Ausdauer. Sie bremst den Aufbau nicht (Schumann et al. 2022).
// Was der Koerper aendert: Frauen und Maenner bauen, an ihrem Anfang gemessen, gleich viel Muskel auf (Refalo et al. 2025). Umfang und
// Wiederholungen sind darum gleich. Der Kraftunterschied ist im Oberkoerper am groessten, und Frauen trainieren lieber den
// Unterkoerper, Maenner lieber den Oberkoerper (Nuzzo 2023): Daraus kommt EASY. Den Schwerpunkt waehlt man selbst, ohne Wahl ist
// der Plan ausgewogen (Wunsch des Nutzers).
// Liegestuetze bauen bei gleicher Last so viel auf wie Bankdruecken (Kikuchi & Nakazato 2017): Ohne Geraete geht es also auch.
//
// Nach jeder Aenderung im Browser pruefen: (await import('/js/dev/plan-check.js')).checkPlans()
// rechnet alle Kombinationen durch die Bewertung des Wochenplans.

import { EXERCISES } from './exercises.js';
import { MUSCLE } from './muscles.js';
import { MINUTES } from './minutes.js';

/** Vorlagen aus einem Musterplan erkennt man an ihrer ID */
export const START_PREFIX = 'start-';
export const isStarter = (id) => typeof id === 'string' && id.startsWith(START_PREFIX);

export const LEVEL_IDS = ['neu', 'geuebt', 'profi'];
/** Womit man trainiert, das mit den meisten Moeglichkeiten zuerst */
export const GEAR_IDS = ['studio', 'homegym', 'kurzhanteln', 'park', 'koerper'];
/** Zusatz im Namen eines Workouts, wenn man mehreres gewaehlt hat (Uebersetzung: SEED_TEXTS). Er bricht nie in der Mitte um */
const PLACE = { studio: '(Studio)', homegym: '(Homegym)', kurzhanteln: '(Hanteln)', park: '(Park)', koerper: '(ohne\u00a0Geräte)' };
/** Name -> [Name ohne Zusatz, Zusatz oder ''] */
export const splitPlace = (name) => { const m = /^(.+) (\([^()]+\))$/.exec(name); return m ? [m[1], m[2]] : [name, '']; };
/** Was man zusaetzlich haben kann, je Ausstattung. Beim Homegym ist es alles, was dort steht (Namen: EXTRAS in lib/setup.js) */
export const EXTRA_IDS = {
  homegym: ['kh', 'lh', 'sz', 'kb', 'bank', 'rack', 'stange', 'barren', 'kabel', 'beine', 'band', 'roller', 'laufband', 'rad', 'crosstrainer', 'rudergeraet'],
  kurzhanteln: ['bank', 'stange', 'band'], park: ['band'], koerper: ['stange', 'band'],
};
/**
 * Mit welcher Ausstattung laesst sich etwas vergleichen? Nur beim Homegym etwas anderes als es selbst: Danach richtet sich, welche
 * Aufteilungen passen, denn ein voller Raum kann fast alles, eine Klimmzugstange allein nicht mehr als der Park.
 */
export function gearKind(gear, extras) {
  if (gear !== 'homegym') return gear;
  const has = (...ids) => ids.every((x) => extras.includes(x));
  const bench = has('lh', 'rack', 'bank');
  if (has('kh', 'bank', 'kabel')) return 'studio';
  return has('kh') || has('kabel') || bench ? 'kurzhanteln' : has('stange') || has('lh') ? 'park' : 'koerper'; // koerper: nichts zum Ziehen
}
export const FOCUS_IDS = ['alle', 'ober', 'po']; // der erste ist vorausgewaehlt
export const PLAN_RANGE = [20, 200];
/** Unter so vielen Minuten waermt man nur kurz auf, ohne Mobility */
const SHORT = 40;
/** Wer nichts beantwortet: einfacher Ganzkoerperplan fuers Fitnessstudio */
export const DEFAULT_ANSWERS = { goals: ['fit'], sex: '', level: 'neu', gear: ['studio'], days: 3, minutes: 60 };

const EX = new Map(EXERCISES.map((e) => [e.id, e]));

// ---------- Workouts ----------
// Ein Platz: Art.Bewegung.Variante. „griff“ steht zuletzt, sonst fehlt der Griff beim Ziehen; es gibt ihn nur, wo er sonst zu kurz kaeme.
// Arten: h Hauptuebung (immer dabei), n Nebenuebung, i Isolation, r Rumpf.
// Die Variante waehlt aus der Liste in POOL; ist die Uebung im selben Workout schon da, kommt die naechste.
// „po“ gibt es nur beim Schwerpunkt Po und Beine.
const W = {
  vollA: 'h.knie.0 h.druck.0 h.rudern.0 n.huefte.1 n.schulter.0 n.zug.0 i.po.0 i.beinbeuger.0 i.seite.0 i.hinten.0 i.bizeps.0 i.trizeps.0 i.waden.0 r.bauch.0 r.seitlich.0 r.griff.0',
  vollB: 'h.huefte.0 h.zug.0 h.druck.1 n.einbein.0 n.rudern.1 i.po.1 i.strecker.0 i.seite.1 i.hinten.1 i.trizeps.1 i.bizeps.1 i.waden.1 r.ruecken.0 r.seitlich.0 r.bauch.1',
  vollC: 'h.knie.1 h.rudern.1 h.schulter.0 n.druck.2 n.zug.1 n.huefte.1 i.po.0 i.beinbeuger.1 i.brust.0 i.hinten.0 i.seite.0 i.bizeps.0 i.trizeps.0 i.waden.0 r.bauch.1 r.ruecken.0 r.griff.0',
  vollD: 'h.huefte.1 h.druck.2 h.zug.1 n.knie.2 n.schulter.1 n.rudern.2 i.po.1 i.strecker.0 i.beinbeuger.0 i.seite.1 i.hinten.1 i.trizeps.1 i.bizeps.1 i.waden.1 r.seitlich.1 r.bauch.0',
  oberA: 'h.druck.0 h.rudern.0 n.schulter.0 n.zug.0 i.brust.0 i.seite.0 i.hinten.0 i.bizeps.0 i.trizeps.0 r.bauch.0 r.griff.0',
  oberB: 'h.zug.1 h.druck.1 n.rudern.1 n.schulter.1 i.brust.1 i.hinten.1 i.seite.1 i.trizeps.1 i.bizeps.1 r.seitlich.0 r.griff.0',
  oberC: 'h.druck.2 h.rudern.2 n.zug.0 n.schulter.0 i.brust.0 i.seite.0 i.hinten.0 i.bizeps.0 i.trizeps.0 r.bauch.1 r.griff.0',
  unterA: 'h.knie.0 h.huefte.0 n.einbein.0 i.po.0 i.beinbeuger.0 i.strecker.0 i.adduktoren.0 i.waden.0 i.waden.1 r.ruecken.0 r.bauch.0 r.seitlich.0',
  unterB: 'h.huefte.1 h.knie.1 n.einbein.1 i.po.1 i.beinbeuger.1 i.strecker.0 i.adduktoren.0 i.waden.1 r.ruecken.0 r.seitlich.1 r.bauch.1',
  unterC: 'h.knie.2 h.beinbeuger.0 n.huefte.0 n.einbein.0 i.po.0 i.strecker.0 i.adduktoren.0 i.waden.0 r.bauch.0 r.seitlich.0',
  pushA: 'h.druck.0 h.schulter.0 n.druck.1 i.brust.0 i.seite.0 i.trizeps.0 i.trizeps.1 r.bauch.0 r.seitlich.0',
  pullA: 'h.zug.0 h.rudern.0 n.zug.1 n.rudern.1 i.hinten.0 i.bizeps.0 i.bizeps.1 r.ruecken.0 r.griff.0',
  beinA: 'h.knie.0 h.huefte.0 n.einbein.0 i.po.0 i.beinbeuger.0 i.strecker.0 i.adduktoren.0 i.waden.0 i.waden.1 r.seitlich.0 r.bauch.1',
  pushB: 'h.druck.1 h.druck.2 n.schulter.1 i.brust.1 i.seite.1 i.trizeps.1 i.trizeps.0 r.bauch.1 r.seitlich.1',
  pullB: 'h.rudern.1 h.zug.1 n.rudern.2 i.hinten.1 i.bizeps.1 i.bizeps.0 r.ruecken.0 r.griff.0',
  beinB: 'h.huefte.1 h.knie.1 n.einbein.1 i.po.1 i.beinbeuger.1 i.strecker.0 i.adduktoren.0 i.waden.1 r.seitlich.1 r.bauch.0',
  torsoA: 'h.druck.0 h.rudern.0 h.zug.0 n.schulter.0 i.brust.0 i.seite.0 i.hinten.0 r.bauch.0 r.griff.0',
  torsoB: 'h.zug.1 h.druck.1 h.rudern.1 n.schulter.1 i.brust.1 i.hinten.1 i.seite.1 r.seitlich.0',
  gliedA: 'h.knie.0 h.huefte.0 i.po.0 i.beinbeuger.0 i.bizeps.0 i.trizeps.0 i.strecker.0 i.waden.0 i.bizeps.1 i.trizeps.1 r.ruecken.0 r.griff.0',
  gliedB: 'h.huefte.1 h.knie.1 i.po.1 i.beinbeuger.1 i.trizeps.1 i.bizeps.1 i.strecker.0 i.waden.1 i.trizeps.0 i.bizeps.0 i.adduktoren.0',
  brueA: 'h.druck.0 h.zug.0 n.druck.1 n.rudern.0 i.brust.0 n.zug.2 r.bauch.0',
  brueB: 'h.rudern.1 h.druck.1 n.zug.1 n.druck.2 i.brust.1 n.rudern.2 r.seitlich.0',
  armA: 'h.schulter.0 i.seite.0 i.hinten.0 i.bizeps.0 i.trizeps.0 i.bizeps.1 i.trizeps.1 r.griff.0',
  armB: 'h.schulter.1 i.hinten.1 i.seite.1 i.trizeps.1 i.bizeps.1 i.trizeps.0 i.bizeps.0',
  brust: 'h.druck.0 h.druck.1 n.druck.2 i.brust.0 i.brust.1 r.bauch.0',
  ruecken: 'h.zug.0 h.rudern.0 n.zug.1 n.rudern.1 n.rudern.2 r.ruecken.0 r.griff.0',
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
const BARE = ['park', 'koerper'];
const ANY = [...HOME, 'park']; // mit Geraet, Hanteln oder Stange
const HARD = ['geuebt', 'profi'];
// Tage pro Woche -> Aufteilungen, die beste zuerst. list: Workouts in der Reihenfolge der Tage; level: nur fuer Geuebte;
// gear: dafuer geeignet; hat man mehreres, reicht bei HOME und ANY eins davon, sonst muss jedes passen (splitsFor);
// top: so viel mehr Oberkoerper als Beine ist hier normal;
// focus: nur bei diesem Schwerpunkt; noJump: nicht mit Spruengen.
// session: weniger Saetze je Muskel und Einheit, wenn er schon nach ein oder zwei Tagen wieder drankommt.
// Name und Beschreibung stehen in lib/setup.js (SPLIT_INFO)
const VIER = ab(VOLL, ['vollA', 'vollB', 'vollC', 'vollD']);
const SPLITS = {
  1: [{ id: 'voll', list: ab(VOLL, ['vollA']) }],
  2: [{ id: 'voll', list: ab(VOLL, ['vollA', 'vollB']) }, { id: 'ou', gear: ANY, list: [...ab(OBER, ['oberA']), ...ab(UNTER, ['unterA'])] }],
  3: [
    { id: 'voll', list: ab(VOLL, ['vollA', 'vollB', 'vollC']) },
    { id: 'ouv', list: [...ab(OBER, ['oberA']), ...ab(UNTER, ['unterA']), ...ab(VOLL, ['vollC'])] },
    { id: 'ppl', gear: GYM, list: PPL },
  ],
  4: [
    { id: 'voll', gear: ['koerper'], noJump: true, session: 5, list: VIER }, // ohne Geraete ausgewogener als Upper/Lower: Schultern kommen oefter dran
    { id: 'ou', list: OU },
    { id: 'voll', gear: ANY, noJump: true, session: 5, list: VIER }, // mit Spruengen kaemen die Beine nicht zur Ruhe
    { id: 'torso', gear: GYM, level: HARD, list: mix(ab(TORSO, ['torsoA', 'torsoB']), ab(GLIED, ['gliedA', 'gliedB'])) },
  ],
  5: [
    { id: 'oup', focus: 'po', session: 8, list: [['unterA', UNTER, 'A'], ['oberA', OBER, 'A'], ['unterB', UNTER, 'B'], ['oberB', OBER, 'B'], ['unterC', UNTER, 'C']] },
    { id: 'pplou', gear: HOME, list: [...PPL, ...ab(OBER, ['oberB']), ...ab(UNTER, ['unterB'])] },
    { id: 'fuenfer', top: 3, gear: GYM, level: HARD, list: [['brust', ['Brust', 'upper'], ''], ['ruecken', ['Rücken', 'upper'], ''], ...ab(BEIN, ['beinA']), ['schulter', ['Schultern', 'upper'], ''], ['arme', ['Arme', 'upper'], '']] },
    { id: 'oup', gear: HOME, focus: 'ober', session: 8, list: [['oberA', OBER, 'A'], ['unterA', UNTER, 'A'], ['oberB', OBER, 'B'], ['unterB', UNTER, 'B'], ['oberC', OBER, 'C']] },
    { id: 'ou', gear: BARE, list: OU },
  ],
  6: [ // Push/Pull/Beine nur im Studio: Mit Kurzhanteln fehlt Abwechslung beim Ziehen und fuer die Beine
    { id: 'ppl2', top: 2.1, gear: GYM, list: mix(ab(PUSH, ['pushA', 'pushB']), ab(PULL, ['pullA', 'pullB']), ab(BEIN, ['beinA', 'beinB'])) },
    { id: 'ou3', gear: HOME, session: 7, list: mix(ab(OBER, ['oberA', 'oberB', 'oberC']), ab(UNTER, ['unterA', 'unterB', 'unterC'])) },
    { id: 'arnold', top: 2.3, gear: GYM, level: HARD, list: mix(ab(BRUE, ['brueA', 'brueB']), ab(ARM, ['armA', 'armB']), ab(BEIN, ['beinA', 'beinB'])) },
    { id: 'ou', gear: BARE, list: OU },
  ],
};

// ---------- Uebungen ----------
// Bewegung -> Uebungen je Variante. neu / geuebt / profi nach Erfahrung (ohne profi gilt geuebt), alle: fuer jeden; kraft geht beim Ziel
// „Staerker werden“ vor (Grunduebungen mit der Langhantel, nur fuer Geuebte).
const POOL = {
  studio: {
    knie: { neu: ['beinpresse', 'hack-squat', 'goblet-squat'], geuebt: ['kniebeuge', 'beinpresse', 'hack-squat'], kraft: ['kniebeuge', 'frontkniebeuge', 'beinpresse'] },
    einbein: { neu: ['step-ups', 'beinpresse-einbeinig'], geuebt: ['bulgarian-split-squats', 'ausfallschritte-gehend'] },
    huefte: { neu: ['hip-thrust-maschine', 'rdl-kh'], geuebt: ['rdl', 'hip-thrust'], kraft: ['kreuzheben', 'rdl'] },
    beinbeuger: { alle: ['leg-curl', 'leg-curl-liegend'] },
    strecker: { alle: ['leg-extension'] },
    po: { neu: ['hip-abduction', 'kickback-kabel'], geuebt: ['kickback-kabel', 'hip-abduction'] },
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
    knie: { neu: ['goblet-squat', 'ausfallschritte'], geuebt: ['goblet-squat', 'bulgarian-split-squats'], profi: ['bulgarian-split-squats', 'goblet-squat'] },
    einbein: { neu: ['step-ups', 'ausfallschritte-rueckwaerts'], geuebt: ['ausfallschritte-gehend', 'ausfallschritte-rueckwaerts'] },
    huefte: { neu: ['rdl-kh', 'beckenheben'], geuebt: ['rdl-kh', 'rdl-einbeinig'] },
    beinbeuger: { neu: ['beckenheben', 'rdl-kh'], geuebt: ['rdl-einbeinig', 'rdl-kh'] },
    po: { neu: ['beckenheben', 'beckenheben-einbeinig'], geuebt: ['beckenheben-einbeinig'] },
    strecker: {},
    adduktoren: { alle: ['ausfallschritte-seitlich'] },
    waden: { alle: ['wadenheben-einbeinig'] },
    druck: { neu: ['bodendruecken-kh', 'liegestuetze-haende-erhoeht', 'liegestuetze-knie'], geuebt: ['bodendruecken-kh', 'liegestuetze', 'liegestuetze-fuesse-erhoeht'], profi: ['bodendruecken-kh', 'liegestuetze-fuesse-erhoeht', 'liegestuetze'] },
    brust: { geuebt: ['liegestuetze-eng'] },
    schulter: { alle: ['schulterdruecken-kh', 'arnold-press'] },
    seite: { alle: ['seitheben'] },
    hinten: { alle: ['seitheben-vorgebeugt'] },
    // Zug von oben geht ohne Stange nicht. Steht das Rudern schon im Workout, kommen Shrugs dazu (kein Ueberzug: Er ermuedet am Zug-Tag die Brust)
    rudern: { alle: ['kh-rudern-einarmig', 'kh-rudern-einarmig', 'shrugs'] },
    zug: { alle: ['kh-rudern-einarmig', 'kh-rudern-einarmig', 'shrugs'] },
    bizeps: { alle: ['bizepscurls', 'hammercurls'] },
    trizeps: { alle: ['overhead-trizeps-kh', 'trizeps-kickback'] },
    bauch: { neu: ['crunches', 'dead-bug'], geuebt: ['beinheben-liegend', 'reverse-crunches'], profi: ['beinheben-liegend', 'hollow-hold'] },
    seitlich: { neu: ['seitstuetz', 'fahrrad-crunches'], geuebt: ['russian-twists', 'seitstuetz'] },
    ruecken: { neu: ['bird-dog'], geuebt: ['superman'] },
    sprungU: { neu: ['strecksprung', 'skatersprung'], geuebt: ['squat-jumps-kh', 'skatersprung'] },
    sprungO: { alle: ['push-press-kh'] },
    sprungW: { alle: ['pogo-jumps'] },
  },
  // Klimmzugstangen, Barren und eine niedrige Stange
  park: {
    knie: { neu: ['kniebeuge-ohne-gewicht', 'step-ups'], geuebt: ['step-ups', 'pistol-squat'], profi: ['pistol-squat', 'step-ups'] },
    einbein: { neu: ['step-ups'], geuebt: ['pistol-squat', 'step-ups'] },
    huefte: { neu: ['beckenheben', 'beckenheben-einbeinig'], geuebt: ['beckenheben-einbeinig', 'nordic-curls'] },
    beinbeuger: { neu: ['beckenheben-einbeinig'], geuebt: ['nordic-curls'] },
    po: { neu: ['beckenheben-einbeinig'], geuebt: ['beckenheben-einbeinig'] },
    strecker: {}, adduktoren: {}, seite: {}, brust: {},
    hinten: { alle: ['face-pulls-stange'] },
    griff: { alle: ['barren-aushaengen'] },
    waden: { alle: ['wadenheben-einbeinig'] },
    druck: { neu: ['liegestuetze-haende-erhoeht', 'liegestuetze-knie'], geuebt: ['dips', 'liegestuetze', 'liegestuetze-fuesse-erhoeht'], profi: ['dips', 'liegestuetze-fuesse-erhoeht', 'liegestuetze-eng'] },
    schulter: { neu: ['liegestuetze-pike'], geuebt: ['liegestuetze-pike'], profi: ['liegestuetze-handstand', 'liegestuetze-pike'] },
    rudern: { neu: ['rudern-umgekehrt', 'klimmzuege-negativ'], geuebt: ['rudern-umgekehrt', 'klimmzuege-untergriff', 'klimmzuege-neutral'] },
    zug: { neu: ['klimmzuege-negativ', 'rudern-umgekehrt'], geuebt: ['klimmzuege', 'klimmzuege-untergriff', 'klimmzuege-neutral'] },
    bizeps: { geuebt: ['klimmzuege-untergriff'] },
    trizeps: { neu: ['bank-dips'], geuebt: ['liegestuetze-eng', 'dips-trizeps'] },
    bauch: { neu: ['knieheben-haengend', 'plank'], geuebt: ['beinheben-haengend', 'knieheben-haengend'] },
    seitlich: { neu: ['seitstuetz', 'fahrrad-crunches'], geuebt: ['seitstuetz', 'russian-twists'] },
    ruecken: { neu: ['bird-dog'], geuebt: ['superman'] },
    sprungU: { neu: ['strecksprung', 'skatersprung'], geuebt: ['squat-jumps', 'skatersprung'] },
    sprungO: { geuebt: ['explosive-liegestuetze'] },
    sprungW: { alle: ['pogo-jumps'] },
  },
  // Zu Hause ohne Geraete. Ziehen geht nur unter einem stabilen Tisch, mit Klimmzugstange deutlich besser (EXTRA)
  koerper: {
    knie: { neu: ['kniebeuge-ohne-gewicht', 'step-ups'], geuebt: ['step-ups', 'pistol-squat'], profi: ['pistol-squat', 'step-ups'] },
    einbein: { neu: ['step-ups'], geuebt: ['pistol-squat', 'step-ups'] },
    huefte: { neu: ['beckenheben', 'beckenheben-einbeinig'], geuebt: ['beckenheben-einbeinig', 'nordic-curls'] },
    beinbeuger: { neu: ['beckenheben-einbeinig'], geuebt: ['nordic-curls'] },
    po: { neu: ['beckenheben-einbeinig'], geuebt: ['beckenheben-einbeinig'] },
    strecker: {}, adduktoren: {}, seite: {}, brust: {}, hinten: {}, zug: {}, bizeps: {},
    waden: { alle: ['wadenheben-einbeinig'] },
    druck: { neu: ['liegestuetze-knie', 'liegestuetze-haende-erhoeht'], geuebt: ['liegestuetze', 'liegestuetze-fuesse-erhoeht', 'liegestuetze-eng'], profi: ['liegestuetze-fuesse-erhoeht', 'liegestuetze-eng', 'liegestuetze'] },
    schulter: { neu: ['liegestuetze-pike'], geuebt: ['liegestuetze-pike'], profi: ['liegestuetze-handstand', 'liegestuetze-pike'] },
    rudern: { alle: ['rudern-umgekehrt'] },
    trizeps: { neu: ['bank-dips'], geuebt: ['liegestuetze-eng', 'bank-dips'] },
    bauch: { neu: ['crunches', 'plank'], geuebt: ['beinheben-liegend', 'reverse-crunches'], profi: ['beinheben-liegend', 'hollow-hold'] },
    seitlich: { neu: ['seitstuetz', 'fahrrad-crunches'], geuebt: ['russian-twists', 'seitstuetz'] },
    ruecken: { neu: ['bird-dog'], geuebt: ['superman'] },
    sprungU: { neu: ['strecksprung', 'skatersprung'], geuebt: ['squat-jumps', 'skatersprung'] },
    sprungO: { geuebt: ['explosive-liegestuetze'] },
    sprungW: { alle: ['pogo-jumps'] },
  },
};
// Homegym: je Bewegung alles, was infrage kommt, das Beste zuerst. Uebrig bleibt, wofuer die Geraete da sind (NEEDS); was dort nicht
// steht, geht immer. Darum endet jede wichtige Liste mit einer Uebung ohne Geraet.
const HOMEGYM = {
  knie: { neu: ['goblet-squat', 'kniebeuge', 'ausfallschritte', 'step-ups', 'kniebeuge-ohne-gewicht'], geuebt: ['kniebeuge', 'bulgarian-split-squats', 'frontkniebeuge', 'goblet-squat', 'step-ups', 'pistol-squat'], kraft: ['kniebeuge', 'frontkniebeuge', 'bulgarian-split-squats', 'goblet-squat', 'step-ups', 'pistol-squat'] },
  einbein: { neu: ['step-ups', 'ausfallschritte-rueckwaerts', 'kb-ausfallschritte'], geuebt: ['bulgarian-split-squats', 'ausfallschritte-gehend', 'ausfallschritte-rueckwaerts', 'kb-ausfallschritte', 'step-ups', 'pistol-squat'] },
  huefte: { neu: ['rdl-kh', 'hip-thrust', 'rdl', 'rdl-band', 'beckenheben', 'beckenheben-einbeinig'], geuebt: ['rdl', 'hip-thrust', 'rdl-kh', 'rdl-einbeinig', 'rdl-band', 'beckenheben-einbeinig', 'nordic-curls'], kraft: ['kreuzheben', 'rdl', 'hip-thrust', 'rdl-kh', 'rdl-einbeinig', 'rdl-band', 'beckenheben-einbeinig', 'nordic-curls'] },
  beinbeuger: { neu: ['leg-curl-liegend', 'beckenheben', 'rdl-kh', 'rdl-band', 'beckenheben-einbeinig'], geuebt: ['leg-curl-liegend', 'rdl-einbeinig', 'nordic-curls', 'rdl-band'] },
  strecker: { alle: ['leg-extension'] },
  po: { neu: ['kickback-kabel', 'beckenheben-band', 'beckenheben', 'beckenheben-einbeinig'], geuebt: ['kickback-kabel', 'beckenheben-band', 'seitschritte-band', 'beckenheben-einbeinig'] },
  adduktoren: { alle: ['ausfallschritte-seitlich'] },
  waden: { alle: ['wadenheben-einbeinig'] },
  druck: { neu: ['kh-bankdruecken', 'schraegbank-kh', 'bankdruecken-lh', 'bodendruecken-kh', 'liegestuetze-haende-erhoeht', 'liegestuetze-knie'], geuebt: ['bankdruecken-lh', 'schraegbank-kh', 'dips', 'kh-bankdruecken', 'schraegbank-lh', 'bodendruecken-kh', 'liegestuetze-band', 'liegestuetze', 'liegestuetze-fuesse-erhoeht'],
    kraft: ['bankdruecken-lh', 'schraegbank-lh', 'kh-bankdruecken', 'schraegbank-kh', 'dips', 'bodendruecken-kh', 'liegestuetze-band', 'liegestuetze-fuesse-erhoeht', 'liegestuetze'] },
  brust: { neu: ['fliegende-kh', 'fliegende-schraeg-kh'], geuebt: ['fliegende-kh', 'fliegende-schraeg-kh', 'liegestuetze-eng'] },
  schulter: { neu: ['schulterdruecken-kh', 'schulterdruecken-lh', 'arnold-press', 'kb-druecken', 'schulterdruecken-band', 'liegestuetze-pike'], geuebt: ['schulterdruecken-kh', 'schulterdruecken-lh', 'arnold-press', 'kb-druecken', 'schulterdruecken-band', 'liegestuetze-pike'], kraft: ['schulterdruecken-lh', 'schulterdruecken-kh', 'arnold-press', 'kb-druecken', 'schulterdruecken-band', 'liegestuetze-pike'] },
  seite: { neu: ['seitheben', 'seitheben-kabel', 'seitheben-band', 'rudern-aufrecht'], geuebt: ['seitheben-kabel', 'seitheben', 'rudern-aufrecht', 'seitheben-band'] },
  hinten: { alle: ['seitheben-vorgebeugt', 'face-pulls', 'face-pulls-band', 'band-auseinanderziehen', 'face-pulls-stange'] },
  rudern: { neu: ['kh-rudern-einarmig', 'rudern-eng', 'rudern-brustgestuetzt', 'langhantelrudern', 'kb-rudern', 'rudern-band', 'rudern-umgekehrt'], geuebt: ['langhantelrudern', 'kh-rudern-einarmig', 'rudern-eng', 'rudern-brustgestuetzt', 'kb-rudern', 'rudern-band', 'rudern-umgekehrt', 'klimmzuege-untergriff'] },
  zug: { neu: ['latzug', 'latzug-eng', 'klimmzuege-negativ', 'rudern-brustgestuetzt', 'latzug-band', 'kh-rudern-einarmig', 'kb-rudern', 'rudern-band', 'rudern-umgekehrt'], geuebt: ['klimmzuege', 'latzug', 'klimmzuege-untergriff', 'latzug-eng', 'klimmzuege-neutral', 'rudern-brustgestuetzt', 'latzug-band', 'kh-rudern-einarmig', 'kb-rudern', 'rudern-band', 'rudern-umgekehrt'] },
  bizeps: { neu: ['bizepscurls', 'sz-curls', 'bizepscurls-kabel', 'hammercurls', 'langhantel-curls', 'curls-band'], geuebt: ['schraegbank-curls', 'hammercurls', 'sz-curls', 'bizepscurls-kabel', 'bizepscurls', 'langhantel-curls', 'curls-band', 'klimmzuege-untergriff'] },
  trizeps: { neu: ['trizeps-pressdown-seil', 'overhead-trizeps-kh', 'sz-stirndruecken', 'trizeps-kickback', 'trizeps-band', 'bank-dips'], geuebt: ['overhead-trizeps', 'sz-stirndruecken', 'overhead-trizeps-kh', 'trizeps-pressdown-seil', 'bankdruecken-eng', 'trizeps-kickback', 'trizeps-band', 'dips-trizeps', 'liegestuetze-eng', 'bank-dips'] },
  bauch: { neu: ['crunches', 'dead-bug'], geuebt: ['crunches-kabel', 'bauchroller', 'knieheben-haengend', 'beinheben-liegend', 'reverse-crunches'], profi: ['crunches-kabel', 'bauchroller', 'beinheben-haengend', 'beinheben-liegend', 'hollow-hold'] },
  seitlich: { neu: ['pallof-press', 'seitstuetz', 'fahrrad-crunches'], geuebt: ['pallof-press', 'kabelrotation', 'russian-twists', 'seitstuetz'] },
  ruecken: { neu: ['bird-dog'], geuebt: ['superman'] },
  sprungU: { neu: ['strecksprung', 'skatersprung'], geuebt: ['squat-jumps-kh', 'kettlebell-swings', 'skatersprung', 'squat-jumps'] },
  griff: { alle: ['kb-kopfueber-halten', 'barren-aushaengen'] },
  sprungO: { neu: ['push-press-kh'], geuebt: ['push-press-kh', 'explosive-liegestuetze'] },
  sprungW: { alle: ['pogo-jumps'] },
};
// Geraete (EXTRA_IDS.homegym) -> Uebungen, die alle davon brauchen; „a|b“: eins von beiden reicht. Bankdruecken nur mit Ablage
export const NEEDS = Object.fromEntries(Object.entries({
  kh: ['ausfallschritte', 'bulgarian-split-squats', 'ausfallschritte-rueckwaerts', 'ausfallschritte-gehend', 'ausfallschritte-seitlich', 'rdl-kh', 'rdl-einbeinig', 'bodendruecken-kh', 'schulterdruecken-kh', 'arnold-press', 'seitheben', 'seitheben-vorgebeugt',
    'kh-rudern-einarmig', 'bizepscurls', 'hammercurls', 'overhead-trizeps-kh', 'trizeps-kickback', 'squat-jumps-kh', 'push-press-kh'],
  'kh|kb': ['goblet-squat'],
  'kh bank': ['kh-bankdruecken', 'schraegbank-kh', 'fliegende-kh', 'fliegende-schraeg-kh', 'rudern-brustgestuetzt', 'schraegbank-curls'],
  kb: ['kb-ausfallschritte', 'kb-druecken', 'kb-rudern', 'kb-kopfueber-halten', 'kettlebell-swings'],
  lh: ['rdl', 'kreuzheben', 'langhantelrudern', 'langhantel-curls', 'rudern-aufrecht'],
  'lh rack': ['kniebeuge', 'frontkniebeuge', 'schulterdruecken-lh'],
  'lh bank': ['hip-thrust'],
  'lh rack bank': ['bankdruecken-lh', 'schraegbank-lh', 'bankdruecken-eng'],
  sz: ['sz-curls'],
  'sz bank': ['sz-stirndruecken'],
  stange: ['klimmzuege', 'klimmzuege-untergriff', 'klimmzuege-neutral', 'klimmzuege-negativ', 'knieheben-haengend', 'beinheben-haengend'],
  barren: ['dips', 'dips-trizeps', 'barren-aushaengen'],
  'rack|niedrig': ['face-pulls-stange'], // niedrig: die Stange im Park
  band: ['seitheben-band', 'face-pulls-band', 'curls-band', 'band-auseinanderziehen', 'rudern-band', 'latzug-band', 'liegestuetze-band', 'schulterdruecken-band', 'rdl-band', 'beckenheben-band', 'seitschritte-band', 'trizeps-band', 'aussenrotation-band',
    'weitsprung-band', 'skatersprung-band', 'kniehebelauf-band', 'rumpfdrehung-band', 'sprunggelenk-band', 'latdehnung-band', 'quad-dehnung-band', 'adduktoren-dehnung-band'],
  'band stange': ['klimmzuege-band'],
  kabel: ['kickback-kabel', 'seitheben-kabel', 'face-pulls', 'rudern-eng', 'latzug', 'latzug-eng', 'bizepscurls-kabel', 'trizeps-pressdown-seil', 'overhead-trizeps', 'crunches-kabel', 'pallof-press', 'kabelrotation'],
  beine: ['leg-extension', 'leg-curl-liegend'],
  roller: ['bauchroller'],
}).flatMap(([need, ids]) => ids.map((id) => [id, need.split(' ')])));
const canDo = (id, extras) => (NEEDS[id] || []).every((x) => x.split('|').some((y) => extras.includes(y)));

// Wer eine Bank oder eine Klimmzugstange hat: Diese Bewegungen ersetzen die aus POOL
const EXTRA = {
  kurzhanteln: {
    bank: {
      druck: { neu: ['kh-bankdruecken', 'schraegbank-kh', 'liegestuetze-knie'], geuebt: ['kh-bankdruecken', 'schraegbank-kh', 'liegestuetze'], profi: ['kh-bankdruecken', 'schraegbank-kh', 'liegestuetze-fuesse-erhoeht'] },
      brust: { alle: ['fliegende-kh', 'fliegende-schraeg-kh'] },
      rudern: { alle: ['kh-rudern-einarmig', 'rudern-brustgestuetzt', 'shrugs'] },
      zug: { alle: ['rudern-brustgestuetzt', 'kh-rudern-einarmig', 'shrugs'] },
      bizeps: { neu: ['bizepscurls', 'hammercurls'], geuebt: ['schraegbank-curls', 'hammercurls'] },
    },
    stange: {
      zug: { neu: ['klimmzuege-negativ', 'kh-rudern-einarmig'], geuebt: ['klimmzuege', 'klimmzuege-untergriff', 'kh-rudern-einarmig'] },
      bauch: { neu: ['crunches', 'dead-bug'], geuebt: ['knieheben-haengend', 'reverse-crunches'], profi: ['beinheben-haengend', 'hollow-hold'] },
    },
  },
  koerper: {
    stange: {
      zug: { neu: ['klimmzuege-negativ'], geuebt: ['klimmzuege', 'klimmzuege-untergriff', 'klimmzuege-neutral'] },
      rudern: { neu: ['rudern-umgekehrt'], geuebt: ['rudern-umgekehrt', 'klimmzuege-untergriff'] },
      bizeps: { geuebt: ['klimmzuege-untergriff'] },
      bauch: { neu: ['crunches', 'plank'], geuebt: ['knieheben-haengend', 'beinheben-liegend'], profi: ['beinheben-haengend', 'hollow-hold'] },
    },
  },
};
// Ein Widerstandsband kann man ueberall dabeihaben. Es ergaenzt, was dem Ort fehlt: Ziehen, Schultern, Arme, Beinbeuger. Baender
// machen aehnlich stark wie Gewichte (Lopes et al. 2019). Explosive und dehnende Band-Uebungen stehen nicht in den Plaenen.
const BAND = {
  seite: { alle: ['seitheben-band'] }, hinten: { alle: ['face-pulls-band', 'band-auseinanderziehen'] }, bizeps: { alle: ['curls-band'] }, trizeps: { alle: ['trizeps-band'] },
  zug: { alle: ['latzug-band', 'rudern-band'] }, rudern: { alle: ['rudern-band'] }, schulter: { alle: ['schulterdruecken-band'] }, druck: { neu: [], geuebt: ['liegestuetze-band'] },
  beinbeuger: { alle: ['rdl-band'] }, huefte: { alle: ['rdl-band'] }, po: { alle: ['beckenheben-band', 'seitschritte-band'] },
};
/**
 * An welcher Stelle der Liste steht das Band? Sonst hinten, aber: Zug von oben gibt es ohne Stange nur mit ihm (neben dem Rudern, sonst
 * kaeme die hintere Schulter zu kurz), ohne Hanteln ist es beim Kreuzheben das Beste, und mit viel Erfahrung sind Liegestuetze allein zu leicht
 */
const bandAt = (move, gear, level, list) => (move === 'zug' ? (list.some((id) => id.startsWith('klimmzuege')) ? list.length : 1)
  : (move === 'huefte' && BARE.includes(gear)) || (move === 'druck' && gear === 'koerper' && level === 'profi') ? 0 : list.length);
// Der Unterschied in der Kraft ist im Oberkoerper am groessten. Frauen ohne jahrelange Erfahrung bekommen dort die Variante, mit
// der sie auf genug saubere Wiederholungen kommen; der Weg fuehrt zur schweren
const EASY = {
  studio: { klimmzuege: 'klimmzuege-unterstuetzt', dips: 'dips-unterstuetzt' },
  sonst: {
    klimmzuege: 'klimmzuege-negativ', 'klimmzuege-untergriff': 'rudern-umgekehrt', 'klimmzuege-neutral': 'rudern-umgekehrt', dips: 'liegestuetze-haende-erhoeht', 'dips-trizeps': 'bank-dips',
    'liegestuetze-fuesse-erhoeht': 'liegestuetze-knie', liegestuetze: 'liegestuetze-haende-erhoeht', 'liegestuetze-band': 'liegestuetze-haende-erhoeht', 'liegestuetze-eng': 'bank-dips',
  },
};
// Ausdauer zum Schluss: je Workout reihum eine andere
const CARDIO = {
  studio: { neu: ['laufband-berg', 'crosstrainer', 'fahrradergometer'], geuebt: ['laufband-berg', 'rudergeraet', 'fahrradergometer'] },
  sonst: { neu: ['gehen'], geuebt: ['gehen', 'laufen'] },
};
const MACHINES = { laufband: 'laufband-berg', rad: 'fahrradergometer', crosstrainer: 'crosstrainer', rudergeraet: 'rudergeraet' }; // im Homegym
/** Ausdauergeraete im Homegym; leer an jedem anderen Ort */
const machinesOf = (gear, extras) => (gear === 'homegym' ? Object.keys(MACHINES).filter((x) => extras.includes(x)).map((x) => MACHINES[x]) : []);
const cardioOf = (gear, { extras, level }) => {
  const own = machinesOf(gear, extras);
  return own.length ? own : (CARDIO[gear] || CARDIO.sonst)[level === 'neu' ? 'neu' : 'geuebt'];
};

// ---------- Ziele ----------
// Je Art der Bereich der Wiederholungen. kombi: Supersaetze, sprung: schnelle Bewegungen zu Beginn.
// kombi: 'alle' ab der dritten Uebung, 'klein' nur bei Isolation und Rumpf. vol: Umfang (VOL).
// cardio: ab so vielen Minuten, mindestens und hoechstens so lange, an hoechstens so vielen Tagen.
const GOAL = {
  muskeln: { h: [6, 10], n: [8, 12], i: [10, 15], r: [10, 15], vol: 'voll' },
  kraft: { h: [4, 6], n: [6, 8], i: [8, 12], r: [8, 12], vol: 'voll' },
  abnehmen: { h: [8, 12], n: [8, 12], i: [12, 15], r: [12, 15], vol: 'ruhig', kombi: 'alle', cardio: { from: 45, min: 10, max: 25, days: 6 } },
  rekomp: { h: [6, 10], n: [8, 12], i: [10, 15], r: [10, 15], vol: 'mittel', kombi: 'klein', cardio: { from: 75, min: 10, max: 15, days: 3 } },
  fit: { h: [8, 12], n: [8, 12], i: [10, 15], r: [10, 15], vol: 'ruhig', cardio: { from: 45, min: 10, max: 15, days: 6 } },
  sport: { h: [6, 8], n: [8, 10], i: [10, 12], r: [10, 12], s: [3, 5], vol: 'mittel' },
};
const SIDE_CARDIO = { from: 60, min: 10, max: 10, days: 3 }; // Abnehmen oder Fitness nur als Nebenziel
const H_NEU = [8, 12];
export const GOAL_IDS = Object.keys(GOAL).filter((x) => x !== 'rekomp');
/** Zusammengerechnete Ziele. Das erste zaehlt am meisten, die anderen veraendern etwas daran */
export function profile({ goals, level, minutes }) {
  const has = (g) => goals.includes(g);
  const main = goals[0];
  const id = has('muskeln') && has('abnehmen') && (main === 'muskeln' || main === 'abnehmen') ? 'rekomp' : main;
  const G = GOAL[id];
  const cardio = G.cardio || (has('abnehmen') || has('fit') ? SIDE_CARDIO : null);
  return {
    ...G, id,
    vol: id === 'fit' && has('muskeln') ? 'mittel' : G.vol,
    cardio: cardio && minutes >= cardio.from ? cardio : null,
    jumps: has('sport') ? (main === 'sport' ? (minutes >= SHORT ? 3 : 0) : minutes >= 60 ? 2 : 0) : 0, // sonst braeuchten sie die halbe Zeit
    heavy: id === 'kraft' && level !== 'neu',
    top: id !== 'kraft' && has('kraft') && level !== 'neu', // Kraft als Nebenziel: nur die erste Uebung schwer
  };
}
// Uebungen, bei denen die Wiederholungen am Koerpergewicht haengen: [von, bis]
const REPS = {
  'klimmzuege-negativ': [3, 5], klimmzuege: [4, 8], 'klimmzuege-untergriff': [4, 8], 'klimmzuege-neutral': [4, 8],
  'klimmzuege-unterstuetzt': [6, 10], 'klimmzuege-band': [6, 10], 'dips-unterstuetzt': [6, 10], dips: [6, 10], 'dips-trizeps': [6, 10], 'nordic-curls': [3, 6], 'pistol-squat': [3, 6],
  'liegestuetze-pike': [5, 10], 'liegestuetze-handstand': [3, 6], 'liegestuetze-knie': [6, 12], 'liegestuetze-haende-erhoeht': [6, 12],
  'rudern-umgekehrt': [6, 12], 'kniebeuge-ohne-gewicht': [15, 25], beckenheben: [12, 20], 'beckenheben-band': [12, 20], 'seitschritte-band': [12, 20], 'beinheben-haengend': [6, 12], bauchroller: [6, 12],
};
// Gehaltene Uebungen: Sekunden je Satz
const HOLD = { plank: { neu: 30, geuebt: 45, profi: 60 }, seitstuetz: { neu: 20, geuebt: 30, profi: 45 }, 'hollow-hold': { neu: 15, geuebt: 25, profi: 40 }, 'barren-aushaengen': { neu: 20, geuebt: 30, profi: 45 }, 'kb-kopfueber-halten': { neu: 15, geuebt: 20, profi: 30 } };
// Hinweise, ohne die eine Uebung am Ort nicht klappt (Uebersetzung: SEED_TEXTS)
const HINT = {
  park: { 'face-pulls-stange': 'An einer niedrigen Stange. Je aufrechter du stehst, desto leichter.', 'rudern-umgekehrt': 'An einer niedrigen Stange. Je aufrechter du stehst, desto leichter.', 'liegestuetze-haende-erhoeht': 'Hände auf Bank oder Stange. Je höher, desto leichter.', 'face-pulls-band': 'Das Band auf Kopfhöhe um einen Pfosten legen.', 'latzug-band': 'Das Band um eine hohe Stange legen.', 'trizeps-band': 'Das Band um eine hohe Stange legen.' },
  sonst: { 'rudern-umgekehrt': 'Geht zu Hause unter einem stabilen Tisch.', 'liegestuetze-haende-erhoeht': 'Hände auf Tisch oder Sofa. Je höher, desto leichter.', 'face-pulls-band': 'Das Band auf Kopfhöhe befestigen, zum Beispiel mit einem Türanker.', 'latzug-band': 'Das Band über Kopfhöhe befestigen, zum Beispiel mit einem Türanker.', 'trizeps-band': 'Das Band über Kopfhöhe befestigen, zum Beispiel mit einem Türanker.' },
  alle: { 'pistol-squat': 'Halt dich fest, solange es noch schwer ist.', 'step-ups': 'Eine Treppenstufe oder ein stabiler Stuhl reicht.' },
};
const PACE = 'So zügig, dass du dich noch unterhalten kannst.';
const WADEN = [10, 15]; // Waden vertragen bei jedem Ziel mehr Wiederholungen
const KRAFT_NEU = [6, 10]; // Anfaenger steigern sich erst mit etwas leichteren Gewichten
const HEAVY = /knie|huefte|druck|schulter/; // schwer mit der Langhantel; Ziehen bleibt bei etwas mehr Wiederholungen
const ALONE = /beinbeuger|bizeps|trizeps/; // eingelenkige Uebungen, auch wenn sie im Workout vorn stehen
const MOST = { kreuzheben: 3 };                 // mehr Saetze ermueden dort mehr, als sie bringen

export const WARMUP = {
  studio: '5 min lockeres Cardio, bis du leicht schwitzt',
  home: '3–5 min Hampelmänner oder Laufen auf der Stelle, bis du leicht schwitzt',
};

// ---------- Umfang ----------
// VOL: So viele effektive Saetze pro Woche soll ein grosser Muskel bekommen, je nach Ziel und Erfahrung; ROOM mehr darf er
// (std / small wie TARGETS in muscles.js, small bekommt den Anteil SMALL davon, hoechstens small).
// session: Obergrenze je Muskel und Einheit. ex: Uebungen je Workout, max: Saetze je Art.
const VOL = {
  voll: { neu: 12, geuebt: 16, profi: 18 },
  mittel: { neu: 12, geuebt: 14, profi: 16 },
  ruhig: { neu: 10.5, geuebt: 12, profi: 14 },
};
const ROOM = 3, SMALL = 0.43, TOP = 19.5; // ab 20 gilt ein Muskel als ueberlastet
const LEVEL = {
  neu: { small: 9, session: 8, ex: 8, max: { h: 3, n: 3, i: 3, r: 2, s: 3 } },
  geuebt: { small: 11.5, session: 10, ex: 10, max: { h: 4, n: 3, i: 3, r: 3, s: 3 } },
  profi: { small: 11.5, session: 11, ex: 11, max: { h: 4, n: 4, i: 4, r: 3, s: 3 } },
};
// Schwerpunkt: Diese Muskeln gehen vor und bekommen etwas mehr, die uebrigen etwas weniger
const FOCUS = { alle: [], ober: ['brust', 'latissimus', 'schulter_seite', 'bizeps', 'trizeps'], po: ['gesaess', 'beinbeuger', 'quadrizeps'] };
const MORE = 2, LESS = 0.5, PREFER = 1.2;
// Wie wichtig ein Muskel bei der Auswahl ist; ohne Eintrag 1. Die kleinen arbeiten bei vielen Uebungen ohnehin mit
const WEIGHT = {
  schulter_vorne: 0.3, schulter_seite: 0.85, schulter_hinten: 0.7, bizeps: 0.7, trizeps: 0.7, unterarme: 0.05, trapez: 0.4, waden: 0.6,
  beinbeuger: 1.25, bauch_oben: 0.45, bauch_unten: 0.35, seitl_bauch: 0.4, unterer_ruecken: 0.45, adduktoren: 0.2,
};
const SLACK = 3; // um so viele Minuten darf ein Workout laenger werden als gewuenscht
const FIRST = { std: 4, small: 2 }; // die ersten Saetze der Woche bringen einem Muskel am meisten: Bis hierhin geht er vor

const CORE = new Set(['bauch_oben', 'bauch_unten', 'seitl_bauch']);
const PRESS = new Set(['brust', 'schulter_vorne']), DRAW = new Set(['latissimus', 'trapez', 'schulter_hinten']);
const isPlyo = (id) => EX.get(id).category === 'plyometrie';
/** Bekommt die Uebung im Workout einen Aufwaermsatz? (wie presetWarmup in lib/workout.js) */
const hasWarmup = (id) => {
  const e = EX.get(id);
  return e.category === 'kraft' && (e.tracking === 'gewicht_wdh' || e.tracking === 'zusatzgewicht_wdh') && !e.primary.every((m) => CORE.has(m));
};
const tier = (m) => MUSCLE[m].tier;

/** Uebungen je Bewegung, die zu Ausstattung, Erfahrung und Koerper passen, die beste zuerst -> { bewegung: [ids] } */
function listsFor({ level, sex, extras, focus, gear: places }, gear, heavy) {
  const home = gear === 'homegym';
  if (!home && places.includes('homegym')) extras = extras.filter((x) => x === 'band'); // Bank und Klimmzugstange stehen dann im Homegym, nicht am anderen Ort; das Band kommt mit
  const bare = home && gearKind(gear, extras) === 'koerper';
  const listOf = (p = {}) => (heavy && p.kraft) || p[level] || (level === 'profi' && p.geuebt) || p.alle;
  const pool = home ? HOMEGYM : Object.assign({}, POOL[gear], ...extras.map((x) => (EXTRA[gear] || {})[x]));
  const easy = sex === 'w' && level !== 'profi' ? EASY[gear] || EASY.sonst : {};
  const lists = {};
  const band = !home && gear !== 'studio' && extras.includes('band');
  const help = gear !== 'studio' && canDo('klimmzuege-band', gear === 'park' ? [...extras, 'stange'] : extras); // Klimmzuege mit Band statt nur ablassen: So kommen genug Wiederholungen zusammen
  for (const move in pool) {
    let list = listOf(pool[move]);
    if (band && BAND[move]) { const own = list || [], at = bandAt(move, gear, level, own); list = [...own.slice(0, at), ...listOf(BAND[move]), ...own.slice(at)]; }
    if (list && home) list = list.filter((id) => canDo(id, extras));
    // Kaum etwas da, z. B. nur eine Kettlebell: der Plan ohne Geraete, davor, was damit geht
    if (bare) list = [...new Set([...(list || []).filter((id) => NEEDS[id]), ...(listOf(POOL.koerper[move]) || [])])];
    if (list && (move !== 'po' || focus === 'po')) lists[move] = list.map((id) => easy[id] || id).map((id) => (help && id === 'klimmzuege-negativ' ? 'klimmzuege-band' : id));
  }
  return lists;
}
/** ... als Auswahl -> pick(bewegung, variante, schon benutzt) */
function picker(a, gear, heavy) {
  const lists = listsFor(a, gear, heavy);
  return (move, n, used) => {
    const list = lists[move] || [];
    for (let i = 0; i < list.length; i++) {
      const id = list[(n + i) % list.length];
      if (!used.has(id)) return id;
    }
    return null; // alles schon im Workout: der Platz entfaellt
  };
}

/** Plaetze eines Workouts (W) */
const slotsOf = (code) => W[code].split(' ').map((s, pos) => { const [kind, move, n] = s.split('.'); return { kind, move, n: Number(n), pos: kind === 'r' ? pos + 100 : pos }; });

const BOTH = 0.3, TURNS = 0.05; // was es wert ist, wenn Workouts fuer dieselbe Koerperhaelfte verschiedene Orte haben und sich die Orte abwechseln
/**
 * Welches Workout wo? -> je Workout ein Eintrag aus a.gear, jeder gleich oft (was uebrig bleibt, bekommen die ersten). Jeder Ort bekommt
 * die Workouts, fuer die es dort genug Uebungen gibt, und Ober- wie Unterkoerper moeglichst auch einmal die bessere Ausstattung.
 */
function assign(list, a, heavy) {
  const { gear } = a, n = list.length;
  if (gear.length === 1) return list.map(() => gear[0]);
  const VALUE = { h: 3, n: 2, i: 1, r: 0 };
  const fit = gear.map((g) => {
    const pick = picker(a, g, heavy);
    return list.map(([code]) => {
      const used = new Set();
      let got = 0, all = 0;
      for (const { kind, move, n: v } of slotsOf(code)) {
        if (move === 'po' && a.focus !== 'po') continue;
        const id = pick(move, v, used);
        all += VALUE[kind];
        if (id) { got += VALUE[kind]; used.add(id); }
      }
      return got / all;
    });
  });
  const left = gear.map((_, i) => Math.floor(n / gear.length) + (i < n % gear.length ? 1 : 0));
  const now = [];
  let best = null;
  const next = (score) => {
    const k = now.length;
    if (k === n) { if (!best || score > best.score + 1e-9) best = { score, way: [...now] }; return; }
    gear.forEach((_, i) => {
      if (!left[i]) return;
      const same = list.reduce((sum, [, [, part]], j) => sum + (j < k && part === list[k][1][1] && now[j] !== i ? BOTH : 0), 0);
      left[i]--; now.push(i);
      next(score + fit[i][k] + same + (k && now[k - 1] !== i ? TURNS : 0));
      left[i]++; now.pop();
    });
  };
  next(0);
  return best.way.map((i) => gear[i]);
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
const minutesOf = (items, short, work = MINUTES.work) => (short ? MINUTES.warmupShort : MINUTES.warmupBlock) + (items.some((it) => it.kind === 's') ? MINUTES.plyoBlock : 0)
  + ordered(items).reduce((a, it) => a + (it.kind === 's' ? 0 : it.sets * work + (it.warm ? MINUTES.warmup : 0)), 0);

/** Sprung oder Wurf zu Beginn (Ziel „Besser im Sport werden“), hoechstens max-mal pro Woche und nie am Zug-Tag */
function jumps(codes, max) {
  let legs = 0, count = 0;
  return codes.map((c) => {
    if (count >= max) return null;
    const leg = /^(voll|unter|bein|glied)/.test(c);
    if (!leg && !/^(oberA|pushA|torsoA)$/.test(c)) return null;
    if (leg && legs === 2 && !/^voll/.test(c)) return null; // sonst kommt das Gesaess nicht zur Ruhe
    count++;
    return leg ? [['sprungU', 0], ['sprungW', 0], ['sprungU', 1]][legs++] : ['sprungO', 0];
  });
}

/** Fuellt alle Workouts der Woche zusammen, damit sich die Saetze je Muskel ausgleichen -> je Workout die Uebungen. where: assign() */
function fill({ list, session, top = 1.8 }, where, a, P, minutes, work) {
  const { level, days, focus } = a;
  const codes = list.map(([code]) => code);
  const L = { ...LEVEL[level], session: Math.min(session || 99, LEVEL[level].session) };
  const picks = Object.fromEntries(a.gear.map((g) => [g, picker(a, g, P.heavy)]));
  const jump = jumps(codes, P.jumps);
  const inFocus = new Set(FOCUS[focus]);
  const goalOf = {}, limitOf = {};
  for (const m in MUSCLE) {
    const std = VOL[P.vol][level] + (inFocus.has(m) ? MORE : focus === 'alle' ? 0 : -LESS);
    const small = tier(m) === 'small';
    goalOf[m] = small ? std * SMALL : std;
    limitOf[m] = small ? L.small : Math.min(TOP, std + ROOM);
  }
  const weight = (m) => (WEIGHT[m] ?? 1) * (inFocus.has(m) ? PREFER : 1);
  const vol = {}; // effektive Saetze pro Woche
  const plan = codes.map((code, d) => ({
    slots: slotsOf(code), gear: where[d], pick: picks[where[d]],
    items: [], used: new Set(), load: {},
    freq: d < days - codes.length ? 2 : 1, // mehr Tage als Workouts: Die ersten kommen zweimal dran
  }));
  const parts = (id) => { const e = EX.get(id); return isPlyo(id) ? [] : [...e.primary.map((m) => [m, 1]), ...e.secondary.filter((m) => !e.primary.includes(m)).map((m) => [m, 0.5])]; };
  const fits = (w, id, n, more = 0) => parts(id).every(([m, c]) => (vol[m] || 0) + c * n * w.freq <= (tier(m) === 'small' ? Math.max(limitOf[m], more) : limitOf[m]) && (w.load[m] || 0) + c * n <= L.session);
  // Verhaeltnisse der Woche, gezaehlt wie in lib/balance.js: Druck gegen Zug, vordere gegen hintere Schulter, oben gegen unten
  const sum = { push: 0, pull: 0, upper: 0, lower: 0 };
  const share = (id) => {
    const own = EX.get(id).primary;
    const push = own.some((m) => PRESS.has(m)), pull = own.some((m) => DRAW.has(m));
    const by = (r) => own.filter((m) => MUSCLE[m].region === r).length / own.length;
    return isPlyo(id) ? {} : { push: push && !pull ? 1 : 0, pull: pull && !push ? 1 : 0, upper: by('upper'), lower: by('lower') };
  };
  /** Kippt ein Verhaeltnis, wenn n Saetze dazukommen? */
  const tips = (w, id, n) => {
    const s = share(id), k = n * w.freq, after = (x) => sum[x] + (s[x] || 0) * k;
    const front = parts(id).reduce((x, [m, c]) => x + (m === 'schulter_vorne' ? c * k : 0), 0);
    return (s.push && after('push') > 1.3 * sum.pull + 2) || (front && (vol.schulter_vorne || 0) + front > 1.9 * (vol.schulter_hinten || 0) + 1)
      || (s.upper && after('upper') > top * sum.lower + 4) || (s.lower && after('lower') > 1.8 * sum.upper + 4);
  };
  const book = (w, id, n) => {
    const s = share(id);
    for (const x in s) sum[x] += s[x] * n * w.freq;
    parts(id).forEach(([m, c]) => { vol[m] = (vol[m] || 0) + c * n * w.freq; w.load[m] = (w.load[m] || 0) + c * n; });
    if (isPlyo(id)) EX.get(id).primary.forEach((m) => { w.load[m] = (w.load[m] || 0) + n / 2; }); // zaehlt nicht als Wochensatz, ermuedet aber
  };
  const add = (w, slot, id, n) => { w.items.push({ ...slot, id, sets: n }); w.used.add(id); book(w, id, n); };
  /** Nutzen von n weiteren Saetzen: hoch, wo in der Woche noch viel fehlt und heute noch wenig war */
  const worth = (w, id, n) => {
    if (!EX.get(id).primary.some((m) => (vol[m] || 0) < goalOf[m])) return 0;
    return parts(id).reduce((a, [m, c]) => {
      const need = Math.max(0, 1 - ((vol[m] || 0) + c * n * w.freq * 0.5) / goalOf[m]);
      const first = (vol[m] || 0) < FIRST[tier(m)] ? 2 : 1;
      return a + weight(m) * c * n * need * first * (1 - 0.5 * (w.load[m] || 0) / L.session);
    }, 0);
  };
  const time = (w, extra) => minutesOf(extra ? [...w.items, extra] : w.items, a.minutes < SHORT, work);

  // 1. Sprung und Hauptuebungen
  const base = level !== 'neu' && minutes > 45 ? 3 : 2;
  plan.forEach((w, d) => {
    const s = jump[d] && w.pick(jump[d][0], jump[d][1], w.used);
    if (s) add(w, { kind: 's', move: 'sprung', pos: -1 }, s, 3);
  });
  for (let k = 0; k < 3; k++) for (const w of plan) { // reihum, damit kein Workout den anderen die Saetze wegnimmt
    const slot = w.slots.filter((x) => x.kind === 'h')[k];
    const id = slot && w.pick(slot.move, slot.n, w.used);
    if (!id) continue;
    const n = [base, 2].find((x) => fits(w, id, x) && time(w, { ...slot, id, sets: x }) <= minutes + SLACK);
    if (n) add(w, slot, id, n);
  }
  // 2. Immer das Naechstbeste: eine weitere Uebung mit zwei Saetzen oder ein Satz mehr
  for (;;) {
    let best = null;
    const test = (w, id, n, extra, run) => {
      const cost = time(w, extra) + (extra ? 0 : work) - time(w);
      if (time(w) + cost > minutes + SLACK || !fits(w, id, n) || tips(w, id, n)) return;
      const score = (worth(w, id, n) / cost) * (extra ? 1.25 : 1); // Abwechslung vor noch einem Satz
      if (score > 1e-6 && (!best || score > best.score + 1e-9)) best = { score, run };
    };
    for (const w of plan) {
      if (w.items.length < L.ex) for (const slot of w.slots) {
        if (w.items.some((it) => it.pos === slot.pos)) continue;
        const id = w.pick(slot.move, slot.n, w.used);
        if (id) test(w, id, 2, { ...slot, id, sets: 2 }, () => add(w, slot, id, 2));
      }
      for (const it of w.items) {
        const heavy = P.heavy && it.kind === 'h' && HEAVY.test(it.move);
        const max = heavy || (it.move === 'rudern' && gearKind(w.gear, a.extras) === 'koerper') ? 5 : L.max[it.kind]; // zu Hause gibt es fuers Ziehen sonst nichts
        if (it.kind !== 's' && it.sets < Math.min(max, MOST[it.id] || 9)) test(w, it.id, 1, null, () => { it.sets++; book(w, it.id, 1); });
      }
    }
    if (!best) break;
    best.run();
  }
  // 3. Zwei Uebungen sind noch kein Workout: dazu, was sonst hineinpasst, meist der Bauch (kleine Muskeln duerfen dafuer auch bei Anfaengern bis 10)
  if (minutes > SHORT) for (const w of plan) for (const slot of w.slots) {
    if (w.items.length > 2) break;
    const id = !w.items.some((it) => it.pos === slot.pos) && w.pick(slot.move, slot.n, w.used);
    if (id && fits(w, id, 2, 10) && time(w, { ...slot, id, sets: 2 }) <= minutes + SLACK) add(w, slot, id, 2);
  }
  // Ist fuer nichts mehr Platz, teilt sich eine lange Uebung: Dips 4 -> Dips 2 und Liegestuetze 2
  if (minutes > SHORT) for (const w of plan) {
    if (w.items.length !== 2) continue;
    for (const it of w.items.filter((x) => x.sets > 3)) {
      const id = w.pick(it.move, it.n + 1, w.used);
      if (!id) continue;
      it.sets -= 2;
      book(w, it.id, -2);
      add(w, { kind: 'n', move: it.move, n: it.n, pos: it.pos + 0.5 }, id, 2);
      break;
    }
  }
  return plan.map((w) => ordered(w.items));
}

/** Vorgabe einer Uebung: Wiederholungen oder Sekunden. gear: womit man dieses Workout macht, first: erste Uebung des Workouts */
function targetFor({ id, kind, move }, gear, level, P, first) {
  if (HOLD[id]) return { repsMin: null, repsMax: null, seconds: HOLD[id][level] };
  const [repsMin, repsMax] = repsFor({ id, kind, move }, gear, level, P, first);
  return { repsMin, repsMax };
}
function repsFor({ id, kind, move }, gear, level, P, first) {
  if (kind === 's') return id === 'pogo-jumps' ? [8, 12] : id === 'kettlebell-swings' ? [10, 15] : GOAL.sport.s;
  if (REPS[id]) return REPS[id];
  if (move === 'waden') return WADEN;
  // Ohne Gewicht wird nur ueber Wiederholungen gesteigert, da braucht der Bereich mehr Platz nach oben
  if (EX.get(id).tracking === 'wdh' || BARE.includes(gear)) return P.id === 'kraft' ? [6, 12] : [8, 15];
  if (kind === 'h' && ALONE.test(move)) return P.i;
  if (kind === 'h') {
    if (level === 'neu') return P.id === 'kraft' ? KRAFT_NEU : H_NEU;
    if ((P.heavy && HEAVY.test(move)) || (P.top && first)) return gear === 'studio' || EX.get(id).equipment === 'langhantel' ? GOAL.kraft.h : KRAFT_NEU; // Kurzhanteln werden selten schwer genug
    if (P.heavy) return P.n;
  }
  return P[kind];
}

/** Supersaetze: immer zwei nebeneinander, die verschiedene Muskeln trainieren; die beiden ersten Uebungen bleiben allein */
function pairUp(items, kinds, how) {
  let g = 0;
  const ok = (i) => how === 'alle' || 'ir'.includes(kinds[i]);
  for (let i = 2; i + 1 < items.length; i++) {
    const a = EX.get(items[i].exerciseId).primary, b = EX.get(items[i + 1].exerciseId).primary;
    if (!ok(i) || !ok(i + 1) || a.some((m) => b.includes(m))) continue;
    items[i].supersetGroup = items[i + 1].supersetGroup = 'ABCDEF'[g++];
    i++;
  }
}

/** Dauer der fertigen Vorlage ohne Ausdauer, gerechnet wie in lib/estimate.js */
const length = (items, short) => (short ? MINUTES.warmupShort : MINUTES.warmupBlock) + (items.some((it) => isPlyo(it.exerciseId)) ? MINUTES.plyoBlock : 0)
  + items.reduce((sum, it) => sum + (isPlyo(it.exerciseId) ? 0 : it.sets * (it.supersetGroup ? MINUTES.superset : MINUTES.work) + (hasWarmup(it.exerciseId) && it.warmup !== false ? MINUTES.warmup : 0)), 0);

/** An welchen Workouts gibt es Ausdauer? Bei wenigen Tagen lieber dort, wo die Beine frei hatten */
function cardioDays(codes, max) {
  const order = codes.map((c, i) => i).sort((x, y) => /^(unter|bein|glied)/.test(codes[x]) - /^(unter|bein|glied)/.test(codes[y]) || x - y);
  return new Set(order.slice(0, max));
}

/** Hanteln oder Studio an einem Teil der Tage bringen genug Abwechslung fuer HOME und ANY. gear: Liste aus gearKind() */
const suits = (need, gear) => !need || (need === HOME || need === ANY ? gear.some((g) => need.includes(g)) : gear.every((g) => need.includes(g)));
/** Aufteilungen, die zu den Antworten passen, die empfohlene zuerst -> [{ id, list }] */
export const splitsFor = (a) => SPLITS[a.days].filter((s) => suits(s.gear, a.gear.map((g) => gearKind(g, a.extras))) && (!s.level || s.level.includes(a.level))
  && (!s.focus || s.focus === a.focus) && !(s.noJump && a.goals.includes('sport')));

/**
 * Antworten mit den Vorgaben auffuellen; Unbekanntes faellt weg. gear: eins (Text) oder mehrere (Liste), danach immer eine Liste.
 * left: was davon keinen Platz hat, weil es weniger Workouts pro Woche sind
 */
export function cleanAnswers(answers = {}) {
  const known = { sex: ['m', 'w'], level: LEVEL_IDS, days: [1, 2, 3, 4, 5, 6] };
  const a = { ...DEFAULT_ANSWERS };
  for (const k in known) if (known[k].includes(answers[k])) a[k] = answers[k];
  const goals = (answers.goals || []).filter((g) => GOAL_IDS.includes(g));
  if (goals.length) a.goals = goals;
  const gear = GEAR_IDS.filter((g) => [].concat(answers.gear || []).includes(g));
  if (gear.length) a.gear = gear.slice(0, a.days);
  a.left = gear.slice(a.days);
  a.extras = (answers.extras || []).filter((x) => a.gear.some((g) => (EXTRA_IDS[g] || []).includes(x)));
  a.focus = FOCUS_IDS.includes(answers.focus) ? answers.focus : FOCUS_IDS[0];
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
  const a = cleanAnswers(answers), P = profile(a);
  const split = splitsFor(a).find((s) => s.id === a.split);
  const codes = split.list.map(([code]) => code);
  const where = assign(split.list, a, P.heavy);
  const short = a.minutes < SHORT;
  const run = P.cardio ? cardioDays(codes, P.cardio.days) : new Set();
  const least = P.cardio ? (P.id === 'abnehmen' && a.minutes >= 60 ? 15 : P.cardio.min) : 0;
  const compose = (list, d) => {
    const first = list.findIndex((it) => it.kind === 'h');
    const items = list.map((it, i) => ({
      exerciseId: it.id, sets: it.sets, ...targetFor(it, where[d], a.level, P, i === first), supersetGroup: null, note: hintFor(it.id, where[d]), startKg: null,
      ...(hasWarmup(it.id) && !it.warm ? { warmup: false } : {}), // lib/workout.js, sessionItem
    }));
    if (P.kombi) pairUp(items, list.map((it) => it.kind), P.kombi);
    return items;
  };
  // Supersaetze sparen Zeit, aber wie viele zusammenfinden, zeigt sich erst am fertigen Workout. Darum erst mit der kuerzeren Zeit fuellen
  let all;
  for (const work of P.kombi === 'alle' ? [2.4, 2.6, 2.8, MINUTES.work] : [MINUTES.work]) {
    all = fill(split, where, a, P, a.minutes - least, work).map(compose);
    if (all.every((items) => length(items, short) <= a.minutes - least + SLACK)) break;
  }
  return split.list.map(([code, [name, mobility], letter], order) => {
    const items = all[order], gear = where[order];
    if (run.has(order)) {
      const left = Math.floor((a.minutes - length(items, short)) / 5) * 5;
      const ways = cardioOf(gear, a);
      items.push({ exerciseId: ways[order % ways.length], sets: 1, repsMin: null, repsMax: null, seconds: 60 * Math.max(least, Math.min(P.cardio.max, left)), supersetGroup: null, note: PACE, startKg: null });
    }
    return {
      id: `${START_PREFIX}${code}${tag}`, name: [name, letter, a.gear.length > 1 ? PLACE[gear] : ''].filter(Boolean).join(' '), builtIn: true, order,
      note: '', warmup: gear === 'studio' || machinesOf(gear, a.extras).length ? WARMUP.studio : WARMUP.home, mobility: short ? '' : mobility, items,
    };
  });
}
export const hintFor = (id, gear) => (gear === 'studio' ? '' : HINT.alle[id] || (HINT[gear] || HINT.sonst)[id] || '');

// ---------- Training fuer zuhause (lib/home-workout.js) ----------
/** Je Bewegung, was zu Hause mit diesen Geraeten (EXTRA_IDS.homegym) geht, das Beste zuerst. Ohne Geraete bleibt der eigene Koerper */
export const homeMoves = ({ level, sex, extras }) => listsFor({ level, sex, extras, focus: 'po', gear: ['homegym'] }, 'homegym', false);
/** Alles fuer zu Hause zum Tauschen, auch was bei anderer Erfahrung steht. Anfaenger bekommen nichts Schwereres -> Set der IDs */
export function homeAll({ level, extras }) {
  const levels = level === 'neu' ? ['neu', 'alle'] : ['neu', 'geuebt', 'profi', 'alle'];
  return new Set([HOMEGYM, POOL.koerper].flatMap((pool) => Object.keys(pool).filter((m) => !m.startsWith('sprung')).flatMap((m) => levels.flatMap((l) => pool[m][l] || [])))
    .filter((id) => canDo(id, extras)));
}
/** Vorgabe zu Hause: Wiederholungen oder Sekunden. kind wie in W */
export const homeTarget = (id, move, kind, level) => targetFor({ id, kind, move }, NEEDS[id] ? 'homegym' : 'koerper', level, { ...GOAL.muskeln, id: 'muskeln' }, false);
