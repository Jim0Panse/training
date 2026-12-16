// Bausteine der Muskelbalance, die mehrere Ansichten zeigen: Statistik (Kurzansicht) und Wochenplan.

import { STATUS_KEYS, STATUS_COUNT_LABEL, ratioText } from '../lib/balance.js';
import { esc } from '../lib/dom.js';
import { fmtNum } from '../lib/format.js';

/** Ein Befund aus topFindings(): Muskel unter dem Ziel oder unausgeglichenes Paar */
export function findingHTML(f) {
  if (f.type === 'muscle') {
    const m = f.m;
    return `<li><i class="bdot b-${m.status}"></i><span class="grow">${esc(m.name)}</span><b>${esc(fmtNum(m.perWeek, 1))} von ${m.target.from}</b></li>`;
  }
  const p = f.p;
  return `<li><i class="bdot p-${p.level}"></i><span class="grow">${esc(p.a)} : ${esc(p.b)}</span><b>${esc(ratioText(p))}</b></li>`;
}

/** Farbstreifen (ein Feld je Muskel) und die Anzahl je Status darunter */
export function stripHTML(muscles, { statusOf = (m) => m.status, labels = STATUS_COUNT_LABEL } = {}) {
  const count = {};
  muscles.forEach((m) => { const s = statusOf(m); count[s] = (count[s] || 0) + 1; });
  return `<div class="bal-strip" aria-hidden="true">${muscles.map((m) => `<i class="b-${statusOf(m)}"></i>`).join('')}</div>
    <div class="bal-counts">${STATUS_KEYS.filter((k) => count[k]).map((k) => `<span><i class="bdot b-${k}"></i>${count[k]} ${labels[k]}</span>`).join('')}</div>`;
}
