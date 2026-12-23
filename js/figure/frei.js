// Freie Gewichte: Hanteln und Stangen, die mit den Haenden gehen, und der sichere Stand.
import { Mesh } from './formen.js';
import { an, rechts, lage, X } from './haltung.js';
import { schiebe } from './maschine.js';
import { kurzhantel, langhantel, LOGO_LANGHANTEL, szstange, matte } from './geraete.js';
import { cross } from './mathe.js';

/** Beine im Stand, die Knie leicht gebeugt; dazu die Huefte [0, 0.905, z] */
export const stand = (z = 0, x = 0.14) => ({ knoechel: [x, 0.075, z], vorn: [x, 0, 1] });
export const STEH = 0.905;
/** Kurzhanteln in beiden Haenden (nur: 'links' = eine) */
export const mitHanteln = (o, { nur, dazu = () => {} } = {}) => ({
  ...o,
  bewegt: (k) => { const p = o.pose(k), l = an(p.griff); return nur ? [l] : [l, rechts(p.re ? an(p.re.griff) : l)]; },
  geraet: () => { const m = new Mesh(); dazu(m); return { fest: m.done(), teile: (nur ? [kurzhantel()] : [kurzhantel(), kurzhantel()]).map((t) => t.done()) }; },
});
/** Langhantel bei mitte(k) */
export const mitStange = (o, mitte, { dazu = () => {}, bau = langhantel } = {}) => ({
  ...o, LOGO: LOGO_LANGHANTEL,
  bewegt: (k) => [schiebe(mitte(k))],
  geraet: () => { const m = new Mesh(); dazu(m); return { fest: m.done(), teile: [bau().done()] }; },
});
/** SZ-Stange: mitte(k) = Ort zwischen den Haenden, n(k) = Richtung, in die der Knick zeigt, g = Griffstelle aus SZ */
export const mitSZ = (o, mitte, n, g, { dazu = () => {} } = {}) => ({
  ...o,
  bewegt: (k) => { const y = n(k), m = mitte(k); return [lage(X, y, cross(X, y), m.map((v, i) => v - y[i] * g.y))]; },
  geraet: () => { const m = new Mesh(); dazu(m); return { fest: m.done(), teile: [szstange().done()] }; },
});
export { matte };
