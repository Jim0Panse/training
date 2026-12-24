// Kleine Physik fuer den Stapel: Dinge fallen in einen Kasten, stossen aneinander, kippen und bleiben liegen.
// Jedes Ding ist starr und besteht aus ein paar Kreisen (parts). Nach jedem Schritt werden Ueberschneidungen
// aufgeloest und die Kreise wieder in ihre Form gedreht (Shape Matching), daraus ergibt sich die Drehung.
// Der Zufall ist fest (seed): dasselbe Workout ergibt immer denselben Stapel.
//
//   const p = pile({ n, parts, size, w, h, fill, above, seed })   size = [Breite, Hoehe] eines Dings in seinen
//              Einheiten; above = so viele Pixel ueber dem Kasten geht das Fallen los
//   p.step()   einen Schritt (1/60 s) weiter -> false, wenn alles liegt
//   p.settle() bis zum Ende rechnen
//   p.items    [{ x, y, a }] Mitte und Winkel (Bogenmass); p.k = Massstab (Pixel je Einheit)

const GRAVITY = 0.62, ITER = 7;

function random(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Startzahl aus einem Text (ID des Workouts) */
export const seedOf = (str) => [...String(str)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;

export function pile({ n, parts, size, w, h, fill = 0.8, above = 0, seed = 1 }) {
  const rnd = random(seed);
  // So gross, dass alle zusammen den Kasten bis fill fuellen, aber hoechstens so hoch wie zwei Drittel davon
  const k = Math.min(Math.sqrt((w * h * fill * 0.86) / (n * size[0] * size[1])), (h * 0.66) / size[1], (w * 0.6) / size[0]);
  const g = GRAVITY * Math.max(0.5, h / 420);
  const mx = parts.reduce((s, p) => s + p[0], 0) / parts.length, my = parts.reduce((s, p) => s + p[1], 0) / parts.length;
  const rest = parts.map(([x, y, r]) => ({ x: (x - mx) * k, y: (y - my) * k, r: r * k }));
  const reach = Math.max(...rest.map((p) => Math.hypot(p.x, p.y) + p.r));
  // Nacheinander von oben, versetzt ueber die Breite
  const gap = Math.max(3, Math.min(11, Math.round(150 / n)));
  const bodies = Array.from({ length: n }, (_, i) => {
    const side = ((i * 0.618034 + rnd() * 0.25) % 1), a = (rnd() - 0.5) * 2.4, x = reach + side * Math.max(1, w - 2 * reach), y = -reach * 1.1 - above;
    const c = Math.cos(a), s = Math.sin(a), spin = (rnd() - 0.5) * 0.09, vx = (rnd() - 0.5) * g * 5;
    return {
      start: i * gap, x, y, a,
      ps: rest.map((p) => {
        const dx = p.x * c - p.y * s, dy = p.x * s + p.y * c;
        return { x: x + dx, y: y + dy, px: x + dx - vx + dy * spin, py: y + dy - g * 6 - dx * spin, r: p.r, hit: false };
      }),
    };
  });
  const last = (n - 1) * gap, end = last + 190;
  let t = 0;

  function match(b) {
    let cx = 0, cy = 0;
    for (const p of b.ps) { cx += p.x; cy += p.y; }
    cx /= b.ps.length; cy /= b.ps.length;
    let co = 0, si = 0;
    b.ps.forEach((p, i) => { const q = rest[i], dx = p.x - cx, dy = p.y - cy; co += q.x * dx + q.y * dy; si += q.x * dy - q.y * dx; });
    const a = Math.atan2(si, co), c = Math.cos(a), s = Math.sin(a);
    b.ps.forEach((p, i) => { const q = rest[i]; p.x = cx + q.x * c - q.y * s; p.y = cy + q.x * s + q.y * c; });
    b.x = cx; b.y = cy; b.a = a;
  }

  function step() {
    if (t >= end) return false;
    const live = bodies.filter((b) => b.start <= t);
    const calm = Math.max(0, (t - last - 90) / 100); // am Ende beruhigt sich alles
    for (const b of live) for (const p of b.ps) {
      const f = (p.hit ? 0.93 : 0.998) * (1 - calm * 0.35);
      const vx = (p.x - p.px) * f, vy = (p.y - p.py) * f;
      p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + g * (1 - calm * 0.8); p.hit = false;
    }
    for (let it = 0; it < ITER; it++) {
      for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
        const A = live[i], B = live[j];
        if (Math.abs(A.x - B.x) > 2.2 * reach || Math.abs(A.y - B.y) > 2.2 * reach) continue;
        for (const p of A.ps) for (const q of B.ps) {
          const dx = q.x - p.x, dy = q.y - p.y, R = p.r + q.r, d2 = dx * dx + dy * dy;
          if (d2 >= R * R) continue;
          const d = Math.sqrt(d2) || 0.01, m = (R - d) / d / 2;
          p.x -= dx * m; p.y -= dy * m; q.x += dx * m; q.y += dy * m; p.hit = q.hit = true;
        }
      }
      for (const b of live) {
        for (const p of b.ps) {
          if (p.x < p.r) { p.x = p.r; p.hit = true; } else if (p.x > w - p.r) { p.x = w - p.r; p.hit = true; }
          if (p.y > h - p.r) { p.y = h - p.r; p.hit = true; }
        }
        match(b);
      }
    }
    t++;
    return t < end;
  }
  return { k, items: bodies, center: [mx, my], step, settle() { while (step()); return this; } };
}
