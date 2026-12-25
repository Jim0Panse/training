// Zyklusbericht fuer den Termin in der Praxis: eine Seite PDF mit den letzten zwoelf Zyklen als Balken, den Kennzahlen
// und den haeufigsten Beschwerden. Ohne Bibliothek: Das PDF besteht nur aus Text in Helvetica und Rechtecken, beides
// beherrscht jeder PDF-Betrachter von sich aus. Notizen stehen bewusst nicht darin, die sind privat.
// Herausgegeben wird die Datei ueber shareFile() (lib/share-file.js), nur nach einem Tipp.

import { $t } from './i18n.js';
import * as db from '../db.js';
import { cycles, averages, usualBleed, cfg, MODES, symptomPattern, whenText, periods, gap } from './cycle.js';
import { shareFile } from './share-file.js';
import { dateKey, fromKey, fmtDateNum, fmtRange } from './format.js';

// ---------- Kleinstes PDF ----------
// Zeichen ausserhalb von Latin-1, die in Windows-1252 einen eigenen Platz haben
const CP = { '€': 128, '‚': 130, '„': 132, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '\u2003': 32, '\u2009': 32, '\u202f': 160 };
const enc = (s) => [...String(s)].map((ch) => {
  const c = CP[ch] ?? ch.codePointAt(0);
  const b = c < 256 ? c : 63;
  return b === 40 || b === 41 || b === 92 ? `\\${String.fromCharCode(b)}` : String.fromCharCode(b);
}).join('');
const n2 = (v) => (Math.round(v * 100) / 100).toString();

/** Seite A4 im Hochformat; y zaehlt von oben */
function page() {
  const H = 842, out = [];
  const rgb = (c) => c.map((v) => n2(v / 255)).join(' ');
  return {
    text(x, y, s, { size = 10, bold = false, color = [33, 28, 24] } = {}) { out.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rgb(color)} rg ${n2(x)} ${n2(H - y)} Td (${enc(s)}) Tj ET`); },
    rect(x, y, w, h, color) { out.push(`${rgb(color)} rg ${n2(x)} ${n2(H - y - h)} ${n2(w)} ${n2(h)} re f`); },
    /** Zeilen umbrechen: Helvetica ist im Mittel halb so breit wie hoch. -> y der naechsten Zeile */
    wrap(x, y, s, o = {}) {
      const size = o.size || 10, max = Math.floor((o.width || 495) / (size * 0.5));
      let line = '';
      const flush = () => { if (line) { this.text(x, y, line, o); y += size * 1.45; line = ''; } };
      String(s).split(/\s+/).forEach((w) => { if ((`${line} ${w}`).length > max) flush(); line = line ? `${line} ${w}` : w; });
      flush();
      return y;
    },
    blob(title) {
      const body = out.join('\n');
      const objs = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>',
        `<< /Length ${body.length} >>\nstream\n${body}\nendstream`,
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
        `<< /Title (${enc(title)}) >>`,
      ];
      let pdf = '%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';
      const at = objs.map((o, i) => { const p = pdf.length; pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
      const x = pdf.length;
      pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${x}\n%%EOF`;
      return new Blob([Uint8Array.from(pdf, (c) => c.charCodeAt(0))], { type: 'application/pdf' });
    },
  };
}

// ---------- Bericht ----------
const BERRY = [178, 52, 88], REST = [226, 214, 202], GREY = [110, 101, 93];

export function cycleReport(now = new Date()) {
  const p = page(), X = 50, today = dateKey(now);
  const title = $t('Zyklusbericht');
  const list = cycles().slice(-12), log = db.state.settings.cycleLog || [];
  p.text(X, 62, title, { size: 22, bold: true });
  p.text(X, 80, $t`Erstellt am ${fmtDateNum(now)} mit SlothyCoach aus eigenen Eintragungen`, { size: 9.5, color: GREY });
  let y = 112;
  const mode = MODES.find((m) => m.id === cfg().mode) || MODES[0];
  p.text(X, y, `${$t('Verhütung und Zyklus')}: ${mode.name}`, { size: 10.5 });

  // Kennzahlen
  y += 32;
  const a = averages();
  const facts = [
    [$t('Zykluslänge im Schnitt'), a.len ? $t`${a.len} Tage` : '–'],
    [$t('Kürzester und längster'), a.n ? $t`${a.min} bis ${a.max} Tage` : '–'],
    [$t('Blutung im Schnitt'), a.bleed ? $t`${usualBleed()} Tage` : '–'],
    [$t('Letzte Periode'), periods().length ? fmtDateNum(fromKey(periods().pop().start)) : '–'],
  ];
  facts.forEach(([k, v], i) => { p.text(X + i * 126, y, k, { size: 8.5, color: GREY }); p.text(X + i * 126, y + 17, v, { size: 13, bold: true }); });
  p.text(X, y + 34, $t('Schnitt der letzten sechs Zyklen, ohne Zyklen, die nicht mitzählen'), { size: 8, color: GREY });

  // Zyklen als Balken
  y += 68;
  p.text(X, y, $t('Die letzten Zyklen'), { size: 13, bold: true });
  y += 20;
  const cols = [X, X + 76, X + 316, X + 362, X + 440];
  [$t('Beginn##Zyklus'), '', $t('Länge##Zyklus'), $t('Blutung'), $t('Schmerz')].forEach((h, i) => p.text(cols[i], y, h, { size: 8.5, color: GREY }));
  y += 8;
  const longest = Math.max(35, ...list.map((c) => Math.min(60, c.len || gap(c.start, today) + 1)));
  [...list].reverse().forEach((c) => {
    y += 17;
    const len = c.len || gap(c.start, today) + 1, w = (d) => (Math.min(d, longest) / longest) * 224;
    const bleed = c.bleed || Math.min(len, gap(c.start, today) + 1);
    const days = log.filter((e) => e.date >= c.start && gap(c.start, e.date) < len);
    const pain = days.filter((e) => e.pain >= 2).length, strong = days.filter((e) => e.flow === 3).length;
    p.text(cols[0], y, fmtDateNum(fromKey(c.start)), { size: 10 });
    p.rect(cols[1], y - 8, w(len), 9, REST);
    p.rect(cols[1], y - 8, w(bleed), 9, BERRY);
    p.text(cols[2], y, c.len ? String(c.len) : $t('läuft'), { size: 10, bold: !!c.len });
    p.text(cols[3], y, `${bleed}${strong ? $t` (${strong} stark)` : ''}`, { size: 10 });
    p.text(cols[4], y, pain ? $t`${pain} Tage` : '–', { size: 10 });
    if (c.skip || c.gapLike) p.text(cols[1] + w(len) + 5, y, $t('zählt nicht mit'), { size: 8, color: GREY });
  });
  if (!list.length) p.text(X, y + 17, $t('Noch keine Periode eingetragen'), { size: 10 });
  y += 18;
  p.text(X, y, $t('Farbig: Blutung. Alle Angaben in Tagen. Schmerz: Tage mit mittleren oder starken Schmerzen, soweit eingetragen.'), { size: 8, color: GREY });

  // Beschwerden
  const sym = symptomPattern();
  y += 34;
  p.text(X, y, $t('Wiederkehrende Beschwerden'), { size: 13, bold: true });
  y += 4;
  if (sym.length) sym.forEach((s) => { y += 17; p.text(X, y, $t`${s.name}: in ${s.hits} von ${s.of} Zyklen, ${whenText(s.when)}`, { size: 10 }); });
  else { y += 17; p.text(X, y, $t('Keine, die in mehreren Zyklen eingetragen wurden'), { size: 10 }); }

  // Auffaellige Eintraege der letzten zwoelf Monate, mit denen man in der Praxis arbeiten kann
  const strong = log.filter((e) => e.pain === 3 && gap(e.date, today) <= 365);
  if (strong.length) {
    y += 30;
    p.text(X, y, $t('Tage mit starken Schmerzen in den letzten zwölf Monaten'), { size: 13, bold: true });
    // Aufeinanderfolgende Tage zusammenfassen
    const runs = [];
    strong.forEach((e) => { const r = runs[runs.length - 1]; if (r && gap(r[1], e.date) === 1) r[1] = e.date; else runs.push([e.date, e.date]); });
    y = p.wrap(X, y + 18, runs.slice(-16).map(([f, t]) => `${fmtRange(fromKey(f), fromKey(t))}`).join(',  '), { size: 10 });
  }
  p.text(X, 806, $t('Selbst eingetragene Daten, keine Diagnose. Der Bericht wurde auf dem Gerät erstellt.'), { size: 8, color: GREY });
  return { blob: p.blob(title), name: `${$t('zyklusbericht##Datei')}-${today}.pdf` };
}

/** Direkt aus einem Tipp aufrufen, siehe shareFile() */
export function shareReport() {
  const { blob, name } = cycleReport();
  return shareFile(blob, name).then((r) => ({ ...r, name }));
}
