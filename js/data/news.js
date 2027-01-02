// „Was ist neu“ (components/news.js): je Version, was man davon merkt. Die neueste steht oben.
//
// Zu jeder Veroeffentlichung gehoert ein Eintrag mit derselben Nummer wie APP_VERSION. Nur, was in diesem Stand auch
// steckt: Fuer die Tester faellt weg, was es dort nicht gibt. Hoechstens fuenf Punkte, je ein kurzer Satz.

import { $t } from '../lib/i18n.js';
import { TEST } from '../channel.js';

export const NEWS = [
  ...(TEST ? [{ v: '1.97.1', items: [
    { icon: 'volume', title: $t('Werbeplätze zum Ausprobieren'), text: $t('Sechs Beispiele mit erfundenen Partnern. Einschalten kannst du sie einzeln im Testbereich.') },
  ] }] : []),
  { v: '1.97.0', items: [
    ...(TEST ? [{ icon: 'home', title: $t('Training für zuhause'), text: $t('Keine Zeit fürs Studio? Die App stellt dir etwas zusammen. Einschalten kannst du es im Testbereich.') }] : []),
    { icon: 'chart', title: $t('Statistik aufgeräumt'), text: $t('Der Hinweis ganz unten ist kürzer, und der Play-Knopf verdeckt ihn nicht mehr.') },
  ] },
  { v: '1.96.7', items: [
    { icon: 'band', title: $t('Mehr Band im Trainingsplan'), text: $t('Neue Pläne nutzen dein Widerstandsband jetzt auch für Rücken, Brust und Beine.') },
    { icon: 'biceps', title: $t('Sanfteres Aufladen'), text: $t('Das Grün unter „Erholung“ leuchtet weniger hell, und die Legende bleibt ruhig.') },
  ] },
  { v: '1.96.6', items: [
    { icon: 'biceps', title: $t('Muskelfigur wechselt direkt'), text: $t('Vorne und hinten tauschen ohne Überblenden, und das Aufladen unter „Erholung“ endet früher.') },
  ] },
  { v: '1.96.5', items: [
    { icon: 'biceps', title: $t('Ruhigere Erholung'), text: $t('Während sich die erholten Muskeln aufladen, bleiben alle anderen ganz normal sichtbar.') },
  ] },
  { v: '1.96.4', items: [
    { icon: 'biceps', title: $t('Erholte Muskeln laden sich auf'), text: $t('Unter „Erholung“ füllen sie sich von unten nach oben grün, wie ein Akku.') },
  ] },
  { v: '1.96.3', items: [
    { icon: 'expand', title: $t('Lebendigere Muskelfigur'), text: $t('Beim Umschalten der Ansicht wird sie kurz ein kleines bisschen größer.') },
  ] },
  { v: '1.96.2', items: [
    { icon: 'biceps', title: $t('Vorne und hinten'), text: $t('Wenn du Muskeln auswählst, blendet die Figur jetzt weich um.') },
  ] },
  { v: '1.96.1', items: [
    { icon: 'sliders', title: $t('Einheitliche Umschalter'), text: $t('Alle Umschalter in der App sind jetzt gleich rund.') },
  ] },
  { v: '1.96.0', items: [
    { icon: 'bolt', title: $t('Sechs explosive Übungen mit der Landmine'), text: $t('Stoß, Ausstoßen, Umsetzen mit Drehung, Thruster, Kniebeugensprung und Rotation, alle mit Figur und Anleitung.') },
    { icon: 'sliders', title: $t('Nach mehr Equipment filtern'), text: $t('Landmine, Kettlebell und Widerstandsband findest du jetzt im Filter der Übungen.') },
    { icon: 'star', title: $t('Feinschliff an den Figuren'), text: $t('Der Mann hat eine neue Frisur, und auf jedem Gerät versteckt sich ein Faultier.') },
  ] },
  { v: '1.95.1', items: [
    { icon: 'biceps', title: $t('Muskeln deutlicher'), text: $t('Auf der Figur erkennst du die Farben jetzt besser auseinander.') },
    { icon: 'pencil', title: $t('Übung bearbeiten aufgeräumt'), text: $t('Die Muskelliste klappst du auf, wenn du sie brauchst. Notizen wachsen mit dem Text, auch beim Workout.') },
    { icon: 'check', title: $t('Ruhigere Farben'), text: $t('Vor einem Rekord im Verlauf steht nur noch der Pokal, und beim Aufwärmen nur noch der Haken.') },
  ] },
  { v: '1.95.0', items: [
    { icon: 'band', title: $t('18 neue Übungen mit dem Band'), text: $t('Für Kraft, Explosivität und zum Dehnen, alle mit Figur und Anleitung.') },
    { icon: 'calendar', title: $t('Band und Kettlebell im Trainingsplan'), text: $t('In der Einrichtung kannst du ein Widerstandsband angeben. Neue Pläne nutzen auch deine Kettlebell besser.') },
    ...(TEST ? [{ icon: 'flask', title: $t('Neue Übungen auf einen Blick'), text: $t('Sie stehen auf der Seite „Übungen“ ganz oben und tragen „Neu“.') }] : []),
  ] },
  { v: '1.94.0', items: [
    { icon: 'dumbbell', title: $t('Elf neue Übungen'), text: $t('Mit Widerstandsband und Kettlebell, für die Schultern und für die Griffkraft, alle mit Figur und Anleitung.') },
    ...(TEST ? [{ icon: 'flask', title: $t('Neue Übungen auf einen Blick'), text: $t('Sie stehen auf der Seite „Übungen“ ganz oben und tragen „Neu“.') }] : []),
  ] },
  { v: '1.93.0', items: [
    { icon: 'star', title: $t('Icons ohne Kachel'), text: $t('Die Symbole stehen jetzt überall frei und sind etwas größer.') },
    { icon: 'heart', title: $t('Gesundheit und Sicherheit'), text: $t('Der Hinweis nennt jetzt auch, wie du schwere Gewichte absicherst.') },
  ] },
  { v: '1.92.0', items: [
    ...(TEST ? [
      { icon: 'list', title: $t('Neuen Trainingsplan erstellen'), text: $t('Umfrage beantworten, den ganzen Plan ansehen und anpassen. Einschalten im Testbereich.') },
      { icon: 'flask', title: $t('Alles im Testbereich'), text: $t('Er steht wieder ganz oben in den Einstellungen und enthält alles, was du gerade ausprobierst.') },
    ] : []),
    { icon: 'calendar', title: $t('Wochenplan wischen'), text: $t('Von der nächsten Woche kommst du jetzt auch mit einem Wisch wieder zurück.') },
    { icon: 'download', title: $t('Jeden Monat sichern'), text: $t('Die App erinnert dich jetzt immer einmal im Monat an ein neues Backup.') },
  ] },
  { v: '1.91.1', items: [
    { icon: 'check', title: $t('Weniger Abstürze'), text: $t('Die App braucht jetzt viel weniger Speicher, wenn du viele Übungen nacheinander öffnest.') },
    { icon: 'dumbbell', title: $t('Figuren sind schneller da'), text: $t('Die letzten 15 Übungen, die du dir angesehen hast, zeigen ihre Figur jetzt sofort.') },
  ] },
  { v: '1.91.0', items: [
    { icon: 'share', title: $t('Zwei neue Bilder zum Teilen'), text: $t('Der Ring zeigt jeden Satz als Strahl, der Bon rechnet dein Workout ab wie an der Kasse.') },
    { icon: 'sun', title: $t('Dein Himmel auf dem Bild'), text: $t('Alle Bilder zum Teilen zeigen den Himmel zu der Uhrzeit, zu der du trainiert hast.') },
  ] },
  ...(TEST ? [{ v: '1.90.0', items: [
    { icon: 'calendar', title: $t('Plan, Sport und Balance'), text: $t('Wochenplan, Hauptsport und Muskelbalance arbeiten jetzt zusammen. Einschalten im Testbereich.') },
    { icon: 'check', title: $t('Der Wochenplan zeigt, was war'), text: $t('Jedes Workout steht an dem Tag, an dem du es gemacht hast. Verpasstes legst du mit einem Tipp auf einen passenden Tag.') },
    { icon: 'sport', title: $t('Kraft für deinen Sport'), text: $t('Sieh, was deinem Sport hilft und was in deinem Plan noch fehlt. Ein Plus trägt es ein.') },
    { icon: 'scale', title: $t('Was du verbessern kannst'), text: $t('Die neue Muskelbalance prüft deinen Plan und dein Training und zeigt, welche Seite zurückhängt.') },
  ] }] : []),
  { v: '1.89.0', items: [
    { icon: 'home', title: $t('Dein Homegym'), text: $t('Sag in der Einrichtung, welche Geräte du zu Hause hast. Der Plan nimmt nur Übungen, für die sie reichen.') },
  ] },
  { v: '1.88.0', items: [
    { icon: 'dumbbell', title: $t('Mehrere Trainingsorte'), text: $t('Trainierst du im Studio und zu Hause? Wähle in der Einrichtung beides, dann bekommst du Workouts für jeden Ort.') },
  ] },
  { v: '1.87.0', items: [
    { icon: 'heart', title: $t('Gesundheit und Sicherheit'), text: $t('Was du vor dem Training wissen solltest, steht jetzt auch in den Einstellungen unter „Hilfe und Info“.') },
  ] },
  ...(TEST ? [{ v: '1.86.0', items: [
    { icon: 'flag', title: $t('Jahresvorsätze'), text: $t('Nimm dir Workouts, ein Gewicht oder etwas Eigenes vor und sieh auf Start, wie weit du bist. Einschalten im Testbereich.') },
    { icon: 'star', title: $t('Jahresrückblick'), text: $t('Er ist vorerst aus. Im Testbereich schaltest du ihn wieder ein.') },
  ] }] : []),
  { v: '1.85.1', items: [
    { icon: 'calendar', title: $t('Der Plan kennt deine Tage'), text: $t('Trainierst du an Tagen hintereinander, bekommst du in der Einrichtung einen Split, bei dem sich jeder Muskel erholt.') },
    { icon: 'sun', title: $t('Farben wie draußen'), text: $t('Hintergrund und Hauptfarbe folgen jetzt der Tageszeit. Ausschalten kannst du das unter „Darstellung und Sprache“.') },
  ] },
  { v: '1.85.0', items: [
    { icon: 'dumbbell', title: $t('Ein Plan, der zu dir passt'), text: $t('Ziele, Erfahrung, Ausstattung, Zeit und Körper bestimmen jetzt Übungen, Sätze und Wiederholungen.') },
    { icon: 'sun', title: $t('Training ohne Studio'), text: $t('Es gibt Pläne für den Calisthenics-Park und für zu Hause, mit oder ohne Bank und Klimmzugstange.') },
    { icon: 'heart', title: $t('Worauf arbeitest du hin?'), text: $t('Ein Wiedersehen, eine Hochzeit oder der Sommer: Halte deinen Grund fest, auf Wunsch mit Datum.') },
    { icon: 'list', title: $t('Neue Einrichtung'), text: $t('Beim ersten Start fragt dich die App jetzt genauer, was zu dir passt.') },
  ] },
  { v: '1.84.1', items: [
    { icon: 'chart', title: $t('Linien etwas schneller'), text: $t('Der Verlauf deiner Übungen in der Statistik zeichnet sich jetzt zügiger.') },
    { icon: 'calendar', title: $t('Zeitraum auf einen Blick'), text: $t('Unter „Übungen“ in der Statistik steht jetzt, für welchen Zeitraum die Linien gelten.') },
  ] },
  { v: '1.84.0', items: [
    { icon: 'chart', title: $t('Linien zeichnen sich'), text: $t('In der Statistik zeichnet sich der Verlauf jeder Übung, sobald du zu ihr scrollst.') },
    { icon: 'flame', title: $t('Wischen in deiner Farbe'), text: $t('Machst du im Workout einen Satz zum Aufwärmsatz, bleibt der Hinweis in der Hauptfarbe.') },
    ...(TEST ? [{ icon: 'sliders', title: $t('Muskelbalance und Hauptsport'), text: $t('Beides wird überarbeitet und ist vorerst aus. Im Testbereich schaltest du es wieder ein, deine Einträge bleiben.') }] : []),
  ] },
  { v: '1.83.1', items: [
    ...(TEST ? [{ icon: 'biceps', title: $t('Hauptsport aufgeräumt'), text: $t('Muskeln und Belastung klappst du auf, wenn du sie brauchst. Der Intervalltimer öffnet sich gleich mit den Intervallen.') }] : []),
    { icon: 'info', title: $t('Weniger Text'), text: TEST ? $t('Beim Nachtragen, beim Hauptsport und in den Einstellungen stehen nur noch die nötigen Hinweise.') : $t('Beim Nachtragen und in den Einstellungen stehen nur noch die nötigen Hinweise.') },
    ...(TEST ? [{ icon: 'sliders', title: $t('Weniger in Erprobung'), text: $t('Fünf Versuche sind weg. An diesen Stellen ist die App wieder wie gewohnt.') }] : []),
  ] },
  { v: '1.83.0', items: [
    { icon: 'grid', title: $t('Zwischen den Menüs wischen'), text: $t('Wische auf Start, Verlauf, Statistik und Übungen zur Seite, das nächste Menü kommt gleich mit herein.') },
    { icon: 'flame', title: $t('Flamme auch abends hell'), text: $t('Solange deine Streak läuft, leuchtet sie zu jeder Tageszeit.') },
  ] },
  { v: '1.82.0', items: [
    { icon: 'dumbbell', title: $t('Gewicht gleich eingetragen'), text: $t('Beim Bearbeiten eines Workouts steht dein letztes Gewicht schon da. Änderst du es, gilt es fürs nächste Mal.') },
    { icon: 'flame', title: $t('Aufwärmen und Mobility in einem'), text: $t('Beides stellst du jetzt an einer Stelle zusammen, mit Notizen wie „5 min“.') },
    { icon: 'pencil', title: $t('Deine eigenen Namen'), text: $t('Du weißt nicht, wie eine Übung heißt? Nenn sie beim Aufwärmen und bei der Mobility einfach, wie du willst.') },
  ] },
  { v: '1.81.1', items: [
    { icon: 'check', title: $t('Aufwärmen ruhiger'), text: $t('Ist die Kachel grün, steht der Haken ohne eigenes Viereck da.') },
    ...(TEST ? [{ icon: 'grid', title: $t('Wischen ohne Sprung'), text: $t('Kommst du beim Wischen bei „Übungen“ an, bleibt oben alles an seinem Platz.') }] : []),
  ] },
  { v: '1.81.0', items: [
    { icon: 'flame', title: $t('Aufwärmen nach deiner Wahl'), text: $t('Wähle beim Bearbeiten eines Workouts Übungen aus der Datenbank zum Aufwärmen.') },
    { icon: 'list', title: $t('Eigene Mobility-Routinen'), text: $t('Stell deine Routine selbst zusammen und nutze sie in mehreren Workouts.') },
    { icon: 'pencil', title: $t('Workouts leichter bearbeiten'), text: $t('Jede Übung ist eine kurze Zeile, ein Tipp klappt sie auf. Dein letztes Gewicht steht schon da.') },
  ] },
  { v: '1.80.1', items: [
    { icon: 'arrowUp', title: $t('Zeit für mehr Gewicht'), text: $t('Schaffst du die Zielwiederholungen, bei 6–8 also 8, rät dir die App zu mehr Gewicht. Wie viel, entscheidest du.') },
    { icon: 'star', title: $t('Wie war dein Workout?'), text: $t('Statt eine Notiz zu schreiben, tippst du unten im Workout an, wie es war.') },
    { icon: 'check', title: $t('Aufwärmen wird grün'), text: $t('Ist alles abgehakt, färbt sich die ganze Kachel wie bei einer fertigen Übung.') },
    { icon: 'calendar', title: $t('Verlauf ohne Wischen'), text: $t('Ein Workout löschst du nur noch auf seiner Seite, damit es nicht aus Versehen passiert.') },
    ...(TEST ? [{ icon: 'grid', title: $t('Flüssiger zwischen den Menüs'), text: $t('Die Seiten laufen weicher mit, und die Faultiere schwingen dabei.') }] : []),
  ] },
  { v: '1.80.0', items: [
    { icon: 'sun', title: $t('Farben im Lauf des Tages'), text: $t('Unter „Darstellung und Sprache“ folgt der Hintergrund der Tageszeit, auf Wunsch auch der Ton deiner Hauptfarbe.') },
    { icon: 'chart', title: $t('Graphen zeichnen sich'), text: $t('Der Verlauf einer Übung zeichnet sich vor deinen Augen, und beim Umschalten rollen die Zahlen.') },
    { icon: 'plus', title: $t('Nur noch „+ Satz“'), text: $t('Wische einen Satz im Workout nach rechts, um ihn zum Aufwärmsatz zu machen.') },
    ...(TEST ? [{ icon: 'grid', title: $t('Zwischen den Menüs wischen'), text: $t('Schalte es im Testbereich ein. Das nächste Menü kommt gleich mit herein.') }] : []),
  ] },
  { v: '1.79.8', items: [
    { icon: 'timer', title: $t('Pausenende sehen'), text: $t('Mit dem Signal leuchtet der Rand des Bildschirms einmal sanft auf.') },
    { icon: 'clock', title: $t('Restzeit genauer'), text: $t('Ein Arbeitssatz im Supersatz zählt jetzt 2 statt 3 Minuten.') },
    { icon: 'grid', title: $t('Startseite ruhiger'), text: TEST ? $t('Den Timer findest du bei „Workout starten“, im Workout und bei deinem Hauptsport.') : $t('Den Timer findest du bei „Workout starten“ und im Workout.') },
    ...(TEST ? [
      { icon: 'sun', title: $t('Deine Farbe, dein Tag'), text: $t('Im Testbereich bleibt auf Wunsch deine Hauptfarbe, nur ihr Ton wandert mit der Tageszeit. Die Flamme geht mit.') },
      { icon: 'layers', title: $t('Glas im Workout'), text: $t('Die Kanten der Karten leuchten nicht mehr so hell.') },
    ] : []),
  ] },
  { v: '1.79.7', items: [
    { icon: 'dumbbell', title: $t('Übungen in zwei Ansichten'), text: $t('Auf der Seite einer Übung wechselst du oben zwischen der Ausführung und deinen Werten.') },
    { icon: 'info', title: $t('Muskeln aufgeräumt'), text: $t('Was effektive Sätze sind, steht jetzt hinter dem i neben der Überschrift.') },
    ...(TEST ? [
      { icon: 'layers', title: $t('Workout aus Glas'), text: $t('Mit „Hintergrund nach Tageszeit“ scheint der Himmel im Workout durch die Karten.') },
      { icon: 'sun', title: $t('Wärmer am Abend'), text: $t('Das helle Design wird zum Abend hin und nachts deutlich wärmer.') },
      { icon: 'flame', title: $t('Farbe der Flamme'), text: $t('Im Testbereich folgt sie auf Wunsch der Hauptfarbe oder nimmt einen passenden Ton an.') },
    ] : []),
  ] },
  ...(TEST ? [{ v: '1.79.6', items: [
    { icon: 'sun', title: $t('Farben im Lauf des Tages'), text: $t('Mit „Hintergrund nach Tageszeit“ ändert sich auch die Hauptfarbe. Das helle Design ist dabei etwas wärmer.') },
    { icon: 'star', title: $t('Icons ohne Kachel'), text: $t('Sie werfen kaum noch Schatten.') },
  ] }] : []),
  { v: '1.79.5', items: [
    { icon: 'check', title: $t('Workout beenden'), text: $t('Der Knopf in der Nachfrage hat jetzt denselben grünen Rahmen wie der oben im Workout.') },
  ] },
  { v: '1.79.4', items: [
    { icon: 'search', title: $t('Suche öffnet ruhiger'), text: $t('Ziehst du die Startseite herunter, kommt die Suche von unten, genau wie beim Tipp auf die Lupe.') },
  ] },
  { v: '1.79.3', items: [
    { icon: 'sliders', title: $t('Alle Filter beim Hinzufügen'), text: $t('Fügst du im Workout eine Übung hinzu, öffnest du oben rechts dieselben Filter wie bei den Übungen.') },
  ] },
  { v: '1.79.2', items: [
    { icon: 'dumbbell', title: $t('Zusammenfassung auf einen Blick'), text: $t('Kleinere Kacheln, und die Übungen klappst du bei Bedarf unten auf.') },
    { icon: 'check', title: $t('Woche geschafft'), text: $t('„Diese Woche“ wird im Schriftzug grün und bekommt einen Haken. Die Kachel bleibt ruhig.') },
    ...(TEST ? [
      { icon: 'star', title: $t('Icons ohne Kachel'), text: $t('Kleiner und fast ohne Schatten.') },
    ] : []),
  ] },
  { v: '1.79.1', items: [
    { icon: 'pause', title: $t('Uhr anhalten'), text: $t('Tippe im Workout auf die Uhr, um sie anzuhalten. Der nächste Tipp lässt sie weiterlaufen.') },
    { icon: 'check', title: $t('„Schon gemacht“ im Filter'), text: $t('Der Filter bei den Übungen zeigt dir auf Wunsch nur, was du schon trainiert hast.') },
    { icon: 'sliders', title: $t('Einstellungen aufgeräumt'), text: $t('Fünf Gruppen statt vieler einzelner Überschriften.') },
  ] },
  // Bisher steckt alles aus 1.79.0 hinter Schaltern der Testversion
  ...(TEST ? [{ v: '1.79.0', items: [
    { icon: 'sliders', title: $t('Neue Bedienung ausprobieren'), text: $t('Im Testbereich schaltest du jede Änderung einzeln ein und aus.') },
  ] }] : []),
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
