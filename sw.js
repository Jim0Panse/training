// Service Worker: haelt die komplette App offline verfuegbar (Cache zuerst).
// WICHTIG: Bei jeder Aenderung an App-Dateien CACHE_VERSION erhoehen!
const CACHE_VERSION = 'training-v62';

const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'js/boot.js',
  'js/app.js',
  'js/version.js',
  'js/router.js',
  'js/db.js',
  'js/data/muscles.js',
  'js/data/body-shapes.js',
  'js/data/sports.js',
  'js/data/exercises.js',
  'js/data/templates.js',
  'js/data/mobility.js',
  'js/data/quotes.js',
  'js/lib/dom.js',
  'js/lib/icons.js',
  'js/lib/format.js',
  'js/lib/theme.js',
  'js/lib/skin.js',
  'js/lib/streak.js',
  'js/lib/muscle-load.js',
  'js/lib/stats.js',
  'js/lib/sport.js',
  'js/lib/pager.js',
  'js/lib/balance.js',
  'js/lib/plan.js',
  'js/lib/exercise-search.js',
  'js/lib/workout.js',
  'js/lib/estimate.js',
  'js/lib/hold-sort.js',
  'js/lib/swipe.js',
  'js/lib/roll.js',
  'js/lib/bodyweight.js',
  'js/lib/backup.js',
  'js/lib/share-file.js',
  'js/lib/share-image.js',
  'js/components/header.js',
  'js/components/tabbar.js',
  'js/components/sheet.js',
  'js/components/undo.js',
  'js/components/body-map.js',
  'js/components/body-card.js',
  'js/components/chart.js',
  'js/components/exercise-picker.js',
  'js/components/muscle-picker.js',
  'js/components/stopwatch.js',
  'js/components/bodyweight-sheet.js',
  'js/components/sloth.js',
  'js/components/dot-gauge.js',
  'js/components/pause-sheet.js',
  'js/components/sloth-talk.js',
  'js/components/sloth-motion.js',
  'js/components/seg.js',
  'js/components/switch.js',
  'js/components/press.js',
  'js/components/calendar.js',
  'js/components/sport-card.js',
  'js/components/balance-parts.js',
  'js/components/plan-parts.js',
  'js/components/event-sheet.js',
  'js/components/share-sheet.js',
  'js/components/exercise-figure.js',
  'js/figure/mathe.js',
  'js/figure/anatomie.js',
  'js/figure/koerper.js',
  'js/figure/formen.js',
  'js/figure/beinpresse.js',
  'js/figure/hack-squat.js',
  'js/figure/maschine.js',
  'js/figure/hueftmaschine.js',
  'js/figure/leg-extension.js',
  'js/figure/leg-curl.js',
  'js/figure/hip-abduction.js',
  'js/figure/hip-adduction.js',
  'js/figure/wade.js',
  'js/figure/wadenheben-stehend.js',
  'js/figure/wadenheben-presse.js',
  'js/figure/haltung.js',
  'js/figure/uebung.js',
  'js/figure/geraete.js',
  'js/figure/bankdruecken.js',
  'js/figure/brustmaschine.js',
  'js/figure/kabelzug.js',
  'js/figure/stuetz.js',
  'js/figure/hang.js',
  'js/figure/latzug.js',
  'js/figure/uebungen/bankdruecken-lh.js',
  'js/figure/uebungen/bankdruecken-multipresse.js',
  'js/figure/uebungen/bodendruecken-kh.js',
  'js/figure/uebungen/brustpresse-schraeg.js',
  'js/figure/uebungen/brustpresse.js',
  'js/figure/uebungen/butterfly.js',
  'js/figure/uebungen/dips-unterstuetzt.js',
  'js/figure/uebungen/dips.js',
  'js/figure/uebungen/fliegende-kh.js',
  'js/figure/uebungen/fliegende-schraeg-kh.js',
  'js/figure/uebungen/kabel-flys-oben-unten.js',
  'js/figure/uebungen/kabel-flys-unten-oben.js',
  'js/figure/uebungen/kabel-flys.js',
  'js/figure/uebungen/kh-bankdruecken.js',
  'js/figure/uebungen/klimmzuege-negativ.js',
  'js/figure/uebungen/klimmzuege-neutral.js',
  'js/figure/uebungen/klimmzuege-untergriff.js',
  'js/figure/uebungen/klimmzuege-unterstuetzt.js',
  'js/figure/uebungen/klimmzuege.js',
  'js/figure/uebungen/latzug-eng.js',
  'js/figure/uebungen/latzug-untergriff.js',
  'js/figure/uebungen/latzug.js',
  'js/figure/uebungen/liegestuetze-fuesse-erhoeht.js',
  'js/figure/uebungen/liegestuetze-haende-erhoeht.js',
  'js/figure/uebungen/liegestuetze-knie.js',
  'js/figure/uebungen/liegestuetze.js',
  'js/figure/uebungen/negativbank-lh.js',
  'js/figure/uebungen/schraegbank-kh.js',
  'js/figure/uebungen/schraegbank-lh.js',
  'js/figure/uebungen/schraegbank-multipresse.js',
  'js/figure/worker.js',
  'js/figure/render.js',
  'js/figure/faultier.js',
  'js/views/home.js',
  'js/views/settings.js',
  'js/views/appearance.js',
  'js/views/workout-select.js',
  'js/views/template-edit.js',
  'js/views/active-workout.js',
  'js/views/summary.js',
  'js/views/history.js',
  'js/views/session-detail.js',
  'js/views/stats.js',
  'js/components/balance-section.js',
  'js/views/muscles.js',
  'js/views/sport.js',
  'js/views/plan.js',
  'js/views/plan-event.js',
  'js/views/templates.js',
  'js/views/template-detail.js',
  'js/views/sandbox.js',
  'js/views/streak.js',
  'js/dev/testdata.js',
  'js/views/calendar-year.js',
  'js/views/muscle-detail.js',
  'js/views/exercises.js',
  'js/views/exercise-detail.js',
  'js/views/exercise-edit.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
  );
  // Kein skipWaiting: Die neue Version wartet, bis der Nutzer „Neu laden“ tippt.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Seitenaufrufe immer mit der gecachten App-Huelle beantworten
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('index.html', { ignoreSearch: true }).then((hit) => hit || fetch(req))
    );
    return;
  }
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req))
  );
});
