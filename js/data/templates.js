// Vorgespeicherte Workouts aus dem Trainingsplan des Nutzers (Stand Dezember 2026, Seed-Version 2).
// Aufwaermen: Cardio-Hinweis (warmup) + Mobility-Routine (mobility, Schluessel aus data/mobility.js).
// Klimmzuege/Dips: Aufwaermsatz ohne Zusatzgewicht (kommt automatisch), dann 2 Arbeitssaetze.
// startKg: Gewicht aus dem ersten Plan, nur Platzhalter, solange es fuer die Uebung kein „letztes Mal“ gibt.
// Aenderungen hier erreichen bestehende Installationen nur ueber SEED_VERSION in db.js.

const WARMUP_UPPER = '3–5 min Crosstrainer, bis du leicht schwitzt';
const WARMUP_LOWER = '3–5 min Laufband, bis du leicht schwitzt – letzte Minute rückwärts (2,5 km/h, 5 % Steigung)';
const BW_WARMUP = 'Aufwärmsatz ohne Zusatzgewicht';
const CHEST_HEIGHT = 'Auf Brusthöhe ausführen';

function item(exerciseId, sets, reps, extra = {}) {
  return {
    exerciseId, sets, repsMin: reps, repsMax: reps,
    supersetGroup: extra.ss ?? null,
    note: extra.note ?? '',
    startKg: extra.kg ?? null,
  };
}

export const TEMPLATES = [
  {
    id: 'lower-a', name: 'Lower A', builtIn: true, order: 0,
    note: '', warmup: WARMUP_LOWER, mobility: 'lower',
    items: [
      item('hexbar-jumps', 3, 5),
      item('bss-jumps', 3, 5, { note: 'Nicht zu viel Gewicht' }),
      item('beinpresse', 3, 8, { kg: 300 }),
      item('rdl', 3, 8, { kg: 80 }),
      item('hip-abduction', 2, 12, { ss: 'A', kg: 80 }),
      item('hip-adduction', 2, 12, { ss: 'A', kg: 60 }),
      item('leg-extension', 2, 8, { kg: 75 }),
      item('leg-curl', 2, 8, { kg: 70 }),
      item('calf-raise', 3, 12, { kg: 42 }),
      item('abdominal', 3, 12, { kg: 40 }),
    ],
  },
  {
    id: 'lower-b', name: 'Lower B', builtIn: true, order: 1,
    note: '', warmup: WARMUP_LOWER, mobility: 'lower',
    items: [
      item('hexbar-jumps', 3, 5),
      item('ss-jumps-seitlich', 3, 5),
      item('hack-squat', 3, 8, { kg: 30 }),
      item('rdl', 3, 8, { kg: 80 }),
      item('hip-abduction', 2, 12, { ss: 'A', kg: 80 }),
      item('hip-adduction', 2, 12, { ss: 'A', kg: 60 }),
      item('leg-extension', 2, 8, { kg: 75 }),
      item('leg-curl', 2, 8, { kg: 70 }),
      item('wadenheben-sitzend', 3, 12),
      item('abdominal', 3, 12, { kg: 40 }),
    ],
  },
  {
    id: 'upper-a', name: 'Upper A', builtIn: true, order: 2,
    note: '', warmup: WARMUP_UPPER, mobility: 'upper',
    items: [
      item('push-press-kh', 3, 5),
      item('plyo-pushup-plates', 3, 5),
      item('schraegbank-lh', 3, 8),
      item('klimmzuege', 2, 8, { note: BW_WARMUP }),
      item('dips', 2, 8, { note: BW_WARMUP }),
      item('rudern-breit', 2, 8),
      item('reverse-butterfly', 2, 8),
      item('bizepscurls', 2, 8, { note: 'Frei im Stehen' }),
      item('kabelrotation', 2, 8, { note: CHEST_HEIGHT }),
      item('pallof-press', 2, 8),
    ],
  },
  {
    id: 'upper-b', name: 'Upper B', builtIn: true, order: 3,
    note: '', warmup: WARMUP_UPPER, mobility: 'upper',
    items: [
      item('push-press-kh', 3, 5),
      item('plyo-pushup-plates', 3, 5),
      item('bankdruecken-lh', 3, 8),
      item('rudern-breit', 3, 8),
      item('butterfly', 2, 8),
      item('latzug', 2, 8),
      item('kabelrotation', 2, 8, { note: CHEST_HEIGHT }),
      item('pallof-press', 2, 8),
      item('hammercurls', 2, 8),
      item('overhead-trizeps', 2, 8),
    ],
  },
];
