---
name: Training
description: Privater Trainings-Tracker fürs iPhone im Look einer nativen iOS-App
colors:
  ground-light: "#F2F2F7"
  ground-dark: "#000000"
  group-light: "#FFFFFF"
  group-dark: "#1C1C1E"
  cell-light: "#EEEEF0"
  cell-dark: "#2C2C2E"
  hairline-light: "#C6C6C8"
  hairline-dark: "#38383A"
  label-light: "#000000"
  label-dark: "#FFFFFF"
  label-secondary-light: "#636368"
  label-secondary-dark: "#9C9CA3"
  app-blue-light: "#1560C2"
  app-blue-dark: "#3A8BDB"
  app-blue-fill-dark: "#3176BA"
  app-blue-ink-dark: "#5AA2EE"
  done-green-light: "#28A745"
  done-green-dark: "#34C759"
  done-tint-light: "#E3F5E7"
  done-ink-light: "#1A7431"
  amber-light: "#C9800E"
  amber-dark: "#FF9F0A"
  amber-ink-light: "#925900"
  alert-red-light: "#D9493D"
  alert-red-dark: "#FF453A"
  alert-red-ink-light: "#C8352B"
  alert-red-ink-dark: "#FF6961"
  alert-red-fill-dark: "#D6372D"
  pause-capsule-light: "#1C1C1E"
  pause-capsule-dark: "#2C2C2E"
  sport-light: "#8E3FD0"
  sport-dark: "#C77DFF"
  sport-fill-dark: "#8E3FD0"
  white: "#FFFFFF"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.005em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.14
    letterSpacing: "-0.005em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Display, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    letterSpacing: "-0.005em"
  exercise:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.35
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, SF Pro Text, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
  metric:
    fontFamily: "ui-rounded, SF Pro Rounded, -apple-system, system-ui, sans-serif"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
rounded:
  cell: "8px"
  sm: "10px"
  btn: "12px"
  card: "14px"
  sheet: "22px"
  pill: "999px"
spacing:
  gap: "12px"
  pad: "16px"
  card: "14px"
components:
  button-primary:
    backgroundColor: "{colors.app-blue-light}"
    textColor: "{colors.white}"
    rounded: "{rounded.btn}"
    height: "50px"
    padding: "0 20px"
  button-primary-dark:
    backgroundColor: "{colors.app-blue-fill-dark}"
    textColor: "{colors.white}"
  button-secondary:
    backgroundColor: "rgba(118, 118, 128, .12)"
    textColor: "{colors.app-blue-light}"
    rounded: "{rounded.btn}"
    height: "50px"
  button-secondary-dark:
    backgroundColor: "rgba(118, 118, 128, .24)"
    textColor: "{colors.app-blue-ink-dark}"
  button-danger:
    backgroundColor: "{colors.alert-red-ink-light}"
    textColor: "{colors.white}"
    rounded: "{rounded.btn}"
    height: "50px"
  button-danger-dark:
    backgroundColor: "{colors.alert-red-fill-dark}"
    textColor: "{colors.white}"
  finish-pill:
    backgroundColor: "{colors.done-tint-light}"
    textColor: "{colors.done-ink-light}"
    rounded: "{rounded.pill}"
    height: "34px"
    padding: "0 16px"
  card:
    backgroundColor: "{colors.group-light}"
    rounded: "{rounded.card}"
    padding: "16px"
  set-cell:
    backgroundColor: "{colors.cell-light}"
    textColor: "{colors.label-light}"
    rounded: "{rounded.cell}"
    height: "44px"
  set-check-done:
    backgroundColor: "{colors.done-green-light}"
    textColor: "{colors.white}"
    size: "32px"
  pause-capsule:
    backgroundColor: "{colors.pause-capsule-light}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    height: "58px"
---

# Design System: Training

## Overview

**Creative North Star: „Das Übliche“**

Training sieht aus wie eine App, die Apple selbst mitliefern könnte: gruppierte iOS-Flächen, die bekannten Bausteine, nichts Eigenwilliges. Der Name stammt aus der Richtungsrunde, in der der Nutzer bewusst den Kategorie-Standard gewählt hat. Als Maßstab hat er Apple Fitness & Health und Hevy genannt. Gemeint sind also die Konventionen, die ein Trainierender schon kennt, sauber und vollständig ausgeführt, ohne Ironie und ohne versteckte Eigenheiten.

Im Studio zählt der Blick zwischen zwei Sätzen: Die Satztabelle zeigt in jeder Zeile das letzte Mal („Vorher“), die Vorschläge für heute als Platzhalter und einen Haken, der den Satz erledigt. Zu Hause lesen sich Verlauf und Statistik wie die Zusammenfassungen in Apple Health. Zwei Dinge bleiben ausdrücklich: das Faultier als Maskottchen und die grünen Haken.

Abgelehnt wurde der halb eigene Look der Vorversion: blaustichiges Graphit, Schatten und Kanten auf jeder Karte, Kapitelzeilen in Versalien.

**Key Characteristics:**
- iOS-Systemgrau, gruppiert: helle Flächen auf Grau, im Dunkeln dunkle Gruppen auf Schwarz
- Flache Karten ohne Schatten und Kante, Haarlinien nur innerhalb von Gruppen
- Ein Akzent (das App-Blau) für Aktionen und Auswahl, Grün nur für Erledigtes
- Kennzahlen in SF Pro Rounded fett mit kleiner grauer Einheit
- Abschnittstitel fett in Satzschreibung, Kartenköpfe wie in Health
- Schwebend sind nur die Glas-Tab-Leiste, die gläsernen Kopfleisten, die Pausen-Leiste und die Sheets; die Segment-Umschalter sind die einzige Glasrinne im Inhalt
- Knöpfe antworten auf den Finger: Ein Farbkreis breitet sich vom Berührpunkt aus, der Knopf gibt nach und federt zurück

## Colors

Neutrale iOS-Grautöne tragen alles; Farbe kommt nur dort hinzu, wo sie etwas bedeutet.

### Primary
- **App-Blau** (#1560C2 hell, #3A8BDB dunkel): Links, Symbole in Navigationsleisten, Kartenköpfe (Symbol und Name), Diagramme, Fortschrittsrahmen der Pause, Fokusrahmen. Das Blau hat der Nutzer abgestimmt; es bleibt statt des iOS-Systemblaus.
- **Blau als Fläche** (#3176BA dunkel, hell wie das App-Blau): hinter weißer Schrift, also Hauptknöpfe, gewählte Chips, Plaketten, Hinweisleisten und die Sprechblase des Faultiers.
- **Blau als Tinte** (#5AA2EE dunkel, hell wie das App-Blau): blaue Schrift auf grauen und getönten Flächen, also graue Knöpfe, alles in Sheets und blaue Chips auf Tönung.

### Secondary
- **Erledigt-Grün** (#28A745 hell, #34C759 dunkel): abgehakte Sätze (gefüllter Haken, grün getönte Zeile), der Haken fertiger Übungen und gute Trends in der Statistik.
- **Getöntes Grün** (Fläche #E3F5E7 mit Schrift #1A7431 hell; Grün zu 20 % mit Schrift #34C759 dunkel): der Knopf „Beenden“, in der Leiste und im Blatt (dort über die ganze Breite im Hellen etwas kräftiger, Grün zu 22 % auf Weiß).

### Tertiary
- **Bernstein** (#C9800E hell, #FF9F0A dunkel): Aufwärmsätze, Rekorde, Erholung „fast“ und Hinweise. Für Schrift und Symbole auf hellem Grund gilt die dunklere Tinte #925900.
- **Sport-Violett** (#8E3FD0 hell, #C77DFF dunkel): nur für den Hauptsport, also Punkte im Kalender, Kopf und Symbol der Sport-Karte und die Trainingstage. Hell ist es zugleich Tinte und Fläche; im Dunkeln steht weißer Haken auf dem Flächenton #8E3FD0. Knöpfe der Sport-Karte bleiben blau (The One Blue Rule).
- **Sport-Bilder:** Jede Sportart hat ein eigenes schlichtes Linienbild im Stil der übrigen Icons (24er-Raster, Strich 1,8, runde Enden), z. B. einen Federball für Badminton. Es steht in einer violetten Scheibe. Eigene Sportarten wählen eines dieser Bilder oder das allgemeine Medaillen-Bild.
- **Warnrot** (#D9493D hell, #FF453A dunkel): Löschen, „müde“ in der Erholung, Fehler in Feldern. Für rote Schrift gelten die Tinten #C8352B (hell) und #FF6961 (dunkel). Hinter weißer Schrift (Lösch-Knöpfe, Wischen zum Löschen) steht der Flächenton #C8352B (hell) bzw. #D6372D (dunkel).

### Neutral
- **Grund** (#F2F2F7 hell, #000000 dunkel): Seitenhintergrund und Sheets im Hellen.
- **Gruppe** (#FFFFFF hell, #1C1C1E dunkel): Karten, Listen, Kacheln. In Sheets eine Stufe heller (#2C2C2E dunkel).
- **Feld** (#EEEEF0 hell, #2C2C2E dunkel): Eingabefelder, Haken-Flächen, Füllungen in Karten.
- **Haarlinie** (#C6C6C8 hell, #38383A dunkel): Trennlinien in Listen, auf 0,6 px gestaucht, links um die Zeileneinrückung eingezogen.
- **Text** (#000000 / #FFFFFF) und **Zweittext** (#636368 / #9C9CA3): Zweittext erreicht mindestens 4,5 : 1, auch auf den grauen Feldern und im Suchfeld.
- **Pausen-Kapsel** (#1C1C1E hell, #2C2C2E dunkel): in beiden Modi dunkel, mit eigener heller Schrift.

### Named Rules
**The One Blue Rule.** Blau heißt „antippbar oder gewählt“. Was man nicht antippen kann, etwa der Übungsname, bleibt in Textfarbe.

**The Green Means Done Rule.** Grün steht nur für Erledigtes und gute Trends. Weiße Schrift auf Grün gibt es nicht; grüne Knöpfe sind getönt.

**The Ink Rule.** Jede Signalfarbe hat bis zu drei Töne: das Signal für Punkte, Linien und Symbole, die Fläche hinter weißer Schrift und die Tinte für farbige Schrift. Weiße Schrift steht nur auf dem Flächenton (Blau im Dunkeln #3176BA; Rot #C8352B hell, #D6372D dunkel), farbige Schrift nutzt die Tinte (hell: Grün #1A7431, Bernstein #925900, Rot #C8352B; dunkel: Blau auf Grau #5AA2EE, Rot #FF6961). So bleibt jede Schrift bei mindestens 4,5 : 1.

## Typography

**Display / Body Font:** die Systemschrift (-apple-system, auf dem iPhone SF Pro), ruhig und vertraut wie in jeder iOS-App.
**Metric Font:** ui-rounded (SF Pro Rounded, nur auf Apple-Geräten, sonst die Systemschrift) für Kennzahlen, wie in Apple Fitness.

### Hierarchy
- **Display** (700, 34px, 1.12, -0.005em): große Seitentitel (Start, Verlauf, Statistik, Übungen) und der Workout-Name.
- **Headline** (700, 28px, 1.14): Titel von Detailseiten.
- **Title** (700, 20px): Abschnittstitel in Satzschreibung, Sheet-Titel, Gruppentitel der Workout-Auswahl.
- **Exercise** (600, 19px, 1.25): Übungsname in der laufenden Workout-Karte (fertige Übungen: 16px).
- **Body** (400–600, 16–17px, 1.35): Fließtext, Listenzeilen (600, 16px), Kartentitel (600, 17px).
- **Label** (600, 13–15px): Spaltenköpfe der Satztabelle (13px, grau), Kartenköpfe (14px, blau), Feldbezeichnungen.
- **Metric** (700, 32px; groß 46px, Statistik 28px, Pause 28px, Zusammenfassung 20px; tabellarische Ziffern): Zahlen mit kleiner grauer Einheit (15–17px, 600, Systemschrift).

### Named Rules
**The Sentence Case Rule.** Überschriften und Bezeichnungen stehen in Satzschreibung. Versalien mit Sperrung kommen nicht vor.

**The Rounded Numbers Rule.** Kennzahlen stehen in der runden Schrift, fett, mit tabellarischen Ziffern; die Einheit dahinter ist klein und grau.

## Layout

- Eine Spalte, höchstens 560px breit und mittig; Seitenrand 16px, Abstand zwischen Karten 12px, Innenabstand der Karten 14–16px.
- Kacheln stehen paarweise in einem Raster aus zwei gleich breiten Spalten.
- Die Satztabelle hat fünf Spalten: Satz (30px), Vorher (1,15 Teile), zwei Werte (je 1 Teil), Haken (44px), mit 6px Abstand. Die Zeilen reichen bis an den Kartenrand.
- Aufeinanderfolgende fertige Übungen wachsen zu einer Gruppe mit Haarlinien zusammen.
- Unten schweben die Tab-Leiste oder, im Workout, die Pausen-Leiste; der Inhalt bekommt darunter genug Luft.
- Jede Tippfläche ist mindestens 44px groß, auch wo das Sichtbare kleiner ist (Felder, Haken, Menüknopf, Pillen).

## Elevation & Depth

Die Fläche ist flach: Karten, Listen und Kacheln haben keinen Schatten und keine Kante, die Tiefe entsteht nur aus Grau gegen Weiß (hell) oder Schwarz gegen Dunkelgrau (dunkel). Schatten tragen nur Dinge, die über dem Inhalt schweben.

**Shadow Vocabulary**
- **Schwebend** (`0 8px 28px rgba(0,0,0,.14)` hell, `0 10px 30px rgba(0,0,0,.5)` dunkel): Pausen-Kapsel, Sprechblase des Faultiers, angehobene Karte beim Sortieren.
- **Glas** (`0 10px 28px rgba(0,0,0,.13)` hell, `0 10px 30px rgba(0,0,0,.45)` dunkel): schwebende Tab-Leiste.
- **Glasrinne** (innen: Lichtkante oben, feiner heller Rand, Tiefe unten; außen `0 6px 18px -12px rgba(0,0,0,.3)`; Weichzeichnung 7px): die Spur der Segment-Umschalter.
- **Schieber** (`0 2px 7px rgba(0,0,0,.13)` mit heller Innenkante hell, `0 2px 7px rgba(0,0,0,.35)` dunkel): die weiße Pille im Segment-Umschalter. Gedrückt wächst sie über die Rinne hinaus (`0 6px 16px rgba(0,0,0,.2)` hell, `0 6px 18px rgba(0,0,0,.55)` dunkel).
- **Schalter:** getönte Rinne, an in der Hauptfarbe (`--gym`), mit breitem weißem Knopf. Beim Drücken und Umlegen wird der Knopf zur klaren Glaslinse, die über die Rinne hinausragt, und federt zurück; man kann ihn auch mit dem Finger ziehen (`switch.js`).

### Named Rules
**The Flat Group Rule.** Was im Inhalt liegt, ist flach. Glas und Schatten gibt es nur für schwebende Leisten und Sheets. Einzige Ausnahme sind die Segment-Umschalter (Woche | Monat | Jahr): Sie liegen als durchsichtige Glasrinne über dem Hintergrund, die weiße Pille darin wächst beim Drücken wie ein Rahmen über die Rinne hinaus. Innerhalb einer Karte bleibt auch die Rinne flach.

## Shapes

- Karten und Listen 14px, Knöpfe 12px, kleine Flächen 10px, sichtbare Eingabefelder 8px, Haken-Flächen 9px.
- Segment-Umschalter: Rinne 14px, Pille 11px (gedrückt 15px).
- Pillen (999px): Dauer, „Beenden“, Pausen-Kapsel, „Stopp“, Chips, Tab-Leiste.
- Sheets haben oben 22px Rundung und einen Griff.
- Symbole sind von Hand gezeichnete SVG-Linien (1,8px, runde Enden), keine Zeichen oder Emoji.

## Components

### Buttons
Vertraute iOS-Knöpfe, flach.
- **Gedrückt (alle Knöpfe, Karten und Zeilen):** Vom Finger aus breitet sich ein Farbkreis aus, bis er den Knopf füllt (auf Blau weiß, auf Grau und Karten blau getönt, bei Löschen rot getönt). Der Knopf gibt dabei etwas nach (kleine Knöpfe stärker, große Karten kaum) und federt beim Loslassen zurück (`press.js`). Ausgenommen ist alles, was von Feld zu Feld wechselt: Tab-Leiste und Segment-Umschalter haben ihre eigene Linse bzw. Pille.
- **Primär:** blaue Fläche (im Dunkeln der Flächenton #3176BA), weiße Schrift (17px, 600), 50px hoch, 12px Rundung. Gesperrt: 40 % Deckkraft.
- **Grau:** durchscheinendes Grau (Weiß mit Grau zu 12 % hell, 24 % dunkel), blaue Schrift (im Dunkeln die Tinte #5AA2EE). Im Sheet als eigene helle Gruppe („Abbrechen“).
- **Löschen:** rote Fläche (#C8352B hell, #D6372D dunkel), weiße Schrift; nur in Rückfragen wie „Workout löschen?“.
- **Auf Karte:** Kartenfläche, blaue Schrift („Übung hinzufügen“, „Neues Workout“).
- **Nur Text:** blaue Schrift ohne Fläche, 46px Tippfläche; Löschen in Rot.
- **Rund:** 44px Kreis auf Kartenfläche mit blauem Symbol (Zurück, Einstellungen). „Bearbeiten“ im Übungsdetail ist eine 34px-Pille mit Stift und Wort.

### Chips
Pillen mit 34px Höhe, weiß auf Grau, gewählt blau mit weißer Schrift. Der Steigerungs-Chip ist blau getönt mit blauer Schrift und Pfeil.

### Cards
Gruppenfläche, 14px Rundung, flach. Kartenköpfe wie in Health: Symbol und Name in Blau (14px, 600), darunter die Kennzahl.

### Inputs
Graue Felder ohne Rahmen (50px, 10px Rundung, 17px Schrift); im Fokus ein blauer Rahmen, bei Fehlern ein roter. Die Satzfelder sind sichtbar 34px hoch (Tippfläche 44px), Platzhalter (der Vorschlag für heute) grau und dünner, eingetragene Werte schwarz und fett. In erledigten Zeilen verschwindet die Feldfläche.

### Navigation
Schwebende Glas-Tab-Leiste als Pille mit federnder Linse unter dem aktiven Tab. Wechselt der Tab, dehnt sich die Linse unterwegs wie ein Tropfen; hält man den aktiven Tab gedrückt, lässt sie sich zum gewünschten Tab ziehen. Segment-Umschalter als Glasrinne mit gleitender, ziehbarer Pille.

**Kopfleisten:** überall dasselbe Glas wie im Workout: randlos, stark durchscheinend, 3px Weichzeichnung, der Inhalt schimmert beim Scrollen durch. Zurück-Pfeil, Titel und Knöpfe sitzen darauf auf eigenen, dichteren Flächen (Gruppenfläche zu 68 %), der Titel als 34px-Pille wie die Uhr im Workout. Nie deckend, nie mit Trennlinie.

**Übungen:** Filter und „+“ bleiben beim Scrollen oben stehen. Der Titel wandert hinaus, die Suche rollt an seine Stelle, macht den Knöpfen federnd Platz und bildet mit ihnen eine Reihe auf dem Glas der Kopfleisten. Dort hängt kein Faultier, es würde den Effekt stören.

**Rückgängig:** Nach jedem Löschen steht sieben Sekunden lang eine Glas-Pille unten über der Tab-Leiste, der Pausen-Kapsel oder dem offenen Sheet. Links steht, was gelöscht wurde, rechts „Rückgängig“ als graue Kapsel mit blauer Schrift. Stört die Pille, wischt man sie nach unten weg; sie folgt dabei dem Finger. Andere Meldungen kommen weiter von oben.

**Seitenwechsel:** Kacheln und Karten gehen in ihre Seite auf und schrumpfen beim Zurück wieder hinein. Andere Unterseiten schieben sich von rechts herein, die vorige weicht etwas nach links. Tabs blenden mit einem kurzen Zug zur Seite des neuen Tabs über. Tab-Leiste und Statusleiste bleiben dabei stehen.

**Blättern:** Wochen (Muskeln) und Jahre (Kalender) folgen beim Wischen dem Finger und gleiten hinaus; die Pfeile lösen dieselbe Bewegung aus.

### Signature Component: Laufendes Workout
- **Kopfleiste:** Zurück links, die Dauer als Pille mit Uhr-Symbol in der Mitte, „Beenden“ als getönte grüne Pille rechts. Darunter der Workout-Name groß und die Restzeit grau.
- **Satztabelle:** „Satz | Vorher | kg | Wdh. | ✓“. Aufwärmsätze heißen „A“ (Bernstein). Der Haken ist eine graue 32px-Fläche; erledigt wird er grün mit weißem Haken, und die Zeile wird grün getönt. Wischen nach links zeigt „Löschen“ auf dem roten Flächenton.
- **Spalte „Vorher“:** Werte und Überschrift stehen mittig, ruhig und grau.
- **Aufwärmen:** „Alle abhaken“ als graue Pille im Kopf der Karte, solange sie offen und nicht erledigt ist.
- **Abhaken:** Solange der Finger auf dem Haken liegt, hebt sich die ganze Zeile heraus (4 % größer, runde Ecken, Schatten, im Dunkeln etwas heller) und federt beim Loslassen zurück.
- **Nächster Satz:** Die Zeile, die als Nächstes dran ist, ist zart blau getönt (Akzent zu 16 % im Dunkeln, 10 % im Hellen). Es ist immer höchstens eine.
- **Fertige Übungen:** kompakte Zeilen (Name, grüner Haken, Sätze), grün getönt wie die erledigten Sätze und zu einer Gruppe verbunden; Antippen klappt sie wieder auf.
- **Satz-Knöpfe:** „Aufwärmsatz“ und „Satz“ als graue Knöpfe über die ganze Breite.
- **Pausen-Kapsel:** dunkle Pille unten (58px): im Ruhezustand „Pause starten“ mit Ton-Hinweis, laufend „Pause“, die Zeit groß und „Stopp“ als helle Pille. Ein blauer Rahmen läuft im eingestellten Takt einmal um die Kapsel. Beim Tippen ins Feld gleitet sie weg.

### Wochenplan
- **Kästchen je Termin:** Hantel auf blauem Grund für Workouts, Sportbild auf Violett für den Hauptsport, grüner Haken für Erledigtes. Dieselben Kästchen stehen auf der Startkarte und in der Wochenliste; heute ist hinterlegt.
- **Spiel und Turnier:** weißer Pokal auf vollem Violett, damit sie sich vom normalen Training abheben. In Turnierwochen steht über der Woche eine Karte, die sagt, welcher Plan gilt.
- **Wechsel:** In der Woche steht immer nur das Workout, das dran ist, darunter klein „im Wechsel mit Lower A“. Den Umschalter „Im Wechsel | Beide“ zeigt das Blatt eines Tages erst ab zwei Workouts.
- **Startknopf:** Mit Plan nennt er das Workout von heute, darunter eine kleinere Zeile („Heute dran“, Dauer). Daneben „Andere“ als graue Karte.
- **Bewertung:** Sie erscheint erst, wenn ein Workout eingeplant ist. Urteil, Balkenstreifen und Figur wie in der Muskelbalance. Direkt dabei steht immer der Hinweis „Nur eine Empfehlung: Dein Körpergefühl geht vor.“

### Körperfigur
Ein männlicher und ein weiblicher Körper im gleichen Stil: gleiche Muskeln, Linienstärken, Verläufe und Größe. Der weibliche hat eigene, fließende Linien (schmale runde Schultern, schlanke Glieder, weicher Schwung von Taille zu Hüfte) und rundere Muskelformen. Beide sind sachlich und anatomisch, ohne Gesicht, Ohren und Haare.

### Maskottchen
Das Faultier hängt an der Kachel „Diese Woche“, sitzt auf dem Kalender im Verlauf und spricht in einer blauen Sprechblase. Es bleibt in jeder Überarbeitung.

### Bild zum Teilen
Nach dem Workout entsteht ein Bild im Story-Format (1080 × 1920). Es wirbt für die App, darum gehören das Faultier, das App-Icon und der Name „Training“ immer dazu, Icon und Name in beiden Designs an derselben Stelle.
- **Hantel (wie viel?):** das App-Logo als Datenbild auf dem Blau des Icons. Das Faultier hängt an der Hantel, jede Übung ist eine Scheibe: Höhe = schwerster Satz, Dicke = Sätze, Gold (#FFC94D) = Rekord. Darunter das Gesamtgewicht als größte Zahl, umgerechnet in Faultiere (5 kg).
- **Muskeln (was?):** beide Körperansichten auf Nachtblau (#13315C bis #081B36), die trainierten Muskeln leuchten blau, dazwischen stemmt das Faultier mit. Die Überschrift nennt die Muskelgruppen.
- Höchstens drei Angaben in einer Zeile, die Einheit klein dahinter, keine Beschriftung darunter. Alles in der runden Schrift, flach, ohne Schatten.

## Do's and Don'ts

### Do:
- **Do** Karten flach halten: Gruppenfläche, 14px Rundung, kein Schatten, keine Kante.
- **Do** Abschnittstitel fett in Satzschreibung setzen (20px, 700).
- **Do** Kennzahlen in ui-rounded fett mit kleiner grauer Einheit setzen.
- **Do** für farbige Schrift die Tinten verwenden (hell: #1A7431 Grün, #925900 Bernstein, #C8352B Rot; dunkel: #5AA2EE Blau auf grauen Flächen, #FF6961 Rot).
- **Do** jede Tippfläche mindestens 44px groß machen, auch wenn das Sichtbare kleiner ist.
- **Do** erledigte Sätze grün zeigen: gefüllter Haken (#28A745 / #34C759) und getönte Zeile.
- **Do** das Faultier behalten.

### Don't:
- **Don't** Kapitelzeilen in Versalien mit Sperrung verwenden.
- **Don't** weiße Schrift auf Grün setzen; grüne Knöpfe sind getönt.
- **Don't** weiße Schrift auf die Signaltöne setzen (Blau #3A8BDB, Rot #FF453A / #D9493D); sie steht auf den Flächentönen (#3176BA, #D6372D / #C8352B).
- **Don't** Nicht-Antippbares blau färben.
- **Don't** Glas oder Schatten auf Karten im Inhalt legen.
- **Don't** das iOS-Systemblau (#0A7AFF) einsetzen; das App-Blau bleibt.
- **Don't** Zeichen oder Emoji als Symbole verwenden; Symbole sind SVG.
