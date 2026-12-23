import { uebung } from '../uebung.js';
import { graetsche } from '../beindehnung.js';

export default uebung(graetsche(), {
  haupt: ['adduktoren', 'beinbeuger'], neben: ['unterer_ruecken'], geraet: 'Matte',
  phasen: {
    hoch: ['Nach vorn neigen', 'Ausatmen', 'Kipp das Becken nach vorn und lauf mit den Händen vor.'],
    halten: ['Dehnung halten', 'Weiteratmen', 'Halt die Dehnung und lass dich mit dem Ausatmen etwas tiefer sinken.'],
    ab: ['Lösen', 'Einatmen', 'Komm mit den Händen langsam zurück.'],
  },
  ausfuehrung: [
    'Setz dich aufrecht hin und öffne die gestreckten Beine weit.',
    'Kipp das Becken nach vorn.',
    'Lauf mit den Händen zwischen den Beinen nach vorn.',
    'Halt die Dehnung und atme ruhig weiter.',
  ],
  achten: [
    'Knie und Zehen zeigen nach oben.',
    'Der Rücken bleibt lang, die Bewegung kommt aus der Hüfte.',
    'Wenn das Becken nach hinten kippt, setz dich auf ein Kissen.',
    'Wippe nicht nach.',
  ],
});
