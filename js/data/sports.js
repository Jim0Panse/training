// Vorlagen fuer den Hauptsport: typisch beanspruchte Muskeln und Belastung. Eine Vorlage fuellt nur
// vor; Muskeln und Belastung bleiben auf der Seite „Hauptsport“ frei aenderbar. icon: Bild in icons.js.
// primary: zaehlt voll, secondary: halb (wie Haupt- und Nebenmuskeln einer Uebung).
// events: wie Wettkaempfe in der Sportart heissen (lib/sport.js, eventWords): 'spiel' (Mannschaftssport:
// Spiele, dazu ab und zu ein Turnier), 'turnier', 'wettkampf' oder 'rennen' (dann ohne Spiele).

import { $t } from '../lib/i18n.js';

export const SPORT_PRESETS = [
  { id: 'badminton', name: $t('Badminton'), icon: 'sp_badminton', intensity: 'mittel', events: 'turnier',
    primary: ['quadrizeps', 'gesaess', 'waden'],
    secondary: ['adduktoren', 'beinbeuger', 'schulter_vorne', 'schulter_seite', 'unterarme', 'seitl_bauch'] },
  { id: 'tennis', name: 'Tennis', icon: 'sp_tennis', intensity: 'mittel', events: 'turnier',
    primary: ['quadrizeps', 'waden', 'schulter_vorne'],
    secondary: ['gesaess', 'adduktoren', 'schulter_seite', 'unterarme', 'seitl_bauch'] },
  { id: 'tischtennis', name: $t('Tischtennis'), icon: 'sp_tischtennis', intensity: 'locker', events: 'spiel',
    primary: ['quadrizeps', 'waden'],
    secondary: ['schulter_vorne', 'unterarme', 'seitl_bauch'] },
  { id: 'fussball', name: $t('Fußball'), icon: 'sp_fussball', intensity: 'intensiv', events: 'spiel',
    primary: ['quadrizeps', 'beinbeuger', 'waden'],
    secondary: ['gesaess', 'adduktoren', 'seitl_bauch'] },
  { id: 'basketball', name: 'Basketball', icon: 'sp_basketball', intensity: 'intensiv', events: 'spiel',
    primary: ['quadrizeps', 'gesaess', 'waden'],
    secondary: ['beinbeuger', 'schulter_vorne', 'trizeps', 'unterarme'] },
  { id: 'volleyball', name: 'Volleyball', icon: 'sp_volleyball', intensity: 'mittel', events: 'spiel',
    primary: ['quadrizeps', 'waden', 'schulter_vorne'],
    secondary: ['gesaess', 'schulter_seite', 'trizeps', 'unterarme', 'seitl_bauch'] },
  { id: 'handball', name: 'Handball', icon: 'sp_handball', intensity: 'intensiv', events: 'spiel',
    primary: ['quadrizeps', 'waden', 'schulter_vorne'],
    secondary: ['gesaess', 'beinbeuger', 'brust', 'trizeps', 'seitl_bauch'] },
  { id: 'laufen', name: $t('Laufen'), icon: 'sp_laufen', intensity: 'mittel', events: 'wettkampf',
    primary: ['quadrizeps', 'beinbeuger', 'waden'],
    secondary: ['gesaess'] },
  { id: 'radfahren', name: $t('Radfahren'), icon: 'sp_radfahren', intensity: 'mittel', events: 'rennen',
    primary: ['quadrizeps', 'gesaess'],
    secondary: ['waden', 'beinbeuger'] },
  { id: 'schwimmen', name: $t('Schwimmen'), icon: 'sp_schwimmen', intensity: 'mittel', events: 'wettkampf',
    primary: ['latissimus', 'schulter_vorne', 'schulter_seite'],
    secondary: ['trizeps', 'brust', 'trapez', 'bauch_oben'] },
  { id: 'klettern', name: $t('Klettern'), icon: 'sp_klettern', intensity: 'intensiv', events: 'wettkampf',
    primary: ['unterarme', 'latissimus', 'bizeps'],
    secondary: ['trapez', 'schulter_hinten', 'bauch_oben', 'bauch_unten'] },
  { id: 'kampfsport', name: $t('Kampfsport'), icon: 'sp_kampfsport', intensity: 'intensiv', events: 'turnier',
    primary: ['schulter_vorne', 'quadrizeps', 'seitl_bauch'],
    secondary: ['brust', 'trizeps', 'gesaess', 'waden', 'bauch_oben'] },
  { id: 'golf', name: 'Golf', icon: 'sp_golf', intensity: 'locker', events: 'turnier',
    primary: ['seitl_bauch', 'unterer_ruecken'],
    secondary: ['gesaess', 'latissimus', 'unterarme', 'schulter_hinten', 'quadrizeps'] },
  { id: 'rudern', name: $t('Rudern'), icon: 'sp_rudern', intensity: 'intensiv', events: 'rennen',
    primary: ['quadrizeps', 'latissimus', 'unterer_ruecken'],
    secondary: ['gesaess', 'trapez', 'bizeps', 'unterarme', 'beinbeuger'] },
  { id: 'skifahren', name: $t('Skifahren'), icon: 'sp_ski', intensity: 'mittel', events: 'rennen',
    primary: ['quadrizeps', 'gesaess'],
    secondary: ['adduktoren', 'beinbeuger', 'waden', 'unterer_ruecken', 'seitl_bauch'] },
  { id: 'eishockey', name: $t('Eishockey'), icon: 'sp_eishockey', intensity: 'intensiv', events: 'spiel',
    primary: ['quadrizeps', 'gesaess', 'adduktoren'],
    secondary: ['seitl_bauch', 'unterer_ruecken', 'unterarme', 'schulter_vorne', 'beinbeuger'] },
  { id: 'turnen', name: $t('Turnen'), icon: 'sp_turnen', intensity: 'intensiv', events: 'wettkampf',
    primary: ['schulter_vorne', 'bauch_oben', 'latissimus'],
    secondary: ['brust', 'trizeps', 'bauch_unten', 'quadrizeps', 'waden', 'unterarme'] },
];

/** Hauptsport aus einer Vorlage, ohne Trainingszeiten */
export function sportFromPreset(p) {
  return { name: p.name, icon: p.icon, preset: p.id, primary: [...p.primary], secondary: [...p.secondary], intensity: p.intensity, countWeek: true, schedule: [] };
}

/** Vorbelegung fuer neue und bestehende Installationen (db.js, DEFAULT_SETTINGS) */
export const DEFAULT_SPORT = sportFromPreset(SPORT_PRESETS[0]);
