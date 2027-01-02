import { Note } from 'tonal';
import type { MusicMood } from '../types';
import {
  type BarHarmony,
  type MoodScoreProfile,
  buildBarHarmony,
  getMoodScoreProfile,
  humanizeVelocity,
} from './harmonyTheory';
import { type MusicInstrumentRack, createMusicInstrumentRack } from './instruments';

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createReverbBuffer(ctx: BaseAudioContext, duration: number, decay: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * duration));
  const fadeInSamples = Math.max(1, Math.floor(rate * 0.035));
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
      prev = prev * 0.4 + white * 0.6;
      data[i] = prev * env * 0.38;
    }
  }
  return buffer;
}

export function setupWindBed(ctx: BaseAudioContext, musicGain: GainNode): GainNode {
  const size = Math.max(1, Math.floor(ctx.sampleRate * 4));
  const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < size; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.025 * white) / 1.025;
    data[i] = last * 3.0;
  }
  // Equal-power crossfade at the loop seam so looping never clicks
  const xfade = Math.min(Math.floor(size * 0.25), Math.floor(ctx.sampleRate * 0.22));
  for (let i = 0; i < xfade; i++) {
    const t = i / xfade;
    const wHead = Math.sin(t * Math.PI * 0.5);
    const wTail = Math.cos(t * Math.PI * 0.5);
    const tailIdx = size - xfade + i;
    const headVal = data[i];
    const tailVal = data[tailIdx];
    data[i] = headVal * wHead + tailVal * wTail;
    data[tailIdx] = tailVal * wHead + headVal * wTail;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 260;
  filter.Q.value = 2.4;

  const windGain = ctx.createGain();
  windGain.gain.value = 0.06;

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.08;
  lfoGain.gain.value = 110;
  lfo.connect(lfoGain);
  lfoGain.connect(filter.frequency);
  lfo.start();

  noise.connect(filter);
  filter.connect(windGain);
  windGain.connect(musicGain);
  noise.start();
  return windGain;
}

export function setupDroneBed(
  ctx: BaseAudioContext,
  musicGain: GainNode
): { droneGain: GainNode; droneOscs: OscillatorNode[] } {
  const droneGain = ctx.createGain();
  droneGain.gain.value = 0.055;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 280;
  lp.connect(droneGain);
  droneGain.connect(musicGain);

  const freqs = [midiToFreq(38), midiToFreq(38) * 1.004, midiToFreq(45)];
  const droneOscs = freqs.map((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx === 2 ? 'triangle' : 'sawtooth';
    osc.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = idx === 2 ? 0.26 : 0.2;
    osc.connect(g);
    g.connect(lp);
    osc.start();
    return osc;
  });

  return { droneGain, droneOscs };
}

function smoothTarget(param: AudioParam, target: number, now: number, tau: number): void {
  if (typeof param.cancelAndHoldAtTime === 'function') {
    try {
      param.cancelAndHoldAtTime(now);
    } catch {
      // Ignore if parameter has no active automation
    }
  }
  param.setTargetAtTime(target, now, tau);
}

export function applyMoodMix(
  ctx: BaseAudioContext,
  mood: MusicMood,
  droneGain: GainNode,
  windGain: GainNode,
  droneOscs: OscillatorNode[]
): void {
  const now = ctx.currentTime;
  const profile = getMoodScoreProfile(mood);
  const retune = (midis: number[]) => {
    droneOscs.forEach((osc, i) => {
      const target = midiToFreq(midis[i] ?? 38) * (i === 1 ? 1.004 : 1);
      smoothTarget(osc.frequency, target, now, 1.1);
    });
  };

  smoothTarget(droneGain.gain, profile.droneLevel, now, 0.85);
  smoothTarget(windGain.gain, profile.windLevel, now, 0.85);
  retune(profile.droneMidis);
}

export function playPianoNote(
  ctx: BaseAudioContext,
  targetGain: GainNode,
  midi: number,
  vol: number,
  duration: number
): void {
  const now = ctx.currentTime;
  const t0 = now + 0.012;
  const freq = midiToFreq(midi);
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = 'triangle';
  osc.frequency.value = freq;
  osc.frequency.setValueAtTime(freq, t0);
  osc2.type = 'sine';
  osc2.frequency.value = freq * 2;
  osc2.frequency.setValueAtTime(freq * 2, t0);

  filter.type = 'lowpass';
  filter.frequency.value = 1150;
  filter.frequency.setValueAtTime(1150, t0);
  filter.frequency.exponentialRampToValueAtTime(320, t0 + duration);

  gain.gain.value = 0;
  gain.gain.setValueAtTime(0, now);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  gain.gain.linearRampToValueAtTime(0, t0 + duration + 0.04);

  const g2 = ctx.createGain();
  g2.gain.value = 0.2;

  osc.connect(filter);
  osc2.connect(g2);
  g2.connect(filter);
  filter.connect(gain);
  gain.connect(targetGain);

  osc.start(t0);
  osc2.start(t0);
  osc.stop(t0 + duration + 0.08);
  osc2.stop(t0 + duration + 0.08);
}

export function playMusicBoxNote(
  ctx: BaseAudioContext,
  targetGain: GainNode,
  midi: number,
  vol: number,
  duration: number
): void {
  const now = ctx.currentTime;
  const t0 = now + 0.012;
  const freq = midiToFreq(midi);
  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.value = freq;
  osc.frequency.setValueAtTime(freq, t0);
  overtone.type = 'sine';
  overtone.frequency.value = freq * 2.98;
  overtone.frequency.setValueAtTime(freq * 2.98, t0);

  const og = ctx.createGain();
  og.gain.value = 0.16;

  gain.gain.value = 0;
  gain.gain.setValueAtTime(0, now);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  gain.gain.linearRampToValueAtTime(0, t0 + duration + 0.035);

  osc.connect(gain);
  overtone.connect(og);
  og.connect(gain);
  gain.connect(targetGain);

  osc.start(t0);
  overtone.start(t0);
  osc.stop(t0 + duration + 0.07);
  overtone.stop(t0 + duration + 0.07);
}

export function playCelloPulse(
  ctx: BaseAudioContext,
  musicGain: GainNode,
  midi: number,
  vol: number,
  duration: number
): void {
  const now = ctx.currentTime;
  const t0 = now + 0.012;
  const freq = midiToFreq(midi);
  const osc = ctx.createOscillator();
  const lp = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sawtooth';
  osc.frequency.value = freq;
  osc.frequency.setValueAtTime(freq, t0);

  lp.type = 'lowpass';
  lp.frequency.value = 420;
  lp.frequency.setValueAtTime(420, t0);
  lp.frequency.exponentialRampToValueAtTime(160, t0 + duration);

  gain.gain.value = 0;
  gain.gain.setValueAtTime(0, now);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  gain.gain.linearRampToValueAtTime(0, t0 + duration + 0.035);

  osc.connect(lp);
  lp.connect(gain);
  gain.connect(musicGain);

  osc.start(t0);
  osc.stop(t0 + duration + 0.07);
}

/** Dual-pitch hollow wood log-drum (teponaztli) for Mesoamerican ant-city percussion. */
export function playWoodDrumNote(
  ctx: BaseAudioContext,
  targetGain: GainNode,
  midi: number,
  vol: number
): void {
  const now = ctx.currentTime;
  const t0 = now + 0.01;
  const freq = midiToFreq(midi);
  const osc = ctx.createOscillator();
  const bp = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq * 1.18, t0);
  osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.045);
  bp.type = 'bandpass';
  bp.frequency.value = freq * 2.1;
  bp.Q.value = 3.2;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
  osc.connect(bp);
  bp.connect(gain);
  gain.connect(targetGain);
  osc.start(t0);
  osc.stop(t0 + 0.26);
}

/** Airy clay ocarina lead voice used in Act 2 subterranean caves and Mesoamerican city. */
export function playOcarinaNote(
  ctx: BaseAudioContext,
  targetGain: GainNode,
  midi: number,
  vol: number,
  duration: number
): void {
  const now = ctx.currentTime;
  const t0 = now + 0.012;
  const freq = midiToFreq(midi);
  const osc = ctx.createOscillator();
  const lp = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq * 0.992, t0);
  osc.frequency.linearRampToValueAtTime(freq, t0 + 0.04);
  lp.type = 'lowpass';
  lp.frequency.value = freq * 2.6;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(lp);
  lp.connect(gain);
  gain.connect(targetGain);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export function tickAtmosphericMusic(
  ctx: BaseAudioContext,
  musicGain: GainNode,
  mood: MusicMood,
  step: number,
  bossPhase: 1 | 2
): void {
  if (mood === 'silence') return;
  if (mood === 'town') {
    const motif = [67, null, 62, 65, null, 67, 70, null, 69, null, 67, 62, 60, null, null, null];
    const bass = [55, null, null, null, 48, null, null, null, 51, null, null, null, 50, null, null, null];
    const n = motif[step % motif.length];
    const b = bass[step % bass.length];
    if (n !== null) playPianoNote(ctx, musicGain, n, 0.14, 3.0);
    if (b !== null) playPianoNote(ctx, musicGain, b, 0.11, 3.8);
    if (step % 8 === 4) playMusicBoxNote(ctx, musicGain, 79, 0.055, 3.2);
  } else if (mood === 'title' || mood === 'desert') {
    const motif = [62, null, 69, 65, null, 64, null, 62, 60, null, 67, null, 65, null, 64, null];
    const bass = [50, null, null, null, 46, null, null, null, 48, null, null, null, 45, null, null, null];
    const n = motif[step % motif.length];
    const b = bass[step % bass.length];
    if (n !== null) playPianoNote(ctx, musicGain, n, 0.18, 2.8);
    if (b !== null) playPianoNote(ctx, musicGain, b, 0.14, 3.8);
    if (step % 11 === 4) playMusicBoxNote(ctx, musicGain, 81, 0.06, 3.2);
    if (step % 17 === 7) playMusicBoxNote(ctx, musicGain, 77, 0.05, 3.0);
  } else if (mood === 'depths') {
    const motif = [57, null, null, 60, null, 62, null, null, 55, null, null, 58, null, 57, null, null];
    const n = motif[step % motif.length];
    if (n !== null) playPianoNote(ctx, musicGain, n, 0.15, 3.6);
    if (step % 8 === 2) playMusicBoxNote(ctx, musicGain, 76, 0.05, 3.8);
  } else if (mood === 'sanctuary' || mood === 'victory' || mood === 'observatory') {
    const motif =
      mood === 'observatory'
        ? [66, 73, 78, null, 77, 73, 70, null, 66, 71, 78, null, 75, 73, 68, null]
        : [62, 69, 74, null, 73, 69, 66, null, 62, 67, 74, null, 71, 69, 64, null];
    const n = motif[step % motif.length];
    if (n !== null) playPianoNote(ctx, musicGain, n, 0.17, 3.4);
    if (step % 4 === 0) playMusicBoxNote(ctx, musicGain, (mood === 'observatory' ? 85 : 81) + (step % 8 === 0 ? 5 : 0), 0.07, 2.9);
  } else if (mood === 'fungal') {
    // Reborn-inspired C# ascending ritual ostinato
    const motif = [61, 64, 68, 73, 68, 65, 61, 68, 61, 65, 68, 73, 76, 73, 68, 65];
    const idx = step % motif.length;
    playCelloPulse(ctx, musicGain, 37, 0.14, 0.42);
    playPianoNote(ctx, musicGain, motif[idx], 0.15, 1.4);
    if (idx % 8 === 0) playMusicBoxNote(ctx, musicGain, 85, 0.08, 2.8);
  } else if (mood === 'dome') {
    // Unsettling Reborn-inspired C# minor-second/tritone circular-breathing figure
    const motif = [61, 62, null, 67, null, 62, 61, null, 67, 68, null, 62, 61, null, null, 67];
    const idx = step % motif.length;
    playCelloPulse(ctx, musicGain, step % 4 === 2 ? 38 : 37, 0.16, 0.56);
    if (motif[idx] !== null) {
      playPianoNote(ctx, musicGain, motif[idx] as number, 0.12, 2.6);
    }
    if (step % 8 === 0) {
      playMusicBoxNote(ctx, musicGain, step % 16 === 0 ? 85 : 86, 0.065, 3.8);
    }
  } else if (mood === 'boss') {
    const waltz = [74, 77, 76, 73, 74, 69, 70, 74, 72, 69, 67, 69];
    const cello = [50, 50, 53, 46, 46, 50, 43, 43, 46, 45, 45, 49];
    const idx = step % 12;
    playMusicBoxNote(ctx, musicGain, waltz[idx], bossPhase === 2 ? 0.14 : 0.11, 1.4);
    playCelloPulse(ctx, musicGain, cello[idx], bossPhase === 2 ? 0.17 : 0.12, 0.45);
    if (bossPhase === 2 && idx % 3 === 0) {
      playPianoNote(ctx, musicGain, waltz[idx] - 12, 0.16, 1.2);
    }
  } else if (mood === 'tower' || mood === 'towerBoss') {
    const isFight = mood === 'towerBoss';
    // Act 1.5: the hymn's own figures…
    const motif = isFight
      ? [72, 75, 79, 78, 79, 75, 74, 72, 75, 79, 78, 75]
      : [64, null, 71, 76, null, 75, 71, null, 65, 67, 71, null];
    const bass = isFight ? [36, 36, 43, 36, 44, 43, 36, 41, 36, 43, 47, 36] : [40, null, null, 40, null, null, 41, null, null, 47, null, null];
    const idx = step % motif.length;
    const n = motif[idx];
    const b = bass[idx];
    if (n !== null) playMusicBoxNote(ctx, musicGain, n, isFight ? (bossPhase === 2 ? 0.16 : 0.13) : 0.11, isFight ? 1.5 : 3.2);
    if (b !== null) playCelloPulse(ctx, musicGain, b, isFight ? 0.18 : 0.12, isFight ? 0.38 : 1.1);
    // …and beneath them, the fungal zones' ascending ritual figure transposed into
    // the spire's mode — the white bloom's melody has entered La Atalaya.
    const quote = FUNGAL_QUOTE[mood];
    const q = quote[step % quote.length];
    if (step % 2 === 1 || (isFight && bossPhase === 2)) {
      playCelloPulse(ctx, musicGain, q, 0.09, 0.5);
    }
  } else if (mood === 'moonCommune' || mood === 'moonStrings') {
    // Lunar nocturne / Lucybell-inspired A-minor nocturnal post-punk groove
    const motif =
      mood === 'moonStrings'
        ? [76, null, 72, null, 69, null, null, 72, 76, null, 77, 76, 72, null, null, null]
        : [77, null, null, 81, null, 84, null, 88, null, 89, null, null, 88, null, 84, null];
    const idx = step % motif.length;
    if (motif[idx] !== null) playMusicBoxNote(ctx, musicGain, motif[idx] as number, 0.1, 3.2);
    if (mood === 'moonStrings') {
      if (idx % 2 === 0) playCelloPulse(ctx, musicGain, idx >= 8 ? 43 : 45, 0.11, 0.32);
    } else if (idx % 6 === 0) {
      playPianoNote(ctx, musicGain, idx === 0 ? 41 : 36, 0.1, 3.4);
    }
  } else if (mood === 'moonChoirBoss') {
    // E–D–A riff under the hummed lullaby (same roots as CHOIR_LULLABY's bars)
    const idx = step % 16;
    const bar = Math.floor(step / 16);
    const roots = [40, 40, 45, 45, 45, 41, 36, 40];
    const b = idx === 14 ? roots[bar % 8] + 7 : idx === 15 ? roots[bar % 8] + 12 : roots[bar % 8];
    const named = CHOIR_LULLABY[((bar % 8) * 16 + idx) % CHOIR_LULLABY.length];
    const n = named ? Note.midi(named) : null;
    if (n !== null) playMusicBoxNote(ctx, musicGain, n, bossPhase === 2 ? 0.15 : 0.12, 1.3);
    if (bossPhase === 2 || idx % 2 === 0) playCelloPulse(ctx, musicGain, b, bossPhase === 2 ? 0.17 : 0.13, 0.28);
    if (idx % 4 === 0) playWoodDrumNote(ctx, musicGain, 45, 0.14);
    if (idx === 4 || idx === 12) playWoodDrumNote(ctx, musicGain, 57, 0.1);
  } else if (mood === 'sovereignBoss') {
    // Reborn-voiced court: the fungal zones' ascending figure in C#, and a bell from the spire
    const fig = SOVEREIGN_FIGURE[step % SOVEREIGN_FIGURE.length];
    const accent = step % 3 === 0;
    playCelloPulse(ctx, musicGain, fig, accent ? 0.16 : 0.1, accent ? 0.5 : 0.34);
    if (step % 6 === 0) playMusicBoxNote(ctx, musicGain, 85, accent ? 0.06 : 0.04, 2.6);
  } else if (mood === 'crimsonCaves') {
    // Deep echoing Hungarian-minor cavern tension with low wood-drum pulse & clay ocarina echoes
    const motif = [62, null, 65, 68, null, 69, null, 68, 62, null, 69, 70, 68, null, 65, null];
    const idx = step % motif.length;
    const n = motif[idx];
    if (n !== null) playOcarinaNote(ctx, musicGain, n, 0.14, 1.8);
    if (idx % 4 === 0) playCelloPulse(ctx, musicGain, idx === 8 ? 41 : 38, 0.15, 0.85);
    if (idx === 0 || idx === 6 || idx === 12) playWoodDrumNote(ctx, musicGain, idx === 6 ? 50 : 45, 0.12);
  } else if (mood === 'cenote') {
    // Spacious glassy Lydian water-temple droplets
    const motif = [60, null, null, 67, 71, null, null, 74, null, 71, null, 67, 64, null, null, null];
    const idx = step % motif.length;
    const n = motif[idx];
    if (n !== null) playMusicBoxNote(ctx, musicGain, n + 12, 0.11, 3.8);
    if (idx % 4 === 0) playPianoNote(ctx, musicGain, idx === 8 ? 55 : 48, 0.12, 4.2);
    if (idx % 8 === 4) playOcarinaNote(ctx, musicGain, 72, 0.08, 3.2);
  } else if (mood === 'antCity') {
    // Distinct Mesoamerican Dorian clay ocarina & dual-pitch teponaztli log-drum 12/8 groove
    const motif = [69, null, 72, 74, 76, null, 74, 72, 69, 74, 76, null];
    const drum = [50, null, 57, 50, null, 55, 57, null, 50, null, 57, 55];
    const idx = step % 12;
    const n = motif[idx];
    const d = drum[idx];
    if (n !== null) playOcarinaNote(ctx, musicGain, n, 0.15, 0.95);
    if (d !== null) playWoodDrumNote(ctx, musicGain, d, 0.16);
    if (idx % 6 === 0) playCelloPulse(ctx, musicGain, idx === 0 ? 45 : 50, 0.1, 0.55);
  } else if (mood === 'cenoteParkour') {
    const motif = [60, 64, 67, 71, 74, 71, 67, 64, 62, 66, 69, 74, 71, 69, 66, 62];
    const idx = step % 16;
    playMusicBoxNote(ctx, musicGain, motif[idx] + 12, 0.1, 1.4);
    if (idx % 4 === 0) playWoodDrumNote(ctx, musicGain, 48, 0.12);
  } else if (mood === 'bambooForest') {
    const motif = [62, null, 66, null, 69, null, 66, 64, 62, null, null, 69, 71, null, 69, null];
    const idx = step % 16;
    const n = motif[idx];
    if (n !== null) playOcarinaNote(ctx, musicGain, n, 0.11, 2.2);
    if (idx % 8 === 0) playWoodDrumNote(ctx, musicGain, 57, 0.08);
  } else if (mood === 'bambooCity') {
    const motif = [67, 69, 71, null, 74, 71, 69, 67, 69, 71, 74, null, 76, 74, 71, null];
    const idx = step % 16;
    const n = motif[idx];
    if (n !== null) playMusicBoxNote(ctx, musicGain, n, 0.11, 1.5);
    if (idx % 4 === 0) playWoodDrumNote(ctx, musicGain, idx % 8 === 0 ? 50 : 57, 0.11);
  } else if (mood === 'beetleBoss') {
    const motif = [62, 63, 69, 67, 62, 69, 72, 69, 67, 63, 62, 69, 67, 63, 62, null];
    const idx = step % 16;
    const n = motif[idx];
    if (n !== null) playMusicBoxNote(ctx, musicGain, n, bossPhase === 2 ? 0.14 : 0.11, 0.9);
    if (idx % 2 === 0) playWoodDrumNote(ctx, musicGain, idx % 4 === 0 ? 45 : 52, bossPhase === 2 ? 0.16 : 0.13);
  } else if (mood === 'mistFleaBoss') {
    // Fierce C# harmonic minor motif for the fallback Web Audio pulse
    const motif = [61, 68, 72, 68, 73, 72, 68, 66, 68, 72, 73, 76, 73, 72, 68, 61];
    const idx = step % 16;
    const n = motif[idx];
    if (n !== null) playMusicBoxNote(ctx, musicGain, n, bossPhase === 2 ? 0.16 : 0.13, 0.78);
    if (idx % 2 === 0) playWoodDrumNote(ctx, musicGain, idx % 4 === 0 ? 43 : 49, bossPhase === 2 ? 0.18 : 0.15);
  }
}

/**
 * El Coro de Plata — the lullaby, scored as an original song in A minor over an E–D–A rock riff
 * (the harmonic vocabulary of Lucybell's "Viajar": a driving A-tonic riff whose bridge turns minor).
 * Eight bars of eighth notes, 16 per bar, one chord per bar: E5 D5 A5 A5 | Am F C E.
 * Every bar opens with a rest: the gap the choir's attacks fall into. Bars 1–4 are the half the
 * fever collected (the voices); bars 5–8 the half nobody sang. It ends on the leading tone and
 * never resolves: a lullaby a medias.
 */
export const CHOIR_LULLABY: (string | null)[] = [
  // bar 1 (E)
  null, null, null, null, 'A4', null, 'C5', null, 'B4', null, null, null, null, null, null, null,
  // bar 2 (D)
  null, null, null, null, 'G4', null, 'B4', null, 'A4', null, null, null, null, null, null, null,
  // bar 3 (A) — the motif the whole act hums
  null, null, null, null, 'E5', null, 'C5', null, 'A4', null, null, null, null, null, null, null,
  // bar 4 (A) — hangs on the second degree
  null, null, null, null, 'D5', null, 'C5', null, 'B4', null, null, null, null, null, null, null,
  // bar 5 (Am)
  null, null, null, null, 'C5', null, 'B4', null, 'A4', null, null, null, 'E4', null, null, null,
  // bar 6 (F)
  null, null, null, null, 'F4', null, 'A4', null, 'C5', null, null, null, 'A4', null, null, null,
  // bar 7 (C)
  null, null, null, null, 'G4', null, 'E4', null, 'G4', null, 'B4', null, 'C5', null, null, null,
  // bar 8 (E) — G#: the alarm colour; it refuses to close
  null, null, null, null, 'B4', null, 'G#4', null, 'E4', null, null, null, null, null, null, null,
];
/**
 * The fungal zones' ascending ostinato (C#–E–G#–C# with its mode-mixture third),
 * transposed into La Atalaya's modes: E phrygian for the hymn, C harmonic minor for the boss.
 * Offsets from the root: 0, 3, 7, 12, 7, 4, 0, 7, 0, 4, 7, 12, 15, 12, 7, 4.
 */
export const FUNGAL_QUOTE: Record<'tower' | 'towerBoss', number[]> = {
  tower: [52, 55, 59, 64, 59, 56, 52, 59, 52, 56, 59, 64, 67, 64, 59, 56],
  towerBoss: [48, 51, 55, 60, 55, 52, 48, 55, 48, 52, 55, 60, 63, 60, 55, 52],
};

/**
 * The court's ostinato: the Distant Star's own ascending figure (the fungal zones' C#–E–G#–C#
 * "coronation" rise with its mode-mixture third), an octave down where a bow can grind it.
 */
export const SOVEREIGN_FIGURE: number[] = [37, 40, 44, 49, 44, 41, 37, 44, 37, 41, 44, 49, 52, 49, 44, 41];

function pickScaleNote(scalePool: string[], degree: number): string {
  const octLen = Math.max(1, Math.floor(scalePool.length / 2));
  if (degree < 0) {
    const base = scalePool[0] ?? 'D4';
    const midi = Note.midi(base) ?? 62;
    return Note.fromMidi(midi + degree * 2) || base;
  }
  if (degree < scalePool.length) {
    return scalePool[degree];
  }
  const wrapped = scalePool[degree % octLen] ?? 'D4';
  const midi = Note.midi(wrapped) ?? 62;
  return Note.fromMidi(midi + 12) || wrapped;
}

/** One scheduled step, kept so gameplay can read the beat from the audio clock. */
interface TransportEntry {
  time: number;
  stepSec: number;
  barPos: number;
  bar: number;
}

/** Live musical position for rhythm-synced gameplay (see SoundEngine.getMusicBeat). */
export interface MusicBeatClock {
  stepSec: number;
  beatSec: number;
  stepsPerBar: number;
  stepInBarFloat: number;
  barFloat: number;
  bpm: number;
}

/**
 * Sample-accurate adaptive soundtrack director using a native Web Audio
 * hardware-clock lookahead scheduler driving Tonal modal harmony, Euclidean
 * rhythms, bowed strings, felt piano, music-box, choir, and optional smplr sheen.
 */
export class AtmosphericMusicDirector {
  private rawCtx: BaseAudioContext;
  private rack: MusicInstrumentRack;
  private mood: MusicMood = 'title';
  private bossPhase: 1 | 2 = 1;
  /** El Coro de Plata: master cables snapped so far (0..4); each adds a layer to the score */
  private bossStrain = 0;
  private profile: MoodScoreProfile = getMoodScoreProfile('title');
  private currentBpm = 64;
  private targetBpm = 64;
  private barIndex = 0;
  private stepInBar = 0;
  private harpCursor = 0;
  private prevVoicing: string[] | undefined;
  private currentHarmony: BarHarmony;
  private schedulerTimer: number | null = null;
  private nextStepTime = 0;
  /** Recently scheduled steps, for the sample-clock beat readers (getMusicBeat) */
  private transport: TransportEntry[] = [];
  private isMuted: () => boolean;
  private disposed = false;

  constructor(
    rawCtx: BaseAudioContext,
    musicGain: GainNode,
    isMuted: () => boolean
  ) {
    this.rawCtx = rawCtx;
    this.isMuted = isMuted;
    this.rack = createMusicInstrumentRack(rawCtx, musicGain);
    this.currentHarmony = buildBarHarmony(this.profile, 0);
  }

  public start(): void {
    if (this.disposed || this.schedulerTimer !== null) return;
    this.nextStepTime = this.rawCtx.currentTime + 0.05;
    this.pumpLookahead();
    if (typeof window !== 'undefined') {
      this.schedulerTimer = window.setInterval(() => {
        if (!this.disposed) {
          this.pumpLookahead();
        }
      }, 25);
    }
  }

  /**
   * Immediately schedules upcoming steps (useful right after AudioContext.resume resolves).
   */
  public nudge(): void {
    if (this.disposed) return;
    this.pumpLookahead();
  }

  /**
   * Live transport, read from the audio hardware clock (never from frame deltas, so it cannot
   * drift from what is actually heard). `stepInBarFloat` runs 0..stepsPerBar inside the bar that
   * is sounding right now. Null before the first step or once disposed.
   */
  public getMusicBeat(): MusicBeatClock | null {
    if (this.disposed || this.rawCtx.state !== 'running' || this.transport.length === 0) return null;
    const now = this.rawCtx.currentTime;
    let idx = this.transport.length - 1;
    while (idx > 0 && this.transport[idx].time > now) idx -= 1;
    const cur = this.transport[idx];
    if (cur.time > now) return null;
    const stepsPerBar = this.profile.stepsPerBar;
    // A stalled tab can leave the log far behind: never extrapolate past one bar
    const elapsedSteps = Math.min((now - cur.time) / cur.stepSec, stepsPerBar);
    const barSteps = cur.bar * stepsPerBar + cur.barPos + Math.max(0, elapsedSteps);
    return {
      stepSec: cur.stepSec,
      beatSec: cur.stepSec * 2,
      stepsPerBar,
      stepInBarFloat: barSteps % stepsPerBar,
      barFloat: barSteps / stepsPerBar,
      bpm: 30 / cur.stepSec,
    };
  }

  /**
   * Deterministic offline rendering helper: schedules every step from startTime..endTime.
   */
  public renderOfflineWindow(startTime: number, endTime: number): void {
    if (this.disposed) return;
    let cursor = Math.max(0.02, startTime);
    while (cursor < endTime) {
      this.currentBpm += (this.targetBpm - this.currentBpm) * 0.18;
      const stepSec = 60 / this.currentBpm / 2;
      this.scheduleSingleStep(cursor, stepSec);
      cursor += stepSec;
    }
  }

  public setMood(mood: MusicMood, force = false): void {
    if (this.disposed) return;
    const moodChanged = this.mood !== mood;
    if (!moodChanged && !force) return;

    this.mood = mood;
    this.profile = getMoodScoreProfile(mood);

    this.targetBpm =
      (mood === 'boss' ||
        mood === 'towerBoss' ||
        mood === 'beetleBoss' ||
        mood === 'mistFleaBoss' ||
        mood === 'moonChoirBoss' ||
        mood === 'sovereignBoss') &&
      this.bossPhase === 2 &&
      this.profile.bpmPhase2
        ? this.profile.bpmPhase2
        : this.profile.bpm;

    if (moodChanged && this.stepInBar === 0 && this.barIndex === 0) {
      this.currentBpm = this.targetBpm;
    }

    this.rack.setReverbWet(this.profile.reverbWet, 1.2);
    this.rack.setDelayWet(this.profile.delayWet, 1.2);
    const dottedEighthSec = Math.min(0.85, Math.max(0.24, (60 / this.targetBpm) * 0.75));
    this.rack.setDelayTime(dottedEighthSec, 0.9);

    const stringsCutoff =
      mood === 'silence'
        ? 220
        : mood === 'boss' ||
            mood === 'towerBoss' ||
            mood === 'beetleBoss' ||
            mood === 'mistFleaBoss' ||
            mood === 'moonChoirBoss' ||
            mood === 'sovereignBoss'
          ? this.bossPhase === 2
            ? 2080
            : 1460
          : mood === 'depths'
            ? 700
            : mood === 'town' || mood === 'bambooCity'
              ? 1380
              : mood === 'sanctuary' || mood === 'victory' || mood === 'observatory' || mood === 'tower'
                ? 1560
                : mood === 'fungal'
                  ? 1680
                  : mood === 'cenote' || mood === 'cenoteParkour'
                    ? 1680
                    : mood === 'bambooForest'
                      ? 1520
                      : mood === 'antCity'
                        ? 1420
                        : mood === 'moonCommune' || mood === 'moonStrings'
                          ? 1780
                          : mood === 'dome' || mood === 'crimsonCaves'
                            ? 1120
                            : 1020;
    this.rack.setStringsCutoff(stringsCutoff, 1.0);

    if (moodChanged) {
      this.stepInBar = 0;
      this.barIndex = 0;
      this.prevVoicing = undefined;
      this.currentHarmony = buildBarHarmony(this.profile, 0);
    }
  }

  public setBossPhase(phase: 1 | 2): void {
    if (this.bossPhase === phase) return;
    this.bossPhase = phase;
    if (
      this.mood === 'boss' ||
      this.mood === 'towerBoss' ||
      this.mood === 'beetleBoss' ||
      this.mood === 'mistFleaBoss' ||
      this.mood === 'moonChoirBoss' ||
      this.mood === 'sovereignBoss'
    ) {
      this.setMood(this.mood, true);
    }
  }

  public setBossStrain(strain: number): void {
    this.bossStrain = Math.max(0, Math.min(4, Math.round(strain)));
  }

  public playDiscoveryChord(): void {
    if (this.disposed || this.isMuted() || this.rawCtx.state !== 'running') return;
    const now = this.rawCtx.currentTime + 0.02;
    const notes = ['D4', 'A4', 'E5', 'F#5', 'A5'];
    notes.forEach((n, idx) => {
      const t = now + idx * 0.11;
      this.rack.playMusicBox(n, 1.5, t, 0.65);
      this.rack.playHarp(n, 1.4, t + 0.015, 0.56);
    });
    this.rack.playChoirChord(['D4', 'A4', 'E5'], 2.4, now, 0.6);
  }

  public playTabletChime(): void {
    if (this.disposed || this.isMuted() || this.rawCtx.state !== 'running') return;
    const now = this.rawCtx.currentTime + 0.02;
    this.rack.playPiano('D4', 1.4, now, 0.68);
    this.rack.playPiano('A4', 1.4, now + 0.12, 0.58);
    this.rack.playHarp('E5', 1.3, now + 0.24, 0.5);
  }

  /** Plays the haunting 3-note Act 2 lullaby motif; each collected echo reveals one more note. */
  public playLullabyMotif(noteCount = 3): void {
    if (this.disposed || this.isMuted() || this.rawCtx.state !== 'running') return;
    const now = this.rawCtx.currentTime + 0.02;
    // The nana's motif in A minor, the Coro's key: E5 → C5 → A4 (each echo reveals one note)
    const notes = ['E5', 'C5', 'A4'];
    const count = Math.max(1, Math.min(3, Math.floor(noteCount)));
    for (let i = 0; i < count; i++) {
      const t = now + i * 0.46;
      this.rack.playMusicBox(notes[i], 2.2, t, 0.56);
      this.rack.playShimmerBell(notes[i], 1.8, t + 0.02, 0.32);
      this.rack.playHum(notes[i], 0.44, t, 0.42, 0.1);
    }
    if (count >= 3) {
      this.rack.playChoirChord(['A4', 'C5', 'E5'], 2.6, now + 0.92, 0.48);
    }
  }

  private pumpLookahead(): void {
    if (this.rawCtx.state !== 'running') return;

    const now = this.rawCtx.currentTime;
    // Snap cleanly forward if tab lost focus or resumed after suspension without burst catch-up
    if (this.nextStepTime < now + 0.022) {
      this.nextStepTime = now + 0.045;
    }

    const lookaheadHorizon = now + 0.30;
    let stepsScheduled = 0;
    while (this.nextStepTime < lookaheadHorizon && stepsScheduled < 4) {
      this.currentBpm += (this.targetBpm - this.currentBpm) * 0.18;
      const stepSec = 60 / this.currentBpm / 2;

      try {
        this.scheduleSingleStep(this.nextStepTime, stepSec);
      } catch (err) {
        console.warn('[AtmosphericMusicDirector] Step scheduling recovered:', err);
      }
      this.nextStepTime += stepSec;
      stepsScheduled += 1;
    }
  }

  private scheduleSingleStep(time: number, stepSec: number): void {
    const profile = this.profile;
    const step = this.stepInBar;
    const bar = this.barIndex;
    this.transport.push({ time, stepSec, barPos: step, bar });
    if (this.transport.length > 24) this.transport.splice(0, this.transport.length - 24);

    if (step === 0) {
      this.currentHarmony = buildBarHarmony(profile, bar, this.prevVoicing);
      this.prevVoicing = this.currentHarmony.padVoicing;
    }

    if (!this.isMuted()) {
      this.triggerStepInstruments(time, stepSec, profile, step, bar);
    }

    this.stepInBar += 1;
    if (this.stepInBar >= profile.stepsPerBar) {
      this.stepInBar = 0;
      this.barIndex += 1;
    }
  }

  private triggerStepInstruments(
    time: number,
    stepSec: number,
    profile: MoodScoreProfile,
    step: number,
    bar: number
  ): void {
    if (this.mood === 'silence') return;
    const harmony = this.currentHarmony;
    const isBoss =
      this.mood === 'boss' ||
      this.mood === 'towerBoss' ||
      this.mood === 'beetleBoss' ||
      this.mood === 'mistFleaBoss' ||
      this.mood === 'moonChoirBoss' ||
      this.mood === 'sovereignBoss';
    const isPhase2 = isBoss && this.bossPhase === 2;
    const sectionB = Math.floor(bar / 4) % 2 === 1;
    const barDurSec = stepSec * profile.stepsPerBar * 0.92;
    if (this.mood === 'moonChoirBoss') {
      // El Coro de Plata has its own score: a power trio with keyboards playing the lullaby
      this.triggerChoirStep(time, stepSec, step, bar, isPhase2, sectionB);
      return;
    }
    if (this.mood === 'sovereignBoss') {
      // The court has its own score: the Distant Star's voice under a choir chanting in threes
      this.triggerSovereignStep(time, stepSec, step, bar, isPhase2, sectionB);
      return;
    }

    // 1. Bar-level Harmonic Anchors: Sub-Bass, Bowed Cello Strings, Ethereal Choir
    if (step === 0) {
      const bassDur = isBoss ? stepSec * 5.5 : barDurSec * 0.85;
      this.rack.playSubBass(
        harmony.bassNote,
        bassDur,
        time,
        humanizeVelocity(isBoss ? 0.78 : 0.66, step, bar, 0.08)
      );

      const playStringsThisBar = this.mood !== 'desert' || bar % 2 === 0;
      if (playStringsThisBar) {
        const stringNotes = harmony.padVoicing.slice(0, 3);
        this.rack.playStringsChord(
          stringNotes,
          isBoss ? stepSec * 6.0 : barDurSec * 0.9,
          time,
          humanizeVelocity(isPhase2 ? 0.76 : 0.64, step, bar, 0.08)
        );
      }

      if (
        (this.mood === 'title' ||
          this.mood === 'town' ||
          this.mood === 'sanctuary' ||
          this.mood === 'observatory' ||
          this.mood === 'tower' ||
          this.mood === 'towerBoss' ||
          this.mood === 'fungal' ||
          this.mood === 'dome' ||
          this.mood === 'cenote' ||
          this.mood === 'cenoteParkour' ||
          this.mood === 'bambooForest' ||
          this.mood === 'antCity' ||
          this.mood === 'moonCommune' ||
          this.mood === 'moonStrings' ||
          this.mood === 'victory' ||
          this.mood === 'depths') &&
        (bar % 2 === 0 ||
          (this.mood === 'fungal' && sectionB) ||
          this.mood === 'dome' ||
          this.mood === 'cenote' ||
          this.mood === 'cenoteParkour' ||
          this.mood === 'tower' ||
          this.mood === 'towerBoss')
      ) {
        const choirVoicing = harmony.padVoicing.slice(1, 4);
        this.rack.playChoirChord(
          choirVoicing,
          barDurSec * 1.35,
          time,
          humanizeVelocity(
            this.mood === 'sanctuary' ||
              this.mood === 'observatory' ||
              this.mood === 'tower' ||
              this.mood === 'towerBoss' ||
              this.mood === 'fungal' ||
              this.mood === 'victory'
              ? 0.72
              : 0.56,
            step,
            bar,
            0.06
          )
        );
      }
    }

    // Secondary bass movement on mid-bar in Sanctuary, Observatory, Fungal, and Victory
    if (
      (this.mood === 'sanctuary' ||
        this.mood === 'observatory' ||
        this.mood === 'fungal' ||
        this.mood === 'victory') &&
      step === Math.floor(profile.stepsPerBar / 2)
    ) {
      const fifth = Note.transpose(harmony.bassNote, '5P');
      if (fifth) {
        this.rack.playSubBass(fifth, stepSec * 4.0, time, 0.54);
      }
    }

    // Matsuri bass walk: the festival street and the cascade run move their bass mid-bar
    // (octave on the half-bar, fifth on the last beat) instead of one root per bar.
    if ((this.mood === 'bambooCity' || this.mood === 'cenoteParkour') && (step === 8 || step === 12)) {
      const walk = step === 8 ? Note.transpose(harmony.bassNote, '8P') : Note.transpose(harmony.bassNote, '5P');
      if (walk) {
        this.rack.playSubBass(walk, stepSec * 3.2, time, humanizeVelocity(0.52, step, bar, 0.06));
      }
    }

    // 2. Boss Cello Staccato Ostinato OR Fierce Koto/Shamisen Ostinato for Kurokabu!
    if (isBoss && step % 2 === 0) {
      const ostinatoPool = harmony.padVoicing;
      const cellNote =
        step % 6 === 0
          ? harmony.bassNote
          : ostinatoPool[step % ostinatoPool.length] ?? harmony.bassNote;
      const lowerCell = Note.transpose(cellNote, step % 6 === 0 ? '1P' : '-8P') || cellNote;
      if (this.mood === 'beetleBoss') {
        this.rack.playKoto(
          lowerCell,
          stepSec * 0.72,
          time,
          humanizeVelocity(isPhase2 ? 0.88 : 0.76, step, bar, 0.08)
        );
      } else if (this.mood === 'mistFleaBoss') {
        // Dual-layer fierce ostinato: bowed contrabass pulse + razor-sharp guzheng/koto edge!
        this.rack.playBossOstinato(
          lowerCell,
          stepSec * 0.78,
          time,
          humanizeVelocity(isPhase2 ? 0.9 : 0.78, step, bar, 0.08)
        );
        this.rack.playKoto(
          Note.transpose(lowerCell, '8P') || lowerCell,
          stepSec * 0.56,
          time + stepSec * 0.25,
          humanizeVelocity(isPhase2 ? 0.84 : 0.7, step, bar, 0.09)
        );
      } else {
        this.rack.playBossOstinato(
          lowerCell,
          stepSec * 0.85,
          time,
          humanizeVelocity(isPhase2 ? 0.8 : 0.64, step, bar, 0.08)
        );
      }
    } else if (this.mood === 'moonStrings' && step % 2 === 0) {
      // Dreamy hypnotic pulsing bassline weaving through the lunar tech district
      const walkNote =
        step === 12
          ? Note.transpose(harmony.bassNote, '5P') || harmony.bassNote
          : harmony.bassNote;
      this.rack.playPostPunkBass(
        walkNote,
        stepSec * 1.85,
        time,
        humanizeVelocity(sectionB ? 0.62 : 0.52, step, bar, 0.06)
      );
    } else if (this.mood === 'fungal') {
      if (step % 2 === 0) {
        const reedPool = harmony.padVoicing;
        const reedPick =
          step % 4 === 0 ? harmony.bassNote : reedPool[(step / 2) % reedPool.length] ?? harmony.bassNote;
        const lowReed = Note.transpose(reedPick, step % 4 === 0 ? '1P' : '-8P') || reedPick;
        this.rack.playReedPulse(
          lowReed,
          stepSec * 1.45,
          time,
          humanizeVelocity(sectionB ? 0.82 : 0.68, step, bar, 0.07)
        );
      }
      if (step === 0 || (sectionB && step === 8)) {
        const highLead = Note.transpose(harmony.scaleNotes[step === 0 ? 0 : 4] ?? 'C#4', '15P') || 'C#6';
        this.rack.playTranscendentLead(
          highLead,
          stepSec * 6.5,
          time,
          humanizeVelocity(sectionB ? 0.86 : 0.65, step, bar, 0.06)
        );
      }
    } else if (this.mood === 'dome') {
      // Unusually disturbing circular-breathing contrabass reed + grinding minor-second cluster
      if (step % 2 === 0) {
        const alt = step % 8 === 4 ? 'D2' : step % 16 === 10 ? 'G2' : 'C#2';
        this.rack.playReedPulse(
          alt,
          stepSec * 1.9,
          time,
          humanizeVelocity(sectionB ? 0.78 : 0.62, step, bar, 0.08)
        );
      }
      if (step === 0) {
        const highDissonance = sectionB ? 'D6' : 'C#6';
        this.rack.playTranscendentLead(
          highDissonance,
          barDurSec * 0.95,
          time,
          humanizeVelocity(sectionB ? 0.74 : 0.56, step, bar, 0.06)
        );
      } else if (sectionB && step === 8) {
        this.rack.playTranscendentLead(
          'G5',
          stepSec * 7.2,
          time,
          humanizeVelocity(0.68, step, bar, 0.06)
        );
      }
    } else if (this.mood === 'tower' || this.mood === 'towerBoss') {
      // Act 1.5: the fungal zones' ascending ritual figure, transposed into the spire's
      // mode, pulses beneath the hymn — the Distant Star's melody has entered the tower.
      const isFight = this.mood === 'towerBoss';
      const quote = FUNGAL_QUOTE[this.mood];
      const globalStep = bar * profile.stepsPerBar + step;
      const q = quote[globalStep % quote.length];
      if (q !== undefined && Note.fromMidi(q)) {
        const quoteActive = isFight ? sectionB || isPhase2 : sectionB || bar % 8 >= 4;
        // Even steps belong to the cello in the fight; the reed answers on odd steps
        const playQuote = quoteActive && (isFight ? step % 2 === 1 : true);
        if (playQuote) {
          this.rack.playReedPulse(
            Note.fromMidi(q) ?? 'E3',
            stepSec * 1.35,
            time,
            humanizeVelocity(isPhase2 ? 0.6 : isFight ? 0.42 : 0.5, step, bar, 0.07)
          );
        }
        // The fungal chime (a lone high bell every 8 notes) is quoted too
        if (quoteActive && globalStep % 16 === 0) {
          this.rack.playMusicBox(Note.fromMidi(q + 24) ?? 'E5', stepSec * 2.6, time + 0.01, 0.42);
        }
      }
    }

    // 3. Lead Theme (Shakuhachi/Koto for Japanese zones, Felt Piano elsewhere)
    const isJapaneseMood =
      this.mood === 'bambooForest' ||
      this.mood === 'bambooCity' ||
      this.mood === 'beetleBoss' ||
      this.mood === 'cenoteParkour' ||
      this.mood === 'mistFleaBoss';
    const melodyRow = sectionB ? profile.melodyB : profile.melodyA;
    const deg = melodyRow[step % melodyRow.length];
    // Ma (間): the bamboo moods fall silent at the end of each 8-bar phrase so the drone is heard
    const maBar =
      (this.mood === 'bambooForest' && bar % 8 === 7) || (this.mood === 'bambooCity' && bar % 8 === 3);
    if (deg !== null && deg !== undefined && !maBar) {
      const restBar = (this.mood === 'desert' || this.mood === 'depths') && bar % 8 === 7;
      if (!restBar) {
        const note = pickScaleNote(harmony.scaleNotes, deg);
        // B sections lean in a little harder than A
        const vel = humanizeVelocity(isBoss ? 0.82 : sectionB ? 0.77 : 0.71, step, bar, 0.1);
        const dur = isBoss ? stepSec * 0.9 : step % 4 === 0 ? stepSec * 3.2 : stepSec * 2.1;

        if (this.mood === 'bambooForest') {
          this.rack.playShakuhachi(note, dur * 1.3, time, vel * 0.95);
        } else if (this.mood === 'bambooCity') {
          this.rack.playKoto(note, dur * 0.78, time, vel, 0.2);
          if (step % 8 === 0) {
            this.rack.playShakuhachi(note, stepSec * 4.2, time + 0.012, vel * 0.66);
          }
        } else if (this.mood === 'beetleBoss') {
          this.rack.playKoto(note, stepSec * 0.72, time, vel * 0.95);
          if (step === 0 || (isPhase2 && step === 8)) {
            this.rack.playShakuhachi(Note.transpose(note, '8P') ?? note, stepSec * 3.8, time, vel * 0.82);
          }
        } else if (this.mood === 'mistFleaBoss') {
          this.rack.playKoto(note, stepSec * 0.62, time, vel * 1.0);
          if (step % 4 === 0) {
            this.rack.playTranscendentLead(
              Note.transpose(note, '8P') ?? note,
              stepSec * 2.8,
              time,
              vel * (isPhase2 ? 0.92 : 0.76)
            );
          }
        } else if (this.mood === 'cenoteParkour') {
          this.rack.playKoto(note, stepSec * 0.82, time, vel * 0.86, 0.2);
        } else {
          this.rack.playPiano(note, dur, time, vel);
        }

        if (!isJapaneseMood && ((isPhase2 && step % 3 === 0) || (this.mood === 'victory' && sectionB && step % 4 === 0))) {
          const upper = Note.transpose(note, '8P');
          if (upper) {
            this.rack.playPiano(upper, stepSec * 1.6, time + 0.014, vel * 0.62);
          }
        }
      }
    }

    // 4. Polyphonic Koto Plucks (Japanese/Parkour) OR Desert Harp
    const arpRest = maBar && this.mood === 'bambooForest';
    if (!arpRest && profile.harpPulse[step % profile.harpPulse.length] === 1) {
      const arpNote = harmony.arpNotes[this.harpCursor % harmony.arpNotes.length];
      this.harpCursor += 1;
      const harpVel = humanizeVelocity(0.62, step, bar, 0.09);
      if (isJapaneseMood) {
        // Accompaniment sits an octave below the lead and to its left: same timbre, no masking
        const lowArp = Note.transpose(arpNote, '-8P') ?? arpNote;
        this.rack.playKoto(lowArp, stepSec * 1.6, time + 0.006, harpVel * 0.86, -0.22);
      } else if (this.mood === 'moonStrings') {
        // Shimmering 90s chorus-and-delay clean electric guitar arpeggios
        this.rack.playChorusGuitar(
          arpNote,
          stepSec * 3.1,
          time + 0.005,
          harpVel * 0.78,
          step % 4 < 2 ? -0.34 : 0.34
        );
      } else {
        this.rack.playHarp(arpNote, stepSec * 2.4, time + 0.008, harpVel);
      }
    }

    // 5. Suikinkutsu Crystalline Water-Bell (Japanese/Cenote) OR Music Box Celesta
    const chimeDeg = profile.chimePattern[step % profile.chimePattern.length];
    if (chimeDeg !== null && chimeDeg !== undefined) {
      const chimeNote = pickScaleNote(harmony.scaleNotes, chimeDeg);
      const chimeVel = humanizeVelocity(isBoss ? (isPhase2 ? 0.78 : 0.64) : 0.48, step, bar, 0.08);
      if (isJapaneseMood) {
        this.rack.playSuikinkutsu(
          chimeNote,
          isBoss ? stepSec * 1.5 : stepSec * 3.0,
          time,
          chimeVel
        );
      } else {
        this.rack.playMusicBox(
          chimeNote,
          isBoss ? stepSec * 1.4 : stepSec * 2.6,
          time,
          chimeVel
        );
        if (isPhase2 && step % 3 === 0) {
          const octaveAbove = Note.transpose(chimeNote, '8P');
          if (octaveAbove) {
            this.rack.playMusicBox(octaveAbove, stepSec * 0.9, time + 0.014, chimeVel * 0.56);
          }
        }
      }
    }

    // 6. Euclidean Ritual Percussion (Taiko & Hyoshigi for Japanese moods, Tomb Drum elsewhere)
    const drumMask =
      isPhase2 && profile.drumPulsePhase2 ? profile.drumPulsePhase2 : profile.drumPulse;
    if (drumMask[step % drumMask.length] === 1 && this.mood !== 'moonStrings') {
      if (isJapaneseMood) {
        const taikoNote = step === 0 ? 'D1' : step % 4 === 0 ? 'G1' : 'A1';
        const taikoVel =
          this.mood === 'mistFleaBoss'
            ? isPhase2 ? 0.98 : 0.86
            : this.mood === 'beetleBoss'
              ? isPhase2 ? 0.9 : 0.78
              : this.mood === 'bambooCity'
                ? 0.56
                : this.mood === 'cenoteParkour'
                  ? 0.52
                  : 0.34;
        this.rack.playTaiko(taikoNote, this.mood === 'bambooForest' ? 1.1 : 0.56, time, humanizeVelocity(taikoVel, step, bar, 0.08));
        if (this.mood === 'mistFleaBoss' && (step === 0 || step === 8)) {
          this.rack.playTombDrum('C#1', stepSec * 1.4, time, humanizeVelocity(0.92, step, bar, 0.06));
        }
      } else {
        const drumNote = isBoss ? (step === 0 ? 'D1' : 'A1') : 'D1';
        const drumVel = isBoss ? (isPhase2 ? 0.84 : 0.68) : this.mood === 'depths' ? 0.54 : 0.36;
        this.rack.playTombDrum(
          drumNote,
          isBoss ? stepSec * 0.8 : stepSec * 1.5,
          time,
          humanizeVelocity(drumVel, step, bar, 0.08)
        );
      }
    }

    if (profile.metalPulse[step % profile.metalPulse.length] === 1) {
      if (this.mood === 'beetleBoss' || this.mood === 'mistFleaBoss') {
        this.rack.playHyoshigi(time, humanizeVelocity(isPhase2 ? 0.7 : 0.54, step, bar, 0.08));
      } else if (this.mood === 'bambooCity' || this.mood === 'cenoteParkour') {
        if (step % 4 === 2) {
          this.rack.playHyoshigi(time, humanizeVelocity(this.mood === 'bambooCity' ? 0.38 : 0.3, step, bar, 0.06));
        }
      } else if (this.mood === 'bambooForest') {
        if (step === 12 && bar % 2 === 0) {
          this.rack.playHyoshigi(time, humanizeVelocity(0.24, step, bar, 0.04));
        }
      } else if (this.mood === 'moonStrings') {
        // Spacious nocturnal groove: soft kick under the hi-hat whisper, snare before the turn
        if (step === 0 || step === 8) this.rack.playKickDrum(time, humanizeVelocity(0.42, step, bar, 0.06));
        this.rack.playHiHat(time, humanizeVelocity(0.32, step, bar, 0.06), step === 8 && bar % 2 === 1);
        if (step === 12 && bar % 2 === 0) {
          this.rack.playPostPunkSnare(time, humanizeVelocity(0.24, step, bar, 0.05));
        }
        if (step === 0 && bar % 2 === 0) {
          this.rack.playShimmerBell(
            sectionB ? 'E5' : 'A5',
            stepSec * 3.2,
            time,
            humanizeVelocity(0.34, step, bar, 0.05)
          );
        }
      } else if (this.mood === 'moonCommune') {
        if (step === 0 && bar % 2 === 0) {
          this.rack.playShimmerBell(
            bar % 4 === 0 ? 'F5' : 'C6',
            stepSec * 2.4,
            time,
            humanizeVelocity(0.3, step, bar, 0.05)
          );
        }
      } else if (isBoss) {
        this.rack.playSandBrush(
          0.12,
          time,
          humanizeVelocity(isPhase2 ? 0.6 : 0.4, step, bar, 0.07)
        );
      } else if (this.mood === 'fungal') {
        // Close-mic saxophone valve key-click percussion + eerie bell harmonic
        this.rack.playSandBrush(0.055, time, humanizeVelocity(0.32, step, bar, 0.05));
        if (step % 4 === 2) {
          this.rack.playShimmerBell('C#5', stepSec * 0.85, time, humanizeVelocity(0.36, step, bar, 0.05));
        }
      } else if (this.mood === 'dome') {
        // Sparse hollow valve clicks and detuned glass-bell pings from the vault
        this.rack.playSandBrush(0.045, time, humanizeVelocity(0.28, step, bar, 0.06));
        if (step % 6 === 3) {
          this.rack.playShimmerBell(
            sectionB ? 'G5' : 'D5',
            stepSec * 1.9,
            time,
            humanizeVelocity(0.42, step, bar, 0.06)
          );
        }
      } else if (this.mood === 'tower' || this.mood === 'towerBoss') {
        if (step % 3 === 0) {
          this.rack.playShimmerBell(
            this.mood === 'towerBoss' ? (step === 0 ? 'C5' : 'G5') : (step === 0 ? 'E5' : 'B4'),
            stepSec * 2.2,
            time,
            humanizeVelocity(this.mood === 'towerBoss' ? 0.62 : 0.52, step, bar, 0.06)
          );
        }
        // Phase 2: the fungal zone's own valve-click and its C# bell ring inside the carillon —
        // the white bloom is out of the armour and its key is in the room.
        if (this.mood === 'towerBoss' && isPhase2 && step % 4 === 2) {
          this.rack.playSandBrush(0.055, time, humanizeVelocity(0.32, step, bar, 0.05));
          this.rack.playShimmerBell('C#5', stepSec * 0.85, time, humanizeVelocity(0.36, step, bar, 0.05));
        }
      } else if (bar % 2 === 1) {
        this.rack.playShimmerBell(
          this.mood === 'observatory' ? 'F#5' : 'C5',
          stepSec * 0.9,
          time,
          humanizeVelocity(0.4, step, bar, 0.05)
        );
      }
    }
  }

  /**
   * El Coro de Plata, bar by bar: drums, picked bass, rhythm guitar, keyboards and the lullaby.
   * Phase 1 ("media nana") is the tight verse; phase 2 ("coda") opens the chorus: faster, louder,
   * the voices (choir) and the string pad arrive with it.
   */
  private triggerChoirStep(
    time: number,
    stepSec: number,
    step: number,
    bar: number,
    isPhase2: boolean,
    sectionB: boolean
  ): void {
    const harmony = this.currentHarmony;
    const hv = (base: number, spread = 0.07): number => humanizeVelocity(base, step, bar, spread);
    // Each snapped master cable adds a layer: the song frays as the Coro comes apart
    const strain = this.bossStrain;

    // ── Drums: kick, snare, hi-hat; crash at the turn of each phrase; a fill into every 8th bar
    if (step === 0 || step === 8 || step === (isPhase2 ? 6 : 10) || (isPhase2 && step === 10)) {
      this.rack.playKickDrum(time, hv(isPhase2 ? 0.74 : 0.62));
    }
    const fillBar = bar % 8 === 7;
    if (step === 4 || step === 12 || (isPhase2 && (step === 15 || (fillBar && step === 13))) || (strain >= 3 && !isPhase2 && step === 8)) {
      this.rack.playPostPunkSnare(time, hv(isPhase2 ? 0.9 : 0.72, 0.06));
    }
    if (isPhase2 || strain >= 1 || step % 2 === 0) {
      this.rack.playHiHat(time, hv(isPhase2 ? 0.5 : 0.42, 0.06), step === 14 && bar % 2 === 1);
    }
    if (step === 0 && bar % (isPhase2 ? 4 : 8) === 0) {
      this.rack.playShimmerBell(sectionB ? 'E6' : 'A5', stepSec * 6, time, hv(isPhase2 ? 0.42 : 0.3));
    }

    // ── Picked bass: driving eighths (every step in the coda), fifth + octave pickup at the bar end
    if (isPhase2 || strain >= 2 || step % 2 === 0) {
      const bassNote =
        step === 14
          ? Note.transpose(harmony.bassNote, '5P') || harmony.bassNote
          : step === 15
            ? Note.transpose(harmony.bassNote, '8P') || harmony.bassNote
            : harmony.bassNote;
      this.rack.playPostPunkBass(bassNote, stepSec * (step % 2 === 0 ? 1.5 : 0.95), time, hv(isPhase2 ? 0.78 : 0.7, 0.05));
    }

    // ── Rhythm guitar: root–fifth dyads, palm-muted on the upbeats and ringing on the accents;
    //    the dyad slides up to fifth–octave on the 4th and 8th eighth (the riff's "second shape")
    if (step % 2 === 0) {
      const root = Note.transpose(harmony.bassNote, '8P') || harmony.bassNote;
      const fifth = Note.transpose(root, '5P');
      const octave = Note.transpose(root, '8P');
      const dyad =
        fifth && (step === 6 || step === 14) && octave ? [fifth, octave] : fifth ? [root, fifth] : [root];
      this.rack.playRiffGuitar(
        dyad,
        stepSec * 3.2,
        time,
        hv(isPhase2 ? 0.74 : 0.66, 0.05),
        !(step === 0 || step === 8 || step === 12),
        -0.2
      );
    }
    // Wall of sound only once the coda reaches its minor turn
    if (isPhase2 && sectionB && (step === 0 || step === 8)) {
      this.rack.playOverdriveChord(harmony.padVoicing.slice(0, 3), stepSec * 7, time, hv(0.4));
    }
    // ...and, very softly, under the verse once the fourth cable is gone
    if (strain >= 4 && step === 0) {
      this.rack.playOverdriveChord(harmony.padVoicing.slice(0, 3), stepSec * 7, time, hv(0.24));
    }

    // ── Keyboards: a string pad on the minor turn (and through the whole coda), choir in the coda
    if (step === 0 && (sectionB || isPhase2)) {
      this.rack.playStringsChord(harmony.padVoicing.slice(0, 3), stepSec * 15, time, hv(isPhase2 ? 0.5 : 0.36));
    }
    if (step === 0 && isPhase2 && sectionB) {
      this.rack.playChoirChord(harmony.padVoicing.slice(1, 4), stepSec * 15, time, hv(0.4));
    }

    // ── Clean chorus-and-delay guitar answering on the off-beats
    if (step % 2 === 1 && (sectionB || isPhase2)) {
      const arp = harmony.arpNotes[(step >> 1) % harmony.arpNotes.length];
      if (arp) this.rack.playChorusGuitar(arp, stepSec * 3.4, time + 0.004, hv(0.5, 0.06), step % 4 < 2 ? -0.42 : 0.42);
    }

    // ── The lullaby: hummed, resting on every downbeat so the attack lands in the gap
    const lullabyIdx = ((bar % 8) * 16 + step) % CHOIR_LULLABY.length;
    const note = CHOIR_LULLABY[lullabyIdx];
    if (note) {
      const holdSteps = step % 4 === 0 ? 4 : 2;
      const dur = stepSec * holdSteps * 0.98;
      const vel = hv(isPhase2 ? 0.78 : sectionB ? 0.68 : 0.6, 0.05);
      this.rack.playHum(note, dur, time, vel, 0.06);
      if (!isPhase2 && !sectionB) {
        // Media nana: the voices the fever collected hum an octave below, to the left
        const below = Note.transpose(note, '-8P');
        if (below) this.rack.playHum(below, dur, time + 0.012, vel * 0.55, -0.24);
      }
      if (isPhase2) {
        const above = Note.transpose(note, '8P');
        if (above) this.rack.playMusicBox(above, stepSec * 2.8, time + 0.01, vel * 0.42);
      }
    }
  }

  /**
   * El Oidor de la Cuna, bar by bar. The Distant Star's voice — the fungal zones' ascending
   * figure, ground out by a bow on a C# pedal — under a choir chanting in pulses of three over
   * the four, the way "Reborn" crowns its king. Section B adds the second above the root (the
   * dome's friction). Phase 2 ("the sentence") is quicker: the choir doubles below, a voice a
   * step above the top grinds against it, and the strings arrive.
   */
  private triggerSovereignStep(
    time: number,
    stepSec: number,
    step: number,
    bar: number,
    isPhase2: boolean,
    sectionB: boolean
  ): void {
    const harmony = this.currentHarmony;
    const hv = (base: number, spread = 0.06): number => humanizeVelocity(base, step, bar, spread);
    const globalStep = bar * 16 + step;
    const accent = step % 3 === 0;

    // ── The Star's voice: the ascending figure, every step; the bow leans on the pulse of three
    const fig = SOVEREIGN_FIGURE[globalStep % SOVEREIGN_FIGURE.length];
    if (isPhase2 || step % 2 === 0 || accent) {
      this.rack.playReedPulse(Note.fromMidi(fig) ?? 'C#2', stepSec * (accent ? 1.0 : 0.62), time, hv(accent ? 0.74 : 0.5, 0.05));
    }
    // Pedal: the sub-bass holds the root twice a bar, and longer under the B phrase
    if (step === 0 || step === 8) {
      this.rack.playSubBass(harmony.bassNote, stepSec * (sectionB ? 9 : 7), time, hv(isPhase2 ? 0.56 : 0.46));
    }

    // ── The procession: tomb drum on every third eighth (0, 3, 6, 9, 12, 15), a slam each odd
    //    bar; valve clicks (the fungal zone's own) once the sentence is read
    if (accent) {
      const heavy = step === 0 || step === 6 || step === 12;
      this.rack.playTombDrum(heavy ? 'C#1' : 'G#1', stepSec * (heavy ? 1.1 : 0.6), time, hv(heavy ? (isPhase2 ? 0.86 : 0.72) : 0.4));
    }
    if (step === 0 && bar % 2 === 1) {
      this.rack.playKickDrum(time, hv(0.6));
    }
    if (isPhase2 || step % 2 === 1) {
      this.rack.playSandBrush(0.05, time, hv(isPhase2 ? 0.34 : 0.24, 0.04));
    }

    // ── The choir: the court chanting on the three great pulses of the bar (0, 6, 12),
    //    in open fifths and octaves, a vowel that rounds on the B phrase; phase 2 doubles below
    //    and sets one voice a step above the top (the dome's friction against C#)
    if (step === 0 || step === 6 || step === 12) {
      const vowel: 'a' | 'o' = sectionB ? 'o' : 'a';
      // Open fifths and octaves in the A phrase; on the B phrase the choir sings the chord above the root
      const voicing = harmony.padVoicing;
      const voices = !sectionB
        ? ['C#4', 'G#4', 'C#5']
        : voicing.length >= 3
          ? voicing.slice(-3)
          : [...voicing, Note.transpose(voicing[0] ?? 'C#4', '8P') ?? 'C#5'];
      const hold = stepSec * (step === 0 ? 5.6 : 5.2);
      voices.forEach((n, idx) => {
        this.rack.playChantVoice(n, hold, time + idx * 0.018, hv(isPhase2 ? 0.98 : 0.8, 0.05), vowel, (idx - 1) * 0.32);
      });
      this.rack.playChoirChord(voices, hold * 1.25, time, hv(isPhase2 ? 0.5 : 0.36));
      if (isPhase2) {
        const low = Note.transpose(voices[0], '-8P');
        if (low) this.rack.playChantVoice(low, hold, time + 0.03, hv(0.7), vowel, -0.5);
        this.rack.playChantVoice('D5', hold * 0.8, time + 0.06, hv(0.3, 0.05), 'a', 0.5);
      }
    }
    // Strings arrive with the sentence; the wall of sound only on the B phrase
    if (step === 0 && (isPhase2 || sectionB)) {
      this.rack.playStringsChord(harmony.padVoicing.slice(0, 3), stepSec * 15, time, hv(isPhase2 ? 0.42 : 0.3));
    }

    // ── The Star's own high voice, and the spire's bell: quoted from the fungal zones and the tower
    if (step === 0 && bar % 4 === 0) {
      this.rack.playTranscendentLead(sectionB ? 'D6' : 'C#6', stepSec * 7, time, hv(sectionB ? 0.7 : 0.56));
    }
    if (step === 12 && bar % 2 === 0) {
      this.rack.playShimmerBell(sectionB ? 'G#5' : 'C#5', stepSec * 2.6, time, hv(0.5));
    }
    // The coronation rise answers at the turn of each phrase, two octaves up
    if (bar % 4 === 2 && step % 2 === 0) {
      const rise = SOVEREIGN_FIGURE[step];
      this.rack.playMusicBox(Note.fromMidi(rise + 36) ?? 'C#6', stepSec * 1.8, time + 0.01, hv(0.3));
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    this.rack.dispose();
  }
}
