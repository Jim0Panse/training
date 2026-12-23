import { uebung } from '../uebung.js';
import { haengendHeben } from '../rumpf.js';

export default uebung(haengendHeben('knie'), {
  haupt: ['bauch_unten'], neben: ['seitl_bauch', 'unterarme', 'bauch_oben'], geraet: 'Klimmzugstange',
  phasen: {
    hoch: ['Anheben', 'Ausatmen', 'Der Bauch zieht die Knie in Richtung Brust und rollt das Becken ein.'],
    ab: ['Senken', 'Einatmen', 'Lass die Beine langsam wieder sinken.'],
  },
  ausfuehrung: [
    'Häng dich etwas breiter als schulterbreit an die Stange.',
    'Spann den Bauch an und halt die Beine zusammen.',
    'Atme aus und zieh die Knie so hoch, wie du kannst.',
    'Atme ein und senk die Beine langsam ab.',
  ],
  achten: [
    'Roll das Becken oben ein, erst dann arbeitet der Bauch voll mit.',
    'Warte unten, bis du nicht mehr pendelst.',
    'Zieh die Schultern leicht nach unten.',
    'Heb die Knie ohne Schwung.',
  ],
});
