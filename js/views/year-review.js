// Jahresrueckblick (#/rueckblick/:year). Oben klettert das Faultier den Baum des Jahres hinauf (components/year-climb.js) und
// findet unterwegs die Erfolge. Darunter jeder Tag des Jahres als Punkt, alles umgerechnet in Blauwale oder Faultiere und die
// Zahlen auf einen Blick. Start zeigt Ende Dezember eine Leiste dorthin, spaeter fuehrt die Jahresansicht des Kalenders hin.
// Geteilt wird nur auf Wunsch: Der Knopf zeigt erst das fertige Bild (lib/share-image.js), dann das Teilen-Menue.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { openSheet } from '../components/sheet.js';
import { yearClimb } from '../components/year-climb.js';
import { thingArt } from '../components/volume-card.js';
import { asThing } from '../lib/compare.js';
import { yearReview, canReview } from '../lib/year-review.js';
import { vowsOn } from '../lib/trial.js';
import { vowsOf } from '../lib/vows.js';
import { vowRows } from '../components/vow-parts.js';
import { yearText, renderYearImage } from '../lib/share-image.js';
import { shareFile, canShareType } from '../lib/share-file.js';
import { rollSwap } from '../lib/roll.js';
import { fmtInt, fmtNum, fmtVolume, fmtMonthLong, fmtMonthShort, fmtPct, addDays, dateKey } from '../lib/format.js';
import { on, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/** Jeder Tag ein Punkt: Spalten sind Wochen, oben Montag. Gluehend = Workout, in der Textfarbe = nur Sport */
function daysHTML(r) {
  const P = 6, first = new Date(r.year, 0, 1), off = (first.getDay() + 6) % 7, months = [];
  let dots = '', n = 0;
  for (let d = first; d.getFullYear() === r.year; d = addDays(d, 1), n++) {
    const col = Math.floor((n + off) / 7), key = dateKey(d), on = r.trained.has(key), sport = r.practiced.has(key);
    if (d.getDate() === 1) months.push(`<text x="${col * P + (d.getDay() === 1 ? 0 : P)}" y="54">${esc(fmtMonthShort(d).slice(0, 1))}</text>`);
    dots += `<circle cx="${col * P + 3}" cy="${((n + off) % 7) * P + 3}" r="${on ? 2.5 : sport ? 2 : 1.15}"${on ? ' class="on"' : sport ? ' class="sp"' : ''}/>`;
  }
  const days = r.trained.size === 1 ? $t('1 Tag mit Workout') : $t`${fmtInt(r.trained.size)} Tage mit Workout`;
  return `<section class="card mt-16 yr-days"><div class="card-title">${days}</div>
    <svg viewBox="0 0 ${Math.ceil((n + off) / 7) * P} 57" role="img" aria-label="${days}">${dots}${months.join('')}</svg>
    ${r.sport.length ? `<div class="sw-legend"><span><i class="sd gym done"></i>${$t('Krafttraining')}</span><span><i class="sd sport done"></i>${$t('Sport')}</span></div>` : ''}</section>`;
}

// Alles umgerechnet: Blauwal rund 150 t und 25 m, unter Wasser etwa 15 Minuten; Faultier rund 5 kg und 60 cm, schlaeft in der
// Natur etwa 10 Stunden am Tag. Eine Treppenstufe ist 17 cm hoch.
const STEP_M = 0.17;
const count = (n) => fmtNum(n, n < 9.95 ? 1 : 0);
const UNITS = {
  blauwal: { name: $t('Blauwale'), m: 25, high: (n) => [count(n), $t('Blauwale übereinander')], time: (h) => [count(h * 4), $t('Tauchgänge')], timeSub: $t('So oft taucht ein Blauwal in deiner Trainingszeit ab, jedes Mal für 15 Minuten.') },
  faultier: { name: $t('Faultiere'), m: 0.6, high: (n) => [count(n), $t('Faultiere übereinander')], time: (h) => [count(h / 10), $t('Tage Faultierschlaf')], timeSub: $t('So lange schläft ein Faultier in deiner Trainingszeit, 10 Stunden am Tag.') },
};
function asHTML(r, id) {
  const u = UNITS[id], w = asThing(r.volume, id);
  const line = (roll, [n, name], sub) => `<div class="yr-as"><strong data-roll="${roll}">${esc(n)}</strong><span>${esc(name)}</span><small>${esc(sub)}</small></div>`;
  return `<div class="yr-animal" aria-hidden="true">${thingArt(id)}</div>
    ${r.volume > 0 ? line('w', [w.num, w.name], $t`So schwer ist alles, was du bewegt hast: ${fmtVolume(r.volume)}.`) : ''}
    ${r.reps ? line('h', u.high((r.reps * STEP_M) / u.m), $t`So hoch wäre eine Treppe mit einer Stufe für jede deiner ${fmtInt(r.reps)} Wiederholungen.`) : ''}
    ${r.hours >= 0.25 ? line('t', u.time(r.hours), u.timeSub) : ''}`;
}

/** Jahresvorsaetze (lib/vows.js): was aus denen dieses Jahres wurde, und der Weg zu denen des naechsten */
function vowsHTML(year) {
  if (!vowsOn()) return '';
  const list = vowsOf(year);
  return `${list.length ? `<h2 class="section-title">${$t('Deine Vorsätze')}</h2><section class="card">${vowRows(list)}</section>` : ''}
    <div class="list ${list.length ? 'mt-12' : 'mt-16'}"><a class="row" href="#/vorsaetze/${year + 1}"><span class="icon-disc sm">${icon('flag')}</span><span class="grow row-title">${$t`Vorsätze für ${year + 1}`}</span>${icon('chevronRight', 'chev')}</a></div>`;
}

export function render(root, params) {
  root.classList.add('has-topbar');
  const year = Number(params.year);
  if (!canReview(year)) {
    root.innerHTML = `${topbar({ title: $t('Jahresrückblick'), back: '#/start' })}<div class="empty"><strong>${$t('Für dieses Jahr gibt es noch keinen Rückblick')}</strong></div>`;
    return undefined;
  }
  if ((db.state.settings.yearSeen || 0) < year) db.saveSettings({ yearSeen: year }); // die Leiste auf Start hat ihren Zweck erfuellt
  const r = yearReview(year);
  let unit = 'blauwal';
  const row = (ic, label, value, sub = '', href = '') => `<${href ? `a href="${href}"` : 'div'} class="row"><span class="icon-disc sm">${icon(ic)}</span><span class="grow"><span class="row-title">${label}</span>${sub ? `<span class="row-sub">${sub}</span>` : ''}</span><span class="row-value">${value}</span>${href ? icon('chevronRight', 'chev') : ''}</${href ? 'a' : 'div'}>`;
  const link = (ex) => `#/uebung/${esc(ex.id)}`;
  root.innerHTML = `
    ${topbar({ title: $t('Jahresrückblick'), back: '#/start' })}
    <div data-tree></div>
    ${daysHTML(r)}
    <section class="card mt-12"><div class="card-title">${$t('Alles umgerechnet')}</div>
      <div class="seg sm mt-12" role="tablist" aria-label="${$t('Einheit')}">${Object.entries(UNITS).map(([id, u]) => `<button type="button" role="tab" data-unit="${id}" class="${id === unit ? 'on' : ''}" aria-selected="${id === unit}">${u.name}</button>`).join('')}</div>
      <div data-as>${asHTML(r, unit)}</div></section>
    <h2 class="section-title">${$t('Auf einen Blick')}</h2>
    <div class="list">
      ${row('dumbbell', $t('Workouts'), fmtInt(r.workouts))}
      ${row('clock', $t('Trainingszeit##Workouts'), $t`${fmtInt(r.hours)} h`)}
      ${row('scale', $t('Bewegtes Gewicht'), esc(fmtVolume(r.volume)))}
      ${r.gain ? row('trendUp', $t('Größte Steigerung'), esc(fmtPct(r.gain.pct)), esc(r.gain.ex.name), `${link(r.gain.ex)}/diagramm`) : ''}
      ${r.favorite ? row('star', $t('Am häufigsten gemacht'), $t`${r.favorite.n}-mal`, esc(r.favorite.ex.name), link(r.favorite.ex)) : ''}
      ${r.bestMonth == null ? '' : row('calendar', $t('Stärkster Monat'), esc(fmtMonthLong(new Date(year, r.bestMonth, 1))))}
      ${r.streak > 1 ? row('flame', $t('Längste Streak'), $t`${r.streak} Wochen`) : ''}
      ${r.records ? row('trophy', $t('Rekorde'), fmtInt(r.records)) : ''}
      ${r.sport.length ? row('sport', $t('Sport'), esc(r.sport.join(', '))) : ''}
    </div>
    ${vowsHTML(year)}
    <button class="btn btn-secondary mt-16" type="button" data-share>${icon('share')}${$t('Teilen')}</button>`;

  /** Erst ansehen, dann teilen: Die Vorschau ist schon das fertige Bild */
  function openShare() {
    const name = `SlothyCoach-${year}.png`, native = canShareType('image/png', name);
    let blob = null, url = '';
    const s = openSheet({
      title: $t('Jahresrückblick teilen'),
      cls: 'share-sheet',
      body: `<div class="yr-share"><img alt="${esc(yearText(r))}" hidden></div>
        <button class="btn mt-12" type="button" data-go disabled>${icon(native ? 'share' : 'download')}${native ? $t('Teilen') : $t('Bild sichern')}</button>`,
      onClose: () => { if (url) URL.revokeObjectURL(url); },
    });
    const btn = s.body.querySelector('[data-go]'), img = s.body.querySelector('img');
    renderYearImage(r).then((b) => {
      if (s.closed) return;
      blob = b;
      url = URL.createObjectURL(b);
      Object.assign(img, { src: url, hidden: false });
      btn.disabled = false;
    }).catch((e) => { console.error(e); toast($t('Das Bild ließ sich nicht zeichnen.')); });
    btn.addEventListener('click', async () => {
      const x = await shareFile(blob, name);
      if (!x.cancelled && !x.shared) toast($t('Bild gesichert'));
    });
  }
  const offs = [
    yearClimb(root.querySelector('[data-tree]'), r, { onShare: openShare }),
    on(root, 'click', '[data-share]', openShare),
    on(root, 'click', '[data-unit]', (e, b) => {
      if (unit === b.dataset.unit) return;
      unit = b.dataset.unit;
      root.querySelectorAll('[data-unit]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', String(x === b)); });
      const box = root.querySelector('[data-as]');
      rollSwap(box, () => { box.innerHTML = asHTML(r, unit); });
    }),
  ];
  return () => offs.forEach((f) => f());
}
