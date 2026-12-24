// Sprueche des Faultiers (Antippen zeigt einen davon, siehe js/components/sloth-talk.js).
// motivate: motivierendes Faultier (Startseite, leere Ansichten, Logo in den Einstellungen)
// reward:   belohnendes Faultier (Zusammenfassung nach dem Workout)
// Reihenfolge egal: die Sprueche kommen gemischt und wiederholen sich erst, wenn alle dran waren.
// Jede Sprache hat ihre eigenen: Neue Sprueche nicht uebersetzen, sondern so schreiben, dass sie dort sitzen.

import { isEn } from '../lib/i18n.js';

const DE = {
  motivate: [
    'Faul sein ist mein Job. Durchziehen ist deiner.',
    'Ich schlafe 15 Stunden am Tag. Was ist deine Ausrede?',
    'Nicht loslassen! Das ist die Faultier-Regel Nr. 1.',
    'Eat. Sleep. Hang. Repeat.',
    'Das Faulsein übernehme ich für dich.',
    'Gähnen zählt nicht als Aufwärmen.',
    'Ich trainiere Geduld. Den Rest trainierst du.',
    'Kleine Schritte sind auch Schritte. Ich muss es wissen.',
    'Doomscrollen ist Cardio.',
    'Liegenbleiben ist meine Disziplin. Durchhalten ist deine.',
    'Ich bin hier das Faultier. Nicht du.',
    '„Keine Zeit“? Deine Bildschirmzeit sagt was anderes.',
  ],
  reward: [
    'Stolz auf dich. Ich hätte dafür eine Woche gebraucht.',
    'Respekt. Ich bin schon vom Zuschauen müde.',
    'Bald trägst du mich den Baum hoch.',
    'Ast für Ast nach oben. Genau so geht das.',
  ],
};

const EN = {
  motivate: [
    'Being lazy is my job. Showing up is yours.',
    'I sleep 15 hours a day. What’s your excuse?',
    'Never let go. That’s sloth rule number one.',
    'Eat. Sleep. Hang. Repeat.',
    'You lift. I’ll nap for both of us.',
    'Yawning doesn’t count as a warm-up. I checked.',
    'Slow progress? My favorite kind.',
    'Hang in there. I do it for a living.',
    'Rest days are my thing. Leg days are yours.',
    'Doomscrolling is not cardio. Sadly.',
    'One of us has to be the sloth. I called dibs.',
    '“No time”? Your screen time says otherwise.',
  ],
  reward: [
    'Proud of you. That would’ve taken me a week.',
    'Wow. I need a nap just from watching.',
    'Keep this up and you can carry me up the tree.',
    'Branch by branch. That’s how you reach the top.',
  ],
};

export const QUOTES = isEn ? EN : DE;
