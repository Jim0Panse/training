// Was Krafttraining fuer einen Sport tun kann (Teil von „Plan, Sport und Balance“): Bausteine wie Beinkraft oder Schulterschutz und je
// Sportart die vier bis fuenf, die am meisten bringen, das Wichtigste zuerst. Gerechnet wird in lib/coach.js.
//
// BLOCKS: match(uebung) sagt, was dazu zaehlt (auch eigene Uebungen, ueber ihre Muskeln), ex sind die Empfehlungen, die beste zuerst,
// easy die fuer Einsteiger. sets: so viele Saetze pro Woche reichen als Unterstuetzung des Sports. Das ist bewusst wenig: Zum Halten
// genuegt schon ein schwerer Satz je Uebung und Woche (Spiering et al. 2021), und der Sport ermuedet selbst.
// kind je Sportart: 'power' macht im Sport besser, 'protect' schuetzt, 'balance' gleicht aus, was der Sport einseitig belastet.
//
// Woher das kommt (nur was belegt ist, steht in den Texten; ohne Versprechen fuer den Einzelnen):
// - Kraft- und gemischte Programme senken Sportverletzungen deutlich: Lauersen et al. 2018 (6 Studien mit reinem Krafttraining,
//   Risiko etwa ein Drittel). Nordic Curls: etwa halb so viele Zerrungen hinten im Oberschenkel (van Dyk et al. 2019). Copenhagen Plank:
//   41 % weniger Leistenprobleme im Fussball (Haroy et al. 2019). Kreuzband: Vorbeugeprogramme mit Landen, Kraft und Spruengen halbieren
//   die Verletzungen, am besten belegt fuer Frauen (Webster & Hewett 2018). FIFA 11+: Thorborg et al. 2017.
// - Laufen: schweres Krafttraining und Spruenge verbessern die Laufoekonomie (Llanos-Lagos et al. 2024). Rad: Ronnestad & Mujika 2014.
//   Golf: Schlaegerkopfgeschwindigkeit plus 4 bis 5 % (Uthoff et al. 2021). Kampfsport: Schlag- und Trittkraft (PeerJ 2025).
// - Badminton: gut die Haelfte der Verletzungen an den Beinen, am haeufigsten das Sprunggelenk (Meta-Analyse 2024). Tennis: Beine,
//   Ruecken, Schulter; Rumpf- und Aussenrotatoren-Training senkt Ueberlastungen. Handball: Schulterprogramm (Andersson et al. 2017).
//   Schwimmen: Baender-Training der Aussenrotatoren gleicht die Schulter aus. Klettern: Fingerbeuger viel staerker als die Strecker.
//   Rudern: Ruecken ist die haeufigste Beschwerde (Konsens im BJSM 2021). Ski: Kraft von Beinen und Rumpf.

import { $t } from '../lib/i18n.js';

const has = (e, ...ms) => ms.some((m) => e.primary.includes(m));
const isKraft = (e) => e.category === 'kraft';
const one = (...ids) => (e) => ids.includes(e.id);
const LEG_POWER = one('kettlebell-swings', 'umsetzen', 'umsetzen-stossen', 'reissen', 'thruster');
const SINGLE_LEG = one('bulgarian-split-squats', 'ausfallschritte', 'ausfallschritte-rueckwaerts', 'ausfallschritte-gehend', 'ausfallschritte-seitlich', 'step-ups', 'rdl-einbeinig', 'pistol-squat',
  'beckenheben-einbeinig', 'beinpresse-einbeinig', 'bss-jumps', 'ss-jumps-seitlich');

export const BLOCKS = {
  beinkraft: { name: $t('Beinkraft'), sets: 6, region: 'lower', match: (e) => isKraft(e) && has(e, 'quadrizeps') && [...e.primary, ...e.secondary].includes('gesaess'),
    ex: ['kniebeuge', 'bulgarian-split-squats', 'beinpresse', 'frontkniebeuge', 'kreuzheben-trapbar', 'hack-squat', 'goblet-squat', 'ausfallschritte', 'step-ups', 'pistol-squat', 'kniebeuge-ohne-gewicht'],
    easy: ['beinpresse', 'goblet-squat', 'ausfallschritte-rueckwaerts', 'step-ups', 'kniebeuge-ohne-gewicht'] },
  hinten: { name: $t('Hintere Oberschenkel'), sets: 4, region: 'lower', match: (e) => isKraft(e) && has(e, 'beinbeuger'),
    ex: ['nordic-curls', 'rdl', 'leg-curl-liegend', 'leg-curl', 'rdl-kh', 'rdl-einbeinig', 'leg-curl-ball'], easy: ['leg-curl', 'leg-curl-liegend', 'rdl-kh', 'leg-curl-ball', 'rdl-einbeinig'] },
  sprung: { name: $t('Explosivkraft'), sets: 3, region: 'lower', match: (e) => LEG_POWER(e) || (e.category === 'plyometrie' && has(e, 'quadrizeps', 'gesaess', 'waden')),
    ex: ['box-jumps', 'squat-jumps-kh', 'kettlebell-swings', 'weitsprung', 'pogo-jumps', 'umsetzen'], easy: ['box-jumps', 'pogo-jumps', 'kettlebell-swings'] },
  einbeinig: { name: $t('Stabil auf einem Bein'), sets: 3, region: 'lower', match: SINGLE_LEG,
    ex: ['bulgarian-split-squats', 'ausfallschritte-seitlich', 'rdl-einbeinig', 'step-ups', 'ausfallschritte', 'ss-jumps-seitlich'], easy: ['step-ups', 'ausfallschritte-rueckwaerts', 'beckenheben-einbeinig', 'rdl-einbeinig'] },
  waden: { name: $t('Waden und Achillessehne'), sets: 4, region: 'lower', match: (e) => isKraft(e) && has(e, 'waden') && e.id !== 'zehenheben',
    ex: ['wadenheben-stehend', 'wadenheben-einbeinig', 'calf-raise', 'wadenheben-sitzend', 'wadenheben-presse'], easy: ['wadenheben-stehend', 'calf-raise', 'wadenheben-einbeinig'] },
  leiste: { name: $t('Leiste und Innenschenkel'), sets: 2, region: 'lower', match: (e) => isKraft(e) && has(e, 'adduktoren'),
    ex: ['copenhagen-plank', 'hip-adduction', 'ausfallschritte-seitlich'], easy: ['hip-adduction', 'ausfallschritte-seitlich'] },
  rumpf: { name: $t('Rumpfspannung'), sets: 4, region: 'core', match: (e) => isKraft(e) && (has(e, 'bauch_oben', 'bauch_unten', 'seitl_bauch') || e.id === 'farmers-walk'),
    ex: ['pallof-press', 'hollow-hold', 'plank', 'seitstuetz', 'dead-bug', 'bauchroller', 'tragen-einseitig'], easy: ['dead-bug', 'plank', 'seitstuetz', 'pallof-press'] },
  rotation: { name: $t('Kraft aus der Drehung'), sets: 3, region: 'core', match: (e) => has(e, 'seitl_bauch') && e.id !== 'seitstuetz' && e.id !== 'turkish-get-up',
    ex: ['medball-rotationswurf', 'kabelholzhacker', 'kabelrotation', 'pallof-press', 'russian-twists'], easy: ['kabelrotation', 'pallof-press', 'russian-twists'] },
  ruecken: { name: $t('Unterer Rücken'), sets: 3, region: 'core', match: (e) => isKraft(e) && has(e, 'unterer_ruecken'),
    ex: ['hyperextensions', 'kreuzheben', 'bird-dog', 'superman'], easy: ['bird-dog', 'hyperextensions', 'superman'] },
  schulter: { name: $t('Stabile Schulter'), sets: 4, region: 'upper', match: (e) => isKraft(e) && has(e, 'schulter_hinten'),
    ex: ['aussenrotation-kabel', 'face-pulls', 'reverse-butterfly', 'seitheben-vorgebeugt'], easy: ['face-pulls', 'aussenrotation-kabel', 'reverse-butterfly', 'seitheben-vorgebeugt'] },
  zug: { name: $t('Zugkraft'), sets: 6, region: 'upper', match: (e) => isKraft(e) && has(e, 'latissimus') && !has(e, 'brust'),
    ex: ['klimmzuege', 'langhantelrudern', 'latzug', 'kh-rudern-einarmig', 'rudern-eng', 'rudern-umgekehrt'], easy: ['latzug', 'rudern-eng', 'kh-rudern-einarmig', 'klimmzuege-unterstuetzt', 'rudern-umgekehrt'] },
  druck: { name: $t('Druckkraft'), sets: 5, region: 'upper', match: (e) => isKraft(e) && has(e, 'brust', 'schulter_vorne') && !has(e, 'latissimus'),
    ex: ['bankdruecken-lh', 'kh-bankdruecken', 'schulterdruecken-kh', 'liegestuetze', 'brustpresse'], easy: ['brustpresse', 'kh-bankdruecken', 'liegestuetze-knie', 'liegestuetze'] },
  griff: { name: $t('Griffkraft'), sets: 3, region: 'upper', match: (e) => isKraft(e) && has(e, 'unterarme') && e.id !== 'handgelenkcurls-umgekehrt',
    ex: ['farmers-walk', 'aushaengen', 'plate-pinch', 'handgelenkcurls'], easy: ['farmers-walk', 'aushaengen', 'handgelenkcurls'] },
  strecker: { name: $t('Unterarmstrecker'), sets: 3, region: 'upper', match: one('handgelenkcurls-umgekehrt', 'reverse-curls', 'zottman-curls'),
    ex: ['handgelenkcurls-umgekehrt', 'reverse-curls', 'zottman-curls'], easy: ['handgelenkcurls-umgekehrt', 'reverse-curls'] },
};

export const KIND = { power: $t('Macht dich besser'), protect: $t('Schützt'), balance: $t('Gleicht aus') };

/**
 * Je Sportart: need: [Baustein, Art, warum], das Wichtigste zuerst. side: was der Sport einseitig belastet, over: diese Muskeln
 * (Figur auf der Sportseite), against: die Bausteine dagegen, one: man arbeitet vor allem mit einer Seite.
 */
export const SPORT_NEEDS = {
  badminton: {
    need: [
      ['beinkraft', 'power', $t('Tiefe Ausfallschritte und der schnelle Weg zurück zur Mitte kosten vor allem Beinkraft.')],
      ['einbeinig', 'protect', $t('Sprunggelenk und Knie sind im Badminton am häufigsten verletzt. Einbeinige Übungen machen sie stabiler.')],
      ['schulter', 'balance', $t('Schmettern stärkt vor allem die Vorderseite der Schulter. Die Rückseite hält sie in der Mitte.')],
      ['sprung', 'power', $t('Für Sprungschmetterbälle und den ersten schnellen Schritt.')],
      ['rumpf', 'power', $t('Der Rumpf bringt die Kraft aus den Beinen in den Schlag.')],
    ],
    side: { text: $t('Schlagarm und Ausfallbein arbeiten viel mehr als die andere Seite.'), over: ['schulter_vorne', 'unterarme', 'quadrizeps'], against: ['schulter', 'einbeinig'], one: true },
  },
  tennis: {
    need: [
      ['rotation', 'power', $t('Aufschlag und Vorhand holen ihr Tempo aus der Drehung des Rumpfs.')],
      ['schulter', 'balance', $t('Aufschläge stärken vor allem die Vorderseite der Schulter. Die Rückseite bremst den Arm ab.')],
      ['beinkraft', 'power', $t('Für schnelle Starts, tiefe Bälle und den Abdruck beim Aufschlag.')],
      ['strecker', 'protect', $t('Der Unterarm fängt jeden Schlag ab. Seine Strecker kommen im Training oft zu kurz.')],
      ['einbeinig', 'protect', $t('Etwa die Hälfte der Tennisverletzungen trifft die Beine. Stabil auf einem Bein hilft beim Stoppen und Drehen.')],
    ],
    side: { text: $t('Schlagarm, Schulter und eine Seite des Rumpfs arbeiten viel mehr als die andere.'), over: ['schulter_vorne', 'unterarme', 'seitl_bauch'], against: ['schulter', 'strecker', 'rotation'], one: true },
  },
  tischtennis: {
    need: [
      ['rotation', 'power', $t('Topspins kommen aus Hüfte und Rumpf, nicht nur aus dem Arm.')],
      ['beinkraft', 'power', $t('Tief stehen und seitlich schnell sein braucht ausdauernde Beine.')],
      ['ruecken', 'protect', $t('Die gebeugte Haltung am Tisch belastet den unteren Rücken.')],
      ['schulter', 'balance', $t('Die Rückseite der Schulter gleicht die vielen Schläge nach vorn aus.')],
    ],
    side: { text: $t('Du stehst leicht gebeugt und schlägst fast nur mit einem Arm.'), over: ['schulter_vorne', 'unterarme', 'unterer_ruecken'], against: ['schulter', 'ruecken'], one: true },
  },
  fussball: {
    need: [
      ['hinten', 'protect', $t('Zerrungen hinten im Oberschenkel sind typisch. Mit Nordic Curls gab es in Studien nur etwa halb so viele.')],
      ['leiste', 'protect', $t('Der Copenhagen Plank senkte Leistenprobleme bei Fußballern um rund 40 %.')],
      ['beinkraft', 'power', $t('Für Sprints, Zweikämpfe und einen harten Schuss.')],
      ['sprung', 'power', $t('Für Kopfbälle und die ersten Meter im Sprint.')],
      ['einbeinig', 'protect', $t('Drehen und Landen auf einem Bein fordert das Knie. Kraft und Kontrolle schützen es.')],
    ],
    side: { text: $t('Schießen belastet Vorderseite und Leiste, der Oberkörper macht wenig.'), over: ['quadrizeps', 'adduktoren'], against: ['hinten', 'leiste'], one: true },
  },
  basketball: {
    need: [
      ['sprung', 'power', $t('Für Korbleger, Rebounds und Blocks.')],
      ['beinkraft', 'power', $t('Kraft in den Beinen ist die Grundlage jedes Sprungs.')],
      ['einbeinig', 'protect', $t('Sauberes Landen und Stoppen entlastet Knie und Sprunggelenk.')],
      ['hinten', 'balance', $t('Springen fordert vor allem die Vorderseite der Beine. Die Rückseite hält das Knie mit.')],
      ['rumpf', 'power', $t('Mit Körperspannung bleibst du in der Luft und im Zweikampf stabil.')],
    ],
    side: { text: $t('Viele Sprünge belasten die Vorderseite der Oberschenkel und die Kniesehne.'), over: ['quadrizeps', 'waden'], against: ['hinten', 'einbeinig'] },
  },
  volleyball: {
    need: [
      ['sprung', 'power', $t('Für Angriff und Block zählt, wie hoch du kommst.')],
      ['schulter', 'protect', $t('Angriffsschläge belasten die Schulter. Ihre Rückseite bremst den Arm ab.')],
      ['einbeinig', 'protect', $t('Sauberes Landen entlastet Knie und Sprunggelenk.')],
      ['beinkraft', 'power', $t('Kraft in den Beinen ist die Grundlage jedes Sprungs.')],
      ['rumpf', 'power', $t('In der Luft bringt der Rumpf die Kraft in den Schlagarm.')],
    ],
    side: { text: $t('Viele Sprünge fordern die Kniesehne, das Schlagen immer denselben Arm.'), over: ['quadrizeps', 'schulter_vorne'], against: ['schulter', 'einbeinig'], one: true },
  },
  handball: {
    need: [
      ['schulter', 'protect', $t('Werfen belastet die Schulter. Ein Programm für ihre Rückseite senkte Schulterprobleme bei Handballern.')],
      ['einbeinig', 'protect', $t('Täuschungen und Landungen fordern das Knie. Kraft und Kontrolle auf einem Bein schützen es.')],
      ['rotation', 'power', $t('Ein harter Wurf kommt aus der Drehung von Hüfte und Rumpf.')],
      ['sprung', 'power', $t('Für den Sprungwurf und schnelle Gegenstöße.')],
      ['beinkraft', 'power', $t('Für Zweikämpfe, Starts und Stopps.')],
    ],
    side: { text: $t('Wurfarm und eine Seite des Rumpfs arbeiten viel mehr als die andere.'), over: ['schulter_vorne', 'brust', 'seitl_bauch'], against: ['schulter', 'rotation'], one: true },
  },
  laufen: {
    need: [
      ['beinkraft', 'power', $t('Schweres Beintraining macht sparsamer: Du brauchst beim gleichen Tempo weniger Energie.')],
      ['waden', 'protect', $t('Waden und Achillessehne tragen bei jedem Schritt ein Vielfaches deines Gewichts.')],
      ['sprung', 'power', $t('Kurze Sprünge machen den Schritt federnder.')],
      ['hinten', 'protect', $t('Die Rückseite der Oberschenkel bremst das Bein bei jedem Schritt ab.')],
      ['rumpf', 'power', $t('Ein fester Rumpf hält die Haltung, wenn du müde wirst.')],
    ],
    side: { text: $t('Laufen fordert nur die Beine, immer in derselben Bewegung. Der Oberkörper kommt zu kurz.'), over: ['waden', 'quadrizeps', 'beinbeuger'], against: ['rumpf', 'einbeinig'] },
  },
  radfahren: {
    need: [
      ['beinkraft', 'power', $t('Schweres Krafttraining neben dem Rad macht am Berg und im Sprint schneller.')],
      ['hinten', 'balance', $t('Treten fordert vor allem die Vorderseite der Oberschenkel.')],
      ['ruecken', 'protect', $t('Die gebeugte Haltung belastet den unteren Rücken.')],
      ['zug', 'balance', $t('Rudern und Latzug richten den Oberkörper nach langen Fahrten wieder auf.')],
      ['rumpf', 'power', $t('Ein fester Rumpf bringt mehr Kraft aufs Pedal.')],
    ],
    side: { text: $t('Du sitzt lange gebeugt, und die Vorderseite der Beine macht die meiste Arbeit.'), over: ['quadrizeps', 'unterer_ruecken'], against: ['hinten', 'zug', 'ruecken'] },
  },
  schwimmen: {
    need: [
      ['zug', 'power', $t('Jeder Zug durchs Wasser kommt aus dem breiten Rückenmuskel.')],
      ['schulter', 'balance', $t('Kraulen stärkt vor allem die Vorderseite der Schulter. Die Rückseite hält sie gesund.')],
      ['rumpf', 'power', $t('Mit Körperspannung liegst du flacher im Wasser.')],
      ['sprung', 'power', $t('Für Start und Wende zählt der explosive Abstoß.')],
      ['beinkraft', 'power', $t('Kräftige Beine helfen beim Abstoß und beim Beinschlag.')],
    ],
    side: { text: $t('Tausende Armzüge ziehen die Schultern nach vorn.'), over: ['latissimus', 'schulter_vorne', 'brust'], against: ['schulter'] },
  },
  klettern: {
    need: [
      ['druck', 'balance', $t('Klettern ist fast nur Ziehen. Drücken hält die Schulter im Gleichgewicht.')],
      ['strecker', 'balance', $t('Die Fingerbeuger sind bei Kletterern um ein Vielfaches stärker als die Strecker.')],
      ['schulter', 'protect', $t('Eine stabile Schulter schützt bei weiten Zügen und im Überhang.')],
      ['rumpf', 'power', $t('Körperspannung hält die Füße an der Wand.')],
      ['zug', 'power', $t('Mehr Zugkraft macht kleine Griffe leichter.')],
    ],
    side: { text: $t('Klettern ist fast nur Ziehen und Greifen.'), over: ['unterarme', 'latissimus', 'bizeps'], against: ['druck', 'strecker'] },
  },
  kampfsport: {
    need: [
      ['rotation', 'power', $t('Schläge und Tritte holen ihre Kraft aus der Drehung.')],
      ['beinkraft', 'power', $t('Der Druck vom Boden beginnt in den Beinen.')],
      ['sprung', 'power', $t('Schnelle Aktionen brauchen Explosivkraft.')],
      ['schulter', 'protect', $t('Eine stabile Schulter hält Schlägen, Würfen und Griffen stand.')],
      ['rumpf', 'protect', $t('Ein fester Rumpf steckt Treffer besser weg.')],
    ],
    side: { text: $t('Die Kampfstellung ist einseitig, und Schlagen fordert die Vorderseite der Schultern.'), over: ['schulter_vorne', 'brust', 'seitl_bauch'], against: ['schulter', 'rotation'], one: true },
  },
  golf: {
    need: [
      ['beinkraft', 'power', $t('Der Schwung beginnt am Boden. Krafttraining brachte in Studien 4 bis 5 % mehr Schlägerkopftempo.')],
      ['rotation', 'power', $t('Die Drehung überträgt die Kraft auf den Schläger.')],
      ['ruecken', 'protect', $t('Der untere Rücken macht Golfern oft Beschwerden. Kräftig verträgt er die Drehung besser.')],
      ['griff', 'power', $t('Ein fester Griff führt den Schläger sicher durch den Ball.')],
    ],
    side: { text: $t('Der Schwung dreht immer in dieselbe Richtung.'), over: ['seitl_bauch', 'unterer_ruecken'], against: ['rotation', 'ruecken'], one: true },
  },
  rudern: {
    need: [
      ['beinkraft', 'power', $t('Der größte Teil des Schlags kommt aus den Beinen.')],
      ['ruecken', 'protect', $t('Der untere Rücken ist die häufigste Beschwerde beim Rudern. Kräftig hält er lange Einheiten aus.')],
      ['rumpf', 'protect', $t('Der Rumpf bringt die Kraft der Beine in die Arme und entlastet den Rücken.')],
      ['druck', 'balance', $t('Rudern ist Ziehen. Drücken gleicht den Oberkörper aus.')],
      ['hinten', 'power', $t('Die Rückseite der Beine streckt die Hüfte im Schlag.')],
    ],
    side: { text: $t('Rudern ist Ziehen und Beugen des Rückens, tausende Male hintereinander.'), over: ['latissimus', 'trapez', 'unterer_ruecken'], against: ['druck', 'rumpf'] },
  },
  skifahren: {
    need: [
      ['beinkraft', 'power', $t('Lange Abfahrten in der Hocke kosten vor allem Kraft im Oberschenkel.')],
      ['hinten', 'protect', $t('Die Rückseite der Oberschenkel hält das Knie mit.')],
      ['einbeinig', 'protect', $t('In jeder Kurve trägt ein Bein fast alles.')],
      ['rumpf', 'power', $t('Ein fester Rumpf hält dich über dem Ski.')],
    ],
    side: { text: $t('Die Hocke fordert fast nur die Vorderseite der Oberschenkel.'), over: ['quadrizeps'], against: ['hinten'] },
  },
  turnen: {
    need: [
      ['rumpf', 'power', $t('Fast jedes Element lebt von Körperspannung.')],
      ['zug', 'power', $t('Für Reck, Ringe und Barren.')],
      ['druck', 'power', $t('Für Handstand, Stütz und Boden.')],
      ['schulter', 'protect', $t('Stützen und Hängen fordern die Schulter von allen Seiten.')],
      ['sprung', 'power', $t('Für Absprünge und saubere Landungen.')],
    ],
    side: { text: $t('Handgelenke und Schultern tragen ständig das ganze Gewicht.'), over: ['schulter_vorne', 'unterarme'], against: ['schulter'] },
  },
};
