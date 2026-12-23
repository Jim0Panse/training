import { uebung } from '../uebung.js';
import { haengendHeben } from '../rumpf.js';

export default uebung(haengendHeben('gestreckt'), {
  haupt: ['bauch_unten'], neben: ['seitl_bauch', 'unterarme', 'bauch_oben'], geraet: 'Klimmzugstange',
  phasen: {
    hoch: ['Anheben', 'Ausatmen', 'Der Bauch rollt das Becken ein und hebt die gestreckten Beine nach vorn.'],
    ab: ['Senken', 'Einatmen', 'Lass die Beine langsam wieder sinken, ohne zu schwingen.'],
  },
  ausfuehrung: [
    'Häng dich etwas breiter als schulterbreit an die Stange.',
    'Spann den Bauch an und halt die Beine zusammen.',
    'Atme aus und heb die gestreckten Beine mindestens bis zur Waagerechten.',
    'Atme ein und senk sie langsam wieder ab.',
  ],
  achten: [
    'Roll das Becken oben ein, sonst arbeitet vor allem der Hüftbeuger.',
    'Hol keinen Schwung.',
    'Zieh die Schultern leicht nach unten, statt schlaff zu hängen.',
    'Wird es zu schwer, beug die Knie.',
  ],
});
