// Schultern ohne Sitzmaschine: Druecken ueber Kopf, Seit- und Frontheben, Rudern aufrecht, Rotation am Kabel, Liegestuetze kopfueber.
import { add, sub, mix, mul, dirDeg, smooth } from './mathe.js';
import { Mesh } from './formen.js';
import { J, L } from './koerper.js';
import { schiebe } from './maschine.js';
import { figur, amRumpf, ballen, RUMPF, lage, X, Y } from './haltung.js';
import { ziehen, senken, eigenerTakt } from './uebung.js';
import { bank, multipresse, multistange, landminestange, landminefuss, LANDMINE, LOGO_LANGHANTEL, matte, MATTE, wand } from './geraete.js';
import { mitHanteln, mitStange, stand, STEH } from './frei.js';
import { kabelturm, amTurm, einhand, zugtau } from './kabelturm.js';

const O = { REST: 0.5, ablauf: ziehen, PLATZ: 0 }, rad = (g) => g * Math.PI / 180;
/** Freie Hand liegt an der Huefte H */
export const anHuefte = (H) => ({ ort: [0.19, H[1] + 0.13, H[2] - 0.035], oben: [0.9, 0.35, 0.4], finger: [-0.5, -0.3, 1], pol: [1, 0, -0.9] });

/** Freier Arm haengt locker am Koerper, S = Schultergelenke (y, z) */
export const locker = (S) => ({ ort: [0.262, S[1] - 0.488, S[2] + 0.03], oben: [1, 0.1, 0.12], finger: [-0.08, -1, 0.16], pol: [0.25, 0, -1] });

// ---------- Druecken ueber Kopf ----------
/** Push Press: ruhig in die Knie, dann schiessen Beine und Arme das Gewicht in einem Zug nach oben, langsam zurueck. k 0.17 = tiefster Punkt, dort setzt der Druck der Arme ein */
const SCHWUNG = eigenerTakt({ T: 4.6, k: [[0.35, 0], [0.85, 0.17], [1.27, 1], [2.1, 1], [4.3, 0]], luft: [[0, 0.5], [0.8, 1], [1.3, 0.1], [2.1, 0], [4.2, 0.9], [4.6, 0.5]], last: [[0, 0.4], [0.8, 0.75], [1.0, 1], [1.45, 0.8], [2.2, 0.7], [4.4, 0.4]], phasen: [[0, 'hoch'], [2.1, 'ab']] });
/** Am Ende des Beinstosses kommen die Fersen kurz hoch. h: so weit (Grad) */
const ferse = (k) => 24 * smooth(0.2, 0.42, k) * (1 - smooth(0.6, 0.95, k)), hebt = (k) => 0.115 * Math.sin(rad(ferse(k))) * 0.9;
const stoss = (k, x) => { const f = ballen([x + 0.005, 0.018, -0.01 + J.zehen[2]], Y, [0, 0, 1], ferse(k)); return { ...f, vorn: [x, 0, 1] }; };
/** Langhantel im Stehen. schwung: Push Press, die Beine geben den Anstoss */
export function druecken({ schwung = false } = {}) {
  const tief = (k) => (schwung ? 0.1 * Math.sin(Math.PI * smooth(0, 0.34, k)) ** 1.5 : 0), an = (k) => (schwung ? smooth(0.17, 1, k) : k);
  const auf = (k) => (schwung ? hebt(k) : 0), H = (k) => [0, STEH + 0.008 - tief(k) + auf(k), -0.02 - tief(k) * 0.35 + auf(k) * 0.5], rumpf = (k) => mix(94, 90, an(k)) - tief(k) * 40;
  const mitte = (k) => { const u = an(k), S = amRumpf(H(k), rumpf(k), RUMPF); return [0, mix(S[1] + 0.045, S[1] + 0.585, u), mix(S[2] + 0.135, S[2] + 0.02, u) + 0.055 * Math.sin(Math.min(1, u * 1.35) * Math.PI)]; };
  const pose = (k) => { const u = an(k); return figur({ huefte: H(k), rumpf: rumpf(k), kopf: -14 * Math.sin(Math.PI * Math.min(1, u * 1.3)) - 2, bein: schwung ? stoss(k, 0.15) : stand(-0.01, 0.15), arm: { griff: [0.28, ...mitte(k).slice(1)], achse: [-1, 0, 0], pol: [mix(0.45, 0.9, u), -1, mix(0.55, 0.1, u)], fest: true } }); };
  return mitStange({ ...O, ...(schwung ? SCHWUNG : {}), pose, KAMERA: { az: 48, el: 6, ziel: [0, 1.13, 0], breite: 2.6, hoehe: 2.6 } }, mitte);
}
/** Push Press mit Kurzhanteln: neben den Schultern, der Griff bleibt neutral */
export function schwungKH() {
  const tief = (k) => 0.1 * Math.sin(Math.PI * smooth(0, 0.34, k)) ** 1.5, an = (k) => smooth(0.17, 1, k), H = (k) => [0, STEH + 0.008 - tief(k) + hebt(k), -0.02 - tief(k) * 0.35 + hebt(k) * 0.5], rumpf = (k) => mix(92, 90, an(k)) - tief(k) * 40;
  const pose = (k) => { const u = an(k), S = amRumpf(H(k), rumpf(k), RUMPF); return figur({ huefte: H(k), rumpf: rumpf(k), kopf: -2, bein: stoss(k, 0.15), arm: { griff: [mix(0.265, 0.2, u), S[1] + mix(0.04, 0.6, u), S[2] + mix(0.125, 0.015, u)], achse: [mix(-0.25, -0.35, u), 0, -1], pol: [mix(0.45, 0.85, u), -1, mix(0.5, 0.15, u)] } }); };
  return mitHanteln({ ...O, ...SCHWUNG, pose, KAMERA: { az: 48, el: 6, ziel: [0, 1.13, 0], breite: 2.2, hoehe: 2.55 } });
}
const SITZ = { H: [0, 0.505, 0], w: 101, bein: { knoechel: [0.2, 0.075, 0.42], vorn: [0.25, 1, 0.5] } };
const hoheBank = (m) => bank(m, { huefte: SITZ.H, lehne: SITZ.w, sitz: 2, kopf: 0.8 });
const SITZKAMERA = { az: 46, el: 9, ziel: [0, 0.86, 0], breite: 2.1, hoehe: 2.05 };
/** Kurzhanteln im Sitzen. arnold: die Haende drehen sich auf dem Weg nach oben */
export function drueckenKH({ arnold = false } = {}) {
  const { H, w, bein } = SITZ, S = amRumpf(H, w, RUMPF);
  const pose = (k) => {
    let griff = [mix(0.37, 0.19, Math.sin(k * Math.PI / 2) ** 2), mix(S[1] + 0.1, S[1] + 0.6, k), S[2] + mix(0.06, 0.02, k)], achse = [-1, 0, 0], pol = [0.75, -1, mix(0.2, 0.05, k)];
    if (arnold) {
      const u = smooth(0, 0.62, k), d = rad(180 * u);
      griff = [mix(mix(0.135, 0.37, u), 0.19, smooth(0.5, 1, k)), mix(S[1] + 0.05, S[1] + 0.6, k), S[2] + mix(0.25, 0.04, u)];
      achse = [Math.cos(d), 0, -Math.sin(d)]; pol = [mix(0.12, 0.85, u), -1, mix(0.45, 0.1, u)];
    }
    return figur({ huefte: H, rumpf: w, kopf: 3, bein, arm: { griff, achse, pol } });
  };
  return mitHanteln({ ...O, REST: arnold ? 0.75 : 0.5, pose, KAMERA: SITZKAMERA }, { dazu: hoheBank });
}
export function drueckenMulti() {
  const { H, w, bein } = SITZ, S = amRumpf(H, w, RUMPF), z = S[2] + 0.145;
  const mitte = (k) => [0, mix(S[1] + 0.05, S[1] + 0.555, k), z];
  const pose = (k) => figur({ huefte: H, rumpf: w, kopf: 0, bein, arm: { griff: [0.33, ...mitte(k).slice(1)], achse: [-1, 0, 0], pol: [0.7, -1, 0.15], fest: true } });
  return {
    ...O, pose, LOGO: LOGO_LANGHANTEL, bewegt: (k) => [schiebe(mitte(k))],
    geraet: () => { const m = new Mesh(); hoheBank(m); multipresse(m, z); return { fest: m.done(), teile: [multistange().done()] }; },
    KAMERA: { az: 48, el: 10, ziel: [0, 0.98, 0], breite: 2.5, hoehe: 2.35 },
  };
}
/** Landmine Press: eine Hand am Ende der Stange */
export function landmine() {
  const P = [0.17, 0.06, 1.5], w0 = 44, w1 = 59.5, H = (k) => [0, 0.88, mix(-0.03, 0.03, k)];
  const d = (k) => { const g = rad(mix(w0, w1, k)); return [0, Math.sin(g), -Math.cos(g)]; };
  const pose = (k) => figur({
    huefte: H(k), rumpf: mix(88, 80, k), kopf: -4, bein: { knoechel: [0.13, 0.148, -0.36], vorn: [0.05, 0, 1], sohle: [0, 0.82, 0.57], spitze: [0.1, -0.57, 0.82] }, beinRe: { knoechel: [0.12, 0.075, 0.2], vorn: [0.1, 0, 1] },
    arm: { griff: add(P, mul(d(k), LANDMINE)), achse: d(k), pol: [mix(0.35, 0.5, k), -1, -0.1], fest: true }, armRe: locker(amRumpf(H(k), mix(88, 80, k), RUMPF)),
  });
  return {
    ...O, pose, bewegt: (k) => { const z = d(k); return [lage(X, [0, -z[2], z[1]], z, P)]; }, // laengs z zum Griff
    geraet: () => { const m = new Mesh(); landminefuss(m, P); return { fest: m.done(), teile: [landminestange().done()] }; },
    KAMERA: { az: 24, el: 10, ziel: [0.05, 0.86, 0.45], breite: 2.5, hoehe: 2.1, schwenk: 10 },
  };
}

// ---------- Liegestuetze fuer die Schultern ----------
export function pike() {
  const A = [0, 0, -1.0], f = ballen([0.12, MATTE + 0.018, A[2] - 0.06], Y, [0, 0, 1], 42), K = f.knoechel, b = L.oberschenkel + L.unterschenkel - 0.003;
  const pose = (k) => {
    const S = [0, mix(MATTE + 0.508, 0.325, k), mix(-0.14, -0.015, k)], v = [0, S[1] - K[1], S[2] - K[2]], l = Math.hypot(...v), u = mul(v, 1 / l), a = (b * b - RUMPF * RUMPF + l * l) / (2 * l), h = Math.sqrt(b * b - a * a);
    const H = [0, K[1] + u[1] * a + u[2] * h, K[2] + u[2] * a - u[1] * h], w = Math.atan2(S[1] - H[1], S[2] - H[2]) * 180 / Math.PI;
    return figur({ huefte: H, rumpf: w, kopf: 8, bein: { knoechel: K, vorn: [0, -0.5, 1], fuss: f.fuss, zehen: f.zehen }, arm: { ort: [0.27, MATTE + 0.021, 0], oben: Y, finger: [-0.12, 0, 1], pol: [0.75, 0.35, -0.8] } });
  };
  return { pose, REST: 0.5, ablauf: senken, bewegt: () => [], geraet: () => { const m = new Mesh(); matte(m, -1.35, 0.35, 0.4); return { fest: m.done(), teile: [] }; }, KAMERA: { az: 28, el: 8, ziel: [0, 0.46, -0.5], breite: 2.15, hoehe: 1.45 } };
}
export function handstand() {
  const WZ = 0.24, ZF = WZ - 0.062, b = RUMPF + L.oberschenkel + L.unterschenkel;
  const pose = (k) => {
    const S = [0, mix(MATTE + 0.545, 0.379, k), mix(0.0, 0.035, k)], g = Math.asin((ZF - S[2]) / b), w = 90 - g * 180 / Math.PI;
    const H = add(S, mul(dirDeg(w), RUMPF));
    return figur({ huefte: H, rumpf: w + 180, kopf: 4, bein: { winkel: [w, w, 40] }, arm: { ort: [0.29, MATTE + 0.021, 0], oben: Y, finger: [-0.12, 0, 1], pol: [0.8, 0.35, -0.75] } });
  };
  return { pose, REST: 0.5, ablauf: senken, bewegt: () => [], geraet: () => { const m = new Mesh(); matte(m, -0.75, WZ - 0.02, 0.4); wand(m, WZ); return { fest: m.done(), teile: [] }; }, KAMERA: { az: -42, el: 6, ziel: [0, 1.02, 0], breite: 2.2, hoehe: 2.45 } };
}

// ---------- Seitheben und Frontheben ----------
const STEHKAMERA = { az: 58, el: 6, ziel: [0, 0.98, 0], breite: 2.05, hoehe: 2.05 };
// Das Netz entsteht mit fast gehobenem Arm: Von unten her gebaut, faellt die Schulter oben ein, statt rund zu bleiben
const SEIT = { REST: 0.8, ARMRUHE: false };
export function seitheben() {
  const H = [0, STEH, -0.02], S = amRumpf(H, 88, RUMPF);
  const pose = (k) => {
    const g = rad(mix(9, 87, k)), r = 0.56;
    return figur({ huefte: H, rumpf: 88, kopf: -2, bein: stand(-0.01), arm: { griff: [J.schulter[0] + r * Math.sin(g), S[1] - r * Math.cos(g), S[2] + mix(0.05, 0.13, k)], achse: [0, mix(0, -0.12, k), 1], pol: [0.15, mix(0, 0.5, k), -1] } });
  };
  return mitHanteln({ ...O, ...SEIT, pose, KAMERA: { ...STEHKAMERA, el: 17 } });
}
export function seithebenKabel() {
  const H = [0, STEH, -0.02], S = amRumpf(H, 88, RUMPF), T = kabelturm({ ort: [-1.0, 0.2], zu: [1, 0], hoehe: 0.32 });
  const pose = (k) => {
    const g = rad(mix(-17, 84, k)), r = 0.555;
    return figur({ huefte: H, rumpf: 88, kopf: -2, bein: stand(-0.02, 0.12), arm: { griff: [J.schulter[0] + r * Math.sin(g), S[1] - r * Math.cos(g) + mix(0.02, 0, k), S[2] + mix(0.2, 0.15, k)], achse: [0, 0, 1], pol: [0.4, mix(0, 0.5, k), -1] }, armRe: locker(S) });
  };
  return { ...O, ...SEIT, pose, ...amTurm(T, einhand(pose, T.quelle)), KAMERA: { az: 66, el: 15, ziel: [-0.18, 1.0, 0.05], breite: 2.4, hoehe: 2.35, schwenk: 10 } };
}
export function fronthebenKH() {
  const H = [0, STEH, -0.03], S = amRumpf(H, 88, RUMPF);
  const pose = (k) => figur({ huefte: H, rumpf: 88, kopf: -2, bein: stand(-0.01), arm: { griff: add([0.2, S[1], S[2]], mul(dirDeg(mix(-72, 2, k)), 0.565)), achse: [-1, 0, 0], pol: [1, mix(0, -0.6, k), mix(-0.6, 0, k)] } });
  return mitHanteln({ ...O, pose, KAMERA: { ...STEHKAMERA, az: 34 } });
}
export function fronthebenKabel() {
  const H = [0, STEH, -0.03], S = amRumpf(H, 86, RUMPF), T = kabelturm({ ort: [0.36, -1.12], zu: [0, 1], hoehe: 0.32 });
  const pose = (k) => figur({ huefte: H, rumpf: 86, kopf: -2, bein: { knoechel: [0.12, 0.075, -0.1], vorn: [0.1, 0, 1] }, beinRe: { knoechel: [0.13, 0.075, 0.12], vorn: [0.1, 0, 1] }, arm: { griff: add([mix(0.31, 0.22, k), S[1], S[2]], mul(dirDeg(mix(-86, 2, k)), 0.555)), achse: [-1, 0, 0], pol: [1, mix(0, -0.6, k), mix(-0.6, 0, k)] }, armRe: locker(S) });
  return { ...O, pose, ...amTurm(T, einhand(pose, T.quelle)), KAMERA: { az: 24, el: 8, ziel: [0.05, 1.03, -0.28], breite: 2.5, hoehe: 2.35, schwenk: 10 } };
}
export function vorgebeugtSeit() {
  const H = [0, 0.775, -0.33], w = 17, S = amRumpf(H, w, RUMPF);
  const pose = (k) => {
    const g = rad(mix(2, 66, k)), r = mix(0.56, 0.55, k); // Daumen zueinander: Der Arm ist nach innen gedreht, so arbeitet vor allem die hintere Schulter
    return figur({ huefte: H, rumpf: w, kopf: -16, bein: stand(-0.02, 0.15), arm: { griff: [J.schulter[0] + r * Math.sin(g), S[1] - r * Math.cos(g), S[2] + 0.04], achse: [-Math.cos(g), -Math.sin(g), mix(0.05, 0.4, k)], pol: [0.5, 1, -0.15] } });
  };
  return mitHanteln({ ...O, pose, KAMERA: { az: -40, el: 16, ziel: [0, 0.6, -0.05], breite: 2.0, hoehe: 1.6 } });
}
export function facePull() {
  const H = [0, 0.9, -0.34], w = 93, S = amRumpf(H, w, RUMPF), T = kabelturm({ ort: [0, 1.02], zu: [0, -1], hoehe: 1.62 });
  const pose = (k) => figur({
    huefte: H, rumpf: w, kopf: 0, bein: { knoechel: [0.13, 0.075, -0.46], vorn: [0.1, 0, 1] }, beinRe: { knoechel: [0.13, 0.075, -0.14], vorn: [0.1, 0, 1] },
    arm: { griff: [mix(0.09, 0.235, k), mix(S[1] + 0.07, S[1] + 0.15, k), S[2] + mix(0.55, 0.135, k)], achse: [mix(0.18, 0.62, k), mix(0.3, 0.12, k), -1], pol: [1, mix(-0.15, 0.05, k), mix(-0.2, -0.35, k)] }, // der Griff liegt in Richtung des Seils
  });
  return { ...O, pose, ...amTurm(T, zugtau(pose, T.quelle, 1, 0.29)), KAMERA: { az: -36, el: 9, ziel: [0, 1.04, 0.24], breite: 2.4, hoehe: 2.35, schwenk: 10 } };
}
/** Aufrechtes Rudern mit der Langhantel, breit gegriffen: Die Ellbogen fuehren und gehen nur bis auf Schulterhoehe */
export function rudernAufrecht() {
  const H = [0, STEH, -0.03], S = amRumpf(H, 88, RUMPF), x = 0.37;
  const mitte = (k) => [0, mix(S[1] - 0.538, S[1] - 0.255, k), S[2] + mix(0.125, 0.165, k)];
  const pose = (k) => figur({ huefte: H, rumpf: 88, kopf: -2, bein: stand(-0.01), arm: { griff: [x, ...mitte(k).slice(1)], achse: [-1, 0, 0], pol: [1, mix(0.1, 0.35, k), mix(-0.5, -0.1, k)], fest: true } });
  return mitStange({ ...O, pose, PLATZ: [2, 0], KAMERA: { ...STEHKAMERA, az: 46, breite: 2.3 } }, mitte);
}
/** Rotation am Kabel, der Ellbogen bleibt an der Seite. aussen: Turm auf der anderen Seite */
export function rotation(aussen) {
  const H = [0, STEH, -0.02], w = 89, S = amRumpf(H, w, RUMPF);
  const T = aussen ? kabelturm({ ort: [-0.98, 0.2], zu: [1, 0], hoehe: S[1] - 0.29 }) : kabelturm({ ort: [1.2, 0.12], zu: [-1, 0], hoehe: S[1] - 0.29 });
  const pose = (k) => {
    const sx = J.schulter[0], E = [sx + 0.035, S[1] - 0.282, S[2] + 0.01], g = rad(aussen ? mix(-58, 48, k) : mix(48, -58, k)), h = add(E, [0.303 * Math.sin(g), 0, 0.303 * Math.cos(g)]);
    return figur({ huefte: H, rumpf: w, kopf: -1, bein: stand(-0.01, 0.13), arm: { griff: h, achse: Y, pol: sub(E, mul(add([sx, S[1], S[2]], h), 0.5)) }, armRe: locker(S) });
  };
  return { ...O, pose, ...amTurm(T, einhand(pose, T.quelle)), KAMERA: { az: aussen ? -58 : 116, el: 9, ziel: [aussen ? -0.2 : 0.28, 1.03, 0.05], breite: 2.35, hoehe: 2.35, schwenk: 10 } };
}
