// Eigene SVG-Diagramme ohne Bibliothek: Linie ueber Zeit, Balken, Mini-Trendlinie.
// Regeln: 2-px-Linien mit runden Enden, Punkte mit Ring in Kartenfarbe, dezente
// durchgehende Gitterlinien, nur eine y-Achse, Legende erst ab zwei Reihen.
// Antippen/Ziehen zeigt einen Tooltip; das Fadenkreuz rastet am naechsten Punkt ein.
// Beim ersten Erscheinen zeichnet sich ein Diagramm: die Linie laeuft von links nach rechts, Balken wachsen
// von unten (drawIn, einmal pro Seitenaufruf, nicht beim Zurueckkehren).

import { $t } from '../lib/i18n.js';
import { esc, clamp } from '../lib/dom.js';
import { fmtNum, fmtDM, fmtMonthShort, fmtDateShort, addDays, startOfDay } from '../lib/format.js';
import { pageVisit } from '../router.js';
import { countUp } from '../lib/roll.js';

const DAY = 864e5;
// Siegel der Zeitkapseln (Wachsklecks mit Tatze) und der geoeffnete Umschlag, Mitte 0,0
const MARK_SEAL = '<path class="wax" d="M10.6 0c0 2-1.5 2.6-1.9 4.2s.2 3-1.4 4.2-2.7.4-4.2 1.1S1.6 11.3-.3 11.2s-2.2-1.5-3.7-2-3 .3-4.2-1.1-.6-2.6-1.3-4.1S-11.2 1.5-11-.4s1.6-2.1 2-3.6-.2-3 1.2-4.2 2.7-.5 4.2-1.2S-1.4-11.2.5-11s2.1 1.5 3.6 2 3-.2 4.2 1.2.5 2.6 1.1 4.1S10.6-1.5 10.6 0z"/><path class="paw" d="M-3.6 4.6c0-2.4 1.5-3.8 3.6-3.8s3.6 1.4 3.6 3.8M-3.5-1.5c-.6-1.5-.4-2.9.3-4.1M0-2.2c-.3-1.6 0-3.1.4-4.3M3.5-1.5c.4-1.4.4-2.8.1-4.3"/>';
const MARK_OPEN = '<path class="env-o" d="M-7-2.500L0-7.500 7-2.500V5.500H-7z"/><path class="env-i" d="M-7-2.500L0 2.200 7-2.500"/>';
const r1 = (v) => Math.round(v * 10) / 10;

/** „Schoene“ Achsenwerte (Schritte 1 / 2 / 2,5 / 5 × 10^n) */
export function niceTicks(min, max, count = 4) {
  if (!(max > min)) { const p = Math.abs(max) * 0.05 || 1; min -= p; max += p; }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  const step = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  const start = Math.floor(min / step + 1e-9) * step;
  const end = Math.ceil(max / step - 1e-9) * step;
  const out = [];
  for (let v = start; v <= end + step / 2; v += step) out.push(Number(v.toFixed(6)));
  return out;
}

/** Datums-Beschriftung der x-Achse: Tage bzw. Monatsanfaenge */
function timeTicks(min, max, maxTicks) {
  const span = max - min;
  const out = [];
  if (span > 75 * DAY) {
    const all = [];
    let m = new Date(new Date(min).getFullYear(), new Date(min).getMonth(), 1);
    if (m.getTime() < min) m = new Date(m.getFullYear(), m.getMonth() + 1, 1);
    while (m.getTime() <= max) { all.push(m); m = new Date(m.getFullYear(), m.getMonth() + 1, 1); }
    const need = Math.ceil(all.length / maxTicks);
    const k = [1, 2, 3, 6, 12, 24, 48].find((x) => x >= need) || need;
    all.forEach((d) => {
      const idx = d.getFullYear() * 12 + d.getMonth();
      if (idx % k === 0) out.push({ x: d.getTime(), label: d.getMonth() === 0 ? String(d.getFullYear()) : fmtMonthShort(d) });
    });
    return out;
  }
  const steps = [1, 2, 3, 7, 14, 21, 28];
  const step = steps.find((s) => Math.floor(span / (s * DAY)) + 1 <= maxTicks) || 28;
  let d = startOfDay(min);
  if (d.getTime() < min) d = addDays(d, 1);
  if (step >= 7) while (d.getDay() !== 1) d = addDays(d, 1);
  while (d.getTime() <= max) { out.push({ x: d.getTime(), label: fmtDM(d) }); d = addDays(d, step); }
  return out;
}

const defaultTipDate = (d) => {
  const s = fmtDateShort(d);
  return d.getFullYear() === new Date().getFullYear() ? s : `${s} ${d.getFullYear()}`;
};

function legendHTML(series) {
  const items = series.filter((s) => s.label);
  if (items.length < 2) return '';
  return `<div class="chart-legend">${items.map((s) => `<span><i class="key ${s.line === false ? 'dot' : 'line'} ${s.cls || 'main'}"></i>${esc(s.label)}</span>`).join('')}</div>`;
}

// ---------- Einzeichnen ----------
// Ansichten bauen ihre Diagramme bei jeder Aenderung neu. Darum merkt sich chart.js je Seitenaufruf, welche
// Plaetze (id des Elements) sich schon gezeichnet haben: Nur das erste Diagramm an einem Platz zeichnet sich,
// und erst, wenn es ins Bild kommt. cfg.animate: true = immer (Blatt Koerpergewicht), false = nie.
let drawnOn = -1;
const drawn = new Set();
function wantsDrawIn(host, animate) {
  if (animate === false || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return false;
  if (animate === true) return true;
  const v = pageVisit();
  if (v.back) return false;
  if (v.id !== drawnOn) { drawnOn = v.id; drawn.clear(); }
  const key = host.id || (host.parentNode ? [...host.parentNode.children].indexOf(host) : 0);
  if (drawn.has(key)) return false;
  drawn.add(key);
  return true;
}
/** Bis das Diagramm ins Bild kommt, bleibt es leer (chart-wait), dann zeichnet es sich (chart-in, app.css) */
function drawIn(host, onGo = null) {
  host.dataset.once = 'chart-wait chart-in'; // im Abzug fuers Zurueckwischen steht es fertig da (router.js)
  host.classList.add('chart-wait');
  const go = () => {
    host.classList.remove('chart-wait');
    host.classList.add('chart-in');
    if (onGo) onGo();
    setTimeout(() => { host.classList.remove('chart-in'); delete host.dataset.once; }, 1500);
  };
  if (typeof IntersectionObserver === 'undefined') { requestAnimationFrame(go); return; }
  // Unten verdeckt die Tableiste das Bild: Was dahinter liegt, sieht noch keiner. Im Blatt gibt es sie nicht
  const bar = document.getElementById('tabbar');
  const under = bar && !host.closest('.sheet-wrap') && !document.body.classList.contains('no-tabbar') ? Math.max(0, Math.round(window.innerHeight - bar.getBoundingClientRect().top)) : 0;
  const io = new IntersectionObserver((list) => {
    if (!list.some((e) => e.isIntersecting)) return;
    io.disconnect();
    go();
  }, { threshold: under ? 0.6 : 0.4, rootMargin: `0px 0px -${under}px 0px` });
  io.observe(host);
}
/** Anteil 0–1 als Verzoegerung beim Einzeichnen (Punkte folgen der Linie, Balken wachsen nacheinander) */
const lag = (f) => ` style="--d:${Math.round(clamp(f, 0, 1) * 100) / 100}"`;

/** Gemeinsame Bedienung: Tippen/Ziehen -> pick(x), Tipp ausserhalb -> hide() */
function interact(host, { pick, hide, render }) {
  let active = false;
  let width = 0;
  const svgX = (clientX) => {
    const svg = host.querySelector('svg');
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    return (clientX - rect.left) * (svg.viewBox.baseVal.width / rect.width);
  };
  const onDown = (e) => { if (e.button > 0 || e.target.closest('[data-mark]')) return; active = true; const x = svgX(e.clientX); if (x != null) pick(x); };
  const onMove = (e) => { if (!active && e.pointerType !== 'mouse') return; const x = svgX(e.clientX); if (x != null) pick(x); };
  const onUp = () => { active = false; };
  const onLeave = (e) => { if (e.pointerType === 'mouse') hide(); };
  const onDoc = (e) => {
    if (!host.isConnected) { destroy(); return; }
    if (!host.contains(e.target)) hide();
  };
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
    if (!host.isConnected) { destroy(); return; }
    const w = Math.round(host.clientWidth);
    if (w && w !== width) { width = w; render(); }
  }) : null;
  host.addEventListener('pointerdown', onDown);
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerup', onUp);
  host.addEventListener('pointercancel', onUp);
  host.addEventListener('pointerleave', onLeave);
  document.addEventListener('pointerdown', onDoc, true);
  if (ro) ro.observe(host);
  function destroy() {
    host.removeEventListener('pointerdown', onDown);
    host.removeEventListener('pointermove', onMove);
    host.removeEventListener('pointerup', onUp);
    host.removeEventListener('pointercancel', onUp);
    host.removeEventListener('pointerleave', onLeave);
    document.removeEventListener('pointerdown', onDoc, true);
    if (ro) ro.disconnect();
  }
  return { destroy, setWidth: (w) => { width = w; } };
}

function placeTip(tip, anchorX, halfW, top, width) {
  tip.hidden = false;
  const tw = tip.offsetWidth;
  let left = anchorX + halfW + 10;
  if (left + tw > width - 2) left = anchorX - halfW - 10 - tw;
  left = clamp(left, 0, Math.max(0, width - tw));
  tip.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}

/** Nachkommastellen, die die Achsenwerte brauchen (max. 2) – fuer einheitliche Beschriftung */
function tickDecimals(ticks) {
  let dec = 0;
  for (const t of ticks) {
    let d = 0;
    while (d < 2 && Math.abs(Math.round(t * 10 ** d) - t * 10 ** d) > 1e-6) d++;
    dec = Math.max(dec, d);
  }
  return dec;
}

/** fmt(wert, nachkommastellen) – der zweite Wert darf ignoriert werden */
function yAxis(ticks, fmt) {
  const dec = tickDecimals(ticks);
  const labels = ticks.map((t) => fmt(t, dec));
  const w = Math.max(...labels.map((l) => l.length)) * 6.6 + 4;
  return { labels, padL: Math.ceil(w) + 8 };
}

/**
 * Liniendiagramm ueber die Zeit.
 * cfg.series: [{ label, cls: 'main'|'soft', line: true|false, dots: 'all'|'last'|'none', format (Tooltip),
 *                connect: true (Punkte zusaetzlich duenn grau verbinden, ganz im Hintergrund),
 *                points: [{ x: Date|ms, y, gap?: true (Segment davor gestrichelt), note? }] }]
 * cfg: height, yFormat(v), valueFormat(v), unit, zeroBased, xDomain [min,max], snap (Index der Reihe),
 *      goal { y } (durchgezogene goldene Ziellinie; liegt immer im sichtbaren Bereich),
 *      marks [{ y, id, label, x? }] (Siegel der Zeitkapseln: ohne x am rechten Rand auf Hoehe y, mit gepunkteter Linie;
 *        weit ueber den Daten liegt es oben an der Kante. Mit x geoeffnet, an seinem Tag), pickMark(id),
 *      tipDate(date), label (fuer Screenreader), empty
 */
export function lineChart(host, cfg) {
  const o = { height: 190, yFormat: (v) => fmtNum(v, 1), valueFormat: null, unit: '', zeroBased: false, snap: 0, empty: $t('Noch keine Daten'), label: $t('Diagramm'), ...cfg };
  const anim = wantsDrawIn(host, cfg.animate);
  host.classList.add('chart', 'no-sheet-drag');
  let geo = null;

  function render() {
    const width = Math.round(host.clientWidth) || 343;
    ctl && ctl.setWidth(width);
    const series = o.series.filter((s) => s.points && s.points.length);
    if (!series.length) {
      geo = null;
      host.innerHTML = `<div class="chart-empty" style="height:${o.height}px">${esc(o.empty)}</div>`;
      return;
    }
    const xs = series.flatMap((s) => s.points.map((p) => +p.x));
    let [xmin, xmax] = o.xDomain ? o.xDomain.map(Number) : [Math.min(...xs), Math.max(...xs)];
    if (xmax - xmin < DAY) { xmin -= DAY; xmax += DAY; }
    const ys = series.flatMap((s) => s.points.map((p) => p.y));
    if (o.goal) ys.push(o.goal.y);
    // Siegel: nahe Ziele liegen im sichtbaren Bereich, ferne druecken die Linie nicht platt
    const reach = Math.max(...ys) + Math.max((Math.max(...ys) - Math.min(...ys)) * 0.9, Math.max(...ys) * 0.12);
    const marks = o.marks || [];
    marks.forEach((m) => { if (m.x == null && m.y <= reach) ys.push(m.y); });
    const vmin = Math.min(...ys), vmax = Math.max(...ys);
    let lo = o.zeroBased ? Math.min(0, vmin) : vmin, hi = vmax;
    const pad = hi - lo > 0 ? (hi - lo) * 0.15 : Math.max(1, Math.abs(hi) * 0.04);
    if (!o.zeroBased) lo -= pad;
    hi += pad;
    if (vmin >= 0) lo = Math.max(0, lo);
    const ticks = niceTicks(lo, hi, 4);
    const d0 = ticks[0], d1 = ticks[ticks.length - 1];
    const { labels, padL } = yAxis(ticks, o.yFormat);
    const head = marks.some((m) => m.x == null && m.y > d1) ? 24 : 0; // Platz fuer Siegel ferner Ziele
    const H = o.height + head, y0 = 10 + head, y1 = H - 24, x0 = padL, x1 = width - 10;
    const sx = (x) => x0 + ((x - xmin) / (xmax - xmin)) * (x1 - x0);
    const sy = (y) => y1 - ((y - d0) / (d1 - d0)) * (y1 - y0);

    let svg = `<svg viewBox="0 0 ${width} ${H}" width="${width}" height="${H}" role="img" aria-label="${esc(o.label)}">`;
    svg += `<g class="grid">${ticks.map((t) => `<line x1="${x0}" x2="${x1}" y1="${r1(sy(t))}" y2="${r1(sy(t))}"/>`).join('')}</g>`;
    svg += `<g class="axis">${ticks.map((t, i) => `<text x="${x0 - 8}" y="${r1(sy(t))}" dy="0.35em" text-anchor="end">${esc(labels[i])}</text>`).join('')}`;
    const tt = timeTicks(xmin, xmax, Math.max(2, Math.floor((x1 - x0) / 48)));
    svg += tt.map((t) => {
      const x = sx(t.x);
      const anchor = x - x0 < 16 ? 'start' : x1 - x < 16 ? 'end' : 'middle';
      return `<text x="${r1(x)}" y="${H - 6}" text-anchor="${anchor}">${esc(t.label)}</text>`;
    }).join('');
    svg += '</g>';

    // Hintergrund: Ziellinie, dann duenne Verbindungslinien – Daten liegen darueber
    if (o.goal) { const gy = r1(sy(o.goal.y)); svg += `<line class="goal" x1="${x0}" x2="${x1}" y1="${gy}" y2="${gy}"/>`; }
    series.filter((s) => s.connect && s.points.length > 1).forEach((s) => {
      svg += `<path class="line connect" pathLength="1" d="${s.points.map((p, i) => `${i ? 'L' : 'M'}${r1(sx(+p.x))},${r1(sy(p.y))}`).join('')}"/>`;
    });

    series.forEach((s) => {
      const cls = s.cls || 'main';
      const pts = s.points.map((p) => [r1(sx(+p.x)), r1(sy(p.y))]);
      if (s.line !== false && pts.length > 1) {
        let solid = '', dashed = '';
        pts.forEach(([x, y], i) => {
          if (i === 0) { solid += `M${x},${y}`; return; }
          const [px, py] = pts[i - 1];
          if (s.points[i].gap) { dashed += `M${px},${py}L${x},${y}`; solid += `M${x},${y}`; } else solid += `L${x},${y}`;
        });
        svg += `<path class="line ${cls}" pathLength="1" d="${solid}"/>`; // pathLength: zum Einzeichnen (app.css)
        if (dashed) svg += `<path class="line ${cls} dashed" d="${dashed}"/>`;
      }
      const dots = s.dots || (s.line === false || pts.length <= 24 ? 'all' : 'last');
      const rad = s.line === false ? 3 : 4;
      const at = (x) => lag((x - x0) / Math.max(1, x1 - x0));
      if (dots === 'all') svg += pts.map(([x, y]) => `<circle class="dot ${cls}" cx="${x}" cy="${y}" r="${rad}"${at(x)}/>`).join('');
      else if (dots === 'last') { const [x, y] = pts[pts.length - 1]; svg += `<circle class="dot ${cls}" cx="${x}" cy="${y}" r="${rad}"${at(x)}/>`; }
    });
    let far = 0;
    marks.forEach((m) => {
      if (m.x != null) {
        if (+m.x < xmin || +m.x > xmax || m.y < d0 || m.y > d1) return;
        svg += `<g class="mark open" data-mark="${esc(m.id)}" transform="translate(${r1(sx(+m.x))} ${r1(clamp(sy(m.y) - 15, y0 + 8, y1))})"><circle class="hit" r="20"/>${MARK_OPEN}</g>`;
        return;
      }
      const off = m.y > d1, my = off ? 12 : r1(sy(m.y)), mx = x1 - 12 - (off ? far++ * 70 : 0);
      if (!off) svg += `<line class="mark-line" x1="${x0}" x2="${mx - 14}" y1="${my}" y2="${my}"/>`;
      svg += `<g class="mark" data-mark="${esc(m.id)}" transform="translate(${mx} ${my})"><circle class="hit" r="22"/>${MARK_SEAL}
        ${m.label ? `<text x="-15" dy=".35em" text-anchor="end">${esc(m.label)}${off ? ' ↑' : ''}</text>` : ''}</g>`;
    });
    svg += `<line class="cross" x1="0" x2="0" y1="${y0}" y2="${y1}" visibility="hidden"/><g class="focus"></g></svg>`;
    host.innerHTML = `${svg}<div class="chart-tip" hidden></div>${legendHTML(series)}`;
    geo = { series, sx, sy, y0, width };
  }

  const onMark = (e) => { const m = o.pickMark && e.target.closest('[data-mark]'); if (m) { hide(); o.pickMark(m.dataset.mark); } };
  host.addEventListener('click', onMark);

  function pick(px) {
    if (!geo) return;
    const snapS = geo.series[Math.min(o.snap, geo.series.length - 1)];
    let best = null, bd = Infinity;
    for (const p of snapS.points) { const d = Math.abs(geo.sx(+p.x) - px); if (d < bd) { bd = d; best = p; } }
    if (best) show(+best.x);
  }
  function show(x) {
    const X = r1(geo.sx(x));
    const cross = host.querySelector('.cross'), focus = host.querySelector('.focus'), tip = host.querySelector('.chart-tip');
    cross.setAttribute('x1', X); cross.setAttribute('x2', X); cross.setAttribute('visibility', 'visible');
    const rows = geo.series.map((s) => ({ s, p: s.points.find((q) => +q.x === x) })).filter((row) => row.p);
    focus.innerHTML = rows.map(({ s, p }) => `<circle class="dot focus ${s.cls || 'main'}" cx="${X}" cy="${r1(geo.sy(p.y))}" r="5"/>`).join('');
    const fmtV = o.valueFormat || o.yFormat;
    const multi = geo.series.length > 1;
    tip.innerHTML = `<div class="tip-date">${esc((o.tipDate || defaultTipDate)(new Date(x)))}</div>${rows.map(({ s, p }) => `
      <div class="tip-row">${multi ? `<i class="key ${s.line === false ? 'dot' : 'line'} ${s.cls || 'main'}"></i><span class="tip-label">${esc(s.label || '')}</span>` : ''}
        <strong>${esc((s.format || fmtV)(p.y))}${o.unit ? ` ${esc(o.unit)}` : ''}</strong></div>${p.note ? `<div class="tip-note">${esc(p.note)}</div>` : ''}`).join('')}`;
    placeTip(tip, X, 0, geo.y0, geo.width);
  }
  function hide() {
    const tip = host.querySelector('.chart-tip');
    if (tip) tip.hidden = true;
    const cross = host.querySelector('.cross');
    if (cross) cross.setAttribute('visibility', 'hidden');
    const focus = host.querySelector('.focus');
    if (focus) focus.innerHTML = '';
  }

  let ctl = null;
  render();
  if (anim && geo) drawIn(host);
  ctl = interact(host, { pick, hide, render });
  ctl.setWidth(Math.round(host.clientWidth));
  return { update(next) { Object.assign(o, next); render(); }, destroy: () => { host.removeEventListener('click', onMark); ctl.destroy(); } };
}

/**
 * Balkendiagramm. Tooltip nur dort, wo ein Balken steht (die ganze Spalte zaehlt, auch ueber niedrigen Balken).
 * cfg.bars: [{ label (x-Achse), tip (Tooltip-Titel), value, hl (hervorheben), note }]
 * cfg: height, yFormat, valueFormat (Tooltip), hlFormat (Wert ueber hervorgehobenen Balken), unit,
 *      band [von, bis] (dezenter Zielbereich), bandLabel, labelHl, empty, label
 */
export function barChart(host, cfg) {
  const o = { height: 170, yFormat: (v) => fmtNum(v, 0), valueFormat: null, unit: '', band: null, bandLabel: '', labelHl: true, empty: $t('Noch keine Daten'), label: $t('Balkendiagramm'), ...cfg };
  const anim = wantsDrawIn(host, cfg.animate);
  host.classList.add('chart', 'no-sheet-drag');
  let geo = null;

  function render() {
    const width = Math.round(host.clientWidth) || 343;
    ctl && ctl.setWidth(width);
    const bars = o.bars || [];
    if (!bars.length) {
      geo = null;
      host.innerHTML = `<div class="chart-empty" style="height:${o.height}px">${esc(o.empty)}</div>`;
      return;
    }
    const fmtV = o.valueFormat || o.yFormat;
    const barMax = Math.max(0, ...bars.map((b) => b.value || 0));
    const vmax = Math.max(barMax * 1.06, o.band ? o.band[1] : 0);
    const ticks = niceTicks(0, vmax > 0 ? vmax : 1, 3);
    const d1 = ticks[ticks.length - 1];
    const { labels, padL } = yAxis(ticks, o.yFormat);
    const H = o.height, y0 = o.labelHl ? 20 : 10, y1 = H - 24, x0 = padL, x1 = width - 6;
    const sy = (v) => y1 - (v / d1) * (y1 - y0);
    const n = bars.length;
    const slot = (x1 - x0) / n;
    const bw = Math.max(4, Math.min(24, slot - Math.max(2, slot * 0.34)));

    let svg = `<svg viewBox="0 0 ${width} ${H}" width="${width}" height="${H}" role="img" aria-label="${esc(o.label)}">`;
    if (o.band) {
      const ya = sy(Math.min(o.band[1], d1)), yb = sy(o.band[0]);
      svg += `<rect class="band" x="${x0}" y="${r1(ya)}" width="${r1(x1 - x0)}" height="${r1(yb - ya)}" rx="4"/>`;
    }
    svg += `<g class="grid">${ticks.map((t) => `<line x1="${x0}" x2="${x1}" y1="${r1(sy(t))}" y2="${r1(sy(t))}"/>`).join('')}</g>`;
    svg += `<g class="axis">${ticks.map((t, i) => `<text x="${x0 - 8}" y="${r1(sy(t))}" dy="0.35em" text-anchor="end">${esc(labels[i])}</text>`).join('')}`;
    const maxLabel = Math.max(...bars.map((b) => String(b.label).length)) * 6.4 + 8;
    const k = Math.max(1, Math.ceil(maxLabel / slot));
    bars.forEach((b, i) => {
      if ((n - 1 - i) % k) return;
      svg += `<text x="${r1(x0 + slot * (i + 0.5))}" y="${H - 6}" text-anchor="middle">${esc(b.label)}</text>`;
    });
    svg += '</g>';
    if (o.band && o.bandLabel) svg += `<text class="band-label" x="${x1 - 6}" y="${r1(sy(Math.min(o.band[1], d1)) + 13)}" text-anchor="end">${esc(o.bandLabel)}</text>`;
    bars.forEach((b, i) => {
      const v = b.value || 0;
      if (v <= 0) return;
      const cx = x0 + slot * (i + 0.5), x = cx - bw / 2, top = sy(v), h = y1 - top;
      const rr = Math.min(4, bw / 2, h);
      svg += `<path class="bar ${b.hl ? 'hl' : ''}" data-i="${i}"${lag(n > 1 ? i / (n - 1) : 0)} d="M${r1(x)},${y1}V${r1(top + rr)}Q${r1(x)},${r1(top)} ${r1(x + rr)},${r1(top)}H${r1(x + bw - rr)}Q${r1(x + bw)},${r1(top)} ${r1(x + bw)},${r1(top + rr)}V${y1}Z"/>`;
      if (b.hl && o.labelHl) {
        // Wert ueber dem hervorgehobenen Balken – am Rand nach innen geschoben, damit nichts abgeschnitten wird
        const txt = (o.hlFormat || fmtV)(v);
        const half = (txt.length * 6.8) / 2;
        const tx = clamp(cx, x0 + half, width - half);
        // Beim Einzeichnen steigt der Wert mit seinem Balken auf und zaehlt hoch (--h: Hoehe des Balkens)
        svg += `<text class="val${anim ? ' rise' : ''}" data-to="${v}" style="--d:${n > 1 ? Math.round((i / (n - 1)) * 100) / 100 : 0};--h:${r1(h)}px" x="${r1(tx)}" y="${r1(top - 6)}" text-anchor="middle">${esc(txt)}</text>`;
      }
    });
    svg += '</svg>';
    host.innerHTML = `${svg}<div class="chart-tip" hidden></div>`;
    geo = { bars, x0, slot, bw, y0, width, n };
  }

  function pick(px) {
    if (!geo) return;
    const i = Math.floor((px - geo.x0) / geo.slot);
    const b = geo.bars[i];
    if (!b || !(b.value > 0)) { hide(); return; } // ins Leere getippt: kein Tooltip
    host.querySelectorAll('.bar.sel').forEach((p) => p.classList.remove('sel'));
    const bar = host.querySelector(`.bar[data-i="${i}"]`);
    if (bar) bar.classList.add('sel');
    const tip = host.querySelector('.chart-tip');
    const fmtV = o.valueFormat || o.yFormat;
    tip.innerHTML = `<div class="tip-date">${esc(b.tip || b.label)}</div><div class="tip-row"><strong>${esc(fmtV(b.value || 0))}${o.unit ? ` ${esc(o.unit)}` : ''}</strong></div>${b.note ? `<div class="tip-note">${esc(b.note)}</div>` : ''}`;
    placeTip(tip, geo.x0 + geo.slot * (i + 0.5), geo.bw / 2, geo.y0 - 10, geo.width);
  }
  function hide() {
    const tip = host.querySelector('.chart-tip');
    if (tip) tip.hidden = true;
    host.querySelectorAll('.bar.sel').forEach((p) => p.classList.remove('sel'));
  }

  let ctl = null;
  render();
  // Werte ueber den Balken zaehlen mit dem Wachsen hoch (gleiche Dauer und Verzoegerung wie chartBar in app.css)
  const countVals = () => host.querySelectorAll('.val[data-to]').forEach((t) => {
    const d = parseFloat(t.style.getPropertyValue('--d')) || 0;
    countUp(t, Number(t.dataset.to), o.hlFormat || o.valueFormat || o.yFormat, { duration: 620, delay: d * 360 });
  });
  if (anim && geo) drawIn(host, countVals);
  ctl = interact(host, { pick, hide, render });
  ctl.setWidth(Math.round(host.clientWidth));
  return { update(next) { Object.assign(o, next); render(); }, destroy: () => ctl.destroy() };
}

/** Mini-Trendlinie fuer Listen (nur Verlauf, keine Achsen). key: damit sie sich mit sparkDraw() einmal zeichnet */
export function sparkline(values, { w = 64, h = 26, key = '' } = {}) {
  const v = values.filter((x) => Number.isFinite(x));
  if (v.length < 2) return '';
  const min = Math.min(...v), max = Math.max(...v), p = 3;
  const sx = (i) => p + (i * (w - 2 * p)) / (v.length - 1);
  const sy = (y) => (max === min ? h / 2 : p + (1 - (y - min) / (max - min)) * (h - 2 * p));
  const d = v.map((y, i) => `${i ? 'L' : 'M'}${r1(sx(i))},${r1(sy(y))}`).join('');
  return `<svg class="spark"${key ? ` data-spark="${esc(key)}"` : ''} viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path pathLength="1" d="${d}"/><circle cx="${r1(sx(v.length - 1))}" cy="${r1(sy(v[v.length - 1]))}" r="2.5"/></svg>`;
}

const SPARK_GAP = 70; // ms: Linien, die gleichzeitig ins Bild kommen, beginnen kurz nacheinander
/**
 * Mini-Trendlinien einer Seite zeichnen sich je einmal, und zwar erst, wenn ihre Zeile beim Scrollen ganz zu sehen ist.
 * Jede Ansicht hat ihr eigenes: watch(box) nach jedem Zeichnen rufen; again = alle noch einmal (anderer Zeitraum).
 * off: Linien stehen gleich fertig da (beim Zurueckkehren).
 */
export function sparkDraw({ off = false } = {}) {
  const still = off || typeof IntersectionObserver === 'undefined' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const seen = new Set();
  let io = null;
  const start = (svg, delay) => {
    seen.add(svg.dataset.spark);
    svg.style.setProperty('--wait', `${delay}ms`);
    svg.classList.replace('spark-wait', 'spark-in');
    setTimeout(() => { svg.classList.remove('spark-in'); delete svg.dataset.once; }, 1200 + delay);
  };
  return {
    watch(box, again = false) {
      if (still) return;
      if (io) io.disconnect();
      if (again) seen.clear();
      const bar = document.getElementById('tabbar');
      const under = bar ? Math.max(0, Math.round(window.innerHeight - bar.getBoundingClientRect().top)) : 0;
      io = new IntersectionObserver((list, me) => {
        list.filter((e) => e.isIntersecting).forEach((e, i) => { me.unobserve(e.target); start(e.target, i * SPARK_GAP); });
      }, { threshold: 0.9, rootMargin: `0px 0px -${under + 12}px 0px` }); // nicht 1: Bruchteile eines Pixels
      box.querySelectorAll('.spark[data-spark]').forEach((svg) => {
        if (seen.has(svg.dataset.spark)) return;
        svg.dataset.once = 'spark-wait spark-in'; // im Abzug fuers Zurueckwischen steht sie fertig da (router.js)
        svg.classList.add('spark-wait');
        io.observe(svg);
      });
    },
    destroy() { if (io) io.disconnect(); },
  };
}
