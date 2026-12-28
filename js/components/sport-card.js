// Start-Karte des Hauptsports. Sie fragt nur an Tagen mit Training, dann steht sie oben (unter
// „Workout starten“); sonst zeigt sie weiter unten nur den naechsten Termin. Was sie zeigt, entscheidet
// cardState() in lib/sport.js:
// - heute Training, noch nicht vorbei: „Heute nicht“ | „Ich gehe hin“                       (oben)
// - ein Termin ist vorbei und unbeantwortet: „Nein“ | „Ja, war da“                          (oben)
// - heute eingetragen: Haekchen und „Rückgängig“                                            (unten)
// - sonst: naechster Termin und wann zuletzt, ohne Knoepfe                                  (unten)
// Nachtragen geht auf der Seite „Hauptsport“. Die ganze Karte fuehrt dorthin (geht aus der Karte auf).

import { $t } from '../lib/i18n.js';
import { sports, sportId, sportById, sportLog, cardState, logSport, removeSportEntry, restoreSportEntry, dayLabel, entryStart, entryEnd, sportIcon, occText, slotOf, eventKind, nextText } from '../lib/sport.js';
import { fmtRelDay, fmtSpan, fmtTimeSpan, fromKey, dateKey } from '../lib/format.js';
import { on, esc, toast } from '../lib/dom.js';
import { undoBar } from './undo.js';
import { icon } from '../lib/icons.js';

const btn = (act, label, primary, o) => `<button class="btn btn-sm ${primary ? '' : 'btn-secondary'}" type="button" data-sport="${act}" data-date="${o.date}" data-start="${o.start}" data-min="${o.min}" data-slot="${esc(o.slot ? o.slot.id : '')}" data-of="${esc((o.slot && o.slot.sportId) || 'main')}">${esc(label)}</button>`;
/** Die zwei Antworten: vor dem Training oder danach */
const answers = ({ kind, occ }) => (kind === 'today' ? btn('skip', $t('Heute nicht'), false, occ) + btn('go', $t('Ich gehe hin'), true, occ)
  : btn('skip', $t('Nein'), false, occ) + btn('go', $t('Ja, war da'), true, occ));
/** Seite einer Sportart */
export const sportHref = (sp) => (sp === sports()[0] ? '#/sport' : `#/sport/${sportId(sp)}`);
/** „beim Training“, „beim Spiel“ oder „beim Turnier“ */
const atWhat = (slot) => (slot && slot.event ? $t`beim ${eventKind(slot.event)}` : $t('beim Training'));
const unitName = (o) => (o.slot && (o.slot.name || '').trim()) || '';
const cap = (t) => t[0].toUpperCase() + t.slice(1);

/**
 * In Erprobung (lib/trial.js „today“): der Hauptsport in der Kachel „Heute dran“ (views/home.js), je Sportart, die heute
 * etwas fragt -> [{ sp, html }]. Antworten wie auf der eigenen Karte („Heute nicht“ | „Ich gehe hin“, Wunsch des Nutzers).
 * Name und Ort der Einheit stehen auf der Sportseite. done: auch zeigen, was fuer heute schon eingetragen ist.
 */
export function sportRows(now = new Date(), { done = false } = {}) {
  const row = (sp, sym, title, sub, { right = '', actions = '' }) => ({ sp, html: `<div class="today-sport" data-zoom="sport"><div class="today-s-top">${sym}
      <a class="grow" href="${sportHref(sp)}"><strong>${esc(title)}</strong><small>${sub.map((x) => `<span class="nowrap">${esc(x)}</span>`).join('\u2003')}</small></a>${right}</div>
      ${actions ? `<div class="btn-row sport-actions">${actions}</div>` : ''}</div>` });
  return sports().map((sp) => {
    const st = cardState(now, sp), o = st.occ, disc = `<span class="icon-disc sport sm">${icon(sportIcon(sp))}</span>`;
    if (st.kind === 'today') return row(sp, disc, o.slot.event ? cap(eventKind(o.slot.event)) : sp.name, [fmtSpan(o.start, o.end)], { actions: answers(st) });
    if (st.kind === 'ask') return row(sp, disc, $t`Warst du ${atWhat(o.slot)}?`, [dayLabel(o.startAt, now), fmtSpan(o.start, o.end)], { actions: answers(st) });
    if (st.kind !== 'done' || !done) return null;
    const e = st.entry;
    return row(sp, `<span class="sport-check">${icon('check')}</span>`, $t`Heute ${atWhat(slotOf(e, sp))}`, [fmtTimeSpan(entryStart(e), entryEnd(e))],
      { right: `<button class="btn-text btn-sm" type="button" data-sport-undo="${esc(e.id)}">${$t('Rückgängig')}</button>` });
  }).filter(Boolean);
}

/** Eine Karte je Sportart, die mit einer Frage zuerst, ohne die in skip -> { top: true, wenn heute eine etwas fragt (steht dann oben), html } */
export function sportCard(now = new Date(), skip = []) {
  const cards = sports().filter((sp) => !skip.includes(sp)).map((sp) => oneCard(sp, now)).sort((a, b) => b.top - a.top);
  return { top: cards.some((c) => c.top), html: cards.map((c) => c.html).join('') };
}

function oneCard(sp, now) {
  const st = cardState(now, sp);
  let q, sub, actions = '', top = true;
  switch (st.kind) {
    case 'done': {
      const e = st.entry;
      const slot = slotOf(e, sp);
      const name = (slot && slot.name) || '';
      return { top: false, html: `<section class="card sport-card" data-zoom="sport">
        ${headHTML(sp)}
        <div class="sport-done">
          <span class="sport-check">${icon('check')}</span>
          <span class="grow"><strong>${$t`Heute ${atWhat(slot)}`}</strong><small>${name.trim() ? `${esc(name.trim())}\u2003` : ''}${esc(fmtTimeSpan(entryStart(e), entryEnd(e)))}\u2003${$t('zählt für die Erholung')}</small></span>
          <button class="btn-text btn-sm" type="button" data-sport-undo="${esc(e.id)}">${$t('Rückgängig')}</button>
        </div>
      </section>` };
    }
    case 'today': {
      const n = unitName(st.occ);
      q = n ? $t`Heute: ${n}` : $t('Heute ist Training');
      sub = occText(st.occ);
      actions = answers(st);
      break;
    }
    case 'ask': {
      const n = unitName(st.occ);
      q = $t`Warst du ${atWhat(st.occ.slot)}?`;
      sub = `${dayLabel(st.occ.startAt, now)}${n ? `\u2003${n}` : ''}\u2003${occText(st.occ)}`;
      actions = answers(st);
      break;
    }
    default: {
      const nx = st.next, l = st.last;
      top = false;
      const last = l ? $t`zuletzt ${fmtRelDay(fromKey(l.date), now)}` : '';
      if (nx) {
        const n = unitName(nx);
        q = `${cap(nextText(nx.slot.event))}: ${dayLabel(nx.startAt, now)}`;
        sub = [n, occText(nx), last].filter(Boolean).join('\u2003');
      } else if ((sp.schedule || []).length) {
        q = $t('Kein Training in den nächsten Tagen');
        sub = last ? last[0].toUpperCase() + last.slice(1) : '';
      } else {
        q = $t('Noch keine Trainingszeiten');
        sub = $t('Trag sie ein, dann fragt die Startseite an Trainingstagen, ob du da warst.');
      }
    }
  }
  return { top, html: `<section class="card sport-card ${actions ? '' : 'quiet'}" data-zoom="sport">
    ${headHTML(sp)}
    <div class="sport-q"><strong>${esc(q)}</strong>${sub ? `<small>${esc(sub)}</small>` : ''}</div>
    ${actions ? `<div class="btn-row sport-actions">${actions}</div>` : ''}
  </section>` };
}

function headHTML(sp) {
  return `<a class="stretch-link" href="${sportHref(sp)}" aria-label="${$t`${esc(sp.name)} ansehen`}"></a>
  <div class="sport-head">
    <span class="icon-disc sport sm">${icon(sportIcon(sp))}</span>
    <span class="grow">${esc(sp.name)}</span>${icon('chevronRight', 'chev')}
  </div>`;
}

/** Knoepfe der Karte verdrahten (einmal je Ansicht; die Karte darf neu gezeichnet werden) */
export function bindSportCard(root) {
  const offs = [
    on(root, 'click', '[data-sport]', async (e, b) => {
      const sp = sportById(b.dataset.of);
      if (!sp) return;
      const now = new Date();
      const act = b.dataset.sport;
      const entry = { date: b.dataset.date, start: b.dataset.start, min: Number(b.dataset.min), slotId: b.dataset.slot || null, sportId: b.dataset.of };
      if (act === 'go') {
        await logSport(entry);
        toast(entry.date === dateKey(now) && entryStart(entry) > now ? $t('Eingetragen – viel Spaß!') : $t`${sp.name} eingetragen`);
      } else if (act === 'skip') {
        await logSport({ ...entry, status: 'skipped' });
        toast($t('Okay, nicht eingetragen'));
      }
    }),
    on(root, 'click', '[data-sport-undo]', async (e, b) => {
      const old = sportLog().find((x) => x.id === b.dataset.sportUndo);
      await removeSportEntry(b.dataset.sportUndo);
      if (old) undoBar($t('Eintrag entfernt'), () => restoreSportEntry(old));
    }),
  ];
  return () => offs.forEach((f) => f());
}
