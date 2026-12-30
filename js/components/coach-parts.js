// Teile, die Hauptsport (views/sport-hub.js) und Muskelbalance (views/balance.js) gemeinsam haben: Vorschlaege mit einem Plus, das
// sie sofort ins Workout uebernimmt, und die Bausteine einer Sportart mit ihrem Blatt. Gerechnet wird in lib/coach.js.

import { $t } from '../lib/i18n.js';
import { openSheet } from './sheet.js';
import { openExercise } from './exercise-sheet.js';
import { undoBar } from './undo.js';
import { takeAdvice, suggestFor, blockExercises, blockGrowth, blockOf } from '../lib/coach.js';
import { BLOCKS, KIND } from '../data/athletic.js';
import { exerciseMeta } from '../lib/exercise-search.js';
import { sportIcon } from '../lib/sport.js';
import { fmtNum, fmtPct } from '../lib/format.js';
import { on, esc } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import * as db from '../db.js';

// ---------- Vorschlaege ----------
/** „Oberkörper A: 4 statt 2 Sätze“ oder „neu in Oberkörper A, 3 Sätze“ */
export const whereText = (a) => (a.type === 'more' ? $t`${a.t.name}: ${a.to} statt ${a.from} Sätze` : $t`Neu in ${a.t.name}: ${a.to} Sätze`);
const TAG_ICON = { muscle: 'body', pair: 'scale' };
const tagHTML = (t) => `<span class="co-tag">${icon(t.kind === 'sport' ? sportIcon(t.sp) : TAG_ICON[t.kind])}${esc(t.text)}</span>`;
/** Liste der Vorschlaege aus advice(). Die Zeile zeigt die Uebung, das Plus uebernimmt sie */
export const adviceRows = (list) => `<div class="list co-list">${list.map((a, i) => `<div class="row co-row">
      <button class="stretch-link" type="button" data-co-show="${i}" aria-label="${$t`${esc(a.ex.name)} ansehen`}"></button>
      <span class="grow"><span class="row-title">${esc(a.ex.name)}</span><span class="row-sub">${esc(whereText(a))}</span>
        ${a.tags.length ? `<span class="co-tags">${a.tags.slice(0, 2).map(tagHTML).join('')}</span>` : ''}</span>
      <button class="co-take" type="button" data-co-take="${i}" aria-label="${$t`${esc(a.ex.name)} übernehmen`}">${icon('plus')}</button>
    </div>`).join('')}</div>`;

async function take(a) {
  const undo = await takeAdvice(a);
  undoBar($t`${a.ex.name}: jetzt in ${a.t.name}`, undo);
}
/** Uebung ansehen; mit a (Vorschlag) dazu der Knopf, der sie uebernimmt */
export const showExercise = (ex, a = null, then = null) => openExercise(ex, a ? { take: { label: a.type === 'more' ? $t`In ${esc(a.t.name)} auf ${a.to} Sätze erhöhen` : $t`In ${esc(a.t.name)} einbauen`, run: async () => { await take(a); if (then) then(); } } } : {});
/** get(): die gerade gezeigte Liste */
export function bindAdvice(root, get) {
  const offs = [
    on(root, 'click', '[data-co-take]', (e, b) => { const a = get()[Number(b.dataset.coTake)]; if (a && !b.disabled) { b.disabled = true; take(a); } }),
    on(root, 'click', '[data-co-show]', (e, b) => { const a = get()[Number(b.dataset.coShow)]; if (a) showExercise(a.ex, a); }),
  ];
  return () => offs.forEach((f) => f());
}

// ---------- Entwicklung ----------
/** „+8 %“ als kleine Marke; bis 5 % ist es Schwankung */
export const growHTML = (g) => (!g ? '' : `<span class="co-grow ${g.state}">${g.state === 'flat' ? $t('gleich##Kraft') : fmtPct(g.total)}</span>`);

// ---------- Bausteine einer Sportart ----------
const KIND_ICON = { power: 'bolt', protect: 'heart', balance: 'swap' };
const BOX = { ok: 'done', part: 'warn', open: 'ghost' };
/** Zeile eines Bausteins aus coverage() */
export function blockRow(c, i) {
  const g = c.status === 'open' ? null : blockGrowth(c);
  return `<button class="row co-block" type="button" data-block="${i}"><span class="pbox ${BOX[c.status]}" aria-hidden="true">${icon(KIND_ICON[c.kind])}</span>
      <span class="grow"><span class="row-title">${esc(c.block.name)}</span><span class="row-sub">${KIND[c.kind]}</span></span>
      <span class="row-value">${c.status === 'open' ? $t('fehlt##Baustein') : c.status === 'part' ? $t('etwas wenig') : growHTML(g) || `<span class="sr-only">${$t('im Plan##Baustein')}</span>`}</span>${icon('chevronRight', 'chev')}</button>`;
}
/** Wie viele Bausteine drin sind, als kurze Balken */
export const blockBar = (cov) => `<span class="co-bar" aria-hidden="true">${[...cov].sort((a, b) => ['ok', 'part', 'open'].indexOf(a.status) - ['ok', 'part', 'open'].indexOf(b.status)).map((c) => `<i class="${c.status}"></i>`).join('')}</span>`;

/** Blatt eines Bausteins: warum, wie viel davon im Plan steht und wie die Kraft sich entwickelt, was dazu zaehlt und was passt */
export function openBlock(sp, id) {
  const s = openSheet({ title: BLOCKS[id].name, cls: 'co-sheet', onClose: () => off() });
  let c = null, more = [];
  const row = (ex, i, attr, plus) => `<div class="row co-row"><button class="stretch-link" type="button" ${attr}="${i}" aria-label="${$t`${esc(ex.name)} ansehen`}"></button>
      <span class="grow"><span class="row-title">${esc(ex.name)}</span><span class="row-sub">${esc(plus ? whereText(plus) : exerciseMeta(ex))}</span></span>
      ${plus ? `<button class="co-take" type="button" data-add="${i}" aria-label="${$t`${esc(ex.name)} übernehmen`}">${icon('plus')}</button>` : icon('chevronRight', 'chev')}</div>`;
  const draw = () => {
    if (s.closed) return;
    c = blockOf(sp, id);
    const real = blockOf(sp, id, 'done'), g = blockGrowth(c), want = c.block.sets - c.sets;
    more = blockExercises(id, 6).filter((e) => !c.in.includes(e)).map((ex) => ({ ex, a: suggestFor(ex, want) })).slice(0, 4);

    const y = s.body.scrollTop;
    s.body.innerHTML = `<p class="co-why"><strong>${KIND[c.kind]}.</strong> ${esc(c.why)}</p>
      <div class="stat-row mt-12">
        <div class="card stat-mini"><div class="v">${fmtNum(c.sets, 1)}<small>/ ${c.block.sets}</small></div><div class="l">${$t('Sätze im Plan')}</div></div>
        <div class="card stat-mini"><div class="v">${fmtNum(real.sets, 1)}</div><div class="l">${$t('zuletzt gemacht')}</div></div>
        <div class="card stat-mini"><div class="v">${g ? growHTML(g) : '–'}</div><div class="l">${g ? $t`Kraft in ${g.weeks} Wochen` : $t('Kraft##Entwicklung')}</div></div>
      </div>
      ${c.in.length ? `<p class="sk-label">${$t('Schon im Plan')}</p><div class="list">${c.in.map((ex, i) => row(ex, i, 'data-in')).join('')}</div>` : ''}
      ${more.length ? `<p class="sk-label">${c.status === 'ok' ? $t('Passt auch') : $t('Das passt dazu')}</p><div class="list">${more.map((m, i) => row(m.ex, i, 'data-more', c.status === 'ok' ? null : m.a)).join('')}</div>` : ''}`;
    s.body.scrollTop = y;
  };
  const off = db.subscribe(draw);
  draw();
  s.body.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.add) { const m = more[Number(b.dataset.add)]; if (m && m.a) { b.disabled = true; take(m.a); } }
    else if (b.dataset.more) { const m = more[Number(b.dataset.more)]; showExercise(m.ex, m.a); }
    else if (b.dataset.in) showExercise(c.in[Number(b.dataset.in)]);
  });
}
