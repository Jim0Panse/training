// Vorlagen fuer den Hauptsport: typisch beanspruchte Muskeln und Belastung. Eine Vorlage fuellt nur
// vor; Muskeln und Belastung bleiben auf der Seite „Hauptsport“ frei aenderbar. icon: Bild in icons.js.
// primary: zaehlt voll, secondary: halb (wie Haupt- und Nebenmuskeln einer Uebung).

export const SPORT_PRESETS = [
  { id: 'badminton', name: 'Badminton', icon: 'sp_badminton', intensity: 'mittel',
    primary: ['quadrizeps', 'gesaess', 'waden'],
    secondary: ['adduktoren', 'beinbeuger', 'schulter_vorne', 'schulter_seite', 'unterarme', 'seitl_bauch'] },
  { id: 'tennis', name: 'Tennis', icon: 'sp_tennis', intensity: 'mittel',
    primary: ['quadrizeps', 'waden', 'schulter_vorne'],
    secondary: ['gesaess', 'adduktoren', 'schulter_seite', 'unterarme', 'seitl_bauch'] },
  { id: 'tischtennis', name: 'Tischtennis', icon: 'sp_tischtennis', intensity: 'locker',
    primary: ['quadrizeps', 'waden'],
    secondary: ['schulter_vorne', 'unterarme', 'seitl_bauch'] },
  { id: 'fussball', name: 'Fußball', icon: 'sp_fussball', intensity: 'intensiv',
    primary: ['quadrizeps', 'beinbeuger', 'waden'],
    secondary: ['gesaess', 'adduktoren', 'seitl_bauch'] },
  { id: 'basketball', name: 'Basketball', icon: 'sp_basketball', intensity: 'intensiv',
    primary: ['quadrizeps', 'gesaess', 'waden'],
    secondary: ['beinbeuger', 'schulter_vorne', 'trizeps', 'unterarme'] },
  { id: 'volleyball', name: 'Volleyball', icon: 'sp_volleyball', intensity: 'mittel',
    primary: ['quadrizeps', 'waden', 'schulter_vorne'],
    secondary: ['gesaess', 'schulter_seite', 'trizeps', 'unterarme', 'seitl_bauch'] },
  { id: 'handball', name: 'Handball', icon: 'sp_handball', intensity: 'intensiv',
    primary: ['quadrizeps', 'waden', 'schulter_vorne'],
    secondary: ['gesaess', 'beinbeuger', 'brust', 'trizeps', 'seitl_bauch'] },
  { id: 'laufen', name: 'Laufen', icon: 'sp_laufen', intensity: 'mittel',
    primary: ['quadrizeps', 'beinbeuger', 'waden'],
    secondary: ['gesaess'] },
  { id: 'radfahren', name: 'Radfahren', icon: 'sp_radfahren', intensity: 'mittel',
    primary: ['quadrizeps', 'gesaess'],
    secondary: ['waden', 'beinbeuger'] },
  { id: 'schwimmen', name: 'Schwimmen', icon: 'sp_schwimmen', intensity: 'mittel',
    primary: ['latissimus', 'schulter_vorne', 'schulter_seite'],
    secondary: ['trizeps', 'brust', 'trapez', 'bauch_oben'] },
  { id: 'klettern', name: 'Klettern', icon: 'sp_klettern', intensity: 'intensiv',
    primary: ['unterarme', 'latissimus', 'bizeps'],
    secondary: ['trapez', 'schulter_hinten', 'bauch_oben', 'bauch_unten'] },
  { id: 'kampfsport', name: 'Kampfsport', icon: 'sp_kampfsport', intensity: 'intensiv',
    primary: ['schulter_vorne', 'quadrizeps', 'seitl_bauch'],
    secondary: ['brust', 'trizeps', 'gesaess', 'waden', 'bauch_oben'] },
];

/** Hauptsport aus einer Vorlage, ohne Trainingszeiten */
export function sportFromPreset(p) {
  return { name: p.name, icon: p.icon, preset: p.id, primary: [...p.primary], secondary: [...p.secondary], intensity: p.intensity, countWeek: true, schedule: [] };
}

/** Vorbelegung fuer neue und bestehende Installationen (db.js, DEFAULT_SETTINGS) */
export const DEFAULT_SPORT = sportFromPreset(SPORT_PRESETS[0]);
