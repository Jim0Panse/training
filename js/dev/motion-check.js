// Wie natuerlich bewegt sich die Figur? Nur fuer die Entwicklung (auf einer leeren Seite wie /js/version.js):
//   (await (await import('/js/dev/motion-check.js')).pruefen()).join('\n')      oder pruefen('badminton-smash')
// flug: Dauer (s) und groesste Abweichung des Schwerpunkts von der Wurfbahn (cm). In der Luft gibt es nur die Schwerkraft.
// starr: Anteil der Zeit, in der sich nichts bewegt. rutscht: schnellstes Rutschen eines belasteten Fusses (cm/s).
// folge: Zeitpunkt (ms vor dem Treffpunkt), an dem ein Teil am schnellsten ist. Kraft laeuft von der Mitte nach aussen:
//   Becken -> Brustkorb -> Oberarm -> Unterarm -> Hand. stoss: groesste Beschleunigung des Schwerpunkts am Boden (g)
import { SPORT_MOVES } from '../data/sport-moves.js';
import { gelenke, schwerpunkt } from '../figure/sport.js';
import { sub, len } from '../figure/mathe.js';

const ORTSFEST = new Set(['laufen-sprint', 'radfahren-tritt', 'schwimmen-kraul', 'rudern-schlag', 'ski-schwung', 'klettern-zug']);
export async function pruefen(nur) {
  const o = [], h = 1 / 240;
  for (const m of Object.values(SPORT_MOVES)) {
    if (nur && m.file !== nur) continue;
    const U = (await import(`../figure/sport/${m.file}.js`)).default, T = U.DAUER, n = Math.round(T / h), P = Array.from({ length: n }, (_, i) => U.pose(i * h)), G = P.map(gelenke), S = P.map(schwerpunkt), boden = U.BODENHOEHE || 0;
    const v = (f) => (i) => (i < 1 || i > n - 2 ? 0 : len(sub(f(i + 1), f(i - 1))) / (2 * h)), teile = [];
    for (const s of 'lr') for (const k of ['knie', 'ballen', 'schulter', 'ellbogen', 'hand']) teile.push(v((i) => G[i][s][k]));
    teile.push(v((i) => G[i].kopf), v((i) => G[i].becken));
    let starr = 0; for (let i = 1; i < n - 1; i++) if (Math.max(...teile.map((f) => f(i))) < 0.04) starr++;
    const zeile = [`starr ${Math.round(100 * starr / n)}%`];
    // ruck: groesste Beschleunigung eines Gelenks (m/s2, echte Spitzen beim Schlag liegen unter 900), handgelenk und knie: groesste Beugung (Grad), dreht: schnellste Drehung der Hand (Grad/s)
    let ruck = [0, 0, ''], hg = [0, 0], kn = [0, 0], dreht = [0, 0]; const w3 = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 57.3;
    for (let i = 1; i < n - 1; i++) for (const s of 'lr') {
      for (const k of ['huefte', 'knie', 'ballen', 'schulter', 'ellbogen', 'handgelenk']) { const a = len([0, 1, 2].map((q) => G[i + 1][s][k][q] - 2 * G[i][s][k][q] + G[i - 1][s][k][q])) / h / h; if (a > ruck[0]) ruck = [a, i * h, `${k} ${s}`]; }
      const q = s === 'l' ? P[i] : P[i].re, v = s === 'l' ? P[i - 1] : P[i - 1].re, a = w3(q.hand.Y, q.griff.Y), b = w3(q.ober.Y, q.unter.Y), c = Math.max(w3(q.griff.X, v.griff.X), w3(q.griff.Y, v.griff.Y)) / h;
      if (a > hg[0]) hg = [a, i * h]; if (b > kn[0]) kn = [b, i * h]; if (c > dreht[0]) dreht = [c, i * h];
    }
    zeile.push(`ruck ${Math.round(ruck[0])} ${ruck[2]} bei ${ruck[1].toFixed(2)}`, `handgelenk ${Math.round(hg[0])} bei ${hg[1].toFixed(2)}`, `knie ${Math.round(kn[0])} bei ${kn[1].toFixed(2)}`, `dreht ${Math.round(dreht[0])} bei ${dreht[1].toFixed(2)}`);
    if (!ORTSFEST.has(m.file)) {
      const tief = (i) => Math.min(...['l', 'r'].flatMap((s) => [G[i][s].ballen[1] - 0.018, G[i][s].ferse[1] - 0.01])) - boden;
      for (let i = 0; i < n; i++) if (tief(i) > 0.03) {
        let e = i; while (e < n - 1 && tief(e) > 0.03) e++;
        const d = (e - i) * h;
        if (d > 0.12) { const y = (k) => S[k][1] + 4.905 * (k * h) ** 2, m1 = (y(e) - y(i)) / (e - i); let ab = 0, ob = 0; for (let k = i; k <= e; k++) { ab = Math.max(ab, Math.abs(y(k) - y(i) - m1 * (k - i))); ob = Math.max(ob, S[k][1] - S[i][1]); } zeile.push(`flug ${(i * h).toFixed(2)}-${(e * h).toFixed(2)} (${d.toFixed(2)} s) hoch ${Math.round(ob * 100)} cm Abweichung ${(ab * 100).toFixed(0)} cm`); }
        i = e;
      }
      let rutscht = [0, 0]; for (let i = 1; i < n - 1; i++) for (const s of 'lr') { const f = (k) => G[k][s].ballen; if (f(i)[1] - boden < 0.024 && f(i + 1)[1] - boden < 0.024 && f(i - 1)[1] - boden < 0.024) { const a = sub(f(i + 1), f(i - 1)), w = Math.hypot(a[0], a[2]) / (2 * h); if (w > rutscht[0]) rutscht = [w, i * h]; } }
      zeile.push(`rutscht ${Math.round(rutscht[0] * 100)} cm/s bei ${rutscht[1].toFixed(2)}`);
      let st = [0, 0]; for (let i = 5; i < n - 5; i++) if (tief(i) <= 0.03) { const a = (S[i + 5][1] - 2 * S[i][1] + S[i - 5][1]) / (5 * h) ** 2 / 9.81; if (a > st[0]) st = [a, i * h]; } zeile.push(`stoss ${st[0].toFixed(1)} g bei ${st[1].toFixed(2)}`);
    }
    if (U.TREFF) {
      const [a, b] = U.TREFFVON ? U.TREFFVON : [U.TREFF - 0.45, U.TREFF + 0.06], grad = (f) => (i) => (i < 1 || i > n - 2 ? 0 : Math.abs(Math.atan2(Math.sin(f(i + 1) - f(i - 1)), Math.cos(f(i + 1) - f(i - 1)))) / (2 * h) * 57.3), gier = (k) => (i) => Math.atan2(P[i][k].X[2], P[i][k].X[0]);
      const spitze = (f) => { let q = [0, 0]; for (let i = Math.max(1, Math.round(a / h)); i <= Math.min(n - 2, Math.round(b / h)); i++) { const w = f(i); if (w > q[0]) q = [w, i * h]; } return q; };
      const winkel = (s, A, B, C) => (i) => { const g = G[i][s], u = sub(g[A], g[B]), w = sub(g[C], g[B]); return Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / len(u) / len(w)))); };
      const s = U.SCHLAG === 'l' ? 'l' : 'r', L = [['Becken', grad(gier('gesaess'))], ['Brustkorb', grad(gier('rumpf'))]];
      if (U.SCHLAGBEIN) L.push(['Knie m/s', v((i) => G[i][s].knie)], ['Knie streckt', grad(winkel(s, 'huefte', 'knie', 'knoechel'))], ['Fuss m/s', v((i) => G[i][s].ballen)]);
      else L.push(['Ellbogen m/s', v((i) => G[i][s].ellbogen)], ['Ellbogen streckt', grad(winkel(s, 'schulter', 'ellbogen', 'handgelenk'))], ['Hand m/s', v((i) => G[i][s].hand)]);
      zeile.push('folge ' + L.map(([k, f]) => { const [w, t] = spitze(f); return `${k} ${k.includes('m/s') ? w.toFixed(1) : Math.round(w)} (${Math.round((t - U.TREFF) * 1000)})`; }).join(', '));
    }
    o.push(`${m.file}: ${zeile.join(' | ')}`);
  }
  return o;
}
