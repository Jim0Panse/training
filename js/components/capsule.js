// Zeitkapsel am Gewicht (Daten in lib/capsules.js): Nachricht versiegeln, Umschlag ansehen, Umschlag oeffnen.
//
// openSealSheet(ex)      Blatt „Nachricht versiegeln“: Zielgewicht, Text, Foto, Sprachnachricht
// openCapsuleSheet(c)    versiegelt: was drin steckt und was noch fehlt; faellig: oeffnet; geoeffnet: noch einmal lesen
// playCapsule(c)         das Faultier oeffnet den Umschlag (liegt ueber allem), Promise bis zum Schliessen
// capsuleRows(exId)      Zeilen fuer die Seite der Uebung
//
// Foto und Aufnahme bleiben auf dem Geraet: das Foto auf 1440 px verkleinert, die Aufnahme hoechstens eine Minute.

import { $t, listText } from '../lib/i18n.js';
import * as db from '../db.js';
import { openSheet, actionSheet } from './sheet.js';
import { undoBar } from './undo.js';
import { sloth } from './sloth.js';
import { capsulesOf, reachedBy, seal, markOpened, bestFor, suggestKg, insideList, leftText, goalText, targetText } from '../lib/capsules.js';
import { fmtNum, fmtW, wInput, parseW, wu, fmtDayMonthShort, dayDiff } from '../lib/format.js';
import { el, esc, on } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

const MAX_SEC = 60;
const MAX_TEXT = 1200;
const MAX_KG = 1000;
const still = () => !Element.prototype.animate || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

const fullDate = (iso) => { const d = new Date(iso); return `${fmtDayMonthShort(d)} ${d.getFullYear()}`; };
/** „vor 3 Monaten geschrieben“ */
function agoText(iso, now = new Date()) {
  const n = dayDiff(new Date(iso), now);
  if (n <= 0) return $t('Heute geschrieben');
  if (n === 1) return $t('Gestern geschrieben');
  if (n < 60) return $t`Vor ${n} Tagen geschrieben`;
  const m = Math.round(n / 30.4);
  if (m < 24) return $t`Vor ${m} Monaten geschrieben`;
  return $t`Vor ${fmtNum(n / 365.25, 1)} Jahren geschrieben`;
}
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

// ---------- Foto und Aufnahme ----------
const readData = (blob) => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(r.error); r.readAsDataURL(blob); });

/** Bilddatei -> data:image/jpeg, laengste Seite hoechstens 1440 px */
async function shrinkPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1440 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; // durchsichtige Bilder bekaemen in JPEG einen schwarzen Grund
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

const canRecord = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
/** Aufnehmen: onTick(sekunden) waehrenddessen -> { stop() -> { data, sec } | null, cancel() } */
async function record(onTick, onFull) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48000 });
  const parts = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
  const t0 = Date.now();
  let sec = 0, over = false;
  const tick = setInterval(() => {
    sec = Math.min(MAX_SEC, (Date.now() - t0) / 1000);
    onTick(sec);
    if (sec >= MAX_SEC) { clearInterval(tick); onFull(); }
  }, 200);
  const free = () => { clearInterval(tick); stream.getTracks().forEach((t) => t.stop()); };
  rec.start(1000);
  return {
    stop: () => new Promise((resolve) => {
      if (over) { resolve(null); return; }
      over = true;
      sec = Math.min(MAX_SEC, (Date.now() - t0) / 1000);
      rec.onstop = async () => {
        free();
        const blob = new Blob(parts, { type: rec.mimeType || type || 'audio/mp4' });
        resolve(blob.size ? { data: await readData(blob), sec } : null);
      };
      if (rec.state === 'inactive') rec.onstop(); else rec.stop();
    }),
    cancel() { if (over) return; over = true; free(); try { rec.stop(); } catch (e) { /* schon zu */ } },
  };
}

function dataBlob(data) {
  const i = data.indexOf(',');
  const bin = atob(data.slice(i + 1));
  const bytes = new Uint8Array(bin.length);
  for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
  return new Blob([bytes], { type: data.slice(5, i).replace(/;base64$/, '') });
}

const playerHTML = (sec) => `<div class="cap-player" data-player>
  <button class="cap-play" type="button" aria-label="${$t('Sprachnachricht abspielen')}">${icon('play')}</button>
  <div class="cap-wave" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--h:${(0.28 + 0.72 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6 + 1))).toFixed(2)}"></i>`).join('')}</div>
  <span class="cap-time">${clock(sec || 0)}</span></div>`;
/** Kleiner Abspieler fuer die Aufnahme -> Aufraeumen */
function bindPlayer(root, data, sec) {
  const box = root.querySelector('[data-player]');
  if (!box) return () => {};
  const url = URL.createObjectURL(dataBlob(data));
  const a = new Audio(url);
  const btn = box.querySelector('.cap-play'), time = box.querySelector('.cap-time'), bars = [...box.querySelectorAll('.cap-wave i')];
  const total = sec || 1;
  const show = () => {
    const on = !a.paused && !a.ended;
    btn.innerHTML = icon(on ? 'pause' : 'play');
    btn.setAttribute('aria-label', on ? $t('Pause##Knopf') : $t('Sprachnachricht abspielen'));
    const t = a.ended ? 0 : a.currentTime;
    bars.forEach((b, i) => b.classList.toggle('on', t > 0 && i / bars.length < t / total));
    time.textContent = clock(t > 0 ? Math.max(0, total - t) : total);
  };
  btn.addEventListener('click', () => { if (a.paused) a.play().catch(() => {}); else a.pause(); });
  ['play', 'pause', 'ended', 'timeupdate'].forEach((n) => a.addEventListener(n, show));
  return () => { a.pause(); a.removeAttribute('src'); URL.revokeObjectURL(url); };
}

// ---------- Umschlag ----------
/** Tatze im Siegelwachs, zwei Haelften, damit es beim Oeffnen bricht */
const sealSVG = () => {
  const edge = Array.from({ length: 40 }, (_, i) => { const a = i / 40 * 2 * Math.PI, r = 27 + 1.7 * Math.sin(a * 5 + 0.6) + 1.1 * Math.cos(a * 8); return `${(32 + r * Math.cos(a)).toFixed(1)} ${(32 + r * Math.sin(a)).toFixed(1)}`; }).join('L');
  const art = `<path class="cs-wax" d="M${edge}Z"/><circle class="cs-ring" cx="32" cy="32" r="20.5"/>
    <path class="cs-paw" d="M22.5 41.5c0-6 4-9.8 9.5-9.8s9.5 3.8 9.5 9.8c0 3.4-2.6 5-5.2 4.2-2.8-.9-5.8-.9-8.6 0-2.6.8-5.2-.8-5.2-4.2z"/>
    <path class="cs-claw" d="M24.3 30c-1.7-3.8-1.5-8 .4-11.5M32 28.2c-.7-4.2-.2-8.3 1.2-11.7M39.7 30c1-3.7 1.2-7.6.2-11.5"/>`;
  return `<span class="env-seal" aria-hidden="true"><svg class="l" viewBox="0 0 64 64">${art}</svg><svg class="r" viewBox="0 0 64 64">${art}</svg></span>`;
};
/** Umschlag, zugeklebt und versiegelt; mit rider sitzt das Faultier auf der Kante */
const envelopeHTML = ({ rider = false, cls = '' } = {}) => `<div class="env ${cls}">
  <span class="env-back"></span>
  <span class="env-flap"><svg viewBox="0 0 280 118" preserveAspectRatio="none"><path class="ef-out" d="M6 0H274Q280 0 276 5L150 112Q140 120 130 112L4 5Q0 0 6 0Z"/><path class="ef-in" d="M6 0H274Q280 0 276 5L150 112Q140 120 130 112L4 5Q0 0 6 0Z"/></svg></span>
  <span class="env-letter"><i></i><i></i><i></i>${rider ? sloth('sit', { cls: 'env-sloth' }) : ''}</span>
  <svg class="env-front" viewBox="0 0 280 176" preserveAspectRatio="none"><path class="e-side" d="M0 1L132 92Q140 97 148 92L280 1V164Q280 176 268 176H12Q0 176 0 164Z"/><path class="e-fold" d="M4 172L120 88M276 172L160 88"/></svg>
  ${sealSVG()}
</div>`;

const letterHTML = (c, ex) => `<article class="cap-letter">
    <header><strong>${$t`Für den Tag, an dem ich ${esc(goalText(c, ex))} schaffe`}</strong><small>${esc(ex ? ex.name : '')}\u2003${esc(fullDate(c.createdAt))}</small></header>
    ${c.photo ? `<img class="cap-photo" src="${esc(c.photo)}" alt="${$t('Foto aus deiner Zeitkapsel')}">` : ''}
    ${c.text ? `<p class="cap-text">${esc(c.text)}</p>` : ''}
    ${c.audio ? playerHTML(c.audioSec) : ''}
  </article>`;

/**
 * Das Faultier oeffnet den Umschlag: Siegel bricht, Lasche klappt auf, der Brief hebt das Faultier hoch, dann liegt
 * die Nachricht offen da. Schon geoeffnete Kapseln (again) zeigen gleich den Brief.
 */
export function playCapsule(c, { again = !!c.openedAt, last = true } = {}) {
  if (document.querySelector('.cap')) return Promise.resolve();
  const ex = db.exercise(c.exerciseId);
  const by = again ? null : reachedBy(c);
  const done = again ? { kg: c.doneKg, reps: c.doneReps } : by ? by.set : null;
  const quick = again || still();
  const wrap = el(`<div class="cap guide ${quick ? 'read' : ''}" role="dialog" aria-modal="true" aria-labelledby="cap-title">
      <span class="fw-glow" aria-hidden="true"></span>
      <div class="cap-scroll">
        <div class="cap-top">
          <h1 class="title-xl" id="cap-title" tabindex="-1">${$t('Post von dir')}</h1>
          <p>${done && done.kg != null ? $t`${esc(targetText({ kg: done.kg }, ex))} × ${done.reps ?? 1} geschafft` : ''}\u2003<span class="nowrap">${esc(agoText(c.createdAt, again && c.openedAt ? new Date(c.openedAt) : new Date()))}</span></p>
        </div>
        ${quick ? '' : envelopeHTML({ rider: true })}
        ${letterHTML(c, ex)}
      </div>
      <div class="fw-foot"><button class="btn" type="button" data-cap-close>${again ? $t('Schließen') : last ? $t('Behalten') : $t('Nächster Umschlag')}</button></div>
    </div>`);
  const behind = document.getElementById('view');
  const wasInert = behind.inert;
  document.body.append(wrap);
  behind.inert = true;
  wrap.querySelector('#cap-title').focus({ preventScroll: true });
  const stopPlayer = c.audio ? bindPlayer(wrap, c.audio, c.audioSec) : () => {};
  const timers = [];
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  if (!quick) {
    // Brechen, Aufklappen, Hochheben: jede Stufe ist eine Klasse, die Bewegung steht in app.css
    at(1100, () => wrap.classList.add('crack'));
    at(1700, () => wrap.classList.add('flap'));
    at(2350, () => wrap.classList.add('rise'));
    at(3500, () => wrap.classList.add('read'));
  }
  if (!again) markOpened(c).catch((e) => console.error(e));
  return new Promise((resolve) => {
    let over = false;
    const close = () => {
      if (over) return;
      // Der erste Tipp waehrend der Bewegung springt zum Brief
      if (!wrap.classList.contains('read')) { timers.forEach(clearTimeout); wrap.classList.add('crack', 'flap', 'rise', 'read'); return; }
      leave();
    };
    const leave = () => {
      if (over) return;
      over = true;
      timers.forEach(clearTimeout);
      stopPlayer();
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('hashchange', leave);
      behind.inert = wasInert;
      wrap.classList.add('out');
      setTimeout(() => { wrap.remove(); resolve(); }, 260);
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('hashchange', leave);
    wrap.querySelector('[data-cap-close]').addEventListener('click', close);
    on(wrap, 'click', '.env', close);
  });
}
/** Mehrere Umschlaege nacheinander */
export async function playCapsules(list) {
  for (let i = 0; i < list.length; i++) await playCapsule(list[i], { last: i === list.length - 1 });
}

// ---------- Loeschen ----------
async function removeCapsule(c) {
  await db.deleteCapsule(c.id);
  undoBar($t('Zeitkapsel gelöscht'), () => db.putCapsule(c));
}

/** Kapsel angetippt (Liste oder Siegel im Graphen) */
export function openCapsuleSheet(c) {
  if (c.openedAt || reachedBy(c)) return playCapsule(c);
  const ex = db.exercise(c.exerciseId);
  const left = leftText(c);
  const s = openSheet({
    cls: 'cap-sheet',
    body: `${envelopeHTML({ cls: 'small' })}
      <h2>${$t`Für ${esc(goalText(c, ex))}`}</h2>
      <p>${$t`Versiegelt am ${esc(fullDate(c.createdAt))}. Darin: ${esc(listText(insideList(c)))}.`}</p>
      <p>${c.reps > 1 ? $t`Der Umschlag geht auf, sobald du ${esc(goalText(c, ex))} schaffst und das Workout beendest.` : $t`Der Umschlag geht auf, sobald du ${esc(targetText(c, ex))} bewegst und das Workout beendest.`}</p>
      ${left ? `<p class="cap-left">${esc(left)}</p>` : ''}
      <div class="stack-sm mt-16"><button class="btn" type="button" data-ok>${$t('Schließen')}</button>
        <button class="btn btn-text danger" type="button" data-del>${$t('Ungelesen löschen')}</button></div>`,
  });
  s.body.querySelector('[data-ok]').addEventListener('click', () => s.close());
  s.body.querySelector('[data-del]').addEventListener('click', () => { s.close(); removeCapsule(c); });
  return s;
}

/** Zeilen auf der Seite der Uebung */
export function capsuleRows(exId) {
  const ex = db.exercise(exId);
  return capsulesOf(exId).map((c) => {
    const ready = !c.openedAt && reachedBy(c);
    const sub = c.openedAt ? $t`Geöffnet am ${esc(fullDate(c.openedAt))}` : ready ? $t('Geschafft! Der Umschlag wartet auf dich.') : $t`Versiegelt am ${esc(fullDate(c.createdAt))}`;
    return `<div class="row cap-row ${ready ? 'ready' : ''}"><button class="cap-open" type="button" data-capsule="${esc(c.id)}">
        <span class="icon-disc sm ${c.openedAt ? 'is-open' : ''}">${icon(c.openedAt ? 'envelope' : 'sealed')}</span>
        <span class="grow"><span class="row-title">${$t`Für ${esc(goalText(c, ex))}`}</span><span class="row-sub">${sub}</span></span>
        <span class="row-value">${c.openedAt ? '' : ready ? `<strong>${$t('Öffnen')}</strong>` : esc(leftText(c))}</span></button>
      ${c.openedAt ? `<button class="icon-btn" type="button" data-capsule-more="${esc(c.id)}" aria-label="${$t('Mehr zur Zeitkapsel')}">${icon('more')}</button>` : icon('chevronRight', 'chev')}</div>`;
  }).join('');
}
export async function capsuleMenu(c) {
  const r = await actionSheet({ actions: [{ label: $t('Noch einmal lesen'), value: 'read', icon: 'envelope' }, { label: $t('Löschen'), value: 'del', icon: 'trash', danger: true }] });
  if (r === 'read') playCapsule(c);
  if (r === 'del') removeCapsule(c);
}

// ---------- Versiegeln ----------
const drafts = new Map(); // je Uebung, falls das Blatt aus Versehen zugeht; gilt, solange die App offen ist

/** goal: { kg, reps } vom Zielgewicht der Uebung */
export function openSealSheet(ex, goal0 = null) {
  const d = { ...(drafts.get(ex.id) || { kg: suggestKg(ex.id), reps: 1, text: '', photo: null, audio: null, audioSec: 0 }), ...(goal0 || {}) };
  drafts.set(ex.id, d);
  let rec = null, stopPlayer = () => {}, busy = false, sealed = false, undo = null;
  const plus = ex.tracking === 'zusatzgewicht_wdh' && ex.category !== 'plyometrie';
  const s = openSheet({
    title: $t('Nachricht an dich'),
    full: true,
    cls: 'cap-seal-sheet',
    body: `
      <p class="cap-intro">${$t`Du liest sie erst wieder, wenn du dieses Gewicht bei „${esc(ex.name)}“ geschafft hast.`}</p>
      <div class="cap-goal">
        <label class="field"><span class="field-label">${plus ? $t('Zusatzgewicht') : $t('Gewicht')}</span>
          <span class="input-unit"><input class="input" name="kg" inputmode="decimal" enterkeyhint="done" autocomplete="off" value="${d.kg != null ? esc(wInput(d.kg)) : ''}" placeholder="${esc(fmtNum(wu() === 'kg' ? 100 : 225))}"><span>${wu()}</span></span></label>
        <label class="field"><span class="field-label">${$t('Wiederholungen')}</span>
          <input class="input" name="reps" inputmode="numeric" enterkeyhint="done" autocomplete="off" value="${d.reps}"></label>
      </div>
      <p class="field-hint" data-hint aria-live="polite"></p>
      <label class="field mt-16"><span class="field-label" data-for></span>
        <textarea class="input cap-write" name="text" rows="7" maxlength="${MAX_TEXT}" placeholder="${$t('Was willst du dir an dem Tag sagen?')}">${esc(d.text)}</textarea></label>
      <div class="cap-extras" data-extras></div>
      <input type="file" accept="image/*" hidden data-file>
      <p class="field-error" data-error role="alert"></p>
      <div class="sheet-foot"><button class="btn" type="button" data-seal>${icon('sealed')}${$t('Versiegeln')}</button></div>`,
    onClose: () => { if (rec) rec.cancel(); rec = null; stopPlayer(); if (undo) undo.close(); if (sealed) drafts.delete(ex.id); },
  });
  const $ = (q) => s.body.querySelector(q);
  const kgIn = $('[name="kg"]'), repsIn = $('[name="reps"]'), text = $('[name="text"]'), err = $('[data-error]');

  const goal = () => { const kg = parseW(kgIn.value), reps = parseInt(repsIn.value, 10); return { kg, reps: Number.isFinite(reps) ? reps : null }; };
  const hint = () => {
    const { kg, reps } = goal();
    const ok = kg != null && kg > 0 && reps >= 1;
    $('[data-for]').textContent = ok ? $t`Für den Tag, an dem ich ${goalText({ kg, reps }, ex)} schaffe` : $t('Deine Nachricht');
    const best = ok ? bestFor(ex.id, reps) : null;
    $('[data-hint]').textContent = best == null ? '' : best >= kg ? $t`${goalText({ kg: best, reps }, ex)} hast du schon geschafft. Nimm mehr Gewicht.` : $t`Dein Bestwert: ${goalText({ kg: best, reps }, ex)}, es fehlen ${fmtW(kg - best, 1)} ${wu()}`;
  };
  const extras = (tick = null) => {
    stopPlayer();
    stopPlayer = () => {};
    $('[data-extras]').innerHTML = `
      ${d.photo ? `<div class="cap-pic"><img src="${esc(d.photo)}" alt="${$t('Dein Foto')}"><button class="icon-btn" type="button" data-photo-del aria-label="${$t('Foto entfernen')}">${icon('close')}</button></div>` : ''}
      ${d.audio ? `<div class="cap-rec">${playerHTML(d.audioSec)}<button class="icon-btn" type="button" data-audio-del aria-label="${$t('Sprachnachricht entfernen')}">${icon('close')}</button></div>` : ''}
      ${rec ? `<button class="btn cap-recording" type="button" data-rec-stop><i aria-hidden="true"></i>${$t('Aufnahme beenden')}<span data-rec-time>${clock(tick || 0)}</span></button>` : ''}
      ${rec || (d.photo && d.audio) ? '' : `<div class="btn-row">
        ${d.photo ? '' : `<button class="btn btn-secondary" type="button" data-photo>${icon('camera')}${$t('Foto')}</button>`}
        ${d.audio || !canRecord() ? '' : `<button class="btn btn-secondary" type="button" data-rec>${icon('mic')}${$t('Sprechen')}</button>`}
      </div>`}`;
    if (d.audio) stopPlayer = bindPlayer(s.body, d.audio, d.audioSec);
  };
  const fail = (msg, field) => { err.textContent = msg; if (field) { field.classList.add('invalid'); field.focus(); } };
  const stopRec = async () => {
    const r = rec;
    if (!r) return;
    const out = await r.stop();
    rec = null;
    if (s.closed) return;
    if (out && out.sec >= 0.5) { d.audio = out.data; d.audioSec = out.sec; }
    extras();
  };

  s.body.addEventListener('input', (e) => {
    err.textContent = '';
    e.target.classList.remove('invalid');
    if (e.target === text) { d.text = text.value; return; }
    const g = goal();
    d.kg = g.kg; d.reps = g.reps || 1;
    hint();
  });
  $('[data-file]').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { d.photo = await shrinkPhoto(f); err.textContent = ''; } catch (x) { fail($t('Dieses Bild lässt sich nicht öffnen.')); }
    if (!s.closed) extras();
  });
  on(s.body, 'click', '[data-photo]', () => $('[data-file]').click());
  on(s.body, 'click', '[data-photo-del]', () => { const p = d.photo; d.photo = null; extras(); undo = undoBar($t('Foto entfernt'), () => { d.photo = p; extras(); }); });
  on(s.body, 'click', '[data-audio-del]', () => { const a = [d.audio, d.audioSec]; d.audio = null; extras(); undo = undoBar($t('Sprachnachricht entfernt'), () => { [d.audio, d.audioSec] = a; extras(); }); });
  on(s.body, 'click', '[data-rec]', async (e, b) => {
    if (rec || busy) return;
    busy = true;
    b.disabled = true;
    try {
      const r = await record((sec) => { const t = $('[data-rec-time]'); if (t) t.textContent = clock(sec); }, stopRec);
      if (s.closed) r.cancel(); else { rec = r; err.textContent = ''; }
    } catch (x) {
      fail($t('Kein Zugriff auf das Mikrofon. Erlaube es in den Einstellungen des iPhones.'));
    }
    busy = false;
    if (!s.closed) extras();
  });
  on(s.body, 'click', '[data-rec-stop]', stopRec);
  on(s.body, 'click', '[data-seal]', async (e, b) => {
    if (busy) return;
    busy = true;
    if (rec) await stopRec();
    const { kg, reps } = goal();
    const best = reps ? bestFor(ex.id, reps) : null;
    let msg = null;
    if (kg == null || !(kg > 0) || kg > MAX_KG) msg = [$t('Trag ein Gewicht ein.'), kgIn];
    else if (!reps || reps < 1 || reps > 100) msg = [$t('Trag 1 bis 100 Wiederholungen ein.'), repsIn];
    else if (best != null && best >= kg) msg = [$t('Das hast du schon geschafft. Nimm mehr Gewicht.'), kgIn];
    else if (!d.text.trim() && !d.photo && !d.audio) msg = [$t('Schreib etwas, mach ein Foto oder sprich dir etwas auf.'), text];
    if (msg) { busy = false; fail(...msg); return; }
    b.disabled = true;
    try {
      const c = await seal({ exerciseId: ex.id, kg, reps, text: d.text, photo: d.photo, audio: d.audio, audioSec: d.audioSec });
      sealed = true;
      await sealShow(c, ex);
      s.close();
    } catch (x) {
      console.error(x);
      busy = false;
      b.disabled = false;
      fail($t('Speichern hat nicht geklappt. Vielleicht ist der Speicher voll.'));
    }
  });
  hint();
  extras();
  return s;
}

/** Kurz zeigen, wie der Brief im Umschlag verschwindet und das Siegel daraufgedrueckt wird */
function sealShow(c, ex) {
  const quick = still();
  const wrap = el(`<div class="cap guide sealing ${quick ? 'quick' : ''}" role="status"><span class="fw-glow" aria-hidden="true"></span>
    ${envelopeHTML()}
    <div class="cap-sealed"><strong>${$t('Versiegelt')}</strong><p>${$t`Bis zu dem Tag, an dem du ${esc(goalText(c, ex))} schaffst.`}</p></div></div>`);
  document.body.append(wrap);
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve();
      wrap.classList.add('out');
      setTimeout(() => wrap.remove(), 280);
    }, quick ? 1400 : 3000);
  });
}
