// Timer (#/timer): Intervall, EMOM, AMRAP oder Stoppuhr einstellen und starten. Oben die Karte mit den Reglern
// (components/timer-editor.js), darunter die Signale, dann die Listen fuers Gym und ganz unten fuer den Hauptsport.
// Tippen auf einen Timer uebernimmt ihn in die Karte, der Play-Knopf rechts startet ihn sofort, „Timer hinzufuegen“
// legt einen eigenen an (settings.timers, `for` 'gym' oder 'sport'; ohne Angabe zaehlt er zum Gym).
// Der laufende Timer hat eine eigene Seite (timer-run.js), Ablauf und Uhr stehen in lib/timer.js.

import { $t, listText } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { openSheet, actionSheet, confirmSheet } from '../components/sheet.js';
import { undoBar } from '../components/undo.js';
import { timerEditor, timerFacts, sameTimer } from '../components/timer-editor.js';
import { KINDS, KIND_BASE, GYM_TIMERS } from '../data/timers.js';
import { startTimer, timerActive } from '../lib/timer.js';
import { soundMode, wakeSound, play, say, hasVoice, voices, currentVoice, onVoices } from '../lib/timer-sound.js';
import { sport, sports } from '../lib/sport.js';
import { on, esc, uid, toast } from '../lib/dom.js';
import { swipeRows, delButton } from '../lib/swipe.js';
import { icon } from '../lib/icons.js';
import { navigate } from '../router.js';

const KIND_NAME = Object.fromEntries(KINDS);
const SOUNDS = [['tone', $t('Töne')], ['voice', $t('Mit Stimme')], ['off', $t('Aus')]];

const own = () => db.state.settings.timers || [];
const forSport = (t) => t.for === 'sport' && !!sport();
const forText = () => $t`Für ${listText(sports().map((sp) => sp.name))}`;
/** Eigene Timer fuer den Sport (auch fuer die Zeile auf dessen Seite) */
export const sportTimers = () => own().filter(forSport);
const find = (id) => [...own(), ...GYM_TIMERS].find((t) => t.id === id);
/** Name eines Timers: der eines gleichen fertigen oder eigenen, sonst die Art */
const nameOf = (c) => ([...own(), ...GYM_TIMERS].find((t) => sameTimer(t, c)) || {}).name || KIND_NAME[c.kind];

/** Eigenen Timer anlegen oder bearbeiten: Name, wofuer, Regler */
function timerSheet({ cfg, timer = null, target = 'gym' }) {
  const sp = sport();
  let to = timer ? (timer.for === 'sport' ? 'sport' : 'gym') : target;
  let ed = null;
  const s = openSheet({
    title: timer ? $t('Timer bearbeiten') : $t('Timer hinzufügen'),
    body: `<input class="input" id="tm-name" type="text" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="${$t('Name, z. B. Beine zum Schluss')}" value="${esc(timer ? timer.name : '')}" aria-label="${$t('Name')}">
      ${sp ? `<div class="seg mt-12" role="tablist" aria-label="${$t('Wofür')}">${[['gym', $t('Fürs Gym')], ['sport', forText()]].map(([v, l]) => `<button type="button" data-to="${v}" class="${to === v ? 'on' : ''}" role="tab" aria-selected="${to === v}">${esc(l)}</button>`).join('')}</div>` : ''}
      <div class="tm-edit mt-12"></div>
      <button class="btn mt-16" type="button" data-ok>${$t('Speichern')}</button>`,
    onClose: () => { if (ed) ed.off(); },
  });
  ed = timerEditor(s.body.querySelector('.tm-edit'), { cfg });
  const inp = s.body.querySelector('#tm-name');
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
  on(s.body, 'click', '[data-to]', (e, b) => {
    to = b.dataset.to;
    s.body.querySelectorAll('[data-to]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
  });
  on(s.body, 'click', '[data-ok]', async () => {
    const name = inp.value.trim().replace(/\s+/g, ' ');
    if (!name) { inp.focus(); toast($t('Gib dem Timer einen Namen')); return; }
    const t = { ...ed.cfg, names: [...ed.cfg.names], id: timer ? timer.id : uid(), name, for: to };
    s.close();
    await db.saveSettings({ timers: timer ? own().map((x) => (x.id === t.id ? t : x)) : [...own(), t] });
    toast($t`„${name}“ gespeichert`);
  });
}

/** Signale: Toene, Stimme oder nichts, dazu die Wahl der Stimme mit Hoerprobe */
function soundSheet() {
  const html = () => {
    const list = voices(), now = currentVoice();
    return `<div class="seg" role="tablist" aria-label="${$t('Signale')}">
        ${SOUNDS.map(([v, l]) => `<button type="button" data-again data-sound="${v}" class="${soundMode() === v ? 'on' : ''}" role="tab" aria-selected="${soundMode() === v}">${l}</button>`).join('')}
      </div>
      ${soundMode() !== 'voice' ? '' : !list.length ? `<p class="field-hint mt-12">${$t('Auf diesem Gerät liegt keine passende Stimme. Es bleibt bei Tönen.')}</p>` : `
      <h3 class="field-label mt-16">${$t('Stimme')}</h3>
      <div class="list" role="radiogroup" aria-label="${$t('Stimme')}">${list.map((v) => `<button class="row" type="button" data-voice="${esc(v.voiceURI)}" role="radio" aria-checked="${v === now}"><span class="grow row-title">${esc(v.label)}</span><span class="pick-dot ${v === now ? 'on' : ''}">${v === now ? icon('check') : ''}</span></button>`).join('')}</div>
      <p class="field-hint mt-8">${$t('Noch natürlichere Stimmen lädst du in den Einstellungen deines Geräts unter „Bedienungshilfen“.')}</p>`}`;
  };
  const s = openSheet({ title: $t('Signale'), body: html(), onClose: () => offVoices() });
  const draw = () => { s.body.innerHTML = html(); };
  const offVoices = onVoices(draw);
  const probe = () => say($t('Mach dich bereit. Und los!'), 0);
  on(s.body, 'click', '[data-sound]', (e, b) => {
    const v = b.dataset.sound, other = v !== soundMode();
    if (other) db.saveSettings({ timerSound: v }); // gilt sofort im Speicher, die Hoerprobe bleibt so im Tipp
    if (v !== 'off') wakeSound();
    if (v === 'tone') play('go');
    if (v === 'voice') probe();
    if (other) draw(); // sonst nur nochmal anhoeren
  });
  on(s.body, 'click', '[data-voice]', (e, b) => {
    db.saveSettings({ timerVoice: b.dataset.voice });
    wakeSound();
    probe();
    draw();
  });
}

let more = false; // „Mehr einstellen“ bleibt offen, solange die App laeuft

/** kind: Mit dieser Art beginnt die Karte (#/timer/intervall), sonst und beim Zurueckkommen mit dem zuletzt gestarteten Timer */
export function render(root, { kind } = {}, { isBack } = {}) {
  const last = db.state.settings.timerLast;
  root.classList.add('has-topbar');
  root.innerHTML = `${topbar({ title: $t('Timer'), back: '#/start' })}
    <section class="card tm-card"><div id="tm-setup"></div>
      <button class="btn mt-12" type="button" data-start>${$t`${icon('play')}Timer starten`}</button></section>
    <div class="list mt-12" id="tm-sound"></div>
    <div id="tm-lists"></div>`;

  const ed = timerEditor(root.querySelector('#tm-setup'), {
    cfg: kind && !isBack && (last || {}).kind !== kind ? KIND_BASE[kind] : last, more, onChange: () => drawLists(), onMore: (v) => { more = v; },
  });
  const listHTML = (title, list, target) => `<h2 class="section-title">${esc(title)}</h2>
    <div class="list">${list.map((t) => { const same = sameTimer(t, ed.cfg), mine = own().includes(t); const html = `<div class="row tm-item${same ? ' on' : ''}">
      <button class="tm-load" type="button" data-load="${esc(t.id)}" aria-pressed="${same}"><span class="row-title">${esc(t.name)}</span><span class="row-sub">${esc(timerFacts(t))}</span></button>
      ${mine ? `<button class="icon-btn plain sm" type="button" data-menu="${esc(t.id)}" aria-label="${$t`Optionen für ${esc(t.name)}`}">${icon('more')}</button>` : ''}
      <button class="icon-btn tm-play" type="button" data-play="${esc(t.id)}" aria-label="${$t`${esc(t.name)} starten`}">${icon('play')}</button>
    </div>`; return mine ? `<div class="sw-row" data-own="${esc(t.id)}">${delButton()}${html}</div>` : html; }).join('')}
      <button class="row tm-add" type="button" data-add="${target}">${icon('plus')}<span class="grow">${$t('Timer hinzufügen')}</span></button>
    </div>`;
  function drawLists() {
    const sp = sport();
    root.querySelector('#tm-lists').innerHTML = listHTML($t('Fürs Gym'), [...GYM_TIMERS, ...own().filter((t) => !forSport(t))], 'gym')
      + (sp ? listHTML(forText(), sportTimers(), 'sport') : '');
  }
  const drawSound = () => {
    root.querySelector('#tm-sound').innerHTML = `<button class="row" type="button" data-signals><span class="grow">${$t('Signale')}</span><span class="row-value">${SOUNDS.find(([v]) => v === soundMode())[1]}</span>${icon('chevronRight', 'chev')}</button>`;
  };
  drawLists();
  drawSound();
  if (soundMode() === 'voice') hasVoice(); // Stimmenliste schon laden

  const start = async (cfg) => {
    if (timerActive() && !await confirmSheet({ title: $t('Es läuft schon ein Timer'), message: $t('Startest du einen neuen, endet der laufende.'), confirm: $t('Neuen starten') })) return;
    startTimer(cfg, nameOf(cfg));
    navigate('#/timer/lauf');
    db.saveSettings({ timerLast: { ...cfg } });
  };

  const drop = async (t) => {
    const i = own().findIndex((x) => x.id === t.id);
    if (i < 0) return;
    await db.saveSettings({ timers: own().filter((x) => x.id !== t.id) });
    undoBar($t`„${t.name}“ gelöscht`, () => { const l = [...own()]; l.splice(i, 0, t); return db.saveSettings({ timers: l }); });
  };
  const swiper = swipeRows(root, { row: '.sw-row', main: '.tm-item', onDelete: (row) => { const t = own().find((x) => x.id === row.dataset.own); return t ? () => drop(t) : null; } });

  const offs = [
    on(root, 'click', '[data-start]', () => start(ed.cfg)),
    on(root, 'click', '[data-play]', (e, b) => { const t = find(b.dataset.play); if (t) { ed.load(t); start(ed.cfg); } }),
    on(root, 'click', '[data-load]', (e, b) => {
      const t = find(b.dataset.load);
      if (!t) return;
      ed.load(t);
      drawLists();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }),
    on(root, 'click', '[data-add]', (e, b) => timerSheet({ cfg: ed.cfg, target: b.dataset.add })),
    on(root, 'click', '[data-signals]', soundSheet),
    on(root, 'click', '[data-menu]', async (e, b) => {
      const t = own().find((x) => x.id === b.dataset.menu);
      if (!t) return;
      const v = await actionSheet({ title: t.name, actions: [
        { label: $t('Bearbeiten'), value: 'edit', icon: 'pencil' },
        { label: $t('Löschen'), value: 'del', icon: 'trash', danger: true },
      ] });
      if (v === 'edit') timerSheet({ cfg: t, timer: t });
      if (v === 'del') drop(t);
    }),
    db.subscribe(() => { swiper.forget(); drawLists(); drawSound(); }),
  ];
  return () => { offs.forEach((f) => f()); swiper.destroy(); ed.off(); };
}
