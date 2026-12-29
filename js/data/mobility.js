// Mitgelieferte Mobility-Routinen fuers Aufwaermen, aufgebaut aus den Uebungen der Datenbank. Sie gelten, solange der Nutzer
// an seinen Routinen nichts geaendert hat; danach steht seine ganze Liste in settings.routines (lib/routines.js).
// Vorlagen verweisen per ID darauf (template.mobility). Namen und Notizen sind deutsch wie alle mitgelieferten Daten und
// stehen fuer die Uebersetzung in SEED_TEXTS (i18n/en-exercises.js).

const ex = (exerciseId, more) => ({ exerciseId, ...more });

export const ROUTINES = [
  { id: 'upper', name: 'Oberkörper', note: '', items: [
    ex('band-pass-through'), ex('arm-circles'), ex('arm-swings'), ex('torso-twist'), ex('hip-circles'), ex('wrist-stretch'),
    ex('wall-chest-stretch', { optional: true }),
  ] },
  { id: 'lower', name: 'Unterkörper', note: 'ohne Schuhe', items: [
    ex('torso-twist'), ex('wall-calf-stretch'), ex('leg-swings'), ex('ankle-circles'), ex('quad-stretch'), ex('forward-fold'),
    ex('butterfly-stretch'), ex('hip-flexor-stretch'), ex('figure-four-stretch'),
  ] },
  { id: 'full', name: 'Ganzkörper', note: '', items: [
    ex('arm-circles'), ex('arm-swings'), ex('torso-twist'), ex('hip-circles'), ex('leg-swings'), ex('hip-flexor-stretch'),
  ] },
];
