// Aus einer Hauptfarbe alle abgeleiteten Farben fuer hell und dunkel rechnen (Schrift, Stufen, Schein …).
//
// Klassisches Skript vor sky.js: Folgt die Hauptfarbe der Tageszeit, muss sie schon beim ersten Zeichnen stimmen, und
// Module laden dafuer zu spaet. Alle anderen nehmen diese Helfer aus lib/skin.js.
(function () {
  var clamp = function (v) { return Math.max(0, Math.min(255, Math.round(v))); };
  var toRGB = function (hex) { var h = hex.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); };
  var toHex = function (c) { return ('#' + c.map(function (v) { return clamp(v).toString(16).padStart(2, '0'); }).join('')).toUpperCase(); };
  /** a nach b mischen, t = Anteil von b */
  var mix = function (a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); };
  var rgba = function (c, a) { return 'rgba(' + c.map(clamp).join(', ') + ', ' + a + ')'; };
  var lum = function (c) {
    var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  var contrast = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /** c so lange Richtung to mischen, bis es auf bg mindestens 4,5 : 1 erreicht */
  function readable(c, bg, to) {
    for (var t = 0; t <= 1; t += 0.04) { var x = mix(c, to, t); if (contrast(x, bg) >= 4.6) return x; }
    return to;
  }

  // Farbton in Grad und zurueck, s = Saettigung (die Helligkeit ist die der orangen Flamme)
  function hue(c) {
    var r = c[0], g = c[1], b = c[2], max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    if (!d) return 22;
    return 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
  }
  function ofHue(h, s) {
    return [0, 8, 4].map(function (n) { var k = (n + ((h + 360) % 360) / 30) % 12; return 255 * (.59 - .41 * s * Math.max(-1, Math.min(k - 3, 9 - k, 1))); });
  }
  /**
   * Flamme der Streak, passend zur Hauptfarbe (Einstellungen › In Erprobung): Sie geht ihr den halben Weg entgegen, aber nur so weit,
   * wie eine Flamme es kann, von Gold bis Rosenrot. Zu Violett gehoert so ein Rosenrot, zu Gruen ein Gold. Je weiter weg vom
   * Orange, desto weniger satt, sonst wird das Rosenrot grell.
   */
  function flame(c) {
    var way = ((hue(c) - 22 + 540) % 360) - 180, to = Math.max(-38, Math.min(22, way / 2));
    return ofHue(22 + to, 1 - Math.abs(to) / 130);
  }

  var W = [255, 255, 255], K = [0, 0, 0];
  /**
   * Alle Tokens einer Hauptfarbe als CSS-Text. at: Zusatz am html-Element, damit die Regeln andere ueberstimmen;
   * bgL, bgD: Grund, auf dem die Schrift lesbar sein muss (hell, dunkel), als [r, g, b]; hexD: eigene Farbe fuer dunkel
   */
  function css(hex, at, bgL, bgD, hexD) {
    var c = toRGB(hex), d = hexD ? toRGB(hexD) : c, BG_D = [14, 12, 10];
    var inkL = toHex(readable(c, bgL || [239, 230, 218], K)), inkD = toHex(readable(mix(d, W, 0.15), bgD || BG_D, W));
    var gymD = mix(d, W, 0.08);
    var light = {
      '--accent': inkL, '--accent-ink': inkL, '--gym-ink': inkL, '--gym': toHex(c),
      '--accent-soft': rgba(c, 0.16), '--gym-soft': rgba(c, 0.16), '--ink': rgba(c, 0.11),
      '--lvl-1': toHex(mix(c, W, 0.62)), '--lvl-2': toHex(mix(c, W, 0.32)), '--lvl-3': toHex(c), '--lvl-4': toHex(mix(c, K, 0.24)),
      '--glow-1': rgba(mix(c, K, 0.05), 0.7), '--glow-2': rgba(mix(c, W, 0.12), 0.5), '--glow-3': rgba(mix(c, W, 0.38), 0.55),
      '--fire-fit': toHex(flame(c)),
    };
    var dark = {
      '--accent': inkD, '--accent-ink': inkD, '--gym-ink': inkD, '--gym': toHex(gymD),
      '--accent-soft': rgba(gymD, 0.14), '--gym-soft': rgba(gymD, 0.14), '--ink': rgba(gymD, 0.1),
      '--lvl-1': toHex(mix(d, BG_D, 0.72)), '--lvl-2': toHex(mix(d, BG_D, 0.45)), '--lvl-3': toHex(mix(d, K, 0.08)), '--lvl-4': toHex(mix(d, W, 0.35)),
      '--glow-1': rgba(d, 0.2), '--glow-2': rgba(mix(d, W, 0.1), 0.1),
      '--fire-fit': toHex(mix(flame(d), W, 0.08)),
    };
    var block = function (o) { return Object.keys(o).map(function (k) { return k + ': ' + o[k] + ';'; }).join(' '); };
    var root = 'html:root' + (at || '');
    return root + '[data-theme="light"] { ' + block(light) + ' }\n' + root + '[data-theme="dark"] { ' + block(dark) + ' }';
  }
  window.tint = { toRGB: toRGB, toHex: toHex, mix: mix, contrast: contrast, css: css };
})();
