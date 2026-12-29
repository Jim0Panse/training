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

  // Oklch: Helligkeit, Buntheit und Farbton (Grad) so, wie das Auge sie sieht. Nur so bleibt eine Farbe beim Verschieben dieselbe
  function toLCH(c) {
    var f = c.map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    var l = Math.cbrt(0.4122214708 * f[0] + 0.5363325363 * f[1] + 0.0514459929 * f[2]), m = Math.cbrt(0.2119034982 * f[0] + 0.6806995451 * f[1] + 0.1073969566 * f[2]), s = Math.cbrt(0.0883024619 * f[0] + 0.2817188376 * f[1] + 0.6299787005 * f[2]);
    var a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, b = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360];
  }
  /** Zurueck zu [r, g, b]; was der Bildschirm nicht zeigen kann, wird etwas weniger bunt */
  function fromLCH(L, C, h) {
    for (;; C -= 0.004) {
      var a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
      var l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
      var f = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
      if (C <= 0 || f.every(function (v) { return v > -0.002 && v < 1.002; })) return f.map(function (v) { v = Math.max(0, Math.min(1, v)); return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); });
    }
  }
  /**
   * Dieselbe Farbe in einem anderen Ton (js/sky.js, Hauptfarbe im Ton der Tageszeit): way von -1 (Mittag, zum Gold) bis 1 (Abend, zum
   * Rot), dL = heller oder dunkler, k = Anteil der Buntheit. Der Farbton rueckt hoechstens 18 Grad (Rot und Pink mittags 8): Orange bleibt Orange. Kalte
   * Farben gehen abends stattdessen ein wenig Richtung Violett und mittags gar nicht, sonst wuerde Tuerkis gruen.
   */
  function shade(c, way, dL, k) {
    var x = toLCH(c), h = x[2], cold = h > 130 && h < 300;
    var to = function (goal, part, max) { var d = ((goal - h + 540) % 360) - 180; return Math.max(-max, Math.min(max, d * part)); };
    var turn = way < 0 ? (cold ? 0 : -way * to(85, .45, h < 35 || h > 300 ? 8 : 16)) : way * (cold ? 12 : to(25, .75, 18));
    return fromLCH(x[0] + dL, x[1] * k, h + turn);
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
    };
    var dark = {
      '--accent': inkD, '--accent-ink': inkD, '--gym-ink': inkD, '--gym': toHex(gymD),
      '--accent-soft': rgba(gymD, 0.14), '--gym-soft': rgba(gymD, 0.14), '--ink': rgba(gymD, 0.1),
      '--lvl-1': toHex(mix(d, BG_D, 0.72)), '--lvl-2': toHex(mix(d, BG_D, 0.45)), '--lvl-3': toHex(mix(d, K, 0.08)), '--lvl-4': toHex(mix(d, W, 0.35)),
      '--glow-1': rgba(d, 0.2), '--glow-2': rgba(mix(d, W, 0.1), 0.1),
    };
    var block = function (o) { return Object.keys(o).map(function (k) { return k + ': ' + o[k] + ';'; }).join(' '); };
    var root = 'html:root' + (at || '');
    return root + '[data-theme="light"] { ' + block(light) + ' }\n' + root + '[data-theme="dark"] { ' + block(dark) + ' }';
  }
  window.tint = { toRGB: toRGB, toHex: toHex, mix: mix, contrast: contrast, css: css, shade: shade };
})();
