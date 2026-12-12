// Start-Karte des Hauptsports: mit einem Tipp eintragen, ob man beim Training war oder gerade hingeht.
// Was sie fragt, entscheidet cardState() in lib/sport.js:
// - heute Training, noch nicht vorbei: „Heute nicht“ | „Ich gehe hin“
// - ein Termin ist vorbei und unbeantwortet: „Nein“ | „Ja, war da“
// - sonst: „War heute da“ | „Gehe jetzt hin“, dazu der naechste Termin
// - heute eingetragen: Haekchen und „Rückgängig“
// Der Kopf fuehrt zur Seite „Hauptsport“ (geht aus der Karte auf).

import { sport, cardState, logSport, removeSportEntry, nowStart, defaultMin, dayLabel, entryStart, entryEnd, sportIcon } from '../lib/sport.js';
import { fmtRelDay, fmtTime, fromKey, dateKey } from '../lib/format.js';
import { on, esc, toast } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const span = (o) => `${o.start}–${o.end} Uhr`;
const btn = (act, label, primary, o) => `<button class="btn btn-sm ${primary ? '' : 'btn-secondary'}" type="button" data-sport="${act}"${o ? ` data-date="${o.date}" data-start="${o.start}" data-min="${o.min}"` : ''}>${esc(label)}</button>`;

export function sportCardHTML(now = new Date()) {
  const sp = sport();
  if (!sp) return '';
  const st = cardState(now);
  let q, sub, actions;
  switch (st.kind) {
    case 'done': {
      const e = st.entry;
      return `<section class="card sport-card" data-zoom="sport">
        ${headHTML(sp)}
        <div class="sport-done">
          <span class="sport-check">${icon('check')}</span>
          <span class="grow"><strong>Heute beim Training</strong><small>${esc(fmtTime(entryStart(e)))}–${esc(fmtTime(entryEnd(e)))} Uhr · zählt für die Erholung</small></span>
          <button class="btn-text btn-sm" type="button" data-sport-undo="${esc(e.id)}">Rückgängig</button>
        </div>
      </section>`;
    }
    case 'today':
      q = 'Heute ist Training';
      sub = span(st.occ);
      actions = btn('skip', 'Heute nicht', false, st.occ) + btn('go', 'Ich gehe hin', true, st.occ);
      break;
    case 'ask':
      q = 'Warst du beim Training?';
      sub = `${dayLabel(st.occ.startAt, now)}, ${span(st.occ)}`;
      actions = btn('skip', 'Nein', false, st.occ) + btn('go', 'Ja, war da', true, st.occ);
      break;
    default: {
      const n = st.next, l = st.last;
      q = n ? `Nächstes Training: ${dayLabel(n.startAt, now)}` : 'Warst du heute beim Training?';
      sub = n ? `${span(n)}${l ? ` · zuletzt ${fmtRelDay(fromKey(l.date), now)}` : ''}`
        : l ? `Zuletzt ${fmtRelDay(fromKey(l.date), now)}` : 'Ein Tipp genügt zum Eintragen.';
      actions = btn('was', 'War heute da', false) + btn('now', 'Gehe jetzt hin', true);
    }
  }
  return `<section class="card sport-card" data-zoom="sport">
    ${headHTML(sp)}
    <div class="sport-q"><strong>${esc(q)}</strong><small>${esc(sub)}</small></div>
    <div class="btn-row sport-actions">${actions}</div>
  </section>`;
}

function headHTML(sp) {
  return `<a class="sport-head" href="#/sport" aria-label="${esc(sp.name)}: Hauptsport ansehen">
    <span class="icon-disc sport sm">${icon(sportIcon(sp))}</span>
    <span class="grow">${esc(sp.name)}</span>${icon('chevronRight', 'chev')}
  </a>`;
}

/** Knoepfe der Karte verdrahten (einmal je Ansicht; die Karte darf neu gezeichnet werden) */
export function bindSportCard(root) {
  const offs = [
    on(root, 'click', '[data-sport]', async (e, b) => {
      const sp = sport();
      if (!sp) return;
      const now = new Date();
      const act = b.dataset.sport;
      const today = dateKey(now);
      if (act === 'go') {
        await logSport({ date: b.dataset.date, start: b.dataset.start, min: Number(b.dataset.min) });
        toast(b.dataset.date === today && entryStart({ date: b.dataset.date, start: b.dataset.start }) > now ? 'Eingetragen – viel Spaß!' : `${sp.name} eingetragen`);
      } else if (act === 'skip') {
        await logSport({ date: b.dataset.date, start: b.dataset.start, min: Number(b.dataset.min), status: 'skipped' });
        toast('Okay, nicht eingetragen');
      } else if (act === 'was') {
        const min = defaultMin(sp);
        await logSport({ date: today, start: nowStart(now, min), min });
        toast(`${sp.name} eingetragen`);
      } else if (act === 'now') {
        await logSport({ date: today, start: nowStart(now), min: defaultMin(sp) });
        toast('Eingetragen – viel Spaß!');
      }
    }),
    on(root, 'click', '[data-sport-undo]', async (e, b) => {
      await removeSportEntry(b.dataset.sportUndo);
      toast('Eintrag entfernt');
    }),
  ];
  return () => offs.forEach((f) => f());
}
