import { uebung } from '../uebung.js';
import { stossen } from '../gewichtheben.js';

export default uebung(stossen(), {
  haupt: ['quadrizeps', 'gesaess', 'trapez'], neben: ['schulter_vorne', 'trizeps', 'beinbeuger', 'unterer_ruecken', 'unterarme'], geraet: 'Langhantel',
  phasen: {
    hoch: ['Anziehen', 'Luft halten', 'Zieh die Stange nah am Körper hoch und streck den ganzen Körper schnell.'],
    fang: ['Umsetzen', 'Luft halten', 'Tauch unter die Stange und fang sie auf den Schultern.'],
    stand: ['Aufstehen', 'Ausatmen', 'Drück dich in den Stand und hol dann neu Luft.'],
    stoss: ['Stoßen', 'Luft halten', 'Geh kurz in die Knie, stoß die Stange hoch und spring in den Ausfallschritt.'],
    fuesse: ['Aufrichten', 'Ausatmen', 'Hol erst den vorderen, dann den hinteren Fuß zurück. Die Arme bleiben gestreckt.'],
    ab: ['Ablassen', 'Einatmen', 'Hol die Stange zu den Schultern und dann kontrolliert zum Boden.'],
  },
  ausfuehrung: [
    'Setz die Stange um, bis du mit ihr auf den Schultern stehst.',
    'Hol Luft und geh kurz und senkrecht in die Knie.',
    'Stoß die Stange explosiv mit den Beinen nach oben und spring in den Ausfallschritt.',
    'Streck die Arme sofort ganz durch.',
    'Stell die Füße wieder nebeneinander und lass die Stange ab.',
  ],
  achten: [
    'Geh gerade nach unten, der Oberkörper kippt nicht nach vorn.',
    'Die Stange steht am Ende über dem Hinterkopf.',
    'Spann Bauch und Gesäß an, damit der Rücken nicht hohl wird.',
    'Lern beide Teile einzeln, bevor du sie verbindest.',
  ],
});
