// Kletterpartie im Jahresrueckblick: Das Faultier steigt den Baum des Jahres hinauf (lib/year-tree.js), von Januar bis
// Dezember. Mit jedem Tipp klettert es zum naechsten Erfolg, der als Anhaenger am Stamm haengt; unterwegs treiben die Aeste der
// Monate aus. Unten steht, was es gefunden hat. Ein Tipp waehrend des Kletterns kuerzt den Weg ab.
//
// Alles liegt in einer Welt (.yt-world), die als Ganzes verschoben wird. Aeste, Anhaenger und Faultier sind eigene Ebenen, die nur
// ueber transform bewegt werden, damit es auf dem iPhone fluessig bleibt. Eine Schleife je Bild (step) bewegt alles.

import { $t } from '../lib/i18n.js';
import { sloth, climbPose } from './sloth.js';
import { thingArt } from './volume-card.js';
import { asThing } from '../lib/compare.js';
import { trunkArt, trunkX, branchArt, crownArt, starArt, leafTones, LEAF } from '../lib/year-tree.js';
import { accentRGB } from '../lib/skin.js';
import { countUp } from '../lib/roll.js';
import { fmtInt, fmtNum, fmtW, wu, fmtVolume, fmtPct, fmtMonthLong, fmtMonthShort } from '../lib/format.js';
import { esc, el } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { still } from './sheet.js';

const GAP = 150, FOOT = 74, FIRST = 150, TOP = 400; // Abstand der Aeste, Boden unter dem Baum, erster Ast, Platz ueber dem letzten
const HEIGHT = FOOT + FIRST + GAP * 11 + TOP;       // Hoehe der Welt
const hOf = (m) => FIRST + m * GAP;                 // Hoehe des Asts ueber dem Boden
const SPEED = 0.34;                                 // px je ms beim Klettern
const STRIDE = 26;                                  // px je Griff
const WHALE_KG = 150000, ELEPHANT_KG = 5000, DOZE_H = 10; // so lange schlaeft ein Faultier in der Natur ungefaehr am Tag

/** Das bewegte Gewicht in dem groessten Tier, das mindestens einmal hineinpasst */
const animalFor = (kg) => asThing(kg, kg >= WHALE_KG * 0.95 ? 'blauwal' : kg >= ELEPHANT_KG * 0.95 ? 'elefant' : 'faultier');

/** Die Erfolge auf dem Weg nach oben: [Zeichen, Zahl, Format, Titel, Satz]; nur was es gibt */
function stopsOf(r) {
  const list = [], add = (o) => list.push(o);
  add({ icon: 'dumbbell', n: r.workouts, fmt: fmtInt, title: r.workouts === 1 ? $t('Workout') : $t('Workouts'), text: $t('Jedes davon ist ein Blatt an deinem Baum.') });
  const doze = Math.round(r.hours / DOZE_H);
  if (r.hours >= 1) add({ icon: 'clock', n: r.hours, fmt: fmtInt, title: Math.round(r.hours) === 1 ? $t('Stunde') : $t('Stunden'), text: doze > 1 ? $t`Ein Faultier verschläft so viel in ${doze} Tagen.` : $t('Kein Faultier war je so lange wach.') });
  if (r.favorite && r.favorite.n > 1) add({ icon: 'star', n: r.favorite.n, fmt: (v) => $t`${fmtInt(v)}-mal`, title: r.favorite.ex.name, text: $t('Keine Übung hast du öfter gemacht.') });
  if (r.bestMonth != null && r.workouts > 5) add({ icon: 'calendar', n: r.months[r.bestMonth], fmt: fmtInt, title: $t`Workouts im ${fmtMonthLong(new Date(r.year, r.bestMonth, 1))}`, text: $t('Dein stärkster Monat, der Ast mit den meisten Blättern.') });
  if (r.streak > 1) add({ icon: 'flame', n: r.streak, fmt: fmtInt, title: $t('Wochen in Folge'), text: $t('Deine längste Streak. Das Faultier hätte längst eine Pause gemacht.') });
  if (r.records) add({ icon: 'trophy', n: r.records, fmt: fmtInt, title: r.records === 1 ? $t('Rekord') : $t('Rekorde'), text: r.records === 1 ? $t('Das Workout dazu ist das goldene Blatt.') : $t('Die Workouts mit den meisten sind die goldenen Blätter.') });
  if (r.volume > 0) { const a = animalFor(r.volume); add({ icon: 'scale', n: r.volume, fmt: fmtVolume, title: $t('Bewegtes Gewicht'), text: $t`So schwer wie ${a.num} ${a.name}.`, animals: a }); }
  if (r.gain) add({ icon: 'trendUp', n: r.gain.pct, fmt: fmtPct, title: r.gain.ex.name, text: $t`Geschätztes Maximum von ${fmtW(r.gain.from, 0)} auf ${fmtW(r.gain.to, 0)} ${wu()}` });
  return list;
}

/** Tiere, die am Himmel vorbeiziehen: hoechstens sechs. Wer nicht schwimmt, haengt am Ballon */
function animalsHTML(a, y) {
  const n = Math.max(1, Math.min(6, Math.round(a.n))), whale = a.id === 'blauwal';
  const spots = [[14, -40], [70, 26], [6, 70], [68, -96], [30, 128], [60, 150]];
  return `<div class="yt-fly" data-fly style="top:${y}px" aria-hidden="true">${spots.slice(0, n).map(([x, dy], i) =>
    `<span class="${whale ? 'swim' : 'balloon'}" style="left:${x}%;top:${dy}px;--i:${i}">${whale ? '' : '<b></b>'}${thingArt(a.id)}</span>`).join('')}</div>`;
}

/**
 * Baum in box zeichnen und steuern. onShare: Knopf „Teilen“ am Ziel. -> Funktion zum Aufraeumen
 */
export function yearClimb(box, r, { onShare }) {
  const stops = stopsOf(r), tones = leafTones(accentRGB()), last = stops.length;
  // Die Erfolge gleichmaessig auf die zwoelf Aeste verteilen; der Anhaenger haengt gegenueber dem Ast
  stops.forEach((s, i) => { s.m = stops.length > 1 ? Math.round((i * 11) / (stops.length - 1)) : 5; s.h = hOf(s.m); });
  const yOf = (h) => HEIGHT - FOOT - h, topH = hOf(11) + 128;
  const stations = [{ h: 46 }, ...stops, { h: topH }]; // 0 = Boden, dann die Erfolge, zuletzt der Wipfel

  const branch = (leaves, m) => {
    const b = branchArt(leaves, r.year * 12 + m, tones), [x, y, w, h] = b.box, left = m % 2 === 1;
    return `<svg class="yt-branch" data-h="${hOf(m)}" viewBox="${b.box.join(' ')}" width="${w}" height="${h}" style="--sx:${left ? -1 : 1};left:calc(50% + ${(trunkX(hOf(m)) + x).toFixed(1)}px);top:${yOf(hOf(m)) + y}px;transform-origin:${-x}px ${-y}px">${b.art}</svg>
      <small class="yt-month" data-h="${hOf(m)}" style="${left ? 'right' : 'left'}:calc(50% + ${Math.round(28 + (left ? -1 : 1) * trunkX(hOf(m)))}px);top:${yOf(hOf(m)) + 9}px">${esc(fmtMonthShort(new Date(r.year, m, 1)))}</small>`;
  };
  const ornament = (s, i) => {
    const left = s.m % 2 === 0, x = trunkX(s.h);
    return `<span class="yt-orn ${left ? 'left' : ''}" data-i="${i + 1}" style="left:calc(50% + ${(x + (left ? -92 : 92)).toFixed(1)}px);top:${yOf(s.h) - 8}px"><svg viewBox="0 0 92 40" aria-hidden="true"><path d="M0 22Q46 14 92 4" /><path class="s" d="M88 5V40"/></svg><b>${icon(s.icon)}</b></span>`;
  };
  const fly = stops.find((s) => s.animals);
  const stage = el(`<section class="yt" aria-label="${$t`Dein Jahr ${r.year}`}">
    <div class="yt-view" data-climb>
      <div class="yt-sky" aria-hidden="true"></div>
      <div class="yt-world" style="height:${HEIGHT}px" aria-hidden="true">
        ${fly ? animalsHTML(fly.animals, yOf(fly.h)) : ''}
        <svg class="yt-ground" viewBox="-190 -34 380 110" width="380" height="110" style="top:${HEIGHT - FOOT - 34}px"><path d="M-190 76V22Q-90 -10 0 -8Q90 -10 190 22V76Z"/>${[-120, -84, 66, 104, 138].map((x, i) => `<path d="${LEAF}" transform="translate(${x} ${12 + (i % 2) * 7}) rotate(${i * 47})" style="fill:${tones[i % 4]}"/>`).join('')}</svg>
        ${r.leaves.map(branch).join('')}
        <svg class="yt-trunk" viewBox="-60 ${-topH - 40} 120 ${topH + 50}" width="120" height="${topH + 50}" style="top:${HEIGHT - FOOT - topH - 40}px">${trunkArt(topH + 8)}</svg>
        <svg class="yt-crown" viewBox="-60 -60 120 90" width="150" height="112" data-h="${topH - 70}" style="left:calc(50% + ${trunkX(topH).toFixed(1)}px);top:${yOf(topH) - 96}px">${crownArt(r.year, tones)}</svg>
        <span class="yt-star" style="left:calc(50% + ${trunkX(topH).toFixed(1)}px);top:${yOf(topH) - 112}px"><svg viewBox="-34 -34 68 68" width="68" height="68">${starArt(24)}</svg></span>
        ${stops.map(ornament).join('')}
        <div class="yt-sloth">${sloth('climb', { quotes: 'reward' })}</div>
      </div>
    </div>
    <div class="card yt-card"><div class="yt-dots" aria-hidden="true">${stations.map(() => '<i></i>').join('')}</div><div class="yt-text" aria-live="polite"></div><div class="yt-btns"></div></div></section>`);
  box.append(stage);

  const view = stage.querySelector('.yt-view'), world = stage.querySelector('.yt-world'), sky = stage.querySelector('.yt-sky');
  const mover = stage.querySelector('.yt-sloth'), animal = mover.querySelector('svg'), textBox = stage.querySelector('.yt-text'), btns = stage.querySelector('.yt-btns');
  const grows = [...stage.querySelectorAll('[data-h]')].map((n) => ({ n, h: +n.dataset.h })), orns = [...stage.querySelectorAll('.yt-orn')], flying = stage.querySelector('[data-fly]');
  const dots = [...stage.querySelectorAll('.yt-dots i')];
  let at = 0, h = stations[0].h, raf = 0, end = null, tall = 0;

  const place = (climbing) => {
    const y = yOf(h), x = trunkX(h);
    const cam = Math.max(0, Math.min(HEIGHT - tall, y - tall * 0.5));
    world.style.transform = `translate3d(0, ${(-cam).toFixed(2)}px, 0)`;
    mover.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    sky.style.opacity = (h / topH).toFixed(3);
    climbPose(animal, (h / STRIDE) * Math.PI, climbing);
    grows.forEach((g) => { const on = h > g.h - 46; if (g.on !== on) { g.on = on; g.n.classList.toggle('on', on); } });
  };

  /** Text und Knoepfe der Station */
  const tell = (first) => {
    const s = stops[at - 1];
    dots.forEach((d, i) => { d.classList.toggle('on', i <= at); d.classList.toggle('now', i === at); });
    const head = at === 0 ? $t`Dein Jahr ${r.year}` : at > last ? $t('Ganz oben!') : '';
    textBox.innerHTML = s ? `<strong class="yt-n">${esc(s.fmt(s.n))}</strong><span class="yt-t">${esc(s.title)}</span><p>${esc(s.text)}</p>`
      : `<strong class="yt-n word">${head}</strong><p>${at === 0 ? $t('Jeder Ast ist ein Monat, jedes Blatt ein Workout. Hilf dem Faultier hinauf.') : $t`Das war dein ${r.year}. Im neuen Jahr wächst ein neuer Baum.`}</p>`;
    if (s) countUp(textBox.querySelector('.yt-n'), s.n, s.fmt, { duration: 800 });
    btns.innerHTML = at > last
      ? `<button class="btn btn-secondary" type="button" data-again>${$t('Noch einmal')}</button><button class="btn" type="button" data-year-share>${icon('share')}${$t('Teilen')}</button>`
      : `<button class="btn" type="button" data-climb>${at === 0 ? $t('Losklettern') : $t('Weiterklettern')}</button>`;
    if (!first && !still()) textBox.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  };

  const arrive = (first = false) => {
    place(false);
    orns.forEach((o, i) => o.classList.toggle('got', i < at));
    if (flying) flying.classList.toggle('on', stops[at - 1] === fly);
    stage.classList.toggle('done', at > last);
    tell(first);
  };

  function climbTo(i) {
    if (end) { end(); return; } // schon unterwegs: gleich ankommen
    if (i === at) return;
    const from = h, to = stations[i].h, dur = Math.max(500, Math.min(2600, Math.abs(to - from) / SPEED));
    if (flying) flying.classList.remove('on');
    stage.classList.remove('done');
    let t0 = 0;
    end = () => { cancelAnimationFrame(raf); end = null; h = to; at = i; arrive(); };
    if (still()) { end(); return; }
    const step = (t) => {
      if (!stage.isConnected) return;
      if (!t0) t0 = t;
      const k = Math.min(1, (t - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
      h = from + (to - from) * e;
      if (k >= 1) { end(); return; }
      place(true);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  stage.addEventListener('click', (e) => {
    if (e.target.closest('[data-sloth]')) return; // antippen: Spruch
    if (e.target.closest('[data-year-share]')) { onShare(); return; }
    if (e.target.closest('[data-again]')) { climbTo(0); return; }
    const o = e.target.closest('.yt-orn');
    if (o) { climbTo(+o.dataset.i); return; }
    if (e.target.closest('[data-climb]')) climbTo(Math.min(last + 1, at + 1));
  });
  const size = () => { tall = view.clientHeight; place(!!end); };
  window.addEventListener('resize', size);
  tall = view.clientHeight;
  arrive(true);
  return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); };
}
