import type { MusicMood, NpcVisualKind } from './types';
import {
  AtmosphericMusicDirector,
  applyMoodMix,
  createReverbBuffer,
  setupDroneBed,
  setupWindBed,
  tickAtmosphericMusic,
} from './audio/musicEngine';
import {
  playBossShriekSfx,
  playBossSlamSfx,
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
