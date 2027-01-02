// Workout auswaehlen: Vorlagen als Karten (Tipp startet sofort), „…“/langes Druecken -> Menue,
// „+“ in der Kopfleiste legt ein neues Workout an.
// Nach Art gruppiert (Ober-/Unterkoerper, automatisch aus den Uebungen): kleine Ueberschrift ueber
// jeder Gruppe, Rahmenfarbe der Karten in derselben Farbe. Auf der Karte darunter eine kurze Notiz.

import { $t } from '../lib/i18n.js';
import * as db from '../db.js';
import { topbar } from '../components/header.js';
import { actionSheet, confirmSheet, openSheet } from '../components/sheet.js';
import { sloth } from '../components/sloth.js';
import { startWorkout, lastSessionOfTemplate, templateGroups, KIND_LABEL, runningText, noteOf } from '../lib/workout.js';
import { sessionDuration } from '../lib/stats.js';
import { fmtRelDay, fmtClock } from '../lib/format.js';
import { templateMinutes, fmtEstimate } from '../lib/estimate.js';
import { planDays, todayPlan } from '../lib/plan.js';
import { openDaysSheet } from '../components/plan-parts.js';
import { WEEKDAYS, WEEKDAYS_SHORT, weekdayIdx } from '../lib/sport.js';
import { on, esc, uid, toast } from '../lib/dom.js';
import { undoBar } from '../components/undo.js';
import { icon } from '../lib/icons.js';
import { trial, homeOn } from '../lib/trial.js';
import { shortRange } from '../lib/shorten.js';
import { openShort } from '../components/short-sheet.js';
import { workoutAdHTML, bindAds } from '../components/ad.js';
import { navigate, zoomNext } from '../router.js';
import { swipeCard, swipeCards, dropTemplate } from './templates.js';
import * as cy from '../lib/cycle.js';

function card(t, kind, isToday = false) {
  const last = lastSessionOfTemplate(t.id);

  const est = fmtEstimate(templateMinutes(t)); // voraussichtliche Dauer (lib/estimate.js)
  // Angaben brechen nur zwischeneinander um, nie mitten in einer
  const pd = planDays(t);
  const days = pd.length === 1 ? WEEKDAYS[pd[0]] : pd.map((d) => WEEKDAYS_SHORT[d]).join(', ');
  const sub = [days, est, last ? $t`zuletzt ${fmtRelDay(new Date(last.startedAt))}##Tag` : $t('noch nie trainiert')]
    .filter(Boolean).map((x) => `<span class="nowrap">${esc(x)}</span>`).join('\u2003');
  return swipeCard(t, `<div class="card card-tap tpl-pick ${kind ? `kind-${kind}` : ''}" data-start="${esc(t.id)}" data-zoom="tpl-${esc(t.id)}" role="button" tabindex="0">
    <div class="row-flex">
      <div class="grow">
        <div class="tpl-head">
          <span class="card-title">${esc(t.name)}</span>${isToday ? '<span class="chip-sm chip-accent">' + $t('Heute dran') + '</span>' : ''}
        </div>
        <div class="card-sub">${sub}</div>
      </div>
      <button class="icon-btn plain" data-menu="${esc(t.id)}" aria-label="${$t`Optionen für ${esc(t.name)}`}">${icon('more')}</button>
    </div>
    ${noteOf(t) ? `<p class="tpl-note">${esc(noteOf(t))}</p>` : ''}
  </div>`);
}

/**
 * Vorlagen nach Art gruppiert, in der Reihenfolge, in der die Arten zuerst vorkommen.
 * Vorlagen ohne erkennbare Art kommen unter „Weitere“ ans Ende; gibt es nur solche, keine Ueberschrift.
 */
function groupsHTML() {
  const groups = templateGroups();
  const named = groups.some((g) => g.kind);
  // Laut Wochenplan heute dran steht ganz oben, die uebrigen darunter. Ist heute nichts offen, steht dort das
  // naechste geplante Workout („Als Nächstes“).
  const tp = todayPlan();
  const open = tp.open || (tp.next && tp.next.t) || null;
  const head = tp.open ? $t('Heute dran') : !tp.next ? '' : tp.next.inDays === 1 ? $t('Als Nächstes: morgen') : tp.next.inDays < 7 ? $t`Als Nächstes: ${WEEKDAYS[weekdayIdx(tp.next.date)]}` : $t('Als Nächstes');
  const top = open ? groups.find((g) => g.list.includes(open)) : null;
  const rest = groups.map((g) => ({ ...g, list: g.list.filter((t) => t !== open) })).filter((g) => g.list.length);
  // In Erprobung: Training fuer zuhause, gleich unter dem Workout von heute
  const home = homeOn() && !db.activeSession() ? `<div class="list tpl-home"><a class="row" href="#/zuhause"><span class="icon-disc sm">${icon('home')}</span><span class="grow"><span class="row-title">${$t('Keine Zeit fürs Studio?')}</span><span class="row-sub">${$t('Training für zuhause zusammenstellen')}</span></span>${icon('chevronRight', 'chev')}</a></div>` : '';
  return (top ? `<section class="tpl-group tpl-today">
      <h2 class="kind-head">${esc(head)}</h2>
      <div class="stack">${card(open, top.kind, !!tp.open)}</div>
    </section>` : '') + home
    + rest.map((g) => `<section class="tpl-group">
      ${named || top ? `<h2 class="kind-head ${g.kind ? `kind-${g.kind}` : ''}">${g.kind ? KIND_LABEL[g.kind] : top && !named ? $t('Weitere Workouts') : $t('Weitere')}</h2>` : ''}
      <div class="stack">${g.list.map((t) => card(t, g.kind)).join('')}</div>
    </section>`).join('');
}

/** Kurze Notiz bearbeiten -> neuer Text ('' = entfernen) oder null (abgebrochen) */
function noteSheet(t) {
  return new Promise((resolve) => {
    const s = openSheet({
      title: $t('Notiz'),
      body: `<textarea class="input" id="card-note" rows="3" maxlength="300" placeholder="${$t('z. B. Fokus: Beinpresse steigern')}" aria-label="${$t`Notiz zu ${esc(t.name)}`}">${esc(noteOf(t))}</textarea>
        <div class="btn-row start-more mt-16">
          <button class="btn btn-secondary" type="button" data-r="cancel">${$t('Abbrechen')}</button>
          <button class="btn" type="button" data-r="save">${$t('Speichern')}</button>
        </div>`,
      onClose: (r) => resolve(typeof r === 'string' ? r : null),
    });
    const inp = s.body.querySelector('#card-note');
    const done = () => s.close(inp.value.trim());
    s.body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-r]');
      if (!b) return;
      if (b.dataset.r === 'save') done(); else s.close(null);
    });
  });
}

export function render(root) {
  root.classList.add('has-topbar');
  let timer = null;

  const draw = () => {
    const active = db.activeSession();
    root.innerHTML = `
      ${topbar({ title: $t('Workout starten'), back: '#/start', right: `<a class="icon-btn" href="#/vorlage/neu" aria-label="${$t('Neues Workout')}">${icon('plus')}</a>` })}
      ${active ? `<button class="banner mb-12" data-resume>${icon(active.pausedAt ? 'pause' : 'play')}<span class="grow">${runningText(active)}\u2003<span class="num" data-clock>${fmtClock(sessionDuration(active))}</span><span class="banner-sub">${esc(active.name)}</span></span><span class="banner-action">${$t('Fortsetzen')}</span></button>` : ''}
      ${!active && (cy.lightDay() || (cy.isOn() && ['leicht', 'ruhe'].includes(cy.advice().level))) ? `<div class="card cy-toggle mb-12"><label class="grow" for="cy-light"><span class="row-title">${$t('Leichter trainieren')}</span><span class="row-sub">${$t('Nur heute, etwa ein Drittel weniger Sätze')}</span></label>
        <label class="switch"><input type="checkbox" id="cy-light" ${cy.lightDay() ? 'checked' : ''}><span></span></label></div>` : ''}
      ${db.state.templates.length
        ? groupsHTML()
        : `<div class="card empty">${sloth('sleep', { cls: 'sloth-empty' })}<strong>${$t('Noch keine Workouts')}</strong>${$t('Lege mit + dein erstes Workout an oder starte frei.')}</div>`}
      ${active ? '' : workoutAdHTML('mt-24')}
      <div class="btn-row start-more mt-16">
        <button class="btn btn-secondary" data-free>${$t`${icon('bolt')}Freies Workout`}</button>
        <a class="btn btn-secondary" href="#/timer">${$t`${icon('timer')}Timer`}</a>
      </div>`;
    clearInterval(timer);
    if (active) {
      timer = setInterval(() => {
        const c = root.querySelector('[data-clock]');
        if (c) c.textContent = fmtClock(sessionDuration(active));
      }, 1000);
    }
  };

  // Das Workout ersetzt diese Seite: Zurueck fuehrt aus ihm direkt zur Startseite, wie sein Pfeil verspricht
  const toWorkout = () => navigate('#/workout', { replace: true });

  let starting = false; // Doppeltipp: der zweite Tipp fragt nicht „Es läuft bereits ein Workout“
  async function start(t) {
    if (starting) return;
    const active = db.activeSession();
    if (active) {
      const ok = await confirmSheet({ title: active.pausedAt ? $t('Ein Workout ist noch pausiert') : $t('Es läuft bereits ein Workout'), message: $t`„${active.name}“ ist noch nicht beendet. Setze es fort oder beende es zuerst.`, confirm: $t('Fortsetzen') });
      if (ok) toWorkout();
      return;
    }
    starting = true;
    if (t) zoomNext('tpl-' + t.id); // das Workout geht aus der angetippten Karte auf (freies Workout: ohne Karte)
    try { await startWorkout(t, { replace: true }); } finally { starting = false; }
  }

  async function menu(id) {
    const t = db.template(id);
    if (!t) return;
    const v = await actionSheet({
      title: t.name,
      actions: [
        ...(trial('short') && !db.activeSession() && shortRange(t) ? [{ label: $t('Kürzer trainieren'), value: 'short', icon: 'timer' }] : []),
        ...(homeOn() && !db.activeSession() ? [{ label: $t('Zu Hause trainieren'), value: 'home', icon: 'home' }] : []),
        { label: $t('Ansehen'), value: 'view', icon: 'list' },
        { label: noteOf(t) ? $t('Notiz ändern') : $t('Notiz hinzufügen'), value: 'note', icon: 'note' },
        { label: planDays(t).length ? $t('Wochentage ändern') : $t('Wochentage festlegen'), value: 'days', icon: 'calendar' },
        { label: $t('Bearbeiten'), value: 'edit', icon: 'pencil' },
        { label: $t('Duplizieren'), value: 'dup', icon: 'layers' },
        { label: $t('Löschen'), value: 'del', icon: 'trash', danger: true },
      ],
    });
    if (v === 'note') {
      const txt = await noteSheet(t);
      if (txt != null && txt !== noteOf(t)) {
        await db.putTemplate({ ...db.template(t.id), note: txt, cardNote: '' });
        if (txt) toast($t('Notiz gespeichert'));
        else undoBar($t('Notiz entfernt'), () => { const now = db.template(t.id); return now ? db.putTemplate({ ...now, note: t.note, cardNote: t.cardNote }) : false; });
      }
    }
    if (v === 'short') openShort(t, { replace: true });
    if (v === 'home') navigate(`#/zuhause/${t.id}`);
    if (v === 'view') navigate(`#/workouts/${t.id}`);
    if (v === 'days') openDaysSheet(t.id);
    if (v === 'edit') navigate(`#/vorlage/${t.id}`);
    if (v === 'dup') {
      const order = Math.max(-1, ...db.state.templates.map((x) => x.order ?? 0)) + 1;
      const copy = { ...JSON.parse(JSON.stringify(t)), id: uid(), name: $t`${t.name} (Kopie)`, builtIn: false, order, days: [], eventDays: [] };
      await db.putTemplate(copy);
      toast($t('Dupliziert'));
    }
    if (v === 'del') {
      const ok = await confirmSheet({ title: $t`„${t.name}“ löschen?`, message: $t('Deine bisherigen Workouts bleiben im Verlauf erhalten.'), confirm: $t('Löschen'), danger: true });
      if (!ok) return;
      await dropTemplate(t);
    }
  }

  // Langes Druecken auf eine Karte oeffnet das Menue
  let press = null, suppressClick = false;
  const onDown = (e) => {
    const c = e.target.closest('[data-start]');
    if (!c || e.target.closest('[data-menu]')) return;
    press = { x: e.clientX, y: e.clientY, t: setTimeout(() => { press = null; suppressClick = true; menu(c.dataset.start); }, 520) };
  };
  const cancelPress = (e) => {
    if (!press) return;
    if (e.type === 'pointermove' && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 10) return;
    clearTimeout(press.t); press = null;
  };
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointermove', cancelPress);
  root.addEventListener('pointerup', cancelPress);
  root.addEventListener('pointercancel', cancelPress);
  const noMenu = (e) => { if (e.target.closest('[data-start]')) e.preventDefault(); };
  root.addEventListener('contextmenu', noMenu);

  draw();
  const swiper = swipeCards(root);
  const offs = [
    on(root, 'click', '[data-menu]', (e, b) => { e.stopPropagation(); menu(b.dataset.menu); }),
    on(root, 'click', '[data-start]', (e, c) => {
      if (suppressClick) { suppressClick = false; return; }
      if (e.target.closest('[data-menu]')) return;
      const t = db.template(c.dataset.start);
      if (t) start(t);
    }),
    on(root, 'keydown', '[data-start]', (e, c) => { if (e.key === 'Enter') { const t = db.template(c.dataset.start); if (t) start(t); } }),
    on(root, 'click', '[data-free]', () => start(null)),
    on(root, 'change', '#cy-light', (e, inp) => cy.setLightDay(inp.checked)),
    on(root, 'click', '[data-resume]', toWorkout),
    bindAds(root),
    db.subscribe(() => { swiper.forget(); draw(); }),
  ];
  return () => {
    offs.forEach((f) => f());
    swiper.destroy();
    clearInterval(timer);
    root.removeEventListener('pointerdown', onDown);
    root.removeEventListener('pointermove', cancelPress);
    root.removeEventListener('pointerup', cancelPress);
    root.removeEventListener('pointercancel', cancelPress);
    root.removeEventListener('contextmenu', noMenu);
  };
}
