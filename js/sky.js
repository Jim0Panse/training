// Hintergrund nach der Tageszeit (Einstellungen › Darstellung und Sprache): der Himmel hinter den Kacheln, wie er gerade draussen ist.
//
// Damit er natuerlich wirkt, haengen die Farben nicht an festen Uhrzeiten, sondern an der Hoehe der Sonne: Im Winter ist
// es um 17 Uhr dunkel, im Juni steht die Sonne da noch hoch. Datum und Uhrzeit kennt das Geraet; den Ort schaetzt PLACES
// aus der Zeitzone, denn nach dem Standort fragt die App nie. Auf ein paar Minuten genau reicht das.
// - KEYS: Farben je Sonnenhoehe in Grad, dazwischen wird gemischt. Morgens ist das Licht zarter und rosa, abends satter
//   und roetlich, darum gibt es rund um den Horizont beide Reihen.
// - Der Schein sitzt da, wo die Sonne steht: Er geht links auf, zieht ueber den Bildschirm und geht rechts unter (suedlich
//   des Aequators umgekehrt). Unter dem Horizont bleibt er als breites Daemmerlicht am unteren Rand.
// - Hell bleibt auch nachts hell und Dunkel auch mittags dunkel: Nur Farbton und Licht wandern, die Schrift bleibt lesbar.
// - Hell ist immer etwas waermer als der echte Himmel, wie mit einem Blaulichtfilter (WARM). Zum Abend hin und nachts wird er
//   staerker (warmth), wie Night Shift am iPhone; morgens klingt er mit der aufgehenden Sonne ab.
// - Nachts im dunklen Modus kommen ein paar schwache Sterne dazu.
// - Die Hauptfarbe geht mit (ACCENT): so, wie die Sonne gerade leuchtet, in der Daemmerung rosa, nachts violett. Die
//   gewaehlte Hauptfarbe ruht so lange (lib/skin.js, accent()).
// - Mit tone (Schalter „Hauptfarbe im Ton der Tageszeit“) bleibt es die gewaehlte Farbe, nur ihr Ton wandert (TONE): mittags heller und
//   goldener, abends tiefer und roetlicher, nachts gedaempft. Die Flamme der Streak geht mit (lib/look.js), bleibt
//   abends aber hell (flameAt), solange die Streak laeuft.
//
// Klassisches Skript nach boot.js, damit der Himmel schon beim ersten Zeichnen stimmt. An oder aus steht in der Kopie der
// Einstellungen (training-look, lib/look.js); fehlt sie noch, gilt die Vorgabe: beides an. Hier entstehen nur CSS-Variablen; app.css setzt sie ein (html[data-sky]).
// Die Farben zur Hauptfarbe rechnet tint.js aus, das davor geladen wird.
(function () {
  var root = document.documentElement, RAD = Math.PI / 180;

  // ---------- Wo steht die Sonne? ----------
  // Breite und Laenge zur Zeitzone. Ohne Eintrag: Laenge aus dem Zeitunterschied, Breite 45 Grad
  var PLACES = {
    'Europe/Berlin': [51, 10], 'Europe/Busingen': [47.7, 8.7], 'Europe/Vienna': [47.8, 14.5], 'Europe/Zurich': [47, 8], 'Europe/Luxembourg': [49.6, 6.1],
    'Europe/Paris': [47, 2.5], 'Europe/Brussels': [50.8, 4.4], 'Europe/Amsterdam': [52.3, 5], 'Europe/Copenhagen': [55.7, 11], 'Europe/Oslo': [60, 10],
    'Europe/Stockholm': [59.3, 16], 'Europe/Helsinki': [61, 25], 'Europe/Warsaw': [52, 19.5], 'Europe/Prague': [50, 15], 'Europe/Budapest': [47.3, 19.3],
    'Europe/Rome': [42.5, 12.5], 'Europe/Madrid': [40.3, -3.7], 'Atlantic/Canary': [28.2, -15.6], 'Europe/Lisbon': [39, -8.5], 'Europe/London': [52.5, -1.5],
    'Europe/Dublin': [53.3, -7.5], 'Europe/Athens': [38.5, 23.5], 'Europe/Istanbul': [40, 32],
    'America/New_York': [39, -78], 'America/Chicago': [38, -92], 'America/Denver': [40, -106], 'America/Phoenix': [33.4, -112], 'America/Los_Angeles': [37, -120],
    'America/Toronto': [44.5, -78], 'America/Sao_Paulo': [-22, -46], 'Asia/Dubai': [25, 55], 'Asia/Kolkata': [22, 79], 'Asia/Bangkok': [14, 101],
    'Asia/Singapore': [1.3, 103.8], 'Asia/Shanghai': [32, 115], 'Asia/Tokyo': [36, 138], 'Australia/Sydney': [-33, 150], 'Pacific/Auckland': [-39, 175],
  };
  function place() {
    var zone = '';
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* egal */ }
    if (PLACES[zone]) return PLACES[zone];
    var y = new Date().getFullYear(), jan = new Date(y, 0, 1).getTimezoneOffset(), jul = new Date(y, 6, 1).getTimezoneOffset();
    return [jan < jul ? -35 : 45, -Math.max(jan, jul) / 4]; // Sommerzeit im Januar gibt es nur auf der Suedhalbkugel
  }
  /** Hoehe der Sonne in Grad und Stundenwinkel (0 = Mittag, davor negativ) */
  function sun(date) {
    var p = place(), n = date.getTime() / 864e5 - 10957.5; // Tage seit dem 1.1.2000, 12 Uhr
    var g = (357.529 + 0.98560028 * n) * RAD, q = 280.459 + 0.98564736 * n;
    var L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD, e = 23.439 * RAD;
    var dec = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / RAD;
    var H = (18.697374558 + 24.06570982441908 * n) * 15 + p[1] - ra;
    H = ((H % 360) + 540) % 360 - 180;
    var lat = p[0] * RAD;
    return { alt: Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H * RAD)) / RAD, h: H, south: p[0] < 0 };
  }

  // ---------- Farben ----------
  // [Hoehe, oben, unten, Schein, Staerke des Scheins] fuer hell und dunkel
  var KEYS = {
    light: {
      am: [
        [-16, '#D2D5E3', '#E2DFE4', '#F4F3FF', .55], [-9, '#D0D6E9', '#E8DEE6', '#E9C9E2', .5], [-4, '#D6DCEC', '#F3DDD9', '#FFB4A6', .6], [1, '#DDE2EC', '#F8E2CF', '#FFB27C', .64],
        [8, '#DEE9F3', '#FAEBD8', '#FFCB90', .66], [20, '#D6E7F5', '#F7F1E6', '#FFE6B8', .7], [45, '#CBE2F6', '#F2F1EA', '#FFF6DA', .8],
      ],
      pm: [
        [-16, '#D2D5E3', '#E2DFE4', '#F4F3FF', .55], [-9, '#CFD2E7', '#EBDAE2', '#E3A9C4', .52], [-4, '#D8D7E8', '#F6D7CC', '#FA9A86', .52], [1, '#E2DEE4', '#FBE0C8', '#FF9C62', .54],
        [8, '#E3E7EF', '#FBE6CC', '#FFB368', .62], [20, '#DAE7F3', '#F8EFE0', '#FFDDA6', .68], [45, '#CBE2F6', '#F2F1EA', '#FFF6DA', .8],
      ],
    },
    dark: {
      am: [
        [-16, '#080B14', '#0D0E15', '#8FA2D8', .1], [-9, '#0B1020', '#1A1522', '#7E6BB8', .2], [-4, '#101728', '#27191E', '#D0716A', .25], [1, '#141B2A', '#2A1C17', '#F08A52', .25],
        [8, '#15202D', '#251D16', '#FFB066', .2], [20, '#15232F', '#1C1C1A', '#FFD79A', .14], [45, '#152735', '#17201F', '#D9ECF7', .11],
      ],
      pm: [
        [-16, '#080B14', '#0D0E15', '#8FA2D8', .1], [-9, '#0D0E20', '#1F131F', '#9A5C9E', .22], [-4, '#141427', '#2D171A', '#DC5F54', .27], [1, '#181826', '#2C1A13', '#F57A3A', .26],
        [8, '#181F2A', '#291D13', '#FFA04E', .2], [20, '#16232E', '#1E1C19', '#FFCE8A', .14], [45, '#152735', '#17201F', '#D9ECF7', .11],
      ],
    },
  };
  // Hauptfarbe je Sonnenhoehe. Blau und Gruen kommen nicht vor: Gruen heisst erledigt, Blau waere abends zu kalt
  var ACCENT = {
    am: [[-16, '#9A78E8'], [-9, '#B56BD6'], [-4, '#E2659C'], [1, '#F26A62'], [8, '#FB8440'], [20, '#F9992E'], [45, '#F2AE24']],
    pm: [[-16, '#9A78E8'], [-9, '#C060C4'], [-4, '#E5537F'], [1, '#F2543F'], [8, '#FC7030'], [20, '#FA8F2C'], [45, '#F2AE24']],
  };
  // Ton der gewaehlten Hauptfarbe je Sonnenhoehe: [Hoehe, Weg (-1 zum Gold, 1 zum Rot), heller oder dunkler, Buntheit], shade() in tint.js
  var TONE = {
    am: [[-16, .4, -.11, .8], [-9, .55, -.095, .82], [-4, .7, -.055, .93], [1, .65, -.015, 1], [8, .05, .01, 1], [20, -.75, .035, 1], [45, -1, .055, 1]],
    pm: [[-16, .4, -.11, .8], [-9, .75, -.095, .88], [-4, 1, -.065, .98], [1, 1, -.04, 1], [8, .45, 0, 1], [20, -.65, .03, 1], [45, -1, .055, 1]],
  };
  var rgb = window.tint.toRGB, mix = window.tint.mix;
  // Hell: so viel von diesem Cremeton kommt in Himmel und Schein, [am Tag, abends und nachts]. Die Kacheln waermt app.css
  // (html[data-sky]) mit --sky-warm. Violett wirkt kalt, darum rueckt nachts auch die Hauptfarbe ein Stueck ins Rote
  var WARM = [[251, 230, 200], [252, 214, 168]], WARM_SKY = [.36, .6], WARM_GLOW = [.2, .5], WARM_ACCENT = [[228, 104, 92], .38];
  var lum = function (c) { return c[0] * .3 + c[1] * .59 + c[2] * .11; };
  var css = function (c, a) { return 'rgba(' + c.map(Math.round).join(',') + ',' + (a == null ? 1 : a.toFixed(3)) + ')'; };
  /** Zwischen welchen Stuetzstellen steht die Sonne? */
  function between(keys, alt) {
    var i = 0;
    while (i < keys.length - 2 && alt > keys[i + 1][0]) i++;
    var a = keys[i], b = keys[i + 1], t = Math.max(0, Math.min(1, (alt - a[0]) / (b[0] - a[0])));
    return { a: a, b: b, t: t * t * (3 - 2 * t) }; // ohne Knick an den Stuetzstellen
  }
  // Um die Mittagszeit gehen Morgen- und Abendfarben ineinander ueber (im Winter steht die Sonne da noch tief)
  var noonOf = function (s) { return Math.max(0, Math.min(1, s.h / 50 + .5)); };
  var ease = function (t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  /** Wie weit ist es Abend? 0 = Tag, 1 = Daemmerung und Nacht. Abends beginnt es mit dem goldenen Licht, morgens endet es mit Sonnenaufgang */
  function warmth(s) {
    var am = ease((2 - s.alt) / 10), pm = ease((14 - s.alt) / 18);
    return am + (pm - am) * noonOf(s);
  }
  /** Die gewaehlte Hauptfarbe (Kopie in localStorage, lib/skin.js) */
  function chosen() {
    try { var v = localStorage.getItem('training-accent'); if (/^#[0-9A-F]{6}$/i.test(v || '')) return v; } catch (e) { /* egal */ }
    return '#FF7A2E';
  }
  /** Ton der Tageszeit: [Hoehe, Weg, heller oder dunkler, Buntheit] */
  function toneAt(s) {
    var part = function (keys) { var q = between(keys, s.alt); return mix(q.a, q.b, q.t); };
    return mix(part(TONE.am), part(TONE.pm), noonOf(s));
  }
  function accentAt(s, dark) {
    if (tone) {
      var v = toneAt(s);
      return window.tint.toHex(window.tint.shade(rgb(chosen()), v[1], v[2], v[3]));
    }
    var one = function (keys) { var k = between(keys, s.alt); return mix(rgb(k.a[1]), rgb(k.b[1]), k.t); };
    var c = mix(one(ACCENT.am), one(ACCENT.pm), noonOf(s));
    return window.tint.toHex(dark ? c : mix(c, WARM_ACCENT[0], WARM_ACCENT[1] * warmth(s)));
  }
  /**
   * Flamme der Streak, solange sie laeuft: tagsueber wie die Hauptfarbe. Abends und nachts wird sie nicht dunkler und matter
   * wie diese, sonst saehe sie traurig aus, und wandert nur halb so weit ins Rote, das so hell blass waere
   */
  function flameAt(s, dark) {
    var c = rgb(accentAt(s, dark)), e = warmth(s), v = tone && toneAt(s);
    if (v) c = window.tint.shade(rgb(chosen()), v[1] > 0 ? v[1] / 2 : v[1], Math.max(v[2], .02 * e), Math.max(v[3], 1));
    else if (e) c = window.tint.shade(c, 0, .04 * e, 1.1);
    return window.tint.toHex(dark ? mix(c, [255, 255, 255], .08) : c); // dunkel wie --gym in tint.js
  }
  function colours(keys, alt) {
    var k = between(keys, alt), a = k.a, b = k.b, t = k.t;
    return { top: mix(rgb(a[1]), rgb(b[1]), t), low: mix(rgb(a[2]), rgb(b[2]), t), glow: mix(rgb(a[3]), rgb(b[3]), t), k: a[4] + (b[4] - a[4]) * t };
  }
  var MOON = [78, 4, 95, 42]; // nachts wandert der Schein als Mondlicht nach oben
  // Sterne: [links %, oben %, Radius, Helligkeit]
  var STARS = [[7, 9, .8, .5], [16, 21, .6, .32], [23, 5, .7, .42], [31, 14, 1, .6], [38, 27, .6, .3], [46, 7, .6, .36], [52, 18, .8, .46], [61, 4, .7, .4], [66, 24, .6, .3],
    [73, 12, 1.1, .66], [81, 20, .7, .38], [88, 6, .6, .42], [94, 15, .8, .46], [11, 36, .6, .28], [44, 41, .7, .26], [70, 38, .6, .24], [91, 33, .7, .3], [27, 49, .6, .2], [84, 52, .6, .2]];

  /** Himmel in Zahlen: Farben als [r, g, b], sun = Mitte und Halbachsen des Scheins in % */
  function look(dark, s) {
    var set = KEYS[dark ? 'dark' : 'light'], am = colours(set.am, s.alt), pm = colours(set.pm, s.alt), noon = noonOf(s);
    var c = { top: mix(am.top, pm.top, noon), low: mix(am.low, pm.low, noon), glow: mix(am.glow, pm.glow, noon), k: am.k + (pm.k - am.k) * noon };
    if (!dark) {
      var e = warmth(s), to = mix(WARM[0], WARM[1], e), at = function (v) { return v[0] + (v[1] - v[0]) * e; };
      c = { top: mix(c.top, to, at(WARM_SKY)), low: mix(c.low, to, at(WARM_SKY)), glow: mix(c.glow, to, at(WARM_GLOW)), k: c.k };
    }
    var up = Math.max(0, s.alt);
    c.mid = mix(c.top, c.low, .42);
    c.side = Math.sin(s.h * RAD) * (s.south ? -1 : 1); // -1 = Sonne ganz links, 1 = ganz rechts
    c.night = Math.max(0, Math.min(1, (-s.alt - 7) / 8)); // 0 = Daemmerung, 1 = Nacht
    c.sun = [50 + 42 * c.side, 104 - 98 * (1 - Math.exp(-up / 17)), 92 + 46 * Math.exp(-up / 9), 40 + 8 * Math.exp(-up / 9)];
    return c;
  }

  function paint(dark, s) {
    var c = look(dark, s), night = c.night;
    var glow = function (at, k, size) {
      var one = function (m, a, z) {
        return 'radial-gradient(' + (size[0] * z).toFixed(1) + '% ' + (size[1] * z).toFixed(1) + '% at ' + at[0].toFixed(1) + '% ' + at[1].toFixed(1) + '%,'
          + ' color-mix(in srgb, ' + css(c.glow, c.k * k * a) + ' var(' + m + '), transparent), color-mix(in srgb, ' + css(c.glow, c.k * k * a * .34) + ' var(' + m + '), transparent) 42%, transparent 78%)';
      };
      return k < .02 ? [] : [one('--glow-m', 1, 1), one('--glow-x', .6, 1.22)]; // Staerke wie im Regler Farbschein (showGlow)
    };
    var stars = !dark || night < .02 ? [] : STARS.map(function (p) {
      return 'radial-gradient(circle at ' + p[0] + '% ' + p[1] + '%, ' + css([226, 232, 255], Math.min(1, p[3] * 1.4) * night) + ' ' + p[2] * .6 + 'px, transparent ' + (p[2] + .5) + 'px)';
    });
    return {
      top: css(c.top),
      worst: lum(c.top) < lum(c.low) === dark ? c.low : c.top, // wo Schrift in der Hauptfarbe am schwersten zu lesen ist
      bg: css(mix(c.top, c.low, .5)).replace(/rgba\((.*),1\)/, 'rgb($1)'),
      sky: [].concat(stars, glow(c.sun, 1 - night, c.sun.slice(2)), glow(MOON, night, MOON.slice(2)),
        ['linear-gradient(180deg, ' + css(c.top) + ', ' + css(c.mid) + ' 52%, ' + css(c.low) + ')']).join(', '),
    };
  }

  // ---------- Anwenden ----------
  var on = false, tone = false, accent = null /* { light, dark } */, peek = null, peekEnd = 0, last = null, fades = window.matchMedia && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function moment() {
    var d = new Date();
    if (peek != null) d.setHours(0, peek, 0, 0);
    return d;
  }
  /** Weich ueberblenden: Der alte Grund liegt kurz darueber und verblasst */
  function fade() {
    if (!fades || !document.body || document.visibilityState !== 'visible') return;
    var old = document.createElement('div');
    old.className = 'sky-old';
    old.style.background = getComputedStyle(document.body, '::before').background;
    document.body.append(old);
    old.addEventListener('animationend', function () { old.remove(); });
    setTimeout(function () { old.remove(); }, 2500);
  }
  function draw(soft) {
    if (soft) fade();
    if (!on) { accent = null; root.removeAttribute('data-sky'); return; }
    var s = sun(moment()), l = paint(false, s), d = paint(true, s);
    last = s;
    accent = { light: accentAt(s, false), dark: accentAt(s, true) };
    root.setAttribute('data-sky', accent.light + accent.dark); // am Wert merken die 3D-Figuren den Wechsel (exercise-figure.js)
    root.style.setProperty('--sky-warm', Math.round(warmth(s) * 100) + '%');
    var st = document.getElementById('sky-accent');
    if (!st) { st = document.createElement('style'); st.id = 'sky-accent'; document.head.append(st); }
    st.textContent = window.tint.css(accent.light, '[data-sky]', l.worst, d.worst, accent.dark)
      + ['light', 'dark'].map(function (m) { return '\nhtml:root[data-sky][data-theme="' + m + '"] { --flame: ' + flameAt(s, m === 'dark') + '; }'; }).join('');
    [['--sky-light', l.sky], ['--sky-light-bg', l.bg], ['--sky-light-top', l.top], ['--sky-dark', d.sky], ['--sky-dark-bg', d.bg], ['--sky-dark-top', d.top]].forEach(function (v) { root.style.setProperty(v[0], v[1]); });
  }
  function tick() {
    if (!on || document.visibilityState !== 'visible') return;
    if (peek != null) { if (Date.now() < peekEnd) return; peek = null; draw(true); return; }
    var s = sun(moment());
    if (last && Math.abs(s.alt - last.alt) < .05) return;
    draw(!last || Math.abs(s.alt - last.alt) > 1.5); // nach einer laengeren Pause ueberblenden, sonst unmerklich
  }
  window.sky = {
    /** Ein- oder ausschalten; soft blendet ueber. t: Die Hauptfarbe bleibt die gewaehlte, nur ihr Ton folgt der Tageszeit */
    set: function (v, soft, t) { v = !!v; t = !!t; if (v === on && t === tone) return; soft = soft && v !== on; on = v; tone = t; if (!v) peek = null; draw(soft); },
    /** Neu rechnen, nachdem eine andere Hauptfarbe gewaehlt wurde */
    refresh: function () { if (on && tone) draw(); },
    /** Gibt die Tageszeit die Hauptfarbe vor? Dann ruht die gewaehlte */
    leads: function () { return on && !tone; },
    /** Zum Ansehen eine andere Uhrzeit (Minuten seit Mitternacht), null = jetzt. Endet nach zwei Minuten von selbst */
    peek: function (min, soft) { peek = min; peekEnd = Date.now() + 12e4; draw(soft); },
    peeking: function () { return peek; },
    /** Hauptfarbe der Tageszeit im gezeigten Modus (#RRGGBB), null = ausgeschaltet */
    accent: function () { return accent && accent[root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light']; },
    /**
     * Himmel zu einer anderen Zeit fuer die Bilder zum Teilen (lib/share-image.js), null = ausgeschaltet. Die Hauptfarbe ist hier
     * die der Flamme: Auf einem Bild soll sie auch nachts leuchten
     */
    at: function (date, dark) {
      if (!on) return null;
      var s = sun(date), c = look(dark, s);
      c.alt = s.alt; c.accent = flameAt(s, dark); c.moon = MOON; c.stars = STARS;
      return c;
    },
  };
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem('training-look')) || {}; } catch (e) { /* privat-Modus */ }
  window.sky.set(saved.sky !== false, false, saved.tone !== false);
  setInterval(tick, 20000);
  document.addEventListener('visibilitychange', tick);
})();
