// Toene und Ansagen des Intervalltimers. Die Toene klingen wie das Pausensignal (playNotes in
// components/stopwatch.js) und sind ohne Hinsehen zu unterscheiden: hoch = los, absteigend = Pause.
// Ansagen spricht das Geraet selbst (speechSynthesis), nur mit Stimmen, die auf dem Geraet liegen:
// Andere schickten den Text an einen Server.

import * as db from '../db.js';
import { lang } from './i18n.js';
import { unlockAudio, playNotes } from '../components/stopwatch.js';

// [Einsatz s, Frequenz Hz, Dauer s, Lautstaerke]
const TONES = {
  tick: [[0, 783.99, 0.1, 0.7]],
  go: [[0, 1174.66, 0.55, 1], [0, 1567.98, 0.4, 0.35]],
  rest: [[0, 659.25, 0.2, 0.9], [0.18, 440, 0.55, 1]],
  mark: [[0, 987.77, 0.08, 0.6], [0.14, 987.77, 0.08, 0.6]],
  end: [[0, 523.25, 0.18, 0.8], [0.16, 659.25, 0.18, 0.85], [0.32, 783.99, 0.18, 0.9], [0.48, 1046.5, 0.9, 1]],
};
const GAIN = 0.42; // lauter als das Pausensignal: Das Handy liegt beim Sport weiter weg

/** 'tone', 'voice' (Toene und Ansagen) oder 'off' */
export const soundMode = () => db.state.settings.timerSound || 'tone';

let nodes = []; // eingeplante Toene, damit hush() sie noch stoppt
let waits = [];

/** Ton freischalten oder nach einer Unterbrechung wecken; am besten aus einem Tipp */
export function wakeSound() {
  if (soundMode() === 'off') return;
  unlockAudio();
  if (soundMode() === 'voice') currentVoice(); // Stimmenliste anstossen, iOS laedt sie erst dann
}
export function play(name, wait = 0) {
  if (soundMode() === 'off') return;
  const n = playNotes(TONES[name], { at: 0.03 + wait / 1000, gain: GAIN });
  if (!n) return;
  nodes.push(n);
  if (nodes.length > 6) nodes.shift();
}

const synth = window.speechSynthesis || null;
// Spass- und Roboterstimmen von Apple: verstaendlich, aber nichts fuer Ansagen
const ODD = /eloquence|\b(eddy|flo|grandma|grandpa|oma|opa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox)\b/i;
const HOME = { de: 'de-de', en: 'en-us' };
/** Wie menschlich eine Stimme klingt: Apple nennt die grossen Fassungen Premium und Enhanced, Windows und Android „Natural“ */
function rank(v) {
  const n = `${v.name} ${v.voiceURI}`.toLowerCase();
  return (/premium/.test(n) ? 60 : /natural|neural/.test(n) ? 55 : /enhanced|erweitert|verbessert/.test(n) ? 50 : /siri/.test(n) ? 40 : 0)
    - (/compact/.test(n) ? 5 : 0) + (v.lang.toLowerCase().replace('_', '-') === HOME[lang] ? 4 : 0) + (v.default ? 2 : 0);
}
/** Stimmen auf dem Geraet in der Sprache der App, die natuerlichste zuerst; `label` ist der Name fuer die Auswahl */
export function voices() {
  if (!synth) return [];
  const all = synth.getVoices().filter((v) => v.localService && v.lang.slice(0, 2).toLowerCase() === lang);
  const good = all.filter((v) => !ODD.test(`${v.name} ${v.voiceURI}`));
  const list = (good.length ? good : all).sort((a, b) => rank(b) - rank(a));
  list.forEach((v) => { v.label = v.name.replace(/^Microsoft /, '').replace(/ - .*$/, ''); });
  return list;
}
/** Die gewaehlte Stimme (settings.timerVoice), sonst die natuerlichste, oder null */
export function currentVoice() {
  const list = voices();
  return list.find((v) => v.voiceURI === db.state.settings.timerVoice) || list[0] || null;
}
export const hasVoice = () => !!currentVoice();
/** Die Liste der Stimmen kommt bei manchen Geraeten erst spaeter. -> Funktion zum Abmelden */
export function onVoices(fn) {
  if (!synth || !synth.addEventListener) return () => {};
  synth.addEventListener('voiceschanged', fn);
  return () => synth.removeEventListener('voiceschanged', fn);
}

// Englische Uebungsnamen liest eine deutsche Stimme nach deutschen Regeln vor. So geschrieben klingen sie richtig.
const SPOKEN = lang !== 'de' ? [] : [
  ['burpees?', 'Börpies'], ['jumping jacks?', 'Dschamping Dschäcks'], ['mountain climbers?', 'Maunten Kleimers'],
  ['squats?', 'Skwotts'], ['lunges?', 'Landsches'], ['push-?ups?', 'Puschapps'], ['pull-?ups?', 'Pullapps'], ['sit-?ups?', 'Sittapps'],
  ['planks?', 'Plänk'], ['crunch(es)?', 'Kranntsches'], ['deadlifts?', 'Dedlifts'], ['high knees', 'Hai Nies'], ['russian twists?', 'Raschen Twists'],
  ['wall sit', 'Wohl Sitt'], ['bear crawl', 'Bär Krohl'], ['thrusters?', 'Thraster'], ['box jumps?', 'Box Dschamps'], ['rope', 'Rohp'], ['battle', 'Bättel'],
].map(([re, w]) => [new RegExp(`(?<![\\p{L}])(?:${re})(?![\\p{L}])`, 'giu'), w]);
const spoken = (text) => SPOKEN.reduce((t, [re, w]) => t.replace(re, w), text);

export function say(text, wait = 0) {
  if (soundMode() !== 'voice') return;
  const speak = () => {
    const v = currentVoice();
    if (!v) return;
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(spoken(text));
      u.voice = v;
      u.lang = v.lang;
      u.rate = 1; // im eigenen Tempo der Stimme, schneller klingt sie gehetzt und blechern
      synth.speak(u);
    } catch (e) { /* ohne Ansage weiter */ }
  };
  if (wait <= 0) speak(); // sofort: Die erste Ansage muss bei iOS noch im Tipp beginnen
  else waits.push(setTimeout(speak, wait));
}

/** Alles Eingeplante verstummen lassen (Pause, Springen, Beenden) */
export function hush() {
  nodes.forEach((n) => { try { n.disconnect(); } catch (e) { /* egal */ } });
  nodes = [];
  waits.forEach(clearTimeout);
  waits = [];
  if (synth) try { synth.cancel(); } catch (e) { /* egal */ }
}
