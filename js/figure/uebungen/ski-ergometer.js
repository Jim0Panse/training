import { uebung } from '../uebung.js';
import { skiErgometer } from '../ergometer.js';

export default uebung(skiErgometer(), {
  haupt: ['latissimus', 'trizeps'], neben: ['bauch_oben', 'bauch_unten', 'gesaess'], geraet: 'Ski-Ergometer',
  phasen: {
    hoch: ['Nach unten ziehen', 'Ausatmen', 'Beug dich aus der Hüfte und zieh die Griffe kräftig an den Oberschenkeln vorbei.'],
    ab: ['Aufrichten', 'Einatmen', 'Richte dich auf und führ die Arme wieder nach oben.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit vor das Gerät und nimm die Griffe über Kopfhöhe.',
    'Spann den Bauch an und zieh mit leicht gebeugten Armen nach unten.',
    'Beug dabei Hüfte und Knie, bis die Hände neben den Oberschenkeln sind.',
    'Richte dich auf und lass die Arme locker nach oben gehen.',
  ],
  achten: [
    'Der Zug beginnt im Rumpf, nicht nur in den Armen.',
    'Der Rücken bleibt lang.',
    'Bleib locker in den Händen, sonst ermüden die Unterarme.',
    'Finde einen Rhythmus, den du durchhältst.',
  ],
});
