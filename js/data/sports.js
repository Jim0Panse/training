// Vorlagen fuer den Hauptsport: typisch beanspruchte Muskeln und Belastung. Eine Vorlage fuellt nur
// vor, alles bleibt auf der Seite „Hauptsport“ frei aenderbar, auch der Name.
// primary: zaehlt voll, secondary: halb (wie Haupt- und Nebenmuskeln einer Uebung).

export const SPORT_PRESETS = [
  { id: 'badminton', name: 'Badminton', intensity: 'mittel',
    primary: ['quadrizeps', 'gesaess', 'waden'],
    secondary: ['adduktoren', 'beinbeuger', 'schulter_vorne', 'schulter_seite', 'unterarme', 'seitl_bauch'] },
  { id: 'tennis', name: 'Tennis', intensity: 'mittel',
    primary: ['quadrizeps', 'waden', 'schulter_vorne'],
    secondary: ['gesaess', 'adduktoren', 'schulter_seite', 'unterarme', 'seitl_bauch'] },
  { id: 'tischtennis', name: 'Tischtennis', intensity: 'locker',
    primary: ['quadrizeps', 'waden'],
    secondary: ['schulter_vorne', 'unterarme', 'seitl_bauch'] },
  { id: 'fussball', name: 'Fußball', intensity: 'intensiv',
    primary: ['quadrizeps', 'beinbeuger', 'waden'],
    secondary: ['gesaess', 'adduktoren', 'seitl_bauch'] },
  { id: 'basketball', name: 'Basketball', intensity: 'intensiv',
    primary: ['quadrizeps', 'gesaess', 'waden'],
    secondary: ['beinbeuger', 'schulter_vorne', 'trizeps', 'unterarme'] },
  { id: 'volleyball', name: 'Volleyball', intensity: 'mittel',
    primary: ['quadrizeps', 'waden', 'schulter_vorne'],
    secondary: ['gesaess', 'schulter_seite', 'trizeps', 'unterarme', 'seitl_bauch'] },
  { id: 'handball', name: 'Handball', intensity: 'intensiv',
    primary: ['quadrizeps', 'waden', 'schulter_vorne'],
    secondary: ['gesaess', 'beinbeuger', 'brust', 'trizeps', 'seitl_bauch'] },
  { id: 'laufen', name: 'Laufen', intensity: 'mittel',
    primary: ['quadrizeps', 'beinbeuger', 'waden'],
    secondary: ['gesaess'] },
  { id: 'radfahren', name: 'Radfahren', intensity: 'mittel',
    primary: ['quadrizeps', 'gesaess'],
    secondary: ['waden', 'beinbeuger'] },
  { id: 'schwimmen', name: 'Schwimmen', intensity: 'mittel',
    primary: ['latissimus', 'schulter_vorne', 'schulter_seite'],
    secondary: ['trizeps', 'brust', 'trapez', 'bauch_oben'] },
  { id: 'klettern', name: 'Klettern', intensity: 'intensiv',
    primary: ['unterarme', 'latissimus', 'bizeps'],
    secondary: ['trapez', 'schulter_hinten', 'bauch_oben', 'bauch_unten'] },
  { id: 'kampfsport', name: 'Kampfsport', intensity: 'intensiv',
    primary: ['schulter_vorne', 'quadrizeps', 'seitl_bauch'],
    secondary: ['brust', 'trizeps', 'gesaess', 'waden', 'bauch_oben'] },
];

/** Hauptsport aus einer Vorlage, ohne Trainingszeiten */
export function sportFromPreset(p) {
  return { name: p.name, primary: [...p.primary], secondary: [...p.secondary], intensity: p.intensity, countWeek: true, schedule: [] };
}

/** Vorbelegung fuer neue und bestehende Installationen (db.js, DEFAULT_SETTINGS) */
export const DEFAULT_SPORT = sportFromPreset(SPORT_PRESETS[0]);
