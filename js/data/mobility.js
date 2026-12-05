// Mobility-Routinen fuers Aufwaermen (aus dem Trainingsplan des Nutzers, Stand Dezember 2026).
// Vorlagen verweisen per Schluessel darauf (template.mobility); beim Workout-Start wird die Liste
// in die Session kopiert und dort abgehakt (lib/workout.js -> sessionWarmup).

export const MOBILITY = {
  upper: {
    name: 'Upper-Mobility-Routine',
    note: '',
    items: [
      { name: 'Schultermobilisation mit Band' },
      { name: 'Armkreisen' },
      { name: 'Armschwingen' },
      { name: 'Rumpfrotation' },
      { name: 'Hüftkreisen' },
      { name: 'Handgelenke dehnen und kreisen' },
      { name: 'Brust und Schulter an der Wand dehnen', optional: true },
    ],
  },
  lower: {
    name: 'Lower-Mobility-Routine',
    note: 'ohne Schuhe',
    items: [
      { name: 'Rumpfrotation (kurz)' },
      { name: 'Wade an der Wand dehnen' },
      { name: 'Beinschwingen' },
      { name: 'Füße dehnen und kreisen' },
      { name: 'Oberschenkel vorne dehnen' },
      { name: 'Vorbeuge im Stand – Hände zu den Füßen' },
      { name: 'Hüfte öffnen im Schneidersitz' },
      { name: 'Hüftbeuger dehnen im Ausfallschritt' },
      { name: 'Gesäß dehnen' },
    ],
  },
};

/** Auswahl im Vorlagen-Editor: [Schluessel, Beschriftung] */
export const MOBILITY_OPTIONS = [['', 'Keine'], ['upper', 'Upper'], ['lower', 'Lower']];
