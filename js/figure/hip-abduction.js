// Hip Abduction: die Knie gegen die Polster nach aussen druecken.
import { hueftmaschine } from './hueftmaschine.js';
import { takt, DAUER, LOGO } from './maschine.js';

export const { pose, bewegt, geraet } = hueftmaschine({ aussen: true, start: 3, ende: 36 });
export const REST = 0.5;
export { DAUER, LOGO };
export const ablauf = takt;
export const PHASEN = {
  hoch: { titel: 'Öffnen', atem: 'Ausatmen', text: 'Das Gesäß drückt die Knie nach außen. Am weitesten Punkt kurz halten.' },
  ab: { titel: 'Schließen', atem: 'Einatmen', text: 'Lass die Knie langsam wieder zusammen. Das Gesäß bremst dabei das Gewicht.' },
};
export const GERAET = 'Abduktorenmaschine, sitzend, mit Gewichtsblock';
export const KAMERA = { az: 12, el: 21, schwenk: 20, fov: 24, ziel: [0, 0.63, 0.02], breite: 1.97, hoehe: 1.97 };
export const ERKLAERUNG = {
  ausfuehrung: [
    'Setz dich aufrecht hin, Rücken und Gesäß liegen am Polster.',
    'Stell die Füße auf die Stützen. Die Polster liegen außen an den Knien.',
    'Halte dich an den Griffen fest.',
    'Atme aus und drück die Knie nach außen, so weit es ohne Schwung geht. Halte kurz.',
    'Atme ein und lass die Knie langsam wieder zusammen.',
  ],
  achten: [
    'Der Druck kommt aus dem Gesäß und geht über die Knie, nicht über die Füße.',
    'Das Becken bleibt ruhig und kippt nicht.',
    'Arbeite ohne Schwung.',
    'Setz das Gewicht zwischen den Wiederholungen nicht ab.',
  ],
};
export const ZIELE = ['gesaess'];
export const MUSKELN = [{ name: 'Gesäß', art: 'Hauptmuskel', platz: 1, b: 'gesaess', p: [0.15, 0.92, -0.05] }];
