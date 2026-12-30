import { Note } from 'tonal';

function midiFreq(note: string): number {
  const m = Note.midi(note) ?? 62;
  return 440 * Math.pow(2, (m - 69) / 12);
}

function createHallReverb(ctx: AudioContext, duration = 3.8, decay = 2.6): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * duration);
  const fadeOutSamples = Math.max(1, Math.min(256, Math.floor(length * 0.02)));
  const buffer = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const fadeIn = Math.min(1, i / (rate * 0.04));
      const tailRemaining = length - 1 - i;
      const fadeOut = tailRemaining < fadeOutSamples ? tailRemaining / fadeOutSamples : 1;
      const env = Math.pow(1 - i / length, decay) * fadeIn * fadeOut;
      const white = Math.random() * 2 - 1;
      lp = lp * 0.55 + white * 0.45;
      data[i] = lp * env * 0.34;
    }
  }
  return buffer;
}

/**
 * Dedicated cinematic music cue composed EXCLUSIVELY for the opening intro.
 * Uses Tonal D-Dorian / D-minor harmonic progression timed precisely to the
 * 5 cinematic acts (~18.8s): lonely cello & glass harp -> serrated blade motif ->
 * eerie false-star music box -> bittersweet hooded close-up -> grand city reveal swell.
 * Automatically fades out and releases all audio nodes on finish or skip.
 */
export class IntroScoreEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private timers: number[] = [];
  private activeNodes: AudioScheduledSourceNode[] = [];
  private started = false;
  private stopped = false;
  private muted = false;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public start(): void {
    if (this.started || this.stopped) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      try {
        this.ctx = new AudioCtx({ latencyHint: 'playback' });
      } catch {
        this.ctx = new AudioCtx();
      }
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime);

      const dcBlocker = this.ctx.createBiquadFilter();
      dcBlocker.type = 'highpass';
      dcBlocker.frequency.value = 28;
      dcBlocker.Q.value = 0.5;

      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -2.0;
      limiter.knee.value = 4.0;
      limiter.ratio.value = 18.0;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.09;

      this.masterGain.connect(dcBlocker);
      dcBlocker.connect(limiter);
      limiter.connect(this.ctx.destination);

      this.reverb = this.ctx.createConvolver();
      this.reverb.buffer = createHallReverb(this.ctx, 4.2, 2.4);
      const revSend = this.ctx.createGain();
      revSend.gain.value = 0.48;
      this.reverb.connect(revSend);
      revSend.connect(this.masterGain);

      this.started = true;
      void this.ctx.resume().then(() => {
        if (!this.stopped) this.scheduleScore();
      });
    } catch (err) {
      console.warn('[IntroScoreEngine] Web Audio unavailable:', err);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx && !this.stopped) {
      const now = this.ctx.currentTime;
      if (typeof this.masterGain.gain.cancelAndHoldAtTime === 'function') {
        try {
          this.masterGain.gain.cancelAndHoldAtTime(now);
        } catch {
          // ignore
        }
      }
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.08);
    }
  }

  public stop(fadeSec = 0.9): void {
    if (this.stopped) return;
    this.stopped = true;
    this.timers.forEach((id) => window.clearTimeout(id));
    this.timers = [];

    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        if (typeof this.masterGain.gain.cancelAndHoldAtTime === 'function') {
          this.masterGain.gain.cancelAndHoldAtTime(now);
        } else {
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        }
        this.masterGain.gain.linearRampToValueAtTime(0, now + fadeSec);
      } catch {
        // ignore if context already closing
      }
      const closingCtx = this.ctx;
      window.setTimeout(() => {
        this.activeNodes.forEach((n) => {
          try {
            n.stop();
          } catch {
            // already stopped
          }
        });
        this.activeNodes = [];
        void closingCtx.close();
      }, Math.max(80, Math.round(fadeSec * 1000) + 120));
    }
    this.ctx = null;
    this.masterGain = null;
  }

  private scheduleScore(): void {
    const ctx = this.ctx;
    const bus = this.masterGain;
    const rev = this.reverb;
    if (!ctx || !bus || !rev) return;

    const t0 = ctx.currentTime + 0.06;

    // 1. Deep bowed cello / contrabass pedal spanning the whole intro
    //    Shifts gently: D2 -> Bb1 -> C2 -> G1 -> A1 -> D2 (resolution at city reveal)
    this.playStringPad(t0 + 0.0, ['D2', 'A2'], 4.2, 0.16, 420);
    this.playStringPad(t0 + 3.6, ['Bb1', 'F2', 'D3'], 4.5, 0.20, 560);
    this.playStringPad(t0 + 7.6, ['C2', 'G2', 'E3'], 3.8, 0.18, 680);
    // Swells warmly during the front hooded close-up (9.8s..12.6s) & blossoms into city reveal!
    this.playStringPad(t0 + 10.2, ['A1', 'E2', 'C3', 'G3'], 3.2, 0.22, 820);
    this.playStringPad(t0 + 12.6, ['D2', 'A2', 'D3', 'F3', 'A3'], 5.8, 0.30, 1450);

    // 2. Act 1 (0.0s - 3.6s): Sparse lonely desert glass-harp motif under false stars
    const act1Notes: [number, string, number, number][] = [
      [0.45, 'A4', 2.4, 0.09],
      [1.35, 'D5', 2.6, 0.08],
      [2.25, 'E5', 2.2, 0.075],
      [3.05, 'F5', 2.8, 0.085],
    ];
    act1Notes.forEach(([dt, n, dur, v]) => this.playMusicBox(t0 + dt, n, dur, v));

    // 3. Act 2 (3.6s - 7.6s): Heavy felt-piano footsteps theme tracking the greatsword
    const act2Piano: [number, string, number, number][] = [
      [3.8, 'D3', 2.6, 0.19],
      [4.55, 'A3', 2.2, 0.13],
      [5.25, 'Bb3', 2.5, 0.15],
      [6.1, 'A3', 2.0, 0.14],
      [6.8, 'F3', 2.8, 0.17],
    ];
    act2Piano.forEach(([dt, n, dur, v]) => this.playFeltPiano(t0 + dt, n, dur, v));

    // Subtle uncanny blinking false-star shimmer bells
    const starBells: [number, string, number][] = [
      [1.9, 'A5', 0.045],
      [4.9, 'C6', 0.05],
      [7.4, 'E5', 0.055],
      [9.4, 'G5', 0.06],
      [10.9, 'F5', 0.065],
      [12.3, 'A5', 0.075],
    ];
    starBells.forEach(([dt, n, v]) => this.playMusicBox(t0 + dt, n, 3.1, v));

    // 4. Act 3 (8.0s - 12.2s): Intimate front hooded close-up — gentle solo piano & breathy choir
    this.playChoirPad(t0 + 8.6, ['C4', 'E4', 'A4'], 3.8, 0.10);
    this.playFeltPiano(t0 + 8.9, 'E4', 2.8, 0.14);
    this.playFeltPiano(t0 + 10.1, 'D4', 2.4, 0.13);
    this.playFeltPiano(t0 + 11.1, 'C4', 2.6, 0.12);
    this.playFeltPiano(t0 + 11.8, 'E4', 2.4, 0.14);

    // 5. Act 4 (12.4s - 18.6s): Grand bittersweet city reveal — rising brass/choir swell + sparkling arpeggio!
    this.playChoirPad(t0 + 12.5, ['D4', 'F4', 'A4', 'E5'], 5.2, 0.18);
    this.playBrassSwell(t0 + 12.45, ['D3', 'A3', 'D4'], 4.2, 0.11);

    const revealArp = ['D4', 'F4', 'A4', 'D5', 'E5', 'F5', 'A5', 'D5', 'A4'];
    revealArp.forEach((n, i) => {
      this.playMusicBox(t0 + 12.6 + i * 0.28, n, 3.4, 0.095 - i * 0.005);
      if (i % 2 === 0) {
        this.playFeltPiano(t0 + 12.6 + i * 0.28, Note.transpose(n, '-8P') || n, 3.2, 0.14);
      }
    });

    // Final lingering goodbye note fading into Aldea de la Ceniza
    this.playFeltPiano(t0 + 15.8, 'D3', 3.4, 0.16);
    this.playFeltPiano(t0 + 16.05, 'A4', 3.2, 0.12);
    this.playMusicBox(t0 + 16.3, 'D5', 3.1, 0.08);
  }

  private playStringPad(
    start: number,
    notes: string[],
    dur: number,
    peak: number,
    cutoffHz: number
  ): void {
    const ctx = this.ctx!;
    const bus = this.masterGain!;
    const rev = this.reverb!;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutoffHz * 0.65;
    lp.frequency.setValueAtTime(cutoffHz * 0.65, start);
    lp.frequency.exponentialRampToValueAtTime(cutoffHz, start + dur * 0.45);
    lp.frequency.exponentialRampToValueAtTime(Math.max(180, cutoffHz * 0.5), start + dur);

    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, Math.max(0, ctx.currentTime));
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(peak, start + Math.min(1.4, dur * 0.35));
    g.gain.linearRampToValueAtTime(peak * 0.92, start + dur * 0.68);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur + 0.55);
    g.gain.linearRampToValueAtTime(0, start + dur + 0.6);

    lp.connect(g);
    g.connect(bus);
    g.connect(rev);

    notes.forEach((note, idx) => {
      const f = midiFreq(note);
      // Warm detuned dual sawtooth string pair
      [-0.004, 0.004].forEach((det) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.value = f * (1 + det);
        const og = ctx.createGain();
        og.gain.value = 0.42 / Math.max(1, notes.length);
        osc.connect(og);
        og.connect(lp);
        osc.start(start);
        osc.stop(start + dur + 0.68);
        this.activeNodes.push(osc);
      });
    });
  }

  private playChoirPad(start: number, notes: string[], dur: number, peak: number): void {
    const ctx = this.ctx!;
    const bus = this.masterGain!;
    const rev = this.reverb!;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 720;
    bp.frequency.setValueAtTime(720, start);
    bp.frequency.linearRampToValueAtTime(980, start + dur * 0.5);
    bp.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, Math.max(0, ctx.currentTime));
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(peak, start + 1.25);
    g.gain.linearRampToValueAtTime(peak * 0.9, start + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur + 0.65);
    g.gain.linearRampToValueAtTime(0, start + dur + 0.7);

    bp.connect(g);
    g.connect(bus);
    g.connect(rev);

    notes.forEach((note) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = midiFreq(note);
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.frequency.value = 4.6 + Math.random() * 0.8;
      lfoG.gain.value = 1.4;
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);
      const og = ctx.createGain();
      og.gain.value = 0.35 / notes.length;
      osc.connect(og);
      og.connect(bp);
      osc.start(start);
      lfo.start(start);
      osc.stop(start + dur + 0.78);
      lfo.stop(start + dur + 0.78);
      this.activeNodes.push(osc, lfo);
    });
  }

  private playBrassSwell(start: number, notes: string[], dur: number, peak: number): void {
    const ctx = this.ctx!;
    const bus = this.masterGain!;
    const rev = this.reverb!;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    lp.frequency.setValueAtTime(260, start);
    lp.frequency.exponentialRampToValueAtTime(1180, start + dur * 0.48);
    lp.frequency.exponentialRampToValueAtTime(340, start + dur);

    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, Math.max(0, ctx.currentTime));
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(peak, start + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur + 0.45);
    g.gain.linearRampToValueAtTime(0, start + dur + 0.5);

    lp.connect(g);
    g.connect(bus);
    g.connect(rev);

    notes.forEach((note) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = midiFreq(note);
      const og = ctx.createGain();
      og.gain.value = 0.5 / notes.length;
      osc.connect(og);
      og.connect(lp);
      osc.start(start);
      osc.stop(start + dur + 0.58);
      this.activeNodes.push(osc);
    });
  }

  private playFeltPiano(start: number, note: string, dur: number, vol: number): void {
    const ctx = this.ctx!;
    const bus = this.masterGain!;
    const rev = this.reverb!;
    const f = midiFreq(note);

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.value = f;

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = f * 2;
    const o2g = ctx.createGain();
    o2g.gain.value = 0.24;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1320;
    lp.frequency.setValueAtTime(1320, start);
    lp.frequency.exponentialRampToValueAtTime(360, start + dur);

    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, Math.max(0, ctx.currentTime));
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    g.gain.linearRampToValueAtTime(0, start + dur + 0.04);

    osc1.connect(lp);
    osc2.connect(o2g);
    o2g.connect(lp);
    lp.connect(g);
    g.connect(bus);
    g.connect(rev);

    osc1.start(start);
    osc2.start(start);
    osc1.stop(start + dur + 0.08);
    osc2.stop(start + dur + 0.08);
    this.activeNodes.push(osc1, osc2);
  }

  private playMusicBox(start: number, note: string, dur: number, vol: number): void {
    const ctx = this.ctx!;
    const bus = this.masterGain!;
    const rev = this.reverb!;
    const f = midiFreq(note);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f;

    const overtone = ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.value = f * 2.98;
    const og = ctx.createGain();
    og.gain.value = 0.14;

    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0, Math.max(0, ctx.currentTime));
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    g.gain.linearRampToValueAtTime(0, start + dur + 0.035);

    osc.connect(g);
    overtone.connect(og);
    og.connect(g);
    g.connect(bus);
    g.connect(rev);

    osc.start(start);
    overtone.start(start);
    osc.stop(start + dur + 0.07);
    overtone.stop(start + dur + 0.07);
    this.activeNodes.push(osc, overtone);
  }
}
