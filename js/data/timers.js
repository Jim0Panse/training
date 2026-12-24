// Fertige Timer (Seite „Timer“): fuers Gym und passend zum Hauptsport.
//
// Aufbau eines Timers, auch der eigenen in settings.timers (Zeiten in Sekunden):
//   kind      'interval' (Arbeit und Pause im Wechsel), 'emom' (jede Runde beginnt zum festen Takt),
//             'amrap' (eine Zeit, Runden selbst zaehlen), 'watch' (Stoppuhr, zaehlt hoch)
//   work      Arbeit; bei 'emom' der Takt, bei 'amrap' die ganze Zeit
//   rest, rounds, sets, setRest    Pause, Runden je Satz, Saetze, Satzpause
//   prep      Vorlauf vor dem Start
//   names     Uebungen der Reihe nach, eine je Runde (leer = keine)

import { $t } from '../lib/i18n.js';

export const KINDS = [['interval', $t('Intervall')], ['emom', 'EMOM'], ['amrap', 'AMRAP'], ['watch', $t('Stoppuhr')]];

export const BASE = { kind: 'interval', work: 40, rest: 20, rounds: 8, sets: 1, setRest: 90, prep: 10, names: [] };
/** Vorbelegung je Art */
export const KIND_BASE = {
  interval: BASE,
  emom: { ...BASE, kind: 'emom', work: 60, rest: 0, rounds: 10 },
  amrap: { ...BASE, kind: 'amrap', work: 720, rest: 0, rounds: 1 },
  watch: { ...BASE, kind: 'watch', work: 0, rest: 0, rounds: 1 },
};

const iv = (id, name, work, rest, rounds, sets = 1, setRest = 90) => ({ ...BASE, id, name, work, rest, rounds, sets, setRest });

const GYM = [
  iv('tabata', 'Tabata', 20, 10, 8),
  iv('hiit', 'HIIT', 40, 20, 10),
  iv('zirkel', $t('Zirkel'), 40, 20, 6, 3, 90),
  { ...KIND_BASE.emom, id: 'emom10', name: $t('EMOM 10 Minuten') },
  { ...KIND_BASE.amrap, id: 'amrap12', name: $t('AMRAP 12 Minuten') },
];
const BOXEN = iv('boxen', $t('Boxrunden'), 180, 60, 6);
const SPRINTS = iv('sprints', $t('Sprints'), 10, 30, 8, 2, 180);
const KURZ = iv('kurz', $t('Kurze Ballwechsel'), 10, 10, 20, 3, 300);
const HALBE = iv('dreissig', '30/30', 30, 30, 12);
const VIER = iv('viermalvier', '4 × 4', 240, 180, 4);
const SPIEL = iv('spielform', $t('Spielform'), 240, 120, 4);

/** Je Sportvorlage (data/sports.js). Badminton: Arbeit und Pause 1 : 1 wie in der Zuspiel-Studie von Edel u. a. 2023
 *  (Frontiers in Physiology): 3 × 20 × 10 s, 2 × 10 × 30 s und 12 × 50 s, 5 min zwischen den Saetzen */
const SPORT = {
  badminton: [KURZ, iv('beinarbeit', $t('Beinarbeit'), 30, 30, 10, 2, 300), iv('lang', $t('Lange Ballwechsel'), 50, 50, 12)],
  tennis: [KURZ, iv('beinarbeit', $t('Beinarbeit'), 30, 30, 10, 2, 300)],
  tischtennis: [KURZ, iv('beinarbeit', $t('Beinarbeit'), 30, 30, 10, 2, 300)],
  fussball: [SPRINTS, SPIEL], basketball: [SPRINTS, SPIEL], volleyball: [SPRINTS, SPIEL], handball: [SPRINTS, SPIEL],
  laufen: [HALBE, VIER], radfahren: [HALBE, VIER], schwimmen: [HALBE],
  klettern: [iv('hangboard', $t('Hangboard 7/3'), 7, 3, 6, 5, 180)],
  kampfsport: [BOXEN, iv('sparring', 'Sparring', 120, 60, 5)],
  golf: [iv('schwung', $t('Schnelle Schwünge'), 10, 50, 10)],
  rudern: [HALBE, VIER],
  skifahren: [iv('hocke', $t('Abfahrtshocke'), 45, 45, 6, 2, 180)],
  eishockey: [SPRINTS, iv('eiszeit', $t('Eiszeit und Bank'), 45, 90, 10)],
  turnen: [iv('halten', $t('Halteübungen'), 20, 40, 8, 2, 120)],
};

/** Fertige Timer fuer den Hauptsport (sport() aus lib/sport.js), leer bei eigenen Sportarten */
export const sportTimers = (sp) => (sp && SPORT[sp.preset]) || [];
/** Fertige Timer fuers Gym; Boxrunden nur, wenn sie nicht schon beim Hauptsport stehen */
export const gymTimers = (sp) => (sportTimers(sp).includes(BOXEN) ? GYM : [...GYM, BOXEN]);
