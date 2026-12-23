import { uebung } from '../uebung.js';
import { vierfuessler } from '../rumpf.js';

export default uebung(vierfuessler(), {
  haupt: ['unterer_ruecken'], neben: ['gesaess'], geraet: 'Matte',
  phasen: {
    hoch: ['Strecken', 'Ausatmen', 'Streck einen Arm nach vorn und das Bein der anderen Seite nach hinten.'],
    ab: ['Zurück', 'Einatmen', 'Setz Hand und Knie leise ab und wechsel die Seite.'],
  },
  ausfuehrung: [
    'Geh auf Hände und Knie, die Hände sind unter den Schultern, die Knie unter der Hüfte.',
    'Spann den Bauch leicht an und mach den Rücken lang.',
    'Atme aus und streck einen Arm und das Bein der anderen Seite, bis beide waagerecht sind.',
    'Atme ein, komm zurück und wechsel die Seite.',
  ],
  achten: [
    'Die Hüfte bleibt gerade und dreht nicht auf.',
    'Heb das Bein nicht höher als den Rücken.',
    'Der Blick geht zum Boden.',
    'Halt die gestreckte Position kurz, statt zu schwingen.',
  ],
});
