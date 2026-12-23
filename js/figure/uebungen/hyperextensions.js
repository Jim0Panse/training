import { uebung } from '../uebung.js';
import { strecker } from '../ruecken.js';

export default uebung(strecker(), {
  haupt: ['unterer_ruecken'], neben: ['gesaess', 'beinbeuger'], geraet: 'Rückenstreckerbank',
  phasen: {
    hoch: ['Aufrichten', 'Ausatmen', 'Unterer Rücken und Gesäß heben den Oberkörper, bis er eine Linie mit den Beinen bildet.'],
    ab: ['Absenken', 'Einatmen', 'Senk den Oberkörper langsam aus der Hüfte nach unten.'],
  },
  ausfuehrung: [
    'Stell das Polster so ein, dass es knapp unter der Hüfte endet.',
    'Klemm die Fersen unter die Rolle und stell die Füße fest auf die Platte.',
    'Kreuz die Arme vor der Brust.',
    'Atme ein und beug dich aus der Hüfte langsam nach unten.',
    'Atme aus und richte dich auf, bis Oberkörper und Beine eine Linie sind.',
  ],
  achten: [
    'Geh oben nicht ins Hohlkreuz, die gerade Linie reicht.',
    'Beweg dich langsam und ohne Schwung.',
    'Der Kopf bleibt in Verlängerung des Rückens.',
    'Schwerer wird es mit einer Hantelscheibe vor der Brust.',
  ],
});
