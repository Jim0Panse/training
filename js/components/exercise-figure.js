// 3D-Animation einer Uebung auf der Uebungsseite: Figur mit Muskelrelief, Geraet, Ablauf, Atmung und hinter dem
// i die Ausfuehrung. Welche Uebungen sie haben, steht in MODULES; eine weitere braucht eine Datei wie
// js/figure/uebungen/bankdruecken-lh.js und einen Eintrag dort. Gezeichnet wird mit eigenem WebGL (js/figure/), das Netz der
// Figur rechnet ein Worker, einmal je Uebung.
//
// exerciseFigure(id, { howto }) -> { node, destroy } oder null. howto: true zeigt die Ausfuehrung gleich offen. node bleibt beim Neuzeichnen der Seite dasselbe Element,
// darum laeuft die Bewegung weiter und es entsteht nur ein WebGL-Kontext.

import { $t } from '../lib/i18n.js';
import { el, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { bodySex } from './body-map.js';
import * as db from '../db.js';
import { isDark } from '../lib/theme.js';
import { isEn } from '../lib/i18n.js';
import { accent, toRGB, toHex, mix, DEFAULT_ACCENT } from '../lib/skin.js';
import { mesh, imBild } from './figure-mesh.js';

const MODULES = {}; // Uebung (oder Weg) -> Datei in js/figure/, ohne .js
for (const id of ['beinpresse', 'hack-squat', 'leg-extension', 'leg-curl', 'hip-abduction', 'hip-adduction', 'wadenheben-stehend', 'wadenheben-presse']) MODULES[id] = id;
for (const id of [
  'bankdruecken-lh', 'schraegbank-lh', 'negativbank-lh', 'kh-bankdruecken', 'schraegbank-kh', 'bodendruecken-kh', 'brustpresse', 'brustpresse-schraeg', 'bankdruecken-multipresse', 'schraegbank-multipresse',
  'fliegende-kh', 'fliegende-schraeg-kh', 'butterfly', 'kabel-flys', 'kabel-flys-oben-unten', 'kabel-flys-unten-oben', 'liegestuetze', 'liegestuetze-haende-erhoeht', 'liegestuetze-fuesse-erhoeht', 'liegestuetze-knie',
  'dips', 'dips-unterstuetzt', 'klimmzuege', 'klimmzuege-untergriff', 'klimmzuege-neutral', 'klimmzuege-unterstuetzt', 'klimmzuege-negativ', 'latzug', 'latzug-eng', 'latzug-untergriff',
  'latzug-einarmig', 'ueberzug-kabel', 'ueberzug-kh', 'langhantelrudern', 'pendlay-rudern', 'langhantelrudern-untergriff', 'kh-rudern-einarmig', 'rudern-brustgestuetzt', 't-bar-rudern', 'rudern-eng',
  'rudern-breit', 'kabelrudern-einarmig', 'rudern-maschine', 'meadows-rudern', 'rudern-umgekehrt', 'shrugs', 'shrugs-lh', 'hyperextensions', 'superman', 'kreuzheben-ablage',
  'schulterdruecken-lh', 'schulterdruecken-kh', 'arnold-press', 'schulterpresse', 'schulterdruecken-multipresse', 'push-press-lh', 'landmine-press', 'liegestuetze-pike', 'liegestuetze-handstand', 'seitheben',
  'seitheben-kabel', 'seitheben-maschine', 'frontheben-kh', 'frontheben-kabel', 'reverse-butterfly', 'seitheben-vorgebeugt', 'face-pulls', 'aussenrotation-kabel', 'innenrotation-kabel',
  'langhantel-curls', 'sz-curls', 'bizepscurls', 'hammercurls', 'schraegbank-curls', 'konzentrationscurls', 'scottcurls-sz', 'scottcurls-maschine', 'bizepscurls-kabel', 'hammercurls-seil',
  'spider-curls', 'bayesian-curls', 'reverse-curls', 'zottman-curls', 'handgelenkcurls', 'handgelenkcurls-umgekehrt', 'aushaengen', 'plate-pinch', 'trizeps-pressdown-seil', 'trizeps-pressdown',
  'trizeps-pressdown-einarmig', 'overhead-trizeps', 'overhead-trizeps-kh', 'sz-stirndruecken', 'bankdruecken-eng', 'dips-trizeps', 'bank-dips', 'trizeps-kickback', 'liegestuetze-eng', 'trizepsmaschine',
  'kniebeuge', 'frontkniebeuge', 'goblet-squat', 'kniebeuge-multipresse', 'beinpresse-einbeinig', 'kniebeuge-ohne-gewicht', 'box-kniebeuge', 'bulgarian-split-squats',
  'ausfallschritte-gehend', 'ausfallschritte-rueckwaerts', 'ausfallschritte-seitlich', 'step-ups', 'pistol-squat', 'wandsitz', 'leg-extension-einbeinig', 'leg-curl-liegend',
  'nordic-curls', 'leg-curl-ball', 'kreuzheben', 'kreuzheben-sumo', 'kreuzheben-trapbar', 'rdl', 'rdl-kh', 'rdl-einbeinig', 'good-mornings', 'hip-thrust',
  'hip-thrust-maschine', 'beckenheben', 'beckenheben-einbeinig', 'kickback-kabel', 'copenhagen-plank', 'kettlebell-swings',
  'wadenheben-sitzend', 'wadenheben-einbeinig', 'zehenheben', 'plank', 'seitstuetz', 'crunches', 'crunches-kabel', 'abdominal', 'reverse-crunches',
  'beinheben-haengend', 'knieheben-haengend', 'beinheben-liegend', 'russian-twists', 'fahrrad-crunches', 'bauchroller', 'dead-bug', 'bird-dog', 'pallof-press', 'hollow-hold',
  'kabelholzhacker', 'sit-ups', 'umsetzen', 'umsetzen-stossen', 'reissen', 'thruster', 'farmers-walk', 'tragen-einseitig', 'tragen-ueber-kopf', 'turkish-get-up',
  'nacken-seitlich', 'kinn-zur-brust', 'kopf-drehen', 'brustdehnung-tuerrahmen', 'schulterdehnung-quer', 'trizepsdehnung', 'bizepsdehnung-wand', 'latissimusdehnung-bank', 'sleeper-stretch',
  'band-pass-through', 'arm-circles', 'wall-slides', 'schulterblatt-liegestuetze', 'schulter-cars', 'handgelenk-beuger', 'handgelenk-strecker', 'handgelenk-kreisen', 'katze-kuh', 'kindhaltung',
  'kobra', 'nadel-einfaedeln', 'open-book', 'bws-strecken-rolle', 'drehung-liegend', 'drehung-sitzend', 'seitneigung', 'knie-zur-brust', 'hip-flexor-stretch', 'couch-stretch',
  'taube', 'figure-four-stretch', 'neunzig-neunzig-dehnung', 'neunzig-neunzig-wechsel', 'butterfly-stretch', 'frosch-dehnung', 'happy-baby', 'worlds-greatest-stretch', 'tiefe-hocke', 'huefte-cars',
  'hueftkreisen-vierfuessler', 'leg-swings', 'cossack-squat', 'adduktoren-rockback', 'graetsche-sitzend',
  'beinbeugerdehnung-stehend', 'vorbeuge-sitzend', 'beinrueckseite-band', 'jefferson-curl', 'quad-stretch', 'quad-dehnung-seitenlage', 'oberschenkel-aussen',
  'seitheben-band', 'face-pulls-band', 'curls-band', 'band-auseinanderziehen', 'kb-druecken', 'kb-rudern', 'kb-ausfallschritte', 'face-pulls-stange', 'rudern-aufrecht', 'kb-kopfueber-halten', 'barren-aushaengen',
  'landmine-stoss', 'landmine-ausstossen', 'landmine-umsetzen', 'landmine-thruster', 'landmine-sprung', 'landmine-rotation',
  'rudern-band', 'latzug-band', 'klimmzuege-band', 'liegestuetze-band', 'schulterdruecken-band', 'rdl-band', 'beckenheben-band', 'seitschritte-band', 'trizeps-band', 'aussenrotation-band', 'weitsprung-band', 'skatersprung-band', 'kniehebelauf-band', 'rumpfdrehung-band', 'sprunggelenk-band', 'latdehnung-band', 'quad-dehnung-band', 'adduktoren-dehnung-band',
  'wall-calf-stretch', 'knie-zur-wand', 'fuss-kreisen', 'fuss-sohle', 'herabschauender-hund', 'inchworm',
  'box-jumps', 'box-jumps-sitzend', 'box-jumps-seitlich', 'box-jumps-einbeinig', 'drop-jumps', 'box-landung', 'strecksprung', 'squat-jumps', 'hocksprung',
  'weitsprung', 'weitsprung-serie', 'weitsprung-einbeinig', 'dreifachsprung-einbeinig', 'jump-lunges', 'skatersprung', 'liniensprung-seitlich',
  'huerdensprung', 'huerdensprung-seitlich', 'pogo-jumps', 'pogo-jumps-einbeinig', 'sprunglauf', 'hopserlauf', 'drehsprung-180', 'step-up-jumps',
  'split-step-antritt', 'squat-jumps-kh', 'hexbar-jumps', 'burpee-weitsprung', 'klatsch-liegestuetze', 'plyo-pushup-plates',
  'medball-brustpass', 'medball-ueberkopfwurf', 'medball-slam', 'medball-rotationswurf',
  'laufband', 'laufband-berg', 'laufband-intervalle', 'laufen', 'gehen',
  'sprintintervalle', 'bergsprints', 'fahrradergometer', 'liegeergometer', 'indoor-cycling', 'radfahren', 'air-bike', 'crosstrainer',
  'rudergeraet', 'ski-ergometer', 'treppensteiger', 'treppenlaufen', 'klettermaschine', 'kraulschwimmen', 'brustschwimmen', 'aquajogging', 'seilspringen',
  'double-unders', 'hampelmann', 'burpees', 'mountain-climbers', 'kniehebelauf', 'anfersen', 'battle-ropes', 'schlitten-schieben', 'schlitten-rueckwaerts',
  'schlitten-seil', 'baerengang', 'schattenboxen', 'boxsack',
  'bss-jumps', 'push-press-kh', 'explosive-liegestuetze', 'ss-jumps-seitlich', 'kabelrotation', 'ausfallschritte',
  'arm-swings', 'torso-twist', 'hip-circles', 'wall-chest-stretch', 'forward-fold',
]) MODULES[id] = `uebungen/${id}`;
const laden = async (id) => { const m = await import(`../figure/${MODULES[id]}.js`); return m.default || m; };
// Uebungen, die viele auf verschiedene Weise machen: je Weg eine Animation aus MODULES, der Nutzer waehlt oben
const VARIANTEN = {
  'calf-raise': [['wadenheben-stehend', $t('Stehend')], ['wadenheben-presse', $t('Beinpresse')]],
  'wrist-stretch': [['handgelenk-beuger', $t('Beuger')], ['handgelenk-strecker', $t('Strecker')], ['handgelenk-kreisen', $t('Kreisen')]],
  'ankle-circles': [['fuss-kreisen', $t('Kreisen')], ['fuss-sohle', $t('Fußsohle')]],
  'schlitten-ziehen': [['schlitten-rueckwaerts', $t('Rückwärts')], ['schlitten-seil', $t('Mit Seil')]],
};

// haupt/neben: arbeitender Muskel, ruhe: derselbe fast entspannt. geraet: Rahmen, Stahl, Polster, Platte, Gewicht, Gummi, Nabe
const FARBEN = {
  hell: { haut: '#CFC3B6', haar: '#8B7A6B', haupt: '#FF5F0F', ruhe: '#F0A67B', neben: '#FF9E57', boden: '#4A2A14', bodenKraft: 0.42, wasser: '#7DB0BF', sonne: [0.62, 1, 0.22], geraet: ['#4B4642', '#C9C5C0', '#2B2623', '#6A645E', '#36312E', '#1C1917', '#B9B4AE'] },
  dunkel: { haut: '#BDB1A5', haar: '#6E5F53', haupt: '#FF6A1A', ruhe: '#D98A58', neben: '#FF9E57', boden: '#000000', bodenKraft: 0.75, wasser: '#4F8595', sonne: [0.62, 1, 0.22], geraet: ['#5C5650', '#CFCAC4', '#3A332F', '#7A736C', '#49433E', '#2A2623', '#C4BEB7'] },
};
/** Farben zu Schema und Hauptfarbe (Orange ist von Hand abgestimmt) */
export function palette() {
  const p = FARBEN[isDark() ? 'dunkel' : 'hell'], a = accent();
  if (a === DEFAULT_ACCENT) return { ...p, stufen: ['#EFC4A2', '#FFA25E', '#FF6212', '#D92B00'], spur: '#FF8A3D' };
  const c = toRGB(a), w = [255, 255, 255];
  return { ...p, haupt: toHex(c), neben: toHex(mix(c, w, 0.35)), ruhe: toHex(mix(c, w, 0.45)), stufen: [toHex(mix(c, w, 0.6)), toHex(mix(c, w, 0.35)), toHex(c), toHex(mix(c, [0, 0, 0], 0.35))], spur: toHex(mix(c, w, 0.2)) };
}

/** Waagerecht ziehen dreht die Figur, senkrecht scrollt die Seite (touch-action: pan-y). s: { turn, tilt, dirty }, hoehe(): Winkel der Kamera von oben */
export function drehbar(canvas, s, hoehe) {
  let pull = null;
  canvas.onpointerdown = (e) => { pull = { x: e.clientX, y: e.clientY, turn: s.turn, tilt: hoehe() }; try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } };
  canvas.onpointermove = (e) => {
    if (!pull) return;
    s.turn = pull.turn + (e.clientX - pull.x) * 0.45 || 0.01;
    if (e.pointerType === 'mouse') s.tilt = Math.max(2, Math.min(60, pull.tilt + (e.clientY - pull.y) * 0.3));
    s.dirty = true;
  };
  canvas.onpointerup = canvas.onpointercancel = () => { pull = null; };
  canvas.onkeydown = (e) => { const d = { ArrowLeft: -10, ArrowRight: 10 }[e.key]; if (d) { s.turn += d; s.dirty = true; e.preventDefault(); } };
}
/** Regler zum Spulen: seekTo(Anteil 0 bis 1), anteil(): wo die Bewegung gerade ist */
export function spulbar(seek, seekTo, anteil) {
  let grab = false;
  const seekAt = (e) => { const r = seek.getBoundingClientRect(); seekTo((e.clientX - r.left) / r.width); };
  seek.onpointerdown = (e) => { if (e.button) return; grab = true; try { seek.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } seekAt(e); };
  seek.onpointermove = (e) => { if (grab) seekAt(e); };
  seek.onpointerup = seek.onpointercancel = () => { grab = false; };
  seek.onkeydown = (e) => {
    const now = anteil(), to = { ArrowLeft: now - 0.02, ArrowDown: now - 0.02, ArrowRight: now + 0.02, ArrowUp: now + 0.02, Home: 0, End: 1 }[e.key];
    if (to !== undefined) { seekTo(to); e.preventDefault(); }
  };
}

const ART = { Hauptmuskel: $t('Hauptmuskel'), Nebenmuskel: $t('Nebenmuskel'), Gelenk: $t('Gelenk') };
let howto = false; // Erklaerung hinter dem i, bleibt offen, solange die App laeuft
const NS = 'http://www.w3.org/2000/svg';

// Bei Ausdauer hat jeder seinen eigenen Atemrhythmus, darum fehlt dort die Atemanzeige. Nur hier gehoert das Atmen zur Technik (vom Nutzer so gewaehlt)
const CARDIO_ATEM = new Set(['kraulschwimmen', 'brustschwimmen', 'rudergeraet', 'ski-ergometer']);

export function exerciseFigure(id, opts = {}) {
  if (!Object.hasOwn(VARIANTEN, id)) return Object.hasOwn(MODULES, id) ? figure(id, opts) : null;
  const wege = VARIANTEN[id], node = el('<div class="exfig-ways"></div>');
  let weg = (db.state.settings.figureWay || {})[id], bild;
  if (!wege.some(([w]) => w === weg)) weg = wege[0][0];
  const seg = el(`<div class="seg" role="tablist" aria-label="${$t('So machst du die Übung')}">${wege.map(([w, name]) => `<button type="button" role="tab" data-way="${w}">${esc(name)}</button>`).join('')}</div>`);
  const zeige = () => {
    for (const b of seg.querySelectorAll('[data-way]')) { b.classList.toggle('on', b.dataset.way === weg); b.setAttribute('aria-selected', b.dataset.way === weg); }
    const neu = figure(weg, opts);
    if (bild) { bild.node.replaceWith(neu.node); bild.destroy(); } else node.append(seg, neu.node);
    bild = neu;
  };
  seg.onclick = (e) => {
    const b = e.target.closest('[data-way]');
    if (!b || b.dataset.way === weg) return;
    weg = b.dataset.way;
    zeige();
    db.saveSettings({ figureWay: { ...db.state.settings.figureWay, [id]: weg } }); // gilt auch beim naechsten Mal
  };
  zeige();
  return { node, destroy: () => bild.destroy() };
}

/** Texte einer Animation in der Sprache der App. art bleibt deutsch, daran haengt, ob ein Muskel beschriftet wird.
 *  Alles ab ## unterscheidet nur Uebersetzungen und ist nie zu sehen. */
async function uebersetzt(U) {
  const FIGURE_EN = isEn ? (await import('../i18n/en-figure.js')).FIGURE_EN : {};
  const t = (x) => FIGURE_EN[x] || String(x ?? '').split('##')[0], je = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
  return {
    ...U, GERAET: t(U.GERAET),
    PHASEN: je(U.PHASEN, (p) => je(p, t)),
    ERKLAERUNG: je(U.ERKLAERUNG, (l) => l.map(t)),
    MUSKELN: U.MUSKELN.map((m) => ({ ...m, name: t(m.name) })),
  };
}

/** howto: Ausfuehrung gleich offen; muscles: false laesst die Muskelliste weg, wenn sie daneben schon steht */
function figure(id, { howto: offen = false, muscles = true } = {}) {
  const node = el(`<section class="card exfig">
      <div class="exfig-stage no-sheet-drag"><canvas tabindex="0" role="img" aria-label="${$t('Animation der Übung. Ziehen dreht die Ansicht.')}"></canvas>
        <svg class="exfig-lines" aria-hidden="true"></svg>
        <div class="exfig-breath"><i aria-hidden="true"></i><span></span></div>
        <div class="exfig-wait">${$t('Figur wird aufgebaut')}</div>
        <button type="button" class="exfig-play" aria-label="${$t('Anhalten')}"></button></div>
      <div class="exfig-seek no-sheet-drag" role="slider" tabindex="0" aria-label="${$t('Vor- und zurückspulen')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div>
      <div class="exfig-head"><strong></strong>
        <button class="info-btn" type="button" data-exfig-info aria-controls="exfig-howto" aria-label="${$t('So führst du die Übung aus')}">${icon('info')}</button></div>
      <p class="exfig-text"></p>
      <div class="info-fold" id="exfig-howto"><div class="info-fold-in"><div class="exfig-howto"></div></div></div>
      <ul class="exfig-muscles"></ul>
      <p class="exfig-gear"></p>
    </section>`);
  const $ = (s) => node.querySelector(s);
  const atem = db.exercise(id)?.category !== 'cardio' || CARDIO_ATEM.has(id);
  if (!atem) $('.exfig-breath').hidden = true;
  const stage = $('.exfig-stage'), canvas = $('canvas'), svg = $('.exfig-lines'), play = $('.exfig-play'), info = $('[data-exfig-info]'), fold = $('.info-fold');
  const title = $('.exfig-head strong'), text = $('.exfig-text'), seek = $('.exfig-seek'), knob = $('.exfig-seek i'), breath = $('.exfig-breath span'), lung = $('.exfig-breath i');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s = { t: reduced ? 1.9 : 0, run: !reduced, seen: false, dirty: true, turn: 0, tilt: null, time: 0, phase: '', dead: false };
  let U, stageGL, daten, netz, labels = [], raf = 0, last = 0;

  const showPlay = () => { play.innerHTML = icon(s.run ? 'pause' : 'play'); play.setAttribute('aria-label', s.run ? $t('Anhalten') : $t('Abspielen')); };
  let auf = offen || howto;
  const showInfo = () => { info.classList.toggle('on', auf); info.setAttribute('aria-expanded', auf); fold.classList.toggle('open', auf); fold.inert = !auf; };
  showPlay();
  showInfo();
  play.onclick = () => { s.run = !s.run; showPlay(); };
  info.onclick = () => { auf = !auf; if (!offen) howto = auf; showInfo(); };

  const showPhase = (p) => { s.phase = p; title.textContent = U.PHASEN[p].titel; text.textContent = U.PHASEN[p].text; breath.textContent = U.PHASEN[p].atem; seek.setAttribute('aria-valuetext', atem ? `${U.PHASEN[p].titel}, ${U.PHASEN[p].atem}` : U.PHASEN[p].titel); };

  function open() { stageGL = new daten.Buehne(canvas, { ...daten, kamera: U.KAMERA }); }

  function paint(dt) {
    if (!stageGL || !s.seen || (!s.run && !s.dirty) || !node.isConnected || stageGL.gl.isContextLost()) return;
    s.dirty = false;
    if (s.run) { s.t += dt; s.time += dt; }
    const st = U.ablauf(s.t);
    stageGL.az = U.KAMERA.az + s.turn + (s.turn ? 0 : Math.sin(s.time * 0.42) * U.KAMERA.schwenk);
    stageGL.el = s.tilt ?? U.KAMERA.el;
    canvas.style.opacity = svg.style.opacity = st.weg && s.run ? 0 : ''; // Schnitt zwischen Ende und Anfang, die Blende steht im CSS
    const r = stageGL.zeichne(st, palette());
    if (!r) return;
    if (st.phase !== s.phase) showPhase(st.phase);
    knob.style.transform = `translateX(${st.anteil * 100}%)`;
    lung.style.transform = `scale(${0.45 + 0.55 * st.luft})`; // Kreis wird mit dem Einatmen groesser
    for (const { box, m, line, dot } of labels) {
      const p = r.knochenpunkt(m.b, m.p, m.rechts), x0 = box.offsetLeft, y0 = box.offsetTop, w = box.offsetWidth, h = box.offsetHeight;
      const x = Math.max(x0 + 8, Math.min(x0 + w - 8, p[0])), y = p[1] > y0 + h ? y0 + h + 2 : p[1] < y0 ? y0 - 2 : y0 + h / 2;
      line.setAttribute('d', `M${x.toFixed(1)},${y.toFixed(1)}L${p[0].toFixed(1)},${p[1].toFixed(1)}`);
      dot.setAttribute('cx', p[0].toFixed(1)); dot.setAttribute('cy', p[1].toFixed(1));
    }
  }
  const loop = (t) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (t - last) / 1000); last = t; paint(dt); };

  drehbar(canvas, s, () => (stageGL ? stageGL.el : 0));
  // Regler: Ziehen oder Tippen spult. Die Bewegung haelt dabei an und bleibt stehen, bis der Nutzer wieder abspielt
  const seekTo = (a) => {
    if (!daten) return;
    s.t = Math.max(0, Math.min(0.999, a)) * U.DAUER;
    s.dirty = true;
    if (s.run) { s.run = false; showPlay(); }
    seek.setAttribute('aria-valuenow', Math.round(s.t / U.DAUER * 100));
  };
  spulbar(seek, seekTo, () => (U ? U.ablauf(s.t).anteil : 0));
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
      const art = bodySex(), { waehle } = await import('../figure/koerper.js');
      waehle(art); // Mann oder Frau, wie bei den Muskelfiguren
      U = await uebersetzt(await laden(id));
      const E = U.ERKLAERUNG;
      $('.exfig-howto').innerHTML = `<h3>${$t('Ausführung')}</h3><ol>${E.ausfuehrung.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><h3>${$t('Darauf achten')}</h3><ul>${E.achten.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
      if (!muscles) $('.exfig-muscles').remove();
      else $('.exfig-muscles').innerHTML = U.MUSKELN.map((m) => `<li class="${m.art === 'Nebenmuskel' ? 'sec' : ''}" aria-label="${esc(m.name)}, ${ART[m.art] || esc(m.art)}">${esc(m.name)}</li>`).join('');
      $('.exfig-gear').textContent = U.GERAET;
      showPhase(U.ablauf(s.t).phase);
      if (s.dead) return;
      netz = mesh(MODULES[id], art);
      const [{ Buehne, ruheVon }, koerper] = await Promise.all([import('../figure/render.js'), netz.koerper]);
      if (s.dead) return;
      daten = { Buehne, koerper, geraet: U.geraet(), ruhe: ruheVon(U), pose: U.pose, bewegt: U.bewegt, wasser: U.WASSER, neu: () => { s.dirty = true; } };
      open();
      labels = U.MUSKELN.filter((m) => m.art !== 'Nebenmuskel').map((m, i) => {
        const box = el(`<div class="exfig-label m${m.platz ?? i}">${esc(m.name)}</div>`);
        const line = document.createElementNS(NS, 'path'), dot = document.createElementNS(NS, 'circle');
        dot.setAttribute('r', 3); svg.append(line, dot); stage.append(box);
        return { box, m, line, dot };
      });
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
