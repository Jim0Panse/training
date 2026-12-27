// Druecken und Fliegende im Liegen: auf flacher, schraeger oder negativer Bank oder auf dem Boden,
// mit Langhantel, Multipresse oder Kurzhanteln.
import { add, mul, dirDeg, mix } from './mathe.js';
import { Mesh } from './formen.js';
import { schiebe } from './maschine.js';
import { X, amRumpf, RUMPF, figur, an, rechts } from './haltung.js';
import { bank, beinrollen, ablage, multipresse, multistange, langhantel, LOGO_LANGHANTEL, kurzhantel, matte, MATTE, LIEGE } from './geraete.js';

const LAGEN = {
  flach: { huefte: [0, 0.565, 0], lehne: 180, sitz: 0, brust: 0.4, kamera: { az: 56, el: 19, ziel: [0, 0.62, -0.16], breite: 2.1, hoehe: 1.75 } },
  schraeg: { huefte: [0, 0.505, 0], lehne: 135, sitz: 4, brust: 0.46, kamera: { az: 56, el: 13, ziel: [0, 0.8, -0.06], breite: 2.1, hoehe: 1.95 } },
  negativ: { huefte: [0, 0.66, 0], lehne: 196, sitz: 16, brust: 0.375, kamera: { az: 48, el: 24, ziel: [0, 0.6, -0.1], breite: 2.15, hoehe: 1.75 } },
  boden: { huefte: [0, LIEGE, 0], lehne: 180, sitz: 0, brust: 0.4, kamera: { az: 48, el: 22, ziel: [0, 0.32, -0.14], breite: 1.85, hoehe: 1.6 } },
};
const BEINE = {
  boden: { knoechel: [0.2, 0.075, 0.42], vorn: [0.25, 1, 0.5] },
  negativ: { winkel: [16, -72, 6] },
  matte: { knoechel: [0.15, 0.075 + MATTE, 0.54], vorn: [0.1, 1, 0.3] },
};

/** lage: flach, schraeg, negativ, boden. mit: langhantel, multipresse, kurzhantel. art: druecken oder fliegen */
export function liegen({ lage = 'flach', mit = 'langhantel', art = 'druecken', eng = false, kamera = {} }) {
  const O = LAGEN[lage], H = O.huefte, back = dirDeg(O.lehne), front = dirDeg(O.lehne - 90), kh = mit === 'kurzhantel';
  const s = amRumpf(H, O.lehne, RUMPF), bein = BEINE[lage === 'negativ' ? 'negativ' : lage === 'boden' ? 'matte' : 'boden'];
  const multi = mit === 'multipresse';
  // Griff oben: senkrecht ueber der Schulter. Unten: Stange an der Brust, Kurzhanteln neben der Brust
  const breit = eng ? 0.165 : 0.4, unten = kh ? amRumpf(H, O.lehne, O.brust + 0.03, 0.1) : amRumpf(H, O.lehne, O.brust, 0.152);
  const oben = [0, s[1] + (kh ? 0.565 : 0.525), multi ? unten[2] : s[2] + 0.015];
  if (multi) oben[1] -= 0.012;
  if (lage === 'boden') unten[1] = 0.37;
  const griff = (k) => {
    if (art === 'fliegen') { // Bogen um die Schulter, unten beugen sich die Ellbogen etwas
      const w = mix(101, 4, k) * Math.PI / 180, r = mix(0.555, 0.485, k * k), aus = Math.cos(w) * r, hoch = Math.sin(w) * r;
      return [0.19 + aus, s[1] + hoch, s[2] + mix(0, 0.04, k)];
    }
    if (kh) { const x = mix(0.235, lage === 'boden' ? 0.4 : 0.43, Math.sin(k * Math.PI / 2)); return [x, mix(oben[1], unten[1], k), mix(oben[2], unten[2], k)]; }
    return [breit, mix(oben[1], unten[1], k), mix(oben[2], unten[2], k)];
  };
  const pol = eng ? add(add(mul(X, 0.35), mul(front, -0.75)), mul(back, -0.75)) : art === 'fliegen' ? [0.75, -0.8, 0.25] : add(add(mul(X, 0.75), mul(front, -0.75)), mul(back, lage === 'boden' ? -0.55 : -0.42));
  // Fliegende: Ueber der Brust liegen die Hanteln waagerecht nebeneinander, die Handflaechen zeigen genau zueinander. Laengs der Bank drehten sie sich oben ein
  const pose = (k) => figur({
    huefte: H, liegt: lage === 'boden', rumpf: O.lehne, kopf: lage === 'schraeg' ? 4 : 0, bein,
    arm: art === 'fliegen' ? { griff: griff(k), achse: add(mul([0, 0, -1], 1 - k), mul(back, k)), pol } : { griff: griff(k), achse: kh ? add([-1, 0, 0], mul(back, 0.25)) : [-1, 0, 0], pol, fest: !kh },
  });
  return {
    pose, REST: 0.55,
    bewegt: (k) => { if (!kh) { const g = griff(k); return [schiebe([0, g[1], g[2]])]; } const m = an(pose(k).griff); return [m, rechts(m)]; },
    geraet: () => {
      const m = new Mesh();
      if (lage === 'boden') matte(m, -1, 0.78);
      else bank(m, { huefte: H, lehne: O.lehne, sitz: O.sitz, sitzLang: lage === 'negativ' ? 0.3 : 0.32 });
      if (lage === 'negativ') { const p = pose(0), kn = p.unter.o, fu = p.fuss.o; beinrollen(m, H, [kn[1] - 0.085, kn[2] - 0.055], [fu[1] + 0.09, fu[2] + 0.07]); }
      if (mit === 'langhantel') ablage(m, oben[1] - 0.04, s[2] - 0.2);
      if (multi) multipresse(m, oben[2]);
      const teile = kh ? [kurzhantel().done(), kurzhantel().done()] : [(multi ? multistange() : langhantel()).done()];
      return { fest: m.done(), teile };
    },
    ...(kh ? {} : { LOGO: LOGO_LANGHANTEL }),
    PLATZ: 0, KAMERA: { ...O.kamera, ...(multi ? { ziel: [0, 0.94, -0.2], breite: 2.4, hoehe: 2.4, el: 13 } : {}), ...kamera },
  };
}
