// Gesundheitshinweis „Bevor du loslegst“: steht vor dem ersten Training, danach in den Einstellungen unter „Hilfe und Info“.
//
// Wer neu anfaengt, sieht ihn nach dem ersten Rundgang, auch wenn man ihn ueberspringt (tour.js), oder ohne Rundgang gleich
// auf Start (views/onboarding.js). Wer die App schon hat, sieht ihn beim naechsten Start (app.js). Wann man zugestimmt hat,
// steht in settings.healthOk und faehrt im Backup mit; ohne „Verstanden“ kommt er beim naechsten Start wieder.
// Der Text nennt Gefahren und schliesst keine Haftung aus: Das waere bei Verletzungen unwirksam (§ 309 Nr. 7 BGB, § 18 ProdHaftG).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet } from './sheet.js';
import { icon } from '../lib/icons.js';

const POINTS = [
  { icon: 'heart', title: $t('Vorher ärztlich abklären'), text: $t('Bei Krankheiten, zum Beispiel an Herz oder Kreislauf, nach einer Verletzung oder Operation, in der Schwangerschaft oder nach langer Zeit ohne Sport.') },
  { icon: 'warn', title: $t('Bei Beschwerden aufhören'), text: $t('Brich ab, wenn du Schmerzen hast oder dir schwindlig wird, und lass es abklären, wenn es nicht weggeht. Bei Druck in der Brust oder starker Atemnot wähl sofort den Notruf.') },
  { icon: 'dumbbell', title: $t('Sicher trainieren'), text: $t('Fang mit wenig Gewicht an und lass dir schwierige Übungen vor Ort zeigen. Sichere schwere Gewichte mit Ablagen oder lass jemanden danebenstehen.') },
  { icon: 'info', title: $t('Nur Empfehlungen'), text: $t('Pläne, Gewichte und Werte zur Erholung sind Schätzungen. Die App kennt deine Gesundheit nicht, ist kein Medizinprodukt und ersetzt keinen ärztlichen Rat.') },
];

export const healthSeen = () => !!db.state.settings.healthOk;

/** Hinweis zeigen -> true, wenn man „Verstanden“ getippt hat, false beim Wegwischen. first: mit der Ueberschrift vom ersten Start */
export function openHealth({ first = !healthSeen() } = {}) {
  return new Promise((resolve) => {
    const s = openSheet({
      title: first ? $t('Bevor du loslegst') : $t('Gesundheit und Sicherheit'),
      body: `<div class="list">${POINTS.map((p) => `<div class="row news-row"><span class="icon-disc sm">${icon(p.icon)}</span><span class="grow"><span class="row-title">${p.title}</span><span class="row-sub">${p.text}</span></span></div>`).join('')}</div>
        <button class="btn mt-16" type="button" data-ok>${$t('Verstanden')}</button>`,
      onClose: (ok) => resolve(ok === true),
    });
    s.body.querySelector('[data-ok]').addEventListener('click', async () => {
      if (!healthSeen()) await db.saveSettings({ healthOk: new Date().toISOString() });
      s.close(true);
    });
  });
}

// Schnelles Doppeltippen oeffnet nur ein Blatt
let asking = null;
/** Nur zeigen, wenn „Verstanden“ noch fehlt -> true, wenn es weitergehen darf */
export async function askHealth() {
  if (healthSeen()) return true;
  asking = asking || openHealth().finally(() => { asking = null; });
  return asking;
}
