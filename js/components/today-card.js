// Kachel „Heute“ auf Start (Teil von „Plan, Sport und Balance“, lib/trial.js): alles, was heute ansteht, je Einheit eine Zeile.
// - Krafttraining: nur der Name, darunter, ob man dafuer erholt ist, und ein runder Knopf zum Starten. Was in dieser Woche schon
//   dran war, steht nie da (todayGym in lib/week.js); Verpasstes nur an dem Tag, an dem es am besten passt.
// - Sport: Uhrzeit und die zwei Antworten „Heute nicht“ | „Ich gehe hin“ (Wunsch des Nutzers), danach „Nein“ | „Ja, war da“.
// - Ist nichts mehr zu tun, eine Zeile mit dem, was als Naechstes kommt.
// - Darunter hoechstens ein Hinweis in einer Zeile, wenn er heute zaehlt; was man tun kann, steht im Wochenplan, wohin die Kachel fuehrt.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { realWeek, todayGym, weekHint, fitDays, sportReady, regionText, itemName } from '../lib/week.js';
import { boxOf, subOf } from './week-parts.js';
import { bits } from './plan-parts.js';
import { sportHref } from './sport-card.js';
import { sports, sportId, sportIcon, cardState, nextSlot, dayLabel, sportOf, slotMin, eventKind, weekdayIdx, WEEKDAYS_SHORT } from '../lib/sport.js';
import { pauseOn, pauses } from '../lib/streak.js';
import { dateKey, fmtDateShort, fmtSpan, fromKey } from '../lib/format.js';
import { esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const row = ({ box, href, zoom = '', title, sub = '', right = '', acts = '', cls = '' }) => `<div class="td-row ${cls}"${zoom ? ` data-zoom="${esc(zoom)}"` : ''}>${box}
      <a class="grow" href="${esc(href)}"${zoom ? ` data-zoom="${esc(zoom)}"` : ''}><strong>${esc(title)}</strong>${sub ? `<small>${sub}</small>` : ''}</a>${right}
    </div>${acts ? `<div class="btn-row td-acts">${acts}</div>` : ''}`;
const box = (sym, cls) => `<span class="pbox ${cls}" aria-hidden="true">${icon(sym)}</span>`;
/** „erholt“ oder „Beine noch müde“ */
const fresh = (tired) => (tired.length ? `<span class="td-tired nowrap">${$t`${regionText(tired)} noch müde`}</span>` : `<span class="td-fresh nowrap">${$t('erholt')}</span>`);
const play = (t, label) => `<button class="td-play" type="button" data-today="${esc(t.id)}" aria-label="${label}">${icon('play')}</button>`;

function gymRow(g, now) {
  const t = g.t, zoom = `tpl-${t.id}`, href = `#/workouts/${t.id}`;
  const fit = fitDays(g.slot || { day: -1, ts: [t], t }, now)[0];
  const lead = g.kind === 'late' ? `<span class="nowrap">${$t`von ${WEEKDAYS_SHORT[g.slot.day]}`}</span>` : g.kind === 'pick' ? `<span class="nowrap">${$t('Vorschlag für heute')}</span>` : '';
  const light = g.slot && g.slot.light ? `<span class="nowrap">${$t('diesmal leichter')}</span>` : '';
  return row({ box: box('dumbbell', 'gym'), href, zoom, title: t.name, sub: [lead, light, fresh(fit ? fit.tired : [])].filter(Boolean).join('\u2003'), right: play(t, g.kind === 'late' ? $t`„${esc(t.name)}“ nachholen` : $t`„${esc(t.name)}“ starten`) });
}

/** Frage zum Sport: heute vor dem Training, sonst danach -> { ask, html } oder null */
export function sportAsk(sp, now = new Date()) {
  const st = cardState(now, sp), href = sportHref(sp);
  if (st.kind === 'done') return null; // steht bei dem, was heute schon war
  if (st.kind !== 'today' && st.kind !== 'ask') return null;
  const o = st.occ, u = o.slot, ask = st.kind === 'ask', name = (u.name || '').trim() || sp.name;
  const b = (act, label, primary) => `<button class="btn btn-sm ${primary ? '' : 'btn-secondary'}" type="button" data-sport="${act}" data-date="${o.date}" data-start="${o.start}" data-min="${slotMin(u)}" data-slot="${esc(u.id)}" data-of="${esc(sportId(sp))}">${label}</button>`;
  const ready = ask ? null : sportReady(sp, now), isToday = o.date === dateKey(now);
  return { ask, html: row({
    box: box(u.event ? 'trophy' : sportIcon(sp), u.event ? 'event' : 'sport'), href, zoom: 'sport',
    title: ask ? (u.event ? $t`Warst du beim ${eventKind(u.event)}?` : $t('Warst du beim Training?')) : name,
    sub: [ask ? `<span class="nowrap">${esc(isToday ? name : `${dayLabel(o.startAt, now)}, ${name}`)}</span>` : '', `<span class="nowrap">${esc(fmtSpan(o.start, o.end))}</span>`, ready && ready.tired.length && ready.unit.id === u.id && ready.from && ready.from.real ? fresh(ready.tired) : ''].filter(Boolean).join('\u2003'),
    acts: ask ? b('skip', $t('Nein'), false) + b('go', $t('Ja, war da'), true) : b('skip', $t('Heute nicht'), false) + b('go', $t('Ich gehe hin'), true),
  }) };
}

/** Was als Naechstes kommt: Workout oder Sport, je nachdem, was frueher ist; ein Turnier geht dem Workout am selben Tag vor */
function nextText(g, now) {
  const gym = g && g.next, s = nextSlot(now);
  const sportDay = s && s.date > dateKey(now) ? s : null;
  if (gym && (!sportDay || (gym.date <= sportDay.startAt && !(sportDay.slot.event && sportDay.date === dateKey(gym.date))))) return $t`Als Nächstes: <strong>${esc(gym.t.name)}</strong>, ${gym.inDays > 6 ? esc(fmtDateShort(gym.date)) : esc(dayLabel(gym.date, now))}`;
  if (sportDay) return $t`Als Nächstes: <strong>${esc((sportDay.slot.name || '').trim() || sportOf(sportDay.slot).name)}</strong>, ${esc(dayLabel(sportDay.startAt, now))}`;
  return '';
}

/** -> HTML der Kachel oder '' (nichts geplant und nichts zu sagen) */
export function todayCard(now = new Date()) {
  const key = dateKey(now), pause = pauseOn(key, pauses());
  const g = pause ? null : todayGym(now);
  const day = realWeek(now, now).days[weekdayIdx(now)];
  // Was heute schon war: gruen, wie im Wochenplan
  const was = day.items.filter((x) => x.state === 'done').map((x) => row({
    box: boxOf(x), href: x.kind === 'gym' ? `#/verlauf/${x.sess.id}` : sportHref(x.sp), title: itemName(x), sub: bits(x.kind === 'gym' ? subOf(x) : subOf(x).slice(0, 1)), cls: 'was',
    right: x.kind === 'gym' ? '' : `<button class="icon-btn plain" type="button" data-sport-undo="${esc(x.entry.id)}" aria-label="${$t('Rückgängig')}">${icon('undo')}</button>`,
  }));
  const units = sports().map((sp) => sportAsk(sp, now)).filter(Boolean).sort((a, b) => b.ask - a.ask);
  const gym = g && ['open', 'pick', 'late'].includes(g.kind) ? gymRow(g, now) : '';
  const todo = [...units.filter((u) => u.ask).map((u) => u.html), gym, ...units.filter((u) => !u.ask).map((u) => u.html)].filter(Boolean);
  const busy = !!db.activeSession(), next = todo.length || busy ? '' : nextText(g, now); // solange eins laeuft, ist der Tag nicht geschafft
  if (!todo.length && !was.length && !next && !pause) return '';
  const done = !todo.length && !busy && was.length > 0;
  const h = todo.length ? weekHint(now) : null;
  const head = pause ? $t('Pause##Streak') : todo.length || busy ? $t('Heute') : done ? $t('Für heute geschafft') : $t('Heute frei');
  return `<section class="card tile td-tile ${done ? 'week-done' : ''}">
      <a class="stretch-link" href="#/wochenplan" data-zoom="wochenplan" aria-label="${$t('Wochenplan öffnen')}"></a>
      <span class="tile-head">${icon(done ? 'check' : 'calendar')}<span class="grow">${head}</span>${icon('chevronRight', 'chev')}</span>
      ${todo.join('')}${was.join('')}
      ${pause ? `<span class="td-next">${$t`Bis ${esc(fmtDateShort(fromKey(pause.to)))}. Deine Streak wartet so lange.`}</span>` : next ? `<span class="td-next">${next}</span>` : ''}
      ${h && h.line ? `<span class="td-hint">${icon(h.icon)}<span class="grow">${esc(h.line)}</span></span>` : ''}
    </section>`;
}
