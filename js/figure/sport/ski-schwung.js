// Zwei Carvingschwuenge den Hang hinunter: Linksschwung, umsteigen, Rechtsschwung. Der Schnee zieht unter der Figur vorbei.
import { add, mul, matMul, cross, norm, smooth } from '../mathe.js';
import { figur, rumpfLage, amKoerper, kippe, an, rechts, X } from '../haltung.js';
import { bewegung, arm, inHand, matrix } from '../sport.js';
import { hang, hanglage, ski, skistock, torstange, SKI } from '../geraete.js';
import { bodenlinien } from '../sprung.js';

const T = 2.4, WEG = 7.2, GRAD = Math.PI / 180, STEIL = -13, KIPPT = 33, KURS = 24, M = hanglage(STEIL), O = M.slice(12, 15), A2 = 2 * Math.PI / T;
const X0 = WEG * Math.tan(KURS * GRAD) / (2 * Math.PI) * 0.94; // so weit pendeln die Ski zur Seite, damit sie in Fahrtrichtung zeigen
function stand(t) {
  const s = Math.sin(A2 * t), c = Math.cos(A2 * t), l = Math.sign(s) * Math.abs(s) ** 0.85, A = KIPPT * l, psi = -KURS * c, tief = Math.abs(l), piste = 0.006 * Math.sin(9 * A2 * t) * (0.4 + tief) + 0.004 * Math.sin(14 * A2 * t + 1), w = psi * GRAD, a = A * GRAD * 1.12;
  const D = [Math.sin(w), 0, Math.cos(w)], Q = [Math.cos(w), 0, -Math.sin(w)], N = add(mul([0, 1, 0], Math.cos(a)), mul(Q, Math.sin(a))), mitte = [-X0 * s, 0, 0.02];
  // Fuss auf der Kante; der innere Ski faehrt etwas weiter vorn. seite: 1 = links
  const fuss = (seite) => { const innen = seite * l, p = add(mitte, add(mul(Q, seite * (0.125 + 0.03 * tief)), mul(D, 0.07 * innen))); return { knoechel: add([p[0], 0.004, p[2]], add(mul(N, 0.075 + SKI), [0, 0.035 * tief, 0])), vorn: add(D, add(mul(N, 0.1), mul(Q, 0.35 * l))), sohle: N, spitze: D }; };
  const m = ({ knoechel: k, vorn, sohle, spitze }) => { const r = (v) => [-v[0], v[1], v[2]]; return { knoechel: r(k), vorn: r(vorn), sohle: r(sohle), spitze: r(spitze) }; };
  const o = { huefte: [mitte[0] + 0.46 * l + 0.03 * s, 0.8 - 0.16 * tief + 0.02 * Math.abs(c) + piste, -0.13], rumpf: 60 + 4 * tief, wende: psi * 0.75, dreh: -psi * 0.45, kipp: A * 0.62, neige: -A * 0.42, beuge: 10 };
  return { l, tief, o, li: fuss(1), re: m(fuss(-1)), psi, c };
}
const pose0 = (t) => {
  const s = stand(t), b = amKoerper(rumpfLage(s.o).rumpf), st = (seite) => 0.5 + 0.5 * Math.max(0, seite * Math.cos(A2 * t)); // kurz vor dem Umsteigen geht der Stock der neuen Kurve nach vorn
  const a = (seite) => { const v = st(seite); return [[0.6 - 0.1 * v, -0.62, 0.55 + 0.1 * v], [0.32 - 0.15 * v, -0.12 + 0.12 * v, 0.95], [0.05, 0.75 + 0.12 * v, 0.62 - 0.45 * v]]; };
  return kippe(figur({ ...s.o, einseitig: false, kopf: { nick: -30, dreh: -s.psi * 0.3, neige: -s.l * 5 }, bein: s.li, beinRe: s.re, arm: arm(b, a(1), { faust: true }), armRe: arm(b.re, a(-1), { faust: true }) }), [X, M.slice(4, 7), M.slice(8, 11)], O);
};
const fahrt = (t) => WEG * t / T, linien = bodenlinien(fahrt, 0.6, { lage: (q) => matMul(M, q) });
const tor = (t, i) => { const z = ((WEG * (0.25 + 0.5 * i) - fahrt(t) + WEG / 2) % WEG + WEG) % WEG - WEG / 2, s = Math.max(0.001, 1 - smooth(0.95, 1.4, Math.abs(z))), n = norm(add(M.slice(4, 7), [0, 0.6, 0])), x = i ? -0.52 : 0.52, p = matMul(M, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1]).slice(12, 15); return [...mul(X, s), 0, ...mul(n, s), 0, ...mul(cross(X, n), s), 0, ...p, 1]; };
/** Spuren der beiden Ski: wo der Fuss zur Zeit t war, liegt jetzt weiter hinten */
const spuren = (t, jetzt) => { const s = stand(t), z = fahrt(t) - fahrt(jetzt); return [s.li, s.re].map((f, i) => { const k = f.knoechel, x = i ? -k[0] : k[0]; return [-0.035, 0.035].map((d) => matMul(M, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x + d, 0.008, k[2] + z, 1]).slice(12, 15)); }); };

export default bewegung({
  T, pose: pose0, tempo: 1, zeitlupe: 0.4, name: 'Carvingschwung', ausruestung: 'Ski und Stöcke',
  geraet: (m) => hang(m, STEIL, 0.95), teile: () => [ski(), ski(), skistock(), skistock(), torstange(), torstange(), ...linien.teile().map((q) => ({ done: () => q }))],
  bewegt: (t) => { const p = pose0(t); return [an(p.fuss), rechts(an(p.re.fuss)), matrix(inHand(p, false)), matrix(inHand(p, true)), tor(t, 0), tor(t, 1), ...linien.lage(t)]; },
  spur: { dauer: 0.55, bahnen: spuren, farbe: '#6E8C99', kraft: () => 0.9 },
  ruhe: { hueft: 40, knie: 44, heb: 50, flach: false }, kamera: { az: 62, el: 9, ziel: [0, 0.98, 0], breite: 2.6, hoehe: 2.5, schwenk: 14 },
  phasen: [
    { id: 'steuern', ab: 0.12, titel: 'Linksschwung', text: 'Das rechte Bein ist außen und trägt die Last. Du drückst mit gebeugten Knien gegen die Fliehkraft.', last: { quadrizeps: [0.6, 1], gesaess: [0.5, 0.95], adduktoren: [0.75, 0.6], beinbeuger: [0.4, 0.6], waden: [0.35, 0.55], schienbein: 0.5, unterer_ruecken: 0.6, seitl_bauch: [0.45, 0.75], bauch_oben: 0.4 }, uebungen: ['wandsitz', 'kniebeuge', 'bulgarian-split-squats', 'cossack-squat', 'ausfallschritte-seitlich'] },
    { id: 'umsteigen', ab: 1.02, titel: 'Umsteigen', text: 'Kurz aufrichten, der Stock tippt in den Schnee, dann kippst du auf die andere Kante.', last: { adduktoren: 0.7, seitl_bauch: 0.75, bauch_oben: 0.5, bauch_unten: 0.45, waden: 0.45, quadrizeps: 0.45, gesaess: 0.45, unterarme: 0.35, schulter_vorne: 0.3 }, uebungen: ['hip-adduction', 'copenhagen-plank', 'liniensprung-seitlich', 'russian-twists', 'seitstuetz'] },
    { id: 'steuern2', ab: 1.32, titel: 'Rechtsschwung', text: 'Jetzt trägt das linke Bein. Die Hüfte liegt innen, der Oberkörper bleibt ruhig und schaut ins Tal.', last: { quadrizeps: [1, 0.6], gesaess: [0.95, 0.5], adduktoren: [0.6, 0.75], beinbeuger: [0.6, 0.4], waden: [0.55, 0.35], schienbein: 0.5, unterer_ruecken: 0.6, seitl_bauch: [0.75, 0.45], bauch_oben: 0.4 }, uebungen: ['skatersprung', 'pistol-squat', 'beinpresse-einbeinig', 'hip-abduction', 'rdl-einbeinig'] },
    { id: 'umsteigen2', wie: 'umsteigen', ab: 2.22, titel: 'Umsteigen', text: 'Kurz aufrichten, der Stock tippt in den Schnee, dann kippst du auf die andere Kante.', last: { adduktoren: 0.7, seitl_bauch: 0.75, bauch_oben: 0.5, bauch_unten: 0.45, waden: 0.45, quadrizeps: 0.45, gesaess: 0.45, unterarme: 0.35, schulter_vorne: 0.3 }, uebungen: [] },
  ],
});
