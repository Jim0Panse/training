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
  if (soundMode() === 'voice') voice(); // Stimmenliste anstossen, iOS laedt sie erst dann
}
export function play(name, wait = 0) {
  if (soundMode() === 'off') return;
  const n = playNotes(TONES[name], { at: 0.03 + wait / 1000, gain: GAIN });
  if (!n) return;
  nodes.push(n);
  if (nodes.length > 6) nodes.shift();
}

const synth = window.speechSynthesis || null;
/** Stimme des Geraets in der Sprache der App oder null */
function voice() {
  if (!synth) return null;
  const list = synth.getVoices().filter((v) => v.localService && v.lang.slice(0, 2).toLowerCase() === lang);
  return list.find((v) => v.default) || list[0] || null;
}
export const hasVoice = () => !!voice();

export function say(text, wait = 0) {
  if (soundMode() !== 'voice') return;
  const speak = () => {
    const v = voice();
    if (!v) return;
    try {
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = v;
      u.lang = v.lang;
      u.rate = 1.05;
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
