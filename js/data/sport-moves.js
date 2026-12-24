// Typische Bewegung je Sportart (data/sports.js): die 3D-Figur macht sie vor und zeigt je Phase, wie stark welcher
// Muskel arbeitet. file: Datei in js/figure/sport/ (dort stehen Phasen, Belastung und passende Uebungen).
// hand: gezeigt fuer Rechtshaender, bei Linkshaendern arbeitet die andere Seite.

import { $t } from '../lib/i18n.js';

export const SPORT_MOVES = {
  badminton: { file: 'badminton-smash', name: $t('Sprung-Smash'), hand: true },
  tennis: { file: 'tennis-aufschlag', name: $t('Aufschlag'), hand: true },
  tischtennis: { file: 'tischtennis-topspin', name: $t('Vorhand-Topspin'), hand: true },
  fussball: { file: 'fussball-schuss', name: $t('Vollspannschuss'), hand: true },
  basketball: { file: 'basketball-wurf', name: $t('Sprungwurf'), hand: true },
  volleyball: { file: 'volleyball-angriff', name: $t('Angriffsschlag'), hand: true },
  handball: { file: 'handball-sprungwurf', name: $t('Sprungwurf'), hand: true },
  laufen: { file: 'laufen-sprint', name: $t('Laufschritt') },
  radfahren: { file: 'radfahren-tritt', name: $t('Runder Tritt') },
  schwimmen: { file: 'schwimmen-kraul', name: $t('Kraulzug') },
  klettern: { file: 'klettern-zug', name: $t('Dynamischer Zug') },
  kampfsport: { file: 'kampfsport-kick', name: $t('Rundkick'), hand: true },
  golf: { file: 'golf-abschlag', name: $t('Abschlag'), hand: true },
  rudern: { file: 'rudern-schlag', name: $t('Ruderschlag') },
  skifahren: { file: 'ski-schwung', name: $t('Carvingschwung') },
  eishockey: { file: 'eishockey-schuss', name: $t('Schlagschuss'), hand: true },
  turnen: { file: 'turnen-salto', name: $t('Rückwärtssalto') },
};
export const sportMove = (presetId) => (Object.hasOwn(SPORT_MOVES, presetId) ? SPORT_MOVES[presetId] : null);
