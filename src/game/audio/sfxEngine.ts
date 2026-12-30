import type { NpcVisualKind } from '../types';
import { playMusicBoxNote, playPianoNote } from './musicEngine';

function jitter(): number {
  return 0.92 + Math.random() * 0.16;
}

export function playSlashSfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.13);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1850 * jitter(), now);
  bp.frequency.exponentialRampToValueAtTime(420, now + 0.12);
  bp.Q.value = 1.6;

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.32, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

  src.connect(bp);
  bp.connect(g);
  g.connect(sfxGain);
  src.start(now);
}

export function playHitSfx(ctx: AudioContext, sfxGain: GainNode, heavy = false): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = heavy ? 'triangle' : 'square';
  osc.frequency.setValueAtTime((heavy ? 185 : 270) * jitter(), now);
  osc.frequency.exponentialRampToValueAtTime(58, now + (heavy ? 0.18 : 0.1));

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = heavy ? 900 : 1200;

  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(heavy ? 0.44 : 0.24, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, now + (heavy ? 0.19 : 0.11));

  osc.connect(lp);
  lp.connect(g);
  g.connect(sfxGain);
  osc.start(now);
  osc.stop(now + 0.2);
}

export function playJumpSfx(ctx: AudioContext, sfxGain: GainNode, double = false): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = double ? 'sine' : 'triangle';
  const base = double ? 280 : 140;
  osc.frequency.setValueAtTime(base * jitter(), now);
  osc.frequency.exponentialRampToValueAtTime(base * 2.15, now + 0.14);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(double ? 0.16 : 0.12, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
  osc.connect(g);
  g.connect(sfxGain);
  osc.start(now);
  osc.stop(now + 0.16);
}

export function playLandSfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(95 * jitter(), now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.08);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.16, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
  osc.connect(g);
  g.connect(sfxGain);
  osc.start(now);
  osc.stop(now + 0.1);
}

/** Act 1.5 — a pale cordyceps spore bursting on the floor: soft airy hiss with a wet pop. */
export function playSporeBurstSfx(ctx: AudioContext, sfxGain: GainNode, intensity = 1): void {
  const now = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.22);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / len;
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.2);
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2600 * jitter(), now);
  bp.frequency.exponentialRampToValueAtTime(900, now + 0.2);
  bp.Q.value = 1.4;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.11 * intensity, now + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  noise.connect(bp);
  bp.connect(g);
  g.connect(sfxGain);
  noise.start(now);
  noise.stop(now + 0.24);

  // Wet little pop at the onset
  const osc = ctx.createOscillator();
  const og = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(240 * jitter(), now);
  osc.frequency.exponentialRampToValueAtTime(70, now + 0.09);
  og.gain.setValueAtTime(0.0001, now);
  og.gain.linearRampToValueAtTime(0.09 * intensity, now + 0.004);
  og.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
  osc.connect(og);
  og.connect(sfxGain);
  osc.start(now);
  osc.stop(now + 0.12);
}

export function playDashSfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.18);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const lp = ctx.createBiquadFilter();
  lp.type = 'bandpass';
  lp.frequency.setValueAtTime(580, now);
  lp.frequency.exponentialRampToValueAtTime(160, now + 0.18);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.28, now + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

  src.connect(lp);
  lp.connect(g);
  g.connect(sfxGain);
  src.start(now);
}

export function playPlayerHurtSfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(55, now + 0.28);
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(92, now);
  osc2.frequency.exponentialRampToValueAtTime(38, now + 0.3);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 540;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.38, now + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
  osc.connect(lp);
  osc2.connect(lp);
  lp.connect(g);
  g.connect(sfxGain);
  osc.start(now);
  osc2.start(now);
  osc.stop(now + 0.34);
  osc2.stop(now + 0.34);
}

export function playHealSfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now + idx * 0.045);
    g.gain.setValueAtTime(0.001, now + idx * 0.045);
    g.gain.linearRampToValueAtTime(0.11, now + idx * 0.045 + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.85);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now + idx * 0.045);
    osc.stop(now + idx * 0.045 + 0.9);
  });
}

export function playDiscoverySfx(ctx: AudioContext, musicGain: GainNode): void {
  [50, 57, 62, 69, 74].forEach((m, i) => {
    window.setTimeout(() => playMusicBoxNote(ctx, musicGain, m + 12, 0.12, 2.8), i * 110);
  });
}

export function playWallCrackSfx(ctx: AudioContext, sfxGain: GainNode, broken: boolean): void {
  playHitSfx(ctx, sfxGain, broken);
  if (broken) {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.35);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }
}

export function playBossShriekSfx(ctx: AudioContext, sfxGain: GainNode, phase2 = false): void {
  const now = ctx.currentTime;
  [phase2 ? 620 : 510, phase2 ? 780 : 660].forEach((startFreq, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    osc.type = idx === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.62, now + 0.52);
    lp.type = 'bandpass';
    lp.frequency.value = 900;
    lp.Q.value = 2.0;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(idx === 0 ? 0.24 : 0.16, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);
    osc.connect(lp);
    lp.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.66);
  });
}

export function playBossSlamSfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(120, now);
  osc.frequency.exponentialRampToValueAtTime(30, now + 0.28);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.45, now + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
  osc.connect(g);
  g.connect(sfxGain);
  osc.start(now);
  osc.stop(now + 0.32);
}

export function playTabletOpenSfx(ctx: AudioContext, musicGain: GainNode): void {
  playPianoNote(ctx, musicGain, 62, 0.12, 2.2);
  window.setTimeout(() => playPianoNote(ctx, musicGain, 69, 0.09, 2.6), 95);
}

/**
 * Synthesizes an alien, melancholic insectoid gibberish voice phrase distinct per NPC
 * (inspired by formant-shifted bug speech: soft syllables, chirps, chitters, and resonant hums).
 */
export function playNpcVoiceSfx(
  ctx: AudioContext,
  sfxGain: GainNode,
  visual: NpcVisualKind,
  mood: 'normal' | 'surprised' | 'hostile' | 'silent' = 'normal'
): void {
  const now = ctx.currentTime + 0.015;

  const profile =
    visual === 'lastPilgrim'
      ? { base: 192, range: 64, formant: 620, syllables: mood === 'silent' ? 1 : 4, step: 0.14, dur: 0.12, wave: 'triangle' as OscillatorType, vibrato: 6, chitter: false }
      : visual === 'firstPilgrim'
        ? { base: 170, range: 52, formant: 560, syllables: 4, step: 0.135, dur: 0.115, wave: 'triangle' as OscillatorType, vibrato: 5, chitter: false }
        : visual === 'villagerSeamstress'
        ? { base: 370, range: 115, formant: 1480, syllables: 4, step: 0.095, dur: 0.075, wave: 'sine' as OscillatorType, vibrato: 11, chitter: true }
        : visual === 'villagerChild'
          ? { base: 470, range: 165, formant: 1950, syllables: 5, step: 0.08, dur: 0.06, wave: 'triangle' as OscillatorType, vibrato: 9, chitter: true }
          : visual === 'villagerSweeper'
            ? { base: 138, range: 38, formant: 480, syllables: 3, step: 0.155, dur: 0.13, wave: 'sawtooth' as OscillatorType, vibrato: 4, chitter: false }
            : visual === 'towerMadman'
              ? { base: 295, range: 215, formant: 1320, syllables: 6, step: 0.072, dur: 0.068, wave: 'sawtooth' as OscillatorType, vibrato: 17, chitter: true }
              : visual === 'stagBeetle'
                ? { base: 152, range: 48, formant: 560, syllables: 4, step: 0.13, dur: 0.105, wave: 'triangle' as OscillatorType, vibrato: 5, chitter: true }
                : visual === 'kabutoGuard'
                  ? { base: 122, range: 42, formant: 470, syllables: 4, step: 0.135, dur: 0.115, wave: 'sawtooth' as OscillatorType, vibrato: 4, chitter: true }
                  : visual === 'beetleTeaMaster'
                    ? { base: 198, range: 55, formant: 720, syllables: 4, step: 0.125, dur: 0.1, wave: 'triangle' as OscillatorType, vibrato: 6, chitter: false }
                    : visual === 'beetleArtisan'
                      ? { base: 235, range: 72, formant: 880, syllables: 4, step: 0.105, dur: 0.085, wave: 'triangle' as OscillatorType, vibrato: 7, chitter: true }
                      : visual === 'beetleChild'
                        ? { base: 490, range: 175, formant: 2050, syllables: 5, step: 0.075, dur: 0.058, wave: 'triangle' as OscillatorType, vibrato: 9, chitter: true }
                        : visual === 'beetleMerchant'
                          ? { base: 185, range: 66, formant: 690, syllables: 4, step: 0.11, dur: 0.095, wave: 'triangle' as OscillatorType, vibrato: 6, chitter: true }
                          : visual === 'beetleCitizen'
                            ? { base: 295, range: 96, formant: 1180, syllables: 4, step: 0.1, dur: 0.08, wave: 'sine' as OscillatorType, vibrato: 8, chitter: true }
                            : { base: 225, range: 78, formant: 820, syllables: 4, step: 0.11, dur: 0.09, wave: 'triangle' as OscillatorType, vibrato: 7, chitter: true };

  const count = mood === 'surprised' ? 2 : mood === 'silent' ? 1 : mood === 'hostile' ? 2 : profile.syllables;
  const vowelFreqs = [profile.formant * 0.82, profile.formant * 1.15, profile.formant * 0.96, profile.formant * 1.32];

  for (let i = 0; i < count; i++) {
    const t = now + i * (mood === 'surprised' ? 0.075 : profile.step);
    const dur = mood === 'silent' ? 0.34 : mood === 'surprised' ? 0.08 : profile.dur * (0.85 + Math.random() * 0.3);

    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const bp = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = mood === 'hostile' ? 'sawtooth' : profile.wave;
    const pitchMult =
      mood === 'surprised'
        ? 1.25 + i * 0.18
        : mood === 'hostile'
          ? 0.78 - i * 0.08
          : mood === 'silent'
            ? 0.72
            : 1 + (Math.random() - 0.5) * 0.18;

    const startF = (profile.base + Math.random() * profile.range) * pitchMult;
    const endF =
      mood === 'surprised'
        ? startF * 1.38
        : mood === 'hostile' || mood === 'silent'
          ? startF * 0.68
          : startF * (0.84 + Math.random() * 0.36);

    osc.frequency.setValueAtTime(startF, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(55, endF), t + dur);

    lfo.frequency.value = profile.vibrato + Math.random() * 4;
    lfoGain.gain.value = startF * 0.045;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(vowelFreqs[i % vowelFreqs.length], t);
    bp.frequency.exponentialRampToValueAtTime(
      Math.max(200, vowelFreqs[(i + 1) % vowelFreqs.length]),
      t + dur
    );
    bp.Q.value = visual === 'lastPilgrim' ? 3.8 : 2.8;

    const peak = visual === 'lastPilgrim' ? 0.24 : mood === 'silent' ? 0.14 : 0.18;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + Math.min(0.02, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(bp);
    bp.connect(g);
    g.connect(sfxGain);

    osc.start(t);
    lfo.start(t);
    osc.stop(t + dur + 0.02);
    lfo.stop(t + dur + 0.02);

    // Subtle soft chitinous click / consonant breath for bug-language texture
    if (profile.chitter && mood !== 'silent') {
      const cOsc = ctx.createOscillator();
      const cg = ctx.createGain();
      cOsc.type = 'sine';
      cOsc.frequency.setValueAtTime(1600 + Math.random() * 900, t);
      cOsc.frequency.exponentialRampToValueAtTime(700, t + 0.02);
      cg.gain.setValueAtTime(0.0001, t);
      cg.gain.linearRampToValueAtTime(0.055, t + 0.003);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);
      cOsc.connect(cg);
      cg.connect(sfxGain);
      cOsc.start(t);
      cOsc.stop(t + 0.028);
    }
  }
}

export function playSandFootstepSfx(
  ctx: AudioContext,
  sfxGain: GainNode,
  volume = 0.22
): void {
  const now = ctx.currentTime;
  const dur = 0.19 + Math.random() * 0.06;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const t = i / len;
    const env = Math.pow(Math.sin(t * Math.PI), 0.72) * (1 - t * 0.35);
    const white = Math.random() * 2 - 1;
    // Slight grain crackle for dry obsidian ash sand
    last = last * 0.45 + white * 0.55;
    d[i] = last * env * (0.8 + (Math.random() > 0.94 ? 0.55 : 0));
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime((480 + Math.random() * 140), now);
  bp.frequency.exponentialRampToValueAtTime(240, now + dur);
  bp.Q.value = 1.15;

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(volume, now + 0.022);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  src.connect(bp);
  bp.connect(g);
  g.connect(sfxGain);
  src.start(now);

  // Subtle dull heel thud grounded in packed basalt sand
  const thud = ctx.createOscillator();
  const tg = ctx.createGain();
  thud.type = 'sine';
  thud.frequency.setValueAtTime(78 + Math.random() * 14, now);
  thud.frequency.exponentialRampToValueAtTime(34, now + 0.095);
  tg.gain.setValueAtTime(0.0001, now);
  tg.gain.linearRampToValueAtTime(volume * 0.52, now + 0.01);
  tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
  thud.connect(tg);
  tg.connect(sfxGain);
  thud.start(now);
  thud.stop(now + 0.12);
}

export function playWindGustSfx(
  ctx: AudioContext,
  sfxGain: GainNode,
  duration = 3.2,
  peak = 0.24
): void {
  const now = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.06 * white) / 1.06;
    d[i] = last * 3.2;
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(220, now);
  bp.frequency.exponentialRampToValueAtTime(640, now + duration * 0.42);
  bp.frequency.exponentialRampToValueAtTime(280, now + duration);
  bp.Q.value = 1.9;

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peak, now + duration * 0.36);
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(bp);
  bp.connect(g);
  g.connect(sfxGain);
  src.start(now);
}

/**
 * Unsettling wordless cue played when the player breaks the stillness of a sealed
 * fungal chamber and dozens of pale eyes silently lock onto them.
 */
export function playWatchfulGazeSfx(
  ctx: AudioContext,
  sfxGain: GainNode,
  intensity = 1
): void {
  const now = ctx.currentTime;
  const vol = Math.min(0.28, 0.16 * intensity);

  // Low tense bowed-sub swell + dissonant minor-second glassy whisper
  const freqs = [73.42, 77.78, 220.0];
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = idx === 2 ? 'sine' : 'sawtooth';
    osc.frequency.setValueAtTime(f * (idx === 2 ? 1.015 : 1), now);
    osc.frequency.exponentialRampToValueAtTime(f * (idx === 2 ? 0.94 : 0.97), now + 2.6);

    lp.type = idx === 2 ? 'bandpass' : 'lowpass';
    lp.frequency.setValueAtTime(idx === 2 ? 1480 : 280, now);
    lp.frequency.exponentialRampToValueAtTime(idx === 2 ? 720 : 120, now + 2.5);
    lp.Q.value = idx === 2 ? 5.2 : 1.4;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(idx === 2 ? vol * 0.28 : vol * 0.42, now + 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);

    osc.connect(lp);
    lp.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 2.88);
  });
}

/**
 * Rich silver/bronze cathedral bell synthesized with classic carillon partials
 * (hum, prime, minor tierce, quint, nominal) for interactive tower bells & dungeon atmosphere.
 */
export function playSacredBellSfx(
  ctx: AudioContext,
  sfxGain: GainNode,
  pitchMult = 1.0,
  intensity = 1.0
): void {
  const now = ctx.currentTime;
  const f0 = 329.63 * Math.max(0.55, Math.min(1.85, pitchMult));
  const partials: Array<[number, number, number]> = [
    [0.5, 0.34, 4.4],
    [1.0, 0.42, 3.6],
    [1.19, 0.24, 2.9],
    [1.5, 0.16, 2.4],
    [2.0, 0.22, 2.2],
    [2.76, 0.09, 1.4],
  ];

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.46 * intensity, now + 0.008);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);
  master.connect(sfxGain);

  for (const [ratio, amp, decay] of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0 * ratio, now);
    g.gain.setValueAtTime(amp, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decay);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + decay + 0.05);
  }
}

/**
 * Heavy bell-hammer impact clang combining low seismic thump with cracked silver ring.
 */
export function playHammerClangSfx(ctx: AudioContext, sfxGain: GainNode, intensity = 1.0): void {
  if (intensity >= 0.7) {
    playBossSlamSfx(ctx, sfxGain);
  }
  playSacredBellSfx(ctx, sfxGain, 0.68, 0.85 * intensity);
}

/**
 * Heartbreaking, unsettling echoing infant cry triggered when the
 * Campanario de la Estrella Lejana falls and his cracked silver armor shatters.
 */
export function playInfantCrySfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime + 0.06;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.58, now + 0.08);
  master.gain.setValueAtTime(0.58, now + 3.2);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 4.6);
  master.connect(sfxGain);

  const wails: Array<{ start: number; dur: number; peakF: number; endF: number; vol: number }> = [
    { start: 0.0, dur: 1.55, peakF: 685, endF: 435, vol: 0.62 },
    { start: 1.72, dur: 1.95, peakF: 745, endF: 380, vol: 0.7 },
  ];

  wails.forEach((w) => {
    const t = now + w.start;
    const osc = ctx.createOscillator();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const form1 = ctx.createBiquadFilter();
    const form2 = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(w.peakF * 0.78, t);
    osc.frequency.exponentialRampToValueAtTime(w.peakF, t + 0.14);
    osc.frequency.setValueAtTime(w.peakF, t + w.dur * 0.34);
    osc.frequency.exponentialRampToValueAtTime(w.endF, t + w.dur);

    vib.type = 'sine';
    vib.frequency.setValueAtTime(6.8, t);
    vib.frequency.linearRampToValueAtTime(9.2, t + w.dur);
    vibGain.gain.setValueAtTime(14, t);
    vibGain.gain.linearRampToValueAtTime(24, t + w.dur * 0.5);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    form1.type = 'bandpass';
    form1.frequency.setValueAtTime(760, t);
    form1.frequency.linearRampToValueAtTime(1180, t + 0.18);
    form1.frequency.exponentialRampToValueAtTime(620, t + w.dur);
    form1.Q.value = 3.2;

    form2.type = 'bandpass';
    form2.frequency.setValueAtTime(1920, t);
    form2.frequency.linearRampToValueAtTime(2480, t + 0.18);
    form2.frequency.exponentialRampToValueAtTime(1550, t + w.dur);
    form2.Q.value = 4.5;

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(w.vol, t + 0.11);
    g.gain.setValueAtTime(w.vol * 0.85, t + w.dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0001, t + w.dur + 0.08);

    const g1 = ctx.createGain();
    g1.gain.value = 0.72;
    const g2 = ctx.createGain();
    g2.gain.value = 0.34;

    osc.connect(form1);
    osc.connect(form2);
    form1.connect(g1);
    form2.connect(g2);
    g1.connect(g);
    g2.connect(g);
    g.connect(master);

    osc.start(t);
    vib.start(t);
    osc.stop(t + w.dur + 0.14);
    vib.stop(t + w.dur + 0.14);
  });

  const bLen = Math.max(1, Math.floor(ctx.sampleRate * 0.28));
  const bBuf = ctx.createBuffer(1, bLen, ctx.sampleRate);
  const bd = bBuf.getChannelData(0);
  for (let i = 0; i < bLen; i++) {
    bd[i] = (Math.random() * 2 - 1) * Math.sin((i / bLen) * Math.PI);
  }
  const breath = ctx.createBufferSource();
  breath.buffer = bBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1400;
  bp.Q.value = 1.6;
  const bg = ctx.createGain();
  bg.gain.value = 0.18;
  breath.connect(bp);
  bp.connect(bg);
  bg.connect(master);
  breath.start(now + 1.48);
}

/**
 * Dry decisive fatal cleave + bell-hood crack + small dropped hand-bell rattle
 * played the instant the Pilgrim cuts El Vigía down in the dome.
 */
export function playFatalCoupSfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime;

  // Razor greatsword cleave noise sweep
  const dur = 0.24;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / len;
    d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 1.8);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2100, now);
  bp.frequency.exponentialRampToValueAtTime(340, now + dur);
  bp.Q.value = 1.6;
  const sg = ctx.createGain();
  sg.gain.setValueAtTime(0.0001, now);
  sg.gain.linearRampToValueAtTime(0.48, now + 0.015);
  sg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(bp);
  bp.connect(sg);
  sg.connect(sfxGain);
  src.start(now);

  // Dry bell-ceramic neck crack impact
  const crack = ctx.createOscillator();
  const cg = ctx.createGain();
  crack.type = 'triangle';
  crack.frequency.setValueAtTime(460, now + 0.02);
  crack.frequency.exponentialRampToValueAtTime(95, now + 0.17);
  cg.gain.setValueAtTime(0.0001, now + 0.02);
  cg.gain.linearRampToValueAtTime(0.42, now + 0.032);
  cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
  crack.connect(cg);
  cg.connect(sfxGain);
  crack.start(now + 0.02);
  crack.stop(now + 0.21);

  // Small dropped silver hand-bell bouncing twice on cold stone before dead silence
  [0.34, 0.56].forEach((offset, i) => {
    const t = now + offset;
    const f = i === 0 ? 1140 : 1190;
    const bell = ctx.createOscillator();
    const bg = ctx.createGain();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(f, t);
    bg.gain.setValueAtTime(0.0001, t);
    bg.gain.linearRampToValueAtTime(i === 0 ? 0.18 : 0.08, t + 0.006);
    bg.gain.exponentialRampToValueAtTime(0.0001, t + (i === 0 ? 0.28 : 0.16));
    bell.connect(bg);
    bg.connect(sfxGain);
    bell.start(t);
    bell.stop(t + 0.32);
  });
}

/**
 * Silver harmonic slash for the Harkenbell Inaudita; adds bright Seed-of-Life
 * overtone wave resonance when enough Lucidez is spent to project a sound-wave.
 */
export function playHarkenbellSlashSfx(
  ctx: AudioContext,
  sfxGain: GainNode,
  resonant: boolean
): void {
  const now = ctx.currentTime;
  const f0 = resonant ? 587.33 : 493.88;
  const ratios = resonant ? [1.0, 1.5, 2.0, 2.25] : [1.0, 1.48];
  ratios.forEach((ratio, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0 * ratio, now);
    osc.frequency.exponentialRampToValueAtTime(f0 * ratio * (resonant ? 1.03 : 0.96), now + 0.38);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime((resonant ? 0.16 : 0.11) / (idx + 1), now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (resonant ? 0.52 : 0.26));
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.56);
  });
}

/**
 * Deep bell toll + rising sharp white fungal cordyceps spire eruption on Harkenbell dive.
 */
export function playHarkenbellDiveSfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime;
  playSacredBellSfx(ctx, sfxGain, 0.72, 0.75);

  const spire = ctx.createOscillator();
  const sg = ctx.createGain();
  spire.type = 'sawtooth';
  spire.frequency.setValueAtTime(110, now);
  spire.frequency.exponentialRampToValueAtTime(420, now + 0.22);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(980, now);
  lp.frequency.exponentialRampToValueAtTime(280, now + 0.38);
  sg.gain.setValueAtTime(0.0001, now);
  sg.gain.linearRampToValueAtTime(0.24, now + 0.03);
  sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
  spire.connect(lp);
  lp.connect(sg);
  sg.connect(sfxGain);
  spire.start(now);
  spire.stop(now + 0.44);
}

/** Naureis coin: two bright pings, like a copper disc landing on stone. */
export function playCoinSfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime;
  [1318.5, 1760].forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f * jitter(), now + idx * 0.055);
    g.gain.setValueAtTime(0.0001, now + idx * 0.055);
    g.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.1, now + idx * 0.055 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.26);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now + idx * 0.055);
    osc.stop(now + idx * 0.055 + 0.3);
  });
}

/** Body entering a pool: a splash of noise falling through a low-pass filter. */
export function playSplashSfx(ctx: AudioContext, sfxGain: GainNode, intensity = 1): void {
  const now = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.38);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / len;
    d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 1.6) * (0.6 + 0.4 * Math.sin(t * 60));
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1500, now);
  lp.frequency.exponentialRampToValueAtTime(320, now + 0.32);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.26 * intensity, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
  src.connect(lp);
  lp.connect(g);
  g.connect(sfxGain);
  src.start(now);
}

/** A sip at the water's edge: low glugs with a wet edge. */
export function playDrinkSfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime;
  [0, 0.11, 0.22].forEach((offset, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime((210 - idx * 30) * jitter(), now + offset);
    osc.frequency.exponentialRampToValueAtTime(110, now + offset + 0.09);
    g.gain.setValueAtTime(0.0001, now + offset);
    g.gain.linearRampToValueAtTime(0.13, now + offset + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.1);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now + offset);
    osc.stop(now + offset + 0.11);
  });
  const len = Math.floor(ctx.sampleRate * 0.2);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI) * 0.6;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 900;
  bp.Q.value = 0.9;
  const g = ctx.createGain();
  g.gain.value = 0.07;
  src.connect(bp);
  bp.connect(g);
  g.connect(sfxGain);
  src.start(now);
}

/** Crisp metallic katana/spear deflect ring when hitting Kurokabu's golden guard. */
export function playArmorDeflectSfx(ctx: AudioContext, sfxGain: GainNode, pitchMult = 1): void {
  const now = ctx.currentTime;
  const base = 1120 * Math.max(0.7, Math.min(1.4, pitchMult)) * jitter();
  [1, 1.49, 2.32, 3.1].forEach((ratio, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = idx < 2 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(base * ratio, now);
    osc.frequency.exponentialRampToValueAtTime(base * ratio * 0.96, now + 0.34);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime((idx === 0 ? 0.24 : 0.14) / (idx + 1), now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34 - idx * 0.05);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.38);
  });

  // High metallic scrape noise transient
  const len = Math.floor(ctx.sampleRate * 0.06);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 3200;
  const ng = ctx.createGain();
  ng.gain.value = 0.18;
  src.connect(hp);
  hp.connect(ng);
  ng.connect(sfxGain);
  src.start(now);
}

/** Taut wooden creak of drawing Kurokabu's yumi bow. */
export function playBowDrawSfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const bp = ctx.createBiquadFilter();
  const g = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(145 * jitter(), now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.26);
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(620, now);
  bp.frequency.exponentialRampToValueAtTime(1080, now + 0.26);
  bp.Q.value = 4.2;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.11, now + 0.08);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
  osc.connect(bp);
  bp.connect(g);
  g.connect(sfxGain);
  osc.start(now);
  osc.stop(now + 0.3);
}

/** Crisp bowstring snap + feathered arrow whistle. */
export function playArrowReleaseSfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime;
  const twang = ctx.createOscillator();
  const tg = ctx.createGain();
  twang.type = 'triangle';
  twang.frequency.setValueAtTime(290 * jitter(), now);
  twang.frequency.exponentialRampToValueAtTime(98, now + 0.14);
  tg.gain.setValueAtTime(0.0001, now);
  tg.gain.linearRampToValueAtTime(0.24, now + 0.004);
  tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
  twang.connect(tg);
  tg.connect(sfxGain);
  twang.start(now);
  twang.stop(now + 0.16);

  const len = Math.floor(ctx.sampleRate * 0.16);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2800 * jitter(), now);
  bp.frequency.exponentialRampToValueAtTime(1150, now + 0.16);
  bp.Q.value = 2.8;
  const ng = ctx.createGain();
  ng.gain.value = 0.22;
  src.connect(bp);
  bp.connect(ng);
  ng.connect(sfxGain);
  src.start(now);
}

/** Sharp low-to-high thrusting whoosh for Kurokabu's yari spear. */
export function playSpearWhooshSfx(ctx: AudioContext, sfxGain: GainNode): void {
  const now = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * 0.2);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / len;
    d[i] = (Math.random() * 2 - 1) * Math.pow(Math.sin(t * Math.PI), 0.75);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1250 * jitter(), now);
  bp.frequency.exponentialRampToValueAtTime(280, now + 0.2);
  bp.Q.value = 1.9;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.3, now + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  src.connect(bp);
  bp.connect(g);
  g.connect(sfxGain);
  src.start(now);
}

/** Hollow shishi-odoshi / hyoshigi wooden bamboo clack accent. */
export function playBambooClackSfx(ctx: AudioContext, sfxGain: GainNode, pitchMult = 1): void {
  const now = ctx.currentTime;
  const f = 660 * Math.max(0.65, Math.min(1.5, pitchMult)) * jitter();
  [1, 1.82].forEach((ratio, idx) => {
    const osc = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f * ratio, now);
    osc.frequency.exponentialRampToValueAtTime(f * ratio * 0.88, now + 0.085);
    bp.type = 'bandpass';
    bp.frequency.value = f * ratio * 1.15;
    bp.Q.value = 5.5;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(idx === 0 ? 0.34 : 0.14, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc.connect(bp);
    bp.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  });
}

