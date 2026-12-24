// Timer (#/timer): Intervall, EMOM, AMRAP oder Stoppuhr einstellen und starten. Oben die Karte mit den zwei, drei
// Werten, auf die es ankommt; Saetze, Vorlauf und Uebungen stehen eingeklappt darunter. Dann eigene und fertige Timer
// (data/timers.js): Tippen uebernimmt einen in die Karte, der Play-Knopf rechts startet ihn sofort.
// Der laufende Timer hat eine eigene Seite (timer-run.js), Ablauf und Uhr stehen in lib/timer.js.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { openSheet, actionSheet, confirmSheet } from '../components/sheet.js';
import { undoBar } from '../components/undo.js';
import { KINDS, KIND_BASE, BASE, sportTimers, gymTimers } from '../data/timers.js';
import { schedule, totals, startTimer, timerActive } from '../lib/timer.js';
import { soundMode, wakeSound, play, say, hasVoice } from '../lib/timer-sound.js';
import { sport } from '../lib/sport.js';
import { fmtStopwatch } from '../lib/format.js';
import { rollSwap } from '../lib/roll.js';
import { on, esc, uid, toast, clamp } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';

const HINT = {
  interval: $t('Arbeit und Pause im Wechsel, zum Beispiel für HIIT, Zirkel oder Boxrunden.'),
  emom: $t('Jede Runde beginnt zum festen Takt. Bist du früher fertig, hast du bis dahin Pause.'),
  amrap: $t('So viele Runden wie möglich in der Zeit. Jede geschaffte Runde tippst du an.'),
  watch: $t('Zählt hoch, bis du beendest. Zwischenzeiten nimmst du mit einem Tipp.'),
};
const KIND_NAME = Object.fromEntries(KINDS);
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
const SOUNDS = [['tone', $t('Töne')], ['voice', $t('Töne und Stimme')], ['off', $t('Aus')]];

/** „20 s“, „3 min“ oder „1:30“ */
const sec = (s) => (s < 60 ? `${s} s` : s % 60 ? fmtStopwatch(s * 1000) : `${s / 60} min`);
const roundsText = (n) => (n === 1 ? $t('1 Runde') : $t`${n} Runden`);
const setsText = (n) => (n === 1 ? $t('1 Satz') : $t`${n} Sätze##Timer`);

/** Kurzfassung eines Timers fuer die Listen */
function factsOf(c) {
  if (c.kind === 'watch') return $t('zählt hoch');
  if (c.kind === 'amrap') return sec(c.work);
  if (c.kind === 'emom') return [$t`alle ${sec(c.work)}`, roundsText(c.rounds)].join('\u2003');
  return [c.rest ? `${sec(c.work)} / ${sec(c.rest)}` : sec(c.work), roundsText(c.rounds), c.sets > 1 ? setsText(c.sets) : ''].filter(Boolean).join('\u2003');
}

const FIELDS = { interval: ['work', 'rest', 'rounds', 'sets'], emom: ['work', 'rounds'], amrap: ['work'], watch: [] };
const same = (a, b) => a.kind === b.kind && FIELDS[a.kind].every((f) => a[f] === b[f])
  && (a.kind !== 'interval' || a.sets === 1 || a.setRest === b.setRest) && (a.names || []).join('\n') === (b.names || []).join('\n');
const own = () => db.state.settings.timers || [];
const ready = () => { const sp = sport(); return [...sportTimers(sp), ...gymTimers(sp)]; };
/** Name eines Timers: der eines gleichen fertigen oder eigenen, sonst die Art */
const nameOf = (c) => ([...own(), ...ready()].find((t) => same(t, c)) || {}).name || KIND_NAME[c.kind];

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

/** Name fuer einen eigenen Timer -> Text oder null */
function nameSheet(title, value) {
  return new Promise((resolve) => {
    const s = openSheet({
      title,
      body: `<input class="input" id="tm-name" type="text" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="${$t('z. B. Beine zum Schluss')}" value="${esc(value)}" aria-label="${$t('Name')}">
        <button class="btn mt-16" type="button" data-ok>${$t('Speichern')}</button>`,
      onClose: (r) => resolve(typeof r === 'string' ? r : null),
    });
    const inp = s.body.querySelector('#tm-name');
    const ok = () => { const v = inp.value.trim().replace(/\s+/g, ' '); if (v) s.close(v); else inp.focus(); };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
    s.body.querySelector('[data-ok]').addEventListener('click', ok);
  });
}

let more = false; // „Mehr einstellen“ bleibt offen, solange die App laeuft

export function render(root) {
  root.classList.add('has-topbar');
  // Je Art ein Entwurf, damit ein Blick auf EMOM die Intervalle nicht verstellt
  const drafts = Object.fromEntries(Object.entries(KIND_BASE).map(([k, v]) => [k, { ...v }]));
  let c = drafts.interval;
  const load = (t) => {
    c = { ...BASE, ...KIND_BASE[t.kind], ...t, names: [...(t.names || [])] };
    delete c.id; delete c.name;
    for (const [f, , min, max] of Object.values(F)) if (f !== 'work') c[f] = clamp(Math.round(Number(c[f])) || 0, min, max);
    c.work = clamp(Math.round(Number(c.work)) || 0, c.kind === 'watch' ? 0 : 1, 7200);
    drafts[c.kind] = c;
  };
  if (db.state.settings.timerLast) load(db.state.settings.timerLast);

  // ---------- Zeichnen ----------
  const valueText = (key) => { const [f, , , , isTime] = F[key]; return !isTime ? String(c[f]) : c[f] ? sec(c[f]) : $t('keine##Pause'); };
  const valueLabel = (key) => $t`${F[key][1]}: ${valueText(key)}, genau eingeben`;
  const rowHTML = (key) => {
    const [f, label, min, max] = F[key];
    const v = c[f];
    return `<div class="tm-row" data-row="${key}" ${key === 'setRest' && c.sets < 2 ? 'hidden' : ''}><span class="grow">${label}</span>
      <div class="stepper" role="group" aria-label="${esc(label)}">
        <button type="button" data-step="${key}" data-dir="-1" ${v <= min ? 'disabled' : ''} aria-label="${$t`${esc(label)} verringern`}">${icon('minus')}</button>
        <button type="button" class="tm-val" data-value="${key}" aria-label="${valueLabel(key)}"><span data-roll="tm-${f}">${valueText(key)}</span></button>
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
    return `<p class="tm-total"><strong class="num" data-roll="tm-total">${fmtStopwatch(t.all)}</strong> ${$t('gesamt')}${t.work < t.all ? `\u2003<span class="num" data-roll="tm-work">${fmtStopwatch(t.work)}</span> ${$t('Arbeit##Summe')}` : ''}</p>`;
  };
  const canSave = () => c.kind !== 'watch' && !own().some((t) => same(t, c));
  const setupHTML = () => `
    <div class="seg" role="tablist" aria-label="${$t('Art des Timers')}">
      ${KINDS.map(([v, l]) => `<button type="button" data-kind="${v}" class="${c.kind === v ? 'on' : ''}" role="tab" aria-selected="${c.kind === v}">${l}</button>`).join('')}
    </div>
    <p class="tm-hint">${HINT[c.kind]}</p>
    ${MAIN[c.kind].map(rowHTML).join('')}
    <button class="tm-more" type="button" data-more aria-expanded="${more}"><span class="grow">${$t('Mehr einstellen')}<small>${esc(moreText())}</small></span>${icon('chevronDown')}</button>
    <div class="info-fold ${more ? 'open' : ''}" ${more ? '' : 'inert'}><div class="info-fold-in">
      ${moreKeys().map(rowHTML).join('')}
      ${withNames() ? `<label class="field tm-names"><span class="field-label">${$t('Übungen, eine je Zeile (optional)')}</span>
        <textarea class="input" data-names rows="4" maxlength="600" placeholder="${$t('Burpees')}\n${$t('Kniebeugen')}\n${$t('Liegestütze')}">${esc(c.names.join('\n'))}</textarea></label>` : ''}
    </div></div>
    <div data-sum>${stripHTML()}${totalHTML()}</div>
    <div class="tm-go">
      <button class="btn" type="button" data-start>${$t`${icon('play')}Timer starten`}</button>
      <button class="btn btn-secondary" type="button" data-save ${canSave() ? '' : 'hidden'}>${$t('Speichern')}</button>
    </div>`;
  const listHTML = (title, list, mine = false) => (!list.length ? '' : `<h2 class="section-title">${esc(title)}</h2>
    <div class="list">${list.map((t) => `<div class="row tm-item${same(t, c) ? ' on' : ''}">
      <button class="tm-load" type="button" data-load="${esc(t.id)}" aria-pressed="${same(t, c)}"><span class="row-title">${esc(t.name)}</span><span class="row-sub">${esc(factsOf(t))}</span></button>
      ${mine ? `<button class="icon-btn plain sm" type="button" data-menu="${esc(t.id)}" aria-label="${$t`Optionen für ${esc(t.name)}`}">${icon('more')}</button>` : ''}
      <button class="icon-btn tm-play" type="button" data-play="${esc(t.id)}" aria-label="${$t`${esc(t.name)} starten`}">${icon('play')}</button>
    </div>`).join('')}</div>`);
  const listsHTML = () => {
    const sp = sport();
    return listHTML($t('Meine Timer'), own(), true)
      + listHTML(sp ? $t`Für ${sp.name}` : '', sportTimers(sp))
      + listHTML($t('Fürs Gym'), gymTimers(sp));
  };
  const soundHTML = () => `<h2 class="section-title">${$t('Signale')}</h2>
    <div class="seg" role="tablist" aria-label="${$t('Signale')}">
      ${SOUNDS.map(([v, l]) => `<button type="button" data-sound="${v}" class="${soundMode() === v ? 'on' : ''}" role="tab" aria-selected="${soundMode() === v}">${l}</button>`).join('')}
    </div>
    <p class="field-hint set-hint">${$t('Der Bildschirm bleibt an, solange der Timer läuft. Sperrst du das iPhone, läuft die Zeit richtig weiter, aber ohne Töne.')}</p>`;

  root.innerHTML = `${topbar({ title: $t('Timer'), back: '#/start' })}
    <section class="card tm-card" id="tm-setup">${setupHTML()}</section>
    <div id="tm-lists">${listsHTML()}</div>
    <div id="tm-sound">${soundHTML()}</div>`;
  if (soundMode() === 'voice') hasVoice(); // Stimmenliste schon laden

  const drawLists = () => { root.querySelector('#tm-lists').innerHTML = listsHTML(); };
  const drawSetup = () => rollSwap(root.querySelector('#tm-setup'), (box) => { box.innerHTML = setupHTML(); });
  const drawAll = () => { drawSetup(); drawLists(); };
  // Nach einem Reglerschritt nur die Werte setzen: Der gedrueckte Knopf muss stehen bleiben, sonst kommt sein Loslassen
  // auf dem iPhone womoeglich nicht an und der Wert liefe weiter
  const drawValues = () => {
    rollSwap(root.querySelector('#tm-setup'), (box) => {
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
      box.querySelector('[data-save]').hidden = !canSave();
    });
    drawLists();
  };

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
  root.addEventListener('pointerdown', onDown);
  ['pointerup', 'pointercancel', 'scroll'].forEach((t) => document.addEventListener(t, release, true));

  const start = async (cfg) => {
    if (timerActive() && !await confirmSheet({ title: $t('Es läuft schon ein Timer'), message: $t('Startest du einen neuen, endet der laufende.'), confirm: $t('Neuen starten') })) return;
    const name = nameOf(cfg);
    startTimer(cfg, name);
    navigate('#/timer/lauf');
    db.saveSettings({ timerLast: { ...cfg, id: undefined, name: undefined } });
  };
  const find = (id) => [...own(), ...ready()].find((t) => t.id === id);

  const offs = [
    on(root, 'click', '[data-kind]', (e, b) => { c = drafts[b.dataset.kind]; drawAll(); }),
    on(root, 'click', '[data-step]', (e, b) => {
      if (held) { held = false; return; } // schon beim Halten gezaehlt
      const [f, , , , isTime] = F[b.dataset.step];
      change(b.dataset.step, nudge(c[f], Number(b.dataset.dir), isTime));
    }),
    on(root, 'click', '[data-value]', async (e, b) => {
      const key = b.dataset.value;
      const v = await valueSheet(F[key], c[F[key][0]]);
      if (v != null && root.isConnected) change(key, v);
    }),
    on(root, 'click', '[data-more]', (e, b) => {
      more = !more;
      const fold = b.nextElementSibling;
      fold.classList.toggle('open', more);
      fold.inert = !more;
      b.setAttribute('aria-expanded', more);
    }),
    // Beim Tippen nur merken; Streifen und Listen ziehen nach, wenn das Feld verlassen wird
    on(root, 'input', '[data-names]', (e, t) => { c.names = t.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 30); }),
    // Beim Zirkel eine Runde je Uebung. Etwas spaeter zeichnen: Der Tipp, der das Feld verliess, gilt vielleicht einem Knopf
    on(root, 'change', '[data-names]', () => {
      if (c.kind === 'interval' && c.names.length > 1) c.rounds = c.names.length;
      setTimeout(() => { if (root.querySelector('#tm-setup')) drawValues(); }, 300);
    }),
    on(root, 'click', '[data-start]', () => start(c)),
    on(root, 'click', '[data-play]', (e, b) => { const t = find(b.dataset.play); if (t) { load(t); start(c); } }),
    on(root, 'click', '[data-load]', (e, b) => {
      const t = find(b.dataset.load);
      if (!t) return;
      load(t);
      drawAll();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }),
    on(root, 'click', '[data-save]', async () => {
      const name = await nameSheet($t('Timer speichern'), '');
      if (!name) return;
      await db.saveSettings({ timers: [...own(), { ...c, names: [...c.names], id: uid(), name }] });
      toast($t`„${name}“ gespeichert`);
    }),
    on(root, 'click', '[data-menu]', async (e, b) => {
      const t = own().find((x) => x.id === b.dataset.menu);
      if (!t) return;
      const v = await actionSheet({ title: t.name, actions: [
        { label: $t('Umbenennen'), value: 'name', icon: 'pencil' },
        { label: $t('Löschen'), value: 'del', icon: 'trash', danger: true },
      ] });
      if (v === 'name') {
        const name = await nameSheet($t('Umbenennen'), t.name);
        if (name) await db.saveSettings({ timers: own().map((x) => (x.id === t.id ? { ...x, name } : x)) });
      }
      if (v === 'del') {
        const i = own().findIndex((x) => x.id === t.id);
        await db.saveSettings({ timers: own().filter((x) => x.id !== t.id) });
        undoBar($t`„${t.name}“ gelöscht`, () => { const l = [...own()]; l.splice(i, 0, t); return db.saveSettings({ timers: l }); });
      }
    }),
    on(root, 'click', '[data-sound]', async (e, b) => {
      const v = b.dataset.sound;
      if (v === soundMode()) return;
      const saved = db.saveSettings({ timerSound: v }); // gilt sofort im Speicher, die Hoerprobe bleibt so im Tipp
      if (v !== 'off') { wakeSound(); play('go'); }
      if (v === 'voice') {
        if (hasVoice()) say($t('Los'), 0);
        else toast($t('Auf diesem Gerät liegt keine passende Stimme. Es bleibt bei Tönen.'), 3200);
      }
      await saved;
    }),
    db.subscribe(() => { drawAll(); root.querySelector('#tm-sound').innerHTML = soundHTML(); }),
  ];
  return () => {
    offs.forEach((f) => f());
    release();
    root.removeEventListener('pointerdown', onDown);
    ['pointerup', 'pointercancel', 'scroll'].forEach((t) => document.removeEventListener(t, release, true));
  };
}
