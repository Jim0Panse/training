// Blatt „Workout teilen“: die Designs aus lib/share-image.js als Bilder nebeneinander. Wischen, Antippen
// oder der Umschalter waehlt eines, Sonne und Mond unten machen alle hell oder dunkel, „Teilen“ oeffnet das iOS-Teilen-Menue (WhatsApp, Instagram, Fotos …).
// Die Vorschau ist schon das fertige PNG: So sieht man genau das, was verschickt wird, und das Teilen-Menue
// kann direkt aus dem Tipp heraus aufgehen (iOS erlaubt davor keine Wartezeit).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet } from './sheet.js';
import { shareData, shareDesigns, shareAlt, shareFileName, renderShareImage } from '../lib/share-image.js';
import { shareFile, canShareType } from '../lib/share-file.js';
import { isDark } from '../lib/theme.js';
import { on, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

export function openShareSheet(session) {
  const data = shareData(session);
  const designs = shareDesigns(data);
  const name = shareFileName(session);
  const native = canShareType('image/png', name);
  let cur = Math.max(0, designs.findIndex((x) => x.id === db.state.settings.shareDesign)); // zuletzt geteiltes Design
  let dark = (db.state.settings.shareLook || (isDark() ? 'dunkel' : 'hell')) === 'dunkel'; // beim ersten Mal wie die App
  const pics = designs.map(() => ({})); // je Design { hell, dunkel }: { blob, url }, sobald gezeichnet
  const look = () => (dark ? 'dunkel' : 'hell');
  const ready = (i) => pics[i][look()] || null;

  const sheet = openSheet({
    title: $t('Workout teilen'),
    cls: 'share-sheet',
    body: `
      ${designs.length > 1 ? `<div class="seg" role="tablist" aria-label="${$t('Design')}">${designs.map((x, i) =>
        `<button type="button" role="tab" aria-selected="${i === cur}" class="${i === cur ? 'on' : ''}" data-tab="${i}">${esc(x.label)}</button>`).join('')}</div>` : ''}
      <div class="share-track no-sheet-drag ${dark ? 'dark' : ''}">${designs.map((x, i) =>
        `<div class="share-card share-${x.id}" data-card="${i}"><img alt="${esc(shareAlt(data, x.id))}" draggable="false" hidden></div>`).join('')}</div>
      <div class="share-foot">
        <div class="seg" role="tablist" aria-label="${$t('Hell oder dunkel')}">${[['', 'sun', $t('Hell')], ['1', 'moon', $t('Dunkel')]].map(([v, ic, label]) =>
        `<button type="button" role="tab" aria-selected="${!!v === dark}" class="${!!v === dark ? 'on' : ''}" data-dark="${v}" aria-label="${label}">${icon(ic)}</button>`).join('')}</div>
        <button class="btn" type="button" data-share disabled>${icon(native ? 'share' : 'download')}${native ? $t('Teilen') : $t('Bild sichern')}</button>
      </div>`,
    onClose: () => { offs.forEach((f) => f()); pics.forEach((p) => Object.values(p).forEach((x) => x && URL.revokeObjectURL(x.url))); },
  });
  const track = sheet.body.querySelector('.share-track');
  const cards = [...track.children];
  const tabs = [...sheet.body.querySelectorAll('[data-tab]')];
  const looks = [...sheet.body.querySelectorAll('[data-dark]')];
  const btn = sheet.body.querySelector('[data-share]');

  // ---------- Auswahl ----------
  const leftOf = (i) => cards[i].offsetLeft + cards[i].offsetWidth / 2 - track.clientWidth / 2;
  function select(i) {
    cur = i;
    tabs.forEach((t, k) => { t.classList.toggle('on', k === i); t.setAttribute('aria-selected', String(k === i)); });
    btn.disabled = !ready(i);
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

  // ---------- Bilder zeichnen (zuerst das gewaehlte, zuletzt die im anderen Look) ----------
  /** Bild zum gewaehlten Look zeigen; fehlt es noch, bleibt so lange das andere stehen */
  function show(i) {
    const p = ready(i);
    if (!p) return;
    const img = cards[i].querySelector('img');
    img.src = p.url;
    img.hidden = false;
    if (i === cur) btn.disabled = false;
  }
  async function draw(i, l) {
    try {
      const blob = await renderShareImage(data, designs[i].id, l === 'dunkel');
      if (sheet.closed) return;
      pics[i][l] = { blob, url: URL.createObjectURL(blob) };
      if (l === look()) show(i);
    } catch (e) {
      console.error(e);
      pics[i][l] = null; // nicht noch einmal versuchen
      if (!sheet.closed && !cards[i].querySelector('p')) cards[i].insertAdjacentHTML('beforeend', '<p>' + $t('Das Bild ließ sich nicht erstellen. Schließe das Blatt und versuche es noch einmal.') + '</p>');
    }
  }
  (async () => {
    while (!sheet.closed) {
      const open = designs.flatMap((_, i) => ['hell', 'dunkel'].map((l) => ({ i, l }))).filter(({ i, l }) => !(l in pics[i]));
      if (!open.length) return;
      const [next] = open.sort((a, b) => (b.l === look()) - (a.l === look()) || (b.i === cur) - (a.i === cur));
      await draw(next.i, next.l);
    }
  })();

  function setDark(on) {
    if (on === dark) return;
    dark = on;
    looks.forEach((b) => { const o = !!b.dataset.dark === dark; b.classList.toggle('on', o); b.setAttribute('aria-selected', String(o)); });
    track.classList.toggle('dark', dark);
    btn.disabled = !ready(cur);
    designs.forEach((_, i) => show(i));
  }

  // ---------- Teilen ----------
  async function share() {
    const pic = ready(cur);
    const shareDesign = designs[cur].id, shareLook = look();
    if (!pic) return;
    const r = await shareFile(pic.blob, name); // direkt aus dem Tipp heraus
    if (r.cancelled) return;
    if (!r.shared) toast($t('Bild gesichert'));
    const set = db.state.settings, patch = { shareLook, ...(designs.length > 1 ? { shareDesign } : {}) };
    if (Object.keys(patch).some((k) => set[k] !== patch[k])) await db.saveSettings(patch);
  }

  const offs = [
    on(sheet.body, 'click', '[data-tab]', (e, b) => go(Number(b.dataset.tab))),
    on(sheet.body, 'click', '[data-card]', (e, c) => go(Number(c.dataset.card))),
    on(sheet.body, 'click', '[data-dark]', (e, b) => setDark(!!b.dataset.dark)),
    on(sheet.body, 'click', '[data-share]', share),
  ];
  return sheet;
}
