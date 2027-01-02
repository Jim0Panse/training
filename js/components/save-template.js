// Freies Workout als Vorlage speichern: Zeile in der Zusammenfassung und im Workout-Detail (Verlauf), ein Tipp fragt
// nach dem Namen. Danach gehoert das Workout zur neuen Vorlage, zaehlt dort also als „zuletzt“.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet } from './sheet.js';
import { isFree, templateFromSession } from '../lib/workout.js';
import { esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/** Zeile mit dem Angebot; leer, wenn das Workout schon aus einer Vorlage kommt */
export const saveTemplateHTML = (s) => (isFree(s) ? `<button class="card milestone ms-first tpl-save" type="button" data-save-tpl><span class="icon-disc sm">${icon('plus')}</span>
    <span class="grow"><strong>${$t('Als Vorlage speichern')}</strong><small>${$t('Dann startest du dieses Workout jederzeit wieder')}</small></span>${icon('chevronRight', 'chev')}</button>` : '');

/** Name erfragen und speichern -> die neue Vorlage oder null */
export function openSaveTemplate(s) {
  return new Promise((resolve) => {
    const standard = $t('Freies Workout');
    const sh = openSheet({
      title: $t('Als Vorlage speichern'),
      body: `<label class="field"><span class="field-label">${$t('Name')}</span>
          <input class="input" id="st-name" type="text" autocomplete="off" enterkeyhint="done" maxlength="60" placeholder="${$t('z. B. Oberkörper A')}" value="${s.name === standard ? '' : esc(s.name)}"></label>
        <p class="field-hint mt-8">${$t('Übernommen werden die Übungen mit ihren Sätzen und Wiederholungen. Ändern kannst du die Vorlage jederzeit.')}</p>
        <button class="btn mt-16" type="button" data-ok>${$t('Speichern')}</button>`,
      onClose: (r) => resolve(r && r.id ? r : null),
    });
    const inp = sh.body.querySelector('#st-name');
    const ok = sh.body.querySelector('[data-ok]');
    const check = () => { ok.disabled = !inp.value.trim(); };
    let saving = false;
    const save = async () => {
      const name = inp.value.trim().replace(/\s+/g, ' ');
      if (!name || saving) return;
      saving = true;
      const t = templateFromSession(s, name);
      await db.putTemplate(t);
      if (s.home) s.savedAs = t.id; // zaehlt weiter fuer das Workout, das es ersetzt hat
      if (!s.home || !s.templateId) s.templateId = t.id;
      if (s.name === standard) s.name = name; // im Verlauf steht dann, was es war
      await db.putSession(s);
      sh.close(t);
      toast($t`„${name}“ ist jetzt bei deinen Workouts`);
    };
    check();
    inp.addEventListener('input', check);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    ok.addEventListener('click', save);
    setTimeout(() => inp.focus(), 320);
  });
}
