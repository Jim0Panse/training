// „Was ist neu“ (components/news.js): je Version, was man davon merkt. Die neueste steht oben.
//
// Zu jeder Veroeffentlichung gehoert ein Eintrag mit derselben Nummer wie APP_VERSION. Nur, was in diesem Stand auch
// steckt: Fuer die Tester faellt weg, was es dort nicht gibt. Hoechstens fuenf Punkte, je ein kurzer Satz.

import { $t } from '../lib/i18n.js';

export const NEWS = [
  { v: '1.78.6', items: [
    { icon: 'pause', title: $t('Uhr anhalten'), text: $t('Ein Tipp auf die Uhr im Workout hält sie an, der nächste lässt sie weiterlaufen.') },
    { icon: 'sliders', title: $t('„Schon gemacht“'), text: $t('Im Filter der Übungen zeigst du nur die, die du schon trainiert hast.') },
    { icon: 'check', title: $t('Woche geschafft'), text: $t('Aus dem Kalender wird ein Haken, der Rest der Karte bleibt ruhig.') },
    { icon: 'scale', title: $t('Sofas statt Waschmaschinen'), text: $t('Dein Volumen wird jetzt auch in Sofas umgerechnet.') },
    { icon: 'timer', title: $t('Workout starten aufgeräumt'), text: $t('Der Timer steht nur noch unten auf der Seite.') },
  ] },
  { v: '1.78.5', items: [
    { icon: 'sliders', title: $t('Einstellungen aufgeräumt'), text: $t('Weniger Überschriften, und was zusammengehört, steht beisammen.') },
  ] },
  { v: '1.78.4', items: [
    { icon: 'motion', title: $t('Übungsfiguren genauer'), text: $t('Griffe, Seile und Bewegungen stimmen bei über 20 Übungen besser, zum Beispiel bei Konzentrationscurls und Crunches am Kabelzug.') },
    { icon: 'expand', title: $t('Neue Wadenmaschine'), text: $t('Beim Wadenheben im Sitzen siehst du jetzt, wie die Fersen das Gewicht heben.') },
  ] },
  { v: '1.78.3', items: [
    { icon: 'motion', title: $t('Feinschliff an den Übungsfiguren'), text: $t('Fliegende am Kabel, einbeinige Kniebeuge und Frontkniebeuge sehen natürlicher aus.') },
    { icon: 'scale', title: $t('Körpergewicht aufgeräumt'), text: $t('In den Einstellungen steht nur noch der Schalter. Verlauf und Ziel öffnest du auf der Startseite.') },
  ] },
  { v: '1.78.2', items: [
    { icon: 'check', title: $t('„Fertig“ ganz unten'), text: $t('Beim Umstellen der Startseite bleibt „Fertig“ unten stehen. Das Feld zum Ausblenden erscheint direkt darüber.') },
  ] },
  { v: '1.78.1', items: [
    { icon: 'eyeOff', title: $t('Startseite umstellen'), text: $t('Halte auf der Startseite ein Feld gedrückt. Dann kannst du alles verschieben, ausblenden und zurückholen.') },
  ] },
  { v: '1.78.0', items: [
    { icon: 'sun', title: $t('Dein Aussehen'), text: $t('Echtes Schwarz, ein Regler für den Farbschein und vier Schriftgrößen.') },
    { icon: 'eyeOff', title: $t('Start, wie du es willst'), text: $t('Halte auf der Startseite ein Feld gedrückt, um es zu verschieben oder auszublenden.') },
    { icon: 'timer', title: $t('Pausen nach deinem Takt'), text: $t('Jede Übung kann ihre eigene Pausenzeit haben. Signalton und Lautstärke wählst du in den Einstellungen.') },
    { icon: 'lock', title: $t('Import ohne Risiko'), text: $t('Vor jedem Import legt die App eine Kopie an, zu der du 30 Tage zurückkannst.') },
    { icon: 'motion', title: $t('Natürlichere Bewegungen'), text: $t('Die Übungsfiguren gehen, laufen und greifen jetzt natürlicher.') },
  ] },
  { v: '1.77.0', items: [
    { icon: 'expand', title: $t('Mehr Platz beim Lesen'), text: $t('Die Menüleiste wird beim Scrollen nach unten klein und bei einer Berührung wieder groß.') },
  ] },
];
