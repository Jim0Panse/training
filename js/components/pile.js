// Stapel aus Faultieren, Waschmaschinen oder Kleinwagen: „Das sind 1.130 Faultiere“ (lib/compare.js).
// - PILE_ART: die Zeichnungen samt Kreisen fuer die Physik (lib/pile.js), auch fuer das Bild zum Teilen
// - pileCardHTML(), mountPile(): Kachel der Zusammenfassung. Frisch nach dem Workout purzeln die Dinge hinein,
//   sonst liegen sie schon. Der Knopf oben rechts nimmt den naechsten Vergleich und laesst neu purzeln.
// Jedes Ding ist ein <img> mit eigenem SVG und wird nur ueber transform bewegt, so bleibt es auf dem iPhone fluessig.

import { $t } from '../lib/i18n.js';
import { slothTumble } from './sloth.js';
import { pile, seedOf } from '../lib/pile.js';
import { weighIn, thingText, thingNote, whaleYear } from '../lib/compare.js';
import { accent, toRGB, toHex, mix } from '../lib/skin.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const INK = '#15110E';
const shade = (hex, t) => toHex(mix(toRGB(hex), [0, 0, 0], t));

function washer(v, c) {
  const ring = v % 3 === 1 ? c : '#8D8379';
  return `<rect x="-30" y="-34" width="60" height="68" rx="7" fill="#FBF6EF" stroke="#C9BCAD" stroke-width="2"/>
    <path d="M-29 -20H29" stroke="#DDD2C5" stroke-width="2"/><rect x="-24" y="-30" width="16" height="6" rx="2" fill="#DDD2C5"/>
    <circle cx="12" cy="-27" r="2.6" fill="${c}"/><circle cx="21" cy="-27" r="2.6" fill="#B9ADA0"/>
    <circle cx="0" cy="7" r="20" fill="${ring}"/><circle cx="0" cy="7" r="15" fill="#2A2420"/>
    <path d="M-14.2 11C-8 5 -4 15 2 10C7 6 10 12 14.2 9A15 15 0 0 1 -14.2 11Z" fill="${c}" opacity=".85"/>
    <path d="M-9 1Q-6 -5 0 -5.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`;
}
function car(v, c) {
  const body = [c, '#F4EDE4', '#57473A'][v % 3], low = shade(body, 0.18), glass = v % 3 === 1 ? '#57473A' : '#FFF1E2';
  const wheel = (x) => `<circle cx="${x}" cy="17" r="10" fill="${INK}"/><circle cx="${x}" cy="17" r="4.6" fill="#CFC6BC"/>`;
  return `<path d="M-54 14V2C-54 -4 -49 -7 -42 -8C-36 -20 -28 -26 -12 -26H4C18 -26 26 -18 32 -7C44 -6 54 -3 54 6V14Q54 18 50 18H-50Q-54 18 -54 14Z" fill="${body}"/>
    <path d="M-54 8H54V14Q54 18 50 18H-50Q-54 18 -54 14Z" fill="${low}"/>
    <path d="M-34 -8C-30 -16 -25 -20 -14 -20H-7V-8Z" fill="${glass}"/><path d="M-2 -8V-20H3C13 -20 19 -15 24 -8Z" fill="${glass}"/>
    <path d="M-4 -6V12M8 -3H14" stroke="${low}" stroke-width="2" stroke-linecap="round"/><rect x="48" y="-2" width="6" height="6" rx="3" fill="#FFE9A8"/><rect x="-54" y="-1" width="4" height="7" rx="2" fill="#B3261E"/>
    ${wheel(-31)}${wheel(31)}`;
}

/** Je Ding: Bildausschnitt, Groesse, Kreise fuer die Physik [x, y, r] und Zeichnungen (variants Stueck, Mitte 0,0) */
export const PILE_ART = {
  faultier: { box: [-46, -46, 92, 104], size: [44, 74], parts: [[0, -17, 20.5], [0, 20, 17.5]], variants: 6, draw: slothTumble },
  waschmaschine: { box: [-33, -37, 66, 74], size: [62, 70], parts: [[-16, -20, 15], [16, -20, 15], [-16, 20, 15], [16, 20, 15], [0, 0, 15]], variants: 3, draw: washer },
  kleinwagen: { box: [-57, -30, 114, 60], size: [108, 52], parts: [[-41, 14, 13], [-14, 14, 13], [14, 14, 13], [41, 14, 13], [-20, -12, 14], [8, -12, 14]], variants: 3, draw: car },
};

/** Welche Zeichnung bekommt das i-te Ding? */
export const variantOf = (i, art) => (i * 5 + (i >> 2)) % art.variants;

/** Stapel fuer ein Workout im Kasten w x h; gleich gross in Kachel und Bild gedacht */
export const pileFor = (kg, id, seed, box) => {
  const { count } = weighIn(kg, id), { parts, size } = PILE_ART[id];
  return pile({ n: count, parts, size, seed: seedOf(seed + id), ...box });
};

// ---------- Kachel ----------
// Blauwal: Umriss und darueber derselbe Wal in der Hauptfarbe, bis zum Anteil sichtbar
const WHALE = 'M4 33C4 18 20 12 44 12C68 12 84 19 95 26C99 22 97 15 90 9C97 7 104 10 107 15C110 10 116 7 123 8C121 17 115 24 107 29C101 39 80 49 48 49C22 49 4 46 4 33Z';
const whale = (part) => `<svg class="pile-whale" viewBox="0 0 126 54" aria-hidden="true"><path d="${WHALE}" class="w-off"/><path d="${WHALE}" class="w-on" style="clip-path:inset(0 ${(100 - part * 100).toFixed(1)}% 0 0)"/>
    <path d="M5 35C16 38 26 37 33 33M14 47C24 46 32 44 38 41M26 49C35 48 43 46 49 43" class="w-line"/><path d="M52 40C56 48 64 52 71 51C70 45 65 40 60 38Z" class="w-fin"/><circle cx="34" cy="28" r="2" class="w-eye"/>
    <path d="M42 9C42 4 38 2 34 3M42 9C42 4 46 2 50 3" class="w-spout"/></svg>`;

const headHTML = (kg, id) => {
  const w = weighIn(kg, id);
  return thingText(w, `<strong>${w.text}</strong>`);
};
export function pileCardHTML(s, kg, id, { change = false } = {}) {
  const y = whaleYear(s);
  return `<div class="pile-head"><p class="pile-text" data-pile-text aria-live="polite">${headHTML(kg, id)}</p>
      ${change ? `<button class="icon-btn" type="button" data-pile-next aria-label="${$t('Anderer Vergleich')}">${icon('repeat')}</button>` : ''}</div>
    <div class="pile-box" data-pile-box aria-hidden="true"></div>
    <p class="pile-note" data-pile-note>${esc(thingNote(weighIn(kg, id)))}</p>
    ${y ? `<div class="pile-year">${whale(y.part)}<span>${esc(y.text)}</span></div>` : ''}`;
}

/** Stapel in die Kachel setzen -> { show(id, animate), stop() } */
export function mountPile(card, s, kg) {
  const box = card.querySelector('[data-pile-box]');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, late = 0, run = 0;
  const stop = () => { run++; cancelAnimationFrame(raf); clearTimeout(late); };

  function show(id, animate) {
    stop();
    const mine = run, art = PILE_ART[id], c = accent();
    card.querySelector('[data-pile-text]').innerHTML = headHTML(kg, id);
    card.querySelector('[data-pile-note]').textContent = thingNote(weighIn(kg, id));
    const p = pileFor(kg, id, s.id, { w: box.clientWidth || 311, h: box.clientHeight || 190, fill: 0.98, above: 64 });
    const [bx, by, bw, bh] = art.box;
    const src = Array.from({ length: art.variants }, (_, v) =>
      `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${bw * 2}" height="${bh * 2}" viewBox="${art.box.join(' ')}">${art.draw(v, c)}</svg>`)}`);
    box.innerHTML = p.items.map((_, i) => `<img src="${src[variantOf(i, art)]}" alt="" draggable="false" style="width:${(bw * p.k).toFixed(1)}px;height:${(bh * p.k).toFixed(1)}px">`).join('');
    const imgs = [...box.children], [cx, cy] = p.center;
    // Drehpunkt ist der Schwerpunkt der Kreise
    const ox = (cx - bx) * p.k, oy = (cy - by) * p.k;
    imgs.forEach((m) => { m.style.transformOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`; });
    const place = () => p.items.forEach((b, i) => { imgs[i].style.transform = `translate3d(${(b.x - ox).toFixed(1)}px,${(b.y - oy).toFixed(1)}px,0) rotate(${b.a.toFixed(3)}rad)`; });
    if (!animate || still.matches) { p.settle(); place(); return; }
    place();
    let t0 = 0, done = 0;
    const frame = (now) => {
      if (mine !== run || !box.isConnected) return;
      t0 = t0 || now;
      const want = Math.min(done + 4, Math.floor((now - t0) / (1000 / 60)) + 1); // nach einem Haenger nicht springen
      let more = true;
      while (done < want && more) { more = p.step(); done++; }
      if (done >= want && (now - t0) / (1000 / 60) - done > 8) t0 = now - done * (1000 / 60);
      place();
      if (more) raf = requestAnimationFrame(frame); else clearTimeout(late);
    };
    raf = requestAnimationFrame(frame);
    // Im Hintergrund laufen keine Bilder: dann liegt der Stapel spaeter einfach da
    late = setTimeout(() => { if (mine === run) { stop(); p.settle(); place(); } }, 12000);
  }
  return { show, stop };
}
