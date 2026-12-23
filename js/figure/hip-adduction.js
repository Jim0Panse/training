// Hip Adduction: die Knie gegen die Polster zusammendruecken.
import { hueftmaschine } from './hueftmaschine.js';
import { takt, DAUER, LOGO } from './maschine.js';

export const { pose, bewegt, geraet } = hueftmaschine({ aussen: false, start: 40, ende: 11 });
export const REST = 0.5;
export { DAUER, LOGO };
export const ablauf = takt;
export const PHASEN = {
  hoch: { titel: 'Schließen', atem: 'Ausatmen', text: 'Die Adduktoren ziehen die Knie zusammen. In der Mitte kurz halten.' },
  ab: { titel: 'Öffnen', atem: 'Einatmen', text: 'Lass die Knie langsam nach außen, bis du eine leichte Dehnung spürst. Die Adduktoren bremsen dabei.' },
};
export const GERAET = 'Adduktorenmaschine, sitzend, mit Gewichtsblock';
export const KAMERA = { az: 60, el: 23, schwenk: 16, fov: 24, ziel: [0, 0.63, 0.02], breite: 1.97, hoehe: 1.97 };
export const ERKLAERUNG = {
  ausfuehrung: [
    'Setz dich aufrecht hin, Rücken und Gesäß liegen am Polster.',
    'Stell die Füße auf die Stützen. Die Polster liegen innen an den Knien.',
    'Wähle die Startweite so, dass du nur eine leichte Dehnung spürst, und halte dich fest.',
    'Atme aus und drück die Knie zusammen. Halte kurz.',
    'Atme ein und lass die Knie langsam wieder nach außen.',
  ],
  achten: [
    'Geh nur so weit auf, wie es sich gut anfühlt. Hier zerrt man sich leicht.',
    'Lass die Knie nicht nach außen schnellen.',
    'Der Druck geht über die Knie, nicht über die Füße.',
    'Das Becken bleibt ruhig am Polster.',
  ],
};
export const ZIELE = ['adduktoren'];
export const MUSKELN = [{ name: 'Adduktoren', art: 'Hauptmuskel', platz: 1, b: 'ober', rechts: true, p: [0.035, 0.78, 0.04] }]; // rechts: Punkt am rechten Bein, das linke ist verdeckt
