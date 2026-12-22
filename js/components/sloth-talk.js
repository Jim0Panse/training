// Das Faultier spricht: Antippen zeigt eine Sprechblase mit einem Spruch aus js/data/quotes.js.
// Ein Listener fuer die ganze App; jedes Faultier traegt data-sloth (Haltung) und data-quotes
// (motivate | reward). Die Sprueche kommen gemischt und wiederholen sich erst, wenn alle dran waren.
// Die Blase haengt fest am Bildschirm und verschwindet nach ein paar Sekunden, beim Tippen daneben,
// beim Scrollen und beim Seitenwechsel. Solange sie steht, traegt das Faultier .speaking
// (das schlafende wacht kurz auf, das sitzende laechelt); .talking startet die kurze Bewegung beim Antippen.

import { QUOTES } from '../data/quotes.js';
import { slothHead } from './sloth.js';
import { snore } from './sloth-motion.js';

const EDGE = 12; // Mindestabstand zum Bildschirmrand
const GAP = 10;  // Abstand zwischen Blase und Kopf (die Spitze ragt hinein)

const bags = {}; // je Liste die noch nicht gezeigten Sprueche, gemischt
let last = '';
let bubble = null;
let speaker = null; // das Faultier, zu dem die Blase gerade gehoert
let timer = 0;

export function initSlothTalk() {
  document.addEventListener('click', (e) => {
    const s = e.target.closest('[data-sloth]');
    if (!s) return;
    e.preventDefault();
    talk(s);
  });
  document.addEventListener('keydown', (e) => {
    const s = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('[data-sloth]');
    if (!s) return;
    e.preventDefault();
    talk(s);
  });
  // Tippen daneben (auch auf die Blase) schliesst sie; Tippen aufs Faultier bringt den naechsten Spruch
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-sloth]')) hide(); }, true);
  document.addEventListener('scroll', hide, { capture: true, passive: true });
  window.addEventListener('hashchange', hide);
  window.addEventListener('resize', hide);
}

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function nextQuote(kind) {
  const list = QUOTES[kind] || QUOTES.motivate;
  let bag = bags[kind];
  if (!bag || !bag.length) {
    bag = bags[kind] = shuffle(list.slice());
    // nie derselbe Spruch zweimal hintereinander (auch nicht beim Neumischen)
    const end = bag.length - 1;
    if (end > 0 && bag[end] === last) [bag[0], bag[end]] = [bag[end], bag[0]];
  }
  last = bag.pop();
  return last;
}

function ensureBubble() {
  if (!bubble) {
    bubble = document.createElement('div');
    bubble.className = 'sloth-bubble';
    bubble.setAttribute('role', 'status');
    bubble.setAttribute('aria-live', 'polite');
    document.body.appendChild(bubble);
  }
  return bubble;
}

function talk(s) {
  const text = nextQuote(s.dataset.quotes);
  const b = ensureBubble();
  clearTimeout(timer);
  // Bewegung, Aufwachen und Aufpoppen jedes Mal neu starten; gemessen wird ohne laufende Animation
  if (speaker) speaker.classList.remove('speaking');
  s.classList.remove('talking', 'speaking');
  b.style.transition = 'none';
  b.classList.remove('show');
  b.textContent = text;
  place(b, s);
  void b.offsetWidth;
  b.style.transition = '';
  b.classList.add('show');
  s.classList.add('talking', 'speaking');
  speaker = s;
  timer = setTimeout(hide, Math.min(7000, 2600 + text.length * 50));
}

function hide() {
  if (!bubble || !bubble.classList.contains('show')) return;
  clearTimeout(timer);
  bubble.classList.remove('show');
  if (speaker) {
    speaker.classList.remove('speaking');
    snore(speaker); // das schlafende schlaeft wieder ein
  }
  speaker = null;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Wo die Blase hin soll, der Reihe nach (passt nichts davon: darunter).
const PREFER = {
  hang: ['left', 'right', 'above'], // haengt am rechten Kachelrand: Blase daneben
  lift: ['right', 'left', 'above'], // ueber dem Kopf ist die Hantel, darunter die Ueberschrift
  sleep: ['above'],                 // liegt quer: Blase ueber dem Kopf
  sit: ['left', 'right', 'above'],  // sitzt rechts auf dem Kalender: Blase links daneben
  pullup: ['left', 'right', 'above'], // haengt an einer Kante (gerade nirgends im Einsatz)
  logo: ['right', 'left', 'above'],
};
const MIN_SIDE = 130; // schmaler wird eine Blase daneben zu hoch

function place(b, s) {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const top0 = (document.querySelector('.statusbar-scrim')?.offsetHeight || 0) + EDGE;
  const h = slothHead(s);
  const maxW = Math.min(280, vw - 2 * EDGE);
  const room = { left: h.x - h.r - GAP - EDGE, right: vw - EDGE - (h.x + h.r + GAP) };
  b.style.left = '0px';
  b.style.top = '0px';

  let side = 'below';
  for (const p of PREFER[s.dataset.sloth] || PREFER.logo) {
    if (p === 'above') {
      b.style.maxWidth = `${maxW}px`;
      if (h.top - GAP - b.offsetHeight >= top0) { side = p; break; }
    } else if (room[p] >= MIN_SIDE) {
      side = p;
      break;
    }
  }
  b.style.maxWidth = `${side === 'left' || side === 'right' ? Math.min(maxW, room[side]) : maxW}px`;
  const w = b.offsetWidth;
  const ht = b.offsetHeight;
  let x;
  let y;
  if (side === 'left' || side === 'right') {
    x = side === 'left' ? h.x - h.r - GAP - w : h.x + h.r + GAP;
    y = clamp(h.y - ht / 2, top0, vh - EDGE - ht);
    b.style.setProperty('--tail', `${clamp(h.y - y, 16, ht - 16)}px`);
  } else {
    y = side === 'above' ? h.top - GAP - ht : s.getBoundingClientRect().bottom + GAP;
    x = clamp(h.x - w / 2, EDGE, vw - EDGE - w);
    b.style.setProperty('--tail', `${clamp(h.x - x, 18, w - 18)}px`);
  }
  b.dataset.side = side;
  b.style.left = `${Math.round(x)}px`;
  b.style.top = `${Math.round(y)}px`;
}
