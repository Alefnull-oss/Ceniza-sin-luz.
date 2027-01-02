import type { MusicMood, NpcVisualKind } from './types';
import {
  AtmosphericMusicDirector,
  applyMoodMix,
  createReverbBuffer,
  setupDroneBed,
  setupWindBed,
  tickAtmosphericMusic, type MusicBeatClock } from './audio/musicEngine';
import {
  playArmorDeflectSfx,
  playArrowReleaseSfx,
  playBambooClackSfx,
  playBossShriekSfx,
  playBossSlamSfx,
  playBowDrawSfx,
  playCoinSfx,
  playDashSfx,
  playDiscoverySfx,
  playDrinkSfx,
  playFatalCoupSfx,
  playHammerClangSfx,
  playHarkenbellDiveSfx,
  playHarkenbellSlashSfx,
  playHealSfx,
  playHitSfx,
  playInfantCrySfx,
  playJumpSfx,
  playLandSfx,
  playSplashSfx,
  playSporeBurstSfx,
  playNpcVoiceSfx,
  playPlayerHurtSfx,
  playSacredBellSfx,
  playSandFootstepSfx,
  playSlashSfx,
  playSpearWhooshSfx,
  playTabletOpenSfx,
  playWallCrackSfx,
  playWatchfulGazeSfx,
  playWindGustSfx,
} from './audio/sfxEngine';

/**
 * Procedural & sampled atmospheric Web Audio engine powered by Tonal modal harmony,
 * Euclidean Rhythms, Simplex Noise, smplr acoustic grand layer, and native Web Audio
 * polyphonic synthesis with zero-pop sample-accurate scheduling.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private windGain: GainNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private droneGain: GainNode | null = null;
  private director: AtmosphericMusicDirector | null = null;
  private fallbackTimer: number | null = null;
  private fallbackStep = 0;
  private currentMood: MusicMood = 'title';
  private muted = false;
  private bossPhase: 1 | 2 = 1;
  private unlocked = false;
  private resumeListenersBound = false;
  private silenceCutTimer: number | null = null;

  public isMuted(): boolean {
    return this.muted;
  }

  private handleResumeEvent = (): void => {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => {
        this.director?.nudge();
      });
    } else if (this.ctx.state === 'running') {
      this.director?.nudge();
    }
  };

  private bindAutoResumeListeners(): void {
    if (this.resumeListenersBound || typeof window === 'undefined') return;
    this.resumeListenersBound = true;
    window.addEventListener('pointerdown', this.handleResumeEvent, { capture: true, passive: true });
    window.addEventListener('keydown', this.handleResumeEvent, { capture: true, passive: true });
    window.addEventListener('touchstart', this.handleResumeEvent, { capture: true, passive: true });
    window.addEventListener('focus', this.handleResumeEvent, { passive: true });
    document.addEventListener('visibilitychange', this.handleResumeEvent, { passive: true });
  }

  private unbindAutoResumeListeners(): void {
    if (!this.resumeListenersBound || typeof window === 'undefined') return;
    this.resumeListenersBound = false;
    window.removeEventListener('pointerdown', this.handleResumeEvent, { capture: true });
    window.removeEventListener('keydown', this.handleResumeEvent, { capture: true });
    window.removeEventListener('touchstart', this.handleResumeEvent, { capture: true });
    window.removeEventListener('focus', this.handleResumeEvent);
    document.removeEventListener('visibilitychange', this.handleResumeEvent);
  }

  public unlock(): void {
    if (this.unlocked) {
      this.handleResumeEvent();
      return;
    }
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      try {
        this.ctx = new AudioCtx({ latencyHint: 'playback' });
      } catch {
        this.ctx = new AudioCtx();
      }
      this.ctx.onstatechange = () => {
        if (this.ctx?.state === 'running') {
          this.director?.nudge();
        }
      };
      this.bindAutoResumeListeners();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.86, this.ctx.currentTime);

      // Transparent sub-28Hz DC-offset blocker + fast safety brickwall limiter
      // so summed reverb tails, sampled piano, drone, and chords never clip/pop.
      const dcBlocker = this.ctx.createBiquadFilter();
      dcBlocker.type = 'highpass';
      dcBlocker.frequency.value = 28;
      dcBlocker.Q.value = 0.5;

      const masterLimiter = this.ctx.createDynamicsCompressor();
      masterLimiter.threshold.value = -2.0;
      masterLimiter.knee.value = 4.0;
      masterLimiter.ratio.value = 18.0;
      masterLimiter.attack.value = 0.002;
      masterLimiter.release.value = 0.09;

      this.masterGain.connect(dcBlocker);
      dcBlocker.connect(masterLimiter);
      masterLimiter.connect(this.ctx.destination);

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = createReverbBuffer(this.ctx, 2.8, 2.4);

      const reverbSend = this.ctx.createGain();
      reverbSend.gain.value = 0.34;
      this.reverbNode.connect(reverbSend);
      reverbSend.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.82, this.ctx.currentTime);
      this.musicGain.connect(this.masterGain);

      const ambientBedBus = this.ctx.createGain();
      ambientBedBus.gain.value = 0.65;
      ambientBedBus.connect(this.musicGain);
      ambientBedBus.connect(this.reverbNode);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.64;
      this.sfxGain.connect(this.masterGain);
      const sfxReverb = this.ctx.createGain();
      sfxReverb.gain.value = 0.22;
      this.sfxGain.connect(sfxReverb);
      sfxReverb.connect(this.reverbNode);

      this.windGain = setupWindBed(this.ctx, ambientBedBus);
      const drone = setupDroneBed(this.ctx, ambientBedBus);
      this.droneGain = drone.droneGain;
      this.droneOscs = drone.droneOscs;

      this.unlocked = true;
      this.setMood(this.currentMood);

      try {
        this.director = new AtmosphericMusicDirector(
          this.ctx,
          this.musicGain,
          () => this.muted
        );
        this.director.setMood(this.currentMood, true);
        this.director.setBossPhase(this.bossPhase);
        this.director.start();
      } catch (err) {
        console.warn('[SoundEngine] Falling back to basic sequencer:', err);
        this.startFallbackSequencer();
      }

      void this.ctx.resume().then(() => {
        this.director?.nudge();
      });
    } catch (err) {
      console.warn('[SoundEngine] Web Audio unavailable:', err);
    }
  }

  private smoothParamTarget(param: AudioParam, target: number, tau: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (typeof param.cancelAndHoldAtTime === 'function') {
      try {
        param.cancelAndHoldAtTime(now);
      } catch {
        // Ignore if parameter has no active automation
      }
    }
    param.setTargetAtTime(target, now, tau);
  }

  private startFallbackSequencer(): void {
    if (this.fallbackTimer !== null) return;
    this.fallbackTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.ctx.state !== 'running') return;
      tickAtmosphericMusic(this.ctx, this.musicGain, this.currentMood, this.fallbackStep++, this.bossPhase);
    }, 640);
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.smoothParamTarget(this.masterGain.gain, mute ? 0 : 0.86, 0.05);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public setBossPhase(phase: 1 | 2): void {
    this.bossPhase = phase;
    this.director?.setBossPhase(phase);
  }

  /** El Coro de Plata: one more layer in the score for each master cable that snaps (0..4). */
  public setBossStrain(strain: number): void {
    this.director?.setBossStrain(Math.max(0, Math.min(4, Math.round(strain))));
  }

  public setDialogueDuck(duck: boolean): void {
    if (!this.ctx || !this.musicGain) return;
    const target = duck ? 0.2 : 0.82;
    this.smoothParamTarget(this.musicGain.gain, target, duck ? 0.22 : 0.34);
  }

  public setIntroMusicOverride(active: boolean): void {
    if (!this.ctx || !this.musicGain) return;
    const target = active ? 0.0001 : 0.82;
    this.smoothParamTarget(this.musicGain.gain, target, active ? 0.22 : 0.55);
  }

  /**
   * Anti-jumpscare vacuum silence: rapidly cuts the soundtrack to near-silence
   * and lets it creep uneasily back after `durationSec`.
   */
  public triggerSilenceCut(durationSec = 1.6): void {
    if (!this.ctx || !this.musicGain || this.muted) return;
    if (this.silenceCutTimer !== null) {
      window.clearTimeout(this.silenceCutTimer);
      this.silenceCutTimer = null;
    }
    this.smoothParamTarget(this.musicGain.gain, 0.0004, 0.025);
    this.silenceCutTimer = window.setTimeout(() => {
      this.silenceCutTimer = null;
      if (!this.ctx || !this.musicGain || this.muted) return;
      this.smoothParamTarget(this.musicGain.gain, 0.82, 0.95);
    }, Math.max(250, Math.round(durationSec * 1000)));
  }

  /**
   * Permanent deafening vacuum silence triggered on the fatal execution strike in the dome:
   * drops all music instantaneously and locks into the 'silence' bed until leaving the dome.
   */
  public triggerImmediateDeadSilence(): void {
    if (this.silenceCutTimer !== null) {
      window.clearTimeout(this.silenceCutTimer);
      this.silenceCutTimer = null;
    }
    this.setMood('silence');
    if (!this.ctx || !this.musicGain) return;
    this.smoothParamTarget(this.musicGain.gain, 0.0002, 0.015);
  }

  public setMood(mood: MusicMood): void {
    this.currentMood = mood;
    if (!this.ctx || !this.droneGain || !this.windGain) return;
    applyMoodMix(this.ctx, mood, this.droneGain, this.windGain, this.droneOscs);
    this.director?.setMood(mood);
    if (this.musicGain) {
      if (mood === 'silence') {
        this.smoothParamTarget(this.musicGain.gain, 0.14, 0.25);
      } else {
        this.smoothParamTarget(this.musicGain.gain, 0.82, 0.4);
      }
    }
  }

  public playSlash(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playSlashSfx(this.ctx, this.sfxGain);
  }

  public playHit(heavy = false): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playHitSfx(this.ctx, this.sfxGain, heavy);
  }

  public playJump(double = false): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playJumpSfx(this.ctx, this.sfxGain, double);
  }

  public playLand(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playLandSfx(this.ctx, this.sfxGain);
  }

  public playSporeBurst(intensity = 1): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playSporeBurstSfx(this.ctx, this.sfxGain, intensity);
  }

  public playDash(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playDashSfx(this.ctx, this.sfxGain);
  }

  public playPlayerHurt(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playPlayerHurtSfx(this.ctx, this.sfxGain);
  }

  public playHeal(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playHealSfx(this.ctx, this.sfxGain);
  }

  public playDiscovery(): void {
    if (!this.ctx || !this.musicGain || this.muted) return;
    if (this.director) {
      this.director.playDiscoveryChord();
    } else {
      playDiscoverySfx(this.ctx, this.musicGain);
    }
  }

  public playWallCrack(broken: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playWallCrackSfx(this.ctx, this.sfxGain, broken);
  }

  public playBossShriek(phase2 = false): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playBossShriekSfx(this.ctx, this.sfxGain, phase2);
  }

  public playBossSlam(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playBossSlamSfx(this.ctx, this.sfxGain);
  }

  public playBrazier(): void {
    this.playHeal();
  }

  public playTabletOpen(): void {
    if (!this.ctx || !this.musicGain || this.muted) return;
    if (this.director) {
      this.director.playTabletChime();
    } else {
      playTabletOpenSfx(this.ctx, this.musicGain);
    }
  }

  public playCoin(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playCoinSfx(this.ctx, this.sfxGain);
  }

  public playSplash(intensity = 1): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playSplashSfx(this.ctx, this.sfxGain, intensity);
  }

  public playDrink(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playDrinkSfx(this.ctx, this.sfxGain);
  }

  public playNpcVoice(
    visual: NpcVisualKind,
    mood: 'normal' | 'surprised' | 'hostile' | 'silent' = 'normal'
  ): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playNpcVoiceSfx(this.ctx, this.sfxGain, visual, mood);
  }

  public playFootstep(volume = 0.22): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playSandFootstepSfx(this.ctx, this.sfxGain, volume);
  }

  public playWindGust(duration = 3.2, peak = 0.24): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playWindGustSfx(this.ctx, this.sfxGain, duration, peak);
  }

  public playWatchfulGaze(intensity = 1): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playWatchfulGazeSfx(this.ctx, this.sfxGain, intensity);
  }

  public playSacredBell(pitchMult = 1.0, intensity = 1.0): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playSacredBellSfx(this.ctx, this.sfxGain, pitchMult, intensity);
  }

  public playHammerClang(intensity = 1.0): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playHammerClangSfx(this.ctx, this.sfxGain, intensity);
  }

  public playInfantCry(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playInfantCrySfx(this.ctx, this.sfxGain);
  }

  public playFatalCoupSfx(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playFatalCoupSfx(this.ctx, this.sfxGain);
  }

  public playHarkenbellSlashSfx(resonant: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playHarkenbellSlashSfx(this.ctx, this.sfxGain, resonant);
  }

  public playHarkenbellDiveSfx(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playHarkenbellDiveSfx(this.ctx, this.sfxGain);
  }

  public playArmorDeflect(pitchMult = 1): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playArmorDeflectSfx(this.ctx, this.sfxGain, pitchMult);
  }

  public playBowDraw(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playBowDrawSfx(this.ctx, this.sfxGain);
  }

  public playArrowRelease(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playArrowReleaseSfx(this.ctx, this.sfxGain);
  }

  public playSpearWhoosh(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playSpearWhooshSfx(this.ctx, this.sfxGain);
  }

  public playBambooClack(pitchMult = 1): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    playBambooClackSfx(this.ctx, this.sfxGain, pitchMult);
  }

  public playPoisonMistSfx(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const bufLen = Math.floor(this.ctx.sampleRate * 0.42);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.52));
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(1600, now);
    filt.frequency.exponentialRampToValueAtTime(520, now + 0.4);
    filt.Q.value = 1.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(filt).connect(g).connect(this.sfxGain);
    src.start(now);
    src.stop(now + 0.43);
  }

  public playSaberSlashSfx(ferocious: boolean, poisoned: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = ferocious ? 0.16 : 0.11;
    const bufLen = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufLen) * Math.PI);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(ferocious ? 2900 : 2100, now);
    filt.frequency.exponentialRampToValueAtTime(ferocious ? 720 : 950, now + dur);
    filt.Q.value = 2.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(ferocious ? 0.34 : 0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filt).connect(g).connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur + 0.01);

    // Metallic ring from perforated blade holes
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(poisoned ? 1240 : 1580, now);
    osc.frequency.exponentialRampToValueAtTime(poisoned ? 610 : 880, now + dur);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.09, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(og).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  public playYellowGuardClang(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const [freq, amp] of [
      [980, 0.22],
      [1470, 0.14],
      [2160, 0.08],
    ]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 0.26);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.29);
    }
  }

  public playFleaGrabSfx(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playFleaInterruptStunSfx(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const [freq, dur] of [
      [523.25, 0.26],
      [784.0, 0.34],
      [1318.5, 0.4],
    ]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.2, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  public playFleaUnbreakableCueSfx(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const [freq, type, amp, dur] of [
      [293.66, 'triangle', 0.22, 0.55],
      [587.33, 'sine', 0.16, 0.52],
      [1174.66, 'sine', 0.1, 0.45],
    ] as const) {
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * 0.92, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, now + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  public playExpandingCutSnapSfx(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = 0.28;
    const bufLen = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(3400, now);
    filt.frequency.exponentialRampToValueAtTime(640, now + dur);
    filt.Q.value = 3.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filt).connect(g).connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur + 0.01);

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + dur);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.11, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(og).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playDashThroughCutSfx(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1760, now + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /** Plays the haunting 3-note Act 2 lullaby motif (1..3 notes depending on echoes collected). */
  public playLullabyMotif(noteCount = 3): void {
    if (!this.ctx || !this.musicGain || this.muted) return;
    if (this.director) {
      this.director.playLullabyMotif(noteCount);
      return;
    }
    const now = this.ctx.currentTime;
    const freqs = [659.25, 523.25, 440]; // E5 -> C5 -> A4: the nana in A minor
    const count = Math.max(1, Math.min(3, Math.floor(noteCount)));
    for (let i = 0; i < count; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqs[i], now + i * 0.4);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.setValueAtTime(0.18, now + i * 0.4 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.4 + 1.4);
      osc.connect(g).connect(this.musicGain);
      osc.start(now + i * 0.4);
      osc.stop(now + i * 0.4 + 1.45);
    }
  }

  public playSilverChordSfx(pitchMult = 1.0): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const freqs = [440, 523.25, 659.25, 880]; // A4, C5, E5, A5: silver rings in the Coro's key
    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freqs[i] * pitchMult, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.12 / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      osc.connect(g).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.76);
    }
  }

  public playFrostCrackSfx(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = 0.24;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'highpass';
    bp.frequency.setValueAtTime(2200, now);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(bp).connect(g).connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  /** The Oidor's metallic screech: threads of light drawn through a ringing bandpass, and nails. */
  public playSovereignScreech(phase2 = false, intensity = 1): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = 0.45 + 0.35 * Math.max(0, Math.min(1, intensity));
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 9;
    bp.frequency.setValueAtTime(phase2 ? 2600 : 2100, now);
    bp.frequency.exponentialRampToValueAtTime(phase2 ? 6800 : 5400, now + dur * 0.6);
    bp.frequency.exponentialRampToValueAtTime(3200, now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.2 * intensity, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(bp).connect(g).connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur + 0.02);
    // Two bowed edges glissing apart: the chirrido of the shingles under the sphere's light
    const edges: Array<[number, number, number]> = [
      [1320, 2280, 7],
      [1313, 2262, -6],
    ];
    for (const [f0, f1, det] of edges) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + dur * 0.55);
      osc.frequency.exponentialRampToValueAtTime(f0 * 0.8, now + dur);
      osc.detune.value = det;
      const og = this.ctx.createGain();
      og.gain.setValueAtTime(0.0001, now);
      og.gain.linearRampToValueAtTime(0.045 * intensity, now + 0.05);
      og.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(og).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  /** A luminous nail coming down into the salt: a glass tick with a pitch of its own. */
  public playNailStick(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime + 0.004;
    const base = 2400 + Math.random() * 1400;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.62, now + 0.07);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(g).connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** The four-armed slam on the mirror: a deep crack that runs both ways under the salt. */
  public playSovereignSlam(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = 0.42;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.18));
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, now);
    lp.frequency.exponentialRampToValueAtTime(180, now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(lp).connect(g).connect(this.sfxGain);
    src.start(now);
    src.stop(now + dur + 0.02);
    for (const [f0, f1, amp, d] of [
      [96, 30, 0.6, 0.36],
      [220, 58, 0.22, 0.16],
    ] as const) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + d * 0.7);
      const og = this.ctx.createGain();
      og.gain.setValueAtTime(amp, now);
      og.gain.exponentialRampToValueAtTime(0.0001, now + d);
      osc.connect(og).connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + d + 0.02);
    }
  }

  /**
   * Live transport of the music director (audio hardware clock). Rhythm-bound gameplay —
   * El Coro de Plata lands every attack on this grid. Null on the fallback sequencer.
   */
  public getMusicBeat(): MusicBeatClock | null {
    return this.director?.getMusicBeat() ?? null;
  }

  public setWindLevel(level: number, timeConstant = 0.9): void {
    if (!this.ctx || !this.windGain) return;
    this.smoothParamTarget(this.windGain.gain, Math.max(0.01, Math.min(0.45, level)), timeConstant);
  }

  public dispose(): void {
    this.unbindAutoResumeListeners();
    if (this.fallbackTimer !== null) {
      window.clearInterval(this.fallbackTimer);
      this.fallbackTimer = null;
    }
    if (this.silenceCutTimer !== null) {
      window.clearTimeout(this.silenceCutTimer);
      this.silenceCutTimer = null;
    }
    if (this.director) {
      this.director.dispose();
      this.director = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.unlocked = false;
  }
}
