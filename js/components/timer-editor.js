// Regler eines Timers: Art, Zeiten, Runden, Vorlauf und Uebungen. Steht auf der Timer-Seite in der Karte und im Blatt
// „Timer hinzufuegen“ (views/timer.js). Er kennt weder Start noch Speichern, das machen die Seiten.
//
// timerEditor(box, { cfg, more, onChange, onMore }) -> { cfg (lesen), load(timer), redraw(), off() }

import { $t } from '../lib/i18n.js';
import { openSheet } from './sheet.js';
import { KINDS, KIND_BASE, BASE } from '../data/timers.js';
import { schedule, totals } from '../lib/timer.js';
import { fmtStopwatch } from '../lib/format.js';
import { rollSwap } from '../lib/roll.js';
import { on, esc, clamp } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

// Nur die beiden Abkuerzungen brauchen ein Wort dazu
const HINT = {
  emom: $t('Jede Runde beginnt zum festen Takt. Bist du früher fertig, hast du bis dahin Pause.'),
  amrap: $t('So viele Runden wie möglich in der Zeit. Jede geschaffte Runde tippst du an.'),
};
// Regler: [Feld, Beschriftung, kleinster und groesster Wert, Zeit?]
const F = {
  work: ['work', $t('Arbeit'), 1, 3600, true],
  rest: ['rest', $t('Pause##Satzpause'), 0, 1800, true],
  rounds: ['rounds', $t('Runden'), 1, 99],
  every: ['work', $t('Neue Runde alle'), 5, 1800, true],
  time: ['work', $t('Zeit'), 30, 7200, true],
  sets: ['sets', $t('Sätze##Spalte'), 1, 20],
  setRest: ['setRest', $t('Satzpause'), 0, 1800, true],
  prep: ['prep', $t('Vorlauf'), 0, 120, true],
};
const MAIN = { interval: ['work', 'rest', 'rounds'], emom: ['every', 'rounds'], amrap: ['time'], watch: [] };

/** Immer Minuten:Sekunden („0:20“, „1:00“): So steht jede Ziffer an ihrem Platz und kann rollen */
const sec = (s) => fmtStopwatch(s * 1000);
const roundsText = (n) => (n === 1 ? $t('1 Runde') : $t`${n} Runden`);
const setsText = (n) => (n === 1 ? $t('1 Satz') : $t`${n} Sätze##Timer`);

/** Kurzfassung eines Timers fuer die Listen */
export function timerFacts(c) {
  if (c.kind === 'watch') return $t('zählt hoch');
  if (c.kind === 'amrap') return sec(c.work);
  if (c.kind === 'emom') return [$t`alle ${sec(c.work)}`, roundsText(c.rounds)].join('\u2003');
  return [c.rest ? `${sec(c.work)} / ${sec(c.rest)}` : sec(c.work), roundsText(c.rounds), c.sets > 1 ? setsText(c.sets) : ''].filter(Boolean).join('\u2003');
}

const FIELDS = { interval: ['work', 'rest', 'rounds', 'sets'], emom: ['work', 'rounds'], amrap: ['work'], watch: [] };
export const sameTimer = (a, b) => a.kind === b.kind && FIELDS[a.kind].every((f) => a[f] === b[f])
  && (a.kind !== 'interval' || a.sets === 1 || a.setRest === b.setRest) && (a.names || []).join('\n') === (b.names || []).join('\n');

/** Naechster runder Wert: bis 10 s in Sekunden, dann in 5er-, 15er-, 30er- und Minutenschritten */
function nudge(v, dir, isTime) {
  if (!isTime) return v + dir;
  const u = dir > 0 ? v : v - 1;
  const step = u < 10 ? 1 : u < 60 ? 5 : u < 180 ? 15 : u < 600 ? 30 : 60;
  return dir > 0 ? (Math.floor(v / step) + 1) * step : (Math.ceil(v / step) - 1) * step;
}

/** Genauer Wert: Minuten und Sekunden bzw. eine Anzahl. -> Zahl oder null */
function valueSheet([, label, min, max, isTime], value) {
  return new Promise((resolve) => {
    const field = (id, l, v) => `<label class="field"><span class="field-label">${l}</span><input class="input tm-num" id="${id}" type="text" inputmode="numeric" maxlength="3" autocomplete="off" enterkeyhint="done" value="${v}"></label>`;
    const s = openSheet({
      title: label,
      body: `<div class="${isTime ? 'grid-2' : ''}">${isTime
        ? field('tm-min', $t('Minuten'), Math.floor(value / 60)) + field('tm-sec', $t('Sekunden'), value % 60)
        : field('tm-n', $t('Anzahl'), value)}</div>
        <button class="btn mt-16" type="button" data-ok>${$t('Übernehmen')}</button>`,
      onClose: (r) => resolve(typeof r === 'number' ? r : null),
    });
    const num = (id) => parseInt((s.body.querySelector(id) || {}).value, 10) || 0;
    const ok = () => s.close(clamp(isTime ? num('#tm-min') * 60 + num('#tm-sec') : num('#tm-n'), min, max));
    s.body.addEventListener('focusin', (e) => { if (e.target.select) e.target.select(); });
    s.body.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
    s.body.querySelector('[data-ok]').addEventListener('click', ok);
  });
}

export function timerEditor(box, { cfg = null, more = false, onChange = () => {}, onMore = () => {} } = {}) {
  // Je Art ein Entwurf, damit ein Blick auf EMOM die Intervalle nicht verstellt
  const drafts = Object.fromEntries(Object.entries(KIND_BASE).map(([k, v]) => [k, { ...v }]));
  let c = drafts.interval;
  const take = (t) => {
    c = { ...BASE, ...KIND_BASE[t.kind], ...t, names: [...(t.names || [])] };
    delete c.id; delete c.name; delete c.for;
    for (const [f, , min, max] of Object.values(F)) if (f !== 'work') c[f] = clamp(Math.round(Number(c[f])) || 0, min, max);
    c.work = clamp(Math.round(Number(c.work)) || 0, c.kind === 'watch' ? 0 : 1, 7200);
    drafts[c.kind] = c;
  };
  if (cfg) take(cfg);

  // ---------- Zeichnen ----------
  const valueText = (key) => { const [f, , , , isTime] = F[key]; return isTime ? sec(c[f]) : String(c[f]); };
  const valueLabel = (key) => $t`${F[key][1]}: ${valueText(key)}, genau eingeben`;
  const rowHTML = (key) => {
    const [f, label, min, max] = F[key];
    const v = c[f];
    return `<div class="tm-row" data-row="${key}" ${key === 'setRest' && c.sets < 2 ? 'hidden' : ''}><span class="grow">${label}</span>
      <div class="stepper" role="group" aria-label="${esc(label)}">
        <button type="button" data-step="${key}" data-dir="-1" ${v <= min ? 'disabled' : ''} aria-label="${$t`${esc(label)} verringern`}">${icon('minus')}</button>
        <button type="button" class="tm-val" data-value="${key}" aria-label="${valueLabel(key)}"><span data-roll="tm-${key}">${valueText(key)}</span></button>
        <button type="button" data-step="${key}" data-dir="1" ${v >= max ? 'disabled' : ''} aria-label="${$t`${esc(label)} erhöhen`}">${icon('plus')}</button>
      </div></div>`;
  };
  const moreKeys = () => (c.kind === 'interval' ? ['sets', 'setRest', 'prep'] : ['prep']);
  const withNames = () => c.kind === 'interval' || c.kind === 'emom';
  /** Was unter „Mehr einstellen“ steht, solange es zu ist */
  const moreText = () => [
    c.kind === 'interval' && c.sets > 1 ? setsText(c.sets) : '',
    c.prep ? $t`Vorlauf ${sec(c.prep)}` : $t('ohne Vorlauf'),
    withNames() && c.names.length ? (c.names.length === 1 ? $t('1 Übung') : $t`${c.names.length} Übungen`) : '',
  ].filter(Boolean).join('\u2003');
  /** Der Ablauf als Streifen: Arbeit farbig, Pausen blass, in echter Laenge */
  const stripHTML = () => {
    if (c.kind === 'watch') return '';
    const list = schedule({ ...c, prep: 0 });
    return `<div class="tm-strip${list.length > 60 ? ' dense' : ''}" aria-hidden="true">${list.map((s) => `<i class="${s.phase}" style="flex-grow:${s.ms / 1000}"></i>`).join('')}</div>`;
  };
  const totalHTML = () => {
    if (c.kind === 'watch') return '';
    const t = totals(c);
    return `<p class="tm-total"><strong class="num" data-roll="tm-total">${fmtStopwatch(t.all)}</strong> ${$t('gesamt')}${t.work < t.all ? `\u2003<span class="num" data-roll="tm-sum">${fmtStopwatch(t.work)}</span> ${$t('Arbeit##Summe')}` : ''}</p>`;
  };
  const html = () => `
    <div class="seg" role="tablist" aria-label="${$t('Art des Timers')}">
      ${KINDS.map(([v, l]) => `<button type="button" data-kind="${v}" class="${c.kind === v ? 'on' : ''}" role="tab" aria-selected="${c.kind === v}">${l}</button>`).join('')}
    </div>
    ${HINT[c.kind] ? `<p class="tm-hint">${HINT[c.kind]}</p>` : ''}
    <div class="tm-rows">${MAIN[c.kind].map(rowHTML).join('')}</div>
    <button class="tm-more" type="button" data-more aria-expanded="${more}"><span class="grow">${$t('Mehr einstellen')}<small>${esc(moreText())}</small></span>${icon('chevronDown')}</button>
    <div class="info-fold ${more ? 'open' : ''}" ${more ? '' : 'inert'}><div class="info-fold-in">
      ${moreKeys().map(rowHTML).join('')}
      ${withNames() ? `<label class="field tm-names"><span class="field-label">${$t('Übungen, eine je Zeile (optional)')}</span>
        <textarea class="input" data-names rows="4" maxlength="600" placeholder="${$t('Burpees')}\n${$t('Kniebeugen')}\n${$t('Liegestütze')}">${esc(c.names.join('\n'))}</textarea></label>` : ''}
    </div></div>
    <div data-sum>${stripHTML()}${totalHTML()}</div>`;

  const redraw = () => rollSwap(box, (b) => { b.innerHTML = html(); });
  // Nach einem Reglerschritt nur die Werte setzen: Der gedrueckte Knopf muss stehen bleiben, sonst kommt sein Loslassen
  // auf dem iPhone womoeglich nicht an und der Wert liefe weiter
  const drawValues = () => {
    rollSwap(box, () => {
      box.querySelectorAll('[data-row]').forEach((row) => {
        const key = row.dataset.row, [f, , min, max] = F[key];
        const b = row.querySelector('.tm-val');
        b.firstElementChild.textContent = valueText(key);
        b.setAttribute('aria-label', valueLabel(key));
        row.querySelector('[data-dir="-1"]').disabled = c[f] <= min;
        row.querySelector('[data-dir="1"]').disabled = c[f] >= max;
        row.hidden = key === 'setRest' && c.sets < 2;
      });
      box.querySelector('.tm-more small').textContent = moreText();
      box.querySelector('[data-sum]').innerHTML = stripHTML() + totalHTML();
    });
    onChange(c);
  };
  box.innerHTML = html();

  // ---------- Bedienen ----------
  const change = (key, v) => {
    const [f, , min, max] = F[key];
    c[f] = clamp(v, min, max);
    drawValues();
  };
  // Gedrueckt halten zaehlt weiter
  let hold = null, held = false;
  const release = () => { clearTimeout(hold); hold = null; };
  const onDown = (e) => {
    const b = e.target.closest('[data-step]');
    if (!b || b.disabled || e.button > 0) return;
    const { step } = b.dataset, dir = Number(b.dataset.dir), [f, , min, max, isTime] = F[step];
    release();
    held = false;
    const again = () => {
      held = true;
      const v = clamp(nudge(c[f], dir, isTime), min, max);
      if (v === c[f]) { release(); return; }
      change(step, v);
      hold = setTimeout(again, 130);
    };
    hold = setTimeout(again, 450);
  };
  const ENDS = ['pointerup', 'pointercancel', 'scroll'];
  box.addEventListener('pointerdown', onDown);
  ENDS.forEach((t) => document.addEventListener(t, release, true));

  const offs = [
    on(box, 'click', '[data-kind]', (e, b) => { c = drafts[b.dataset.kind]; redraw(); onChange(c); }),
    on(box, 'click', '[data-step]', (e, b) => {
      if (held) { held = false; return; } // schon beim Halten gezaehlt
      const [f, , , , isTime] = F[b.dataset.step];
      change(b.dataset.step, nudge(c[f], Number(b.dataset.dir), isTime));
    }),
    on(box, 'click', '[data-value]', async (e, b) => {
      const key = b.dataset.value;
      const v = await valueSheet(F[key], c[F[key][0]]);
      if (v != null && box.isConnected) change(key, v);
    }),
    on(box, 'click', '[data-more]', (e, b) => {
      more = !more;
      const fold = b.nextElementSibling;
      fold.classList.toggle('open', more);
      fold.inert = !more;
      b.setAttribute('aria-expanded', more);
      onMore(more);
    }),
    // Beim Tippen nur merken; Streifen und Listen ziehen nach, wenn das Feld verlassen wird
    on(box, 'input', '[data-names]', (e, t) => { c.names = t.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30); }),
    // Beim Zirkel eine Runde je Uebung. Etwas spaeter zeichnen: Der Tipp, der das Feld verliess, gilt vielleicht einem Knopf
    on(box, 'change', '[data-names]', () => {
      if (c.kind === 'interval' && c.names.length > 1) c.rounds = c.names.length;
      setTimeout(() => { if (box.isConnected && box.querySelector('.tm-more')) drawValues(); }, 300);
    }),
  ];
  return {
    get cfg() { return c; },
    load(t) { take(t); redraw(); },
    redraw,
    off() {
      offs.forEach((f) => f());
      release();
      box.removeEventListener('pointerdown', onDown);
      ENDS.forEach((t) => document.removeEventListener(t, release, true));
    },
  };
}
