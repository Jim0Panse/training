// Jahresrueckblick (#/rueckblick/:year): eine ruhige Seite mit Workouts, Stunden und der groessten Steigerung des Jahres.
// Start zeigt Ende Dezember eine Leiste dorthin, spaeter fuehrt die Jahresansicht des Kalenders hin. Geteilt wird nur auf
// Wunsch: Der Knopf ganz unten zeigt erst das fertige Bild (lib/share-image.js), dann das Teilen-Menue.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { openSheet } from '../components/sheet.js';
import { sloth } from '../components/sloth.js';
import { yearReview, canReview } from '../lib/year-review.js';
import { yearText, renderYearImage } from '../lib/share-image.js';
import { shareFile, canShareType } from '../lib/share-file.js';
import { fmtInt, fmtW, wu, fmtVolume, fmtMonthLong, fmtMonthShort, fmtPct } from '../lib/format.js';
import { on, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

function monthsHTML(r) {
  const max = Math.max(1, ...r.months);
  return `<div class="yr-months" role="img" aria-label="${esc(r.months.map((n, i) => `${fmtMonthShort(new Date(r.year, i, 1))} ${n}`).join(', '))}">${r.months.map((n, i) =>
    `<span class="${i === r.bestMonth ? 'top' : ''}"><i style="height:${Math.round((n / max) * 100)}%"></i><small>${esc(fmtMonthShort(new Date(r.year, i, 1)).slice(0, 1))}</small></span>`).join('')}</div>`;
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
  const row = (ic, label, value, sub = '') => `<div class="row"><span class="icon-disc sm">${icon(ic)}</span><span class="grow"><span class="row-title">${label}</span>${sub ? `<span class="row-sub">${sub}</span>` : ''}</span><span class="row-value">${value}</span></div>`;
  const month = r.bestMonth == null ? '' : fmtMonthLong(new Date(year, r.bestMonth, 1));
  root.innerHTML = `
    ${topbar({ title: $t('Jahresrückblick'), back: '#/start' })}
    <section class="yr-hero">${sloth('sit', { cls: 'sloth-hero' })}
      <h2 class="title-lg">${$t`Dein Jahr ${year}`}</h2></section>
    <section class="card yr-big">
      <div><strong>${fmtInt(r.workouts)}</strong><span>${r.workouts === 1 ? $t('Workout##Anzahl') : $t('Workouts##Anzahl')}</span></div>
      <div><strong>${fmtInt(r.hours)}</strong><span>${Math.round(r.hours) === 1 ? $t('Stunde') : $t('Stunden')}</span></div>
    </section>
    ${r.gain ? `<a class="card card-tap yr-gain mt-12" href="#/uebung/${esc(r.gain.ex.id)}/diagramm">
      <span class="yr-k">${icon('trendUp')}${$t('Größte Steigerung')}</span>
      <span class="yr-gain-row"><span class="grow"><strong>${esc(r.gain.ex.name)}</strong><small>${$t`Geschätztes Maximum von ${fmtW(r.gain.from, 0)} auf ${fmtW(r.gain.to, 0)} ${wu()}`}</small></span><b>${esc(fmtPct(r.gain.pct))}</b></span></a>` : ''}
    <section class="card mt-12"><div class="card-title">${$t('Workouts pro Monat')}</div>${monthsHTML(r)}</section>
    <div class="list mt-12">
      ${month ? row('calendar', $t('Stärkster Monat'), esc(month)) : ''}
      ${r.favorite ? row('dumbbell', $t('Am häufigsten gemacht'), $t`${r.favorite.n}-mal`, esc(r.favorite.ex.name)) : ''}
      ${r.streak > 1 ? row('flame', $t('Längste Streak'), $t`${r.streak} Wochen`) : ''}
      ${r.records ? row('trophy', $t('Rekorde'), fmtInt(r.records)) : ''}
      ${r.volume > 0 ? row('scale', $t('Bewegtes Gewicht'), esc(fmtVolume(r.volume))) : ''}
      ${r.sport.length ? row('sport', $t('Sport'), esc(r.sport.join(', '))) : ''}
    </div>
    <button class="btn btn-secondary mt-16" type="button" data-share>${$t`${icon('share')}Teilen`}</button>`;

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
  return on(root, 'click', '[data-share]', openShare);
}
