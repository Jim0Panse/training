// Workout nachtragen: erst die Vorlage waehlen, dann Datum, Dauer und Saetze (views/session-detail.js, Route #/nachtragen).
// Erreichbar ueber das Plus im Verlauf und, in Erprobung, vom Blatt eines Tages im Wochenplan (dann mit diesem Tag).

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { actionSheet } from './sheet.js';
import { prepareLate } from '../lib/late-workout.js';
import { navigate } from '../router.js';

export async function startLate(day = null) {
  const v = await actionSheet({
    title: $t('Welches Workout nachtragen?'),
    actions: [...db.state.templates.map((t) => ({ label: t.name, value: t.id, icon: 'dumbbell' })), { label: $t('Freies Workout'), value: 'free', icon: 'bolt' }],
  });
  if (!v) return false;
  prepareLate(v === 'free' ? null : db.template(v), day);
  navigate('#/nachtragen');
  return true;
}
