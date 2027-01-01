// NUR FUER DIE ENTWICKLUNG. Prueft die Ecken der gerade gezeigten Seite: Liegt eine Flaeche in der Ecke einer anderen,
// soll ihr Radius der aeussere minus der Abstand sein, damit beide Kurven gleichmaessig laufen.
//   (await import('/js/dev/radius-check.js')).ecken()        -> [{ innen, aussen, ist, soll }], leer = alles passt
// Pillen und Kreise zaehlen nicht (ihr Radius ergibt sich aus der Hoehe), Umschalter auch nicht (ueberall gleich rund), ebenso Flaechen, die nicht in einer Ecke
// liegen. Sind die Abstaende zu den beiden Kanten verschieden, gilt alles dazwischen.

const TOL = 1.5; // px

const alpha = (c) => { const m = String(c).match(/[\d.]+/g); return !m ? 0 : /^rgba|\//.test(c) && m.length > 3 ? Number(m[3]) : c === 'transparent' ? 0 : 1; };
const seen = (el, st) => { // sichtbare Flaeche oder ein Rahmen ringsum; eine Trennlinie zaehlt nicht
  if (st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
  return alpha(st.backgroundColor) > 0.01 || st.backgroundImage !== 'none' || (parseFloat(st.borderTopWidth) > 0 && parseFloat(st.borderLeftWidth) > 0 && alpha(st.borderTopColor) > 0.01) || /0px 0px 0px [\d.]+px inset/.test(st.boxShadow);
};
const label = (el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}.${String(el.className.baseVal ?? el.className).trim().split(/\s+/).join('.')}`;

export function ecken(root = document.body) {
  const boxes = new Map();
  const box = (el) => {
    if (boxes.has(el)) return boxes.get(el);
    const st = getComputedStyle(el), r = el.getBoundingClientRect();
    const rad = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((k) => { const v = st[`border${k}Radius`]; return v.endsWith('%') ? (parseFloat(v) / 100) * r.width : parseFloat(v) || 0; });
    const b = { r, rad, on: r.width > 8 && r.height > 8 && !(el instanceof SVGElement) && seen(el, st), pill: Math.max(...rad) >= Math.min(r.width, r.height) / 2 - 0.6 };
    boxes.set(el, b);
    return b;
  };
  const out = new Map();
  root.querySelectorAll('*').forEach((el) => {
    const a = box(el);
    if (!a.on || a.pill || el.matches('.seg')) return;
    let up = el.parentElement;
    while (up && up !== root.parentElement) {
      const b = box(up);
      if (b.on && Math.max(...b.rad) > 0) break;
      up = up.parentElement;
    }
    if (!up || up === root.parentElement) return;
    const o = box(up);
    if (o.pill) return;
    const L = a.r.left - o.r.left, T = a.r.top - o.r.top, R = o.r.right - a.r.right, B = o.r.bottom - a.r.bottom;
    [[L, T], [R, T], [R, B], [L, B]].forEach(([dx, dy], i) => {
      const big = o.rad[i], is = a.rad[i];
      if (!big || dx < -1 || dy < -1 || dx > big || dy > big) return; // nicht in der Ecke
      const lo = Math.max(0, big - Math.max(dx, dy)), hi = Math.max(0, big - Math.min(dx, dy));
      if (is >= lo - TOL && is <= hi + TOL) return;
      if (dx < 1 && dy < 1 && getComputedStyle(up).overflow !== 'visible') return; // wird abgeschnitten
      const key = `${label(el)}|${label(up)}|${Math.round(is)}`;
      if (!out.has(key)) out.set(key, { innen: label(el), aussen: label(up), ist: Math.round(is * 10) / 10, soll: `${Math.round(lo)}–${Math.round(hi)}`, R: big, dx: Math.round(dx), dy: Math.round(dy) });
    });
  });
  return [...out.values()];
}
