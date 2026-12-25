# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

„SlothyCoach“ (formerly „Training“) is a private workout tracker (PWA) for the user's iPhone. It is plain HTML, CSS and JavaScript (ES modules) served as static files. There is no package manager, build step, test suite or linter.

- It is hosted on GitHub Pages from the public repo `Jim0Panse/training`, branch `main`: https://jim0panse.github.io/training/
- The full spec is in `PLAN.md` (German). When you work on a feature, read the sections that cover it. It is git-ignored, like `design/` and `trainingsplan/`, which hold design references and the user's training plan.
- The user works in German:
  - UI text is German, with umlauts and German quotes („…“). Every text also needs its English version, see „Languages“ below.
  - Never separate pieces of text with middle dots („ · “). Use an em space (`\u2003`) instead; the gap is enough.
  - Code comments are German but written without umlauts (ae, oe, ue, ss).

## Running and checking

The static server needs no Node or Python:

```
powershell -NoProfile -ExecutionPolicy Bypass -File tools/server.ps1 -Port 8100
```

It serves the folder above `tools/`, sends `Cache-Control: no-store`, and listens only on localhost. In the desktop app, the launch entries `training` (8100) and `training-test` (8101) live in the workspace's `.claude/launch.json`, one folder up, with paths relative to that folder.

There are no automated tests. Check changes by running the app in the browser pane, at 375 × 812, in light and dark mode.

Each port is its own origin, with its own IndexedDB and localStorage. Both ports hold the user's data:
- 8100 is the user's own dev profile. Leave it alone.
- 8101 is where the user tries new versions. You may read there, but never write data.
- The user also clicks around in the pane's tabs, so do your checks in your own background tab.

For your own checks:
1. Add a temporary launch entry that runs `tools/server.ps1` on a spare port, e.g. 8104. A new port starts with an empty profile.
2. When you are done, open a non-app page on that origin, e.g. `/sw.js`. From there, delete its IndexedDB, localStorage, sessionStorage, caches and service-worker registrations.
3. Stop the server and remove the launch entry.

Pane quirks:
- While the pane is hidden, it draws no frames. View Transitions (the settings zoom) never finish, so set `document.startViewTransition = undefined` in your test tab. Click by JS rather than by coordinates.
- Synthetic `TouchEvent`s work under the mobile viewport emulation. Use them to drive the swipe-back gesture and the long-press sorting.

### Dev switches

These are URL parameters. The app remembers them in localStorage.

- `?dev=1` turns dev mode on and `?dev=0` turns it off. In dev mode, Einstellungen › „Entwicklung“ can generate 12 weeks of test workouts and weights, all marked `dev: true`, and delete them again (`js/dev/testdata.js`). The statistics need this kind of history to show anything. Never press it in the user's 8101 profile.
- `?sw=1` and `?sw=0` switch the service worker on localhost. It is off unless switched on, so changes show at once. Switch it on to rehearse an update.
- If old code still runs, the document was not reloaded: navigating to a URL that differs only in the hash keeps the document. Use `location.reload()`.

## Architecture

Privacy is why the app exists: all data stays in IndexedDB on the device. There is no server and there are no external requests.
- The CSP in `index.html` (`default-src 'self'`) enforces this.
- The CSP also blocks inline scripts, so new script code must live in its own file. Inline styles are allowed.
- Charts, the body figure, the sloth mascot and the icons are hand-made SVG, not libraries.

### Start-up

`index.html` loads three scripts:
- `js/boot.js`, a classic script, sets the theme before the first paint and blocks pinch zoom.
- `js/splash.js`, a classic script at the top of `body`, plays the loading screen (sloth, SC logo, lock) while the modules load. Everything appears together and it is over quickly: the user found a staggered, longer animation annoying. It shows only on a real fresh start: not after a reload (`training-splash` in sessionStorage) and not while a workout runs (`training-running` in localStorage, set by `app.js`). A tap skips it. Because it runs before the modules, its sentence stands there in both languages. `window.splashDone` resolves once it is gone. For your own checks, set `training-splash` in sessionStorage to get past it: in a hidden pane it stays up to 8 seconds.
- `js/app.js`, a module, registers all routes. It then runs `db.init()`, draws the tab bar, calls `startRouter()`, and registers the service worker with its update bar. If a workout is running, the app opens it at start.

### Views

- Each view in `js/views/*.js` exports `render(root, params, { isBack })`, which may return a cleanup function. `isBack` is true when the user returns to the page from one above it.
- Views build DOM from template strings with `el()` and must escape user text with `esc()`. Events go through delegation with `on()`. All three come from `js/lib/dom.js`.
- Views redraw through `db.subscribe(...)`.
- A route in `app.js` sets `tab` to mark its tab-bar entry, `tabbar: false` to hide the bar, and `root: true` for a main menu.

### Router (`js/router.js`)

A hash router that never creates browser-history entries, so iOS offers no swipe of its own. Read its header comment before changing anything about navigation; versions 1.8.2–1.8.4 tried to tame the iOS history swipe and failed.
- Every page change uses `history.replaceState`. The visited pages live in the router's own `stack`, kept in sessionStorage (`training-stack`) across a reload.
- The main menus are Start, Verlauf, Statistik (also `/statistik/:period`) and Übungen. Navigating to one replaces the whole stack, so they are left only through the tab bar. Everything else is pushed on top.
- Back goes through `[data-back]` buttons, `goBack(fallback)`, or the app's own swipe from the left edge (24 px, touch and mouse). The swipe shows a DOM snapshot of the previous page underneath, taken when that page was left. On a main menu there is nothing to swipe back to, and there is never a forward.
- The router intercepts internal links `<a href="#/…">`. Navigate with such links, `navigate(hash, { replace })` or `goBack()`, never by setting `location.hash`.
- In Chromium, `navigation.entries().length` must stay 1. Only the iPhone shows how the gesture feels.

### Data (`js/db.js`)

- IndexedDB `training` with the stores `settings`, `bodyweight`, `exercises`, `templates`, `sessions` and `capsules` (since DB version 2).
- Everything is loaded into `db.state` at start. Every change is written through at once.
- Debounced writers, such as the running workout, register with `db.onFlush()`. `flushAll()` runs on hide, on pagehide and before an update reload.
- A paused workout stays the active session (`status: 'active'`). `pausedAt` marks the start of the pause, `pausedMs` sums up past pauses. Always take a workout's duration from `sessionDuration()` in `lib/stats.js`, never from `startedAt` alone. Opening the workout resumes it.
- Statistics are never stored. They are computed live in `lib/stats.js`, `lib/balance.js`, `lib/plan.js` and `lib/muscle-load.js`. Set counts use only strength (`kraft`) exercises; plyometrics count only for recovery.
- Plyometrics (`isPlyo()` in `lib/stats.js`) always log a weight: tracking is `gewicht_wdh` or `zusatzgewicht_wdh` (`trackingAllowed()`; `upgradeData()` converts old ones), and an empty weight counts as 0. They have no e1RM and never count bodyweight as load; charts and trends use the heaviest weight, the trend in kg (`exerciseTrend()`).
- The main sport (e.g. badminton) lives in the settings, so it needs no store of its own and travels with the backup: `settings.sport` (name, icon, preset or custom sport, muscles, intensity, training times), `settings.sportLog` (one entry per day, `done` or `skipped`) and `settings.sportCustom` (the user's own sports, so their muscles survive a switch). `lib/sport.js` turns it into loads: always for recovery, for weekly sets only with `countWeek`, in the muscle balance (4 weeks, 12 weeks, Wochenplan) only with `countBalance` (`sportInBalance()`; falls back to `countWeek` until the user flips the switch there).
- The balance rates weekly sets in five steps, `low` / `mid` / `ok` / `much` / `high` (Wenig, Solide, Ziel, Viel, Überlastet), from `TARGETS` in `js/data/muscles.js` (4, 10, 15, 20 sets; 2, 4, 8, 12 for `small` muscles). Their colours are fixed and do not follow the accent colour: brown, lime, green, orange, red (chosen by the user).
- The weekly plan is `template.days` (0 = Monday … 6 = Sunday). Together with the training times in `settings.sport` it makes the whole week at `#/wochenplan`; the start button and the card on Start read it too. `analyzePlan()` in `lib/plan.js` rates a typical planned week with the same rules as the real weeks (`tallyWorkout`/`tallyLoad`/`evaluateTally` from `lib/balance.js`) and adds recovery conflicts and a suggested move. Muskelbalance shows it as the range `plan` (`#/muskelbalance/plan`). The page „Muskeln“ (`views/muscles.js`) holds Woche, Erholung and Balance (`components/balance-section.js`) behind one switch; `#/muskeln` and `#/muskelbalance` open the same page in different modes. Always present it as a recommendation: the user's body feeling comes first.
- Two workouts on one day can alternate (`settings.plan.alt`, e.g. Lower A/B). Whichever was done longest ago is up next. `weekPlan(week)` computes this live for the current and later weeks; nothing about the rotation is stored.
- Games and tournaments live in `settings.sportEvents`. On their days they replace the fixed training times: `slotsOn()` returns them in the shape of a training slot. An event with `week: true` makes its week a tournament week, which uses the second plan (`template.eventDays`, `settings.plan.eventAlt`) if the user has set one up (`settings.plan.event`). Weeks with an event are rated by `analyzeWeek()`, which only checks recovery.
- `settings.sex` (`'m'` or `'w'`) picks the body figure. Both bodies are in `js/data/body-shapes.js` with the same muscle IDs and viewBox. Draw every figure through `components/body-map.js`, so all views change together. `app.js` also swaps the figures in the router's page snapshots.

### Languages (`js/lib/i18n.js`)

The app is in German and English. German stands in the code and is the key; `js/i18n/en.js` holds the English (`EN`).
- Wrap every text the user sees or a screen reader reads: `$t('Übung suchen')`, or `` $t`Noch ${n} Sätze` `` with the key `'Noch {0} Sätze'`. Then add the entry to `en.js`, in alphabetical order. `{0:l}` starts a value in lower case, `{0:u}` in upper case. If one German text needs two translations, tell them apart with `##`: `$t('Satz##Spalte')`.
- Keep whole sentences in one `$t`. Never glue sentence parts together, and write singular and plural as two texts: the word order differs.
- A missing translation shows the German text. On localhost it also warns in the console and lands in `window.__missing`, which must stay empty after a click through the new pages. Texts that were never wrapped do not show up there.
- Write natural gym English with US spelling, not word for word: working set, warm-up set (badge W), reps, superset, record, streak, recovery, weekly plan, practice (training for the main sport), primary and secondary muscle, front/side/rear delts, lats, quads.
- The sloth has its own quotes per language in `data/quotes.js`. Do not translate them; write lines that work in that language.
- The choice (`'system'`, `'de'`, `'en'`) is in localStorage (`training-lang`) and in `settings.lang`, so it travels with the backup. `system` takes the first device language the app knows, otherwise English. It holds from page load on, because many texts sit in constants, so a switch reloads the app (`setLangPref()`).
- **The database and backups always hold the German seed texts.** `lib/i18n-data.js` translates at the border of `db.js`: `toLang()` after loading, `toStore()` before every write and in the export. It only touches texts the user has not changed. New write paths in `db.js` need `toStore()`; compare by ID, never by name.
- A new built-in exercise needs its name in `EX_NAMES` (`js/i18n/en-exercises.js`; seed notes and warm-ups are in `SEED_TEXTS` there), and all sentences of its animation file in `FIGURE_EN` (`js/i18n/en-figure.js`, loaded only in English).
- Numbers, dates and times go through `lib/format.js`, which uses `locale` (`fmtSpan`, `fmtTimeOf`, `fmtDM`, `PCT`). Never write „Uhr“ or a date by hand. A new install on a device set to US English starts with pounds.
- Check new pages in both languages: English words are often shorter, sometimes longer.

### Seed data and migrations

- `js/data/` holds static data: muscles with weekly set targets, mobility routines and the sloth's quotes.
- It also holds the seed: built-in exercises, and the starter plans (`data/plans.js`) as templates.
- **Starter plans:** `buildPlan()` in `data/plans.js` builds templates from the survey answers. Days per week, equipment and experience decide which splits are offered (`SPLITS`, the first one is the recommended one; names and descriptions in `SPLIT_INFO`, `lib/setup.js`), the main goal (`settings.goals[0]`) picks reps and focus, experience and equipment (`settings.level`, `settings.gear`) pick the exercise for each movement: beginners in a gym get mostly machines and cables.
  - The length (`settings.minutes`, 45 to 120) is an upper limit, not a target. `fill()` hands out sets where a muscle still needs some that week and stops when more would hardly help, so a plan may be clearly shorter; the survey then says so. Never pad a plan to fill the time.
  - An item with `warmup: false` gets no warm-up set, because an exercise before it already warmed the muscle up. Time per set stands in `data/minutes.js`, shared with `lib/estimate.js`.
  - `seed()` writes the default plan; `applyStarter()` in `lib/setup.js` replaces it at the end of the first survey. Repeating the survey never touches existing templates: `addStarter()` only adds, and only if the user says so.
  - The user's own training plan is no longer in the code. It lives in their app and in their backups, and no migration may touch templates.
  - Template IDs start with `start-` (`isStarter()`), which also decides whether a template or session name is translated. A new name or warm-up text needs an entry in `SEED_TEXTS`. Starter plans never contain weights.
  - After a change, run `(await import('/js/dev/plan-check.js')).checkPlans()` in the browser. It rates all combinations (about 1,400, some 15 seconds) with the weekly plan's rules, in memory only; `errors` must stay empty.
- The seed is written on first start and never overwritten. If existing installs need a change, add a migration in `db.js`:
  - `upgradeData()` for things like renamed muscle IDs (via `upgradeExerciseMuscles` in `data/muscles.js`).
  - `upgradePlan()`, gated by `SEED_VERSION`, for new built-in exercises.
- The user's own exercise table (a claude.ai Sheet, „SlothyCoach Übungsdatenbank“, 300 rows) is in the app completely since `SEED_8`. It was added in batches: each batch is a `SEED_n` list in `data/exercises.js`, listed in `SEED_ADDED` under its `SEED_VERSION`. Never add to a batch that has been committed; start a new one. Exercises the user deleted stay deleted, and one with the name of an own exercise is skipped. English names go into `aka`, which only the search uses. `OTHER_NAMES` in `data/exercise-names.js` adds what `aka` lacks, without a migration: every built-in exercise must be found by its German and its English name. `SAME_WORDS` there does the same for the user's own exercises, word by word.
- Muscles the app has no group for count under a neighbour (rotator cuff: shoulder, shin: calves), with a note; list such exercises in `STAND_INS`, so the balance never suggests them.
- Both migrations also run after a backup import (`replaceAll`).

### Other pieces

- **Interval timer** (`#/timer`, `#/timer/lauf`): a countdown timer for circuits, EMOM, AMRAP and the main sport. It is separate from the rest stopwatch in the workout, which the user wants counting up, never down. It is reached from Start, the workout selection, the running workout and the main sport page.
  - `lib/timer.js` is the engine and knows no page: `schedule(cfg)` turns a timer (`kind` `interval` / `emom` / `amrap` / `watch`, times in seconds) into steps, `timerState()` gives the current moment, `onTimer()` reports every tick. Time comes from `origin` or, when paused, `held`. The running timer lives in localStorage (`training-timer`), so it survives a reload.
  - Tones and speech are planned slightly ahead in `lib/timer-sound.js`; missed ones are dropped. Speech uses only voices on the device (`localService`), because others send the text to a server. iOS plays nothing while the screen is locked, so the engine holds a wake lock while the timer runs.
  - `components/timer-pill.js` shows the running timer on all other pages. `data/timers.js` holds only two ready-made timers, for the gym; the main sport has none on purpose. The user adds their own to either list (`settings.timers`, `for: 'gym'` or `'sport'`) in `components/timer-editor.js`, which also is the form on the timer page. The last setting is in `settings.timerLast`, the signal in `settings.timerSound`; all travel with the backup.
  - Times are always written `1:00`, never „1 min“, so the digits roll in place.
  - The voice sheet lists the device's voices, the best ones first (`voices()`).
  - The running timer and its last page (`.tm-run`, `.tm-done`) are the only views that also work in landscape.
  - Finished timers are not stored and count in no statistic.
- **Tiles on Start** (`TILES` in `views/home.js`, `lib/tile-sort.js`): holding a tile shrinks all of them to flat rows, then it can be dragged. The order is in `settings.homeOrder` (`null` = default); Einstellungen › Erscheinungsbild resets it. Two half tiles (`data-half`) in a row share a line, a single one becomes wide. A new tile needs an entry in `TILES`.
- **Play button** (`components/tabbar.js`): a tap opens the workout selection, holding it (`HOLD_MS`, a ring fills up) starts today's workout at once. If a workout is running it opens that one; if nothing is due, it opens the selection with a short note.
- **Day of the weekly plan** (`openDayPlan()` in `components/plan-parts.js`): a tap on a day in the streak tile or on the page „Serie“ shows what is planned or done there. The cells carry `data-plan-day`; a new place that shows the dots must bind them.
- **Breaks in the calendar**: days of a break (`settings.streakPauses`) carry `data-pause`; a tap opens `openPauseInfo()` in `components/pause-sheet.js` with reason and period. Days with a workout still open the workout.
- **Undo** (`components/undo.js`): every deletion ends with `undoBar(text, restore)` instead of a toast, so a new way to delete needs one too. The bar lives outside the views and survives page changes and sheets. If the undo only makes sense inside a view (a draft, the running workout), keep the returned handle and `close()` it in the view's cleanup. `takeItem()` in `lib/workout.js` removes an exercise and returns the function that puts it back, superset included.
- **Swipe to delete** (`lib/swipe.js`): sets, body weight entries, the user's own timers and workouts. The row follows the finger up to the open position, then against resistance while the red pill stretches; past 56 % of the width it snaps and letting go deletes at once.
  - Row and pill lie side by side, never on top of each other: the cards are glass, so red would shine through. One loop per frame moves everything; no CSS transitions on the row.
  - A row is `<div class="… sw-row">${delButton()}<main></div>`, a single card also has `sw-card`. `onDelete(row)` runs at once and returns the function that deletes after the animation, so it must look up its item right away. Every use also needs a way without swiping (a menu) and an `undoBar`.
  - Swiping right is optional: `onAlt(row)` with `altHint(symbol, text)` in the row. Sets use it to switch between warm-up and working set. It starts beyond `LEFT_EDGE`, because the left edge belongs to the swipe-back.
- **Swapping an exercise** (`components/swap-sheet.js`, `lib/substitutes.js`): „Übung tauschen“ in the menu of an exercise in the running workout, e.g. when the machine is taken. It lists every exercise that shares a primary muscle, ranked by how much the trained muscles overlap (`EQUAL` splits „Gleichwertig“ from „Ähnlich“), and searches all others.
  - It opens with five suggestions only (`FIRST`), those the user has already done first; „Weitere Vorschläge“ shows the full lists.
  - A tap first opens a preview with the 3D figure and the open instructions (`openExercise()` in `components/exercise-sheet.js`); only its button swaps. The same sheet without the button opens from the exercise name in the running workout.
  - Exercises done on the same machine come last, under „Am selben Gerät“: `data/stations.js` lists which ones share a station. A new built-in exercise on a machine, rack or cable that others use too needs an entry there.
  - `item.insteadOf` holds the planned exercise, for the way back. Working sets already checked stay with their exercise, and the new one takes over the open ones (`item.splitFrom`); such a split swap never asks about the template.
- **Timed exercises** (tracking `zeit`, e.g. plank): the target time is `item.seconds` in a template and `item.target.seconds` in a workout. The play button in the set row runs it down in `components/hold-timer.js`, full screen in the look and with the sounds of the interval timer but independent of its engine; at the end the set is checked. „Jetzt beenden“ logs the seconds held and keeps the target for the next sets, the cross logs nothing and lets the rest go on. Checking off directly always works.
- **Rest stopwatch**: `startRest()` in `views/active-workout.js` starts it after a checked set. In a superset it starts only when the whole round (the same set row of all its exercises) is checked; until then a rest that is still running stops. The signal time (`settings.stopwatchIntervalSec`, 0 to 300 s, 0 = no sound) is set with the slider `REST` in `components/time-slider.js`, which the survey uses with `MINUTES`.
- **Finishing a workout** goes through `closeSession()` in `lib/workout.js`. The arrow in the summary calls `reopenWorkout()`, which brings back the open sets from sessionStorage and counts the time since the end as a pause. `autoFinish()` ends a workout after 2 hours without any action (`activeAt`, last `doneAt`) at its last checked set; paused workouts and ones without a checked set stay open. `app.js` checks at start, on return to the app and every minute.
- **Rolling numbers** (`lib/roll.js`): mark a value with `data-roll="key"` and redraw through `rollSwap(box, draw)`; changed digits roll like an odometer. `countUp()` counts the summary's figures up.
- **First start**: `settings.onboarding` runs `'survey'` → `'tour'` → `null`. Only `seed()` of a new real database sets `'survey'`; existing installs, the Testbereich and an imported backup have `null`, so they never see it unasked. `app.js` reads it at start, and Einstellungen › „Hilfe“ starts both parts again.
  - The survey (`views/onboarding.js`, route `#/einrichtung`) saves only at its end, and only the questions the user answered. Goal, experience, equipment, days and workout length lead to a preview of the starter plan, where the user can pick another split. „How often per week“ also sets the weekly plan, because the streak is computed from it: through `applyStarter()` on the first start, later through `savePlanDays()`.
  - „How often“ also works without days: then `settings.weekGoal` holds the number of workouts per week, and the streak counts against it until a workout gets fixed days (`weekGoal()` in `lib/streak.js`). The length is set with `components/time-slider.js` (20 to 200 minutes).
  - The tour (`components/tour.js`) walks through `STOPS`: a route, the selector to highlight and the text. If you move or rename something it points at, check that stop. At some stops the user tries things: `task` is the prompt, `tap` a spot whose tap leads on, `use` a spot that really works, `live` watches whether it is done. `guard()` blocks every other tap, and „Weiter“ always works. The practice sets reuse the workout's classes and `stopwatchBar()`, but save nothing.
  - The first finished workout is celebrated once (`components/first-workout.js`, `settings.firstCheered`), before the summary animates.
  - Tour and celebration carry the class `guide`, which blocks the swipe-back. The Testbereich section „Erster Start“ (`STARTS` in `views/sandbox.js`) starts every part on its own.
- **Milestones**: the summary of the 10th, 25th, 50th and 100th workout has a glowing gold card (`MILESTONES` in `views/summary.js`, `.ms-glow`).
- **Greetings of the sloth** (`components/sloth-wish.js`): after entering a break (`why`: `'krank'`, `'urlaub'` or `'reise'`) and once on the day of a game or tournament, the sloth comes up with a wish. In the summary and on the timer's last page it lifts the barbell while the stars sparkle; a tap does it again (`components/sloth-motion.js`).
- **Backup** (`lib/backup.js`): JSON export and import. Start reminds of it only after 5 workouts without any backup, later after 30 days (`backupDue()`), and says how many workouts exist only on this device (`backupReason()`).
- **Exercise animation** (`components/exercise-figure.js`, `js/figure/`): a 3D figure in our own WebGL 2 shows the exercise on its page. `MODULES` lists the exercises that have one. A new exercise needs a file `js/figure/uebungen/<id>.js`, an entry in `MODULES` and one in `sw.js`, plus its English texts. Every built-in exercise has one: the 300 rows of the user's exercise table and the eleven from the training plan and the mobility routines. New built-in exercises need one too.
  - A file in `uebungen/` holds only what is special: main and secondary muscles (same IDs as in the database), phases, execution, tips. The movement comes from a family module: `bankdruecken.js`, `brustmaschine.js`, `kabelzug.js`, `stuetz.js` (push-ups), `hang.js` (dips, pull-ups), `latzug.js`, `rudern.js` and `rudersitz.js` (rows), `ruecken.js`, `schulter.js`, `schultermaschine.js`, `arme.js` (curls, pressdowns, grip), `trizeps.js`, `kniebeuge.js`, `ausfall.js` (lunges, step-ups), `beinmaschine.js`, `heben.js` (deadlifts, hinges, swings), `bruecke.js` (bridges, hip thrusts, nordic curls), `fusshebel.js` (calves, shins), `bauch.js` (planks, crunches), `rumpf.js` (leg raises, rotations, ab wheel, quadruped; also `ruhe()`/`mitRuhe()`), `gewichtheben.js` (cleans, jerk, snatch, thruster), `tragen.js` (carries, Turkish get-up), `dehnung.js` (neck, shoulder, arm and wrist mobility), `boden.js` (spine and hip mobility, mostly on the mat), `beindehnung.js` (leg, calf and foot mobility), `sprung.js` (jumps), `wurf.js` (medicine ball, burpee), `laufen.js` (walking, running, sprints, hill, running drills), `rad.js` (bikes and bike ergometers), `treppe.js` (stairs, stair climber, cross trainer, climbing machine), `ergometer.js` (rowing and ski ergometer), `schwimmen.js`, `seilsprung.js` (jump rope, jumping jack, battle ropes), `schlitten.js` (sled, bear crawl), `boxen.js`. `frei.js` moves dumbbells and bars with the hands, `kabelturm.js` does the same for anything on a single cable tower. `uebung()` in `uebung.js` joins both and holds the label points of the muscles.
  - Equipment must look the same in every exercise. Take it from `geraete.js` (barbell, dumbbell, bench, rack, Smith machine, EZ bar, landmine, mat, bars, cable parts, box, step, kettlebell, trap bar, gym ball, ankle strap, ab wheel, foam roller, rubber band, walls, door frame, medicine ball, hurdle, floor lines, flat plates, treadmill, bike parts, road bike wheels, saddle and handlebar (`rennlenker()`; the hands sit on the hoods at `GRIFFHOERNCHEN`), bike helmet, stairs, slope, sled, jump rope, battle ropes, heavy bag, boxing glove, swim lane; `querbank()` is the flat bench turned sideways) or `maschine.js` (seat, frame, weight stack); never draw a second version.
  - `figur()` in `haltung.js` turns hips, trunk angle and the targets of hands and feet into a pose, mirrored by default. `armRe` and `beinRe` give the right side its own pose (`pose.re`, written as if it were the left side). With `armRe` the exercise counts as one-sided: the left side works and only its muscles light up. `einseitig` sets this by hand, e.g. for one-legged exercises with `beinRe`.
  - The mesh is built from the left half of the rest pose (`REST`) and mirrored. In that pose the feet must not touch the body's middle and the back must be straight. Exercises whose range has no such moment return a plain stand for `k < 0` and set `REST: -1`; `mitRuhe(pose, { hueft, knie, heb })` does that. Its joint angles should lie near the middle of the exercise's range, or the mesh gets spikes at knee and armpit. The mesh itself is built from `netzhaltung()` in `haltung.js`: the same pose with a straight neck and the elbow bent at most 60° (`NETZBEUGE`), because biceps and forearm grow together when bent further and the stretched arm then looks like a club. If the forearm would hit something, it swings aside or the whole arm moves out; a hand that grows onto a thigh tears open as soon as it moves. After a change to it, run `js/dev/arm-check.js`: `dicke()` measures the girth along the upper arm, `verwachsen()` finds such joined parts.
  - Timing: `senken` (lower first), `ziehen` (contract first) and `halten` (holds for time, only the breath moves), `DEHNEN` (into the stretch, hold while breathing, release; needs the phases `hoch`, `halten`, `ab`), `WECHSELN` (sides in turn, `k` 1 = middle) and `kreisen()`, all in `uebung.js`. `eigenerTakt()` builds a timing with its own named phases. Movements with several steps (cleans, get-up) are lists of key poses: `schluessel()` in `mathe.js` blends every number in them, and without its own `k` the timing passes the time in seconds.
  - Jumps are key poses for `haltungen()` in `sprung.js`: hip, trunk, feet as `[x, height, z, heel lift]` and arms as angles. Whoever moves forward stays on the stage: `fahrt(t)` says how far the floor has passed, and `bodenlinien()` moves lines or hurdles beneath the figure (the way of one round must be a multiple of their spacing). `runde()` keeps cycles from stopping at the seam. If the end does not lead back to the start, `schnitt: true` in `eigenerTakt()` fades the stage out and in.
  - Seated machines share `js/figure/maschine.js` (seated pose, frame, weight stack, rep timing); the two hip machines also share `hueftmaschine.js`. `geraet()` returns `{ fest, teile }`, and `bewegt(k)` returns one matrix per moving part.
  - Legs, upper arm (`arm`), forearm (`hand`), hand (`griff`, optional) and head move by their own bones; helper bones turned halfway keep shoulder and elbow round (`arme()` in `render.js`). `flach: true` in a pose gives the open hand instead of the fist. The older leg exercises move trunk, head and arms as one rigid piece.
  - Exercises that people do in different ways get one animation per way: `VARIANTEN` in `exercise-figure.js` maps the exercise to its ways, and a switch above the stage picks one (`settings.figureWay`). `calf-raise` is the example. The ways do not change tracking or muscles.
  - Swimming: `WASSER` in the exercise is the height of the water surface; `render.js` draws it translucent over figure and equipment (`FS_WASSER`, colour `wasser` in the palette). The figure stays in place and the lane rope moves past it.
  - Ropes are chains of unit cylinders (`strecke()` in `haltung.js`), computed anew for every moment in `bewegt()`.
  - Calf raises roll over the ball of the foot (`js/figure/wade.js`): the toes are a small bone of their own (`zehen` in the pose, `uZ` in `render.js`). A pose without `zehen` moves them with the foot.
  - `ZIELE` has two slots for main muscles and one for secondary ones; `a+b` puts two muscles into one slot. A joint can light up too: `gelenk: ['sprunggelenk']` in `uebung()` takes a main slot (`koerper.js` colours the area around the ankle).
  - The user wants movements a human can really do. Joint limits to keep: ankle about 40° towards the shin, elbow and knee about 150°, hip to the side about 60°. A stretched arm never swings straight back: behind the body it goes out to the side (`KREIS` in `dehnung.js`). In jumps and runs, `bein()` in `sprung.js` keeps the foot relaxed in the air. In a pose given by `sohle` and `spitze`, `sohle` wins, so a turning foot needs both to turn.
  - There are two bodies, a man and a woman, chosen by `settings.sex` like the 2D figures (`waehle()` in `anatomie.js`). Both share `TEILE` and the skeleton except the shoulder width; `FORMEN` holds the differences. Check every new exercise with both. Feet are bare, in the body colour, with toes only hinted at.
  - The body is described in `js/figure/anatomie.js`: strands (`s`), ellipsoids (`e`) and, for the flat trunk muscles, plates with an outline on the unrolled trunk (`p`). `koerper.js` turns it into a mesh once per exercise, in a worker (1–2 s).
  - Every muscle ID of the app must light up in the right shape, split as in `js/data/body-shapes.js`.
  - The user wants the figure neutral: one body colour, muscles as soft contours. No fibres, skin tones, eyebrows or coloured lips, and nothing that looks like ribs. The heads must look human, not like aliens: real proportions, eyes with lids, nose, lips, ears and hair as one closed shape in a darker tone. The woman must be recognisable by her head (softer face, hair in a high bun that clears benches and pads). Both look gently friendly, chosen by the user from three drafts: mouth corners just above the middle, brows and lids a little open, no visible mouth line. A clearer smile was rejected.
  - Hair is a part of the head with `haar: true`; `linie` holds the height of the hairline per angle (`ansatz()` in `koerper.js`). In the mesh, value 15 means hair on the head and toes on the foot; `render.js` colours it with `haar` from the palette.
    - A part with `helm: true` or `helm: false` exists only with or without a helmet (`helm: true` in the resting pose, passed on by `ruhe()`): the woman's bun sits low under the bike helmet, the man's swept-back locks disappear. `straehnen()` in `render.js` draws the strands in the shader.
  - The neck bends by itself: `hals()` in the vertex shader of `render.js` lays it on an arc between chest and head, so it keeps its thickness and length. `halsbogen()` in `mathe.js` is the same formula and `kopfLage()` in `haltung.js` puts the head at the end of the arc; change them together. The mesh is always built with a straight neck (`netzhaltung()`), whatever the resting pose. Never go back to mixing two matrices there.
  - The body really touches what it lies, sits or kneels on. Heights over the mat are constants in `geraete.js`: `LIEGE` (on the back), `SEITE` (on the side), `SITZ` and `SITZ_KNIE` (sitting with legs straight or bent), `KNIE_Y`, `HAND_Y`, `SPANN` (foot stretched when kneeling); `polster()` is the distance from hip to pad on benches and seats. The two bodies differ in thickness: `liegt: true` in `figur()` lowers the woman a little, and `polster()` depends on the body, so call it in a function, never in a module constant. After a change run `js/dev/contact-check.js`: `kontakt()` measures every body part against the surface below, `naehe()` against pads, rolls and bars, `offen()` finds holes in the mesh. Up to 3 cm sunk in is soft tissue; nothing may hover.
  - A hand that does not carry weight follows the forearm. Lay it on the shin or thigh with `oben` and `finger` tilted, not flat in the air, or the wrist shows a kink.
  - `arme()` in `haltung.js` keeps wrists within human limits: a flat hand turns on its surface, and a bar may lie slanted in the fist (`schief`, 14° unless given). The slant belongs to the hand only; `griff.stab` is the true direction of the bar, so draw equipment along that.
  - Check poses with `js/dev/joint-check.js` (joints beyond human limits, arms inside the body, parts below the floor; `verlauf()` lists the arm angles over time) and `js/dev/figure-body.js` (heads and bodies from all sides, `reihe()` for a sheet of many exercises). About 30 exercises are reported just above a limit; that is known.
    - `hueftdrehung` in it is the thigh turned around its own axis against the pelvis (limits 60 outwards, 48 inwards). When a leg swings high, foot and pelvis turn first, or the hip joint would have to do what no human can. In the frog position of the climber a higher value is right.
  - Each phase in `PHASEN` names its breathing (`atem`); the stage shows it with a circle that grows while inhaling. Keep the muscle list below it still, without moving bars.
  - The trunk is one bone. Hip hinges turn it as a whole. `beuge` in `figur()` rounds the back between pelvis and ribs (`biege()` in `mathe.js`, the same formula in the vertex shader of `render.js`; change both together). `brustkorb()` and `beckenVon()` convert between pelvis and chest. `beuge` below 0 stretches the back, `neige` bends it to the left and `dreh` twists it to the left; `kipp` and `wende` do the same with the whole trunk. `rumpfLage()` gives both bones, `amKoerper()` finds points on chest or head, e.g. for a hand on the head.
  - `kippe()` lays the finished pose on its side (side plank).
  - `router.js` sends `abzug` to a canvas before it copies the page for the swipe-back, so the figure redraws and can be copied.
- **Sport movements** („Der Schlag, zerlegt“, route `#/bewegung/:sport`, reached from the main sport page): the 3D figure plays one typical movement per preset sport, first at real speed, then in slow motion. A tap on a phase holds it and shows how hard each muscle works and which of the user's exercises make it stronger.
  - `data/sport-moves.js` maps the 16 presets of `data/sports.js` to their file in `js/figure/sport/`. A new preset sport needs an entry there, a movement, an icon, timers in `data/timers.js`, its name in `SPORTS` (`lib/i18n-data.js`) and all files in `sw.js`.
  - A movement is built with `bewegung()` in `js/figure/sport.js`: key poses for `haltungen()`, moving equipment, trail (`spur`) and phases. Each phase has the load per muscle from 0 to 1 (`last`; `[left, right]` if the sides differ) and exercise IDs (`uebungen`, all must exist). Its sentences go into `FIGURE_EN`; if a title needs another English word than in the exercises, add `##Sport` to the key.
  - `lib/sport-moves.js` computes the state of an exercise live („seit 5 Wochen nicht gemacht“, „+18 % in 4 Wochen“). `components/sport-move.js` is the stage and the lists.
  - Right-handed: arms are `[upper arm, forearm, grip]` as directions at the chest, the right side mirrored. The racket points exactly where the grip points; keep it 15–90° off the forearm, or the wrist bends too far. `ruhigerGriff()` and `ruhigeHand()` keep the hand from jumping when a handle passes the line of the forearm; mixing directions by hand brings the jumps back. For a stick in both hands use `amStiel()`, and give the club face its own direction `n` per key pose. `ruhigerEllbogen()` then swings the elbows aside wherever forearm or wrist would twist too far.
    - A club or stick that swings around the body (golf) is led by the left arm: option `fuehrt` of `haltungen()`, see `gefuehrt()` in `sport.js`. The key poses give the direction and distance from shoulder to hand (`a`, `l`), the stick (`d`) and the elbow (`vl`); the right hand follows on the shaft. Keep the stick 25–105° off the forearm. `js/dev/stick-solver.js` finds such poses for both hands, given the wanted stick direction. Guiding the hands along points in space instead twists the wrists.
    - When an arm swings from behind the body to overhead, add a key pose in which it hangs down and one in which it points forward. Without them it takes the shortest way, through the side, and the elbow flips.
    - The leg of a kick (`tritt()`) bends like a hinge: the shin must lie on the same side of the thigh until it is straight.
  - The motion must look like a human, not like an animation. `fluss()` in `sport.js` turns the key poses into a table once and adds what real movement has: pelvis, trunk, upper arm and forearm start one after the other (`VOR`), nobody stands quite still, loaded feet stay put and steps lift the foot, and in the air the centre of mass follows a true parabola. So never key a flight by hand beyond its take-off, height and landing times. A value missing in a key pose simply runs on; an empty pose `{}` holds everything.
    - Options of `haltungen()`: `gleitet` (feet slide or hang: climbing), `mit` (fields that travel with the body in flight, e.g. the ball `b`). `f.blick(t => point)` turns the head to what the athlete watches. `treff` in `bewegung()` is the moment of the hit, `tritt` marks a kick.
    - Real numbers decide: peak turning speeds of pelvis and chest, flight time and hand or foot speed come from biomechanics studies. `js/dev/motion-check.js` (see its header) measures them, plus wrist and knee angles, sliding feet and jerks. Run it after every change; `dreht` far above 3000°/s outside the hit means a hand flips.
    - Arms and legs slow down before they are fully stretched (`weichStrecken()` in `mathe.js`), or knees and elbows snap. The shoulder blade follows the arm (`blatt()` in `haltung.js`), and an empty hand is `'locker'`, not flat.
  - Check with `js/dev/figure-sheet.js` (see its header): it draws moments side by side and reports how far hands miss their target. At the hit, ball, face of the racket and flight of the ball must fit together.
  - The head follows `f.blick()` slowly and within soft limits (`blickfolge()`, `halsgrenze()`): the gaze is smoothed in the world, the eyes do part of the way, and a target straight above the head does not turn it. The head should stay below about 500°/s.
- **Time capsules** („Zeitkapsel“, `lib/capsules.js`, `components/capsule.js`): a message to oneself (text, photo or voice) sealed at a weight of an exercise. The seal sits in the exercise's chart. Whether one is due is computed from checked working sets done after sealing (`reachedBy()`); only the opening is stored. The summary opens due envelopes before its own animation; missed ones wait on the exercise page. Photo and recording are `data:` URLs in the store `capsules`, so they travel in the backup. The CSP allows `media-src 'self' blob:` for playback.
- **Share image** (`components/share-sheet.js`, `lib/share-image.js`): „Teilen“ in the summary and in the workout detail turns a workout into a 1080 × 1920 PNG, in three designs. The user finds the two blue ones (`hantel`, `muskeln`) out of date; `stapel` is in „Glut“. Drafts for more are in `design/teilen/`.
  - `stapel` weighs the workout in sloths, see „Pile“ below.
  - `hantel` is the app logo loaded with the workout: one plate per exercise, height = heaviest set, thickness = number of sets, gold = record. `muskeln` shows both body figures.
  - The image is an SVG string drawn to a canvas, so CSS does not reach it: colours stand in the SVG, the sloth comes from `slothArt()` and the figures from `figureArt()`. Keep text between y 170 and 1780, where Instagram and WhatsApp put no controls.
  - The preview already is the finished PNG, because iOS only opens the share menu directly from a tap.
- **Pile** („Gewogen in Faultieren“): the moved weight as a heap of sloths, washing machines or small cars, only on the share design `stapel`.
  - `lib/compare.js` holds the weights and picks the thing per workout (`thingFor()`: mostly sloths, every sixth time something else). More than 30 pieces: each one stands for several (`per`).
  - `lib/pile.js` is a small physics engine with a fixed random seed, so a workout always gives the same heap. `components/pile.js` has the drawings with their circles for the physics (`PILE_ART`). A new thing needs an entry in `THINGS` and `PILE_ART` and its sentence in `stapelLines()`.
- **Volume card** (`components/volume-card.js`): the summary shows duration, working sets and volume side by side in three narrow tiles. The volume is converted into only one thing (sloths, small cars, blue whales and so on; `volumeAs()` in `lib/compare.js`). `asIndex()` moves on by one with every workout, and a tap shows the next one. The user chose this over a row with all seven and found the falling heap in its place too big; keep the card small. A new thing needs an entry in `AS` and in `ART`.
- **Data leaves the device** only through `shareFile()` in `lib/share-file.js` (backup and share image), and only when the user taps.
- **Styles:** everything is in `css/app.css`. Design tokens are CSS variables, switched between dark and light by `html[data-theme]`.
- **Corners in corners:** the inner radius is the outer radius minus the gap between them, never the same value (the user's rule). Inside a card use `--r-in`, which follows from `--pad-c`; a `.seg` takes its radius from `--seg-r`. Pills and circles are exempt. Check with `(await import('/js/dev/radius-check.js')).ecken()` on every new page and sheet; it must return an empty list.
- **Design „Glut“** (since 1.34 the only design): its rules are the last part of `css/app.css`, written as `html:root…` so they keep the specificity of the former `html[data-skin="glut"]` rules and still override the base rules above them. `lib/skin.js` holds the status-bar colour and the accent colour, which Einstellungen › Erscheinungsbild (`views/appearance.js`) sets; `boot.js` applies the stored accent CSS before the first paint. Start shows the streak tile with the dot gauge (`components/dot-gauge.js`); starting a workout goes through the play button in the tab bar.
- **Weight unit** (`settings.unit`, `'kg'` or `'lb'`): data is always stored in kg. Only display and input convert, through the helpers in `lib/format.js`: `fmtKg`/`fmtW`/`fmtVolume` and `wu()` for the label, `wInput`/`parseW` for input fields, `stepKg`/`roundKg` for suggested weights. New code that shows or reads a weight must use them.
- **Portrait only:** iOS ignores the manifest's orientation, so a `.rotate-lock` overlay in `index.html` covers the app on a phone held sideways.
- **iOS rules** (PLAN.md §2 lists more):
  - Inputs need a font size of at least 16 px.
  - Number fields accept the German decimal comma.
  - Times are always computed from timestamps.
  - Audio must be unlocked by a tap.

## Releasing

- Once per release, bump `APP_VERSION` in `js/version.js` and `CACHE_VERSION` in `sw.js` together.
- New files must go into `FILES` in `sw.js`. The service worker precaches that list and serves from the cache first, so a file missing from the list does not work offline.
- A new service worker waits until the user taps „Neu laden“ in the update bar. Then the page reloads.
- Commit after every finished change, with a short German description. A release commit gets a title like `Version X.Y.Z: …`.
  - Stage files by name. Unfinished work may sit in the working tree and must not slip into a commit.
  - The repo already has its own local git identity. Don't change the git config.
- Never push without the user's explicit approval. Usually the user tries the version first, then approves the upload.
  - Push with `git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push`. `gh` is already logged in.
  - Then check that the live site serves the new version, e.g. by fetching `js/version.js` from the Pages URL. Pages takes a minute or two.
- App icons:
  - `tools/make-icons.ps1` uses headless Edge to render `icons/logo.svg` into the PNGs.
  - `logo.svg` itself is generated from `logoSVG()` in `js/components/sloth.js`, and `logo-hell.svg`, the icon for the light look, from `logoSVG({ light: true })`. `icons/appstore/` holds both in 1024 px for the App Store, where iOS can switch between them. A web app on the home screen keeps one icon.
  - iOS shows a new home-screen icon only after the web app is removed and added again. That leaves the app with empty storage, so the user must export a backup first and import it afterwards.
