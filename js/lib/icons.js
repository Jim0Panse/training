// Eigene, schlichte Linien-Icons (24 x 24, Strich in currentColor).

function gearPath() {
  // Zahnrad als Umriss: 8 Zaehne, aussen 9,6 / innen 7,2
  const n = 8, R = 9.6, r = 7.2, cx = 12, cy = 12;
  const pt = (rad, deg) => {
    const a = (deg - 90) * Math.PI / 180;
    return `${(cx + rad * Math.cos(a)).toFixed(2)} ${(cy + rad * Math.sin(a)).toFixed(2)}`;
  };
  let d = '';
  for (let i = 0; i < n; i++) {
    const c = i * 360 / n;
    d += (i === 0 ? `M${pt(r, c - 15)}` : '') +
      ` L${pt(R, c - 10)} L${pt(R, c + 10)} L${pt(r, c + 15)}` +
      ` A${r} ${r} 0 0 1 ${pt(r, c + 360 / n - 15)}`;
  }
  return d + ' Z';
}

const P = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="2.2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2.2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2.2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2.2"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M3.5 10h17M8.5 3v4M15.5 3v4"/>',
  chart: '<path d="M6 19.5v-6M12 19.5v-15M18 19.5v-9.5"/>',
  dumbbell: '<path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11"/>',
  gear: `<path d="${gearPath()}"/><circle cx="12" cy="12" r="2.8"/>`,
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  band: '<rect x="2.6" y="8.2" width="18.8" height="7.6" rx="3.8" transform="rotate(-35 12 12)"/>',
  chevronLeft: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
  chevronRight: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
  chevronDown: '<path d="M5.5 9.5L12 16l6.5-6.5"/>',
  chevronUp: '<path d="M5.5 14.5L12 8l6.5 6.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  more: '<circle cx="5.5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5"/>',
  pencil: '<path d="M4.5 19.5h4l10-10-4-4-10 10z M12.5 7.5l4 4"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.5 15.5l4.5 4.5"/>',
  sliders: '<path d="M4 8h8.5M16.5 8H20M4 16h3.5M11.5 16H20"/><circle cx="14.5" cy="8" r="2"/><circle cx="9.5" cy="16" r="2"/>',
  trophy: '<path d="M8 4h8v5.5a4 4 0 0 1-8 0z"/><path d="M8 6.2H5.2v1.3A3.2 3.2 0 0 0 8 10.7M16 6.2h2.8v1.3a3.2 3.2 0 0 1-2.8 3.2M12 13.5v3.5M8.5 20h7M10 17h4v3h-4z"/>',
  info: '<circle cx="12" cy="12" r="8.8"/><path d="M12 11v5.5M12 7.7v.1"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  timer: '<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V10M9.8 3h4.4M12 3v3.5M18 7l1.3-1.3"/>',
  scale: '<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="4.5"/><path d="M8.3 10a5 5 0 0 1 7.4 0M12 10.2l1.4-1.9"/>',
  // Fitnessstudio: beladene Langhantel im Rack
  gym: '<path d="M8 20.5v-17h8v17M1.8 10.5h20.4M4.4 6.8v7.4M19.6 6.8v7.4"/>',
  kettlebell: '<path d="M9.3 9.5V8.2a2.7 2.7 0 0 1 5.4 0v1.3"/><path d="M7.2 9.5h9.6a1.8 1.8 0 0 1 1.8 1.6l.9 7.1a1.6 1.6 0 0 1-1.6 1.8H6.1a1.6 1.6 0 0 1-1.6-1.8l.9-7.1a1.8 1.8 0 0 1 1.8-1.6z"/>',
  layers: '<path d="M12 4l8.5 4.5L12 13 3.5 8.5z"/><path d="M3.5 12.5L12 17l8.5-4.5M3.5 16.2L12 20.7l8.5-4.5"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1" fill="currentColor"/><circle cx="4.8" cy="12" r="1" fill="currentColor"/><circle cx="4.8" cy="17.5" r="1" fill="currentColor"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  pause: '<path d="M9 6v12M15 6v12" stroke-width="2.6"/>',
  undo: '<path d="M8.5 5 4 9.5 8.5 14M4.5 9.5H14a5.25 5.25 0 0 1 0 10.5h-3.5"/>',
  stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.5"/>',
  arrowUp: '<path d="M12 19V5.5M6.5 11L12 5.5 17.5 11"/>',
  arrowDown: '<path d="M12 5v13.5M6.5 13l5.5 5.5 5.5-5.5"/>',
  trendUp: '<path d="M4 16.5l5.5-5.5 3.5 3.5L20 7.5M14.5 7.5H20V13"/>',
  grip: '<path d="M8 8h8M8 12h8M8 16h8"/>',
  link: '<path d="M10.5 13.5a3.6 3.6 0 0 0 5 0l3-3a3.6 3.6 0 0 0-5-5l-1 1M13.5 10.5a3.6 3.6 0 0 0-5 0l-3 3a3.6 3.6 0 0 0 5 5l1-1"/>',
  unlink: '<path d="M10.5 13.5a3.6 3.6 0 0 0 5 0l3-3a3.6 3.6 0 0 0-5-5l-1 1M13.5 10.5a3.6 3.6 0 0 0-5 0l-3 3a3.6 3.6 0 0 0 5 5l1-1M4 4l16 16"/>',
  swap: '<path d="M7.5 4L4 7.5 7.5 11M4 7.5h13.5M16.5 13l3.5 3.5-3.5 3.5M20 16.5H6.5"/>',
  share: '<path d="M12 14.5V3.8M7.8 7.8L12 3.6l4.2 4.2M5 12.5v6A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-6"/>',
  download: '<path d="M12 3.8v10.7M7.8 10.3l4.2 4.2 4.2-4.2M5 12.5v6A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>',
  moon: '<path d="M19.5 14.6A7.8 7.8 0 1 1 9.4 4.5a6.3 6.3 0 0 0 10.1 10.1z"/>',
  phone: '<rect x="6.5" y="3" width="11" height="18" rx="2.8"/><path d="M10.5 18h3"/>',
  note: '<path d="M5.5 4.5h13v9.5l-5.5 5.5H5.5z"/><path d="M13 19.5v-5.5h5.5"/>',
  body: '<circle cx="12" cy="4.8" r="2.1"/><path d="M5.5 9h13M12 9v6M8.8 20.5L12 15l3.2 5.5"/>',
  biceps: '<path d="M21.2 20c-3.900.5-8.300.5-12.800.4-3.500-.1-5.300-2.100-4.800-5.500L4.900 6.400C5.200 4 6.700 2.800 9 2.800h2.400a2.300 2.300 0 0 1 0 4.600H9.700L9.300 13.800c1.200-1.900 3.100-2.900 5.300-2.900 2.900 0 5.200 1.500 6.600 4"/><path d="M9.300 13.800c.1 1.400.8 2.400 2 2.900"/>',
  warn: '<path d="M12 4.5l8.5 15h-17z"/><path d="M12 10.5v4M12 17.3v.1"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  heart: '<path d="M12 19.8C7.2 16.4 3.8 13.2 3.8 9.3A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 8.2 1.9c0 3.9-3.4 7.1-8.2 10.5z"/>',
  users: '<circle cx="9" cy="8.4" r="3.4"/><path d="M3 19.2c.4-3.4 2.8-5.4 6-5.4s5.6 2 6 5.4M15.6 5.3a3.3 3.3 0 0 1 0 6.2M17.4 14.2c2 .7 3.3 2.5 3.6 5"/>',
  rings: '<circle cx="8.8" cy="14" r="5.3"/><circle cx="15.2" cy="14" r="5.3"/><path d="M7.2 5.2h3.2"/>',
  plane: '<path d="M20.5 3.5c-1.3-1.3-3-1-4.2.2l-3 3-8.3-1.9-1.5 1.5 6.7 3.5-3.2 3.3-2.5-.4-1.2 1.2 3.5 1.9 1.9 3.5 1.2-1.2-.4-2.5 3.3-3.2 3.5 6.7 1.5-1.5-1.9-8.3 3-3c1.2-1.2 1.9-1.5 1.6-2.8z"/>',
  cake: '<path d="M4 20.2v-6a2.5 2.5 0 0 1 2.5-2.5h11a2.5 2.5 0 0 1 2.5 2.5v6zM4 16c1.3 1.2 2.7 1.2 4 0s2.7-1.2 4 0 2.7 1.2 4 0 2.7-1.2 4 0M12 11.7V8M12 5.2V3.6"/>',
  home: '<path d="M4 11.2L12 4.3l8 6.9v7.3a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 18.5zM9.7 20.3v-5.8h4.6v5.8"/>',
  star: '<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  bolt: '<path d="M13 3L5.5 13.5H12L11 21l7.5-10.5H12z"/>',
  flask: '<path d="M9.5 3.5h5M10.5 3.5v5.2L5.2 17.6A2 2 0 0 0 6.9 20.5h10.2a2 2 0 0 0 1.7-2.9L13.5 8.7V3.5"/><path d="M7.8 14h8.4"/>',
  repeat: '<path d="M4.5 12V10a4 4 0 0 1 4-4h11M16.5 3l3 3-3 3M19.5 12v2a4 4 0 0 1-4 4h-11M7.5 21l-3-3 3-3"/>',
  volume: '<path d="M4.5 9.5h3.5L12.5 5.5v13L8 14.5H4.5z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
  eyeOff: '<path d="M4 4.5l16 15"/><path d="M9.7 6.3A9 9 0 0 1 12 6c5 0 8 4 9 6a14 14 0 0 1-2.7 3.5M6.5 7.8A14 14 0 0 0 3 12c1 2 4 6 9 6a9 9 0 0 0 4.1-1"/><path d="M10 10.1a2.8 2.8 0 0 0 3.9 3.9"/>',
  mute: '<path d="M4.5 9.5h3.5L12.5 5.5v13L8 14.5H4.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  voice: '<path d="M5 5h14a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-6.5L8 20.5v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M8.5 9.5v2.5M12 8.5v4.5M15.5 9.5v2.5"/>',
  skipNext: '<path d="M6 6v12l9-6zM18 6v12"/>',
  skipBack: '<path d="M18 6v12l-9-6zM6 6v12"/>',
  expand: '<path d="M4.5 9.5v-5h5M19.5 9.5v-5h-5M4.5 14.5v5h5M19.5 14.5v5h-5"/>',
  sport: '<circle cx="12" cy="12" r="8.5"/><path d="M5.6 6.2c2.6 3.3 2.6 8.3 0 11.6M18.4 6.2c-2.6 3.3-2.6 8.3 0 11.6"/>',
  // Hauptsport: ein schlichtes Bild je Sportart (data/sports.js), sp_eigene fuer alles andere
  sp_badminton: '<g transform="rotate(42 12 12)"><path d="M9.3 14.8L4.1 5.2C3.3 2.8 6.6 1.3 8.3 3.5 9.2.9 14.8.9 15.7 3.5 17.4 1.3 20.7 2.8 19.9 5.2L14.7 14.8zM8.3 3.5L11 14.8M15.7 3.5L13 14.8"/><path d="M9.2 18.3h5.6a2.8 2.8 0 0 1-5.6 0z" fill="currentColor"/></g>',
  sp_tennis: '<circle cx="12" cy="12" r="8.5"/><path d="M5.6 6.2c2.6 3.3 2.6 8.3 0 11.6M18.4 6.2c-2.6 3.3-2.6 8.3 0 11.6"/>',
  sp_tischtennis: '<circle cx="10" cy="10" r="6.2"/><path d="M14.4 14.4l5.1 5.1"/><circle cx="18.6" cy="5.4" r="1.6"/>',
  sp_fussball: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8.7l3.1 2.3-1.2 3.7h-3.8L8.9 11z"/><path d="M12 8.7V3.5M15.1 11l4.9-1.6M13.9 14.7l3 4.2M10.1 14.7l-3 4.2M8.9 11L4 9.4"/>',
  sp_basketball: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5v17M6.1 5.9c2.5 3.5 2.5 8.7 0 12.2M17.9 5.9c-2.5 3.5-2.5 8.7 0 12.2"/>',
  sp_volleyball: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12c0-3.4 1.3-6.2 3.6-7.7M12 12c-3.1 1.8-6.4 2-8.4 1M12 12c3.1 1.8 4.6 4.2 4.5 7.2"/>',
  sp_handball: '<circle cx="12" cy="12" r="8.5"/><path d="M4.2 8.6c5 1.9 10.6 1.9 15.6 0M4.2 15.4c5-1.9 10.6-1.9 15.6 0"/>',
  sp_laufen: '<path d="M3.5 17.5h17a1 1 0 0 0 1-1c0-1.6-1.2-2.6-2.8-3l-4.4-1-2.6-4.7H9.1l-.6 1.6c-1.4.3-3 .1-4.2-.7l-.8 4.3z"/><path d="M3.3 15h18.2M10.6 9.8l1.4.9M11.8 8.2l1.3.9"/>',
  sp_radfahren: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l3.5-6.5L11.7 16zM9.5 9.5H15l3 6.5M11.7 16L15 9.5M15 9.5l-.8-2.5h2.3M8.3 9.5h2.4"/>',
  sp_schwimmen: '<circle cx="16.5" cy="6.5" r="1.8"/><path d="M5 12.5l4.5-3.5 2.5 2 3.5-1.5"/><path d="M3 16c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1M3 19.5c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1"/>',
  sp_klettern: '<path d="M2.5 19.5L9.5 7.5l3.7 6.2 2.1-3.2 6.2 9z"/><path d="M7.6 10.8l1.9 1.6 1.8-1.6"/>',
  sp_kampfsport: '<path d="M8 20.5h7.5v-3.2c2-1 3.5-3 3.5-5.8V8a4.5 4.5 0 0 0-4.5-4.5H11A4.5 4.5 0 0 0 6.5 8v3.2a2.4 2.4 0 0 0-2.1 3.2l.7 2A2 2 0 0 0 8 17.3z"/><path d="M8 17.3h7.5M10 9.5h5.5"/>',
  sp_golf: '<path d="M10.5 18.5V3.5l7.5 3.7-7.5 3.7"/><path d="M6.8 16.6c-2 .4-3.3 1-3.3 1.8 0 1.3 3.8 2.3 8.5 2.3s8.5-1 8.5-2.3c0-.9-1.8-1.7-4.5-2.1"/>',
  sp_rudern: '<path d="M4.5 19.5L16 8M19.5 19.5L8 8"/><path d="M14.7 6.9l2.4-2.9a1.7 1.7 0 0 1 2.4-.1l.6.6a1.7 1.7 0 0 1-.1 2.4l-2.9 2.4zM9.3 6.9L6.9 4a1.7 1.7 0 0 0-2.4-.1l-.6.6A1.7 1.7 0 0 0 4 6.9l2.9 2.4z"/>',
  sp_ski: '<path d="M8.2 20.5V6.8c0-1.7-.5-2.6-1.6-3.3v17zM12.2 20.5V6.8c0-1.7-.5-2.6-1.6-3.3v17z"/><path d="M17.3 5.5v15M15.4 17.8h3.8M16.2 4.2h2.2"/>',
  // Eishockey gibt es seit 1.66 nicht mehr zur Auswahl; das Bild bleibt fuer alle, die es vorher gewaehlt haben
  sp_eishockey: '<path d="M16.8 3.5l-5.2 13.1a2 2 0 0 1-1.9 1.3H4.8a1.3 1.3 0 0 0 0 2.6h6a3.6 3.6 0 0 0 3.3-2.3l5.5-13.8z"/><path d="M16.8 18.3c0-.6 1-1 2.2-1s2.2.4 2.2 1v1.3c0 .6-1 1-2.2 1s-2.2-.4-2.2-1z"/>',
  sp_turnen: '<path d="M7 3v8M17 3v8"/><circle cx="7" cy="15.2" r="4.2"/><circle cx="17" cy="15.2" r="4.2"/>',
  // Bewegung zerlegt: ein Bogen aus einzelnen Augenblicken
  motion: '<path d="M4 18.5A13.5 13.5 0 0 1 17.5 5"/><circle cx="4.6" cy="18.6" r="1.6" fill="currentColor"/><circle cx="8.2" cy="9.4" r="1.6" fill="currentColor"/><circle cx="18" cy="5" r="2.2" fill="currentColor"/><path d="M13 19h7M16.5 15.5V19"/>',
  // Zeitkapsel (components/capsule.js)
  envelope: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.2 7.2l6.4 5.3a2.2 2.2 0 0 0 2.8 0l6.4-5.3"/>',
  sealed: '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4.2 7l5 4.1M19.8 7l-5 4.1"/><circle cx="12" cy="12.6" r="2.7" fill="currentColor"/>',
  camera: '<path d="M4 8.8A2.3 2.3 0 0 1 6.3 6.5h1.4l1.5-2h5.6l1.5 2h1.4A2.3 2.3 0 0 1 20 8.8v7.9a2.3 2.3 0 0 1-2.3 2.3H6.3A2.3 2.3 0 0 1 4 16.7z"/><circle cx="12" cy="12.6" r="3.3"/>',
  mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.8"/>',
  flag: '<path d="M6 21V3.8"/><path d="M6 4.8h12.2l-2.9 4.4 2.9 4.4H6z"/>',
  // Zyklus (lib/cycle.js)
  drop: '<path d="M12 3.2c3.3 3.9 6.3 7.3 6.3 11a6.3 6.3 0 0 1-12.6 0c0-3.7 3-7.1 6.3-11z"/><path d="M9.1 14.4a3 3 0 0 0 2.7 2.8"/>',
  sp_eigene: '<circle cx="12" cy="14.8" r="5.2"/><path d="M9.2 10.4L6.5 3.5h3.8l1.7 4.2 1.7-4.2h3.8l-2.7 6.9"/><path d="M12 12.6v4.4"/>',
  flame: '<path d="M12 21c-3.8 0-6.5-2.6-6.5-6 0-3.4 2.5-5.4 3.7-7.8.7 1.4 1.4 2.3 2.4 2.8 0-2.8 1-5.2 3-7 .6 3 2 4.6 3 6.4.6 1.2.9 3.2.9 5.6 0 3.4-2.7 6-6.5 6z"/><path d="M12 21c-1.7 0-2.8-1.2-2.8-2.7 0-1.7 1.4-2.7 2.2-4.3.9 1.3 3.4 2.4 3.4 4.3 0 1.5-1.1 2.7-2.8 2.7z"/>',
};

/** Liefert ein Inline-SVG-Icon als HTML-String. */
export function icon(name, cls = '') {
  const body = P[name] || P.info;
  if (name.startsWith('sp_')) cls += ' fine'; // viele Linien: etwas duennerer Strich (app.css, .ic)
  return `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
