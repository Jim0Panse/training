// Liegt die Figur wirklich auf, und hat ihr Netz Loecher? Nur fuer die Entwicklung (auf einer leeren Seite wie /js/version.js):
//   await (await import('/js/dev/contact-check.js')).kontakt(['uebungen/hip-thrust'], { art: 'm' })
// Rechnet die bewegten Ecken mit genau dem Shader aus, den die App benutzt (Transform Feedback).
// ab: je Koerperteil und Augenblick der kleinste Abstand (cm) zur Flaeche darunter, negativ = steckt darin; offen() sucht Loecher im Netz
import { waehle } from '../figure/koerper.js';
import { toBone } from '../figure/mathe.js';
import { netzhaltung, ruheVon } from '../figure/haltung.js';
import { Buehne } from '../figure/render.js';

const netzVon = (k, datei, art) => new Promise((ok, fail) => { k.onmessage = ({ data }) => (data.fehler ? fail(new Error(data.fehler)) : ok(data.koerper)); k.postMessage({ datei, art }); });
const lade = async (d) => { const M = await import(`../figure/${d}.js`); return M.default || M; };
const PAL = { haut: '#CFC3B6', haupt: '#FF5F0F', ruhe: '#F0A67B', neben: '#FF9E57', stufen: ['#EFC4A2', '#FFA25E', '#FF6212', '#D92B00'], spur: '#FF8A3D', boden: '#4A2A14', bodenKraft: 0.4, wasser: '#7DB0BF', sonne: [0.6, 1, 0.2], geraet: Array(7).fill('#444444') };
/** Ein Netz je Koerper und Handform fuer alle Uebungen: je Uebung eins zu rechnen, dauert vier Sekunden, und auf den Millimeter kommt es hier nicht an */
const muster = {};
async function musterVon(art, flach, eigen) {
  const datei = eigen || (flach ? 'uebungen/hip-circles' : 'uebungen/kabelrotation'), key = art + datei;
  return muster[key] ||= (async () => {
    waehle(art); const U = await lade(datei), ruhe = netzhaltung(ruheVon(U)), k = new Worker(new URL('../figure/worker.js', import.meta.url), { type: 'module' }), netz = await netzVon(k, datei, art); k.terminate();
    const c = document.createElement('canvas'); c.style.cssText = 'width:40px;height:40px;position:fixed;left:-9999px'; document.documentElement.append(c); // nicht in body: figure-sheet.js leert ihn
    const B = new Buehne(c, { koerper: netz, geraet: { fest: { V: new Float32Array(21), I: new Uint32Array([0, 1, 2]), stride: 7 }, teile: [] }, ruhe, pose: U.pose, bewegt: () => [], kamera: U.KAMERA }), gl = B.gl;
    const [vs, fs] = gl.getAttachedShaders(B.tK.p).map((s) => gl.getShaderSource(s)), p = gl.createProgram();
    for (const [t, q] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, q); gl.compileShader(o); gl.attachShader(p, o); }
    gl.transformFeedbackVaryings(p, ['vP', 'vN'], gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p);
    return { B, gl, p, netz, ruhe, n: netz.V.length / netz.stride, T: teilVon(netz, ruhe), buf: gl.createBuffer(), tf: gl.createTransformFeedback() };
  })();
}
/** Ecken der Figur und des Geraets in der Welt: { n, T (Koerperteil je Ecke), netz, aus: [{ t, V (Ort und Normale je Ecke), teile: [{ P, I }] }] } je Zeitpunkt. eigen: mit dem echten Netz der Uebung statt eines Musters (dauert laenger), danach frei() rufen */
export async function ecken(datei, art, zeiten, eigen) {
  const U = await lade(datei); waehle(art); const m = await musterVon(art, !!U.pose(U.ablauf(0).k).flach, eigen && datei), { B, gl, p, n, buf, tf } = m; waehle(art); const G = U.geraet(), aus = [];
  B.d.pose = U.pose;
  for (const t of zeiten) {
    const st = U.ablauf(t); B.zeichne({ ...st, act: [0, 0, 0], kurz: [0, 0, 0] }, PAL); gl.useProgram(p);
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const a = gl.getActiveUniform(p, i), basis = a.name.replace('[0]', '');
      for (let j = 0; j < a.size; j++) {
        const name = a.size > 1 || a.name.endsWith('[0]') ? `${basis}[${j}]` : basis, von = gl.getUniformLocation(B.tK.p, name), nach = gl.getUniformLocation(p, name); if (!von || !nach) continue;
        const v = gl.getUniform(B.tK.p, von);
        if (a.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(nach, false, v); else if (a.type === gl.FLOAT_VEC4) gl.uniform4fv(nach, v); else if (a.type === gl.FLOAT_VEC2) gl.uniform2fv(nach, v); else if (a.type === gl.FLOAT_VEC3) gl.uniform3fv(nach, v); else if (a.type === gl.FLOAT) gl.uniform1f(nach, v); else gl.uniform1i(nach, v);
      }
    }
    gl.bindVertexArray(B.vK.a); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, buf); gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, n * 24, gl.STATIC_READ);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, buf); gl.enable(gl.RASTERIZER_DISCARD);
    gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, n); gl.endTransformFeedback(); gl.disable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
    const V = new Float32Array(n * 6); gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, buf); gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, V); gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, null); gl.bindVertexArray(null);
    const mat = U.bewegt(st.k), teile = [G.fest, ...G.teile].map((m, i) => { const P = new Float32Array(m.V.length / 7 * 3), q = i ? mat[i - 1] : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; for (let j = 0, o = 0; o < m.V.length; j += 3, o += 7) for (let r = 0; r < 3; r++) P[j + r] = q[r] * m.V[o] + q[4 + r] * m.V[o + 1] + q[8 + r] * m.V[o + 2] + q[12 + r]; return { P, I: m.I }; });
    aus.push({ t, V, teile });
  }
  return { netz: m.netz, n, T: m.T, aus, U };
}
/** Netz einer Uebung wieder freigeben: Der Browser haelt nur rund 16 Zeichenflaechen zugleich */
export async function frei(datei, art) { const m = await muster[art + datei]; if (m) { m.gl.getExtension('WEBGL_lose_context').loseContext(); m.B.c.remove(); delete muster[art + datei]; } }
/** Koerperteil je Ecke aus den Gewichten */
export function teilVon(netz, ruhe) {
  const S = netz.stride, n = netz.V.length / S, T = new Array(n);
  for (let i = 0; i < n; i++) {
    const w = netz.V.subarray(i * S, i * S + S), s = w[9] < 0 ? 'R' : 'L', p = [Math.abs(w[0]), w[1], w[2]];
    const g = [['fuss', w[8]], ['unter', w[7]], ['ober', w[6]], ['hand', w[18]], ['uarm', w[17] - w[18]], ['oarm', w[16] - w[17]]], [b, v] = g.sort((x, y) => y[1] - x[1])[0], q = toBone(ruhe.rumpf, p);
    const knie = Math.abs(toBone(ruhe.unter, p)[1] - 0.49) < 0.06 && w[6] + w[7] > 0.6 && toBone(ruhe.unter, p)[2] > 0, elle = Math.abs(toBone(ruhe.hand, p)[1] - 1.15) < 0.035 && w[16] > 0.7;
    T[i] = knie ? 'knie' + s : elle ? 'ellb' + s : v > 0.5 ? (b === 'fuss' && w[15] > 0.5 ? 'zehen' : b === 'fuss' && toBone(ruhe.fuss, p)[2] < 0 ? 'ferse' : b) + s : w[19] > 0.95 ? 'kopf' : w[19] > 0.15 ? 'hals' : q[2] < 0 ? (q[1] > 1.15 ? 'ruecken' : q[1] > 1.03 ? 'lende' : 'po') : q[1] > 1.15 ? 'brust' : 'bauch';
  }
  return T;
}
/** Hoehe der Flaechen, die nach oben zeigen, je Zelle von 2 cm (Boden = 0): Liste der Hoehen */
function flaechen(teile) {
  const Z = 0.02, H = new Map();
  for (const { P, I } of teile) for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((q) => [P[I[t + q] * 3], P[I[t + q] * 3 + 1], P[I[t + q] * 3 + 2]]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), D = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
    if (Math.abs(D) < 1e-9) continue;
    for (let i = Math.ceil(Math.min(a[0], b[0], c[0]) / Z); i * Z <= Math.max(a[0], b[0], c[0]); i++) for (let j = Math.ceil(Math.min(a[2], b[2], c[2]) / Z); j * Z <= Math.max(a[2], b[2], c[2]); j++) {
      const x = i * Z - a[0], z = j * Z - a[2], u = (x * (c[2] - a[2]) - (c[0] - a[0]) * z) / D, v = ((b[0] - a[0]) * z - x * (b[2] - a[2])) / D;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const k = i * 4096 + j; if (!H.has(k)) H.set(k, []); H.get(k).push([a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]), ny > 0]);
    }
  }
  return (x, z) => H.get(Math.round(x / Z) * 4096 + Math.round(z / Z)) || [];
}
/** Kleinster Abstand (cm) je Koerperteil zur Flaeche darunter (Boden oder feststehendes Geraet), negativ = steckt darin. Zaehlt nur Flaechen bis 6 cm ueber der Ecke */
function abstaende(e, n, T) {
  const f = flaechen(e.teile.slice(0, 1)), je = {};
  for (let i = 0; i < n; i++) {
    const x = e.V[i * 6], y = e.V[i * 6 + 1], z = e.V[i * 6 + 2]; let h = 0;
    for (const [q, oben] of f(x, z)) if (oben && q < y + 0.06 && q > h) h = q;
    if (y - h < (je[T[i]] ?? 9)) je[T[i]] = y - h;
  }
  return je;
}
/** Offene Kanten des Netzes, die keine Nachbarn haben und weiter als eps von allen anderen Dreiecken weg liegen */
export function loecher(netz, eps = 0.004) {
  const S = netz.stride, kante = new Map(), I = netz.I, V = netz.V, n = V.length / S, P = (i) => [V[i * S], V[i * S + 1], V[i * S + 2]];
  for (let t = 0; t < I.length; t += 3) for (let q = 0; q < 3; q++) { const a = I[t + q], b = I[t + (q + 1) % 3], k = Math.min(a, b) * n + Math.max(a, b); kante.set(k, (kante.get(k) || 0) + 1); }
  const rand = new Set(); for (const [k, z] of kante) if (z === 1) { const b = k % n, a = (k - b) / n; rand.add(a); rand.add(b); }
  // Randecke ist gedeckt, wenn nah an ihr eine Ecke eines anderen Teilnetzes liegt
  const eltern = new Int32Array(n).map((_, i) => i), wurzel = (i) => { while (eltern[i] !== i) i = eltern[i] = eltern[eltern[i]]; return i; };
  for (let t = 0; t < I.length; t += 3) { eltern[wurzel(I[t])] = wurzel(I[t + 1]); eltern[wurzel(I[t + 1])] = wurzel(I[t + 2]); }
  const zelle = 0.012, gitter = new Map(), key = (p) => p.map((v) => Math.floor(v / zelle)).join();
  for (let i = 0; i < n; i++) { const k = key(P(i)); if (!gitter.has(k)) gitter.set(k, []); gitter.get(k).push(i); }
  const offen = [];
  for (const i of rand) {
    const p = P(i), w = wurzel(i), z = p.map((v) => Math.floor(v / zelle)); if (Math.abs(p[0]) < 1e-6) { /* Koerpermitte: beide Haelften teilen den Rand */ }
    let d = 1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of gitter.get([z[0] + a, z[1] + b, z[2] + c].join()) || []) if (wurzel(j) !== w) d = Math.min(d, Math.hypot(...P(j).map((v, q) => v - p[q])));
    if (d > eps + 0.004 && Math.abs(p[0]) > 1e-6) offen.push(p);
  }
  return offen;
}
export async function kontakt(dateien, { art = 'm', n = 5 } = {}) {
  const aus = {};
  for (const d of dateien) {
    try {
      const U = await lade(d), q = await ecken(d, art, Array.from({ length: n }, (_, i) => U.DAUER * i / n)), ab = {};
      q.aus.forEach((e, i) => { for (const [s, v] of Object.entries(abstaende(e, q.n, q.T))) (ab[s] ??= Array(n).fill(99))[i] = Math.round(v * 1000) / 10; });
      aus[d] = { ab };
    } catch (e) { aus[d] = { fehler: e.message }; }
  }
  return aus;
}
/** Zahl offener Kanten im echten Netz je Uebung, nur wo es welche gibt. Langsam (rund eine halbe Sekunde je Uebung) */
export async function offen(dateien, { art = 'm', kerne = Math.min(8, Math.max(2, (navigator.hardwareConcurrency || 4) - 2)), fertig = {} } = {}) {
  const l = [...dateien];
  await Promise.all(Array.from({ length: kerne }, async () => {
    const k = new Worker(new URL('../figure/worker.js', import.meta.url), { type: 'module' });
    for (let d; (d = l.shift());) try { fertig[d] = loecher(await netzVon(k, d, art)).length; } catch (e) { fertig[d] = e.message; }
    k.terminate();
  }));
  return Object.fromEntries(Object.entries(fertig).filter(([, v]) => v));
}
/** Kurzer Bericht aus kontakt(): Teile, die ueber dem Boden schweben (dauernd 0,5 bis 6 cm) oder tiefer als tief cm einsinken */
export const bericht = (E, tief = 1.6) => Object.entries(E).map(([d, r]) => {
  if (r.fehler) return `${d}: ${r.fehler}`;
  const p = Object.entries(r.ab).map(([s, v]) => [s, Math.min(...v), Math.max(...v)]).filter(([, a, b]) => a < -tief || (b < 6 && a > 0.5)).map(([s, a, b]) => `${s} ${a}${b - a > 0.4 ? `..${b}` : ''}`);
  return p.length ? `${d.split('/').pop()}: ${p.join(', ')}` : '';
}).filter(Boolean).join('\n');
/** Abstand (cm) der Koerperteile zum Geraet in Richtung der Koerperoberflaeche, auch zu Lehnen, Rollen und Stangen. Negativ = steckt darin.
 *  Liefert je Augenblick { 'Koerperteil>fest' oder 'Koerperteil>Nummer des beweglichen Teils': cm }. teile: welche Koerperteile, weit: bis dahin (m) */
export async function naehe(datei, { art = 'm', zeiten = [0], teile = /./, weit = 0.07 } = {}) {
  const Z = 0.012, q = await ecken(datei, art, zeiten), key = (a, b, c) => (a + 500) * 1048576 + (b + 500) * 1024 + c + 500;
  return q.aus.map((e) => {
    const je = {};
    e.teile.forEach(({ P, I }, nr) => {
      const g = new Map(), rein = (p) => { const k = key(...p.map((v) => Math.floor(v / Z))); if (!g.has(k)) g.set(k, p); };
      for (let t = 0; t < I.length; t += 3) {
        const [a, b, c] = [0, 1, 2].map((s) => [P[I[t + s] * 3], P[I[t + s] * 3 + 1], P[I[t + s] * 3 + 2]]), l = Math.max(Math.hypot(...a.map((v, i) => v - b[i])), Math.hypot(...b.map((v, i) => v - c[i])), Math.hypot(...a.map((v, i) => v - c[i]))), n = Math.max(1, Math.ceil(l / (Z * 0.9)));
        for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) rein(a.map((v, s) => v + (b[s] - v) * i / n + (c[s] - v) * j / n));
      }
      const name = nr ? nr - 1 : 'fest';
      for (let i = 0; i < q.n; i += 3) {
        if (!teile.test(q.T[i])) continue;
        const v = e.V.subarray(i * 6, i * 6 + 6), k = `${q.T[i]}>${name}`, l = Math.hypot(v[3], v[4], v[5]) || 1;
        for (let d = -0.05; d < Math.min(weit, je[k] ?? 9); d += Z) { // den Strahl entlang der Normale abgehen
          const p = g.get(key(...[0, 1, 2].map((s) => Math.floor((v[s] + v[3 + s] / l * d) / Z)))); if (!p) continue;
          const w = ((p[0] - v[0]) * v[3] + (p[1] - v[1]) * v[4] + (p[2] - v[2]) * v[5]) / l; if (w < (je[k] ?? 9)) je[k] = w; break;
        }
      }
    });
    return Object.fromEntries(Object.entries(je).map(([k, v]) => [k, Math.round(v * 1000) / 10]));
  });
}
/** Laeuft ein Band oder Seil durch den Koerper? Tastet die gestreckten Stuecke (strecke()) alle 8 mm ab und nennt je Stueck den kleinsten Abstand (cm) seiner
 *  Oberflaeche zur Haut mit Koerperteil und Augenblick, negativ = steckt darin. dick: Radius, ohne: Koerperteile, die es umschliessen (Haende) */
export async function strang(datei, { art = 'm', anteile = [0, 0.12, 0.25, 0.36, 0.46, 0.6, 0.75, 0.88], dick = 0.0085, ohne = /^hand/, ab = -0.6 } = {}) {
  const U = await lade(datei), q = await ecken(datei, art, anteile.map((a) => a * U.DAUER)), Z = 0.03, je = {};
  q.aus.forEach((e, nr) => {
    const g = new Map(), key = (a, b, c) => (a + 500) * 1048576 + (b + 500) * 1024 + c + 500;
    for (let i = 0; i < q.n; i++) { if (ohne.test(q.T[i])) continue; const k = key(...[0, 1, 2].map((s) => Math.floor(e.V[i * 6 + s] / Z))); if (!g.has(k)) g.set(k, []); g.get(k).push(i); }
    U.bewegt(U.ablauf(e.t).k).forEach((m, teil) => {
      const l = Math.hypot(m[4], m[5], m[6]); if (Math.abs(Math.hypot(m[0], m[1], m[2]) - 1) > 0.01 || Math.abs(l - 1) < 1e-6) return;
      for (let s = 0, n = Math.max(1, Math.ceil(l / 0.008)); s <= n; s++) {
        const p = [0, 1, 2].map((i) => m[12 + i] + m[4 + i] * s / n), z = p.map((v) => Math.floor(v / Z)); let d = 0.045, b = -1;
        for (let a = -2; a < 3; a++) for (let c = -2; c < 3; c++) for (let f = -2; f < 3; f++) for (const i of g.get(key(z[0] + a, z[1] + c, z[2] + f)) || []) { const w = Math.hypot(e.V[i * 6] - p[0], e.V[i * 6 + 1] - p[1], e.V[i * 6 + 2] - p[2]); if (w < d) { d = w; b = i; } }
        if (b < 0) continue;
        const N = [3, 4, 5].map((i) => e.V[b * 6 + i]), h = N[0] * (p[0] - e.V[b * 6]) + N[1] * (p[1] - e.V[b * 6 + 1]) + N[2] * (p[2] - e.V[b * 6 + 2]) < 0 ? -d : d, cm = Math.round((h - dick) * 1000) / 10;
        if (cm < (je[teil]?.[0] ?? ab)) je[teil] = [cm, q.T[b], `t${nr}`, `${Math.round(s / n * 100)} %`];
      }
    });
  });
  return Object.entries(je).map(([t, v]) => `${t}: ${v.join(' ')}`).join(' | ');
}
