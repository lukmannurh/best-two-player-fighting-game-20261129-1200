// Ember Clash — synthesized sound effects with the Web Audio API.
// One job: every punch, block, jump, bell and KO sound, generated in code,
// with no audio files and no network. Silent until the first user gesture.

let audioContext = null;

function getAudioContext() {
  if (audioContext) return audioContext;
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return null;
    audioContext = new Context();
  } catch {
    return null;
  }
  return audioContext;
}

// Call from a click or keydown: browsers only allow audio after a gesture.
export function unlockAudio() {
  const context = getAudioContext();
  if (context && context.state === 'suspended') context.resume().catch(() => {});
}

function tone({ frequency, endFrequency, duration, type, volume, delay = 0 }) {
  const context = getAudioContext();
  if (!context) return;
  try {
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (endFrequency !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
    }
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  } catch {
    // Audio is decoration; a failure here must never break the game.
  }
}

function noiseBurst({ duration, volume, lowpass, delay = 0 }) {
  const context = getAudioContext();
  if (!context) return;
  try {
    const start = context.currentTime + delay;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain).connect(context.destination);
    source.start(start);
  } catch {
    // Audio is decoration; a failure here must never break the game.
  }
}

export function playPunch(power) {
  // power 1 = jab, 2 = kick, 3 = heavy: deeper thud and louder crack as it grows.
  tone({ frequency: 180 - power * 30, endFrequency: 55, duration: 0.12 + power * 0.03, type: 'sine', volume: 0.35 + power * 0.12 });
  noiseBurst({ duration: 0.08 + power * 0.02, volume: 0.25 + power * 0.08, lowpass: 900 + power * 500 });
}

export function playBlock() {
  tone({ frequency: 620, endFrequency: 420, duration: 0.07, type: 'square', volume: 0.12 });
  noiseBurst({ duration: 0.05, volume: 0.12, lowpass: 3200 });
}

export function playJump() {
  noiseBurst({ duration: 0.14, volume: 0.1, lowpass: 1400 });
}

export function playDash() {
  noiseBurst({ duration: 0.1, volume: 0.12, lowpass: 2200 });
}

export function playRoundBell() {
  tone({ frequency: 1244, duration: 0.5, type: 'sine', volume: 0.22 });
  tone({ frequency: 1244, duration: 0.5, type: 'sine', volume: 0.18, delay: 0.55 });
}

export function playKnockout() {
  tone({ frequency: 90, endFrequency: 28, duration: 0.7, type: 'sine', volume: 0.5 });
  noiseBurst({ duration: 0.5, volume: 0.4, lowpass: 500 });
  tone({ frequency: 1568, duration: 0.35, type: 'triangle', volume: 0.14, delay: 0.05 });
}
