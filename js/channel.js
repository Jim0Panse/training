// Welche Version laeuft? Ein Code, drei Adressen (CLAUDE.md, „Drei Versionen“): Die Testversion zeigt alles, die
// Sammel- und die Tester-Version lassen weg, was noch erprobt wird (Testbereich, Entwicklungsmodus, Zyklus, Muskelbalance, Hauptsport, Jahresrueckblick und Jahresvorsaetze).
// Jede unbekannte Adresse gilt als freigegebene Version, damit dort nie versehentlich Unfertiges erscheint.

const TEST_HOSTS = ['jim0panse.github.io', 'localhost', '127.0.0.1', '[::1]'];
const LOCAL = ['localhost', '127.0.0.1', '[::1]'];
const KEY = 'training-channel';

/** Nur auf diesem Rechner: ?kanal=frei zeigt die freigegebene Version, ?kanal=test wieder die Testversion */
function preview() {
  if (!LOCAL.includes(location.hostname)) return false;
  try {
    const p = new URLSearchParams(location.search).get('kanal');
    if (p === 'frei') localStorage.setItem(KEY, p);
    if (p === 'test') localStorage.removeItem(KEY);
    return localStorage.getItem(KEY) === 'frei';
  } catch (e) { return false; }
}

export const TEST = TEST_HOSTS.includes(location.hostname) && !preview();
