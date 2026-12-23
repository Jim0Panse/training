import { uebung } from '../uebung.js';
import { rudergeraet } from '../ergometer.js';

export default uebung(rudergeraet(), {
  haupt: ['quadrizeps', 'latissimus'], neben: ['gesaess', 'beinbeuger', 'trapez', 'unterer_ruecken', 'bizeps'], geraet: 'Rudergerät',
  phasen: {
    hoch: ['Durchziehen', 'Ausatmen', 'Drück erst die Beine weg, lehn dich dann leicht zurück und zieh den Griff zum unteren Brustkorb.'],
    ab: ['Zurückrollen', 'Einatmen', 'Streck erst die Arme, beug dich vor und roll dann langsam nach vorn.'],
  },
  ausfuehrung: [
    'Schnall die Füße fest und nimm den Griff schulterbreit.',
    'Roll nach vorn, bis die Schienbeine senkrecht stehen. Die Arme sind lang.',
    'Drück dich mit den Beinen ab, dann folgen Rücken und Arme.',
    'Geh in umgekehrter Reihenfolge zurück: Arme, Rücken, Beine.',
  ],
  achten: [
    'Die meiste Kraft kommt aus den Beinen.',
    'Der Rücken bleibt lang und wird nicht rund.',
    'Lass dir beim Zurückrollen doppelt so viel Zeit wie beim Zug.',
    'Der Griff läuft gerade und auf einer Höhe.',
  ],
});
