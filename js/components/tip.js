// Tipp im richtigen Moment: eine kleine Karte mit dem Faultier, die genau einmal kommt, wenn man etwas zum ersten Mal
// benutzt. Was man gesehen hat, steht in settings.tips ({ rest: true, balance: true }) und faehrt im Backup mit; wer die App
// schon vor 1.72 benutzt hat, kennt beides und bekommt keine Tipps (db.js, upgradePlan).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { sloth } from './sloth.js';
import { el, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const TIPS = {
  rest: { title: $t('Deine Pause läuft'), text: $t('Die Uhr zählt hoch. Ist der Rahmen voll, ertönt ein Signal für den nächsten Satz. Wie lange das dauert, stellst du in den Einstellungen ein.') },
  balance: { title: $t('Deine Muskelbalance'), text: $t('Braun heißt wenig, Grün ist ideal, Rot ist zu viel. Tippe auf einen Muskel, um passende Übungen zu sehen.') },
};

/** Tipp zeigen, falls er noch nie da war -> Funktion, die ihn wegnimmt (fuer das Aufraeumen der Ansicht) */
export function showTip(key) {
  const seen = db.state.settings.tips || {};
  if (seen[key] || document.querySelector('.guide, .tip')) return () => {};
  db.saveSettings({ tips: { ...seen, [key]: true } });
  const t = TIPS[key];
  const box = el(`<aside class="tip" role="status">
      <div class="tip-sit">${sloth('sit')}</div>
      <strong>${esc(t.title)}</strong><p>${esc(t.text)}</p>
      <button class="icon-btn plain sm" type="button" aria-label="${$t('Schließen')}">${icon('close')}</button></aside>`);
  const close = () => { box.classList.remove('show'); setTimeout(() => box.remove(), 260); };
  box.querySelector('button').addEventListener('click', close);
  document.body.append(box);
  void box.offsetWidth;
  box.classList.add('show');
  return close;
}
