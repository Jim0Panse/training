// Arten, Vorbelegung und die zwei fertigen Timer der Seite „Timer“. Alles andere legt man sich selbst an.
//
// Aufbau eines Timers, auch der eigenen in settings.timers (Zeiten in Sekunden):
//   kind      'interval' (Arbeit und Pause im Wechsel), 'emom' (jede Runde beginnt zum festen Takt),
//             'amrap' (eine Zeit, Runden selbst zaehlen), 'watch' (Stoppuhr, zaehlt hoch)
//   work      Arbeit; bei 'emom' der Takt, bei 'amrap' die ganze Zeit
//   rest, rounds, sets, setRest    Pause, Runden je Satz, Saetze, Satzpause
//   prep      Vorlauf vor dem Start
//   names     Uebungen der Reihe nach, eine je Runde (leer = keine)
//   for       nur bei eigenen: 'gym' oder 'sport' (Liste, in der er steht)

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

const iv = (id, name, work, rest, rounds) => ({ ...BASE, id, name, work, rest, rounds });

/** Fertige Timer fuers Gym */
export const GYM_TIMERS = [
  iv('tabata', 'Tabata', 20, 10, 8),
  iv('hiit', 'HIIT', 40, 20, 10),
];
