// Ladebildschirm: Das Faultier stemmt eine Hantel, das SC-Logo erscheint, und vor dem Satz zur
// Datensicherheit rastet ein Schloss ein. Alles laeuft gleichzeitig, damit es nach gut einer Sekunde vorbei ist
// (Nutzerwunsch: nacheinander war es auf Dauer zu lang).
//
// Klassisches Skript ganz oben im body, damit es schon laeuft, waehrend die Module noch laden. Darum steht der
// Satz hier in beiden Sprachen und nicht in js/i18n/en.js.
// - Nur beim echten Neustart, nicht beim Neuladen (sessionStorage) und nicht, wenn ein Workout laeuft
//   (localStorage, setzt app.js).
// - Antippen oder eine Taste ueberspringt ihn. Er wartet, bis die App dahinter etwas zeigt, hoechstens MAX.
// - window.splashDone: Promise, erfuellt sich, wenn er weg ist (oder nie da war).
(function () {
  window.splashDone = Promise.resolve();
  try {
    const seen = sessionStorage.getItem('training-splash');
    sessionStorage.setItem('training-splash', '1');
    if (seen || localStorage.getItem('training-running')) return;
  } catch (e) { return; /* privat-Modus: lieber ohne */ }

  const DAUER = 1.15, MAX = 8000, FADE = 220;
  const TEMPO = 1.6; // so viel schneller als frueher stemmt das Faultier
  const W = 375, H = 812;

  // Sprache wie in lib/i18n.js (resolveLang)
  let lang = 'system';
  try { lang = localStorage.getItem('training-lang') || lang; } catch (e) { /* egal */ }
  if (lang !== 'de' && lang !== 'en') {
    lang = (navigator.languages && navigator.languages.length ? [...navigator.languages] : [navigator.language || 'de'])
      .map((l) => String(l).slice(0, 2).toLowerCase()).find((l) => l === 'de' || l === 'en') || 'en';
  }
  const SATZ = lang === 'en' ? 'Your data stays on this device.' : 'Deine Daten bleiben auf diesem Gerät.';

  // Farben aus app.css, damit eine eigene Hauptfarbe (lib/skin.js) auch hier gilt
  const css = getComputedStyle(document.documentElement), tok = (n, d) => css.getPropertyValue(n).trim() || d;
  const OR = tok('--gym', '#FF7A2E');
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  const TH = { dark, fg: tok('--text', '#15110E'), acc: tok('--accent', OR), steel: dark ? '#D9D2CA' : '#15110E' };
  const tint = (hex, k) => { // k > 0 heller, k < 0 dunkler
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), to = k > 0 ? 255 : 0;
    return `rgb(${c.map((v) => Math.round(v + (to - v) * Math.abs(k))).join(' ')})`;
  };
  const C = { fur:'#57473A', furD:'#44362D', furL:'#6D5A4A', mask:'#F6EFE6', patch:'#694A35', ink:'#25190F', claw:'#F3E8D6' };
  const r = n => Math.round(n * 100) / 100;
  const cl = x => Math.max(0, Math.min(1, x));
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const out = x => 1 - (1 - x) ** 3;
  const io = x => x * x * (3 - 2 * x);
  const back = x => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; // federt leicht ueber das Ziel
  const mix = (a, b, k) => a + (b - a) * k;
  const g = (x, y, k, inner, more = '') => `<g transform="translate(${r(x)} ${r(y)}) scale(${r(k)}) ${more}">${inner}</g>`;
  const fade = (o, inner) => `<g opacity="${r(o)}">${inner}</g>`;

  // ---- Faultier (Formen aus js/components/sloth.js, Farben „Glut“) ----
  const limb = d => `<path d="${d}" fill="none" stroke="${C.furD}" stroke-width="8.6" stroke-linecap="round"/>`;
  const claw = (x, y, dx, dy) => `<path d="M${r(x)} ${r(y)} q${r(dx*.2+dy*.25)} ${r(dy*.55)} ${dx} ${dy}" fill="none" stroke="${C.claw}" stroke-width="1.5" stroke-linecap="round"/>`;
  const hand = (x, y, s) => `<circle cx="${r(x)}" cy="${r(y)}" r="4.9" fill="${C.furD}"/>` + [-2.6, 0, 2.6].map(o => claw(x + o, y - 3 - (o ? 0 : .6), -s * .4, o ? 4.2 : 4.6)).join('');
  const eye = (kind, x) => kind === 'open' ? `<circle cx="${x}" cy="1.1" r="2.6" fill="${C.ink}"/><circle cx="${x-.85}" cy=".2" r=".95" fill="#fff"/>`
    : kind === 'shut' ? `<path d="M${x-3} 1.2 Q${x} 3.9 ${x+3} 1.2" fill="none" stroke="${C.mask}" stroke-width="1.6" stroke-linecap="round"/>`
    : `<path d="M${x-3} 2.4 Q${x} -1.6 ${x+3} 2.4" fill="none" stroke="${C.mask}" stroke-width="1.6" stroke-linecap="round"/>`;
  const MOUTH = {
    smile: `<path d="M-3 9.9 Q0 12.5 3 9.9" fill="none" stroke="${C.ink}" stroke-width="1.25" stroke-linecap="round"/>`,
    calm: `<path d="M-2.3 10.8 Q0 10 2.3 10.8" fill="none" stroke="${C.ink}" stroke-width="1.25" stroke-linecap="round"/>`,
    open: `<path d="M-3.4 9.3 Q0 10 3.4 9.3 Q2.7 13.8 0 13.8 Q-2.7 13.8 -3.4 9.3 Z" fill="${C.ink}"/><path d="M-1.7 12.7 Q0 11.5 1.7 12.7 Q.9 13.7 0 13.7 Q-.9 13.7 -1.7 12.7 Z" fill="#E47C73"/>` };
  const head = (y, rot, e, m) => `<g transform="translate(0 ${r(y)}) rotate(${r(rot)})">
  <path d="M-5.2 -16.2 Q-4.6 -22.6 -1.2 -19 Q.6 -24.2 3.4 -18.6 Q6.8 -21.4 5.8 -15.8 Z" fill="${C.fur}"/><ellipse rx="21" ry="18.6" fill="${C.fur}"/>
  <path d="M0 -7.2 C8.6 -11.6 17.6 -7.6 17.4 1.6 C17.2 10.4 9.4 15.6 0 15.6 C-9.4 15.6 -17.2 10.4 -17.4 1.6 C-17.6 -7.6 -8.6 -11.6 0 -7.2 Z" fill="${C.mask}"/>
  <path d="M-15.4 -12.6 Q0 -17.4 15.4 -12.6 L19.2 -7.4 Q0 -12.8 -19.2 -7.4 Z" fill="${OR}"/>
  <ellipse cx="-8.6" cy="2" rx="6.6" ry="4" transform="rotate(-24 -8.6 2)" fill="${C.patch}"/><ellipse cx="8.6" cy="2" rx="6.6" ry="4" transform="rotate(24 8.6 2)" fill="${C.patch}"/>
  <ellipse cy="6.4" rx="3.4" ry="2.3" fill="${C.ink}"/>${eye(e, -7.6)}${eye(e, 7.6)}${MOUTH[m]}
  <ellipse cx="-12.6" cy="8" rx="2.8" ry="1.6" fill="${OR}" opacity=".55"/><ellipse cx="12.6" cy="8" rx="2.8" ry="1.6" fill="${OR}" opacity=".55"/></g>`;
  const belly = (y, rx, ry) => `<ellipse cy="${r(y)}" rx="${rx}" ry="${ry}" fill="${C.fur}"/><ellipse cy="${r(y+ry*.2)}" rx="${r(rx*.6)}" ry="${r(ry*.62)}" fill="${C.furL}"/>`;

  // ---- SC-Logo „Fase“ (design/logo-sprint.js), 100 x 100; run = Laenge der Tempo-Striche ----
  const poly = (pts, col, cut, c) => { const o = [];
    pts.forEach(([x, y], i) => { if (!cut.includes(i)) return o.push([x, y]);
      const [px, py] = pts[i-1], [nx, ny] = pts[i+1], a = Math.hypot(x-px, y-py), b = Math.hypot(nx-x, ny-y);
      o.push([x-(x-px)/a*c, y-(y-py)/a*c], [x+(nx-x)/b*c, y+(ny-y)/b*c]); });
    return `<path d="M${o.map(p => p.map(r).join(' ')).join('L')}" fill="none" stroke="${col}" stroke-width="10.5" stroke-miterlimit="4"/>`; };
  const sc = (fg, line, run = 1) => `<g transform="translate(50 50) skewX(-14) translate(-50 -50)">`
    + poly([[45,40.25],[45,31],[31,31],[31,50],[45,50],[45,69],[31,69],[31,59.75]], fg, [1,2,5,6], 5)
    + poly([[83.25,31],[61,31],[61,69],[83.25,69]], fg, [1,2], 5)
    + [[37.5,7,21],[50,2,21],[62.5,9,18]].map(([y,a,b]) => `<path d="M${r(b-(b-a)*run)} ${y} H${b}" stroke="${line}" stroke-width="4.5"/>`).join('') + '</g>';
  const logo = (cx, cy, size, fg, line, run) => g(cx - size * .46, cy - size / 2, size / 100, sc(fg, line, run));

  // ---- Satz mit Schloss: erst offen, dann faellt der Buegel und rastet ein (ab a + .5) ----
  const cx2 = document.createElement('canvas').getContext('2d'); cx2.font = '600 16px ' + getComputedStyle(document.body).fontFamily;
  const breite = s => cx2.measureText(s).width;
  const say = (t, a, text, th) => {
    const o = io(seg(t, a, a + .18)), y = 716 + (1 - out(seg(t, a, a + .25))) * 12;
    const k = a + .64, shut = seg(t, k - .15, k) ** 2, s = Math.max(0, t - k), hit = t > k ? Math.exp(-7 * s) : 0;
    const lift = 5.5 * (1 - shut), sq = hit * Math.cos(24 * s) * .13, sweep = seg(t, k + .05, k + .5), ring = seg(t, k, k + .4);
    const lw = 29, gap = 11, x = W/2 - (breite(text) + lw + gap) / 2;
    const lock = `<path d="M-5.6 2 V${r(-4.6-lift)} a5.6 5.6 0 0 1 11.2 0 V${r(mix(-5.6, 2, shut))}" fill="none" stroke="${th.steel}" stroke-width="2.7" stroke-linecap="round"/>
      <rect x="-9" y="-1" width="18" height="14.5" rx="4" fill="url(#spl-lk)"/><circle cy="5" r="1.9" fill="#15110E"/><path d="M0 5 V9" stroke="#15110E" stroke-width="1.8" stroke-linecap="round"/>
      <g clip-path="url(#spl-lc)"><path d="M${r(-22+sweep*42)} -2 h4 l-5 17 h-4 Z" fill="#fff" opacity="${r(.6*Math.sin(Math.PI*sweep))}"/></g>`;
    return fade(o, `<g transform="translate(${r(x + lw/2)} ${r(y - 5)})">`
      + (ring > 0 && ring < 1 ? `<circle r="${r(mix(14, 32, out(ring)))}" fill="none" stroke="${OR}" stroke-width="${r(2.5*(1-ring))}" opacity="${r(1-ring)}"/>` : '')
      + `<g transform="translate(0 ${r(13 + hit*1.5)}) scale(${r(1.6*(1+sq))} ${r(1.6*(1-sq))}) translate(0 -13.5)">${lock}</g></g>`
      + `<text x="${r(x + lw + gap)}" y="${r(y)}" font-size="16" font-weight="600" fill="${th.fg}">${text}</text>`);
  };
  const glow = (y, rad, o) => `<ellipse cx="${W/2}" cy="${y}" rx="${r(rad)}" ry="${r(rad*1.05)}" fill="url(#spl-gl)" opacity="${r(o)}"/>`;
  const rr = (x, y, w, h, f) => `<rect x="${r(x)}" y="${r(y)}" width="${w}" height="${h}" rx="${r(Math.min(w,h)/2.4)}" fill="${f}"/>`;

  // ---- Stemmen: in die Knie (dip), aus den Fuessen druecken (tip = Zehenspitzen), dann strecken die Arme (up) ----
  function stemmen(zeit, th) {
    const t = zeit * TEMPO;
    const dip = io(seg(t, .12, .42)) * (1 - io(seg(t, .42, .6)));
    const tip = io(seg(t, .46, .68)) * (1 - io(seg(t, .98, 1.22)));
    const e = seg(t, .54, 1.02), up = e < 1 ? mix(io(e), back(e), e) : 1;
    const by0 = dip * 6 - tip * 6;                         // Rumpf: tief, dann hoch
    const sq = dip * .09 - tip * .05;                      // gestaucht / gestreckt
    const bar = mix(55, 0, up) + by0, hx = 15.5, tremble = Math.sin(t * 75) * .35 * seg(t, .6, .7) * (1 - seg(t, .9, 1));
    // Ellbogen: erst unten aussen vor dem Bauch, dann seitlich am Kopf vorbei nach oben
    const arm = s => limb(`M${s*12} ${r(50+by0)} C${r(s*mix(25,26,up))} ${r(mix(60,40,up)+by0)} ${r(s*mix(27,22,up))} ${r(mix(74,14,up)+by0)} ${s*hx} ${r(bar+3)}`);
    const [plate, plate2, rod] = th.dark ? ['#FFFFFF','#D4D4D4','#8E8E8E'] : ['#15110E','#4A413A','#8B8178'];
    const iron = `<g transform="translate(${r(tremble)} 0)">` + rr(-40, bar+.3, 80, 3.4, rod) + [-1,1].map(s => rr(s*27-3.2, bar-9, 6.4, 22, plate) + rr(s*33.6-2.6, bar-5.5, 5.2, 15, plate2) + rr(s*22.4-1.2, bar-1.6, 2.4, 7.2, rod)).join('') + '</g>';
    // Fuesse: bleiben auf dem Boden (y = 86), auf Zehenspitzen schmaler und hoeher
    const fy = 4.8 + 3.4 * tip - dip * .5, fx = 7.4 - 1.5 * tip + dip * .8;
    const feet = [-1,1].map(s => `<ellipse cx="${s*10}" cy="${r(86-fy)}" rx="${r(fx)}" ry="${r(fy)}" fill="${C.furD}"/>` + claw(s*(14.4-tip), 81, s*1.4, 3) + claw(s*(11.4-tip*.6), 82.4, s*.6, 3)).join('');
    const trunk = `<g transform="translate(0 ${r(81+by0)}) scale(${r(1+sq)} ${r(1-sq)}) translate(0 -81)">${belly(62, 17, 19)}</g>`;
    const top = t > 1.02;
    const hd = head(30 + by0 + dip * 1.5, 0, top ? 'happy' : t < .2 ? 'open' : 'shut', top ? 'open' : t < .2 ? 'smile' : 'calm');
    const front = 1 - seg(up, .82, 1);                     // Arme liegen beim Hochdruecken vorn, oben hinter dem Kopf
    const shadow = `<ellipse cy="86.5" rx="${r(24 + dip*3 - tip*4)}" ry="2.2" fill="#000" opacity="${th.dark ? .5 : .16}"/>`;
    const flare = out(seg(t, .95, 1.2)), settle = io(seg(t, 1.2, 1.8)), lg = back(seg(zeit, 0, .5));
    return glow(330, mix(130, 215, flare), mix(.25, 1, flare) - settle * .25)
      + g(W/2, 200, 3, shadow + (front < 1 ? iron : '') + arm(-1) + arm(1) + feet + trunk + hd
        + (front > 0 ? iron + fade(front, arm(-1) + arm(1)) : '') + hand(-hx, bar+1.4, -1) + hand(hx, bar+1.4, 1))
      + fade(seg(zeit, 0, .15), logo(W/2, 560, 170 * mix(.7, 1, lg), th.fg, th.acc, out(seg(zeit, .1, .64))))
      + say(zeit, 0, SATZ, th);
  }

  const DEF = `<defs><radialGradient id="spl-gl"><stop offset="0" stop-color="${tint(OR, .4)}" stop-opacity=".6"/><stop offset=".45" stop-color="${OR}" stop-opacity=".3"/><stop offset="1" stop-color="${OR}" stop-opacity="0"/></radialGradient>
    <linearGradient id="spl-lk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tint(OR, .2)}"/><stop offset="1" stop-color="${tint(OR, -.06)}"/></linearGradient>
    <clipPath id="spl-lc"><rect x="-9" y="-1" width="18" height="14.5" rx="4"/></clipPath></defs>`;

  // ---- Zeigen, abspielen, ausblenden ----
  const box = document.createElement('div');
  box.className = 'splash';
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', `SlothyCoach. ${SATZ}`);
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${DEF}<g></g></svg>`;
  const stage = box.querySelector('svg > g');
  const paint = (t) => { stage.innerHTML = stemmen(t, TH); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  paint(still ? DAUER : 0);
  document.body.append(box);
  document.documentElement.classList.add('splashing'); // haelt die Animationen der Seite dahinter an (app.css)

  let gone, over = false;
  window.splashDone = new Promise((ok) => { gone = ok; });
  const end = () => {
    if (over) return;
    over = true;
    clearTimeout(guard);
    removeEventListener('keydown', end);
    box.classList.add('out');
    document.documentElement.classList.remove('splashing');
    setTimeout(() => { box.remove(); gone(); }, FADE);
  };
  const guard = setTimeout(end, MAX);
  box.addEventListener('click', end);
  addEventListener('keydown', end);

  // Eigene Uhr: Stockt das Laden, springt die Bewegung nicht, sondern laeuft an derselben Stelle weiter
  let t = 0, last = 0;
  const tick = (now) => {
    if (over) return;
    if (last) t += Math.min(.05, (now - last) / 1000);
    last = now;
    if (!still && t <= DAUER + .05) paint(Math.min(t, DAUER));
    if (t >= DAUER && document.getElementById('view').childElementCount) return end();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
