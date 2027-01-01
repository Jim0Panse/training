// Welche vorgespeicherten Uebungen sich ein Geraet teilen. Beim Tauschen stehen sie
// darum gesondert unten (lib/substitutes.js): Ist es besetzt, helfen sie nicht. Stehen muss hier nur, was wirklich am selben Platz gemacht wird: Kurzhanteln,
// Matten und Maschinen mit nur einer Uebung brauchen keinen Eintrag.

const STATIONS = {
  beinpresse: ['beinpresse', 'beinpresse-einbeinig', 'wadenheben-presse'],
  beinstrecker: ['leg-extension', 'leg-extension-einbeinig'],
  multipresse: ['bankdruecken-multipresse', 'schraegbank-multipresse', 'schulterdruecken-multipresse', 'kniebeuge-multipresse', 'rudern-umgekehrt'],
  bankablage: ['bankdruecken-lh', 'bankdruecken-eng'],
  kniebeugenstaender: ['kniebeuge', 'frontkniebeuge', 'box-kniebeuge', 'good-mornings', 'kreuzheben-ablage', 'schulterdruecken-lh', 'push-press-lh', 'thruster'],
  butterfly: ['butterfly', 'reverse-butterfly'],
  latzug: ['latzug', 'latzug-eng', 'latzug-untergriff', 'latzug-einarmig'],
  ruderzug: ['rudern-eng', 'rudern-breit', 'kabelrudern-einarmig'],
  kabelzug: [
    'kabel-flys', 'kabel-flys-oben-unten', 'kabel-flys-unten-oben', 'ueberzug-kabel', 'face-pulls',
    'seitheben-kabel', 'frontheben-kabel', 'aussenrotation-kabel', 'innenrotation-kabel',
    'bizepscurls-kabel', 'hammercurls-seil', 'bayesian-curls',
    'trizeps-pressdown', 'trizeps-pressdown-seil', 'trizeps-pressdown-einarmig', 'overhead-trizeps',
    'kickback-kabel', 'crunches-kabel', 'kabelholzhacker', 'kabelrotation', 'pallof-press',
  ],
  klimmzugstange: ['klimmzuege', 'klimmzuege-untergriff', 'klimmzuege-neutral', 'klimmzuege-negativ', 'aushaengen', 'beinheben-haengend', 'knieheben-haengend'],
  dipbarren: ['dips', 'dips-trizeps', 'barren-aushaengen'],
  hilfsmaschine: ['dips-unterstuetzt', 'klimmzuege-unterstuetzt'],
  landmine: ['landmine-press', 'meadows-rudern', 'landmine-stoss', 'landmine-ausstossen', 'landmine-umsetzen', 'landmine-thruster', 'landmine-sprung', 'landmine-rotation'],
  trapbar: ['kreuzheben-trapbar', 'hexbar-jumps'],
  kasten: ['box-jumps', 'box-jumps-sitzend', 'box-jumps-seitlich', 'box-jumps-einbeinig', 'box-landung', 'drop-jumps', 'step-up-jumps', 'step-ups'],
  laufband: ['laufband', 'laufband-berg', 'laufband-intervalle'],
  schlitten: ['schlitten-schieben', 'schlitten-ziehen'],
};

/** Uebungs-ID -> Geraet */
export const STATION = Object.fromEntries(Object.entries(STATIONS).flatMap(([st, ids]) => ids.map((id) => [id, st])));

/** Ausdauer, die es im Gym nicht gibt: kein Ersatz fuer ein besetztes Geraet */
export const OUTSIDE = new Set(['laufen', 'bergsprints', 'radfahren', 'kraulschwimmen', 'brustschwimmen', 'aquajogging']);
