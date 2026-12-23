import { uebung } from '../uebung.js';
import { liegen } from '../bankdruecken.js';

export default uebung(liegen({ lage: 'flach', mit: 'kurzhantel' }), {
  haupt: ['brust'], neben: ['schulter_vorne', 'trizeps'], geraet: 'Flachbank und zwei Kurzhanteln',
  phasen: {
    ab: ['Ablassen', 'Einatmen', 'Senk die Hanteln neben die Brust, bis du die Dehnung spürst. Die Unterarme bleiben senkrecht.'],
    hoch: ['Drücken', 'Ausatmen', 'Die Brust drückt die Hanteln nach oben und etwas zusammen, bis sie über den Schultern stehen.'],
  },
  ausfuehrung: [
    'Setz dich mit den Hanteln auf den Oberschenkeln hin und leg dich mit ihnen zurück.',
    'Zieh die Schulterblätter nach hinten unten, die Füße stehen fest auf dem Boden.',
    'Halte die Hanteln mit gestreckten Armen über den Schultern.',
    'Atme ein und senk sie langsam neben die Brust ab.',
    'Atme aus und drück sie im leichten Bogen wieder hoch.',
  ],
  achten: [
    'Beide Hanteln gehen gleichmäßig auf und ab.',
    'Die Ellbogen zeigen schräg nach unten, nicht gerade zur Seite.',
    'Schlag die Hanteln oben nicht aneinander.',
    'Setz dich zum Ablegen mit den Hanteln auf, statt sie fallen zu lassen.',
  ],
});
