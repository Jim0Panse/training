// Bewegung aus dem Sport, zerlegt: die 3D-Figur macht sie erst in echtem Tempo, dann in Zeitlupe vor und faerbt jeden
// Muskel so stark, wie er gerade arbeitet. Ein Tipp auf eine Phase haelt sie in Zeitlupe fest; darunter stehen dann ihre
// Muskeln und die Uebungen, die sie staerker machen, mit dem eigenen Stand. Bewegungen: data/sport-moves.js, js/figure/sport/.
//
// sportMoveFigure(id) -> { node, destroy } oder null. Farben und Bedienung kommen aus exercise-figure.js, das Netz aus figure-mesh.js.

import { $t, isEn } from '../lib/i18n.js';
import { el, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { bodySex } from './body-map.js';
import { palette, drehbar, spulbar } from './exercise-figure.js';
import { mesh, imBild } from './figure-mesh.js';
import { sportMove } from '../data/sport-moves.js';
import { muscleName } from '../data/muscles.js';
import { exercisesFor } from '../lib/sport-moves.js';

const PAUSE = 0.45; // Sekunden, die eine festgehaltene Phase am Ende steht
const STARK = [[0.85, $t('sehr stark')], [0.6, $t('stark')], [0.35, $t('mittel##Belastung')], [0, $t('leicht')]];
const MEHR = 0.25; // ab diesem Unterschied steht die Seite dabei
const nameOf = (m) => (m === 'schienbein' ? $t('Schienbein') : muscleName(m));

/** Belastung einer Phase (oder der hoechsten aller Phasen) als Liste, staerkste zuerst: { m, v, seite } */
function lasten(phasen) {
  const max = {};
  for (const p of phasen) for (const [m, w] of Object.entries(p.last)) { const [l, r] = Array.isArray(w) ? w : [w, w], a = max[m] || [0, 0]; max[m] = [Math.max(a[0], l), Math.max(a[1], r)]; }
  return Object.entries(max).map(([m, [l, r]]) => ({ m, v: Math.max(l, r), seite: Math.abs(l - r) < MEHR ? '' : l > r ? $t('links') : $t('rechts') })).filter((x) => x.v >= 0.2).sort((a, b) => b.v - a.v);
}
/** Dieselbe Abstufung wie auf der Figur (uStufen in render.js) */
const stufe = (v) => (v >= 0.85 ? 3 : v >= 0.6 ? 2 : v >= 0.35 ? 1 : 0);

function lastHTML(liste, farben) {
  return `<ul class="smv-load">${liste.map(({ m, v, seite }) => {
    const wie = STARK.find(([ab]) => v >= ab)[1];
    return `<li><span class="n">${esc(nameOf(m))}${seite ? `<small>${seite}</small>` : ''}</span><span class="b" aria-hidden="true"><i style="width:${Math.round(v * 100)}%;background:${farben[stufe(v)]}"></i></span><span class="w">${wie}</span></li>`;
  }).join('')}</ul>`;
}

const exRow = ({ ex, text, up }) => `<a class="row" href="#/uebung/${encodeURIComponent(ex.id)}"><span class="grow"><span class="row-title">${esc(ex.name)}</span><span class="row-sub ${up ? 'smv-up' : ''}">${esc(text)}</span></span>${icon('chevronRight', 'chev')}</a>`;

export function sportMoveFigure(id) {
  const move = sportMove(id);
  if (!move) return null;
  const node = el(`<div class="smv">
      <section class="card exfig">
        <div class="exfig-stage no-sheet-drag"><canvas tabindex="0" role="img" aria-label="${$t`Animation: ${esc(move.name)}. Ziehen dreht die Ansicht.`}"></canvas>
          <div class="exfig-breath smv-speed"><span></span></div>
          <div class="exfig-wait">${$t('Figur wird aufgebaut')}</div>
          <button type="button" class="exfig-play" aria-label="${$t('Anhalten')}"></button></div>
        <div class="exfig-seek smv-seek no-sheet-drag" role="slider" tabindex="0" aria-label="${$t('Vor- und zurückspulen')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><b></b><i></i></div>
        <div class="smv-phases" role="group" aria-label="${$t('Phasen der Bewegung')}"></div>
        <div class="exfig-head"><strong></strong></div>
        <p class="exfig-text"></p>
        <div class="smv-muscles"></div>
      </section>
      <h2 class="section-title smv-ex-title"></h2>
      <div class="smv-ex"></div>
      <p class="field-hint set-hint smv-note">${$t('Die Belastung ist eine Schätzung für eine typische Ausführung, keine Messung.')}${move.hand ? ` ${$t('Gezeigt für Rechtshänder, sonst arbeitet die andere Seite.')}` : ''}</p>
    </div>`);
  const $ = (s) => node.querySelector(s);
  const stage = $('.exfig-stage'), canvas = $('canvas'), play = $('.exfig-play'), seek = $('.exfig-seek'), knob = $('.exfig-seek i'), marks = $('.exfig-seek b'), speed = $('.smv-speed span'), chips = $('.smv-phases');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // fest: Nummer der festgehaltenen Phase oder -1, runde: gezaehlte Durchgaenge, halt: Rest der Pause am Ende einer Phase
  const s = { t: 0, run: !reduced, seen: false, dirty: true, turn: 0, tilt: null, time: 0, fest: -1, runde: 0, halt: 0, jetzt: -1, dead: false };
  let U, stageGL, daten, netz, farben = palette().stufen, raf = 0, last = 0, arten = [];

  const showPlay = () => { play.innerHTML = icon(s.run ? 'pause' : 'play'); play.setAttribute('aria-label', s.run ? $t('Anhalten') : $t('Abspielen')); };
  showPlay();
  play.onclick = () => { s.run = !s.run; showPlay(); };

  /** Eine Phase kann in der Bewegung mehrmals vorkommen (wie: id der ersten) */
  const gleich = (i) => { const p = U.PHASEN[i]; return p.wie ? U.PHASEN.findIndex((q) => q.id === p.wie) : i; };
  const ende = (i) => (i < U.PHASEN.length - 1 ? U.PHASEN[i + 1].ab : U.SCHNITT ? U.DAUER - 0.1 : U.DAUER + U.PHASEN[0].ab);
  /** Kurze Bewegungen wie ein Laufschritt laufen in echtem Tempo ein paar Mal, bevor die Zeitlupe kommt */
  const echt = () => Math.max(1, Math.round(2.4 / U.DAUER));
  const langsam = () => s.fest >= 0 || s.runde % (echt() + 1) === echt();

  function showInfo() {
    const p = U.PHASEN[s.fest], alle = arten.map((i) => U.PHASEN[i]);
    for (const b of chips.children) { const on = +b.dataset.phase === s.fest; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    $('.exfig-head strong').textContent = p ? p.titel : move.name;
    $('.exfig-text').textContent = p ? p.text : $t('Tipp eine Phase an. Dann siehst du, welche Muskeln sie antreiben und welche deiner Übungen sie stärker machen.');
    $('.smv-muscles').innerHTML = lastHTML(p ? lasten([p]) : lasten(alle).slice(0, 8), farben);
    $('.smv-ex-title').textContent = p ? $t('Diese Übungen machen dich hier stärker') : $t('Deine Übungen je Phase');
    $('.smv-ex').innerHTML = p ? `<div class="list">${exercisesFor(p).map(exRow).join('')}</div>`
      : `<div class="list">${arten.map((i) => {
        const q = U.PHASEN[i], x = exercisesFor(q)[0];
        return `<button class="row" type="button" data-phase="${i}"><span class="grow"><span class="row-title">${esc(q.titel)}</span>${x ? `<span class="row-sub ${x.up ? 'smv-up' : ''}">${esc(`${x.ex.name}: ${x.text}`)}</span>` : ''}</span>${icon('chevronRight', 'chev')}</button>`;
      }).join('')}</div>`;
  }
  function waehle(i, rauf) {
    s.fest = i === s.fest ? -1 : i;
    s.halt = 0; s.runde = 0; s.dirty = true;
    if (s.fest >= 0) {
      const a = U.PHASEN[i].ab;
      s.t = reduced ? (a + ende(i)) / 2 : a;
      s.run = !reduced;
    } else { s.t = 0; s.run = !reduced; }
    showPlay(); showInfo();
    if (rauf) node.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }
  node.addEventListener('click', (e) => { const b = e.target.closest('[data-phase]'); if (b && U) waehle(+b.dataset.phase, !chips.contains(b)); });

  function open() { stageGL = new daten.Buehne(canvas, { ...daten, kamera: U.KAMERA }); }

  function weiter(dt) {
    s.time += dt;
    if (s.fest >= 0) {
      const a = U.PHASEN[s.fest].ab, e = ende(s.fest);
      if (s.halt > 0) { s.halt -= dt; if (s.halt <= 0) s.t = a; return; }
      s.t = Math.max(a, s.t) + dt * U.ZEITLUPE;
      if (s.t >= e) { s.t = e - 0.001; s.halt = PAUSE; }
      return;
    }
    s.t += dt * (langsam() ? U.ZEITLUPE : U.TEMPO);
    if (s.t >= U.DAUER) { s.t -= U.DAUER; s.runde++; }
  }
  function paint(dt) {
    if (!stageGL || !s.seen || (!s.run && !s.dirty) || !node.isConnected || stageGL.gl.isContextLost()) return;
    s.dirty = false;
    if (s.run) weiter(dt);
    const st = U.ablauf(s.t), pal = palette();
    stageGL.az = U.KAMERA.az + s.turn + (s.turn ? 0 : Math.sin(s.time * 0.42) * U.KAMERA.schwenk);
    stageGL.el = s.tilt ?? U.KAMERA.el;
    canvas.style.opacity = s.run && (st.weg || (s.halt > 0 && s.halt < 0.2)) ? 0 : ''; // Schnitt zwischen Ende und Anfang, die Blende steht im CSS
    if (!stageGL.zeichne(st, pal)) return;
    if (pal.stufen.join() !== farben.join()) { farben = pal.stufen; showInfo(); }
    const i = gleich(st.phase), wort = langsam() ? $t('Zeitlupe') : $t('Echtes Tempo');
    if (speed.textContent !== wort) speed.textContent = wort;
    if (i !== s.jetzt) { s.jetzt = i; for (const b of chips.children) b.classList.toggle('now', +b.dataset.phase === i); seek.setAttribute('aria-valuetext', U.PHASEN[i].titel); }
    knob.style.transform = `translateX(${st.anteil * 100}%)`;
  }
  const loop = (t) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000); last = t; paint(dt); };

  drehbar(canvas, s, () => (stageGL ? stageGL.el : 0));
  // Spulen loest eine festgehaltene Phase und haelt die Bewegung an
  spulbar(seek, (a) => {
    if (!daten) return;
    if (s.fest >= 0) { s.fest = -1; showInfo(); }
    s.t = Math.max(0, Math.min(0.999, a)) * U.DAUER; s.halt = 0; s.dirty = true;
    if (s.run) { s.run = false; showPlay(); }
    seek.setAttribute('aria-valuenow', Math.round(s.t / U.DAUER * 100));
  }, () => (U ? U.ablauf(s.t).anteil : 0));
  // iOS nimmt WebGL im Hintergrund manchmal weg: danach neu aufbauen
  canvas.addEventListener('webglcontextlost', (e) => { if (!s.dead) e.preventDefault(); });
  canvas.addEventListener('webglcontextrestored', () => { if (!s.dead && daten) { open(); s.dirty = true; } });
  canvas.addEventListener('abzug', () => { s.dirty = true; paint(0); }); // router.js kopiert das Bild fuer das Zurueckwischen
  const seenEnd = imBild(stage, (an) => { s.seen = an; s.dirty = true; });
  const redraw = () => { s.dirty = true; };
  const size = new ResizeObserver(redraw), theme = new MutationObserver(redraw);
  size.observe(stage); theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-sky'] });

  (async () => {
    try {
      const art = bodySex(), datei = `sport/${move.file}`, { waehle: koerperart } = await import('../figure/koerper.js');
      koerperart(art);
      U = (await import(`../figure/${datei}.js`)).default;
      if (isEn) { const { FIGURE_EN } = await import('../i18n/en-figure.js'), t = (x) => FIGURE_EN[`${x}##Sport`] || FIGURE_EN[x] || x; U = { ...U, PHASEN: U.PHASEN.map((p) => ({ ...p, titel: t(p.titel), text: t(p.text) })) }; }
      if (s.dead) return;
      arten = U.PHASEN.map((p, i) => i).filter((i) => !U.PHASEN[i].wie);
      chips.innerHTML = arten.map((i) => `<button type="button" data-phase="${i}" aria-pressed="false">${esc(U.PHASEN[i].titel)}</button>`).join('');
      marks.innerHTML = U.PHASEN.map((p) => (p.ab > 0.01 ? `<u style="left:${(p.ab / U.DAUER) * 100}%"></u>` : '')).join('');
      showInfo();
      netz = mesh(datei, art);
      const [{ Buehne, ruheVon }, koerper] = await Promise.all([import('../figure/render.js'), netz.koerper]);
      if (s.dead) return;
      daten = { Buehne, koerper, geraet: U.geraet(), ruhe: ruheVon(U), pose: U.pose, bewegt: U.bewegt, wasser: U.WASSER, karte: true, spur: U.SPUR };
      open();
      if (reduced) s.t = (U.PHASEN[arten[arten.length >> 1]].ab + ende(arten[arten.length >> 1])) / 2;
      stage.classList.add('ready');
      last = performance.now();
      raf = requestAnimationFrame(loop);
    } catch (e) {
      console.error(e);
      $('.exfig-wait').textContent = $t('Die Animation lässt sich hier nicht anzeigen.');
      play.hidden = true;
    }
  })();

  return {
    node,
    refresh: () => { if (U && arten.length) showInfo(); },
    destroy() {
      s.dead = true;
      cancelAnimationFrame(raf);
      seenEnd(); size.disconnect(); theme.disconnect();
      if (netz) netz.lassen();
      if (stageGL) stageGL.frei();
      stageGL = daten = null;
    },
  };
}
