// „Was ist neu“: kommt nach einem Update einmal von selbst, danach steht es in den Einstellungen unter „Info“.
//
// Welche Version man zuletzt gesehen hat, merkt sich das Geraet (localStorage, nicht das Backup: Ein altes Backup soll
// nichts Altes wieder zeigen). Neu Installierte sehen es nicht, fuer sie ist alles neu.

import { $t } from '../lib/i18n.js';
import { openSheet } from './sheet.js';
import { sloth } from './sloth.js';
import { NEWS } from '../data/news.js';
import { APP_VERSION } from '../version.js';
import { TEST } from '../channel.js';
import { icon } from '../lib/icons.js';

const KEY = 'training-news';
/** a neuer als b? */
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
const here = () => NEWS.filter((n) => !newer(n.v, APP_VERSION));
const markSeen = () => { try { localStorage.setItem(KEY, APP_VERSION); } catch (e) { /* privat-Modus */ } };

/** list: Eintraege aus NEWS. In der Testversion steht auch da, was erst mit der naechsten Version kommt */
export function openNews(list = TEST ? NEWS : here()) {
  const s = openSheet({
    title: $t('Was ist neu'),
    body: `<div class="news">
      <div class="news-top">${sloth('lift')}</div>
      ${list.map((n) => `<h3 class="section-title">${newer(n.v, APP_VERSION) ? $t('Mit dem nächsten Update') : $t`Version ${n.v}`}</h3>
        <div class="list">${n.items.map((x) => `<div class="row news-row"><span class="icon-disc sm">${icon(x.icon)}</span><span class="grow"><span class="row-title">${x.title}</span><span class="row-sub">${x.text}</span></span></div>`).join('')}</div>`).join('')}
      <button class="btn mt-16" type="button" data-ok>${$t('Fertig')}</button></div>`,
  });
  s.body.querySelector('[data-ok]').addEventListener('click', () => s.close());
  return s;
}

/** Beim Start: nach einem Update zeigen, was seit dem letzten Mal dazukam. show: false -> nur merken (neu installiert) */
export function newsAfterUpdate(show) {
  let seen = null;
  try { seen = localStorage.getItem(KEY); } catch (e) { return; }
  if (seen === APP_VERSION) return;
  const list = here(), fresh = seen ? list.filter((n) => newer(n.v, seen)) : list.slice(0, 1);
  markSeen();
  if (show && fresh.length) openNews(fresh);
}
