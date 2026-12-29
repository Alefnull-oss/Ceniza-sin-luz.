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
  const buffer = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let prev = 0;
    for (let i = 0; i < length; i++) {
      const fadeIn = i < fadeInSamples ? i / fadeInSamples : 1;
      const env = Math.pow(1 - i / length, decay) * fadeIn;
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
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.1848) * 0.16));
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
  compressor.attack.value = 0.02;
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

  return {
    setReverbWet(level: number, rampSec = 1.0) {
      if (disposed) return;
      const now = rawCtx.currentTime;
      reverbSend.gain.setTargetAtTime(Math.max(0.05, Math.min(0.85, level)), now, Math.max(0.05, rampSec * 0.35));
    },

    setDelayWet(level: number, rampSec = 1.0) {
      if (disposed) return;
      const now = rawCtx.currentTime;
      delaySend.gain.setTargetAtTime(Math.max(0, Math.min(0.55, level)), now, Math.max(0.05, rampSec * 0.35));
    },

    setDelayTime(seconds: number, rampSec = 0.8) {
      if (disposed) return;
      const now = rawCtx.currentTime;
      const base = Math.max(0.18, Math.min(0.95, seconds));
      const tau = Math.max(0.05, rampSec * 0.35);
      delayL.delayTime.setTargetAtTime(base, now, tau);
      delayR.delayTime.setTargetAtTime(Math.min(1.4, base * 1.5), now, tau);
    },

    setStringsCutoff(hz: number, rampSec = 1.0) {
      if (disposed) return;
      const now = rawCtx.currentTime;
      stringsCutoff.frequency.setTargetAtTime(Math.max(240, Math.min(4800, hz)), now, Math.max(0.05, rampSec * 0.35));
    },

    playPiano(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.008, time);
      const dur = Math.max(0.18, duration);
      const freq = resolveNoteFreq(note, 293.66);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.24 * vel;

      const bodyOsc = rawCtx.createOscillator();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(freq, t0);

      const overOsc = rawCtx.createOscillator();
      overOsc.type = 'sine';
      overOsc.frequency.setValueAtTime(freq * 2, t0);
      overOsc.detune.setValueAtTime(2.2, t0);

      const overGain = rawCtx.createGain();
      overGain.gain.setValueAtTime(0.26, t0);

      const filter = rawCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 0.65;
      filter.frequency.setValueAtTime(Math.min(4200, 1450 + vel * 1500), t0);
      filter.frequency.exponentialRampToValueAtTime(420, t0 + Math.min(dur * 0.85, 2.2));

      const env = rawCtx.createGain();
      const attack = 0.018;
      const release = Math.min(2.1, Math.max(0.45, dur * 0.65));
      const relStart = t0 + Math.max(attack + 0.04, dur);
      const stopTime = relStart + release + 0.04;

      env.gain.setValueAtTime(0.0001, t0);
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
      bodyOsc.stop(stopTime + 0.02);
      overOsc.stop(stopTime + 0.02);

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
      const t0 = Math.max(rawCtx.currentTime + 0.008, time);
      const dur = Math.max(0.25, duration);
      const freq = resolveNoteFreq(note, 392);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.17 * vel;

      const osc = rawCtx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);

      const harmonic = rawCtx.createOscillator();
      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 3, t0);
      const harmGain = rawCtx.createGain();
      harmGain.gain.setValueAtTime(0.16, t0);

      const filter = rawCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 0.85;
      filter.frequency.setValueAtTime(Math.min(4800, 2600 + vel * 1200), t0);
      filter.frequency.exponentialRampToValueAtTime(520, t0 + Math.min(1.6, dur));

      const env = rawCtx.createGain();
      const attack = 0.012;
      const totalTail = Math.max(0.55, dur * 1.15);
      const stopTime = t0 + totalTail + 0.04;

      env.gain.setValueAtTime(0.0001, t0);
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
      osc.stop(stopTime + 0.02);
      harmonic.stop(stopTime + 0.02);
    },

    playStringsChord(notes: string[], duration: number, time: number, velocity: number) {
      if (disposed || notes.length === 0 || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.01, time);
      const dur = Math.max(0.45, duration);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const perVoicePeak = (0.145 * vel) / Math.sqrt(Math.max(1, notes.length));

      notes.forEach((n, idx) => {
        if (activeVoices >= MAX_ACTIVE_VOICES) return;
        const freq = resolveNoteFreq(n, 220);

        const oscA = rawCtx.createOscillator();
        oscA.type = 'sawtooth';
        oscA.frequency.setValueAtTime(freq, t0);
        oscA.detune.setValueAtTime(-7.5, t0);

        const oscB = rawCtx.createOscillator();
        oscB.type = 'sawtooth';
        oscB.frequency.setValueAtTime(freq, t0);
        oscB.detune.setValueAtTime(7.5, t0);

        const oscSub = rawCtx.createOscillator();
        oscSub.type = 'triangle';
        oscSub.frequency.setValueAtTime(idx === 0 ? freq * 0.5 : freq, t0);
        const subGain = rawCtx.createGain();
        subGain.gain.setValueAtTime(0.32, t0);

        const env = rawCtx.createGain();
        const attack = Math.min(0.45, dur * 0.35);
        const release = Math.min(1.9, Math.max(0.5, dur * 0.5));
        const relStart = t0 + Math.max(attack + 0.08, dur);
        const stopTime = relStart + release + 0.04;

        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(perVoicePeak, t0 + attack);
        env.gain.setValueAtTime(perVoicePeak * 0.88, relStart);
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
        oscA.stop(stopTime + 0.02);
        oscB.stop(stopTime + 0.02);
        oscSub.stop(stopTime + 0.02);
      });
    },

    playChoirChord(notes: string[], duration: number, time: number, velocity: number) {
      if (disposed || notes.length === 0 || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.01, time);
      const dur = Math.max(0.8, duration);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const perVoicePeak = (0.125 * vel) / Math.sqrt(Math.max(1, notes.length));

      notes.forEach((n, idx) => {
        if (activeVoices >= MAX_ACTIVE_VOICES) return;
        const freq = resolveNoteFreq(n, 293.66);

        const osc1 = rawCtx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(freq, t0);
        osc1.detune.setValueAtTime(-5, t0);

        const osc2 = rawCtx.createOscillator();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freq, t0);
        osc2.detune.setValueAtTime(5, t0);

        const formant = rawCtx.createBiquadFilter();
        formant.type = 'lowpass';
        formant.frequency.setValueAtTime(1150, t0);
        formant.Q.value = 1.4;

        const env = rawCtx.createGain();
        const attack = Math.min(0.95, dur * 0.4);
        const release = Math.min(2.4, Math.max(0.7, dur * 0.55));
        const relStart = t0 + Math.max(attack + 0.1, dur);
        const stopTime = relStart + release + 0.04;

        env.gain.setValueAtTime(0.0001, t0);
        env.gain.linearRampToValueAtTime(perVoicePeak, t0 + attack);
        env.gain.setValueAtTime(perVoicePeak * 0.85, relStart);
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
        osc1.stop(stopTime + 0.02);
        osc2.stop(stopTime + 0.02);
      });
    },

    playMusicBox(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.008, time);
      const dur = Math.max(0.25, duration);
      const freq = resolveNoteFreq(note, 587.33);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.14 * vel;

      const carrier = rawCtx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.setValueAtTime(freq, t0);

      const modulator = rawCtx.createOscillator();
      modulator.type = 'sine';
      modulator.frequency.setValueAtTime(freq * 3.01, t0);

      const modGain = rawCtx.createGain();
      modGain.gain.setValueAtTime(freq * 1.15 * vel, t0);
      modGain.gain.exponentialRampToValueAtTime(1, t0 + 0.28);

      const env = rawCtx.createGain();
      const attack = 0.011;
      const tail = Math.max(0.75, dur * 1.1);
      const stopTime = t0 + tail + 0.04;

      env.gain.setValueAtTime(0.0001, t0);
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
      carrier.stop(stopTime + 0.02);
      modulator.stop(stopTime + 0.02);
    },

    playSubBass(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.008, time);
      const dur = Math.max(0.3, duration);
      const freq = resolveNoteFreq(note, 73.42);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.24 * vel;

      const subOsc = rawCtx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(freq, t0);

      const warmOsc = rawCtx.createOscillator();
      warmOsc.type = 'triangle';
      warmOsc.frequency.setValueAtTime(freq * 2, t0);
      const warmGain = rawCtx.createGain();
      warmGain.gain.setValueAtTime(0.28, t0);

      const filter = rawCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(290, t0);
      filter.Q.value = 1.0;

      const env = rawCtx.createGain();
      const attack = 0.065;
      const release = Math.min(1.4, Math.max(0.35, dur * 0.45));
      const relStart = t0 + Math.max(attack + 0.06, dur);
      const stopTime = relStart + release + 0.04;

      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      env.gain.setValueAtTime(peak * 0.82, relStart);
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
      subOsc.stop(stopTime + 0.02);
      warmOsc.stop(stopTime + 0.02);
    },

    playBossOstinato(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.008, time);
      const dur = Math.max(0.14, duration);
      const freq = resolveNoteFreq(note, 146.83);
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.19 * vel;

      const osc = rawCtx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t0);

      const filter = rawCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(1050, t0);
      filter.frequency.exponentialRampToValueAtTime(310, t0 + dur);

      const env = rawCtx.createGain();
      const attack = 0.014;
      const release = Math.max(0.18, dur * 0.7);
      const stopTime = t0 + dur + release + 0.03;

      env.gain.setValueAtTime(0.0001, t0);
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
      osc.stop(stopTime + 0.02);
    },

    playTombDrum(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.008, time);
      const dur = Math.max(0.22, duration);
      const baseFreq = Math.max(36, Math.min(95, resolveNoteFreq(note, 45)));
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.34 * vel;

      const osc = rawCtx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * 2.8, t0);
      osc.frequency.exponentialRampToValueAtTime(baseFreq, t0 + 0.075);

      const env = rawCtx.createGain();
      const attack = 0.012;
      const tail = Math.min(0.85, dur);
      const stopTime = t0 + tail + 0.03;

      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + tail);
      env.gain.linearRampToValueAtTime(0, stopTime);

      osc.connect(env);
      env.connect(musicBus);
      env.connect(reverbSend);

      trackVoice(osc, [osc, env]);
      osc.start(t0);
      osc.stop(stopTime + 0.02);
    },

    playShimmerBell(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.008, time);
      const dur = Math.max(0.35, duration);
      const freq = resolveNoteFreq(note, 523.25);
      const vel = Math.max(0.06, Math.min(1, velocity));
      const peak = 0.055 * vel;

      const p1 = rawCtx.createOscillator();
      const p2 = rawCtx.createOscillator();
      p1.type = 'sine';
      p2.type = 'sine';
      p1.frequency.setValueAtTime(freq * 2.76, t0);
      p2.frequency.setValueAtTime(freq * 4.07, t0);

      const env = rawCtx.createGain();
      const attack = 0.014;
      const tail = Math.min(1.3, dur * 1.4);
      const stopTime = t0 + tail + 0.03;

      env.gain.setValueAtTime(0.0001, t0);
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
      p1.stop(stopTime + 0.02);
      p2.stop(stopTime + 0.02);
    },

    playSandBrush(duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.008, time);
      const dur = Math.max(0.08, Math.min(0.35, duration));
      const vel = Math.max(0.06, Math.min(1, velocity));
      const peak = 0.14 * vel;

      const src = rawCtx.createBufferSource();
      src.buffer = sandBuffer;

      const bp = rawCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1350, t0);
      bp.Q.value = 1.6;

      const env = rawCtx.createGain();
      const attack = 0.02;
      const stopTime = t0 + dur + 0.04;

      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      env.gain.linearRampToValueAtTime(0, stopTime);

      src.connect(bp);
      bp.connect(env);
      env.connect(musicBus);
      env.connect(reverbSend);

      trackVoice(src, [src, bp, env]);
      src.start(t0);
      src.stop(stopTime + 0.01);
    },

    playReedPulse(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.008, time);
      const dur = Math.max(0.16, duration);
      const freq = resolveNoteFreq(note, 138.59); // C#3 default
      const vel = Math.max(0.08, Math.min(1, velocity));
      const peak = 0.165 * vel;

      // Dual detuned sawtooth + sub-octave simulating circular-breathing baritone/bass sax multiphonics
      const oscA = rawCtx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(freq, t0);
      oscA.detune.setValueAtTime(-6, t0);

      const oscB = rawCtx.createOscillator();
      oscB.type = 'sawtooth';
      oscB.frequency.setValueAtTime(freq * 0.5, t0);
      oscB.detune.setValueAtTime(5, t0);

      const subGain = rawCtx.createGain();
      subGain.gain.setValueAtTime(0.48, t0);

      const formant = rawCtx.createBiquadFilter();
      formant.type = 'lowpass';
      formant.Q.value = 2.2;
      formant.frequency.setValueAtTime(340, t0);
      formant.frequency.linearRampToValueAtTime(940, t0 + Math.min(0.12, dur * 0.35));
      formant.frequency.exponentialRampToValueAtTime(280, t0 + dur);

      const env = rawCtx.createGain();
      const attack = 0.025;
      const release = Math.max(0.16, dur * 0.55);
      const relStart = t0 + Math.max(attack + 0.04, dur);
      const stopTime = relStart + release + 0.04;

      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      env.gain.setValueAtTime(peak * 0.85, relStart);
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
      oscA.stop(stopTime + 0.02);
      oscB.stop(stopTime + 0.02);
    },

    playTranscendentLead(note: string, duration: number, time: number, velocity: number) {
      if (disposed || activeVoices >= MAX_ACTIVE_VOICES) return;
      const t0 = Math.max(rawCtx.currentTime + 0.01, time);
      const dur = Math.max(0.5, duration);
      const freq = resolveNoteFreq(note, 1108.73); // C#6
      const vel = Math.max(0.06, Math.min(1, velocity));
      const peak = 0.085 * vel;

      const osc1 = rawCtx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, t0);

      const osc2 = rawCtx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq, t0);
      osc2.detune.setValueAtTime(4.5, t0);

      const lp = rawCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2800, t0);
      lp.Q.value = 1.2;

      const env = rawCtx.createGain();
      const attack = Math.min(0.28, dur * 0.25);
      const release = Math.min(1.8, dur * 0.65);
      const relStart = t0 + Math.max(attack + 0.08, dur);
      const stopTime = relStart + release + 0.04;

      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(peak, t0 + attack);
      env.gain.setValueAtTime(peak * 0.9, relStart);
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
      osc1.stop(stopTime + 0.02);
      osc2.stop(stopTime + 0.02);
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
