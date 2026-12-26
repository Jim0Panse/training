import { uebung } from '../uebung.js';
import { nordic } from '../bruecke.js';

export default uebung(nordic(), {
  haupt: ['beinbeuger'], geraet: 'Matte, die Füße sind unter einer Rolle fest',
  phasen: {
    hoch: ['Hochziehen', 'Ausatmen', 'Der Beinbeuger zieht dich zurück. Drück dich mit den Händen ab, wenn die Kraft nicht reicht.'],
    ab: ['Absenken', 'Einatmen', 'Lass den geraden Körper so langsam wie möglich nach vorn sinken.'],
  },
  ausfuehrung: [
    'Knie dich auf die Matte und mach die Füße unter der Rolle fest.',
    'Von den Knien bis zum Kopf bildet der Körper eine gerade Linie.',
    'Atme ein und lass dich langsam nach vorn sinken.',
    'Kannst du nicht mehr bremsen, lass dich das letzte Stück in die Hände fallen.',
    'Drück dich kurz vom Boden ab und zieh dich mit den Beinen wieder hoch.',
  ],
  achten: [
    'Die Hüfte bleibt gestreckt und knickt nicht ein.',
    'Der Weg nach unten zählt, brems so lange wie möglich.',
    'Fang mit wenigen Wiederholungen an, der Muskelkater ist stark.',
    'Leg etwas Weiches unter die Knie.',
  ],
});
