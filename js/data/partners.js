// Beispiel-Partner fuer die Werbeplaetze (in Erprobung, components/ad.js). Alle sind erfunden und heissen „Muster-…“.
// Echte Anzeigen laegen genauso fest in der App, mit Anfang und Ende: nichts wird nachgeladen, nichts gemessen.
// Regeln fuer die Texte: kein Gesundheitsversprechen, keine Nahrungsergaenzung, hoechstens ein kurzer Satz.

import { $t } from '../lib/i18n.js';

/** name, icon, title, text (ein Satz), more (im Blatt), offer und code: der Vorteil fuer alle Nutzer */
export const PARTNERS = {
  band: {
    name: $t('Muster-Bänder'), icon: 'band', title: $t('Bänder in fünf Stärken'), text: $t('Mit Türanker und Tasche'),
    more: $t('Ein Set für zu Hause und unterwegs, passend zu allen Band-Übungen in der App.'), offer: $t('10 % auf alle Sets'), code: 'FAULTIER10',
  },
  eisen: {
    name: $t('Muster-Eisen'), icon: 'grip', title: $t('Gürtel und Bandagen'), text: $t('Für schwere Sätze mit der Hantel'),
    more: $t('Zubehör aus Leder und Baumwolle für das Training mit freien Gewichten.'), offer: $t('Versand geschenkt'), code: 'SCHWER',
  },
  hantel: {
    name: $t('Muster-Hanteln'), icon: 'dumbbell', title: $t('Verstellbare Kurzhanteln'), text: $t('Viele Gewichte in einer Hantel'),
    more: $t('Ein Paar statt eines ganzen Regals, für wenig Platz zu Hause.'), offer: $t('15 % auf das erste Paar'), code: 'FAUL15',
  },
};

/** Wer auf welchem Platz steht. Fuer alle Nutzer gleich */
export const PLACES = { start: 'hantel', summary: 'hantel', list: 'band', workout: 'band' };

/** Passend zur Uebung, also zum Inhalt der Seite, nie zum Nutzer. Geraete ohne Eintrag bleiben ohne Anzeige */
export const BY_GEAR = { band: 'band', langhantel: 'eisen', landmine: 'eisen' };

/** Workout eines Partners, das man uebernehmen kann */
export const PARTNER_WORKOUT = {
  id: 'partner-band', partner: 'band', name: $t('Ganzkörper mit Band'),
  items: [['rdl-band', 3, 10, 15], ['liegestuetze-band', 3, 8, 15], ['rudern-band', 3, 10, 15], ['schulterdruecken-band', 3, 10, 15], ['latzug-band', 3, 10, 15], ['beckenheben-band', 3, 12, 20]],
};
