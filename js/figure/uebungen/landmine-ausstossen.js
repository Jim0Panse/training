import { uebung } from '../uebung.js';
import { landmineAusstossen } from '../landmine.js';

export default uebung(landmineAusstossen(), {
  haupt: ['schulter_vorne', 'quadrizeps'], neben: ['trizeps', 'gesaess', 'waden'], geraet: 'Langhantel in der Landmine',
  phasen: {
    beugen: ['Eintauchen', 'Einatmen', 'Geh kurz und gerade in die Knie.'],
    stoss: ['Ausstoßen', 'Ausatmen', 'Stoß dich explosiv ab und lande im Ausfallschritt unter der Stange.'],
    fuesse: ['Aufrichten', 'Weiteratmen', 'Hol erst den vorderen, dann den hinteren Fuß zurück. Der Arm bleibt gestreckt.'],
    ab: ['Ablassen', 'Einatmen', 'Lass die Stange langsam bis vor die Schulter zurück.'],
  },
  ausfuehrung: [
    'Stell dich hüftbreit hin und halt das Ende der Stange mit einer Hand vor der Schulter.',
    'Atme ein und geh kurz in die Knie.',
    'Streck Hüfte, Knie und Füße explosiv und stoß die Stange nach vorn oben.',
    'Spring dabei in den Ausfallschritt, das Bein der freien Seite landet vorn. Der Arm ist beim Landen gestreckt.',
    'Stell die Füße wieder nebeneinander und lass die Stange ab.',
    'Beginne mit der schwächeren Seite und mach auf der anderen gleich viele Wiederholungen.',
  ],
  achten: [
    'Der Schwung kommt aus den Beinen, der Arm streckt nur zu Ende.',
    'Das vordere Knie bleibt über dem Fuß.',
    'Spann Bauch und Gesäß an, damit der Rücken nicht hohl wird.',
  ],
});
