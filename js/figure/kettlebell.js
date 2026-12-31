// Einarmig mit der Kettlebell: druecken, rudern und kopfueber halten.
import { add, mul, mix, dirDeg, smooth } from './mathe.js';
import { Mesh } from './formen.js';
import { figur, amRumpf, aufSchenkel, RUMPF, Y } from './haltung.js';
import { ziehen, halten } from './uebung.js';
import { kettlebell } from './geraete.js';
import { stand, STEH } from './frei.js';
import { locker } from './schulter.js';
import { beuge } from './arme.js';
import { glocke } from './tragen.js';

const O = { REST: 0.5, ablauf: ziehen, PLATZ: 0 };
/** richtung(f): von der Kugel zum Griff */
const mitKugel = (o, richtung) => ({ ...o, bewegt: (k) => { const f = o.pose(k).griff; return [glocke(f, richtung(f))]; }, geraet: () => ({ fest: new Mesh().done(), teile: [kettlebell().done()] }) });
/** Die Kugel liegt aussen am Unterarm an: hinter dem Handruecken und etwas Richtung Ellbogen */
const amUnterarm = (f) => add(mul(f.X, -0.83), mul(f.Y, -0.55));

/** Druecken: aus der Ablage an der Schulter nach oben, die Handflaeche dreht sich dabei nach vorn */
export function kbDruecken() {
  const H = [0, STEH, -0.02], w = 90, S = amRumpf(H, w, RUMPF);
  const pose = (k) => {
    const d = smooth(0.05, 0.75, k) * Math.PI / 2, a = -0.12 + d * 1.08;
    return figur({
      huefte: H, rumpf: w, kopf: -2, bein: stand(-0.01, 0.15),
      arm: { griff: [mix(0.165, 0.215, smooth(0, 0.6, k)) + 0.085 * Math.sin(Math.PI * k), mix(S[1] + 0.035, S[1] + 0.625, k), S[2] + mix(0.165, 0.012, smooth(0, 0.9, k))], achse: [-Math.sin(a), 0, -Math.cos(a)], pol: [mix(0.04, 0.9, smooth(0, 0.8, k)), -1, mix(0.35, 0.3, k)], blatt: true },
      armRe: locker(S),
    });
  };
  return mitKugel({ ...O, pose, KAMERA: { az: 42, el: 6, ziel: [0, 1.13, 0], breite: 2.2, hoehe: 2.55 } }, amUnterarm);
}
/** Rudern im Ausfallschritt, die freie Hand stuetzt auf dem vorderen Oberschenkel */
export function kbRudern() {
  const H = [0, 0.8, -0.24], w = 22, S = amRumpf(H, w, RUMPF);
  const pose = (k) => {
    const o = {
      huefte: H, rumpf: w + 2 * k, kopf: -16,
      bein: { knoechel: [0.16, 0.148, -0.68], vorn: [0, 0, 1], sohle: [0, 0.82, 0.57], spitze: [0.1, -0.57, 0.82] }, beinRe: { knoechel: [0.13, 0.075, 0.12], vorn: [0.1, 0, 1] },
      arm: { griff: [mix(0.245, 0.255, k), mix(S[1] - 0.59, S[1] - 0.29, k), mix(S[2] + 0.01, S[2] - 0.26, k)], achse: [mix(-0.6, -0.1, k), 0, 1], pol: [0.3, 1, -0.6], schulter: [0, 0, 0.022 * (1 - 2 * k)] },
    };
    return figur({ ...o, armRe: aufSchenkel(figur(o).re, { t: 0.15, x: 0 }) });
  };
  return mitKugel({ ...O, REST: 0.4, PLATZ: [1, 0], pose, KAMERA: { az: -34, el: 13, ziel: [0, 0.6, -0.1], breite: 2.1, hoehe: 1.65 } }, () => Y);
}
/** Kopfueber halten: der Griff steht senkrecht ueber dem Unterarm, die Kugel oben */
export function kbKopfueber() {
  const H = [0, STEH, -0.02], w = 90, S = amRumpf(H, w, RUMPF);
  const pose = (k) => { const b = beuge(S, -56, 90.5 - k, 0.268, 0.255); return figur({ huefte: H, rumpf: w, kopf: 0, bein: stand(-0.01, 0.14), arm: { griff: b.griff, achse: [-0.35, 0, -1], pol: b.pol }, armRe: locker(S) }); };
  return mitKugel({ pose, REST: 0, ablauf: halten, PLATZ: 0, KAMERA: { az: 44, el: 6, ziel: [0, 0.98, 0], breite: 2.05, hoehe: 2.05 } }, (f) => f.Y);
}
