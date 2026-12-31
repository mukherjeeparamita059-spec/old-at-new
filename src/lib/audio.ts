// Crisp procedural Web Audio API sound synthesizer for OLD AT NEW.
// Zero external audio assets; respects mute toggle and browser autoplay unlock.

const MUTE_STORAGE_KEY = 'oan_audio_muted';

let ctx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let muted = readInitialMute();

function readInitialMute(): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function persistMute(value: boolean): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, value ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch {
      return null;
    }
  }
  return ctx;
}

function ensureNoiseBuffer(ac: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) {
    return noiseBuffer;
  }
  const duration = 2.0;
  const length = Math.floor(ac.sampleRate * duration);
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function readyContext(): AudioContext | null {
  if (muted) return null;
  const ac = getContext();
  if (!ac) return null;
  if (ac.state === 'suspended') {
    ac.resume().catch(() => {});
  }
  return ac;
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean): void {
  muted = Boolean(value);
  persistMute(muted);
}

export function toggleMute(): boolean {
  setMuted(!muted);
  return muted;
}

export function unlock(): void {
  const ac = getContext();
  if (!ac) return;
  if (ac.state === 'suspended') {
    ac.resume().catch(() => {});
  }
  // Play silent 1-sample buffer to satisfy iOS Safari unlock
  try {
    const buf = ac.createBuffer(1, 1, ac.sampleRate);
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.connect(ac.destination);
    src.start(0);
  } catch {
    // Ignore unlock failures
  }
}

/**
 * Textured paper rip noise sweep + subtle fiery ember sizzle + deep sub thump.
 */
export function playTicketTear(): void {
  const ac = readyContext();
  if (!ac) return;
  const now = ac.currentTime;
  const nBuf = ensureNoiseBuffer(ac);

  // 1) Textured paper rip sweep (bandpass noise with rapid tearing envelope)
  const ripSrc = ac.createBufferSource();
  ripSrc.buffer = nBuf;

  const ripFilter = ac.createBiquadFilter();
  ripFilter.type = 'bandpass';
  ripFilter.frequency.setValueAtTime(1600, now);
  ripFilter.frequency.exponentialRampToValueAtTime(3400, now + 0.14);
  ripFilter.frequency.exponentialRampToValueAtTime(900, now + 0.34);
  ripFilter.Q.setValueAtTime(2.6, now);

  const ripGain = ac.createGain();
  ripGain.gain.setValueAtTime(0.0001, now);
  ripGain.gain.linearRampToValueAtTime(0.28, now + 0.03);
  ripGain.gain.setValueAtTime(0.14, now + 0.09);
  ripGain.gain.linearRampToValueAtTime(0.32, now + 0.16);
  ripGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

  ripSrc.connect(ripFilter).connect(ripGain).connect(ac.destination);
  ripSrc.start(now);
  ripSrc.stop(now + 0.4);

  // 2) Subtle fiery ember sizzle (highpass shimmer)
  const sizzleSrc = ac.createBufferSource();
  sizzleSrc.buffer = nBuf;

  const sizzleFilter = ac.createBiquadFilter();
  sizzleFilter.type = 'highpass';
  sizzleFilter.frequency.setValueAtTime(4200, now + 0.04);
  sizzleFilter.frequency.exponentialRampToValueAtTime(2200, now + 0.55);

  const sizzleGain = ac.createGain();
  sizzleGain.gain.setValueAtTime(0.0001, now + 0.04);
  sizzleGain.gain.linearRampToValueAtTime(0.07, now + 0.14);
  sizzleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

  sizzleSrc.connect(sizzleFilter).connect(sizzleGain).connect(ac.destination);
  sizzleSrc.start(now + 0.04);
  sizzleSrc.stop(now + 0.6);

  // 3) Deep sub thump on tear completion
  const sub = ac.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(118, now + 0.08);
  sub.frequency.exponentialRampToValueAtTime(38, now + 0.42);

  const subGain = ac.createGain();
  subGain.gain.setValueAtTime(0.0001, now + 0.08);
  subGain.gain.linearRampToValueAtTime(0.34, now + 0.1);
  subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

  sub.connect(subGain).connect(ac.destination);
  sub.start(now + 0.08);
  sub.stop(now + 0.5);
}

/**
 * Cinematic atmospheric descending sweep/whoosh.
 */
export function playOrbitDive(): void {
  const ac = readyContext();
  if (!ac) return;
  const now = ac.currentTime;
  const nBuf = ensureNoiseBuffer(ac);

  // Filtered wind/atmosphere descent
  const wind = ac.createBufferSource();
  wind.buffer = nBuf;
  wind.loop = true;

  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2400, now);
  filter.frequency.exponentialRampToValueAtTime(260, now + 1.35);
  filter.Q.setValueAtTime(3.2, now);

  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.22, now + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);

  wind.connect(filter).connect(gain).connect(ac.destination);
  wind.start(now);
  wind.stop(now + 1.5);

  // Harmonic descending sub tone
  const osc = ac.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 1.25);

  const oscGain = ac.createGain();
  oscGain.gain.setValueAtTime(0.0001, now);
  oscGain.gain.linearRampToValueAtTime(0.16, now + 0.15);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);

  osc.connect(oscGain).connect(ac.destination);
  osc.start(now);
  osc.stop(now + 1.35);
}

/**
 * Warm stadium bass chord + distant crowd ambience bloom.
 */
export function playArenaReveal(): void {
  const ac = readyContext();
  if (!ac) return;
  const now = ac.currentTime;
  const nBuf = ensureNoiseBuffer(ac);

  // Warm bass chord (C2, G2, D3, E3 softened through lowpass)
  const freqs = [65.41, 98.0, 146.83, 164.81];
  const chordFilter = ac.createBiquadFilter();
  chordFilter.type = 'lowpass';
  chordFilter.frequency.setValueAtTime(380, now);
  chordFilter.frequency.exponentialRampToValueAtTime(920, now + 0.65);
  chordFilter.frequency.exponentialRampToValueAtTime(320, now + 1.9);

  const chordGain = ac.createGain();
  chordGain.gain.setValueAtTime(0.0001, now);
  chordGain.gain.linearRampToValueAtTime(0.16, now + 0.32);
  chordGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
  chordFilter.connect(chordGain).connect(ac.destination);

  for (const f of freqs) {
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f, now);
    osc.connect(chordFilter);
    osc.start(now);
    osc.stop(now + 2.05);
  }

  // Distant crowd ambience bloom
  const crowd = ac.createBufferSource();
  crowd.buffer = nBuf;
  crowd.loop = true;

  const crowdFilter = ac.createBiquadFilter();
  crowdFilter.type = 'bandpass';
  crowdFilter.frequency.setValueAtTime(680, now);
  crowdFilter.frequency.exponentialRampToValueAtTime(980, now + 0.8);
  crowdFilter.Q.setValueAtTime(0.85, now);

  const crowdGain = ac.createGain();
  crowdGain.gain.setValueAtTime(0.0001, now);
  crowdGain.gain.linearRampToValueAtTime(0.11, now + 0.55);
  crowdGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.95);

  crowd.connect(crowdFilter).connect(crowdGain).connect(ac.destination);
  crowd.start(now);
  crowd.stop(now + 2.0);
}

/**
 * Crisp subtle mechanical UI click.
 */
export function playHoverTick(): void {
  const ac = readyContext();
  if (!ac) return;
  const now = ac.currentTime;

  const osc = ac.createOscillator();
  osc.type = 'square';
  osc.frequency.setValueAtTime(1400, now);
  osc.frequency.exponentialRampToValueAtTime(620, now + 0.022);

  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1600, now);
  filter.Q.setValueAtTime(2.0, now);

  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.045, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

  osc.connect(filter).connect(gain).connect(ac.destination);
  osc.start(now);
  osc.stop(now + 0.032);
}

/**
 * Satisfying lock-in chime.
 */
export function playSeatSelect(): void {
  const ac = readyContext();
  if (!ac) return;
  const now = ac.currentTime;

  const notes = [
    { freq: 587.33, start: 0, dur: 0.14 }, // D5
    { freq: 880.0, start: 0.06, dur: 0.22 }, // A5
  ];

  for (const n of notes) {
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(n.freq, now + n.start);

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, now + n.start);
    gain.gain.linearRampToValueAtTime(0.14, now + n.start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);

    osc.connect(gain).connect(ac.destination);
    osc.start(now + n.start);
    osc.stop(now + n.start + n.dur + 0.02);
  }
}

/**
 * Rim clang + crisp net swish + brief roaring crowd cheer swell.
 */
export function playSlamDunk(): void {
  const ac = readyContext();
  if (!ac) return;
  const now = ac.currentTime;
  const nBuf = ensureNoiseBuffer(ac);

  // 1) Metallic rim clang (inharmonic FM-like partials + fast thump)
  const rimFreqs = [342, 688, 1140];
  for (let i = 0; i < rimFreqs.length; i++) {
    const osc = ac.createOscillator();
    osc.type = i === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(rimFreqs[i], now);
    osc.frequency.exponentialRampToValueAtTime(rimFreqs[i] * 0.92, now + 0.26);

    const gain = ac.createGain();
    const peak = i === 0 ? 0.24 : 0.1;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28 - i * 0.04);

    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  // Rim bass punch
  const punch = ac.createOscillator();
  punch.type = 'sine';
  punch.frequency.setValueAtTime(160, now);
  punch.frequency.exponentialRampToValueAtTime(48, now + 0.18);
  const punchGain = ac.createGain();
  punchGain.gain.setValueAtTime(0.28, now);
  punchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  punch.connect(punchGain).connect(ac.destination);
  punch.start(now);
  punch.stop(now + 0.22);

  // 2) Crisp net swish
  const swish = ac.createBufferSource();
  swish.buffer = nBuf;
  const swishFilter = ac.createBiquadFilter();
  swishFilter.type = 'bandpass';
  swishFilter.frequency.setValueAtTime(2800, now + 0.05);
  swishFilter.frequency.exponentialRampToValueAtTime(1100, now + 0.28);
  swishFilter.Q.setValueAtTime(1.4, now + 0.05);
  const swishGain = ac.createGain();
  swishGain.gain.setValueAtTime(0.0001, now + 0.05);
  swishGain.gain.linearRampToValueAtTime(0.2, now + 0.09);
  swishGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
  swish.connect(swishFilter).connect(swishGain).connect(ac.destination);
  swish.start(now + 0.05);
  swish.stop(now + 0.32);

  // 3) BIG, LOUD packed-arena crowd cheer & applause (~4.5s, tuned for phone speakers too!)
  const comp = ac.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-16, now);
  comp.knee.setValueAtTime(18, now);
  comp.ratio.setValueAtTime(5, now);
  comp.connect(ac.destination);

  // Layer A: Full arena roar body
  const roarLow = ac.createBufferSource();
  roarLow.buffer = nBuf;
  roarLow.loop = true;
  const roarLowFilter = ac.createBiquadFilter();
  roarLowFilter.type = 'bandpass';
  roarLowFilter.frequency.setValueAtTime(520, now + 0.05);
  roarLowFilter.frequency.exponentialRampToValueAtTime(880, now + 0.5);
  roarLowFilter.frequency.exponentialRampToValueAtTime(480, now + 4.3);
  roarLowFilter.Q.setValueAtTime(0.6, now + 0.05);
  const roarLowGain = ac.createGain();
  roarLowGain.gain.setValueAtTime(0.0001, now + 0.05);
  roarLowGain.gain.linearRampToValueAtTime(0.45, now + 0.25);
  roarLowGain.gain.linearRampToValueAtTime(0.36, now + 1.8);
  roarLowGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.5);
  roarLow.connect(roarLowFilter).connect(roarLowGain).connect(comp);
  roarLow.start(now + 0.05);
  roarLow.stop(now + 4.55);

  // Layer B: Bright sweeping crowd cheer ("WOOOOAAAH!") — crystal clear on mobile speakers
  const cheer = ac.createBufferSource();
  cheer.buffer = nBuf;
  cheer.loop = true;
  const cheerFilter = ac.createBiquadFilter();
  cheerFilter.type = 'bandpass';
  cheerFilter.frequency.setValueAtTime(1150, now + 0.08);
  cheerFilter.frequency.exponentialRampToValueAtTime(2200, now + 0.45);
  cheerFilter.frequency.exponentialRampToValueAtTime(1450, now + 2.2);
  cheerFilter.frequency.exponentialRampToValueAtTime(980, now + 4.2);
  cheerFilter.Q.setValueAtTime(0.75, now + 0.08);
  const cheerGain = ac.createGain();
  cheerGain.gain.setValueAtTime(0.0001, now + 0.08);
  cheerGain.gain.linearRampToValueAtTime(0.48, now + 0.26);
  cheerGain.gain.linearRampToValueAtTime(0.34, now + 2.0);
  cheerGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);
  cheer.connect(cheerFilter).connect(cheerGain).connect(comp);
  cheer.start(now + 0.08);
  cheer.stop(now + 4.45);

  // Layer C: Dense realistic arena applause (38 overlapping crisp claps)
  for (let c = 0; c < 38; c++) {
    const start = now + 0.16 + c * 0.11 + (Math.sin(c * 7.3) * 0.025);
    const clap = ac.createBufferSource();
    clap.buffer = nBuf;
    const clapFilter = ac.createBiquadFilter();
    clapFilter.type = 'bandpass';
    clapFilter.frequency.setValueAtTime(1750 + (c % 5) * 320, start);
    clapFilter.Q.setValueAtTime(1.5, start);
    const clapGain = ac.createGain();
    const fade = Math.max(0.28, 1 - c / 42);
    clapGain.gain.setValueAtTime(0.0001, start);
    clapGain.gain.linearRampToValueAtTime(0.26 * fade, start + 0.008);
    clapGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
    clap.connect(clapFilter).connect(clapGain).connect(comp);
    clap.start(start);
    clap.stop(start + 0.13);
  }
}

/**
 * Triumphant two-tone stadium confirmation fanfare.
 */
export function playConfirmBooking(): void {
  const ac = readyContext();
  if (!ac) return;
  const now = ac.currentTime;

  const tones = [
    { freqs: [261.63, 392.0, 523.25], start: 0, dur: 0.24 }, // C major
    { freqs: [329.63, 493.88, 659.25], start: 0.2, dur: 0.62 }, // E minor / triumphant resolve -> wait let's use F/C-G or C-G
  ];
  // Classic bright two-tone stadium brass: C -> G (5th lift) with octave shimmer
  tones[1] = { freqs: [392.0, 493.88, 587.33, 783.99], start: 0.19, dur: 0.65 };

  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(2200, now);
  filter.connect(ac.destination);

  for (const chord of tones) {
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, now + chord.start);
    gain.gain.linearRampToValueAtTime(0.11, now + chord.start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + chord.start + chord.dur);
    gain.connect(filter);

    for (const f of chord.freqs) {
      const osc = ac.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + chord.start);
      osc.connect(gain);
      osc.start(now + chord.start);
      osc.stop(now + chord.start + chord.dur + 0.02);
    }
  }
}

export const soundEngine = {
  isMuted,
  setMuted,
  toggleMute,
  unlock,
  playTicketTear,
  playOrbitDive,
  playArenaReveal,
  playHoverTick,
  playSeatSelect,
  playSlamDunk,
  playConfirmBooking,
};

export default soundEngine;
