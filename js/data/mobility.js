// Mobility-Routinen fuers Aufwaermen.
// Vorlagen verweisen per Schluessel darauf (template.mobility); beim Workout-Start wird die Liste
// in die Session kopiert und dort abgehakt (lib/workout.js -> sessionWarmup).

import { $t } from '../lib/i18n.js';

export const MOBILITY = {
  upper: {
    name: $t('Upper-Mobility-Routine'),
    note: '',
    items: [
      { name: $t('Schultermobilisation mit Band') },
      { name: $t('Armkreisen') },
      { name: $t('Armschwingen') },
      { name: $t('Rumpfrotation') },
      { name: $t('Hüftkreisen') },
      { name: $t('Handgelenke dehnen und kreisen') },
      { name: $t('Brust und Schulter an der Wand dehnen'), optional: true },
    ],
  },
  lower: {
    name: $t('Lower-Mobility-Routine'),
    note: $t('ohne Schuhe'),
    items: [
      { name: $t('Rumpfrotation (kurz)') },
      { name: $t('Wade an der Wand dehnen') },
      { name: $t('Beinschwingen') },
      { name: $t('Füße dehnen und kreisen') },
      { name: $t('Oberschenkel vorne dehnen') },
      { name: $t('Vorbeuge im Stand – Hände zu den Füßen') },
      { name: $t('Hüfte öffnen im Schneidersitz') },
      { name: $t('Hüftbeuger dehnen im Ausfallschritt') },
      { name: $t('Gesäß dehnen') },
    ],
  },
  full: {
    name: $t('Ganzkörper-Mobility-Routine'),
    note: '',
    items: [
      { name: $t('Armkreisen') },
      { name: $t('Armschwingen') },
      { name: $t('Rumpfrotation') },
      { name: $t('Hüftkreisen') },
      { name: $t('Beinschwingen') },
      { name: $t('Hüftbeuger dehnen im Ausfallschritt') },
    ],
  },
};

/** Auswahl im Vorlagen-Editor: [Schluessel, Beschriftung] */
export const MOBILITY_OPTIONS = [['', $t('Keine##Routine')], ['upper', $t('Upper')], ['lower', $t('Lower')], ['full', $t('Ganzkörper')]];
