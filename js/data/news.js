// „Was ist neu“ (components/news.js): je Version, was man davon merkt. Die neueste steht oben.
//
// Zu jeder Veroeffentlichung gehoert ein Eintrag mit derselben Nummer wie APP_VERSION. Nur, was in diesem Stand auch
// steckt: Fuer die Tester faellt weg, was es dort nicht gibt. Hoechstens fuenf Punkte, je ein kurzer Satz.

import { $t } from '../lib/i18n.js';

export const NEWS = [
  { v: '1.78.0', items: [
    { icon: 'sun', title: $t('Dein Aussehen'), text: $t('Echtes Schwarz, Farbschein von aus bis kräftig, größere Schrift und nur die Kacheln auf Start, die du willst.') },
    { icon: 'timer', title: $t('Pausen nach deinem Takt'), text: $t('Jede Übung kann ihre eigene Pausenzeit haben. Signalton und Lautstärke wählst du in den Einstellungen.') },
    { icon: 'download', title: $t('Umzug aus Strong oder Hevy'), text: $t('Nimm deine alten Workouts mit. Die Übungen ordnet die App selbst zu.') },
    { icon: 'lock', title: $t('Import ohne Risiko'), text: $t('Vor jedem Import legt die App eine Kopie an, zu der du 30 Tage zurückkannst.') },
    { icon: 'list', title: $t('Deine Daten als Tabelle'), text: $t('Alle Sätze und dein Körpergewicht für Excel oder Numbers.') },
  ] },
  { v: '1.77.0', items: [
    { icon: 'expand', title: $t('Mehr Platz beim Lesen'), text: $t('Die Menüleiste wird beim Scrollen nach unten klein und bei einer Berührung wieder groß.') },
  ] },
];
