import { uebung } from '../uebung.js';
import { rumaenischEinbeinig } from '../heben.js';

export default uebung(rumaenischEinbeinig(), {
  haupt: ['beinbeuger', 'gesaess'], neben: ['unterer_ruecken'], geraet: 'Zwei Kurzhanteln, auf einem Bein',
  phasen: {
    hoch: ['Aufrichten', 'Ausatmen', 'Beinbeuger und Gesäß des Standbeins richten dich wieder auf.'],
    ab: ['Absenken', 'Einatmen', 'Kipp nach vorn. Rumpf und hinteres Bein bilden eine Linie.'],
  },
  ausfuehrung: [
    'Stell dich auf ein Bein, das Knie ist leicht gebeugt.',
    'Halt die Hanteln vor den Oberschenkeln.',
    'Atme ein, kipp nach vorn und heb das andere Bein nach hinten.',
    'Atme aus und richte dich wieder auf.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Das Becken bleibt gerade und dreht sich nicht auf.',
    'Der Rücken bleibt gerade.',
    'Schau auf einen festen Punkt am Boden, das hilft beim Gleichgewicht.',
    'Halt dich am Anfang mit einer Hand fest.',
  ],
});
