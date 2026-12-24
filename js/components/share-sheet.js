// Blatt „Workout teilen“: die Designs aus lib/share-image.js als Bilder nebeneinander. Wischen, Antippen
// oder der Umschalter waehlt eines, „Teilen“ oeffnet das iOS-Teilen-Menue (WhatsApp, Instagram, Fotos …).
// Die Vorschau ist schon das fertige PNG: So sieht man genau das, was verschickt wird, und das Teilen-Menue
// kann direkt aus dem Tipp heraus aufgehen (iOS erlaubt davor keine Wartezeit).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet } from './sheet.js';
import { shareData, shareDesigns, shareAlt, shareFileName, renderShareImage } from '../lib/share-image.js';
import { shareFile, canShareType } from '../lib/share-file.js';
import { on, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

/** thing: Vergleich fuer den Stapel, wie ihn die Zusammenfassung gerade zeigt */
export function openShareSheet(session, { thing } = {}) {
  const data = shareData(session, thing);
  const designs = shareDesigns(data);
  const name = shareFileName(session);
  const native = canShareType('image/png', name);
  let cur = Math.max(0, designs.findIndex((x) => x.id === db.state.settings.shareDesign)); // zuletzt geteiltes Design
  const blobs = designs.map(() => null);
  const urls = [];

  const sheet = openSheet({
    title: $t('Workout teilen'),
    cls: 'share-sheet',
    body: `
      ${designs.length > 1 ? `<div class="seg" role="tablist" aria-label="${$t('Design')}">${designs.map((x, i) =>
        `<button type="button" role="tab" aria-selected="${i === cur}" class="${i === cur ? 'on' : ''}" data-tab="${i}">${esc(x.label)}</button>`).join('')}</div>` : ''}
      <div class="share-track no-sheet-drag">${designs.map((x, i) =>
        `<div class="share-card share-${x.id}" data-card="${i}"><img alt="${esc(shareAlt(data, x.id))}" draggable="false" hidden></div>`).join('')}</div>
      <button class="btn" type="button" data-share disabled>${icon(native ? 'share' : 'download')}${native ? $t('Teilen') : $t('Bild sichern')}</button>`,
    onClose: () => { offs.forEach((f) => f()); urls.forEach((u) => URL.revokeObjectURL(u)); },
  });
  const track = sheet.body.querySelector('.share-track');
  const cards = [...track.children];
  const tabs = [...sheet.body.querySelectorAll('[data-tab]')];
  const btn = sheet.body.querySelector('[data-share]');

  // ---------- Auswahl ----------
  const leftOf = (i) => cards[i].offsetLeft + cards[i].offsetWidth / 2 - track.clientWidth / 2;
  function select(i) {
    cur = i;
    tabs.forEach((t, k) => { t.classList.toggle('on', k === i); t.setAttribute('aria-selected', String(k === i)); });
    btn.disabled = !blobs[i];
  }
  let target = null; // der Umschalter rollt gerade dorthin: unterwegs nicht zurueckschalten
  let late = 0;
  function go(i) {
    if (i === cur) return;
    select(i);
    target = i;
    track.scrollTo({ left: leftOf(i), behavior: reduced.matches ? 'auto' : 'smooth' });
    // Bleibt das Rollen unterwegs stehen, hinspringen: Geteilt wird immer das Bild, das man sieht
    clearTimeout(late);
    late = setTimeout(() => { if (target != null) track.scrollLeft = leftOf(target); }, 700);
  }
  function onScroll() {
    const dist = (i) => Math.abs(track.scrollLeft - leftOf(i));
    if (target != null) { if (dist(target) < 3) target = null; return; }
    const i = cards.reduce((best, _, k) => (dist(k) < dist(best) ? k : best), 0);
    if (i !== cur) select(i);
  }
  const release = () => { target = null; };
  track.addEventListener('scroll', onScroll, { passive: true });
  track.addEventListener('touchstart', release, { passive: true });
  track.scrollLeft = leftOf(cur);

  // ---------- Bilder zeichnen (zuerst das gewaehlte) ----------
  async function draw(i) {
    try {
      const blob = await renderShareImage(data, designs[i].id);
      if (sheet.closed) return;
      const url = URL.createObjectURL(blob);
      urls.push(url);
      blobs[i] = blob;
      const img = cards[i].querySelector('img');
      img.src = url;
      img.hidden = false;
      if (i === cur) btn.disabled = false;
    } catch (e) {
      console.error(e);
      if (!sheet.closed) cards[i].insertAdjacentHTML('beforeend', '<p>' + $t('Das Bild ließ sich nicht erstellen. Schließe das Blatt und versuche es noch einmal.') + '</p>');
    }
  }
  (async () => {
    const order = designs.map((_, i) => i).sort((a, b) => (b === cur) - (a === cur));
    for (const i of order) if (!sheet.closed) await draw(i);
  })();

  // ---------- Teilen ----------
  async function share() {
    const blob = blobs[cur];
    const design = designs[cur].id;
    if (!blob) return;
    const r = await shareFile(blob, name); // direkt aus dem Tipp heraus
    if (r.cancelled) return;
    if (!r.shared) toast($t('Bild gesichert'));
    if (designs.length > 1 && db.state.settings.shareDesign !== design) await db.saveSettings({ shareDesign: design });
  }

  const offs = [
    on(sheet.body, 'click', '[data-tab]', (e, b) => go(Number(b.dataset.tab))),
    on(sheet.body, 'click', '[data-card]', (e, c) => go(Number(c.dataset.card))),
    on(sheet.body, 'click', '[data-share]', share),
  ];
  return sheet;
}
