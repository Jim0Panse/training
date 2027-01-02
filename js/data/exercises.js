// Vorgespeicherte Uebungen. Werden beim allerersten Start in die Datenbank geschrieben und danach
// nie wieder ueberschrieben (Nutzer-Aenderungen bleiben erhalten). Neue Eintraege erreichen bestehende
// Installationen ueber SEED_VERSION in db.js (fehlende IDs werden ergaenzt, RENAMED umbenannt).

import { $t } from '../lib/i18n.js';

export const CATEGORIES = { kraft: $t('Kraft'), plyometrie: $t('Plyometrie'), stretching: $t('Stretching'), cardio: $t('Cardio') };
export const EQUIPMENT = {
  langhantel: $t('Langhantel'), kurzhantel: $t('Kurzhantel'), maschine: $t('Maschine'),
  kabel: $t('Kabel'), kettlebell: $t('Kettlebell'), landmine: $t('Landmine'), band: $t('Widerstandsband'),
  koerpergewicht: $t('Körpergewicht##Equipment'), sonstiges: $t('Sonstiges'),
};
export const TRACKING = {
  gewicht_wdh: $t('Gewicht + Wdh.'),
  zusatzgewicht_wdh: $t('Zusatzgewicht + Wdh.'),
  wdh: $t('Nur Wiederholungen'),
  zeit: $t('Zeit'),
  distanz_zeit: $t('Distanz + Zeit'),
};
export const DEFAULT_INCREMENT = { langhantel: 2.5, kurzhantel: 2, maschine: 2.5, kabel: 2.5, kettlebell: 4, landmine: 2.5, band: 2.5, koerpergewicht: 2.5, sonstiges: 2.5 };

/** Erfassungsarten einer Kategorie: Plyometrie immer mit Gewicht oder Zusatzgewicht */
export const trackingAllowed = (category, tracking) => category !== 'plyometrie' || tracking === 'gewicht_wdh' || tracking === 'zusatzgewicht_wdh';

/** Erfassungsart-Vorschlag aus Kategorie + Equipment (im Formular aenderbar). */
export function suggestTracking(category, equipment) {
  if (category === 'cardio') return 'distanz_zeit';
  if (category === 'stretching') return 'zeit';
  if (equipment === 'koerpergewicht') return 'zusatzgewicht_wdh';
  return 'gewicht_wdh';
}

function ex(id, name, primary, secondary, equipment, tracking = 'gewicht_wdh', category = 'kraft', incrementKg) {
  return {
    id, name, builtIn: true,
    primary, secondary,
    equipment, category, tracking,
    incrementKg: incrementKg ?? DEFAULT_INCREMENT[equipment],
    note: '', archived: false,
  };
}

/**
 * Dehn- und Lockerungsuebung. effect: was sie bewirkt (Detailseite), aka: anderer Name,
 * ueber den sie die Suche auch findet. Muskeln = gedehnt bzw. bewegt,
 * sie zaehlen weder fuer Wochen-Saetze noch fuer die Erholung. Der Hueftbeuger hat keine eigene
 * Muskelgruppe und laeuft unter Quadrizeps (der gerade Oberschenkelmuskel beugt auch die Huefte).
 */
function stretch(id, name, aka, primary, secondary, tracking, effect, equipment = 'koerpergewicht') {
  return { ...ex(id, name, primary, secondary, equipment, tracking, 'stretching'), aka, effect };
}

/** Zusaetzliche Suchbegriffe (englischer Name): findet nur die Suche, die Detailseite zeigt sie nicht */
const withAka = (aka, exercise) => ({ ...exercise, aka });

/**
 * Seed-Version 4: Nr. 1-30 aus der Tabelle „SlothyCoach Übungsdatenbank“, soweit sie noch fehlten.
 * Muskeln nach EMG-Studien und Trainingsliteratur, gezaehlt wie bei den verwandten Uebungen unten:
 * - Schraeg nach oben gedrueckt = vordere Schulter als Hauptmuskel, flach oder negativ als Nebenmuskel.
 * - Klimmzug im Untergriff: Bizeps deutlich aktiver als im Obergriff (Youdas et al. 2010), darum Hauptmuskel.
 *   Beim Latzug aendert der Griff wenig (Lusk et al. 2010), dort bleibt er Nebenmuskel.
 * - Bodendruecken: der kurze Weg nimmt der Brust die Dehnung, der Trizeps arbeitet gleichauf mit.
 * - Multipresse zaehlt als Maschine.
 * - Unterstuetzte Uebungen: nur Wiederholungen. Als Gewicht erfasst waere mehr Hilfe ein Rekord.
 */
const ASSIST_NOTE = 'Je weniger Unterstützung (kg) du an der Maschine einstellst, desto schwerer ist die Übung.';
const SEED_4 = [
  withAka('Decline Barbell Bench Press', ex('negativbank-lh', 'Negativbankdrücken', ['brust'], ['trizeps', 'schulter_vorne'], 'langhantel')),
  withAka('Dumbbell Floor Press', ex('bodendruecken-kh', 'Bodendrücken (Kurzhantel)', ['brust', 'trizeps'], ['schulter_vorne'], 'kurzhantel')),
  withAka('Machine Chest Press', ex('brustpresse', 'Brustpresse', ['brust'], ['schulter_vorne', 'trizeps'], 'maschine')),
  withAka('Incline Machine Press', ex('brustpresse-schraeg', 'Schräge Brustpresse', ['brust', 'schulter_vorne'], ['trizeps'], 'maschine')),
  withAka('Smith Machine Bench Press', ex('bankdruecken-multipresse', 'Bankdrücken (Multipresse)', ['brust'], ['schulter_vorne', 'trizeps'], 'maschine')),
  withAka('Smith Machine Incline Press', ex('schraegbank-multipresse', 'Schrägbankdrücken (Multipresse)', ['brust', 'schulter_vorne'], ['trizeps'], 'maschine')),
  withAka('Dumbbell Fly', ex('fliegende-kh', 'Fliegende (Kurzhantel)', ['brust'], ['schulter_vorne'], 'kurzhantel')),
  withAka('Incline Dumbbell Fly', ex('fliegende-schraeg-kh', 'Schräge Fliegende (Kurzhantel)', ['brust'], ['schulter_vorne'], 'kurzhantel')),
  withAka('High-to-Low Cable Fly', ex('kabel-flys-oben-unten', 'Fliegende am Kabelzug (von oben nach unten)', ['brust'], ['schulter_vorne'], 'kabel')),
  withAka('Low-to-High Cable Fly', ex('kabel-flys-unten-oben', 'Fliegende am Kabelzug (von unten nach oben)', ['brust'], ['schulter_vorne'], 'kabel')),
  withAka('Incline Push-up', ex('liegestuetze-haende-erhoeht', 'Liegestütze mit erhöhten Händen', ['brust'], ['trizeps', 'schulter_vorne', 'bauch_oben', 'bauch_unten'], 'koerpergewicht', 'wdh')),
  withAka('Decline Push-up', ex('liegestuetze-fuesse-erhoeht', 'Liegestütze mit erhöhten Füßen', ['brust'], ['schulter_vorne', 'trizeps', 'bauch_oben', 'bauch_unten'], 'koerpergewicht', 'wdh')),
  withAka('Knee Push-up', ex('liegestuetze-knie', 'Liegestütze auf den Knien', ['brust'], ['trizeps', 'schulter_vorne'], 'koerpergewicht', 'wdh')),
  withAka('Assisted Dip', { ...ex('dips-unterstuetzt', 'Unterstützte Dips', ['brust', 'trizeps'], ['schulter_vorne'], 'maschine', 'wdh'), note: ASSIST_NOTE }),
  withAka('Chin-up', ex('klimmzuege-untergriff', 'Klimmzüge (Untergriff)', ['latissimus', 'bizeps'], ['trapez', 'schulter_hinten', 'unterarme'], 'koerpergewicht', 'zusatzgewicht_wdh')),
  withAka('Neutral-Grip Pull-up', ex('klimmzuege-neutral', 'Klimmzüge (neutraler Griff)', ['latissimus'], ['bizeps', 'trapez', 'schulter_hinten', 'unterarme'], 'koerpergewicht', 'zusatzgewicht_wdh')),
  withAka('Assisted Pull-up', { ...ex('klimmzuege-unterstuetzt', 'Unterstützte Klimmzüge', ['latissimus'], ['bizeps', 'trapez', 'schulter_hinten', 'unterarme'], 'maschine', 'wdh'), note: ASSIST_NOTE }),
  withAka('Negative Pull-up', ex('klimmzuege-negativ', 'Negative Klimmzüge', ['latissimus'], ['bizeps', 'trapez', 'schulter_hinten', 'unterarme'], 'koerpergewicht', 'wdh')),
  withAka('Close-Grip Lat Pulldown', ex('latzug-eng', 'Latzug (enger Griff)', ['latissimus'], ['bizeps', 'trapez'], 'kabel')),
  withAka('Reverse-Grip Lat Pulldown', ex('latzug-untergriff', 'Latzug (Untergriff)', ['latissimus'], ['bizeps', 'trapez'], 'kabel')),
];

/**
 * Seed-Version 5: Nr. 31-60 aus derselben Tabelle, soweit sie noch fehlten.
 * - Rudern frei vorgebeugt = unterer Ruecken als Nebenmuskel; gestuetzt, an der Maschine oder umgekehrt nicht
 *   (Fenwick et al. 2009: umgekehrtes Rudern belastet ihn am wenigsten).
 * - Ueberzug mit Kurzhantel: in Studien arbeitet die Brust mindestens so stark wie der Latissimus, darum beide Hauptmuskel.
 *   Am Kabel mit gestreckten Armen ist es klar der Latissimus, der Trizeps hilft.
 * - Druecken ueber Kopf wie beim Schulterdruecken mit Kurzhanteln, Push Press mit Beinschwung (Quadrizeps).
 */
const SEED_5 = [
  withAka('Single-Arm Lat Pulldown', ex('latzug-einarmig', 'Einarmiger Latzug', ['latissimus'], ['bizeps', 'trapez'], 'kabel')),
  withAka('Straight-Arm Pulldown', ex('ueberzug-kabel', 'Überzug am Kabelzug', ['latissimus'], ['trizeps', 'schulter_hinten'], 'kabel')),
  withAka('Dumbbell Pullover', ex('ueberzug-kh', 'Überzug (Kurzhantel)', ['latissimus', 'brust'], ['trizeps'], 'kurzhantel')),
  withAka('Pendlay Row', ex('pendlay-rudern', 'Pendlay-Rudern', ['latissimus', 'trapez'], ['schulter_hinten', 'bizeps', 'unterer_ruecken'], 'langhantel')),
  withAka('Underhand Barbell Row, vorgebeugtes Rudern im Untergriff', ex('langhantelrudern-untergriff', 'Langhantelrudern (Untergriff)', ['latissimus', 'trapez'], ['bizeps', 'schulter_hinten', 'unterer_ruecken'], 'langhantel')),
  withAka('Chest-Supported Row', ex('rudern-brustgestuetzt', 'Brustgestütztes Rudern (Kurzhantel)', ['latissimus', 'trapez'], ['schulter_hinten', 'bizeps'], 'kurzhantel')),
  withAka('T-Bar Row', ex('t-bar-rudern', 'T-Bar-Rudern', ['latissimus', 'trapez'], ['schulter_hinten', 'bizeps', 'unterer_ruecken'], 'maschine')),
  withAka('Single-Arm Cable Row', ex('kabelrudern-einarmig', 'Einarmiges Kabelrudern', ['latissimus'], ['trapez', 'schulter_hinten', 'bizeps'], 'kabel')),
  withAka('Machine Row', ex('rudern-maschine', 'Rudern an der Maschine', ['latissimus', 'trapez'], ['schulter_hinten', 'bizeps'], 'maschine')),
  withAka('Meadows Row', ex('meadows-rudern', 'Meadows-Rudern', ['latissimus'], ['trapez', 'schulter_hinten', 'bizeps'], 'landmine')),
  withAka('Inverted Row', ex('rudern-umgekehrt', 'Umgekehrtes Rudern', ['latissimus', 'trapez'], ['schulter_hinten', 'bizeps'], 'koerpergewicht', 'wdh')),
  withAka('Barbell Shrug, Schulterheben', ex('shrugs-lh', 'Schulterheben (Langhantel)', ['trapez'], ['unterarme'], 'langhantel')),
  withAka('Superman', ex('superman', 'Superman', ['unterer_ruecken'], ['gesaess', 'beinbeuger'], 'koerpergewicht', 'wdh')),
  withAka('Rack Pull', ex('kreuzheben-ablage', 'Kreuzheben ab Ablage', ['unterer_ruecken', 'gesaess'], ['trapez', 'beinbeuger', 'unterarme'], 'langhantel')),
  withAka('Overhead Press, Military Press', ex('schulterdruecken-lh', 'Schulterdrücken stehend (Langhantel)', ['schulter_vorne'], ['schulter_seite', 'trizeps'], 'langhantel')),
  withAka('Arnold Press', ex('arnold-press', 'Arnold-Drücken', ['schulter_vorne'], ['schulter_seite', 'trizeps'], 'kurzhantel')),
  withAka('Machine Shoulder Press', ex('schulterpresse', 'Schulterpresse', ['schulter_vorne'], ['schulter_seite', 'trizeps'], 'maschine')),
  withAka('Smith Machine Shoulder Press', ex('schulterdruecken-multipresse', 'Schulterdrücken (Multipresse)', ['schulter_vorne'], ['schulter_seite', 'trizeps'], 'maschine')),
  withAka('Barbell Push Press, Schwungdrücken', ex('push-press-lh', 'Schwungdrücken (Langhantel)', ['schulter_vorne'], ['schulter_seite', 'trizeps', 'quadrizeps'], 'langhantel')),
  withAka('Landmine Press', ex('landmine-press', 'Landmine-Drücken', ['schulter_vorne'], ['brust', 'trizeps'], 'landmine')),
  withAka('Pike Push-up', ex('liegestuetze-pike', 'Pike-Liegestütze', ['schulter_vorne'], ['trizeps', 'schulter_seite', 'brust'], 'koerpergewicht', 'wdh')),
  withAka('Handstand Push-up', ex('liegestuetze-handstand', 'Handstand-Liegestütze', ['schulter_vorne'], ['trizeps', 'schulter_seite'], 'koerpergewicht', 'wdh')),
];

/**
 * Seed-Version 6: Nr. 61-90 aus derselben Tabelle, soweit sie noch fehlten.
 * - Aufrechtes Rudern: seitliche Schulter und Trapez, der Bizeps hilft (McAllister et al. 2013).
 * - Curls: Unterarme als Nebenmuskel wie bei den Bizepscurls; im Hammergriff und beim Zottman Curl gleichauf,
 *   im Obergriff (Reverse Curl) fuehren sie (Oberarmspeichenmuskel).
 * - Die Rotatorenmanschette hat keine eigene Muskelgruppe: Aussenrotation laeuft unter der hinteren, Innenrotation unter der
 *   vorderen Schulter (dort hilft der grosse Brustmuskel). Die Notiz sagt es dem Nutzer.
 * - Pinzettengriff: Gewicht und Zeit zusammen kennt die App nicht, darum nur Zeit.
 */
const CUFF_NOTE = (part) => `Trainiert vor allem die Rotatorenmanschette. Sie hat in der App keine eigene Muskelgruppe und zählt deshalb zur ${part} Schulter.`;
const SEED_6 = [
  withAka('Cable Lateral Raise', ex('seitheben-kabel', 'Seitheben am Kabelzug', ['schulter_seite'], ['trapez'], 'kabel')),
  withAka('Machine Lateral Raise', ex('seitheben-maschine', 'Seitheben an der Maschine', ['schulter_seite'], ['trapez'], 'maschine')),
  withAka('Dumbbell Front Raise', ex('frontheben-kh', 'Frontheben (Kurzhantel)', ['schulter_vorne'], ['schulter_seite'], 'kurzhantel')),
  withAka('Cable Front Raise', ex('frontheben-kabel', 'Frontheben am Kabelzug', ['schulter_vorne'], ['schulter_seite'], 'kabel')),
  withAka('Bent-Over Reverse Fly', ex('seitheben-vorgebeugt', 'Vorgebeugtes Seitheben', ['schulter_hinten'], ['trapez'], 'kurzhantel')),
  withAka('Cable External Rotation', { ...ex('aussenrotation-kabel', 'Außenrotation am Kabelzug', ['schulter_hinten'], [], 'kabel'), note: CUFF_NOTE('hinteren') }),
  withAka('Cable Internal Rotation', { ...ex('innenrotation-kabel', 'Innenrotation am Kabelzug', ['schulter_vorne'], ['brust'], 'kabel'), note: CUFF_NOTE('vorderen') }),
  withAka('Barbell Curl, Bizepscurl', ex('langhantel-curls', 'Langhantel-Curls', ['bizeps'], ['unterarme'], 'langhantel')),
  withAka('Incline Dumbbell Curl', ex('schraegbank-curls', 'Schrägbank-Curls', ['bizeps'], ['unterarme'], 'kurzhantel')),
  withAka('Concentration Curl', ex('konzentrationscurls', 'Konzentrationscurls', ['bizeps'], ['unterarme'], 'kurzhantel')),
  withAka('EZ-Bar Preacher Curl', ex('scottcurls-sz', 'Scottcurls (SZ-Stange)', ['bizeps'], ['unterarme'], 'langhantel')),
  withAka('Machine Preacher Curl', ex('scottcurls-maschine', 'Scottcurls an der Maschine', ['bizeps'], ['unterarme'], 'maschine')),
  withAka('Cable Curl', ex('bizepscurls-kabel', 'Bizepscurls am Kabelzug', ['bizeps'], ['unterarme'], 'kabel')),
  withAka('Cable Rope Hammer Curl', ex('hammercurls-seil', 'Hammercurls am Seil', ['bizeps', 'unterarme'], [], 'kabel')),
  withAka('Spider Curl', ex('spider-curls', 'Spider-Curls', ['bizeps'], ['unterarme'], 'kurzhantel')),
  withAka('Bayesian Cable Curl', ex('bayesian-curls', 'Bayesian-Curls', ['bizeps'], ['unterarme'], 'kabel')),
  withAka('Reverse Curl', ex('reverse-curls', 'Umgekehrte Curls', ['unterarme'], ['bizeps'], 'langhantel')),
  withAka('Zottman Curl', ex('zottman-curls', 'Zottman-Curls', ['bizeps', 'unterarme'], [], 'kurzhantel')),
  withAka('Wrist Curl', ex('handgelenkcurls', 'Handgelenkcurls', ['unterarme'], [], 'kurzhantel')),
  withAka('Reverse Wrist Curl', ex('handgelenkcurls-umgekehrt', 'Umgekehrte Handgelenkcurls', ['unterarme'], [], 'kurzhantel')),
  withAka('Dead Hang', ex('aushaengen', 'Aushängen an der Stange', ['unterarme'], [], 'koerpergewicht', 'zeit')),
  withAka('Plate Pinch', { ...ex('plate-pinch', 'Hantelscheiben halten im Pinzettengriff', ['unterarme'], [], 'sonstiges', 'zeit'), note: 'Die App misst hier nur die Zeit. Mit schwereren Scheiben wird die Übung schwerer.' }),
  withAka('Rope Pushdown, Trizepsdrücken am Seil', ex('trizeps-pressdown-seil', 'Trizepsdrücken am Seil', ['trizeps'], [], 'kabel')),
];

/**
 * Seed-Version 7: Nr. 91-180 aus derselben Tabelle, soweit sie noch fehlten. Varianten zaehlen wie ihre Grunduebung, dazu:
 * - Sumo und Trap-Bar: mehr Quadrizeps als beim normalen Kreuzheben (Escamilla et al. 2002), darum dort Hauptmuskel.
 * - Reverse Crunch, Knie- und Beinheben = untere, Crunches und Sit-ups = obere Bauchmuskeln (wie bisher).
 * - Das Schienbein hat keine eigene Muskelgruppe: Zehenheben laeuft unter den Waden, der Nacken bei Dehnungen unter Trapez.
 * - Gewicht und Strecke zusammen kennt die App nicht: beim Tragen ist eine Wiederholung eine Bahn.
 */
const LANE_NOTE = 'Eine Wiederholung ist eine Bahn, z. B. 20 m. Nimm immer dieselbe Strecke, dann kannst du die Gewichte vergleichen.';
const SEED_7 = [
  // Trizeps
  withAka('Single-Arm Cable Pushdown, einarmiges Trizepsdrücken', ex('trizeps-pressdown-einarmig', 'Einarmiges Trizepsdrücken am Kabelzug', ['trizeps'], [], 'kabel')),
  withAka('Overhead Dumbbell Extension', ex('overhead-trizeps-kh', 'Trizepsstrecken über Kopf (Kurzhantel)', ['trizeps'], [], 'kurzhantel')),
  withAka('Close-Grip Bench Press', ex('bankdruecken-eng', 'Enges Bankdrücken', ['trizeps', 'brust'], ['schulter_vorne'], 'langhantel')),
  withAka('Triceps Dip', ex('dips-trizeps', 'Trizeps-Dips am Barren', ['trizeps'], ['brust', 'schulter_vorne'], 'koerpergewicht', 'zusatzgewicht_wdh')),
  withAka('Bench Dip', ex('bank-dips', 'Bank-Dips', ['trizeps'], ['schulter_vorne', 'brust'], 'koerpergewicht', 'wdh')),
  withAka('Dumbbell Kickback', ex('trizeps-kickback', 'Trizeps-Kickback', ['trizeps'], [], 'kurzhantel')),
  withAka('Diamond Push-up', ex('liegestuetze-eng', 'Enge Liegestütze (Diamant)', ['trizeps', 'brust'], ['schulter_vorne', 'bauch_oben', 'bauch_unten'], 'koerpergewicht', 'wdh')),
  withAka('Machine Triceps Extension', ex('trizepsmaschine', 'Trizepsmaschine', ['trizeps'], [], 'maschine')),
  // Kniebeugen und Ausfallschritte
  withAka('Goblet Squat, Kettlebell', ex('goblet-squat', 'Goblet-Kniebeuge', ['quadrizeps'], ['gesaess', 'adduktoren'], 'kettlebell', 'gewicht_wdh', 'kraft', 4)),
  withAka('Smith Machine Squat', ex('kniebeuge-multipresse', 'Kniebeuge (Multipresse)', ['quadrizeps', 'gesaess'], ['adduktoren'], 'maschine')),
  withAka('Single-Leg Press', ex('beinpresse-einbeinig', 'Einbeinige Beinpresse', ['quadrizeps', 'gesaess'], ['adduktoren'], 'maschine', 'gewicht_wdh', 'kraft', 5)),
  withAka('Bodyweight Squat, Air Squat', ex('kniebeuge-ohne-gewicht', 'Kniebeuge ohne Gewicht', ['quadrizeps', 'gesaess'], ['adduktoren'], 'koerpergewicht', 'wdh')),
  withAka('Box Squat', ex('box-kniebeuge', 'Box-Kniebeuge', ['quadrizeps', 'gesaess'], ['adduktoren', 'beinbeuger', 'unterer_ruecken'], 'langhantel')),
  withAka('Walking Lunge', ex('ausfallschritte-gehend', 'Gehende Ausfallschritte', ['quadrizeps', 'gesaess'], ['adduktoren', 'beinbeuger'], 'kurzhantel')),
  withAka('Reverse Lunge', ex('ausfallschritte-rueckwaerts', 'Ausfallschritte rückwärts', ['quadrizeps', 'gesaess'], ['adduktoren', 'beinbeuger'], 'kurzhantel')),
  withAka('Lateral Lunge', ex('ausfallschritte-seitlich', 'Seitliche Ausfallschritte', ['adduktoren', 'quadrizeps'], ['gesaess'], 'kurzhantel')),
  withAka('Box', ex('step-ups', 'Aufsteigen auf die Box', ['quadrizeps', 'gesaess'], ['adduktoren', 'beinbeuger'], 'koerpergewicht', 'zusatzgewicht_wdh')),
  withAka('Pistol Squat', ex('pistol-squat', 'Einbeinige Kniebeuge (Pistol)', ['quadrizeps', 'gesaess'], ['adduktoren', 'beinbeuger'], 'koerpergewicht', 'wdh')),
  withAka('Wall Sit', ex('wandsitz', 'Wandsitz', ['quadrizeps'], [], 'koerpergewicht', 'zeit')),
  withAka('Single-Leg Extension, einbeiniger Beinstrecker', ex('leg-extension-einbeinig', 'Einbeiniges Beinstrecken', ['quadrizeps'], [], 'maschine')),
  // Beinrueckseite und Gesaess
  withAka('Lying Leg Curl, Beinbeuger liegend', ex('leg-curl-liegend', 'Beinbeugen im Liegen', ['beinbeuger'], [], 'maschine')),
  withAka('Nordic Hamstring Curl', ex('nordic-curls', 'Nordisches Beinbeugen', ['beinbeuger'], [], 'koerpergewicht', 'wdh')),
  withAka('Stability Ball Leg Curl', ex('leg-curl-ball', 'Beinbeugen auf dem Gymnastikball', ['beinbeuger'], ['gesaess'], 'sonstiges', 'wdh')),
  withAka('Sumo Deadlift', ex('kreuzheben-sumo', 'Sumo-Kreuzheben', ['gesaess', 'quadrizeps'], ['adduktoren', 'beinbeuger', 'unterer_ruecken', 'trapez', 'unterarme'], 'langhantel')),
  withAka('Trap Bar Deadlift, Hexbar', ex('kreuzheben-trapbar', 'Kreuzheben (Trap-Bar)', ['quadrizeps', 'gesaess'], ['beinbeuger', 'unterer_ruecken', 'trapez', 'unterarme'], 'langhantel')),
  withAka('Dumbbell Romanian Deadlift, RDL', ex('rdl-kh', 'Rumänisches Kreuzheben (Kurzhantel)', ['beinbeuger', 'gesaess'], ['unterer_ruecken'], 'kurzhantel')),
  withAka('Single-Leg Romanian Deadlift, RDL', ex('rdl-einbeinig', 'Einbeiniges rumänisches Kreuzheben', ['beinbeuger', 'gesaess'], ['unterer_ruecken'], 'kurzhantel')),
  withAka('Good Morning', ex('good-mornings', 'Good Mornings', ['beinbeuger', 'gesaess'], ['unterer_ruecken'], 'langhantel')),
  withAka('Machine Hip Thrust', ex('hip-thrust-maschine', 'Hip Thrust an der Maschine', ['gesaess'], ['beinbeuger'], 'maschine')),
  withAka('Glute Bridge', ex('beckenheben', 'Beckenheben', ['gesaess'], ['beinbeuger'], 'koerpergewicht', 'wdh')),
  withAka('Single-Leg Glute Bridge', ex('beckenheben-einbeinig', 'Einbeiniges Beckenheben', ['gesaess'], ['beinbeuger'], 'koerpergewicht', 'wdh')),
  withAka('Cable Glute Kickback', ex('kickback-kabel', 'Kickback am Kabelzug (Gesäß)', ['gesaess'], ['beinbeuger'], 'kabel')),
  withAka('Copenhagen Plank', ex('copenhagen-plank', 'Copenhagen-Plank', ['adduktoren'], ['seitl_bauch'], 'koerpergewicht', 'zeit')),
  // Unterschenkel
  withAka('Leg Press Calf Raise', ex('wadenheben-presse', 'Wadenheben an der Beinpresse', ['waden'], [], 'maschine')),
  withAka('Single-Leg Calf Raise', ex('wadenheben-einbeinig', 'Einbeiniges Wadenheben', ['waden'], [], 'koerpergewicht', 'zusatzgewicht_wdh')),
  withAka('Tibialis Raise', { ...ex('zehenheben', 'Zehenheben an der Wand', ['waden'], [], 'koerpergewicht', 'wdh'), note: 'Trainiert vor allem das Schienbein. Es hat in der App keine eigene Muskelgruppe und zählt deshalb zu den Waden.' }),
  // Rumpf
  withAka('Side Plank', ex('seitstuetz', 'Seitstütz', ['seitl_bauch'], ['bauch_oben', 'bauch_unten'], 'koerpergewicht', 'zeit')),
  withAka('Cable Crunch', ex('crunches-kabel', 'Crunches am Kabelzug', ['bauch_oben'], ['bauch_unten'], 'kabel')),
  withAka('Reverse Crunch', ex('reverse-crunches', 'Umgekehrte Crunches', ['bauch_unten'], ['bauch_oben'], 'koerpergewicht', 'wdh')),
  withAka('Hanging Knee Raise', ex('knieheben-haengend', 'Hängendes Knieheben', ['bauch_unten'], ['seitl_bauch', 'unterarme', 'bauch_oben'], 'koerpergewicht', 'wdh')),
  withAka('Lying Leg Raise', ex('beinheben-liegend', 'Beinheben im Liegen', ['bauch_unten'], ['bauch_oben'], 'koerpergewicht', 'wdh')),
  withAka('Bicycle Crunch', ex('fahrrad-crunches', 'Fahrrad-Crunches', ['seitl_bauch'], ['bauch_oben', 'bauch_unten'], 'koerpergewicht', 'wdh')),
  withAka('Ab Wheel Rollout', ex('bauchroller', 'Bauchroller', ['bauch_oben', 'bauch_unten'], ['seitl_bauch', 'latissimus'], 'sonstiges', 'wdh')),
  withAka('Dead Bug', ex('dead-bug', 'Dead Bug', ['bauch_oben', 'bauch_unten'], ['seitl_bauch'], 'koerpergewicht', 'wdh')),
  withAka('Bird Dog', ex('bird-dog', 'Vierfüßler mit Arm- und Beinheben', ['unterer_ruecken'], ['gesaess'], 'koerpergewicht', 'wdh')),
  withAka('Hollow Body Hold', ex('hollow-hold', 'Hollow Hold', ['bauch_oben', 'bauch_unten'], ['seitl_bauch'], 'koerpergewicht', 'zeit')),
  withAka('Sit-up', ex('sit-ups', 'Sit-ups', ['bauch_oben'], ['bauch_unten'], 'koerpergewicht', 'wdh')),
  // Ganzkoerper
  withAka('Power Clean', ex('umsetzen', 'Umsetzen', ['quadrizeps', 'gesaess', 'trapez'], ['beinbeuger', 'unterer_ruecken', 'unterarme'], 'langhantel')),
  withAka('Clean and Jerk', ex('umsetzen-stossen', 'Umsetzen und Stoßen', ['quadrizeps', 'gesaess', 'trapez'], ['schulter_vorne', 'trizeps', 'beinbeuger', 'unterer_ruecken', 'unterarme'], 'langhantel')),
  withAka('Snatch', ex('reissen', 'Reißen', ['quadrizeps', 'gesaess', 'trapez'], ['schulter_vorne', 'schulter_seite', 'beinbeuger', 'unterer_ruecken', 'unterarme'], 'langhantel')),
  withAka('Thruster', ex('thruster', 'Thruster', ['quadrizeps', 'gesaess', 'schulter_vorne'], ['schulter_seite', 'trizeps', 'adduktoren'], 'langhantel')),
  withAka('Farmers Walk, Farmer’s Carry', { ...ex('farmers-walk', 'Farmer’s Walk', ['unterarme', 'trapez'], ['seitl_bauch'], 'kurzhantel'), note: LANE_NOTE }),
  withAka('Suitcase Carry, Kettlebell', { ...ex('tragen-einseitig', 'Einseitiges Tragen', ['seitl_bauch'], ['unterarme', 'trapez'], 'kettlebell', 'gewicht_wdh', 'kraft', 4), note: LANE_NOTE }),
  withAka('Overhead Carry, Kettlebell', { ...ex('tragen-ueber-kopf', 'Tragen über Kopf', ['schulter_vorne'], ['schulter_seite', 'trapez', 'trizeps', 'seitl_bauch'], 'kettlebell', 'gewicht_wdh', 'kraft', 4), note: LANE_NOTE }),
  withAka('Turkish Get-up, Kettlebell', ex('turkish-get-up', 'Türkisches Aufstehen', ['schulter_vorne', 'seitl_bauch'], ['bauch_oben', 'bauch_unten', 'gesaess', 'quadrizeps', 'trizeps'], 'kettlebell', 'gewicht_wdh', 'kraft', 4)),
  // Dehnen
  stretch('nacken-seitlich', 'Seitliche Nackendehnung', 'Side Neck Stretch', ['trapez'], [], 'zeit',
    'Dehnt die Seite des Nackens und den oberen Trapez. Angenehm nach langem Sitzen oder schwerem Ziehen.'),
  stretch('kinn-zur-brust', 'Kinn zur Brust', 'Chin-to-Chest Stretch', ['trapez'], [], 'zeit',
    'Dehnt die Rückseite des Nackens. Lass den Kopf nur durch sein Gewicht sinken und zieh nicht daran.'),
  stretch('kopf-drehen', 'Kopf drehen', 'Neck Rotation', ['trapez'], [], 'wdh',
    'Hält die Halswirbelsäule beim Drehen beweglich. Dreh langsam und nur so weit, wie es angenehm ist.'),
  stretch('brustdehnung-tuerrahmen', 'Brustdehnung im Türrahmen', 'Doorway Chest Stretch', ['brust'], ['schulter_vorne', 'bizeps'], 'zeit',
    'Dehnt beide Brustseiten gleichzeitig und dazu die vordere Schulter.'),
  stretch('schulterdehnung-quer', 'Schulterdehnung vor dem Körper', 'Cross-Body Shoulder Stretch', ['schulter_hinten'], ['trapez'], 'zeit',
    'Dehnt die Rückseite der Schulter und verbessert die Innendrehung des Arms.'),
  stretch('trizepsdehnung', 'Trizepsdehnung über Kopf', 'Overhead Triceps Stretch', ['trizeps'], ['latissimus'], 'zeit',
    'Dehnt den Trizeps, vor allem seinen langen Kopf, und etwas den Latissimus.'),
  stretch('bizepsdehnung-wand', 'Bizepsdehnung an der Wand', 'Wall Biceps Stretch', ['bizeps'], ['brust', 'schulter_vorne'], 'zeit',
    'Dehnt den Bizeps bei gestrecktem Arm, dazu Brust und vordere Schulter.'),
  stretch('latissimusdehnung-bank', 'Latissimusdehnung an der Bank', 'Bench Lat Stretch', ['latissimus'], ['trizeps'], 'zeit',
    'Dehnt den Latissimus und macht den Oberkörper beweglicher für Arbeit über Kopf.'),
  stretch('sleeper-stretch', 'Schulterdehnung in Seitenlage', 'Schulter im Liegen dehnen, Rotatorenmanschette', ['schulter_hinten'], [], 'zeit',
    'Dehnt die hintere Schulter mit den Außendrehern der Rotatorenmanschette. Die Dehnung gehört hinten in die Schulter: Spürst du sie vorne oder tut es weh, hör auf.'),
];

/**
 * Seed-Version 8: Nr. 181-300 aus derselben Tabelle, soweit sie noch fehlten: Dehnen, Spruenge und Wuerfe, Cardio.
 * - Plyometrie erfasst immer Zusatzgewicht (siehe trackingAllowed), leer = nur Koerpergewicht. Weiten kennt die App nicht.
 * - Cardio und Dehnen zaehlen nicht fuer Wochen-Saetze und Erholung, die Muskeln stehen dort nur zur Uebersicht.
 * - Der Saegemuskel hat keine eigene Muskelgruppe: Uebungen fuer die Schulterblaetter laufen unter Trapez.
 */
const DISTANCE_NOTE = 'Die Weite misst die App nicht. Du kannst sie beim Training in die Notiz schreiben.';
const jump = (id, name, aka, primary, secondary, note = '') =>
  withAka(aka, { ...ex(id, name, primary, secondary, 'koerpergewicht', 'zusatzgewicht_wdh', 'plyometrie'), note });
const ballThrow = (id, name, aka, primary, secondary) =>
  withAka(aka, ex(id, name, primary, secondary, 'sonstiges', 'gewicht_wdh', 'plyometrie', 1));
const cardio = (id, name, aka, primary, secondary, equipment = 'koerpergewicht', tracking = 'distanz_zeit') =>
  withAka(aka, ex(id, name, primary, secondary, equipment, tracking, 'cardio'));
const SEED_8 = [
  // Schultern beweglich machen
  stretch('wall-slides', 'Armgleiten an der Wand', 'Arme an der Wand hochschieben', ['trapez'], ['schulter_vorne', 'schulter_seite'], 'wdh',
    'Übt die Drehung der Schulterblätter nach oben und aktiviert Sägemuskel und Trapez. Bereitet auf Arbeit über Kopf vor.'),
  stretch('schulterblatt-liegestuetze', 'Schulterblatt-Liegestütze', 'Scapular Push-up', ['trapez'], ['brust', 'schulter_vorne'], 'wdh',
    'Bewegt nur die Schulterblätter, die Arme bleiben gestreckt. Aktiviert vor allem den Sägemuskel, der sie am Brustkorb hält.'),
  stretch('schulter-cars', 'Kontrolliertes Schulterkreisen (CARs)', 'Shoulder CARs', ['schulter_vorne', 'schulter_seite', 'schulter_hinten'], ['trapez'], 'wdh',
    'Führt das Schultergelenk langsam und mit Spannung durch seinen ganzen Bewegungsumfang.'),
  // Wirbelsaeule und Rumpf
  stretch('katze-kuh', 'Katze-Kuh', 'Cat-Cow', ['unterer_ruecken'], ['bauch_oben', 'bauch_unten', 'trapez'], 'wdh',
    'Beugt und streckt die ganze Wirbelsäule im Wechsel und lockert den Rücken.'),
  stretch('kindhaltung', 'Kindhaltung', 'Child’s Pose, Childs Pose', ['latissimus', 'unterer_ruecken'], ['gesaess'], 'zeit',
    'Dehnt Latissimus und unteren Rücken sanft und hilft beim Runterkommen nach dem Training.'),
  stretch('kobra', 'Kobra', 'Cobra Stretch', ['bauch_oben', 'bauch_unten'], ['quadrizeps'], 'zeit',
    'Dehnt den Bauch und die Vorderseite der Hüfte. Geh nur so hoch, wie es im unteren Rücken angenehm ist.'),
  stretch('nadel-einfaedeln', 'Nadel einfädeln', 'Thread the Needle', ['trapez', 'schulter_hinten'], ['latissimus'], 'wdh',
    'Dreht die Brustwirbelsäule und dehnt die hintere Schulter und den oberen Rücken.'),
  stretch('open-book', 'Offenes Buch', 'Open Book Rotation, Brustwirbelsäule öffnen', ['brust', 'seitl_bauch'], ['schulter_vorne'], 'wdh',
    'Dreht die Brustwirbelsäule in Seitenlage auf und dehnt dabei Brust und vordere Schulter.'),
  stretch('bws-strecken-rolle', 'Brustwirbelsäule strecken auf der Faszienrolle', 'Foam Roller Thoracic Extension', ['trapez'], ['brust', 'latissimus'], 'wdh',
    'Streckt die Brustwirbelsäule, ein Ausgleich zu langem Sitzen. Der untere Rücken bleibt dabei ruhig.', 'sonstiges'),
  stretch('drehung-liegend', 'Wirbelsäulendrehung liegend', 'Supine Spinal Twist', ['unterer_ruecken', 'gesaess'], ['seitl_bauch', 'brust'], 'zeit',
    'Dehnt unteren Rücken, Gesäß und seitlichen Rumpf im Liegen, ohne viel Kraft.'),
  stretch('drehung-sitzend', 'Wirbelsäulendrehung sitzend', 'Seated Spinal Twist', ['unterer_ruecken', 'seitl_bauch'], ['gesaess', 'trapez'], 'zeit',
    'Dreht die Wirbelsäule im Sitzen und dehnt Rücken, seitlichen Bauch und Gesäß.'),
  stretch('seitneigung', 'Seitneigung im Stand', 'Seitneigung stehend, Standing Side Bend', ['seitl_bauch'], ['latissimus'], 'zeit',
    'Dehnt die ganze Körperseite von der Hüfte bis zum Latissimus.'),
  stretch('knie-zur-brust', 'Knie zur Brust', 'Knee-to-Chest Stretch', ['unterer_ruecken', 'gesaess'], [], 'zeit',
    'Entlastet und dehnt den unteren Rücken und das Gesäß.'),
  // Huefte und Gesaess
  stretch('couch-stretch', 'Couch-Dehnung', 'Hüftbeuger dehnen an der Wand', ['quadrizeps'], [], 'zeit',
    'Dehnt Hüftbeuger und Vorderseite des Oberschenkels sehr kräftig, weil das Knie dabei stark gebeugt ist.'),
  stretch('taube', 'Taube', 'Pigeon Pose', ['gesaess'], ['quadrizeps'], 'zeit',
    'Dehnt Gesäß und tiefe Hüftmuskeln am vorderen Bein und den Hüftbeuger am hinteren. Bei Druck im Knie lieber die Figure Four Stretch nehmen.'),
  stretch('neunzig-neunzig-dehnung', '90/90-Dehnung', '90/90 Hip Stretch', ['gesaess'], ['adduktoren'], 'zeit',
    'Dehnt Gesäß und Außenrotatoren der Hüfte, je nach Haltung auch die Innenseite des Oberschenkels.'),
  stretch('neunzig-neunzig-wechsel', '90/90-Seitenwechsel', '90/90 Hip Switch', ['gesaess'], ['adduktoren', 'seitl_bauch'], 'wdh',
    'Dreht beide Hüften im Wechsel nach innen und außen und macht sie aktiv beweglicher.'),
  stretch('frosch-dehnung', 'Frosch-Dehnung', 'Frog Stretch', ['adduktoren'], ['gesaess'], 'zeit',
    'Dehnt die Innenseite beider Oberschenkel kräftig und öffnet die Hüfte. Langsam in die Dehnung gehen.'),
  stretch('happy-baby', 'Glückliches Baby', 'Happy Baby Pose', ['adduktoren', 'gesaess'], ['beinbeuger', 'unterer_ruecken'], 'zeit',
    'Öffnet die Hüfte und entspannt den unteren Rücken im Liegen.'),
  stretch('worlds-greatest-stretch', 'Ausfallschritt mit Drehung', 'Worlds Greatest Stretch, World\'s Greatest Stretch', ['quadrizeps', 'gesaess'], ['adduktoren', 'beinbeuger', 'brust', 'seitl_bauch'], 'wdh',
    'Verbindet Ausfallschritt und Drehung: dehnt Hüftbeuger, Gesäß und Beinrückseite und dreht die Brustwirbelsäule auf. Gut als kurzes Aufwärmen.'),
  stretch('tiefe-hocke', 'Tiefe Hocke halten', 'Deep Squat Hold', ['adduktoren', 'gesaess'], ['waden', 'unterer_ruecken'], 'zeit',
    'Macht Hüfte und Sprunggelenke beweglicher und gewöhnt dich an die tiefe Position der Kniebeuge.'),
  stretch('huefte-cars', 'Kontrolliertes Hüftkreisen (CARs)', 'Hip CARs', ['gesaess', 'quadrizeps'], ['adduktoren'], 'wdh',
    'Führt das Hüftgelenk langsam und mit Spannung durch seinen ganzen Bewegungsumfang.'),
  stretch('hueftkreisen-vierfuessler', 'Hüftkreisen im Vierfüßlerstand', 'Fire Hydrant Circles', ['gesaess'], ['quadrizeps', 'adduktoren'], 'wdh',
    'Bewegt die Hüfte im Kreis und aktiviert das Gesäß, vor allem seinen seitlichen Teil.'),
  // Innenseite und Rueckseite der Beine
  stretch('cossack-squat', 'Kosaken-Kniebeuge', 'Seitliche tiefe Kniebeuge', ['adduktoren', 'quadrizeps'], ['gesaess', 'beinbeuger'], 'wdh',
    'Dehnt die Innenseite des gestreckten Beins, während das andere arbeitet. Gut für seitliche Ausfallschritte.'),
  stretch('adduktoren-rockback', 'Rückschaukeln mit gestrecktem Bein', 'Adductor Rockback', ['adduktoren'], ['beinbeuger'], 'wdh',
    'Dehnt die Innenseite des gestreckten Beins im sanften Wechsel und übt das Beugen in der Hüfte.'),
  stretch('graetsche-sitzend', 'Grätsche sitzend', 'Seated Straddle Stretch', ['adduktoren', 'beinbeuger'], ['unterer_ruecken'], 'zeit',
    'Dehnt Innenseite und Rückseite der Oberschenkel gleichzeitig.'),
  stretch('beinbeugerdehnung-stehend', 'Dehnung der hinteren Oberschenkel stehend', 'Standing Hamstring Stretch', ['beinbeuger'], ['waden'], 'zeit',
    'Dehnt die Rückseite eines Beins mit der Ferse vorne. So lässt sich jede Seite einzeln dehnen.'),
  stretch('vorbeuge-sitzend', 'Vorbeuge sitzend', 'Seated Forward Fold', ['beinbeuger'], ['unterer_ruecken', 'waden'], 'zeit',
    'Dehnt die Körperrückseite im Sitzen, ohne dass du das Gleichgewicht halten musst.'),
  stretch('beinrueckseite-band', 'Beinrückseite dehnen mit Band', 'Banded Hamstring Stretch', ['beinbeuger'], ['waden'], 'zeit',
    'Dehnt die Beinrückseite im Liegen. Mit dem Band bestimmst du genau, wie stark.', 'band'),
  { ...stretch('jefferson-curl', 'Jefferson-Curl', 'Kettlebell, Wirbelsäule abrollen', ['beinbeuger', 'unterer_ruecken'], ['trapez'], 'gewicht_wdh',
    'Rollt die Wirbelsäule mit leichtem Gewicht Wirbel für Wirbel ab und dehnt dabei die Beinrückseite.', 'kettlebell'),
    noHint: true, note: 'Nimm sehr wenig Gewicht und steigere es nur langsam. Bei Rückenbeschwerden lass die Übung aus.' },
  // Oberschenkel vorne und aussen
  stretch('quad-dehnung-seitenlage', 'Dehnung der vorderen Oberschenkel in Seitenlage', 'Side-Lying Quad Stretch', ['quadrizeps'], [], 'zeit',
    'Dehnt die Vorderseite des Oberschenkels im Liegen, ohne dass du das Gleichgewicht halten musst.'),
  stretch('oberschenkel-aussen', 'Dehnung der Oberschenkelaußenseite', 'Standing IT Band Stretch', ['gesaess'], ['seitl_bauch'], 'zeit',
    'Dehnt den seitlichen Teil des Gesäßes und den Muskel, der in die Sehnenplatte an der Außenseite übergeht. Die Sehnenplatte selbst gibt kaum nach.'),
  // Unterschenkel und Ganzkoerper
  stretch('knie-zur-wand', 'Knie zur Wand', 'Knee-to-Wall Ankle Mobilization', ['waden'], [], 'wdh',
    'Verbessert die Beugung im Sprunggelenk. Das hilft bei tiefen Kniebeugen und Landungen.'),
  stretch('herabschauender-hund', 'Herabschauender Hund', 'Downward Dog', ['beinbeuger', 'waden'], ['latissimus', 'schulter_vorne'], 'zeit',
    'Dehnt Beinrückseite und Waden und öffnet Schultern und oberen Rücken.'),
  stretch('inchworm', 'Raupengang', 'Raupe', ['beinbeuger'], ['waden', 'bauch_oben', 'bauch_unten', 'schulter_vorne'], 'wdh',
    'Wärmt den ganzen Körper auf: dehnt die Beinrückseite und lässt Bauch und Schultern im Stütz arbeiten.'),

  // Spruenge
  jump('box-jumps-sitzend', 'Kastensprünge aus dem Sitzen', 'Seated Box Jump', ['quadrizeps', 'gesaess'], ['waden']),
  jump('box-jumps-seitlich', 'Seitliche Kastensprünge', 'Lateral Box Jump', ['quadrizeps', 'gesaess'], ['waden', 'adduktoren']),
  jump('box-jumps-einbeinig', 'Einbeinige Kastensprünge', 'Single-Leg Box Jump', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger']),
  jump('box-landung', 'Landung von der Box', 'Drop Landing', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger']),
  jump('strecksprung', 'Strecksprünge mit Ausholbewegung', 'Countermovement Jump, CMJ, Strecksprung', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger']),
  jump('squat-jumps', 'Strecksprünge aus der Hocke', 'Squat Jump, Strecksprung', ['quadrizeps', 'gesaess'], ['waden']),
  jump('hocksprung', 'Hocksprünge', 'Tuck Jump, Hocksprung', ['quadrizeps', 'gesaess'], ['waden', 'bauch_unten']),
  jump('weitsprung-serie', 'Weitsprünge in Serie', 'Repeated Broad Jumps, Standweitsprung', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger']),
  jump('weitsprung-einbeinig', 'Einbeiniger Weitsprung', 'Single-Leg Hop for Distance', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger'], DISTANCE_NOTE),
  jump('dreifachsprung-einbeinig', 'Einbeiniger Dreifachsprung', 'Single-Leg Triple Hop', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger'], `Eine Wiederholung sind drei Sprünge am Stück. ${DISTANCE_NOTE}`),
  jump('jump-lunges', 'Wechselsprünge im Ausfallschritt', 'Jump Lunge', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger', 'adduktoren']),
  jump('skatersprung', 'Skatersprünge', 'Skater Jump', ['gesaess', 'quadrizeps'], ['adduktoren', 'waden']),
  jump('liniensprung-seitlich', 'Seitliche Sprünge über die Linie', 'Lateral Line Hops', ['waden'], ['quadrizeps', 'adduktoren']),
  jump('huerdensprung', 'Hürdensprünge', 'Hurdle Jumps', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger']),
  jump('huerdensprung-seitlich', 'Seitliche Hürdensprünge', 'Lateral Hurdle Jumps', ['quadrizeps', 'gesaess'], ['waden', 'adduktoren']),
  jump('pogo-jumps-einbeinig', 'Einbeinige Pogo-Sprünge', 'Single-Leg Pogo Jumps, Pogo-Sprünge', ['waden'], ['quadrizeps']),
  jump('sprunglauf', 'Sprunglauf', 'Bounding', ['gesaess', 'quadrizeps'], ['beinbeuger', 'waden']),
  jump('hopserlauf', 'Hopserlauf auf Höhe', 'Power Skips', ['quadrizeps', 'gesaess'], ['waden']),
  jump('drehsprung-180', '180-Grad-Sprünge', '180 Jumps', ['quadrizeps', 'gesaess'], ['waden', 'seitl_bauch']),
  jump('step-up-jumps', 'Explosive Aufsteiger mit Sprung', 'Explosive Step-up Jump, Box', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger']),
  jump('split-step-antritt', 'Auftaktsprung mit Antritt', 'Split Step to Sprint', ['quadrizeps', 'waden'], ['gesaess', 'beinbeuger']),
  withAka('Dumbbell Squat Jump, Strecksprung', ex('squat-jumps-kh', 'Strecksprünge (Kurzhantel)', ['quadrizeps', 'gesaess'], ['waden'], 'kurzhantel', 'gewicht_wdh', 'plyometrie')),
  jump('burpee-weitsprung', 'Burpees mit Weitsprung', 'Burpee Broad Jump', ['quadrizeps', 'gesaess'], ['brust', 'trizeps', 'schulter_vorne', 'waden']),
  jump('klatsch-liegestuetze', 'Klatsch-Liegestütze', 'Clap Push-up', ['brust'], ['trizeps', 'schulter_vorne']),
  // Medizinball
  ballThrow('medball-brustpass', 'Medizinball-Brustpass', 'Medicine Ball Chest Pass', ['brust'], ['trizeps', 'schulter_vorne']),
  ballThrow('medball-ueberkopfwurf', 'Medizinball-Überkopfwurf', 'Medicine Ball Overhead Throw', ['latissimus', 'bauch_oben'], ['trizeps', 'bauch_unten']),
  ballThrow('medball-slam', 'Medizinball-Slams', 'Medicine Ball Slam, Medizinball auf den Boden schmettern', ['latissimus', 'bauch_oben'], ['trizeps', 'bauch_unten', 'gesaess']),
  ballThrow('medball-rotationswurf', 'Medizinball-Rotationswurf', 'Medicine Ball Rotational Throw', ['seitl_bauch'], ['gesaess', 'schulter_vorne', 'brust']),

  // Laufen und Gehen
  cardio('laufband', 'Laufen (Laufband)', 'Treadmill Run, Joggen', ['quadrizeps', 'waden'], ['gesaess', 'beinbeuger'], 'maschine'),
  cardio('laufband-berg', 'Bergaufgehen (Laufband)', 'Incline Treadmill Walk', ['gesaess', 'waden'], ['quadrizeps', 'beinbeuger'], 'maschine'),
  cardio('laufband-intervalle', 'Intervalllauf (Laufband)', 'Treadmill Intervals', ['quadrizeps', 'waden'], ['gesaess', 'beinbeuger'], 'maschine'),
  cardio('laufen', 'Laufen (draußen)', 'Outdoor Run, Joggen', ['quadrizeps', 'waden'], ['gesaess', 'beinbeuger']),
  cardio('gehen', 'Gehen', 'Walking, Spazieren', ['waden'], ['quadrizeps', 'gesaess', 'beinbeuger']),
  cardio('sprintintervalle', 'Sprintintervalle', 'Sprint Intervals', ['beinbeuger', 'gesaess'], ['quadrizeps', 'waden']),
  cardio('bergsprints', 'Bergsprints', 'Hill Sprints', ['gesaess', 'waden'], ['beinbeuger', 'quadrizeps']),
  // Rad und Geraete
  cardio('fahrradergometer', 'Fahrradergometer', 'Upright Stationary Bike', ['quadrizeps'], ['gesaess', 'beinbeuger', 'waden'], 'maschine'),
  cardio('liegeergometer', 'Liegeergometer', 'Recumbent Bike', ['quadrizeps'], ['gesaess', 'beinbeuger'], 'maschine'),
  cardio('indoor-cycling', 'Indoor-Cycling', 'Spinning', ['quadrizeps'], ['gesaess', 'beinbeuger', 'waden'], 'maschine'),
  cardio('radfahren', 'Radfahren (draußen)', 'Outdoor Cycling, Fahrrad', ['quadrizeps'], ['gesaess', 'beinbeuger', 'waden'], 'sonstiges'),
  cardio('air-bike', 'Air-Bike', 'Assault Bike', ['quadrizeps'], ['gesaess', 'beinbeuger', 'schulter_vorne', 'trizeps', 'latissimus'], 'maschine'),
  cardio('crosstrainer', 'Crosstrainer', 'Elliptical Trainer', ['quadrizeps'], ['gesaess', 'beinbeuger', 'waden', 'latissimus', 'brust'], 'maschine'),
  cardio('rudergeraet', 'Rudergerät', 'Rowing Machine, Ruderergometer', ['quadrizeps', 'latissimus'], ['gesaess', 'beinbeuger', 'trapez', 'unterer_ruecken', 'bizeps'], 'maschine'),
  cardio('ski-ergometer', 'Ski-Ergometer', 'SkiErg', ['latissimus', 'trizeps'], ['bauch_oben', 'bauch_unten', 'gesaess'], 'maschine'),
  cardio('treppensteiger', 'Treppensteiger', 'Stair Climber, Stairmaster', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger'], 'maschine', 'zeit'),
  cardio('treppenlaufen', 'Treppenlaufen', 'Stair Running', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger'], 'koerpergewicht', 'zeit'),
  cardio('klettermaschine', 'Klettermaschine', 'Vertical Climber', ['quadrizeps', 'latissimus'], ['gesaess', 'waden', 'schulter_vorne', 'bizeps'], 'maschine', 'zeit'),
  // Wasser
  cardio('kraulschwimmen', 'Kraulschwimmen', 'Freestyle Swimming, Front Crawl', ['latissimus'], ['brust', 'trizeps', 'schulter_vorne', 'schulter_hinten', 'gesaess']),
  cardio('brustschwimmen', 'Brustschwimmen', 'Breaststroke Swimming', ['brust', 'adduktoren'], ['latissimus', 'quadrizeps', 'gesaess', 'schulter_vorne', 'trizeps']),
  cardio('aquajogging', 'Aquajogging', 'Aqua Jogging', ['quadrizeps', 'beinbeuger'], ['gesaess', 'waden'], 'koerpergewicht', 'zeit'),
  // Seil, Koerpergewicht, Boxen
  cardio('seilspringen', 'Seilspringen', 'Jump Rope', ['waden'], ['quadrizeps', 'unterarme'], 'sonstiges', 'zeit'),
  cardio('double-unders', 'Doppelte Seilsprünge', 'Double Unders', ['waden'], ['quadrizeps', 'unterarme'], 'sonstiges', 'wdh'),
  cardio('hampelmann', 'Hampelmann', 'Jumping Jacks', ['waden', 'schulter_seite'], ['quadrizeps', 'gesaess', 'adduktoren'], 'koerpergewicht', 'zeit'),
  cardio('burpees', 'Burpees', 'Burpee', ['quadrizeps', 'brust'], ['gesaess', 'trizeps', 'schulter_vorne', 'waden', 'bauch_oben', 'bauch_unten'], 'koerpergewicht', 'wdh'),
  cardio('mountain-climbers', 'Bergsteiger', 'Bergsteiger', ['bauch_oben', 'bauch_unten'], ['quadrizeps', 'schulter_vorne', 'seitl_bauch'], 'koerpergewicht', 'zeit'),
  cardio('kniehebelauf', 'Kniehebelauf', 'High Knees', ['quadrizeps', 'waden'], ['gesaess', 'bauch_unten'], 'koerpergewicht', 'zeit'),
  cardio('anfersen', 'Anfersen', 'Butt Kicks', ['beinbeuger', 'waden'], ['quadrizeps'], 'koerpergewicht', 'zeit'),
  cardio('battle-ropes', 'Schwungseile', 'Schwungseile', ['schulter_vorne', 'schulter_seite'], ['unterarme', 'bauch_oben', 'seitl_bauch', 'unterer_ruecken', 'latissimus'], 'sonstiges', 'zeit'),
  withAka('Sled Push', { ...ex('schlitten-schieben', 'Schlitten schieben', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger'], 'sonstiges', 'gewicht_wdh', 'cardio', 5), note: LANE_NOTE }),
  withAka('Sled Pull', { ...ex('schlitten-ziehen', 'Schlitten ziehen', ['quadrizeps', 'latissimus'], ['gesaess', 'beinbeuger', 'trapez', 'bizeps', 'unterarme', 'waden'], 'sonstiges', 'gewicht_wdh', 'cardio', 5), note: LANE_NOTE }),
  cardio('baerengang', 'Bärengang', 'Bear Crawl', ['schulter_vorne', 'quadrizeps'], ['bauch_oben', 'bauch_unten', 'trizeps', 'seitl_bauch'], 'koerpergewicht', 'zeit'),
  cardio('schattenboxen', 'Schattenboxen', 'Shadow Boxing', ['schulter_vorne'], ['seitl_bauch', 'trizeps', 'waden'], 'koerpergewicht', 'zeit'),
  cardio('boxsack', 'Boxsack-Training', 'Heavy Bag Training', ['schulter_vorne', 'seitl_bauch'], ['brust', 'trizeps', 'unterarme', 'waden'], 'sonstiges', 'zeit'),
];

/** Seed-Version 12: Uebungen mit Widerstandsband und Kettlebell, hintere und seitliche Schulter, Griffkraft ohne Klimmzugstange */
const BAND_NOTE = 'Ein Band hat kein festes Gewicht, darum zählt die App hier nur Wiederholungen. Schreib dir auf, welches Band du nimmst.';
const band = (id, name, aka, primary, secondary) => withAka(aka, { ...ex(id, name, primary, secondary, 'band', 'wdh'), note: BAND_NOTE });
const glocke = (id, name, aka, primary, secondary) => withAka(aka, ex(id, name, primary, secondary, 'kettlebell', 'gewicht_wdh', 'kraft', 4));
const SEED_12 = [
  band('seitheben-band', 'Seitheben (Band)', 'Band Lateral Raise, Seitheben mit Widerstandsband', ['schulter_seite'], ['trapez']),
  band('face-pulls-band', 'Face Pulls (Band)', 'Band Face Pull, Face Pulls mit Widerstandsband', ['schulter_hinten'], ['trapez']),
  band('curls-band', 'Bizepscurls (Band)', 'Band Curl, Bizepscurls mit Widerstandsband', ['bizeps'], ['unterarme']),
  band('band-auseinanderziehen', 'Band auseinanderziehen', 'Band Pull-Apart, Widerstandsband auseinanderziehen', ['schulter_hinten'], ['trapez']),
  glocke('kb-druecken', 'Einarmiges Kettlebell-Drücken', 'Kettlebell Press, Kettlebell Schulterdrücken, Kugelhantel drücken', ['schulter_vorne'], ['schulter_seite', 'trizeps']),
  glocke('kb-rudern', 'Einarmiges Kettlebell-Rudern', 'Kettlebell Row, Kugelhantel rudern', ['latissimus'], ['trapez', 'schulter_hinten', 'bizeps']),
  glocke('kb-ausfallschritte', 'Ausfallschritte rückwärts (Kettlebell)', 'Kettlebell Reverse Lunge, Goblet Reverse Lunge', ['quadrizeps', 'gesaess'], ['adduktoren', 'beinbeuger']),
  withAka('Inverted Row Face Pull, Bodyweight Face Pull, Face Pulls mit dem eigenen Körpergewicht', ex('face-pulls-stange', 'Face Pulls an der niedrigen Stange', ['schulter_hinten'], ['trapez', 'bizeps'], 'koerpergewicht', 'wdh')),
  // Stand schon in Seed-Version 4 und war mit 10 gestrichen; jetzt breit gegriffen mit der Langhantel (die ID ist dieselbe)
  withAka('Upright Row', ex('rudern-aufrecht', 'Aufrechtes Rudern', ['schulter_seite', 'trapez'], ['bizeps'], 'langhantel')),
  withAka('Bottoms-up Kettlebell Hold', { ...ex('kb-kopfueber-halten', 'Kettlebell kopfüber halten', ['unterarme'], [], 'kettlebell', 'zeit'), note: 'Die App misst hier nur die Zeit. Mit einer schwereren Kettlebell wird die Übung schwerer.' }),
  withAka('Dip Bar Hang, Parallel Bar Hang', ex('barren-aushaengen', 'Aushängen am Barren', ['unterarme'], [], 'koerpergewicht', 'zeit')),
];

/**
 * Seed-Version 13: mehr mit dem Widerstandsband, fuer Kraft, Explosivitaet und zum Dehnen.
 * - Liegestuetze gegen das Band bringen aehnlich viel wie schweres Bankdruecken (Calatayud et al. 2015).
 * - Seitliche Schritte: Je tiefer am Bein das Band sitzt, desto mehr arbeitet das Gesaess (Cambridge et al. 2012).
 * - Spruenge gegen ein Band erfassen wie alle Plyometrie ein Zusatzgewicht, leer = nur Koerpergewicht.
 */
const bandSprung = (id, name, aka, primary, secondary, note) => withAka(aka, { ...ex(id, name, primary, secondary, 'band', 'zusatzgewicht_wdh', 'plyometrie'), note });
const BAND_SPRUNG_NOTE = 'Lass das Gewicht leer: Ein Band hat kein festes Gewicht. Schreib dir auf, welches Band du nimmst.';
const SEED_13 = [
  band('rudern-band', 'Rudern im Sitzen (Band)', 'Seated Band Row, Rudern mit Widerstandsband', ['latissimus'], ['trapez', 'schulter_hinten', 'bizeps']),
  band('latzug-band', 'Latzug im Knien (Band)', 'Kneeling Band Lat Pulldown, Latziehen mit Widerstandsband', ['latissimus'], ['bizeps', 'trapez']),
  band('klimmzuege-band', 'Klimmzüge mit Band', 'Band-Assisted Pull-up, unterstützte Klimmzüge mit Widerstandsband', ['latissimus'], ['bizeps', 'trapez', 'schulter_hinten', 'unterarme']),
  band('liegestuetze-band', 'Liegestütze gegen das Band', 'Banded Push-up, Liegestütze mit Widerstandsband', ['brust'], ['trizeps', 'schulter_vorne']),
  band('schulterdruecken-band', 'Schulterdrücken (Band)', 'Band Overhead Press, Schulterdrücken mit Widerstandsband', ['schulter_vorne'], ['schulter_seite', 'trizeps']),
  band('rdl-band', 'Rumänisches Kreuzheben (Band)', 'Band Romanian Deadlift, RDL mit Widerstandsband', ['beinbeuger', 'gesaess'], ['unterer_ruecken']),
  band('beckenheben-band', 'Beckenheben mit Band', 'Banded Glute Bridge, Glute Bridge mit Miniband', ['gesaess'], ['beinbeuger']),
  band('seitschritte-band', 'Seitliche Schritte mit Band', 'Lateral Band Walk, Monster Walk, Seitgehen mit Miniband', ['gesaess'], ['quadrizeps']),
  band('trizeps-band', 'Trizepsdrücken (Band)', 'Band Triceps Pushdown, Trizepsdrücken mit Widerstandsband', ['trizeps'], []),
  { ...band('aussenrotation-band', 'Außenrotation (Band)', 'Band External Rotation, Rotatorenmanschette mit Widerstandsband', ['schulter_hinten'], []), note: `${CUFF_NOTE('hinteren')} ${BAND_NOTE}` },
  bandSprung('weitsprung-band', 'Weitsprung gegen das Band', 'Band-Resisted Broad Jump, Standweitsprung mit Widerstandsband', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger'], BAND_SPRUNG_NOTE),
  bandSprung('skatersprung-band', 'Skatersprünge gegen das Band', 'Band-Resisted Skater Jump, Lateral Bound mit Widerstandsband', ['gesaess', 'quadrizeps'], ['adduktoren', 'waden'], BAND_SPRUNG_NOTE),
  bandSprung('kniehebelauf-band', 'Kniehebelauf gegen das Band', 'Band-Resisted High Knees, Kniehebelauf mit Widerstandsband', ['quadrizeps', 'gesaess'], ['waden', 'bauch_unten'], 'Jeder Schritt zählt als eine Wiederholung. Lass das Gewicht leer: Ein Band hat kein festes Gewicht.'),
  bandSprung('rumpfdrehung-band', 'Rumpfdrehung (Band)', 'Explosive Band Rotation, Band Rotational Punch, Explosive Rumpfdrehung, Holzhacker mit Widerstandsband', ['seitl_bauch'], ['bauch_oben', 'bauch_unten'], BAND_SPRUNG_NOTE),
  stretch('sprunggelenk-band', 'Sprunggelenk mobilisieren (Band)', 'Banded Ankle Mobilization, Fußgelenk mit Widerstandsband', ['waden'], [], 'wdh',
    'Macht das Sprunggelenk für kurze Zeit beweglicher. Gut direkt vor Kniebeugen, Ausfallschritten und Sprüngen.', 'band'),
  stretch('latdehnung-band', 'Latissimusdehnung mit Band', 'Banded Lat Stretch, Rücken dehnen mit Widerstandsband', ['latissimus'], ['trizeps', 'schulter_hinten'], 'zeit',
    'Dehnt den breiten Rückenmuskel und die Rückseite der Schulter. Gut nach Klimmzügen und Rudern.', 'band'),
  stretch('quad-dehnung-band', 'Oberschenkeldehnung (Band)', 'Prone Quad Stretch, Oberschenkel dehnen in Bauchlage, Quadrizeps dehnen mit Widerstandsband', ['quadrizeps'], [], 'zeit',
    'Dehnt den vorderen Oberschenkel. Weil das Becken aufliegt, weicht es nicht ins Hohlkreuz aus.', 'band'),
  stretch('adduktoren-dehnung-band', 'Innenschenkel dehnen (Band)', 'Supine Adductor Stretch, Innenseite der Oberschenkel dehnen, Adduktoren dehnen mit Widerstandsband', ['adduktoren'], ['beinbeuger'], 'zeit',
    'Dehnt die Innenseite der Oberschenkel im Liegen. Das Band trägt das Bein, du kannst ganz loslassen.', 'band'),
];

/**
 * Seed-Version 14: explosiv mit der Landmine (Langhantel mit einem Ende im Lager am Boden).
 * - Stoss: im Boxen als Test und Training der Schlagkraft erprobt, 20 bis 35 kg mit hoechstem Tempo (Omcirk et al. 2023, 2024).
 * - Ausstossen, Umsetzen mit Drehung und Thruster sind Gewichtheben auf der schraegen Bahn der Landmine: die Kraft kommt aus den Beinen.
 * - Kniebeugensprung: das Ende der Stange haengt zwischen den Beinen, leichtes Gewicht.
 */
const landmine = (id, name, aka, primary, secondary) => withAka(aka, ex(id, name, primary, secondary, 'landmine', 'gewicht_wdh', 'plyometrie'));
const SEED_14 = [
  landmine('landmine-stoss', 'Landmine-Stoß', 'Landmine Punch, Landmine Punch Throw, Schlag mit der Landmine, Explosives Landmine-Drücken', ['schulter_vorne'], ['brust', 'trizeps', 'seitl_bauch', 'gesaess']),
  landmine('landmine-ausstossen', 'Landmine-Ausstoßen', 'Landmine Split Jerk, Landmine Jerk, Landmine Push Press, Schwungdrücken mit der Landmine', ['schulter_vorne', 'quadrizeps'], ['trizeps', 'gesaess', 'waden']),
  landmine('landmine-umsetzen', 'Landmine-Umsetzen mit Drehung', 'Landmine Rotational Clean and Press, Landmine Clean, Umsetzen und Drücken mit der Landmine', ['gesaess', 'schulter_vorne'], ['quadrizeps', 'seitl_bauch', 'trizeps', 'trapez']),
  landmine('landmine-thruster', 'Landmine-Thruster', 'Landmine Squat to Press, Kniebeuge und Drücken mit der Landmine', ['quadrizeps', 'gesaess', 'schulter_vorne'], ['trizeps', 'adduktoren']),
  landmine('landmine-sprung', 'Landmine-Kniebeugensprung', 'Landmine Squat Jump, Landmine Jump Squat, Strecksprung mit der Landmine', ['quadrizeps', 'gesaess'], ['waden', 'adduktoren']),
  landmine('landmine-rotation', 'Landmine-Rotation', 'Landmine Twist, Landmine 180, Landmine Rainbow, Rumpfdrehung mit der Landmine', ['seitl_bauch'], ['bauch_oben', 'bauch_unten', 'schulter_vorne']),
];

/** Bis Seed-Version 13 liefen sie unter einem anderen Equipment: [ID, frueheres Equipment]. Seit 14 sind Kettlebell, Landmine und Widerstandsband eigene Filter */
export const REGEARED = { 14: [
  ['meadows-rudern', 'langhantel'], ['landmine-press', 'langhantel'],
  ...['kettlebell-swings', 'goblet-squat', 'tragen-einseitig', 'tragen-ueber-kopf', 'turkish-get-up', 'jefferson-curl', 'kb-druecken', 'kb-rudern', 'kb-ausfallschritte', 'kb-kopfueber-halten',
    'beinrueckseite-band', 'band-pass-through', 'seitheben-band', 'face-pulls-band', 'curls-band', 'band-auseinanderziehen', ...SEED_13.map((e) => e.id)].map((id) => [id, 'sonstiges']),
] };

/** Uebungen, deren eigentlicher Muskel in der App fehlt: Die Muskelbalance schlaegt sie nicht als passendste Uebung vor */
export const STAND_INS = new Set(['aussenrotation-kabel', 'innenrotation-kabel', 'aussenrotation-band', 'zehenheben']);

/** Nachtraege fuer bestehende Installationen: Seed-Version -> Uebungen, die mit ihr dazukamen (siehe upgradePlan in db.js) */
export const SEED_ADDED = { 4: SEED_4, 5: SEED_5, 6: SEED_6, 7: SEED_7, 8: SEED_8, 12: SEED_12, 13: SEED_13, 14: SEED_14 };
/** IDs aller Nachtraege */
export const ADDED_IDS = new Set(Object.values(SEED_ADDED).flat().map((e) => e.id));
/** Was der Nutzer noch ausprobieren soll: In der Testversion stehen sie in der Liste oben und tragen „Neu“ (isNew). Zum Beispiel SEED_15.map((e) => e.id); leer, wenn alles freigegeben ist */
export const NEW_IDS = new Set();

export const EXERCISES = [
  // ---- Aus dem Trainingsplan (Lower A/B, Upper A/B, „Allgemein“) ----
  ex('hexbar-jumps', 'Hexbar-Sprünge', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger'], 'langhantel', 'gewicht_wdh', 'plyometrie'),
  ex('bss-jumps', 'Bulgarische Kniebeugensprünge', ['quadrizeps', 'gesaess'], ['adduktoren', 'waden'], 'kurzhantel', 'gewicht_wdh', 'plyometrie'),
  ex('beinpresse', 'Beinpresse', ['quadrizeps', 'gesaess'], ['adduktoren'], 'maschine', 'gewicht_wdh', 'kraft', 5),
  ex('rdl', 'Rumänisches Kreuzheben', ['beinbeuger', 'gesaess'], ['unterer_ruecken'], 'langhantel'),
  ex('hip-abduction', 'Abduktorenmaschine', ['gesaess'], [], 'maschine'),
  ex('hip-adduction', 'Adduktorenmaschine', ['adduktoren'], [], 'maschine'),
  ex('leg-extension', 'Beinstrecken', ['quadrizeps'], [], 'maschine'),
  ex('leg-curl', 'Beinbeugen', ['beinbeuger'], [], 'maschine'),
  ex('calf-raise', 'Wadenheben', ['waden'], [], 'maschine'),
  ex('abdominal', 'Bauchmaschine', ['bauch_oben'], ['bauch_unten'], 'maschine'),
  ex('drop-jumps', 'Tiefsprünge', ['quadrizeps', 'waden'], ['gesaess'], 'koerpergewicht', 'zusatzgewicht_wdh', 'plyometrie'),
  ex('pogo-jumps', 'Pogo-Sprünge', ['waden'], ['quadrizeps'], 'koerpergewicht', 'zusatzgewicht_wdh', 'plyometrie'),
  ex('weitsprung', 'Weitsprung', ['quadrizeps', 'gesaess'], ['waden', 'beinbeuger'], 'koerpergewicht', 'zusatzgewicht_wdh', 'plyometrie'),
  ex('hack-squat', 'Hackenschmidt-Kniebeuge', ['quadrizeps'], ['gesaess', 'adduktoren'], 'maschine', 'gewicht_wdh', 'kraft', 5),
  ex('push-press-kh', 'Schwungdrücken (Kurzhantel)', ['schulter_vorne'], ['schulter_seite', 'trizeps', 'quadrizeps'], 'kurzhantel', 'gewicht_wdh', 'plyometrie'),
  ex('explosive-liegestuetze', 'Explosive Liegestütze', ['brust'], ['trizeps', 'schulter_vorne'], 'koerpergewicht', 'zusatzgewicht_wdh', 'plyometrie'),
  ex('schraegbank-lh', 'Schrägbankdrücken', ['brust', 'schulter_vorne'], ['trizeps'], 'langhantel'),
  ex('klimmzuege', 'Klimmzüge', ['latissimus'], ['bizeps', 'trapez', 'schulter_hinten', 'unterarme'], 'koerpergewicht', 'zusatzgewicht_wdh'),
  ex('dips', 'Dips', ['brust', 'trizeps'], ['schulter_vorne'], 'koerpergewicht', 'zusatzgewicht_wdh'),
  ex('butterfly', 'Butterfly', ['brust'], ['schulter_vorne'], 'maschine'),
  ex('rudern-eng', 'Rudern (Griff innen)', ['latissimus'], ['trapez', 'schulter_hinten', 'bizeps'], 'kabel'),
  ex('seitheben', 'Seitheben', ['schulter_seite'], ['trapez'], 'kurzhantel'),
  ex('bizepscurls', 'Bizepscurls', ['bizeps'], ['unterarme'], 'kurzhantel'),
  ex('bankdruecken-lh', 'Flaches Bankdrücken', ['brust'], ['schulter_vorne', 'trizeps'], 'langhantel'),
  ex('rudern-breit', 'Rudern (Griff außen)', ['trapez', 'latissimus'], ['schulter_hinten', 'bizeps'], 'kabel'),
  ex('latzug', 'Latzug', ['latissimus'], ['bizeps', 'trapez'], 'kabel'),
  ex('trizeps-pressdown', 'Trizepsdrücken am Kabelzug', ['trizeps'], [], 'kabel'),
  ex('hammercurls', 'Hammercurls', ['bizeps', 'unterarme'], [], 'kurzhantel'),
  ex('overhead-trizeps', 'Trizepsstrecken über Kopf (Kabelzug)', ['trizeps'], [], 'kabel'),
  ex('kabelholzhacker', 'Kabelholzhacker', ['seitl_bauch'], ['bauch_oben', 'bauch_unten'], 'kabel'),
  ex('kettlebell-swings', 'Kettlebell-Schwünge', ['gesaess', 'beinbeuger'], ['unterer_ruecken', 'bauch_oben', 'bauch_unten'], 'kettlebell', 'gewicht_wdh', 'plyometrie', 4),
  // Plan Dezember 2026 (Seed-Version 2). Muskeln nach EMG-Studien bzw. Trainingsliteratur:
  // Plyo-Liegestuetze = grosser Brustmuskel, Trizeps, vordere Schulter; Kabelrotation und Pallof Press =
  // schraege Bauchmuskeln (Rotation bzw. Anti-Rotation), gerader Bauchmuskel stabilisiert;
  // seitliche Split-Squat-Spruenge = Quadrizeps und Gesaess, dazu Adduktoren und Waden.
  ex('plyo-pushup-plates', 'Explosive Liegestütze auf Scheiben', ['brust'], ['trizeps', 'schulter_vorne'], 'koerpergewicht', 'zusatzgewicht_wdh', 'plyometrie'),
  ex('ss-jumps-seitlich', 'Seitliche Ausfallschrittsprünge', ['quadrizeps', 'gesaess'], ['adduktoren', 'waden'], 'koerpergewicht', 'zusatzgewicht_wdh', 'plyometrie'),
  ex('kabelrotation', 'Kabelrotation', ['seitl_bauch'], ['bauch_oben', 'bauch_unten'], 'kabel'),
  ex('pallof-press', 'Pallof-Drücken', ['seitl_bauch'], ['bauch_oben', 'bauch_unten'], 'kabel'),

  // ---- Grundliste (ohne Doppelungen zum Plan) ----
  ex('kh-bankdruecken', 'Kurzhantel-Bankdrücken', ['brust'], ['schulter_vorne', 'trizeps'], 'kurzhantel'),
  ex('schraegbank-kh', 'Schrägbankdrücken (Kurzhantel)', ['brust', 'schulter_vorne'], ['trizeps'], 'kurzhantel'),
  ex('kabel-flys', 'Fliegende am Kabelzug', ['brust'], ['schulter_vorne'], 'kabel'),
  ex('liegestuetze', 'Liegestütze', ['brust'], ['trizeps', 'schulter_vorne', 'bauch_oben', 'bauch_unten'], 'koerpergewicht', 'wdh'),
  ex('schulterdruecken-kh', 'Schulterdrücken (Kurzhantel)', ['schulter_vorne'], ['schulter_seite', 'trizeps'], 'kurzhantel'),
  ex('reverse-butterfly', 'Umgekehrter Butterfly', ['schulter_hinten'], ['trapez'], 'maschine'),
  ex('face-pulls', 'Face Pulls', ['schulter_hinten'], ['trapez'], 'kabel'),
  ex('sz-stirndruecken', 'SZ-Stirndrücken', ['trizeps'], [], 'langhantel'),
  ex('langhantelrudern', 'Langhantelrudern', ['latissimus', 'trapez'], ['schulter_hinten', 'bizeps', 'unterer_ruecken'], 'langhantel'),
  ex('kh-rudern-einarmig', 'Einarmiges Kurzhantelrudern', ['latissimus'], ['trapez', 'schulter_hinten', 'bizeps'], 'kurzhantel'),
  ex('kreuzheben', 'Kreuzheben', ['gesaess', 'beinbeuger', 'unterer_ruecken'], ['quadrizeps', 'trapez', 'unterarme'], 'langhantel'),
  ex('shrugs', 'Schulterheben (Kurzhantel)', ['trapez'], ['unterarme'], 'kurzhantel'),
  ex('hyperextensions', 'Rückenstrecken', ['unterer_ruecken'], ['gesaess', 'beinbeuger'], 'koerpergewicht', 'zusatzgewicht_wdh'),
  ex('sz-curls', 'SZ-Curls', ['bizeps'], ['unterarme'], 'langhantel'),
  ex('kniebeuge', 'Kniebeuge', ['quadrizeps', 'gesaess'], ['adduktoren', 'unterer_ruecken'], 'langhantel'),
  ex('frontkniebeuge', 'Frontkniebeuge', ['quadrizeps'], ['gesaess', 'bauch_oben', 'bauch_unten'], 'langhantel'),
  ex('bulgarian-split-squats', 'Bulgarische Kniebeuge', ['quadrizeps', 'gesaess'], ['adduktoren', 'beinbeuger'], 'kurzhantel'),
  ex('ausfallschritte', 'Ausfallschritte', ['quadrizeps', 'gesaess'], ['adduktoren', 'beinbeuger'], 'kurzhantel'),
  ex('hip-thrust', 'Hip Thrust', ['gesaess'], ['beinbeuger'], 'langhantel'),
  ex('wadenheben-stehend', 'Wadenheben stehend', ['waden'], [], 'maschine'),
  ex('wadenheben-sitzend', 'Wadenheben sitzend', ['waden'], [], 'maschine'),
  ex('crunches', 'Crunches', ['bauch_oben'], ['bauch_unten'], 'koerpergewicht', 'wdh'),
  ex('beinheben-haengend', 'Hängendes Beinheben', ['bauch_unten'], ['seitl_bauch', 'unterarme', 'bauch_oben'], 'koerpergewicht', 'wdh'),
  ex('plank', 'Plank', ['bauch_oben', 'bauch_unten'], ['seitl_bauch'], 'koerpergewicht', 'zeit'),
  ex('russian-twists', 'Russian Twists', ['seitl_bauch'], ['bauch_oben', 'bauch_unten'], 'koerpergewicht', 'zusatzgewicht_wdh'),
  ex('box-jumps', 'Kastensprünge', ['quadrizeps', 'gesaess'], ['waden'], 'koerpergewicht', 'zusatzgewicht_wdh', 'plyometrie'),

  // ---- Aus der Uebungsdatenbank des Nutzers (Seed-Version 4 bis 8) ----
  ...SEED_4,
  ...SEED_5,
  ...SEED_6,
  ...SEED_7,
  ...SEED_8,

  // ---- Band, Kettlebell, Schulter und Griffkraft (Seed-Version 12) ----
  ...SEED_12,

  // ---- Mehr mit dem Widerstandsband (Seed-Version 13) ----
  ...SEED_13,

  // ---- Explosiv mit der Landmine (Seed-Version 14) ----
  ...SEED_14,

  // ---- Stretching: aus dem Aufwaermen des Nutzers (Seed-Version 3) ----
  stretch('band-pass-through', 'Schulterkreisen mit Band', 'Schultermobilisation mit Band', ['schulter_vorne', 'brust'], ['schulter_hinten', 'latissimus'], 'wdh',
    'Macht die Schultern beweglicher und dehnt Brust und vordere Schulter. Bereitet auf Drücken und Arbeit über Kopf vor.', 'band'),
  stretch('arm-circles', 'Armkreisen', 'Armkreisen', ['schulter_seite', 'schulter_vorne'], ['schulter_hinten', 'trapez'], 'wdh',
    'Wärmt Schultergelenke und Schultermuskeln auf und lockert den oberen Rücken.'),
  stretch('arm-swings', 'Armschwingen', 'Armschwingen', ['brust', 'schulter_hinten'], ['schulter_vorne', 'trapez'], 'wdh',
    'Dehnt Brust und hintere Schulter im Wechsel und bringt Schwung in Schultern und Schulterblätter.'),
  stretch('torso-twist', 'Rumpfdrehen', 'Rumpfrotation', ['seitl_bauch'], ['unterer_ruecken'], 'wdh',
    'Mobilisiert vor allem die Brustwirbelsäule und wärmt die seitlichen Bauchmuskeln auf. Hilft bei allen Drehbewegungen.'),
  stretch('hip-circles', 'Hüftkreisen', 'Hüftkreisen', ['gesaess'], ['adduktoren', 'unterer_ruecken'], 'wdh',
    'Bewegt die Hüftgelenke in alle Richtungen und lockert Gesäß und unteren Rücken.'),
  stretch('wrist-stretch', 'Handgelenke dehnen und kreisen', 'Handgelenke dehnen und kreisen', ['unterarme'], [], 'zeit',
    'Dehnt Beuger und Strecker der Unterarme und bereitet die Handgelenke auf Stützen, Greifen und Drücken vor.'),
  stretch('wall-chest-stretch', 'Brustdehnung an der Wand', 'Brust und Schulter an der Wand dehnen', ['brust'], ['schulter_vorne', 'bizeps'], 'zeit',
    'Dehnt Brust und vordere Schulter und öffnet den Oberkörper, besonders nach langem Sitzen.'),
  stretch('wall-calf-stretch', 'Wadendehnung an der Wand', 'Wade an der Wand dehnen', ['waden'], [], 'zeit',
    'Dehnt Wade und Achillessehne und verbessert die Beugung im Sprunggelenk. Das hilft bei tiefen Kniebeugen und Landungen.'),
  stretch('leg-swings', 'Beinpendel vor und zurück', 'Beinschwingen', ['beinbeuger', 'quadrizeps'], ['gesaess', 'adduktoren'], 'wdh',
    'Dehnt Beinrückseite und Hüftbeuger in der Bewegung und bereitet die Hüfte auf Sprünge und Sprints vor.'),
  stretch('ankle-circles', 'Füße dehnen und kreisen', 'Füße dehnen und kreisen', ['waden'], [], 'zeit',
    'Lockert Sprunggelenke und Fußsohlen. Bereitet die Füße auf Sprünge und schnelle Richtungswechsel vor.'),
  stretch('quad-stretch', 'Dehnung der vorderen Oberschenkel im Stand', 'Oberschenkel vorne dehnen', ['quadrizeps'], [], 'zeit',
    'Dehnt die Vorderseite des Oberschenkels und den Hüftbeuger und schult nebenbei das Gleichgewicht.'),
  stretch('forward-fold', 'Vorbeuge im Stand', 'Vorbeuge im Stand – Hände zu den Füßen', ['beinbeuger'], ['waden', 'unterer_ruecken'], 'zeit',
    'Dehnt die ganze Körperrückseite: Beinbeuger, Waden und unteren Rücken. Erleichtert das Hüftbeugen, z. B. beim Kreuzheben.'),
  stretch('butterfly-stretch', 'Schmetterlingsdehnung', 'Hüfte öffnen im Schneidersitz', ['adduktoren'], ['gesaess'], 'zeit',
    'Dehnt die Innenseite der Oberschenkel und öffnet die Hüfte. Gut für tiefe Kniebeugen und seitliche Ausfallschritte.'),
  stretch('hip-flexor-stretch', 'Hüftbeugerdehnung im Knien', 'Hüftbeuger dehnen im Ausfallschritt', ['quadrizeps'], ['gesaess'], 'zeit',
    'Dehnt den Hüftbeuger, der durch langes Sitzen oft steif wird, und erleichtert die volle Hüftstreckung bei Sprüngen und beim Kreuzheben.'),
  stretch('figure-four-stretch', 'Gesäßdehnung im Liegen', 'Gesäß dehnen', ['gesaess'], [], 'zeit',
    'Dehnt das Gesäß und die tiefen Hüftmuskeln (Außenrotatoren) und macht die Hüfte beweglicher.'),
];

/**
 * Gestrichene Uebungen: Seed-Version -> [ID, Name, mitgelieferte Notiz]. Aus bestehenden Installationen verschwinden sie nur, wenn der Nutzer sie nie benutzt oder veraendert hat.
 * Ohne Namen verschwinden sie immer. Stehen sie in einem Workout oder einer Vorlage, werden sie archiviert, damit der Verlauf stimmt.
 */
export const REMOVED = { 10: [
  ['beinpendel-seitlich', 'Beinpendel seitlich', 'Dehnt die Innenseite der Oberschenkel in der Bewegung und bereitet auf seitliche Schritte vor.'],
  ['pull-through', 'Kabelzug durch die Beine'],
  ['kinn-zurueckziehen', 'Kinn zurückziehen', 'Aktiviert die tiefen Muskeln vorne am Hals und streckt den Nacken. Ein Ausgleich, wenn der Kopf oft nach vorne geschoben ist.'],
  ['medball-rueckwaertswurf', 'Medizinball-Rückwärtswurf über Kopf'],
  ['wadendehnung-gebeugt', 'Wadendehnung mit gebeugtem Knie', 'Dehnt den tiefen Wadenmuskel (Schollenmuskel), den die Dehnung mit gestrecktem Bein kaum erreicht.'],
  ['wandern', 'Wandern'],
], 11: [['wandern']], 13: [['handgelenk-liegestuetze']] };

/**
 * Umbenennungen fuer bestehende Installationen: Seed-Version -> [ID, alter Name]. Der neue Name ist der aus der Liste oben.
 * Umbenannt wird nur, was noch den alten Namen traegt. Die Suche findet auch die alten Namen.
 * Seit 9: ueberall deutsche Namen; Englisch bleibt nur, wo man im Studio nichts anderes sagt (Crunches, Dips, Hip Thrust, Plank).
 */
export const RENAMED = { 9: [
  ['hexbar-jumps', 'Hexbar Jumps'],
  ['bss-jumps', 'Bulgarian Split Squat Jumps'],
  ['hip-abduction', 'Hip Abduction'],
  ['hip-adduction', 'Hip Adduction'],
  ['leg-extension', 'Leg Extension'],
  ['leg-curl', 'Leg Curl'],
  ['calf-raise', 'Calf Raise'],
  ['abdominal', 'Abdominal'],
  ['drop-jumps', 'Drop Jumps'],
  ['pogo-jumps', 'Pogo Jumps'],
  ['pogo-jumps-einbeinig', 'Einbeinige Pogo Jumps'],
  ['hack-squat', 'Hack Squat'],
  ['push-press-kh', 'Push Press (Kurzhantel)'],
  ['push-press-lh', 'Push Press (Langhantel)'],
  ['arnold-press', 'Arnold Press'],
  ['landmine-press', 'Landmine Press'],
  ['kabel-flys', 'Kabel-Flys'],
  ['kabel-flys-oben-unten', 'Kabel-Flys (von oben nach unten)'],
  ['kabel-flys-unten-oben', 'Kabel-Flys (von unten nach oben)'],
  ['shrugs', 'Shrugs'],
  ['shrugs-lh', 'Shrugs (Langhantel)'],
  ['spider-curls', 'Spider Curls'],
  ['bayesian-curls', 'Bayesian Curls'],
  ['reverse-curls', 'Reverse Curls'],
  ['zottman-curls', 'Zottman Curls'],
  ['trizeps-pressdown', 'Trizeps Pressdown'],
  ['trizeps-pressdown-seil', 'Trizeps Pressdown (Seil)'],
  ['trizeps-pressdown-einarmig', 'Trizeps Pressdown (einarmig)'],
  ['overhead-trizeps', 'Overhead Trizepsstrecken'],
  ['overhead-trizeps-kh', 'Overhead Trizepsstrecken (Kurzhantel)'],
  ['goblet-squat', 'Goblet Squat'],
  ['step-ups', 'Step-ups'],
  ['step-up-jumps', 'Explosive Step-up-Sprünge'],
  ['leg-extension-einbeinig', 'Leg Extension (einbeinig)'],
  ['leg-curl-liegend', 'Leg Curl (liegend)'],
  ['leg-curl-ball', 'Leg Curl auf dem Gymnastikball'],
  ['nordic-curls', 'Nordic Curls'],
  ['copenhagen-plank', 'Copenhagen Plank'],
  ['reverse-crunches', 'Reverse Crunches'],
  ['bulgarian-split-squats', 'Bulgarian Split Squats'],
  ['ss-jumps-seitlich', 'Split Squat Jumps (seitlich)'],
  ['kettlebell-swings', 'Kettlebell Swings'],
  ['plyo-pushup-plates', 'Plyo Push-up on Plates'],
  ['pallof-press', 'Pallof Press'],
  ['reverse-butterfly', 'Reverse Butterfly'],
  ['hyperextensions', 'Hyperextensions'],
  ['wadenheben-sitzend', 'Calf Raise sitzend'],
  ['box-jumps', 'Box Jumps'],
  ['box-jumps-sitzend', 'Box Jumps aus dem Sitzen'],
  ['box-jumps-seitlich', 'Seitliche Box Jumps'],
  ['box-jumps-einbeinig', 'Einbeinige Box Jumps'],
  ['sleeper-stretch', 'Sleeper Stretch'],
  ['wall-slides', 'Wall Slides'],
  ['open-book', 'Open Book'],
  ['couch-stretch', 'Couch Stretch'],
  ['happy-baby', 'Happy Baby'],
  ['worlds-greatest-stretch', 'World’s Greatest Stretch'],
  ['cossack-squat', 'Cossack Squat'],
  ['jefferson-curl', 'Jefferson Curl'],
  ['inchworm', 'Inchworm'],
  ['band-pass-through', 'Band Pass-Through'],
  ['arm-circles', 'Arm Circles'],
  ['arm-swings', 'Arm Swings'],
  ['torso-twist', 'Torso Twist'],
  ['hip-circles', 'Hip Circles'],
  ['wrist-stretch', 'Wrist Stretch & Circles'],
  ['wall-chest-stretch', 'Wall Chest Stretch'],
  ['wall-calf-stretch', 'Wall Calf Stretch'],
  ['leg-swings', 'Leg Swings'],
  ['ankle-circles', 'Ankle Circles & Foot Stretch'],
  ['quad-stretch', 'Standing Quad Stretch'],
  ['forward-fold', 'Standing Forward Fold'],
  ['butterfly-stretch', 'Butterfly Stretch'],
  ['hip-flexor-stretch', 'Kneeling Hip Flexor Stretch'],
  ['figure-four-stretch', 'Figure Four Stretch'],
  ['indoor-cycling', 'Indoor Cycling'],
  ['air-bike', 'Air Bike'],
  ['mountain-climbers', 'Mountain Climbers'],
  ['battle-ropes', 'Battle Ropes'],
] };
