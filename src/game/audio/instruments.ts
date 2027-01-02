import { CacheStorage, SplendidGrandPiano } from 'smplr';
import { Note } from 'tonal';

export interface MusicInstrumentRack {
  setReverbWet(level: number, rampSec?: number): void;
  setDelayWet(level: number, rampSec?: number): void;
  setDelayTime(seconds: number, rampSec?: number): void;
  setStringsCutoff(hz: number, rampSec?: number): void;

  playPiano(note: string, duration: number, time: number, velocity: number): void;
  playHarp(note: string, duration: number, time: number, velocity: number): void;
  playStringsChord(notes: string[], duration: number, time: number, velocity: number): void;
  playChoirChord(notes: string[], duration: number, time: number, velocity: number): void;
  playMusicBox(note: string, duration: number, time: number, velocity: number): void;
  playSubBass(note: string, duration: number, time: number, velocity: number): void;
  playBossOstinato(note: string, duration: number, time: number, velocity: number): void;
  playTombDrum(note: string, duration: number, time: number, velocity: number): void;
  playShimmerBell(note: string, duration: number, time: number, velocity: number): void;
  playSandBrush(duration: number, time: number, velocity: number): void;
  playReedPulse(note: string, duration: number, time: number, velocity: number): void;
  playTranscendentLead(note: string, duration: number, time: number, velocity: number): void;
  playKoto(note: string, duration: number, time: number, velocity: number, panBias?: number): void;
  playShakuhachi(note: string, duration: number, time: number, velocity: number): void;
  playTaiko(note: string, duration: number, time: number, velocity: number): void;
  playHyoshigi(time: number, velocity: number): void;
  playSuikinkutsu(note: string, duration: number, time: number, velocity: number): void;
  playPostPunkBass(note: string, duration: number, time: number, velocity: number): void;
  playChorusGuitar(note: string, duration: number, time: number, velocity: number, panBias?: number): void;
  playOverdriveChord(notes: string[], duration: number, time: number, velocity: number): void;
  playPostPunkSnare(time: number, velocity: number): void;
  playHiHat(time: number, velocity: number, open?: boolean): void;
  playKickDrum(time: number, velocity: number): void;
  playHum(note: string, duration: number, time: number, velocity: number, panBias?: number): void;
  playRiffGuitar(notes: string[], duration: number, time: number, velocity: number, muted?: boolean, panBias?: number): void;
  /** One voice of a choir singing a vowel: the court's chant */
  playChantVoice(note: string, duration: number, time: number, velocity: number, vowel: 'a' | 'o', panBias?: number): void;

  dispose(): void;
}

function resolveNoteFreq(note: string, fallbackHz = 293.66): number {
  const direct = Note.freq(note);
  if (typeof direct === 'number' && Number.isFinite(direct) && direct > 16) {
    return direct;
  }
  const midi = Note.midi(note);
  if (typeof midi === 'number' && Number.isFinite(midi)) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }
  return fallbackHz;
}

function buildSmoothImpulse(ctx: BaseAudioContext, duration = 3.2, decay = 2.5): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * duration));
  const fadeInSamples = Math.max(1, Math.floor(rate * 0.04));
  const fadeOutSamples = Math.max(1, Math.min(256, Math.floor(length * 0.02)));
  const buffer = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let prev = 0;
    for (let i = 0; i < length; i++) {
      const fadeIn = i < fadeInSamples ? i / fadeInSamples : 1;
      const tailRemaining = length - 1 - i;
      const fadeOut = tailRemaining < fadeOutSamples ? tailRemaining / fadeOutSamples : 1;
      const env = Math.pow(1 - i / length, decay) * fadeIn * fadeOut;
      const white = Math.random() * 2 - 1;
      // Gentle one-pole damping so the reverb tail feels like stone walls, not static hiss
      prev = prev * 0.42 + white * 0.58;
      data[i] = prev * env * 0.42;
    }
  }
  return buffer;
}

function buildPinkNoiseBuffer(ctx: BaseAudioContext, durationSec = 0.5): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const edgeSamples = Math.max(1, Math.min(Math.floor(ctx.sampleRate * 0.01), Math.floor(length * 0.1)));
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    const edgeIn = i < edgeSamples ? i / edgeSamples : 1;
    const edgeOut = length - 1 - i < edgeSamples ? (length - 1 - i) / edgeSamples : 1;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.16)) * edgeIn * edgeOut;
  }
  return buffer;
}

/**
 * White noise for cymbals and snare wires: the pink "sand" buffer has almost nothing above 4 kHz,
 * which left the Coro's hi-hat and snare inaudible under the bass.
 */
function buildWhiteNoiseBuffer(ctx: BaseAudioContext, durationSec = 0.3): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const edgeSamples = Math.max(1, Math.min(64, Math.floor(length * 0.1)));
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    const edgeIn = i < edgeSamples ? i / edgeSamples : 1;
    const edgeOut = length - 1 - i < edgeSamples ? (length - 1 - i) / edgeSamples : 1;
    data[i] = white * 0.6 * edgeIn * edgeOut;
  }
  return buffer;
}

function createPanNode(ctx: BaseAudioContext, pan: number): AudioNode {
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    return panner;
  }
  const fallback = ctx.createGain();
  fallback.gain.value = 1;
  return fallback;
}

function smoothSetTarget(param: AudioParam, target: number, now: number, tau: number): void {
  if (typeof param.cancelAndHoldAtTime === 'function') {
    try {
      param.cancelAndHoldAtTime(now);
    } catch {
      // Ignore if parameter has no active automation
    }
  }
  param.setTargetAtTime(target, now, tau);
}

/**
 * Anchors a voice GainNode at exact silence before its start time so Web Audio's
 * default gain=1.0 never leaks into the first sample quantum and causes a click.
 */
function anchorZeroGain(param: AudioParam, now: number, t0: number): void {
  param.value = 0;
  const anchor = Math.max(0, Math.min(now, t0));
  param.setValueAtTime(0, anchor);
  if (t0 > anchor) {
    param.setValueAtTime(0, t0);
  }
}

function safeStartTime(ctx: BaseAudioContext, time: number, minLead = 0.02): number {
  return Math.max(ctx.currentTime + minLead, time);
}

export function createMusicInstrumentRack(
  rawCtx: BaseAudioContext,
  targetGain: GainNode
): MusicInstrumentRack {
  let disposed = false;
  let activeVoices = 0;
  const MAX_ACTIVE_VOICES = 56;

  // Warm Master Music Chain: musicBus -> lowShelf -> gentle compressor -> targetGain
  const musicBus = rawCtx.createGain();
  musicBus.gain.value = 1.0;

  const lowShelf = rawCtx.createBiquadFilter();
  lowShelf.type = 'lowshelf';
  lowShelf.frequency.value = 190;
  lowShelf.gain.value = 1.8;

  const warmthFilter = rawCtx.createBiquadFilter();
  warmthFilter.type = 'lowpass';
  warmthFilter.frequency.value = 8800;
  warmthFilter.Q.value = 0.5;

  const compressor = rawCtx.createDynamicsCompressor();
  compressor.threshold.value = -15;
  compressor.knee.value = 16;
  compressor.ratio.value = 2.6;
  compressor.attack.value = 0.008;
  compressor.release.value = 0.24;

  musicBus.connect(lowShelf);
  lowShelf.connect(warmthFilter);
  warmthFilter.connect(compressor);
  compressor.connect(targetGain);

  // Zero-stall native Stereo Convolution Reverb
  const reverbSend = rawCtx.createGain();
  reverbSend.gain.value = 0.45;
  const reverbConvolver = rawCtx.createConvolver();
  reverbConvolver.buffer = buildSmoothImpulse(rawCtx, 3.2, 2.4);
  const reverbDamp = rawCtx.createBiquadFilter();
  reverbDamp.type = 'lowpass';
  reverbDamp.frequency.value = 2700;

  reverbSend.connect(reverbConvolver);
  reverbConvolver.connect(reverbDamp);
  reverbDamp.connect(targetGain);

  // Native Stereo Ping-Pong Delay
  const delaySend = rawCtx.createGain();
  delaySend.gain.value = 0.24;
  const delayL = rawCtx.createDelay(2.0);
  const delayR = rawCtx.createDelay(2.0);
  delayL.delayTime.value = 0.42;
  delayR.delayTime.value = 0.63;

  const delayFilterL = rawCtx.createBiquadFilter();
  delayFilterL.type = 'lowpass';
  delayFilterL.frequency.value = 1850;
  const delayFilterR = rawCtx.createBiquadFilter();
  delayFilterR.type = 'lowpass';
  delayFilterR.frequency.value = 1650;

  const fbLtoR = rawCtx.createGain();
  const fbRtoL = rawCtx.createGain();
  fbLtoR.gain.value = 0.26;
  fbRtoL.gain.value = 0.24;

  const panL = createPanNode(rawCtx, -0.58);
  const panR = createPanNode(rawCtx, 0.58);

  delaySend.connect(delayL);
  delayL.connect(delayFilterL);
  delayFilterL.connect(panL);
  panL.connect(musicBus);
  panL.connect(reverbSend);
  delayFilterL.connect(fbLtoR);
  fbLtoR.connect(delayR);

  delayR.connect(delayFilterR);
  delayFilterR.connect(panR);
  panR.connect(musicBus);
  panR.connect(reverbSend);
  delayFilterR.connect(fbRtoL);
  fbRtoL.connect(delayL);

  // Lush Ensemble Chorus Bus (for bowed strings & choir)
  const chorusInput = rawCtx.createGain();
  chorusInput.gain.value = 1.0;
  const chorusDelayL = rawCtx.createDelay(0.1);
  const chorusDelayR = rawCtx.createDelay(0.1);
  chorusDelayL.delayTime.value = 0.016;
  chorusDelayR.delayTime.value = 0.023;
  const chorusLfo = rawCtx.createOscillator();
  chorusLfo.type = 'sine';
  chorusLfo.frequency.value = 0.42;
  const chorusDepthL = rawCtx.createGain();
  const chorusDepthR = rawCtx.createGain();
  chorusDepthL.gain.value = 0.0038;
  chorusDepthR.gain.value = -0.0038;
  const chorusPanL = createPanNode(rawCtx, -0.32);
  const chorusPanR = createPanNode(rawCtx, 0.32);
  const chorusWet = rawCtx.createGain();
  chorusWet.gain.value = 0.48;

  chorusLfo.connect(chorusDepthL);
  chorusLfo.connect(chorusDepthR);
  chorusDepthL.connect(chorusDelayL.delayTime);
  chorusDepthR.connect(chorusDelayR.delayTime);
  chorusLfo.start();

  chorusInput.connect(musicBus);
  chorusInput.connect(chorusDelayL);
  chorusInput.connect(chorusDelayR);
  chorusDelayL.connect(chorusPanL);
  chorusDelayR.connect(chorusPanR);
  chorusPanL.connect(chorusWet);
  chorusPanR.connect(chorusWet);
  chorusWet.connect(musicBus);
  chorusWet.connect(reverbSend);

  // Shared mood-controlled Strings Cutoff bus
  const stringsCutoff = rawCtx.createBiquadFilter();
  stringsCutoff.type = 'lowpass';
  stringsCutoff.frequency.value = 1050;
  stringsCutoff.Q.value = 0.85;
  stringsCutoff.connect(chorusInput);
  stringsCutoff.connect(reverbSend);

  const sandBuffer = buildPinkNoiseBuffer(rawCtx, 0.45);
  const cymbalBuffer = buildWhiteNoiseBuffer(rawCtx, 0.3);

  const trackVoice = (src: OscillatorNode | AudioBufferSourceNode, cleanupNodes: AudioNode[]): void => {
    activeVoices += 1;
    let cleaned = false;
    src.onended = () => {
      if (cleaned) return;
      cleaned = true;
      activeVoices = Math.max(0, activeVoices - 1);
      for (const n of cleanupNodes) {
        try {
          n.disconnect();
        } catch {
          // Ignore disconnect errors on shutdown
        }
      }
    };
  };

  // Optional additive sampled Grand Piano via `smplr` (only adds acoustic sheen when loaded;
  // never ducks the primary felt piano so offline/blocked environments never drop notes)
  const smplrDestination = rawCtx.createGain();
  smplrDestination.gain.value = 0.34;
  const smplrWarmFilter = rawCtx.createBiquadFilter();
  smplrWarmFilter.type = 'lowpass';
  smplrWarmFilter.frequency.value = 2400;
  smplrDestination.connect(smplrWarmFilter);
  smplrWarmFilter.connect(targetGain);
  smplrWarmFilter.connect(reverbConvolver);

  const sampledFlags = { piano: false };
  let sampledPiano: SplendidGrandPiano | null = null;
  let loadTimer: number | null = null;

  if (typeof window !== 'undefined' && 'AudioContext' in window && rawCtx instanceof AudioContext) {
    loadTimer = window.setTimeout(() => {
      if (disposed) return;
      try {
        let storage: ReturnType<typeof CacheStorage> | undefined;
        try {
          if (typeof caches !== 'undefined') {
            storage = CacheStorage('ceniza-sin-cielo-audio');
          }
        } catch {
          storage = undefined;
        }
        sampledPiano = new SplendidGrandPiano(rawCtx, {
          storage,
          destination: smplrDestination,
          volume: 46,
          decayTime: 1.9,
          notesToLoad: {
            notes: [45, 50, 57, 62, 65, 69, 74, 81],
            velocityRange: [30, 80],
          },
        });
        void sampledPiano.load
          .then(() => {
            if (!disposed) sampledFlags.piano = true;
          })
          .catch(() => {
            sampledFlags.piano = false;
          });
      } catch {
        sampledFlags.piano = false;
      }
    }, 650);
  }

  let lastDelayBase = 0.42;

  return {
    setReverbWet(level: number, rampSec = 1.0) {
      if (disposed) return;
      const now = rawCtx.currentTime;
      smoothSetTarget(reverbSend.gain, Math.max(0.05, Math.min(0.85, level)), now, Math.max(0.08, rampSec * 0.35));
    },

    setDelayWet(level: number, rampSec = 1.0) {
      if (disposed) return;
      const now = rawCtx.currentTime;
      smoothSetTarget(delaySend.gain, Math.max(0, Math.min(0.55, level)), now, Math.max(0.08, rampSec * 0.35));
    },

    setDelayTime(seconds: number, rampSec = 0.8) {
      if (disposed) return;
      const base = Math.max(0.18, Math.min(0.95, seconds));
      if (Math.abs(base - lastDelayBase) < 0.004) return;
      lastDelayBase = base;
      const now = rawCtx.currentTime;
      const tau = Math.max(0.18, rampSec * 0.55);
      smoothSetTarget(delayL.delayTime, base, now, tau);
      smoothSetTarget(delayR.delayTime, Math.min(1.4, base * 1.5), now, tau);
    },

    setStringsCutoff(hz: number, rampSec = 1.0) {
      if (disposed) return;
      const now = rawCtx.currentTime;
      smoothSetTarget(stringsCutoff.frequency, Math.max(240, Math.min(4800, hz)), now, Math.max(0.08, rampSec * 0.35));
    },

    playPiano(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time);
      const dur = Math.max(0.18, duration);
      const freq = resolveNoteFreq(note, 293.66);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.24 * vel;
      const startCutoff = Math.min(4200, 1450 + vel * 1500);

      const bodyOsc = rawCtx.createOscillator();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.value = freq;
      bodyOsc.frequency.setValueAtTime(freq, t0);

      const overOsc = rawCtx.createOscillator();
      overOsc.type = 'sine';
      overOsc.frequency.value = freq * 2;
      overOsc.frequency.setValueAtTime(freq * 2, t0);
      overOsc.detune.value = 2.2;
      overOsc.detune.setValueAtTime(2.2, t0);

      const overGain = rawCtx.createGain();
      overGain.gain.value = 0.26;
      overGain.gain.setValueAtTime(0.26, t0);

      const filter = rawCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 0.65;
      filter.frequency.value = startCutoff;
      filter.frequency.setValueAtTime(startCutoff, t0);
      filter.frequency.exponentialRampToValueAtTime(420, t0 + Math.min(dur * 0.85, 2.2));

      const env = rawCtx.createGain();
      const attack = 0.018;
      const release = Math.min(2.1, Math.max(0.45, dur * 0.65));
      const relStart = t0 + Math.max(attack + 0.04, dur);
      const stopTime = relStart + release + 0.04;

      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      env.gain.exponentialRampToValueAtTime(Math.max(0.0005, peak * 0.28), relStart);
      env.gain.exponentialRampToValueAtTime(0.0001, relStart + release);
      env.gain.linearRampToValueAtTime(0, stopTime);

      const pan = createPanNode(rawCtx, -0.14);

      bodyOsc.connect(filter);
      overOsc.connect(overGain);
      overGain.connect(filter);
      filter.connect(env);
      env.connect(pan);
      pan.connect(musicBus);
      pan.connect(reverbSend);
      pan.connect(delaySend);

      trackVoice(bodyOsc, [bodyOsc, overOsc, overGain, filter, env, pan]);
      bodyOsc.start(t0);
      overOsc.start(t0);
      bodyOsc.stop(stopTime + 0.05);
      overOsc.stop(stopTime + 0.05);

      if (sampledFlags.piano && sampledPiano) {
        try {
          const midiVel = Math.round(Math.max(18, Math.min(72, vel * 64)));
          sampledPiano.start({
            note,
            velocity: midiVel,
            time: t0,
            duration: dur,
          });
        } catch {
          // Ignore transient sample scheduling errors
        }
      }
    },

    playHarp(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time);
      const dur = Math.max(0.25, duration);
      const freq = resolveNoteFreq(note, 392);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.17 * vel;
      const startCutoff = Math.min(4800, 2600 + vel * 1200);

      const osc = rawCtx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.frequency.setValueAtTime(freq, t0);

      const harmonic = rawCtx.createOscillator();
      harmonic.type = 'sine';
      harmonic.frequency.value = freq * 3;
      harmonic.frequency.setValueAtTime(freq * 3, t0);
      const harmGain = rawCtx.createGain();
      harmGain.gain.value = 0.16;
      harmGain.gain.setValueAtTime(0.16, t0);

      const filter = rawCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 0.85;
      filter.frequency.value = startCutoff;
      filter.frequency.setValueAtTime(startCutoff, t0);
      filter.frequency.exponentialRampToValueAtTime(520, t0 + Math.min(1.6, dur));

      const env = rawCtx.createGain();
      const attack = 0.012;
      const totalTail = Math.max(0.55, dur * 1.15);
      const stopTime = t0 + totalTail + 0.04;

      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + totalTail);
      env.gain.linearRampToValueAtTime(0, stopTime);

      const pan = createPanNode(rawCtx, 0.24);

      osc.connect(filter);
      harmonic.connect(harmGain);
      harmGain.connect(filter);
      filter.connect(env);
      env.connect(pan);
      pan.connect(musicBus);
      pan.connect(delaySend);
      pan.connect(reverbSend);

      trackVoice(osc, [osc, harmonic, harmGain, filter, env, pan]);
      osc.start(t0);
      harmonic.start(t0);
      osc.stop(stopTime + 0.05);
      harmonic.stop(stopTime + 0.05);
    },

    playStringsChord(notes: string[], duration: number, time: number, velocity: number) {
      if (disposed || notes.length === 0 || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time, 0.024);
      const dur = Math.max(0.45, duration);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const perVoicePeak = (0.145 * vel) / Math.sqrt(Math.max(1, notes.length));

      notes.forEach((n, idx) => {
        if (activeVoices >= MAX_ACTIVE_VOICES) return;
        const freq = resolveNoteFreq(n, 220);

        const oscA = rawCtx.createOscillator();
        oscA.type = 'sawtooth';
        oscA.frequency.value = freq;
        oscA.frequency.setValueAtTime(freq, t0);
        oscA.detune.value = -7.5;
        oscA.detune.setValueAtTime(-7.5, t0);

        const oscB = rawCtx.createOscillator();
        oscB.type = 'sawtooth';
        oscB.frequency.value = freq;
        oscB.frequency.setValueAtTime(freq, t0);
        oscB.detune.value = 7.5;
        oscB.detune.setValueAtTime(7.5, t0);

        const oscSub = rawCtx.createOscillator();
        oscSub.type = 'triangle';
        const subFreq = idx === 0 ? freq * 0.5 : freq;
        oscSub.frequency.value = subFreq;
        oscSub.frequency.setValueAtTime(subFreq, t0);
        const subGain = rawCtx.createGain();
        subGain.gain.value = 0.32;
        subGain.gain.setValueAtTime(0.32, t0);

        const env = rawCtx.createGain();
        const attack = Math.min(0.45, dur * 0.35);
        const release = Math.min(1.9, Math.max(0.5, dur * 0.5));
        const relStart = t0 + Math.max(attack + 0.08, dur);
        const stopTime = relStart + release + 0.04;

        anchorZeroGain(env.gain, rawCtx.currentTime, t0);
        env.gain.linearRampToValueAtTime(perVoicePeak, t0 + attack);
        // Smooth linear decay to sustain level instead of abrupt setValueAtTime step-jump
        env.gain.linearRampToValueAtTime(perVoicePeak * 0.88, relStart);
        env.gain.exponentialRampToValueAtTime(0.0001, relStart + release);
        env.gain.linearRampToValueAtTime(0, stopTime);

        const pan = createPanNode(rawCtx, (idx - 1) * 0.14 + 0.08);

        oscA.connect(env);
        oscB.connect(env);
        oscSub.connect(subGain);
        subGain.connect(env);
        env.connect(pan);
        pan.connect(stringsCutoff);

        trackVoice(oscA, [oscA, oscB, oscSub, subGain, env, pan]);
        oscA.start(t0);
        oscB.start(t0);
        oscSub.start(t0);
        oscA.stop(stopTime + 0.05);
        oscB.stop(stopTime + 0.05);
        oscSub.stop(stopTime + 0.05);
      });
    },

    playChoirChord(notes: string[], duration: number, time: number, velocity: number) {
      if (disposed || notes.length === 0 || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time, 0.024);
      const dur = Math.max(0.8, duration);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const perVoicePeak = (0.125 * vel) / Math.sqrt(Math.max(1, notes.length));

      notes.forEach((n, idx) => {
        if (activeVoices >= MAX_ACTIVE_VOICES) return;
        const freq = resolveNoteFreq(n, 293.66);

        const osc1 = rawCtx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.value = freq;
        osc1.frequency.setValueAtTime(freq, t0);
        osc1.detune.value = -5;
        osc1.detune.setValueAtTime(-5, t0);

        const osc2 = rawCtx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.value = freq;
        osc2.frequency.setValueAtTime(freq, t0);
        osc2.detune.value = 5;
        osc2.detune.setValueAtTime(5, t0);

        const formant = rawCtx.createBiquadFilter();
        formant.type = 'lowpass';
        formant.frequency.value = 1150;
        formant.frequency.setValueAtTime(1150, t0);
        formant.Q.value = 1.4;

        const env = rawCtx.createGain();
        const attack = Math.min(0.95, dur * 0.4);
        const release = Math.min(2.4, Math.max(0.7, dur * 0.55));
        const relStart = t0 + Math.max(attack + 0.1, dur);
        const stopTime = relStart + release + 0.04;

        anchorZeroGain(env.gain, rawCtx.currentTime, t0);
        env.gain.linearRampToValueAtTime(perVoicePeak, t0 + attack);
        // Smooth linear decay to sustain level instead of abrupt setValueAtTime step-jump
        env.gain.linearRampToValueAtTime(perVoicePeak * 0.85, relStart);
        env.gain.exponentialRampToValueAtTime(0.0001, relStart + release);
        env.gain.linearRampToValueAtTime(0, stopTime);

        const pan = createPanNode(rawCtx, (idx - 1) * 0.18);

        osc1.connect(formant);
        osc2.connect(formant);
        formant.connect(env);
        env.connect(pan);
        pan.connect(chorusInput);
        pan.connect(reverbSend);

        trackVoice(osc1, [osc1, osc2, formant, env, pan]);
        osc1.start(t0);
        osc2.start(t0);
        osc1.stop(stopTime + 0.05);
        osc2.stop(stopTime + 0.05);
      });
    },

    playMusicBox(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time);
      const dur = Math.max(0.25, duration);
      const freq = resolveNoteFreq(note, 587.33);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.14 * vel;
      const modPeak = freq * 1.15 * vel;

      const carrier = rawCtx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.value = freq;
      carrier.frequency.setValueAtTime(freq, t0);

      const modulator = rawCtx.createOscillator();
      modulator.type = 'sine';
      modulator.frequency.value = freq * 3.01;
      modulator.frequency.setValueAtTime(freq * 3.01, t0);

      const modGain = rawCtx.createGain();
      modGain.gain.value = modPeak;
      modGain.gain.setValueAtTime(modPeak, t0);
      modGain.gain.exponentialRampToValueAtTime(1, t0 + 0.28);

      const env = rawCtx.createGain();
      const attack = 0.011;
      const tail = Math.max(0.75, dur * 1.1);
      const stopTime = t0 + tail + 0.04;

      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + tail);
      env.gain.linearRampToValueAtTime(0, stopTime);

      const pan = createPanNode(rawCtx, -0.26);

      modulator.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(env);
      env.connect(pan);
      pan.connect(musicBus);
      pan.connect(delaySend);
      pan.connect(reverbSend);

      trackVoice(carrier, [carrier, modulator, modGain, env, pan]);
      carrier.start(t0);
      modulator.start(t0);
      carrier.stop(stopTime + 0.05);
      modulator.stop(stopTime + 0.05);
    },

    playSubBass(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time);
      const dur = Math.max(0.3, duration);
      const freq = resolveNoteFreq(note, 73.42);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.24 * vel;

      const subOsc = rawCtx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.value = freq;
      subOsc.frequency.setValueAtTime(freq, t0);

      const warmOsc = rawCtx.createOscillator();
      warmOsc.type = 'triangle';
      warmOsc.frequency.value = freq * 2;
      warmOsc.frequency.setValueAtTime(freq * 2, t0);
      const warmGain = rawCtx.createGain();
      warmGain.gain.value = 0.28;
      warmGain.gain.setValueAtTime(0.28, t0);

      const filter = rawCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 290;
      filter.frequency.setValueAtTime(290, t0);
      filter.Q.value = 1.0;

      const env = rawCtx.createGain();
      const attack = 0.065;
      const release = Math.min(1.4, Math.max(0.35, dur * 0.45));
      const relStart = t0 + Math.max(attack + 0.06, dur);
      const stopTime = relStart + release + 0.04;

      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      // Smooth linear decay to sustain level instead of abrupt setValueAtTime step-jump
      env.gain.linearRampToValueAtTime(peak * 0.82, relStart);
      env.gain.exponentialRampToValueAtTime(0.0001, relStart + release);
      env.gain.linearRampToValueAtTime(0, stopTime);

      subOsc.connect(filter);
      warmOsc.connect(warmGain);
      warmGain.connect(filter);
      filter.connect(env);
      env.connect(musicBus);

      trackVoice(subOsc, [subOsc, warmOsc, warmGain, filter, env]);
      subOsc.start(t0);
      warmOsc.start(t0);
      subOsc.stop(stopTime + 0.05);
      warmOsc.stop(stopTime + 0.05);
    },

    playBossOstinato(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time);
      const dur = Math.max(0.14, duration);
      const freq = resolveNoteFreq(note, 146.83);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.19 * vel;

      const osc = rawCtx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      osc.frequency.setValueAtTime(freq, t0);

      const filter = rawCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 1.4;
      filter.frequency.value = 1050;
      filter.frequency.setValueAtTime(1050, t0);
      filter.frequency.exponentialRampToValueAtTime(310, t0 + dur);

      const env = rawCtx.createGain();
      const attack = 0.014;
      const release = Math.max(0.18, dur * 0.7);
      const stopTime = t0 + dur + release + 0.03;

      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      env.gain.exponentialRampToValueAtTime(Math.max(0.0008, peak * 0.25), t0 + dur);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + release);
      env.gain.linearRampToValueAtTime(0, stopTime);

      osc.connect(filter);
      filter.connect(env);
      env.connect(musicBus);
      env.connect(reverbSend);

      trackVoice(osc, [osc, filter, env]);
      osc.start(t0);
      osc.stop(stopTime + 0.05);
    },

    playTombDrum(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time);
      const dur = Math.max(0.22, duration);
      const baseFreq = Math.max(36, Math.min(95, resolveNoteFreq(note, 45)));
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.34 * vel;

      const osc = rawCtx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = baseFreq * 2.8;
      osc.frequency.setValueAtTime(baseFreq * 2.8, t0);
      osc.frequency.exponentialRampToValueAtTime(baseFreq, t0 + 0.075);

      const env = rawCtx.createGain();
      const attack = 0.012;
      const tail = Math.min(0.85, dur);
      const stopTime = t0 + tail + 0.03;

      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + tail);
      env.gain.linearRampToValueAtTime(0, stopTime);

      osc.connect(env);
      env.connect(musicBus);
      env.connect(reverbSend);

      trackVoice(osc, [osc, env]);
      osc.start(t0);
      osc.stop(stopTime + 0.05);
    },

    playShimmerBell(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time);
      const dur = Math.max(0.35, duration);
      const freq = resolveNoteFreq(note, 523.25);
      const vel = Math.max(0.06, Math.min(1, velocity));
      const peak = 0.055 * vel;

      const p1 = rawCtx.createOscillator();
      const p2 = rawCtx.createOscillator();
      p1.type = 'sine';
      p2.type = 'sine';
      p1.frequency.value = freq * 2.76;
      p2.frequency.value = freq * 4.07;
      p1.frequency.setValueAtTime(freq * 2.76, t0);
      p2.frequency.setValueAtTime(freq * 4.07, t0);

      const env = rawCtx.createGain();
      const attack = 0.014;
      const tail = Math.min(1.3, dur * 1.4);
      const stopTime = t0 + tail + 0.03;

      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + tail);
      env.gain.linearRampToValueAtTime(0, stopTime);

      const pan = createPanNode(rawCtx, 0.32);

      p1.connect(env);
      p2.connect(env);
      env.connect(pan);
      pan.connect(reverbSend);
      pan.connect(musicBus);

      trackVoice(p1, [p1, p2, env, pan]);
      p1.start(t0);
      p2.start(t0);
      p1.stop(stopTime + 0.05);
      p2.stop(stopTime + 0.05);
    },

    playSandBrush(duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time);
      const dur = Math.max(0.08, Math.min(0.35, duration));
      const vel = Math.max(0.06, Math.min(1, velocity));
      const peak = 0.14 * vel;

      const src = rawCtx.createBufferSource();
      src.buffer = sandBuffer;

      const bp = rawCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1350;
      bp.frequency.setValueAtTime(1350, t0);
      bp.Q.value = 1.6;

      const env = rawCtx.createGain();
      const attack = 0.02;
      const stopTime = t0 + dur + 0.04;

      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      env.gain.linearRampToValueAtTime(0, stopTime);

      src.connect(bp);
      bp.connect(env);
      env.connect(musicBus);
      env.connect(reverbSend);

      trackVoice(src, [src, bp, env]);
      src.start(t0);
      src.stop(stopTime + 0.04);
    },

    playReedPulse(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time);
      const dur = Math.max(0.16, duration);
      const freq = resolveNoteFreq(note, 138.59); // C#3 default
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.165 * vel;

      // Dual detuned sawtooth + sub-octave simulating circular-breathing baritone/bass sax multiphonics
      const oscA = rawCtx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.value = freq;
      oscA.frequency.setValueAtTime(freq, t0);
      oscA.detune.value = -6;
      oscA.detune.setValueAtTime(-6, t0);

      const oscB = rawCtx.createOscillator();
      oscB.type = 'sawtooth';
      oscB.frequency.value = freq * 0.5;
      oscB.frequency.setValueAtTime(freq * 0.5, t0);
      oscB.detune.value = 5;
      oscB.detune.setValueAtTime(5, t0);

      const subGain = rawCtx.createGain();
      subGain.gain.value = 0.48;
      subGain.gain.setValueAtTime(0.48, t0);

      const formant = rawCtx.createBiquadFilter();
      formant.type = 'lowpass';
      formant.Q.value = 2.2;
      formant.frequency.value = 340;
      formant.frequency.setValueAtTime(340, t0);
      formant.frequency.linearRampToValueAtTime(940, t0 + Math.min(0.12, dur * 0.35));
      formant.frequency.exponentialRampToValueAtTime(280, t0 + dur);

      const env = rawCtx.createGain();
      const attack = 0.025;
      const release = Math.max(0.16, dur * 0.55);
      const relStart = t0 + Math.max(attack + 0.04, dur);
      const stopTime = relStart + release + 0.04;

      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      // Smooth linear decay to sustain level instead of abrupt setValueAtTime step-jump
      env.gain.linearRampToValueAtTime(peak * 0.85, relStart);
      env.gain.exponentialRampToValueAtTime(0.0001, relStart + release);
      env.gain.linearRampToValueAtTime(0, stopTime);

      const pan = createPanNode(rawCtx, -0.08);

      oscA.connect(formant);
      oscB.connect(subGain);
      subGain.connect(formant);
      formant.connect(env);
      env.connect(pan);
      pan.connect(chorusInput);
      pan.connect(reverbSend);

      trackVoice(oscA, [oscA, oscB, subGain, formant, env, pan]);
      oscA.start(t0);
      oscB.start(t0);
      oscA.stop(stopTime + 0.05);
      oscB.stop(stopTime + 0.05);
    },

    playTranscendentLead(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time, 0.024);
      const dur = Math.max(0.5, duration);
      const freq = resolveNoteFreq(note, 1108.73); // C#6
      const vel = Math.max(0.06, Math.min(1, velocity));
      const peak = 0.085 * vel;

      const osc1 = rawCtx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = freq;
      osc1.frequency.setValueAtTime(freq, t0);

      const osc2 = rawCtx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = freq;
      osc2.frequency.setValueAtTime(freq, t0);
      osc2.detune.value = 4.5;
      osc2.detune.setValueAtTime(4.5, t0);

      const lp = rawCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2800;
      lp.frequency.setValueAtTime(2800, t0);
      lp.Q.value = 1.2;

      const env = rawCtx.createGain();
      const attack = Math.min(0.28, dur * 0.25);
      const release = Math.min(1.8, dur * 0.65);
      const relStart = t0 + Math.max(attack + 0.08, dur);
      const stopTime = relStart + release + 0.04;

      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      // Smooth linear decay to sustain level instead of abrupt setValueAtTime step-jump
      env.gain.linearRampToValueAtTime(peak * 0.9, relStart);
      env.gain.exponentialRampToValueAtTime(0.0001, relStart + release);
      env.gain.linearRampToValueAtTime(0, stopTime);

      const pan = createPanNode(rawCtx, 0.16);

      osc1.connect(lp);
      osc2.connect(lp);
      lp.connect(env);
      env.connect(pan);
      pan.connect(musicBus);
      pan.connect(reverbSend);
      pan.connect(delaySend);

      trackVoice(osc1, [osc1, osc2, lp, env, pan]);
      osc1.start(t0);
      osc2.start(t0);
      osc1.stop(stopTime + 0.05);
      osc2.stop(stopTime + 0.05);
    },

    playKoto(note, duration, time, velocity, panBias?) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.005, time);
      const dur = Math.max(0.18, Math.min(2.6, duration));
      const freq = Math.max(82, Math.min(2093, resolveNoteFreq(note, 293.66)));
      const amp = Math.max(0.01, Math.min(0.24, velocity * 0.21));

      // Plucked silk-string saw+triangle with crisp oshite attack bend
      const osc = rawCtx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq * 1.019, t0);
      osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.036);

      const oscTri = rawCtx.createOscillator();
      oscTri.type = 'triangle';
      oscTri.frequency.setValueAtTime(freq * 2, t0);
      oscTri.frequency.exponentialRampToValueAtTime(freq * 2, t0 + dur);

      const bodyLp = rawCtx.createBiquadFilter();
      bodyLp.type = 'lowpass';
      bodyLp.frequency.setValueAtTime(Math.min(6200, freq * 8.5), t0);
      bodyLp.frequency.exponentialRampToValueAtTime(Math.max(480, freq * 2.1), t0 + Math.min(0.6, dur));
      bodyLp.Q.value = 1.8;

      const paulowniaBody = rawCtx.createBiquadFilter();
      paulowniaBody.type = 'peaking';
      paulowniaBody.frequency.value = 780;
      paulowniaBody.Q.value = 2.2;
      paulowniaBody.gain.value = 5.5;

      const triGain = rawCtx.createGain();
      triGain.gain.value = 0.28;

      const env = rawCtx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(amp, t0 + 0.005);
      env.gain.exponentialRampToValueAtTime(Math.max(0.0001, amp * 0.34), t0 + 0.14);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      // Without a bias the plucks scatter across the stage; with one they keep their place in the mix
      const pan = createPanNode(
        rawCtx,
        panBias === undefined ? (Math.random() - 0.5) * 0.42 : Math.max(-0.8, Math.min(0.8, panBias + (Math.random() - 0.5) * 0.16))
      );
      osc.connect(bodyLp);
      oscTri.connect(triGain);
      triGain.connect(bodyLp);
      bodyLp.connect(paulowniaBody);
      paulowniaBody.connect(env);
      env.connect(pan);
      pan.connect(musicBus);
      pan.connect(reverbSend);
      pan.connect(delaySend);

      trackVoice(osc, [osc, oscTri, triGain, bodyLp, paulowniaBody, env, pan]);
      osc.start(t0);
      oscTri.start(t0);
      osc.stop(t0 + dur + 0.05);
      oscTri.stop(t0 + dur + 0.05);
    },

    playShakuhachi(note, duration, time, velocity) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.005, time);
      const dur = Math.max(0.35, Math.min(4.8, duration));
      const freq = Math.max(196, Math.min(1396, resolveNoteFreq(note, 392.0)));
      const amp = Math.max(0.01, Math.min(0.2, velocity * 0.16));

      // Warm bamboo bore fundamental with classic upward merikomi scoop & gentle yuri vibrato
      const osc = rawCtx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 0.962, t0);
      osc.frequency.exponentialRampToValueAtTime(freq, t0 + Math.min(0.14, dur * 0.25));

      const oscSub = rawCtx.createOscillator();
      oscSub.type = 'sine';
      oscSub.frequency.setValueAtTime(freq * 2.0, t0);

      const vib = rawCtx.createOscillator();
      vib.type = 'sine';
      vib.frequency.value = 5.1;
      const vibGain = rawCtx.createGain();
      vibGain.gain.setValueAtTime(0, t0);
      vibGain.gain.linearRampToValueAtTime(freq * 0.008, t0 + Math.min(0.45, dur * 0.55));
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      // Filtered breath chiff noise through narrow bamboo air-jet resonance
      const breath = rawCtx.createBufferSource();
      breath.buffer = sandBuffer;
      breath.loop = true;
      const breathBp = rawCtx.createBiquadFilter();
      breathBp.type = 'bandpass';
      breathBp.frequency.value = Math.min(3600, freq * 2.4);
      breathBp.Q.value = 4.2;
      const breathGain = rawCtx.createGain();
      breathGain.gain.setValueAtTime(0.0001, t0);
      breathGain.gain.linearRampToValueAtTime(amp * 0.55, t0 + 0.045);
      breathGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, amp * 0.14), t0 + 0.24);
      breathGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      const lp = rawCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = Math.min(3200, freq * 4.5);

      const overGain = rawCtx.createGain();
      overGain.gain.value = 0.18;

      const env = rawCtx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(amp, t0 + Math.min(0.16, dur * 0.28));
      env.gain.setValueAtTime(amp * 0.88, t0 + Math.max(0.2, dur * 0.7));
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      const pan = createPanNode(rawCtx, 0.12);
      osc.connect(lp);
      oscSub.connect(overGain);
      overGain.connect(lp);
      lp.connect(env);
      breath.connect(breathBp);
      breathBp.connect(breathGain);
      breathGain.connect(pan);
      env.connect(pan);
      pan.connect(musicBus);
      pan.connect(reverbSend);
      pan.connect(delaySend);

      trackVoice(osc, [osc, oscSub, overGain, vib, vibGain, breath, breathBp, breathGain, lp, env, pan]);
      osc.start(t0);
      oscSub.start(t0);
      vib.start(t0);
      breath.start(t0);
      const stopT = t0 + dur + 0.08;
      osc.stop(stopT);
      oscSub.stop(stopT);
      vib.stop(stopT);
      breath.stop(stopT);
    },

    playTaiko(note, duration, time, velocity) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.005, time);
      const dur = Math.max(0.24, Math.min(1.6, duration));
      const baseHz = Math.max(42, Math.min(130, resolveNoteFreq(note, 58)));
      const amp = Math.max(0.02, Math.min(0.38, velocity * 0.36));

      // Deep booming skin resonance with pitch drop
      const osc = rawCtx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseHz * 2.25, t0);
      osc.frequency.exponentialRampToValueAtTime(baseHz, t0 + 0.09);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 0.84, t0 + dur);

      const env = rawCtx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(amp, t0 + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      // Bachi wooden stick slap transient
      const slap = rawCtx.createBufferSource();
      slap.buffer = sandBuffer;
      const slapBp = rawCtx.createBiquadFilter();
      slapBp.type = 'bandpass';
      slapBp.frequency.value = 620;
      slapBp.Q.value = 1.6;
      const slapEnv = rawCtx.createGain();
      slapEnv.gain.setValueAtTime(0.0001, t0);
      slapEnv.gain.linearRampToValueAtTime(amp * 0.65, t0 + 0.004);
      slapEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.075);

      osc.connect(env);
      slap.connect(slapBp);
      slapBp.connect(slapEnv);
      env.connect(musicBus);
      env.connect(reverbSend);
      slapEnv.connect(musicBus);

      trackVoice(osc, [osc, env, slap, slapBp, slapEnv]);
      osc.start(t0);
      slap.start(t0);
      osc.stop(t0 + dur + 0.06);
      slap.stop(t0 + 0.1);
    },

    playHyoshigi(time, velocity) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.005, time);
      const amp = Math.max(0.01, Math.min(0.24, velocity * 0.22));

      // Crisp twin hardwood clapper resonances
      const src = rawCtx.createBufferSource();
      src.buffer = sandBuffer;
      const bp1 = rawCtx.createBiquadFilter();
      bp1.type = 'bandpass';
      bp1.frequency.value = 2160;
      bp1.Q.value = 12;

      const osc = rawCtx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2680, t0);
      osc.frequency.exponentialRampToValueAtTime(2240, t0 + 0.032);

      const env = rawCtx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(amp, t0 + 0.002);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.085);

      const pan = createPanNode(rawCtx, -0.22);
      src.connect(bp1);
      bp1.connect(env);
      osc.connect(env);
      env.connect(pan);
      pan.connect(musicBus);
      pan.connect(reverbSend);

      trackVoice(osc, [src, bp1, osc, env, pan]);
      src.start(t0);
      osc.start(t0);
      src.stop(t0 + 0.1);
      osc.stop(t0 + 0.1);
    },

    playSuikinkutsu(note, duration, time, velocity) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.005, time);
      const dur = Math.max(0.45, Math.min(3.4, duration));
      const freq = Math.max(440, Math.min(3520, resolveNoteFreq(note, 1046.5)));
      const amp = Math.max(0.008, Math.min(0.16, velocity * 0.14));

      // Crystalline subterranean water-jar bell harmonics + droplet chirp
      const osc1 = rawCtx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq * 0.92, t0);
      osc1.frequency.exponentialRampToValueAtTime(freq, t0 + 0.022);

      const osc2 = rawCtx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.value = freq * 2.756;

      const overGain = rawCtx.createGain();
      overGain.gain.setValueAtTime(amp * 0.42, t0);
      overGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.48);

      const env = rawCtx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(amp, t0 + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      const pan = createPanNode(rawCtx, (Math.random() - 0.5) * 0.72);
      osc1.connect(env);
      osc2.connect(overGain);
      overGain.connect(pan);
      env.connect(pan);
      pan.connect(musicBus);
      pan.connect(reverbSend);
      pan.connect(delaySend);

      trackVoice(osc1, [osc1, osc2, overGain, env, pan]);
      osc1.start(t0);
      osc2.start(t0);
      osc1.stop(t0 + dur + 0.05);
      osc2.stop(t0 + dur + 0.05);
    },

    playPostPunkBass(note, duration, time, velocity) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time, 0.008);
      const dur = Math.max(0.12, Math.min(1.4, duration));
      const freq = Math.max(41, Math.min(220, resolveNoteFreq(note, 55)));
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.28 * vel;

      // Picked/fingerstyle driving bass: punchy triangle body + sawtooth edge
      const tri = rawCtx.createOscillator();
      tri.type = 'triangle';
      tri.frequency.value = freq;
      tri.frequency.setValueAtTime(freq, t0);

      const saw = rawCtx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.value = freq;
      saw.frequency.setValueAtTime(freq, t0);

      const sawGain = rawCtx.createGain();
      sawGain.gain.value = 0.36;
      sawGain.gain.setValueAtTime(0.36, t0);

      const lp = rawCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = 1.6;
      lp.frequency.setValueAtTime(Math.min(1400, 760 + vel * 540), t0);
      lp.frequency.exponentialRampToValueAtTime(210, t0 + Math.min(0.24, dur));

      const env = rawCtx.createGain();
      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + 0.007);
      env.gain.exponentialRampToValueAtTime(Math.max(0.0008, peak * 0.52), t0 + Math.min(0.11, dur * 0.5));
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.05);
      env.gain.linearRampToValueAtTime(0, t0 + dur + 0.07);

      tri.connect(lp);
      saw.connect(sawGain);
      sawGain.connect(lp);
      lp.connect(env);
      env.connect(musicBus);

      trackVoice(tri, [tri, saw, sawGain, lp, env]);
      tri.start(t0);
      saw.start(t0);
      tri.stop(t0 + dur + 0.09);
      saw.stop(t0 + dur + 0.09);
    },

    playChorusGuitar(note, duration, time, velocity, panBias = 0.18) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time, 0.01);
      const dur = Math.max(0.18, Math.min(2.6, duration));
      const freq = Math.max(110, Math.min(1320, resolveNoteFreq(note, 220)));
      const vel = Math.max(0.06, Math.min(1, velocity));
      const peak = 0.145 * vel;

      // 90s Chilean post-punk clean guitar: slightly detuned twin oscillators into chorus + ping-pong delay
      const oscA = rawCtx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(freq, t0);
      oscA.detune.setValueAtTime(-5.5, t0);

      const oscB = rawCtx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(freq, t0);
      oscB.detune.setValueAtTime(5.5, t0);

      const bp = rawCtx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.Q.value = 1.1;
      bp.frequency.setValueAtTime(Math.min(4200, freq * 6.5), t0);
      bp.frequency.exponentialRampToValueAtTime(Math.max(580, freq * 2.2), t0 + Math.min(0.65, dur));

      const hp = rawCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 190;

      const env = rawCtx.createGain();
      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + 0.008);
      env.gain.exponentialRampToValueAtTime(Math.max(0.0005, peak * 0.34), t0 + Math.min(0.22, dur * 0.45));
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.08);
      env.gain.linearRampToValueAtTime(0, t0 + dur + 0.1);

      const pan = createPanNode(rawCtx, panBias);
      oscA.connect(hp);
      oscB.connect(hp);
      hp.connect(bp);
      bp.connect(env);
      env.connect(pan);
      pan.connect(chorusInput);
      pan.connect(delaySend);
      pan.connect(reverbSend);

      trackVoice(oscA, [oscA, oscB, hp, bp, env, pan]);
      oscA.start(t0);
      oscB.start(t0);
      oscA.stop(t0 + dur + 0.12);
      oscB.stop(t0 + dur + 0.12);
    },

    playOverdriveChord(notes, duration, time, velocity) {
      if (disposed || notes.length === 0 || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time, 0.01);
      const dur = Math.max(0.22, Math.min(2.2, duration));
      const vel = Math.max(0.06, Math.min(1, velocity));
      const perVoice = (0.11 * vel) / Math.sqrt(Math.max(1, notes.length));

      // Warm tube-style soft saturation curve for wall-of-sound chorus lift
      const shaper = rawCtx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i / 127.5) - 1;
        curve[i] = Math.tanh(x * 2.6);
      }
      shaper.curve = curve;
      shaper.oversample = 'none';

      const cab = rawCtx.createBiquadFilter();
      cab.type = 'lowpass';
      cab.frequency.setValueAtTime(2400, t0);
      cab.frequency.exponentialRampToValueAtTime(1250, t0 + dur);
      cab.Q.value = 0.7;

      const env = rawCtx.createGain();
      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(perVoice * notes.length * 0.7, t0 + 0.014);
      env.gain.linearRampToValueAtTime(perVoice * notes.length * 0.56, t0 + dur * 0.7);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.18);
      env.gain.linearRampToValueAtTime(0, t0 + dur + 0.2);

      const pan = createPanNode(rawCtx, -0.18);
      shaper.connect(cab);
      cab.connect(env);
      env.connect(pan);
      pan.connect(musicBus);
      pan.connect(reverbSend);

      const cleanup: AudioNode[] = [shaper, cab, env, pan];
      const oscs: OscillatorNode[] = [];
      notes.slice(0, 3).forEach((n, idx) => {
        const f = resolveNoteFreq(n, 220);
        const osc = rawCtx.createOscillator();
        osc.type = idx === 0 ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(f, t0);
        osc.detune.setValueAtTime((idx - 1) * 6, t0);
        const g = rawCtx.createGain();
        g.gain.value = idx === 0 ? 0.48 : 0.28;
        osc.connect(g);
        g.connect(shaper);
        cleanup.push(osc, g);
        oscs.push(osc);
      });

      if (oscs.length === 0) return;
      trackVoice(oscs[0], cleanup);
      oscs.forEach((o) => {
        o.start(t0);
        o.stop(t0 + dur + 0.22);
      });
    },

    playPostPunkSnare(time, velocity) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time, 0.006);
      const vel = Math.max(0.06, Math.min(1, velocity));
      const peak = 0.58 * vel;

      // Crisp wire snap: white noise through a highpass with a bandpass edge around 2.6 kHz
      const src = rawCtx.createBufferSource();
      src.buffer = cymbalBuffer;
      const hp = rawCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1400;
      const bp = rawCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2600;
      bp.Q.value = 0.8;
      const bpGain = rawCtx.createGain();
      bpGain.gain.value = 0.7;
      const nEnv = rawCtx.createGain();
      anchorZeroGain(nEnv.gain, rawCtx.currentTime, t0);
      nEnv.gain.linearRampToValueAtTime(peak, t0 + 0.004);
      nEnv.gain.exponentialRampToValueAtTime(Math.max(0.0004, peak * 0.08), t0 + 0.16);
      nEnv.gain.linearRampToValueAtTime(0, t0 + 0.19);

      // Tight body punch settling near 175 Hz
      const body = rawCtx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(236, t0);
      body.frequency.exponentialRampToValueAtTime(168, t0 + 0.07);
      const bEnv = rawCtx.createGain();
      anchorZeroGain(bEnv.gain, rawCtx.currentTime, t0);
      bEnv.gain.linearRampToValueAtTime(peak * 0.55, t0 + 0.003);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);
      bEnv.gain.linearRampToValueAtTime(0, t0 + 0.12);

      const pan = createPanNode(rawCtx, 0.08);
      src.connect(hp);
      hp.connect(nEnv);
      hp.connect(bp);
      bp.connect(bpGain);
      bpGain.connect(nEnv);
      nEnv.connect(pan);
      pan.connect(musicBus);
      pan.connect(reverbSend);
      body.connect(bEnv);
      bEnv.connect(musicBus);

      trackVoice(src, [src, hp, bp, bpGain, nEnv, body, bEnv, pan]);
      src.start(t0);
      body.start(t0);
      src.stop(t0 + 0.2);
      body.stop(t0 + 0.13);
    },

    playHiHat(time, velocity, open = false) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time, 0.005);
      const vel = Math.max(0.04, Math.min(1, velocity));
      const peak = (open ? 0.8 : 0.72) * vel;
      const dur = open ? 0.26 : 0.062;

      // Steel hat: white noise, high-passed, with a narrow sheen near 9 kHz
      const src = rawCtx.createBufferSource();
      src.buffer = cymbalBuffer;
      const hp = rawCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = open ? 6200 : 7200;
      hp.Q.value = 0.6;
      const sheen = rawCtx.createBiquadFilter();
      sheen.type = 'peaking';
      sheen.frequency.value = 9000;
      sheen.Q.value = 1.2;
      sheen.gain.value = 7;
      const env = rawCtx.createGain();
      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + 0.002);
      // A hat decays to a shimmer, not to silence: ramping to 0.0001 inside 60 ms made it inaudible
      env.gain.exponentialRampToValueAtTime(Math.max(0.0004, peak * 0.2), t0 + dur);
      env.gain.linearRampToValueAtTime(0, t0 + dur + 0.012);

      const pan = createPanNode(rawCtx, 0.26);
      src.connect(hp);
      hp.connect(sheen);
      sheen.connect(env);
      env.connect(pan);
      pan.connect(musicBus);
      if (open) pan.connect(reverbSend);

      trackVoice(src, [src, hp, sheen, env, pan]);
      src.start(t0);
      src.stop(t0 + dur + 0.04);
    },

    playKickDrum(time, velocity) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time, 0.005);
      const vel = Math.max(0.05, Math.min(1, velocity));

      // Round rock kick: a pitched sine dropping from ~130 Hz to ~46 Hz, plus a beater click
      const osc = rawCtx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(132, t0);
      osc.frequency.exponentialRampToValueAtTime(46, t0 + 0.075);
      const env = rawCtx.createGain();
      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(0.5 * vel, t0 + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
      env.gain.linearRampToValueAtTime(0, t0 + 0.26);

      const click = rawCtx.createBufferSource();
      click.buffer = sandBuffer;
      const cbp = rawCtx.createBiquadFilter();
      cbp.type = 'bandpass';
      cbp.frequency.value = 3400;
      cbp.Q.value = 1.1;
      const cEnv = rawCtx.createGain();
      anchorZeroGain(cEnv.gain, rawCtx.currentTime, t0);
      cEnv.gain.linearRampToValueAtTime(0.055 * vel, t0 + 0.002);
      cEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.014);
      cEnv.gain.linearRampToValueAtTime(0, t0 + 0.016);

      osc.connect(env);
      env.connect(musicBus);
      click.connect(cbp);
      cbp.connect(cEnv);
      cEnv.connect(musicBus);

      trackVoice(osc, [osc, env, click, cbp, cEnv]);
      osc.start(t0);
      osc.stop(t0 + 0.3);
      click.start(t0);
      click.stop(t0 + 0.03);
    },

    playHum(note, duration, time, velocity, panBias = 0.08) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time, 0.03);
      const dur = Math.max(0.16, Math.min(3.4, duration));
      const freq = Math.max(160, Math.min(1200, resolveNoteFreq(note, 440)));
      const vel = Math.max(0.06, Math.min(1, velocity));
      const peak = 0.2 * vel;

      // Closed-mouth hum: triangle body with a breath of octave, a nasal formant, a late vibrato
      const body = rawCtx.createOscillator();
      body.type = 'triangle';
      body.frequency.setValueAtTime(freq, t0);
      body.frequency.linearRampToValueAtTime(freq * 1.004, t0 + Math.min(0.08, dur * 0.3));
      const air = rawCtx.createOscillator();
      air.type = 'sine';
      air.frequency.setValueAtTime(freq * 2, t0);
      const airGain = rawCtx.createGain();
      airGain.gain.value = 0.2;

      const lfo = rawCtx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 4.6;
      const lfoDepth = rawCtx.createGain();
      lfoDepth.gain.setValueAtTime(0, t0);
      lfoDepth.gain.linearRampToValueAtTime(freq * 0.0065, t0 + Math.min(0.7, dur * 0.6));
      lfo.connect(lfoDepth);
      lfoDepth.connect(body.frequency);
      lfoDepth.connect(air.frequency);

      const lp = rawCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1050;
      lp.Q.value = 0.7;
      const formant = rawCtx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.value = 1150;
      formant.Q.value = 3.2;
      const formantGain = rawCtx.createGain();
      formantGain.gain.value = 0.5;

      const env = rawCtx.createGain();
      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak * 0.7, t0 + 0.045);
      env.gain.linearRampToValueAtTime(peak, t0 + 0.11);
      env.gain.setValueAtTime(peak, t0 + dur * 0.7);
      env.gain.linearRampToValueAtTime(0.0001, t0 + dur);
      env.gain.linearRampToValueAtTime(0, t0 + dur + 0.03);

      const pan = createPanNode(rawCtx, panBias);
      body.connect(lp);
      air.connect(airGain);
      airGain.connect(lp);
      lp.connect(env);
      lp.connect(formant);
      formant.connect(formantGain);
      formantGain.connect(env);
      env.connect(pan);
      pan.connect(musicBus);
      pan.connect(chorusInput);
      pan.connect(reverbSend);

      trackVoice(body, [body, air, airGain, lfo, lfoDepth, lp, formant, formantGain, env, pan]);
      const end = t0 + dur + 0.05;
      body.start(t0);
      air.start(t0);
      lfo.start(t0);
      body.stop(end);
      air.stop(end);
      lfo.stop(end);
    },

    playRiffGuitar(notes, duration, time, velocity, muted = false, panBias = 0.16) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES || notes.length === 0) return;
      const t0 = safeStartTime(rawCtx, time, 0.006);
      const vel = Math.max(0.06, Math.min(1, velocity));
      const sustain = Math.max(0.16, Math.min(2.4, duration));
      const dur = muted ? 0.105 : sustain;
      const perVoice = (0.085 * vel) / Math.sqrt(notes.length);

      // Choppy rhythm guitar: slightly detuned pair through a warm clipper and a cabinet
      const shaper = rawCtx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = i / 127.5 - 1;
        curve[i] = Math.tanh(x * 1.9);
      }
      shaper.curve = curve;
      shaper.oversample = 'none';

      const hp = rawCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 150;
      const cab = rawCtx.createBiquadFilter();
      cab.type = 'lowpass';
      cab.Q.value = 0.8;
      cab.frequency.setValueAtTime(muted ? 1250 : 3000, t0);
      cab.frequency.linearRampToValueAtTime(muted ? 700 : 1900, t0 + Math.min(0.5, dur));

      const env = rawCtx.createGain();
      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(perVoice * notes.length * 0.8, t0 + 0.006);
      if (muted) {
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);
        env.gain.linearRampToValueAtTime(0, t0 + 0.12);
      } else {
        env.gain.linearRampToValueAtTime(perVoice * notes.length * 0.62, t0 + dur * 0.55);
        env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        env.gain.linearRampToValueAtTime(0, t0 + dur + 0.03);
      }

      const pan = createPanNode(rawCtx, panBias);
      shaper.connect(hp);
      hp.connect(cab);
      cab.connect(env);
      env.connect(pan);
      pan.connect(musicBus);
      pan.connect(reverbSend);

      const cleanup: AudioNode[] = [shaper, hp, cab, env, pan];
      const oscs: OscillatorNode[] = [];
      notes.slice(0, 2).forEach((n, idx) => {
        const osc = rawCtx.createOscillator();
        osc.type = idx === 0 ? 'sawtooth' : 'square';
        osc.frequency.setValueAtTime(resolveNoteFreq(n, 220), t0);
        osc.detune.setValueAtTime(idx === 0 ? -4 : 4, t0);
        const g = rawCtx.createGain();
        g.gain.value = idx === 0 ? 0.55 : 0.3;
        osc.connect(g);
        g.connect(shaper);
        cleanup.push(osc, g);
        oscs.push(osc);
      });

      trackVoice(oscs[0], cleanup);
      oscs.forEach((o) => {
        o.start(t0);
        o.stop(t0 + dur + 0.05);
      });
    },

    playChantVoice(note, duration, time, velocity, vowel, panBias = 0) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = safeStartTime(rawCtx, time, 0.03);
      const dur = Math.max(0.3, Math.min(4.2, duration));
      const freq = resolveNoteFreq(note, 293.66);
      const vel = Math.max(0.06, Math.min(1, velocity));
      const peak = 0.11 * vel;
      // The vowel: two formants that a throat makes; 'a' opens, 'o' rounds
      const f1 = vowel === 'a' ? 800 : 450;
      const f2 = vowel === 'a' ? 1150 : 800;

      const oscA = rawCtx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(freq, t0);
      oscA.detune.setValueAtTime(-6, t0);
      const oscB = rawCtx.createOscillator();
      oscB.type = 'sawtooth';
      oscB.frequency.setValueAtTime(freq, t0);
      oscB.detune.setValueAtTime(6, t0);

      // A late, slow vibrato: many throats never tremble together
      const lfo = rawCtx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(4.4 + Math.random() * 0.8, t0);
      const lfoDepth = rawCtx.createGain();
      lfoDepth.gain.setValueAtTime(0, t0);
      lfoDepth.gain.linearRampToValueAtTime(freq * 0.009, t0 + Math.min(0.9, dur * 0.6));
      lfo.connect(lfoDepth);
      lfoDepth.connect(oscA.frequency);
      lfoDepth.connect(oscB.frequency);

      const formant1 = rawCtx.createBiquadFilter();
      formant1.type = 'bandpass';
      formant1.frequency.setValueAtTime(f1, t0);
      formant1.Q.value = 6;
      const g1 = rawCtx.createGain();
      g1.gain.value = 1.6;
      const formant2 = rawCtx.createBiquadFilter();
      formant2.type = 'bandpass';
      formant2.frequency.setValueAtTime(f2, t0);
      formant2.Q.value = 8;
      const g2 = rawCtx.createGain();
      g2.gain.value = 0.9;
      const body = rawCtx.createBiquadFilter();
      body.type = 'lowpass';
      body.frequency.setValueAtTime(vowel === 'a' ? 1250 : 900, t0);
      const gBody = rawCtx.createGain();
      gBody.gain.value = 0.32;

      const env = rawCtx.createGain();
      const attack = Math.min(0.16, dur * 0.2);
      anchorZeroGain(env.gain, rawCtx.currentTime, t0);
      env.gain.linearRampToValueAtTime(peak * 0.6, t0 + attack);
      env.gain.linearRampToValueAtTime(peak, t0 + attack + 0.12);
      env.gain.setValueAtTime(peak * 0.9, t0 + dur * 0.7);
      env.gain.linearRampToValueAtTime(0.0001, t0 + dur);
      env.gain.linearRampToValueAtTime(0, t0 + dur + 0.03);

      const pan = createPanNode(rawCtx, panBias);
      oscA.connect(formant1);
      oscB.connect(formant1);
      oscA.connect(formant2);
      oscB.connect(formant2);
      oscA.connect(body);
      oscB.connect(body);
      formant1.connect(g1);
      formant2.connect(g2);
      body.connect(gBody);
      g1.connect(env);
      g2.connect(env);
      gBody.connect(env);
      env.connect(pan);
      pan.connect(chorusInput);
      pan.connect(reverbSend);
      pan.connect(musicBus);

      trackVoice(oscA, [oscA, oscB, lfo, lfoDepth, formant1, formant2, g1, g2, body, gBody, env, pan]);
      const end = t0 + dur + 0.05;
      oscA.start(t0);
      oscB.start(t0);
      lfo.start(t0);
      oscA.stop(end);
      oscB.stop(end);
      lfo.stop(end);
    },

    dispose() {
      disposed = true;
      if (loadTimer !== null) {
        window.clearTimeout(loadTimer);
        loadTimer = null;
      }
      try {
        sampledPiano?.disconnect();
      } catch {
        // Ignore smplr disconnect errors
      }
      try {
        chorusLfo.stop();
      } catch {
        // Ignore stop errors
      }
      const staticNodes: AudioNode[] = [
        smplrDestination,
        smplrWarmFilter,
        stringsCutoff,
        chorusInput,
        chorusDelayL,
        chorusDelayR,
        chorusLfo,
        chorusDepthL,
        chorusDepthR,
        chorusPanL,
        chorusPanR,
        chorusWet,
        delaySend,
        delayL,
        delayR,
        delayFilterL,
        delayFilterR,
        fbLtoR,
        fbRtoL,
        panL,
        panR,
        reverbSend,
        reverbConvolver,
        reverbDamp,
        musicBus,
        lowShelf,
        warmthFilter,
        compressor,
      ];
      for (const n of staticNodes) {
        try {
          n.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }
    },
  };
}
