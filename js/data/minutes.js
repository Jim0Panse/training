// Faustregel fuer die Dauer eines Workouts, in Minuten: je Arbeitssatz (superset: im Supersatz), je Aufwaermsatz, fuers Aufwaermen (Cardio und
// Mobility; warmupShort: nur Cardio) und fuer alle Explosivuebungen zusammen. Zu Hause (lib/home-workout.js) dazu je Satz im Zirkel (interval)
// und beim Dehnen (stretch, beide Seiten). Gerechnet wird damit in lib/estimate.js und data/plans.js.
export const MINUTES = { work: 3, superset: 2, warmup: 2, warmupBlock: 10, warmupShort: 5, plyoBlock: 10, interval: 1, stretch: 1.25 };
