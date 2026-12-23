import { uebung } from '../uebung.js';
import { roller } from '../rumpf.js';

export default uebung(roller(), {
  haupt: ['bauch_oben', 'bauch_unten'], neben: ['seitl_bauch', 'latissimus'], geraet: 'Bauchroller und Matte',
  phasen: {
    ab: ['Vorrollen', 'Einatmen', 'Roll langsam nach vorn. Der Bauch hält den Rücken gerade.'],
    hoch: ['Zurückrollen', 'Ausatmen', 'Der Bauch zieht dich zurück, bis die Hände wieder unter den Schultern sind.'],
  },
  ausfuehrung: [
    'Knie dich hin und fass den Roller an beiden Griffen.',
    'Spann Bauch und Gesäß an und mach den Rücken leicht rund.',
    'Atme ein und roll langsam nach vorn.',
    'Atme aus und zieh dich mit dem Bauch wieder zurück.',
  ],
  achten: [
    'Der untere Rücken darf nicht durchhängen.',
    'Roll nur so weit, wie du den Bauch fest halten kannst.',
    'Die Arme bleiben fast gestreckt.',
    'Zum Einstieg rollst du gegen eine Wand, sie begrenzt den Weg.',
  ],
});
