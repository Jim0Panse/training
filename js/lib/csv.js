// CSV: Tabellen lesen und schreiben, dazu der Export der Workouts und des Koerpergewichts fuer Excel, Numbers und Co.
//
// Geschrieben wird, wie es eine Tabelle in der Sprache der App erwartet: deutsch mit Semikolon und Dezimalkomma, englisch
// mit Komma und Punkt. Das Zeichen am Anfang (BOM) verraet Excel, dass Umlaute UTF-8 sind.

import { $t, lang } from './i18n.js';
import * as db from '../db.js';
import { dateKey, toW, wu } from './format.js';
import { sessionDuration } from './stats.js';
import { shareFile } from './share-file.js';

const DE = lang === 'de';
const cell = (v) => {
  if (v == null) return '';
  if (typeof v === 'number') { const s = String(Math.round(v * 100) / 100); return DE ? s.replace('.', ',') : s; }
  return /[";,\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
};
const build = (rows) => `\uFEFF${rows.map((r) => r.map(cell).join(DE ? ';' : ',')).join('\r\n')}\r\n`;
const save = (name, rows) => shareFile(new Blob([build(rows)], { type: 'text/csv' }), `SlothyCoach-${name}-${dateKey(new Date())}.csv`);
const time = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Eine Zeile je abgehaktem Satz. Muss wie shareFile() direkt aus einem Tipp kommen */
export function exportWorkouts() {
  const rows = [[$t('Datum'), $t('Beginn'), $t('Dauer (min)'), $t('Workout'), $t('Übung'), $t('Satz##Spalte'), $t('Satzart'), $t`Gewicht (${wu()})`, $t('Wdh.'), $t('Sekunden'), $t('Distanz (km)'), $t('Notiz')]];
  for (const s of db.doneSessions()) {
    const at = new Date(s.startedAt), min = Math.round(sessionDuration(s) / 6e4);
    for (const it of s.items) {
      const ex = db.exercise(it.exerciseId);
      let n = 0;
      for (const x of it.sets) {
        if (!x.done) continue;
        const warm = x.type === 'warmup';
        if (!warm) n += 1;
        rows.push([dateKey(at), time(at), min, s.name || '', ex ? ex.name : $t('Gelöschte Übung'), warm ? '' : n, warm ? $t('Aufwärmsatz') : $t('Arbeitssatz'), x.kg == null ? null : toW(x.kg), x.reps, x.seconds, x.km, s.note || '']);
      }
    }
  }
  return save($t('Workouts##Datei'), rows);
}
export const exportWeights = () => save($t('Gewicht##Datei'), [[$t('Datum'), $t`Gewicht (${wu()})`], ...db.state.bodyweight.map((b) => [b.date, toW(b.kg)])]);

/** Text -> Zeilen aus Zellen. Das Trennzeichen (Komma, Semikolon, Tab) zeigt die erste Zeile */
export function parseCSV(text) {
  const src = text.replace(/^\uFEFF/, '');
  const head = src.slice(0, (src.search(/[\r\n]/) + 1 || src.length + 1) - 1);
  const sep = [',', ';', '\t'].map((c) => [c, head.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [], cur = '', quoted = false;
  const end = () => { row.push(cur); cur = ''; };
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cur += c;
      else if (src[i + 1] === '"') { cur += '"'; i += 1; } else quoted = false;
    } else if (c === '"' && !cur) quoted = true;
    else if (c === sep) end();
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i += 1;
      end();
      if (row.length > 1 || row[0]) rows.push(row);
      row = [];
    } else cur += c;
  }
  end();
  if (row.length > 1 || row[0]) rows.push(row);
  return rows;
}
