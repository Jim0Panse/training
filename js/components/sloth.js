// Maskottchen: ein Faultier mit blauem Schweissband – immer dasselbe, nur in anderer Haltung.
// Reine Inline-SVGs ohne IDs (mehrere Faultiere auf einer Seite stoeren sich nicht).
//
// sloth(pose, { cls, quotes }) -> SVG-String; antippbar (data-sloth, data-quotes -> sloth-talk.js)
//   hang   haengt mit beiden Armen an einer Kante (Startseite, Kachel „Diese Woche“; Griffhoehe y = 0)
//   lift   steht und stemmt eine kleine Hantel (Zusammenfassung nach dem Workout; belohnende Sprueche)
//   sleep  schlaeft auf dem Bauch (leere Zustaende); schnarcht dauerhaft (CSS), hebt
//          verschlafen den Kopf, solange die Sprechblase steht, und schlaeft danach wieder ein
//   sit    sitzt auf einer Kante, Beine baumeln (Verlauf, oben rechts auf dem Kalender; Sitzhoehe y = 0);
//          richtet sich auf und laechelt, solange die Sprechblase steht
// Je nach Datum traegt es ein Accessoire (season(), siehe „Jahreszeiten“); App-Icon und Bild zum
// Teilen (slothArt) bleiben ohne.
//   pullup (gerade nirgends im Einsatz) haengt von hinten gesehen an einer Kante (Unterkante y = 0) und
//          macht Klimmzuege: beim Scrollen und beim Antippen je eine Wiederholung (sloth-motion.js
//          bewegt es ueber pullupPose); dreht den Kopf zur Seite, solange die Sprechblase steht
// Solange ein Faultier spricht, traegt es die Klasse .speaking (sloth-talk.js); CSS blendet dann
// das zweite Gesicht (.sl-face-alt) ein.
// slothHead(el) -> Kopfmitte auf dem Bildschirm (fuer die Sprechblase)
// logoSVG({ maskable }) -> App-Icon (Faultier mit Hantel), Vorlage fuer icons/logo.svg

import { $t } from '../lib/i18n.js';


const C = {
  fur: '#A27B59', furD: '#835F45', furL: '#C7A27D',
  mask: '#F6EAD8', patch: '#694A35', ink: '#25190F',
  claw: '#F3E8D6', blush: '#F09B92', band: '#3584D3',
};

const r1 = (n) => Math.round(n * 10) / 10;

// ---------- Kopf (Mitte 0,0) ----------
function eyes(kind) {
  return [-1, 1].map((s) => {
    const x = s * 7.6;
    if (kind === 'closed') return `<path d="M${r1(x - 3)} 1.2 Q${x} 3.9 ${r1(x + 3)} 1.2" fill="none" stroke="${C.mask}" stroke-width="1.5" stroke-linecap="round"/>`;
    if (kind === 'happy') return `<path d="M${r1(x - 3)} 2.4 Q${x} -1.6 ${r1(x + 3)} 2.4" fill="none" stroke="${C.mask}" stroke-width="1.6" stroke-linecap="round"/>`;
    // verschlafen: Auge offen, das Lid haengt halb darueber
    if (kind === 'drowsy') return `<g class="sl-lid"><ellipse cx="${x}" cy="1.6" rx="3.5" ry="3.1" fill="${C.mask}"/><circle cx="${x}" cy="2" r="2.3" fill="${C.ink}"/><circle cx="${r1(x - 0.8)}" cy="1.6" r="0.8" fill="#fff"/><path d="M${r1(x - 4.2)} 0.6 Q${x} -0.2 ${r1(x + 4.2)} 0.6 L${r1(x + 3.6)} -2.4 L${r1(x - 3.6)} -2.4 Z" fill="${C.patch}"/></g>`;
    return `<circle cx="${x}" cy="1.1" r="2.6" fill="${C.ink}"/><circle cx="${r1(x - 0.85)}" cy="0.2" r="0.95" fill="#fff"/>`;
  }).join('');
}

const MOUTH = {
  smile: `<path d="M-3 9.9 Q0 12.5 3 9.9" fill="none" stroke="${C.ink}" stroke-width="1.25" stroke-linecap="round"/>`,
  calm: `<path d="M-2.3 10.5 Q0 11.5 2.3 10.5" fill="none" stroke="${C.ink}" stroke-width="1.25" stroke-linecap="round"/>`,
  open: `<path d="M-3.4 9.3 Q0 10 3.4 9.3 Q2.7 13.8 0 13.8 Q-2.7 13.8 -3.4 9.3 Z" fill="${C.ink}"/><path d="M-1.7 12.7 Q0 11.5 1.7 12.7 Q0.9 13.7 0 13.7 Q-0.9 13.7 -1.7 12.7 Z" fill="#E47C73"/>`,
  snore: `<ellipse class="sl-snore" cx="0" cy="11.3" rx="2.2" ry="2" fill="${C.ink}"/>`, // offen, CSS laesst ihn atmen
};

// Augen, Mund und Baeckchen
function face(eye, mouth, blush = 0.55) {
  return eyes(eye) + MOUTH[mouth]
    + `<ellipse cx="-12.6" cy="8" rx="2.8" ry="1.6" fill="${C.blush}" opacity="${blush}"/>`
    + `<ellipse cx="12.6" cy="8" rx="2.8" ry="1.6" fill="${C.blush}" opacity="${blush}"/>`;
}

// ---------- Jahreszeiten ----------
// Ein Accessoire je nach Datum, die Haltungen bleiben: Weihnachtsmuetze im Dezember, Partyhut an Silvester
// (beim Bewegen leichtes Feuerwerk, sloth-motion.js), Hasenohren zu Ostern (Palmsonntag bis Ostermontag),
// Sonnenbrille im Sommer (Juni bis August). Herbst und Fruehling bleiben ohne. Gezeichnet im Kopf (Mitte 0,0,
// dreht mit); back liegt hinter dem Kopf, front davor. Der Testbereich kann eine Zeit vorgeben.
const ink = '#151A22';
const burst = (x, y, col) => `<g><circle cx="${x}" cy="${y}" r="1.1" fill="${col}"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
  const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  return `<path d="M${r1(x + c * 2.8)} ${r1(y + s * 2.8)} L${r1(x + c * 6)} ${r1(y + s * 6)}" stroke="${col}" stroke-width="1.3" stroke-linecap="round"/>`;
}).join('')}</g>`;
const ACC = {
  xmas: {
    // schlicht und klein: eine rote Spitze, die zur Seite faellt, schmaler Rand, kleiner Bommel; leicht schraeg
    front: `<g transform="rotate(-6 0 -15)"><path d="M-12.4 -15.4 C-11.6 -23.6 -5.6 -30 1.6 -30.8 C7.2 -31.4 12 -29.2 14.6 -25.2 C11.8 -26 9.4 -25.2 8.6 -23.4 C10.2 -21 11.6 -18.4 12.4 -15.4 Z" fill="#D24A40"/>
      <rect x="-14.8" y="-17.6" width="29.6" height="5.2" rx="2.6" fill="#F4EEE4"/>
      <circle cx="15.2" cy="-24.6" r="2.9" fill="#F4EEE4"/></g>`,
  },
  newyear: {
    front: `<g transform="rotate(-14 0 -16)"><path d="M-8.6 -16 L0 -43 L8.6 -16 Z" fill="#F2B544"/>
      <path d="M-6.7 -21.9 L6.7 -21.9 L5.3 -26.3 L-5.3 -26.3 Z" fill="#E4505E"/><path d="M-4.1 -30.1 L4.1 -30.1 L2.7 -34.4 L-2.7 -34.4 Z" fill="#E4505E"/>
      <ellipse cx="0" cy="-16" rx="9.2" ry="2" fill="#D99A2B"/><circle cx="0" cy="-43.4" r="3.4" fill="#E4505E"/></g>
      <g class="sl-fw">${burst(-27, -30, '#F2B544')}${burst(27, -38, '#E4505E')}${burst(-6, -54, '#5BC0F5')}</g>`,
  },
  easter: {
    back: [[-9.6, -16], [10.4, 17]].map(([x, a]) => `<g transform="rotate(${a} ${x} -14)"><ellipse cx="${x}" cy="-31" rx="5.4" ry="14.4" fill="#F6F0E6"/>
      <ellipse cx="${x}" cy="-30" rx="2.7" ry="10.6" fill="#F3B5C1"/></g>`).join(''),
  },
  summer: {
    front: `<path d="M-14.6 -0.6 L-18.8 -2.4 M14.6 -0.6 L18.8 -2.4" stroke="${ink}" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M-1.8 0.3 Q0 -1.2 1.8 0.3" fill="none" stroke="${ink}" stroke-width="1.4" stroke-linecap="round"/>
      ${[-1, 1].map((s) => `<path d="M${s * 1.6} -1.6 Q${s * 8.4} -3.4 ${s * 14.8} -1.8 Q${s * 15.4} 4.6 ${s * 9.4} 6.4 Q${s * 3.2} 7 ${s * 1.8} 2.2 Z" fill="${ink}"/>
        <path d="M${s * 5.4} 0.2 Q${s * 7.6} -1.4 ${s * 10.6} -1.2" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>`).join('')}`,
  },
};
export const SEASONS = [['', $t('Nach Datum')], ['xmas', $t('Dezember')], ['newyear', $t('Silvester')], ['easter', $t('Ostern')], ['summer', $t('Sommer')], ['none', $t('Ohne')]];
let seasonOverride = '';
/** Testbereich: Jahreszeit vorgeben ('' = nach Datum, 'none' = ohne) */
export function setSeasonOverride(v) { seasonOverride = SEASONS.some(([k]) => k === v) ? v : ''; }

/** Ostersonntag (Algorithmus von Meeus/Jones/Butcher) */
function easterSunday(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, (n % 31) + 1);
}
/** Accessoire fuer den Tag: 'xmas', 'newyear', 'easter', 'summer' oder '' */
export function season(d = new Date()) {
  if (seasonOverride) return seasonOverride === 'none' ? '' : seasonOverride;
  const mo = d.getMonth(), day = d.getDate();
  if ((mo === 11 && day === 31) || (mo === 0 && day === 1 && d.getHours() < 6)) return 'newyear'; // bis in die Nacht
  if (mo === 11) return 'xmas';
  const e = easterSunday(d.getFullYear());
  const from = new Date(e.getFullYear(), e.getMonth(), e.getDate() - 7); // Palmsonntag
  const to = new Date(e.getFullYear(), e.getMonth(), e.getDate() + 2); // bis Ende Ostermontag
  if (d >= from && d < to) return 'easter';
  if (mo >= 5 && mo <= 7) return 'summer';
  return '';
}
let acc = ''; // Accessoire der Zeichnung, die gerade entsteht (sloth, slothArt)

// alt = zweites Gesicht, das CSS zeigt, solange das Faultier spricht ({ eye, mouth, blush })
function head(x, y, rot, { eye = 'open', mouth = 'smile', alt = null } = {}) {
  const faces = alt
    ? `<g class="sl-face">${face(eye, mouth)}</g><g class="sl-face-alt">${face(alt.eye || eye, alt.mouth || mouth, alt.blush || 0.55)}</g>`
    : face(eye, mouth);
  const a = ACC[acc] || {};
  return `<g transform="translate(${x} ${y}) rotate(${rot})">${a.back ? `<g class="sl-acc">${a.back}</g>` : ''}
    <path d="M-5.2 -16.2 Q-4.6 -22.6 -1.2 -19 Q0.6 -24.2 3.4 -18.6 Q6.8 -21.4 5.8 -15.8 Z" fill="${C.fur}"/>
    <ellipse rx="21" ry="18.6" fill="${C.fur}"/>
    <path d="M0 -7.2 C8.6 -11.6 17.6 -7.6 17.4 1.6 C17.2 10.4 9.4 15.6 0 15.6 C-9.4 15.6 -17.2 10.4 -17.4 1.6 C-17.6 -7.6 -8.6 -11.6 0 -7.2 Z" fill="${C.mask}"/>
    <path class="sl-band" d="M-15.4 -12.6 Q0 -17.4 15.4 -12.6 L19.2 -7.4 Q0 -12.8 -19.2 -7.4 Z" fill="${C.band}"/>
    <ellipse cx="-8.6" cy="2" rx="6.6" ry="4" transform="rotate(-24 -8.6 2)" fill="${C.patch}"/>
    <ellipse cx="8.6" cy="2" rx="6.6" ry="4" transform="rotate(24 8.6 2)" fill="${C.patch}"/>
    <ellipse cx="0" cy="6.4" rx="3.4" ry="2.3" fill="${C.ink}"/>
    ${faces}${a.front ? `<g class="sl-acc">${a.front}</g>` : ''}
  </g>`;
}

// ---------- Gliedmassen ----------
const limb = (d, w = 8.6) => `<path d="${d}" fill="none" stroke="${C.furD}" stroke-width="${w}" stroke-linecap="round"/>`;
// Krallen: kurze helle Haken; pts = [[x, y, dx, dy], …] (Start + Richtung)
const claws = (pts, w = 1.5) => pts.map(([x, y, dx, dy]) =>
  `<path d="M${x} ${y} q${r1(dx * 0.2 + dy * 0.25)} ${r1(dy * 0.55)} ${dx} ${dy}" fill="none" stroke="${C.claw}" stroke-width="${w}" stroke-linecap="round"/>`).join('');

function bodyFront(cx, cy, rx, ry) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${C.fur}"/>
    <ellipse cx="${cx}" cy="${r1(cy + ry * 0.2)}" rx="${r1(rx * 0.6)}" ry="${r1(ry * 0.62)}" fill="${C.furL}"/>`;
}

// Arme nach oben (Haende bei y = 0), Kopf haengt dazwischen
function armsUp(hx) {
  return limb(`M-12 50 C-26 40 -22 14 -${hx} 3`) + limb(`M12 50 C26 40 22 14 ${hx} 3`);
}
function hands(hx) {
  // Haende greifen ueber die Kante, Krallen zeigen nach vorn/unten
  return `<circle cx="-${hx}" cy="1.4" r="4.9" fill="${C.furD}"/><circle cx="${hx}" cy="1.4" r="4.9" fill="${C.furD}"/>`
    + claws([[-hx - 2.6, -1.6, 0.4, 4.2], [-hx, -2.2, 0.4, 4.6], [-hx + 2.6, -1.6, 0.4, 4.2],
      [hx - 2.6, -1.6, -0.4, 4.2], [hx, -2.2, -0.4, 4.6], [hx + 2.6, -1.6, -0.4, 4.2]]);
}

// ---------- Klimmzug von hinten ----------
// Die Haende greifen fest die Unterkante der Leiste (y = 0) bei x = ±hx, die Schultern sitzen bei
// x = ±sx. Die Schulterhoehe laeuft von low (haengt, Arme fast gestreckt) bis high (oben, der Kopf
// reicht ueber die Kante). Ober- und Unterarm sind gleich lang (arm); die Ellbogen ergeben sich daraus
// und zeigen nach aussen unten. Rumpf, Kopf und Beine wandern mit den Schultern, oben winkelt das
// Faultier die Beine etwas an.
const PU = { hx: 25, sx: 9.5, arm: 15, low: 26, high: 8, hip: 48 };

function pullupGeo(p) {
  const sy = PU.low + (PU.high - PU.low) * p;
  const arms = [-1, 1].map((s) => {
    const hx = s * PU.hx, hy = 1, sx = s * PU.sx;
    const dx = sx - hx, dy = sy - hy, d = Math.hypot(dx, dy);
    const half = Math.min(d / 2, PU.arm);
    const off = Math.sqrt(PU.arm * PU.arm - half * half);
    const ex = (hx + sx) / 2 + s * (dy / d) * off;
    const ey = (hy + sy) / 2 + s * (-dx / d) * off;
    return `M${hx} ${hy} L${r1(ex)} ${r1(ey)} L${sx} ${r1(sy)}`;
  });
  const k = 1 - 0.2 * p;
  return {
    arms,
    body: `translate(0 ${r1(sy - PU.low)})`,
    legs: `translate(0 ${r1(PU.hip * (1 - k))}) scale(1 ${Math.round(k * 1000) / 1000})`,
  };
}

/** Stellt das Klimmzug-Faultier auf p (0 = haengt, 1 = oben) */
export function pullupPose(el, p) {
  const g = pullupGeo(Math.max(0, Math.min(1, p)));
  el.querySelector('.sl-pu-body')?.setAttribute('transform', g.body);
  el.querySelector('.sl-pu-legs')?.setAttribute('transform', g.legs);
  el.querySelectorAll('.sl-pu-arm').forEach((a, i) => a.setAttribute('d', g.arms[i]));
}

// Hinterkopf: Haarbueschel, Oehrchen und das Stirnband von hinten (ohne Gesicht)
function headBack() {
  return `<ellipse cx="-19.4" cy="2" rx="3.6" ry="4.8" fill="${C.furD}"/><ellipse cx="19.4" cy="2" rx="3.6" ry="4.8" fill="${C.furD}"/>`
    + `<path d="M-5.2 -16.2 Q-4.6 -22.6 -1.2 -19 Q0.6 -24.2 3.4 -18.6 Q6.8 -21.4 5.8 -15.8 Z" fill="${C.fur}"/>`
    + `<ellipse rx="21" ry="18.6" fill="${C.fur}"/>`
    + `<path class="sl-band" d="M-15.4 -12.6 Q0 -17.4 15.4 -12.6 L19.2 -7.4 Q0 -12.8 -19.2 -7.4 Z" fill="${C.band}"/>`
    // von hinten: Ohren und Huete liegen vor dem Hinterkopf, die Sonnenbrille sieht man nicht
    + (acc === 'easter' ? ACC.easter.back : acc === 'xmas' || acc === 'newyear' ? ACC[acc].front : '');
}

// Ruecken mit Stummelschwanz; die Schultern (±sx auf Hoehe low) liegen innerhalb seines Umrisses
function backView() {
  return `<ellipse cx="0" cy="38" rx="16" ry="17" fill="${C.fur}"/><ellipse cx="0" cy="53.6" rx="3.6" ry="3" fill="${C.furD}"/>`;
}

// Haende von unten an der Kante, die Krallen haken nach oben ueber sie
function pawsUp(hx) {
  return `<circle cx="-${hx}" cy="1" r="4.9" fill="${C.furD}"/><circle cx="${hx}" cy="1" r="4.9" fill="${C.furD}"/>`
    + claws([-1, 1].flatMap((s) => [[s * hx - 2.6, -0.8, s * 0.3, -4], [s * hx, -1.8, 0, -4.4], [s * hx + 2.6, -0.8, -s * 0.3, -4]]));
}

// ---------- Haltungen ----------
const POSES = {
  hang: {
    box: '-31 -7 62 108',
    head: [0, 30], top: -4, // Kopfmitte und oberste Stelle (Haende) fuer die Sprechblase
    draw: () => {
      const hx = 16.5;
      return armsUp(hx)
        + limb('M-8.5 77 C-9.4 83 -10 87 -10.6 91.5') + limb('M8.5 77 C9.4 83 10 87 10.6 91.5')
        + claws([[-12.6, 94.2, -0.6, 3.4], [-9.6, 95, 0.2, 3.4], [12.6, 94.2, 0.6, 3.4], [9.6, 95, -0.2, 3.4]])
        + bodyFront(0, 63, 16.5, 19.5)
        + head(0, 30, -5)
        + hands(hx);
    },
  },
  lift: {
    box: '-36 -12 72 104',
    head: [0, 30], top: -7, // ueber dem Kopf liegt die Hantel
    draw: () => {
      const hx = 15.5;
      const plate = (x, h, w) => `<rect x="${r1(x - w / 2)}" y="${r1(2 - h / 2)}" width="${w}" height="${h}" rx="${r1(w / 2)}" class="sl-iron" fill="${C.band}"/>`;
      const spark = (x, y, s) => `<path d="M${x} ${r1(y - s)} Q${x} ${y} ${r1(x + s)} ${y} Q${x} ${y} ${x} ${r1(y + s)} Q${x} ${y} ${r1(x - s)} ${y} Q${x} ${y} ${x} ${r1(y - s)} Z" fill="#F2AD45"/>`;
      return `<rect x="-30" y="0.6" width="60" height="2.8" rx="1.4" fill="#9AA3B0"/>`
        + plate(-23.5, 16, 5) + plate(-28.6, 11, 4) + plate(23.5, 16, 5) + plate(28.6, 11, 4)
        + armsUp(hx)
        + `<ellipse cx="-10" cy="81" rx="7.4" ry="4.8" fill="${C.furD}"/><ellipse cx="10" cy="81" rx="7.4" ry="4.8" fill="${C.furD}"/>`
        + bodyFront(0, 62, 17, 19)
        + claws([[-14.4, 80.6, -1.4, 3], [-11.4, 82.4, -0.6, 3], [14.4, 80.6, 1.4, 3], [11.4, 82.4, 0.6, 3]])
        + head(0, 30, 0, { eye: 'happy', mouth: 'open' })
        + hands(hx)
        + spark(-31, 20, 3.4) + spark(30, 26, 2.6);
    },
  },
  sleep: {
    box: '-40 -8 84 66',
    head: [-12, 28], top: 3, // Haarbueschel bei gehobenem Kopf; das „Zz“ daneben darf die Blase verdecken
    draw: () => {
      const z = (x, y, size, ch, op = 0.55) =>
        `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" fill="currentColor" opacity="${op}" font-family="system-ui, sans-serif">${ch}</text>`;
      return `<ellipse cx="6" cy="54.6" rx="32" ry="2.6" fill="currentColor" opacity=".12"/>`
        + `<ellipse cx="33" cy="47.5" rx="6.4" ry="5" fill="${C.furD}"/>`
        + claws([[38.4, 46, 2.6, 1.6], [38.6, 49.4, 2.6, 1.2]])
        + `<ellipse class="sl-back" cx="13" cy="42" rx="25" ry="12.4" fill="${C.fur}"/>`
        + `<g class="sl-wake"><g class="sl-headg">${head(-12, 31, -8, { eye: 'closed', mouth: 'snore', alt: { eye: 'drowsy', mouth: 'calm' } })}</g></g>`
        + limb('M2 48.5 C-8 50.5 -18 50.5 -26 48.6', 8.2)
        + claws([[-29.6, 45.4, -1.6, 2.6], [-30.4, 48.6, -1.8, 2.2]])
        // drei z steigen nacheinander auf (CSS); das feste „zZ“ steht nur bei „Bewegung reduzieren“
        + `<g class="sl-zz">${z(13, 12, 10, 'z')}${z(21, 3, 14, 'Z')}</g>`
        + `<g class="sl-zz-snore">${z(9, 22, 11, 'z', 0.75).repeat(3)}</g>`;
    },
  },
  sit: {
    box: '-28 -70 56 90',
    head: [0, -45], top: -69,
    draw: () => {
      const hx = 21; // Haende greifen die Kante neben der Huefte
      // Unterschenkel baumeln von den Knien (auf der Kante) herab, der rechte schwingt etwas nach innen.
      // Jeder steckt in einer Gruppe (.sl-leg), die sich beim Scrollen um ihr Knie dreht (sloth-motion.js).
      // Rumpf (.sl-torso) und Kopf (.sl-headg) richten sich beim Sprechen auf (CSS); Knie und Haende
      // bleiben auf der Kante
      const leg = (side, d, pts) => `<g class="sl-leg sl-leg-${side}">${limb(d)}${claws(pts)}</g>`;
      return leg('l', 'M-8.6 1.5 C-9.3 6 -10.1 10 -11.1 13.6', [[-13.5, 15.9, -0.8, 3], [-10.5, 17.1, 0, 3.2]])
        + leg('r', 'M8.6 1.5 C9 6 9.2 10 8.7 14', [[10.9, 16.5, 0.6, 3.2], [7.9, 17.1, -0.4, 3.2]])
        + `<g class="sl-torso">${limb(`M-11 -25 C-17.5 -20 -${hx} -12 -${hx} -1.5`) + limb(`M11 -25 C17.5 -20 ${hx} -12 ${hx} -1.5`)}${bodyFront(0, -15, 15, 15)}</g>`
        + `<ellipse cx="-8.4" cy="-1" rx="6.8" ry="5.2" fill="${C.furD}"/><ellipse cx="8.4" cy="-1" rx="6.8" ry="5.2" fill="${C.furD}"/>`
        + `<g class="sl-headg">${head(0, -45, 4, { mouth: 'calm', alt: { eye: 'happy', mouth: 'open', blush: 0.95 } })}</g>`
        + hands(hx);
    },
  },
  pullup: {
    box: '-31 -29 62 101',
    head: [0, 17], top: -6,
    draw: () => {
      // Gezeichnet wird die haengende Lage; pullupPose verschiebt .sl-pu-body, staucht .sl-pu-legs und
      // biegt die Arme (.sl-pu-arm). Reihenfolge: Beine, Kopf, Ruecken, Arme darueber, Haende an der Kante
      const g = pullupGeo(0);
      const leg = (s) => limb(`M${s * 7.5} 50 C${s * 8.4} 56 ${s * 9} 60 ${s * 9.6} 65`, 8.2);
      return `<g class="sl-pu-body" transform="${g.body}">`
        + `<g class="sl-pu-legs" transform="${g.legs}">${leg(-1)}${leg(1)}`
        + claws([[-11.6, 67.6, -0.6, 3.2], [-8.6, 68.4, 0.2, 3.2], [11.6, 67.6, 0.6, 3.2], [8.6, 68.4, -0.2, 3.2]]) + '</g>'
        + `<g transform="translate(0 17)"><g class="sl-pu-head">${headBack()}</g></g>`
        + backView() + '</g>'
        + g.arms.map((d) => `<path class="sl-pu-arm" d="${d}" fill="none" stroke="${C.furD}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`).join('')
        + pawsUp(PU.hx);
    },
  },
};

export function sloth(pose = 'hang', { cls = '', quotes = pose === 'lift' ? 'reward' : 'motivate' } = {}) {
  const p = POSES[pose] || POSES.hang;
  acc = season();
  if (acc === 'xmas') acc = ''; // Design „Glut“: ohne Weihnachtsmuetze
  const art = p.draw();
  acc = '';
  return `<svg class="sloth sloth-${pose}${cls ? ` ${cls}` : ''}" viewBox="${p.box}" role="button" tabindex="0"
    aria-label="${$t('Faultier – antippen für einen Spruch')}" data-sloth="${pose}" data-quotes="${quotes}">${art}</svg>`;
}

/** Nur die Zeichnung einer Haltung, ohne <svg> drumherum (App-Icon, Bild zum Teilen).
 *  band: andere Farbe fuers Stirnband (und in „lift“ fuer die Hantelscheiben), z. B. auf blauem Grund */
export function slothArt(pose, { band = C.band } = {}) {
  return POSES[pose].draw().replaceAll(`fill="${C.band}"`, `fill="${band}"`);
}

/** Faultier im Glut-Fell, mitten im Purzeln (Stapel, components/pile.js). Kopf oben, Mitte 0,0; v = Haltung und Gesicht */
export function slothTumble(v, band = C.band) {
  const up = 'M-12 9 C-25 5 -30 -8 -27 -21', out = 'M-12 10 C-22 12 -31 8 -37 1', down = 'M-13 12 C-24 16 -29 24 -28 33';
  const flip = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${-x} ${y}`);
  const [l, r] = [[up, up], [up, out], [out, down], [down, up], [out, out], [down, down]][v % 6];
  const [eye, mouth] = [['happy', 'open'], ['open', 'smile'], ['closed', 'calm'], ['open', 'open'], ['happy', 'smile'], ['open', 'calm']][v % 6];
  const paw = (d, s) => { const [x, y] = d.split(' ').slice(-2).map(Number); return claws([[s * x - 2.4, y, -0.6, -4], [s * x, y - 0.6, 0, -4.4], [s * x + 2.4, y, 0.6, -4]].map(([a, b, c, e]) => (d === down ? [a, b + 1, c, -e] : [a, b, c, e]))); };
  const kick = v % 2 ? 4 : 0;
  const art = limb(`M-8 32 C-12 38 ${-17 - kick} 42 ${-20 - kick} 47`) + limb(`M8 32 C12 38 ${14 + kick} 43 ${16 + kick} 49`)
    + claws([[-22.5 - kick, 48.5, -1.4, 3.4], [-19 - kick, 50, -0.6, 3.6], [15 + kick, 51.5, 0.4, 3.6], [18.5 + kick, 50.5, 1.2, 3.4]])
    + bodyFront(0, 19, 16.5, 19) + limb(l) + limb(flip(r)) + paw(l, 1) + paw(r, -1)
    + head(0, -17, [-6, 5, -3, 8, 0, 4][v % 6], { eye, mouth });
  const done = glutArt(art, band);
  // jedes zweite etwas heller, damit man die Tiere im Berg auseinanderhaelt
  return v % 2 ? done.replaceAll('#57473A', '#7C6652').replaceAll('#44362D', '#65513F').replaceAll('#6D5A4A', '#9A8168') : done;
}

/**
 * Fuer die Sprechblase, in Bildschirmkoordinaten: Kopfmitte (x, y), Kopfradius r und die oberste
 * Stelle (top), ueber der eine Blase beginnen darf. Ohne bekannte Haltung (z. B. Logo) die Bildmitte.
 */
export function slothHead(el) {
  const b = el.getBoundingClientRect();
  const p = POSES[el.dataset.sloth];
  if (!p) return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width * 0.3, top: b.top };
  const [vx, vy, vw, vh] = p.box.split(' ').map(Number);
  const k = Math.min(b.width / vw, b.height / vh); // viewBox mittig eingepasst (meet)
  const ox = b.left + (b.width - vw * k) / 2;
  const oy = b.top + (b.height - vh * k) / 2;
  return { x: ox + (p.head[0] - vx) * k, y: oy + (p.head[1] - vy) * k, r: 20 * k, top: oy + (p.top - vy) * k };
}

// ---------- App-Icon ----------
// Faultier im Glut-Design stemmt eine Hantel, vor schwarzem Grund mit warmem, orangem Leuchten.
const ICON_GLUT = { '#A27B59': '#57473A', '#835F45': '#44362D', '#C7A27D': '#6D5A4A', '#F6EAD8': '#F6EFE6' };
const ICON_ORANGE = '#FF7A2E';

/** Fell und Baeckchen einer Zeichnung in die Farben des Glut-Designs, Stirnband in band */
export function glutArt(art, band = ICON_ORANGE) {
  let out = art.replaceAll(`fill="${C.band}"`, `fill="${band}"`).replaceAll(C.blush, band);
  for (const [from, to] of Object.entries(ICON_GLUT)) out = out.replaceAll(from, to);
  return out;
}

/** App-Icon (SlothyCoach), 512 × 512. Alle IDs beginnen mit „logo-“, ausser „bg“ (Grund, share-image.js tauscht ihn).
 *  maskable: alles ausser dem Grund in der sicheren Mitte (80 %) */
export function logoSVG({ maskable = false } = {}) {
  const k = maskable ? 0.8 : 1;
  let art = slothArt('lift', { band: ICON_ORANGE })
    .replace(/<rect x="-30"[^>]*\/>/, '') // eigene, groessere Hantel statt der kleinen
    .replace(/<rect[^>]*class="sl-iron"[^>]*\/>/g, '')
    .replace(/<path[^>]*fill="#F2AD45"\/>/g, '') // ohne Funken
    .replaceAll('#F09B92', ICON_ORANGE); // Baeckchen in der Hauptfarbe wie in Glut
  for (const [from, to] of Object.entries(ICON_GLUT)) art = art.replaceAll(from, to);
  const rr = (x, y, w, h, f) => `<rect x="${r1(x)}" y="${r1(y)}" width="${w}" height="${h}" rx="${r1(Math.min(w, h) / 2.4)}" fill="${f}"/>`;
  const dumbbell = rr(-40, 0.3, 80, 3.4, '#8E8E8E')
    + [-1, 1].map((s) => rr(s * 27 - 3.2, -9, 6.4, 22, '#FFFFFF') + rr(s * 33.6 - 2.6, -5.5, 5.2, 15, '#D4D4D4')
      + rr(s * 22.4 - 1.2, -1.6, 2.4, 7.2, '#8E8E8E')).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#000"/></linearGradient>
    <radialGradient id="logo-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFB27A" stop-opacity=".55"/>
      <stop offset=".45" stop-color="${ICON_ORANGE}" stop-opacity=".3"/><stop offset="1" stop-color="${ICON_ORANGE}" stop-opacity="0"/></radialGradient></defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g transform="translate(256 260) scale(${k}) translate(-256 -260)"><ellipse cx="256" cy="252" rx="235" ry="250" fill="url(#logo-glow)"/>
    <g transform="translate(256 257) scale(3.7) translate(0 -39)">${dumbbell}${art}</g></g>
</svg>`;
}
