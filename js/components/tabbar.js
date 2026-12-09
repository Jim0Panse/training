// Tab-Leiste unten: Start · Verlauf · Statistik · Uebungen

import { icon } from '../lib/icons.js';

export const TABS = [
  { id: 'start', label: 'Start', href: '#/start', icon: 'grid' },
  { id: 'verlauf', label: 'Verlauf', href: '#/verlauf', icon: 'calendar' },
  { id: 'statistik', label: 'Statistik', href: '#/statistik', icon: 'chart' },
  { id: 'uebungen', label: 'Übungen', href: '#/uebungen', icon: 'dumbbell' },
];

export function renderTabbar(nav) {
  nav.style.setProperty('--tab-n', TABS.length);
  nav.innerHTML = TABS.map((t) =>
    `<a class="tab" href="${t.href}" data-tab="${t.id}" aria-label="${t.label}">${icon(t.icon)}<span>${t.label}</span></a>`).join('');
  nav.addEventListener('click', (e) => {
    const a = e.target.closest('.tab');
    if (!a) return;
    // Erneutes Tippen auf den aktiven Tab: nach oben scrollen
    if (location.hash === a.getAttribute('href')) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  // Den Tab, auf dem man schon ist, beim Druecken etwas groesser zeigen, samt seiner Linse.
  // Mindestens kurz, damit auch ein schneller Tipp sichtbar antwortet.
  let pressAt = 0, releaseTimer = null;
  const press = (e) => {
    const a = e.target.closest('.tab');
    if (!a || !a.classList.contains('on') || e.button > 0) return;
    clearTimeout(releaseTimer);
    pressAt = performance.now();
    nav.classList.add('pressing');
    a.classList.add('pressing');
  };
  const release = () => {
    if (!nav.classList.contains('pressing')) return;
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(() => {
      nav.classList.remove('pressing');
      nav.querySelectorAll('.tab.pressing').forEach((t) => t.classList.remove('pressing'));
    }, Math.max(0, 160 - (performance.now() - pressAt)));
  };
  nav.addEventListener('pointerdown', press);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => nav.addEventListener(type, release));
}

export function setActiveTab(id) {
  document.querySelectorAll('.tab').forEach((t) => {
    const on = t.dataset.tab === id;
    t.classList.toggle('on', on);
    if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
  });
  // Glas-Linse unter den aktiven Tab schieben; beim ersten Mal ohne Gleiten
  const bar = document.querySelector('.tabbar');
  const i = TABS.findIndex((t) => t.id === id);
  if (!bar) return;
  bar.classList.toggle('has-active', i >= 0);
  if (i >= 0) bar.style.setProperty('--tab-i', i);
  if (!bar.classList.contains('ready')) requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('ready')));
}
