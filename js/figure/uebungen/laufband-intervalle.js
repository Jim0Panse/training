import { uebung } from '../uebung.js';
import { intervalle } from '../laufen.js';

export default uebung(intervalle(), {
  haupt: ['quadrizeps', 'waden'], neben: ['gesaess', 'beinbeuger'], geraet: 'Laufband',
  phasen: {
    schnell: ['Schnell', 'Tief und kräftig atmen', 'Lauf schnell, mit hohen Knien und kräftigen Armen.'],
    locker: ['Locker', 'Ruhig weiteratmen', 'Trab langsam weiter, bis der Atem ruhiger wird.'],
  },
  ausfuehrung: [
    'Lauf dich fünf bis zehn Minuten locker ein.',
    'Lauf ein schnelles Intervall, zum Beispiel eine Minute.',
    'Trab oder geh danach ein bis zwei Minuten locker.',
    'Wiederhol das sechs- bis zehnmal und lauf dich dann aus.',
  ],
  achten: [
    'Das Tempo soll beim letzten Intervall noch so sauber sein wie beim ersten.',
    'Das Band braucht ein paar Sekunden, bis es schneller oder langsamer läuft.',
    'Spring während der Fahrt nicht vom Band.',
    'Der Oberkörper bleibt auch beim schnellen Laufen ruhig.',
  ],
});
